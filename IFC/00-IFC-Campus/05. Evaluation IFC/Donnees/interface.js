(() => {
  'use strict';
  const serveur = window.IFCServeur;
  const navigationAnnuelle = serveur?.navigation;
  // Saisie de la direction depuis T: : tous les cours du groupe, enregistrement relayé par la page T: (clé Direction).
  const saisieDirection = Boolean(serveur?.saisieDirection);
  // Encodage clôturé par la direction : les fiches de l’enseignant passent en lecture seule.
  const encodageClos = !saisieDirection && serveur?.donnees?.encodageClos || null;
  const ref = serveur?.donnees?.referentiel || window.IFCReferentiel;
  const {etudiants, comptes, dossiers: exemples} = serveur?.donnees || window.IFCDemonstration;
  const {bilan, erreurValidation, plafondsMaitrise, poidsCours, pointValide} = window.IFCEvaluation;
  // Points de chaque critère de maîtrise (pondération de la grille ou parts égales).
  const maxPoints = plafondsMaitrise(ref);
  const partsEgales = maxPoints.every(m => m === maxPoints[0]);
  const formatPoints = new Intl.NumberFormat('fr-BE',{maximumFractionDigits:2});
  const fmt = value => formatPoints.format(value);
  const storageKey = 'ifc-evaluations-demo-v1';
  const main = document.querySelector('main');
  const nav = document.querySelector('nav');
  const profile = document.querySelector('#profile');
  const menu = document.querySelector('#menu');
  const rechercheGlobale = document.querySelector('#q');
  const theme = document.querySelector('#theme');
  const themeKey = 'ifc-evaluations-theme';
  function appliquerTheme(sombre) {
    document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair';
    theme.setAttribute('aria-pressed',String(sombre));
    theme.title = sombre ? 'Passer au mode clair' : 'Passer au mode sombre';
  }
  try { appliquerTheme(localStorage.getItem(themeKey) === 'sombre'); }
  catch { appliquerTheme(false); }
  theme.addEventListener('click',()=>{
    const sombre = theme.getAttribute('aria-pressed') !== 'true';
    appliquerTheme(sombre);
    try { localStorage.setItem(themeKey,sombre ? 'sombre' : 'clair'); } catch {}
  });
  const nomCours = id => ref.cours.find(c => c.id === id);
  const nomProf = id => comptes.find(c => c.id === id)?.nom || 'Compte à attribuer';
  const nomEtudiant = id => etudiants.find(e => e.id === id).nom;
  const matricule = id => etudiants.find(e => e.id === id)?.matricule || 'IFC-'+id;
  const organisation = Boolean(serveur?.donnees?.organisation);
  const piloteGips = Boolean(serveur?.donnees?.groupe);
  const groupe = piloteGips ? 'Groupe '+serveur.donnees.groupe : 'Groupe de démonstration';
  // Essai d’encodage : la direction (« Voir comme un professeur ») ou le compte d’essai encode à l’écran pour vérifier,
  // rien n’est envoyé au site ni gardé dans le navigateur ; le site refuse de toute façon l’écriture dans ces vues.
  const essaiLocal = Boolean(serveur?.lectureSeule && !saisieDirection && (navigationAnnuelle?.essai || (navigationAnnuelle?.direction && navigationAnnuelle?.prof))
    && navigationAnnuelle?.annee && (navigationAnnuelle.annees?.[0] ?? navigationAnnuelle.annee) === navigationAnnuelle.annee);
  const coursLectureSeule = cours => (serveur?.lectureSeule && !essaiLocal) || comptes.find(c => c.id === cours)?.encodeur === false;
  const periodesCours = cours => {
    const volume = organisation ? cours.organisees : cours.periodes;
    const autonomie = organisation && cours.autonomieAttribuee != null ? ' · '+fmt(cours.autonomieAttribuee)+' en autonomie' : '';
    return volume == null ? '' : fmt(volume)+' périodes'+autonomie;
  };
  const h = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
  let dossiers = structuredClone(exemples);
  // Dates des examens (08/12/2026) : {session : {cours : 'AAAA-MM-JJ'}}, une par cours et par session pour le groupe.
  let datesExamen = structuredClone(serveur?.donnees?.datesExamen || window.IFCDemonstration?.datesExamen || {});
  let responsable = serveur?.donnees.responsable || '';
  let versionResponsable = serveur?.donnees.versionResponsable || 0;
  let revisionLocale = null;
  let stockageInvalide = false;
  let enregistrement = false;
  if (!serveur) {
    try {
      revisionLocale = localStorage.getItem(storageKey);
      if (revisionLocale) {
        const sauvegarde = JSON.parse(revisionLocale);
        dossiers = sauvegarde.dossiers || sauvegarde;
        responsable = sauvegarde.responsable || '';
        if (sauvegarde.datesExamen) datesExamen = sauvegarde.datesExamen;
      }
    } catch {
      stockageInvalide = true;
    }
  }
  const roleDepart = !serveur || serveur.direction ? 'direction' : (comptes[0]?.id || '');
  const titreResponsable = () => responsable ? nomProf(responsable) : 'À désigner';

  function sauvegarderLocal(suivants, coordination) {
    if (stockageInvalide || localStorage.getItem(storageKey) !== revisionLocale) {
      throw new Error('La maquette a changé dans un autre onglet. Gardez votre saisie avant de recharger.');
    }
    const contenu = JSON.stringify({dossiers:suivants,responsable:coordination,datesExamen});
    localStorage.setItem(storageKey,contenu);
    revisionLocale = contenu;
  }

  // Réponse imitée du site pour l’essai d’encodage : même forme que la fiche renvoyée par le site, rien ne part.
  function simulerEnregistrement(v) {
    const courante = fiche(v.etudiant, v.cours, v.session);
    const revision = (courante.revision || 0) + 1;
    if (v.action === 'modifier') return {...courante, valide:false, rouverte:true, revision};
    return {valide:v.action !== 'brouillon', notes:v.notes, maitrise:v.maitrise, points:v.points, motivation:v.motivation || '', revision,
      ...(courante.rouverte && v.action === 'brouillon' ? {rouverte:true} : {})};
  }
  async function sauvegarderServeur(ressource, valeurs) {
    if (essaiLocal) return simulerEnregistrement(valeurs);
    if (serveur.lectureSeule) throw new Error('Cette vue est en lecture seule.');
    if (serveur.envoyer) return serveur.envoyer(ressource, valeurs);
    const contexte = navigationAnnuelle?.annee ? {annee:navigationAnnuelle.annee, groupe:navigationAnnuelle.groupe} : {};
    let reponse;
    try {
      reponse = await fetch(serveur[ressource],{
        method:'POST',credentials:'same-origin',
        headers:{'Content-Type':'application/json','X-WP-Nonce':serveur.nonce},
        body:JSON.stringify({...contexte, ...valeurs})
      });
    } catch {
      throw new Error('Le site ne répond pas : vérifiez la connexion internet.');
    }
    const resultat = await reponse.json().catch(() => ({}));
    if (reponse.status === 401 || ['rest_cookie_invalid_nonce','rest_forbidden','rest_not_logged_in'].includes(resultat.code)) {
      throw Object.assign(new Error('Votre session a expiré.'), {session:true});
    }
    if (!reponse.ok) throw new Error(resultat.message || 'Enregistrement refusé.');
    return resultat;
  }
  const titres = {accueil:'Vue d’ensemble',etudiants:'Étudiants',cours:'Suivi par cours',grille:'Grille individuelle',conseil:'Délibération'};
  const decisions = {ajourne:'Ajournement',refus:'Refus',reussite:'Réussite'};
  const libelles = {A:'Acquis',NA:'Non acquis',incomplet:'Incomplet',vide:'Non évalué'};
  const etat = {vue:roleDepart==='direction'?'accueil':'prof', role:roleDepart, etudiant:etudiants[0]?.id, texte:'', filtre:'tous', sale:false, session:serveur?.sessionDepart === 2 ? 2 : 1};
  let message = '';
  const badge = (val, libelle = libelles[val]) => `<span class="badge ${val}">${h(libelle)}</span>`;
  // La maquette garde des décisions sous forme de texte ; le site envoie un objet (décision, date, motivation…).
  const codeDecision = d => typeof d === 'string' ? d : d?.decision || null;
  const session2 = id => dossiers[id].session2 || null;
  const ficheVide = {valide:false, notes:{}, points:{}, maitrise:{}, revision:0};
  const fiche = (id, cours, session = etat.session) =>
    (session === 2 ? session2(id)?.fiches[cours] : dossiers[id].fiches[cours]) || ficheVide;
  const decisionSession = (id, session = etat.session) => session === 2 ? session2(id)?.decision : dossiers[id].decision;
  // Une décision automatique (tirée des fiches, 08/12/2026) ne verrouille rien ; celle de la direction, si.
  const verrouillee = (id, cours) => { const d = decisionSession(id); return Boolean(d) && !d?.auto && !fiche(id, cours).rouverte; };
  // Seconde session : un cours n’est réévalué que s’il porte un critère d’un acquis à représenter ; sinon sa fiche de première session est gardée.
  const concerneS2 = (id, cours = etat.role) => !ref.cours.some(c => c.id === cours)
    || (session2(id)?.reprises || []).some(a => ref.criteres.some(k => k.cours === cours && k.acquis === a));
  const etudiantsSession = () => etat.session === 2 ? etudiants.filter(e => session2(e.id) && concerneS2(e.id)) : etudiants;
  // Saisie de la direction : prochain cours du même étudiant encore à valider (en seconde session, parmi les cours à réévaluer).
  const coursSuivant = (id, cours = etat.role) => {
    const liste = ref.cours.filter(c => etat.session !== 2 || concerneS2(id, c.id));
    const i = liste.findIndex(c => c.id === cours);
    return [...liste.slice(i + 1), ...liste.slice(0, Math.max(i, 0))].find(c => !fiche(id, c.id).valide)?.id || null;
  };
  const decisionFinale = id => codeDecision(session2(id)?.decision) || codeDecision(dossiers[id].decision);
  const lignes = () => etudiants.map(e => ({...e, ...bilan(ref,dossiers[e.id]), decision:decisionFinale(e.id)}));
  const totalValides = cours => etudiantsSession().filter(e => fiche(e.id,cours).valide).length;
  // Signature de l’enseignant (07/12/2026) : quand toutes ses fiches du groupe sont validées pour la session, il signe une fois.
  // Le site garde l’état ; la page vérifie en plus qu’aucune fiche n’a changé depuis le chargement (sinon : à refaire).
  // Maquette sans site : la signature reste en mémoire, cours par cours.
  const signatureActive = !saisieDirection && (!serveur || (organisation && !serveur.direction && Boolean(serveur.donnees?.signature)));
  let signature = serveur?.donnees?.signature || {sessions:{}, derniere:null};
  const coursSignature = () => {
    const notent = IFCEvaluation.coursEvaluateurs(ref).map(c => c.id);
    return (serveur ? comptes.map(c => c.id) : [etat.role]).filter(id => notent.includes(id));
  };
  function fichesSignature(session = etat.session) {
    let attendues = 0, validees = 0;
    const revisions = [];
    for (const cours of coursSignature()) for (const e of etudiants) {
      if (session === 2 && !(session2(e.id) && concerneS2(e.id, cours))) continue;
      attendues++;
      const f = fiche(e.id, cours, session);
      if (f.valide) { validees++; revisions.push(cours + ':' + e.id + ':' + (f.revision || 0)); }
    }
    return {attendues, validees, peut:attendues > 0 && validees === attendues, cle:revisions.sort().join('|')};
  }
  const cleSignature = (session = etat.session) => serveur ? String(session) : session + ':' + etat.role;
  const signeesAuChargement = {};
  for (const s of [1, 2]) if (signature.sessions?.[s]?.signee?.valide) signeesAuChargement[s] = null;
  function etatSignature(session = etat.session) {
    const f = fichesSignature(session);
    const cle = cleSignature(session);
    // Première lecture : on retient les fiches que couvre la signature reçue du site.
    if (cle in signeesAuChargement && signeesAuChargement[cle] === null) signeesAuChargement[cle] = f.cle;
    const signee = signature.sessions?.[cle]?.signee || null;
    return {...f, signee, tient:Boolean(signee?.valide) && f.peut && signeesAuChargement[cle] === f.cle};
  }
  const dateHeure = iso => new Date(String(iso).replace(' ', 'T') + (String(iso).includes('Z') || String(iso).includes('+') ? '' : 'Z'))
    .toLocaleDateString('fr-BE',{day:'numeric',month:'long',year:'numeric'});
  // Bloc « Signer mes fiches » : sous la liste et dans la barre de la grille, à la place de « Toutes vos fiches sont validées ».
  function blocSignature(compact = false) {
    if (!signatureActive || chef() || !nomCours(etat.role)) return '';
    const s = etatSignature();
    const lecture = serveur?.lectureSeule && !essaiLocal;
    if (!s.peut) {
      if (!s.signee || !s.validees) return '';
      return `<p class="message signature-etat">Une fiche a changé depuis votre signature du ${h(dateHeure(s.signee.date))}. Quand toutes vos fiches seront validées, signez de nouveau.</p>`;
    }
    const classe = compact ? 'btn' : 'btn primary';
    if (s.tient) return `<p class="message signature-etat"><span class="badge A">Signées</span> Vos fiches de ce groupe sont signées depuis le ${h(dateHeure(s.signee.date))}.</p>`;
    if (lecture) return `<p class="message signature-etat">${s.signee ? 'Signature à refaire : une fiche a changé depuis la signature.' : 'Toutes les fiches sont validées, pas encore signées.'}</p>`;
    const texte = s.signee ? `Une fiche a changé depuis votre signature du ${h(dateHeure(s.signee.date))}.` : compact ? 'Toutes vos fiches sont validées.'
      : 'Toutes vos fiches sont validées. Signez-les : votre signature figurera sur les grilles et les motivations.';
    return `<div class="message signature-etat"><span>${texte}</span>${bouton(s.signee ? 'Signer de nouveau' : 'Signer mes fiches', 'data-signer', classe)}</div>`;
  }
  // Signatures sur les feuilles imprimées (étape 2, 07/12/2026) : seule la direction imprime ces feuilles (Direction en ligne, T:)
  // et reçoit les signatures de tous les enseignants du groupe. La grille ne porte pas de case pour la direction.
  const signaturesGroupe = () => serveur ? serveur.donnees?.signatures || null : signature.feuilles || null;
  // Maquette : une signature par cours (chaque cours y joue un enseignant).
  function signatureLocale(image) {
    const s = etat.session, f = signature.feuilles || {enseignants:[], sessions:{1:{}, 2:{}}};
    const id = etat.role, nom = nomProf(etat.role);
    const empreinte = {};
    for (const cours of coursSignature()) for (const e of etudiants) {
      const x = fiche(e.id, cours, s);
      if (x.valide) (empreinte[cours] ||= {})[e.id] = x.revision ?? 0;
    }
    const cours = coursSignature();
    return {enseignants:[...f.enseignants.filter(p => p.id !== id), {id, nom, cours}],
      sessions:{...f.sessions, [s]:{...(f.sessions?.[s] || {}), [id]:{date:new Date().toISOString(), empreinte, image:image || null}}}};
  }
  function signaturesFeuille(id, enS2, s2) {
    const source = signaturesGroupe();
    if (!source || saisieDirection) return '';
    const cases = IFCEvaluation.signaturesFeuille(ref, source, id, dossiers[id], enS2 ? s2 : null, enS2 ? s2.reprises : []);
    const textes = {signee:c => 'Signé le ' + dateHeure(c.date), refaire:() => 'Signature à refaire : fiche modifiée après la signature',
      absente:() => 'Non signée', direction:c => 'Encodée par la direction' + (c.date ? ' le ' + dateCourte(c.date) : '')};
    const zone = c => c.etat === 'signee'
      ? (c.image ? `<img src="${h(c.image)}" alt="Signature de ${h(c.nom)}">` : '<span>Signée électroniquement</span>')
      : c.etat === 'direction' ? '<span>Encodée par la direction</span>' : '';
    // Pas de case « La direction » sur la grille individuelle (directeur, 08/12/2026) : seulement les enseignants.
    if (!cases.length) return '';
    return `<section class="sheet-signatures" aria-label="Signatures">${cases.map(c => `<div class="sheet-signature" data-signature-etat="${c.etat}">
        <div class="sheet-signature-zone">${zone(c)}</div><b>${h(c.nom)}</b><small>${h(textes[c.etat](c))}</small></div>`).join('')}</section>`;
  }
  // Fiches validées dans ce cours, mais pas encore dans les autres cours de l’enseignant : on le dit, sans bouton.
  function resteAutresCours() {
    if (!signatureActive || !serveur) return '';
    const s = etatSignature();
    const reste = s.attendues - s.validees;
    return !s.peut && reste > 0 && coursSignature().length > 1 && totalValides(etat.role) === etudiantsSession().length
      ? ` Il reste ${reste} fiche${reste > 1 ? 's' : ''} dans vos autres cours avant de pouvoir signer.` : '';
  }
  const dateCourte = iso => iso ? new Date(iso+'T12:00:00').toLocaleDateString('fr-BE',{day:'numeric',month:'long',year:'numeric'}) : '';
  // Copie de secours de la saisie, le temps de l’onglet : elle survit à un rechargement ou à une reconnexion.
  const cleSecours = (id, cours) => ['ifc-evaluations-secours', navigationAnnuelle?.annee || 'demo', serveur?.donnees?.groupe || 'demo',
    etat.session, cours, id].join(':');
  const lireSecours = (id, cours) => { if (essaiLocal) return null; try { return JSON.parse(sessionStorage.getItem(cleSecours(id, cours)) || 'null'); } catch { return null; } };
  const oublierSecours = (id, cours) => { try { sessionStorage.removeItem(cleSecours(id, cours)); } catch {} };
  const chef = () => etat.role === 'direction';
  const bouton = (texte, attrs, classe='btn') => `<button type="button" class="${classe}" ${attrs}>${texte}</button>`;
  const option = (id, lib, current) => `<option value="${h(id)}"${id===current?' selected':''}>${h(lib)}</option>`;
  const entete = (titre, sousTitre, action='') => `<div class="page-title"><div><div class="edition">Institut Fernand Cocq · ${h(ref.annee)} ${piloteGips || organisation ? '' : '<b>DÉMO</b>'}</div><h1>${titre}</h1><p>${sousTitre}</p></div>${action}</div>`;
  const progress = (n, total, label) => `<progress value="${n}" max="${total}" aria-label="${h(label)}"></progress>`;
  const annonce = () => `<p id="message" class="message" role="status">${h(message)}</p>`;
  const choixEtudiant = () => `<label class="picker">Étudiant <select id="choix-etudiant">${etudiants.map(e=>option(e.id,e.nom,etat.etudiant)).join('')}</select></label>`;

  function suiviCours() {
    const options = comptes.filter(c => c.actif !== false);
    return `${entete('Suivi par cours',h(ref.titre)+' · UE '+h(ref.code)+' · '+h(groupe))}
      <section class="panel questions">
        <div class="panel-top"><h2>Responsable de l’UE</h2><small>${h(ref.annee)} · ${h(groupe)}</small></div>
        <form id="coordination" class="filters">
          <label>Enseignant responsable<select name="responsable" required>
            ${option('','À désigner',responsable)}${options.map(c=>option(c.id,c.nom+' · '+nomCours(c.id).court,responsable)).join('')}
          </select></label>
          <button type="submit" class="btn primary">Enregistrer le responsable</button>
          ${annonce()}
        </form>
      </section>${tableauCours()}`;
  }

  function tableauCours() {
    return `<section class="panel"><div class="panel-top"><h2>Avancement par cours</h2><small>Fiches validées</small></div><div class="courses">
    ${ref.cours.map(c => {
      const n = totalValides(c.id);
      return `<div class="course"><div><b>${h(c.court)}</b><small>${h([nomProf(c.id),periodesCours(c)].filter(Boolean).join(' · '))}</small></div><div class="meter"><span>${n} / ${etudiants.length}</span>${progress(n,etudiants.length,c.court)}</div>${serveur ? '' : bouton('Voir →',`data-prof="${c.id}" aria-label="Voir l’espace ${h(c.court)}"`,'btn subtle')}</div>`;
    }).join('')}</div></section>`;
  }

  // « Contexte : sujet » s’affiche avec le sujet en titre et le contexte en dessous, comme pour l’UE pilote.
  const titreUe = (() => {
    const titre = String(ref.titre || '');
    const i = titre.lastIndexOf(' : ');
    if (i < 0) return {principal: titre, contexte: ''};
    const sujet = titre.slice(i + 3).trim();
    return {principal: sujet.charAt(0).toUpperCase() + sujet.slice(1), contexte: titre.slice(0, i).trim()};
  })();

  function accueil() {
    const data = lignes();
    const a = data.filter(r => r.resultat === 'A').length;
    const na = data.filter(r => r.resultat === 'NA').length;
    const manque = data.filter(r => r.compte.manquants > 0);
    const total = ref.cours.reduce((n,c) => n+totalValides(c.id),0);
    const max = etudiants.length*ref.cours.length;
    return `${entete('Vue d’ensemble',h(ref.titre),bouton('Ouvrir les étudiants <span aria-hidden="true">→</span>','data-vue="etudiants"','btn primary'))}
      <div class="overview">
        <section class="hero"><div class="eyebrow"><span class="section-pill">${h(ref.section)}</span><span>UE ${h(ref.code)}</span></div>
          <h2>${h(titreUe.principal)}</h2>${titreUe.contexte ? `<p>${h(titreUe.contexte)}</p>` : ''}
          <p><b>Responsable de l’UE</b> · ${h(titreResponsable())}</p>
          <div class="hero-foot"><span>${h(groupe)} · Session 1</span><span>${ref.cours.length} cours · ${ref.cours.reduce((n,c)=>n+c.periodes,ref.autonomie)} périodes</span></div>
        </section>
        <section class="panel snapshot"><div class="panel-top"><h2>État du groupe</h2><small>Session 1</small></div>
          <div class="stats">
            ${[['tous',data.length,'Étudiants'],['A',a,'Seuil atteint'],['NA',na,'Seuil non atteint'],['incomplet',data.length-a-na,'Bilan incomplet']].map(([key,n,label])=>`<button type="button" class="stat" data-filtre="${key}"><span>${label}</span><b>${n}</b></button>`).join('')}
          </div>
          <div class="overall"><b>${total} fiches validées sur ${max}</b>${progress(total,max,'Fiches validées')}</div>
        </section>
      </div>
      <div class="lower">${tableauCours()}
        <section class="panel follow"><div class="panel-top"><h2>À compléter</h2><small>${manque.length} dossiers</small></div>
          ${manque.length?manque.slice(0,4).map(r=>`<button type="button" class="follow-row" data-grille="${r.id}"><span><b>${h(r.nom)}</b><small>${r.compte.manquants} critère(s) à valider</small></span><span aria-hidden="true">↗</span></button>`).join(''):'<p class="empty">Toutes les évaluations sont complètes.</p>'}
          ${manque.length?bouton('Voir les dossiers à compléter →','data-filtre="manquants"','btn subtle') : ''}
        </section>
      </div>`;
  }

  function tableEtudiants() {
    const liste = lignes().filter(r => {
      const match = etat.filtre === 'tous' || etat.filtre === r.resultat || etat.filtre === r.decision || (etat.filtre === 'manquants' && r.compte.manquants);
      return match && norm(r.nom+' '+matricule(r.id)).includes(norm(etat.texte));
    });
    return `<div class="count">${liste.length} étudiant(s) sur ${etudiants.length}</div>
    ${liste.length ? `<div class="table-wrap"><table><thead><tr><th>Étudiant</th><th>Critères <small>A / NA / restants</small></th><th>Acquis <small>${h(ref.acquis.map(a => a.id).join(' · '))}</small></th><th>Seuil de réussite</th><th>Cote proposée</th><th>Conseil des études</th><th>Grille</th></tr></thead><tbody>
        ${liste.map(r=>`<tr><th scope="row">${h(r.nom)}<small>${h(matricule(r.id))}</small></th><td>${r.compte.A} / ${r.compte.NA} / ${r.compte.manquants}</td>
          <td><div class="dots">${Object.entries(r.acquis).map(([id,val])=>`<span class="badge ${val}" title="${id} · ${libelles[val]}" aria-label="${id} · ${libelles[val]}">${id}</span>`).join('')}</div></td>
          <td>${badge(r.resultat,{A:'Atteint',NA:'Non atteint',incomplet:'Incomplet'}[r.resultat])}</td>
          <td>${r.pourcentage !== null ? fmt(r.pourcentage)+' / 100' : r.seuil === 50 ? 'En attente' : '—'}</td><td>${h(decisions[r.decision] || 'En attente')}</td><td>${bouton('Ouvrir →',`data-grille="${r.id}" aria-label="Ouvrir la grille de ${h(r.nom)}"`,'btn subtle')}</td></tr>`).join('')}
        </tbody></table></div>` : '<p class="empty">Aucun étudiant ne correspond à la recherche.</p>'}`;
  }

  function recherche(filtres = '') {
    return `<div class="filters"><label>Rechercher un étudiant<input id="recherche" type="search" value="${h(etat.texte)}" placeholder="Nom ou identifiant"></label>${filtres}</div>`;
  }

  function listeEtudiants() {
    const options = [['tous','Tous les étudiants'],['manquants','Évaluations manquantes'],['incomplet','Bilan incomplet'],['A','Tous les acquis maîtrisés'],['NA','Au moins un acquis non maîtrisé'],['ajourne','Ajournés'],['refus','Refusés'],['reussite','Réussites']];
    return `${entete('Étudiants',h(ref.titre)+' · UE '+h(ref.code)+' · '+h(groupe)+' · Session 1')}
      <section class="panel list-panel">${recherche(`<label>Filtrer les dossiers<select id="filtre">${options.map(([id,lib])=>option(id,lib,etat.filtre)).join('')}</select></label>`)}
        <div id="resultats" aria-live="polite">${tableEtudiants()}</div></section>`;
  }

  // Accueil enseignant : un aperçu de chaque groupe attribué, avec l’avancement de ses fiches.
  // Ordre des promotions réglé par la direction sur T: ; un bloc commun (« AUXI4 · TB1 ») suit sa première promotion ; sans promotion à la fin.
  function comparerPromotions(a, b) {
    const ordreEcole = navigationAnnuelle?.ordrePromotions || [];
    const rang = cle => { const i = ordreEcole.indexOf(cle.split(' · ')[0]); return i < 0 ? 9999 : i; };
    return (a === '') - (b === '') || rang(a) - rang(b) || a.split(' · ').length - b.split(' · ').length || a.localeCompare(b, 'fr', {numeric:true});
  }
  // Les groupes sont rangés par promotion GIPS (TB1, AUXI4…) ; une UE commune à deux promotions forme son propre bloc.
  function mesGroupes() {
    const n = navigationAnnuelle;
    if (!n?.groupes?.length || n.direction) return '';
    const blocs = new Map();
    for (const g of n.groupes) {
      const cle = (g.promotions || []).join(' · ');
      if (!blocs.has(cle)) blocs.set(cle, []);
      blocs.get(cle).push(g);
    }
    const ordre = [...blocs.keys()].sort(comparerPromotions);
    const sections = n.sectionsPromotions || {};
    const carte = g => {
      const a = g.avancement || {valides:0, attendues:0};
      const actuel = g.id === n.groupe;
      return `<button type="button" class="groupe-carte" data-groupe="${h(g.id)}"${actuel?' aria-current="true"':''}>
        <b>${h(g.titre)}</b><small>${h(g.id)}${g.fin ? ' · fin le '+h(dateCourte(g.fin)) : ''}</small>
        <span class="groupe-avancement"><span>${a.valides} / ${a.attendues} fiches validées</span>${progress(a.valides, Math.max(a.attendues,1), 'Fiches validées '+g.id)}</span>${actuel ? '<span class="groupe-ouvert">Groupe ouvert</span>' : ''}</button>`;
    };
    const avecPromotions = ordre.some(cle => cle !== '');
    const titreBloc = (cle, liste, balise = 'h3') => avecPromotions ? `<${balise} class="promotion-titre">${cle ? h(cle) : balise === 'h4' ? 'Sans promotion' : 'Autres groupes'}<small>${liste.length}</small></${balise}>` : '';
    const bloc = (cle, liste, balise) => `<div class="promotion-bloc">${titreBloc(cle, liste, balise)}<div class="mes-groupes-liste">${
      [...liste].sort((a, b) => String(a.titre).localeCompare(String(b.titre), 'fr', {numeric:true})).map(carte).join('')}</div></div>`;
    let contenu;
    if (Object.values(sections).some(Boolean)) {
      // Sections réglées sur T: : section, puis promotion (ordre de l’école) ; sans section ni promotion : « Autres groupes » à la fin.
      const parPromotion = new Map();
      for (const g of n.groupes) for (const c of g.promotions?.length ? g.promotions : ['']) {
        if (!parPromotion.has(c)) parPromotion.set(c, []);
        parPromotion.get(c).push(g);
      }
      const parSection = new Map();
      for (const c of [...parPromotion.keys()].sort(comparerPromotions)) {
        const s = c && sections[c] || '';
        if (!parSection.has(s)) parSection.set(s, []);
        parSection.get(s).push(c);
      }
      const nomsSections = [...parSection.keys()].sort((a, b) => (a === '') - (b === ''));
      contenu = nomsSections.map(s => `<section class="section-bloc"><h3 class="section-titre">${s ? h(s) : 'Autres groupes'}</h3>
        <div class="promotions-grille">${parSection.get(s).map(c => bloc(c, parPromotion.get(c), 'h4')).join('')}</div></section>`).join('');
    } else {
      contenu = `<div class="promotions-grille${ordre.length === 1 ? ' un-bloc' : ''}">${ordre.map(cle => bloc(cle, blocs.get(cle), 'h3')).join('')}</div>`;
    }
    // Repliable : le navigateur se souvient si l’enseignant l’a refermé (préférence d’affichage seulement).
    let ferme = false;
    try { ferme = localStorage.getItem('ifc-evaluations-mes-groupes') === 'ferme'; } catch {}
    const ouvert = n.groupes.find(g => g.id === n.groupe);
    return `<details class="panel mes-groupes" data-mes-groupes${ferme ? '' : ' open'}><summary class="panel-top"><h2>Mes groupes</h2><span class="groupe-actuel">${ouvert ? 'Groupe ouvert : ' + h(ouvert.titre) : ''}</span><small>${n.groupes.length} groupe${n.groupes.length > 1 ? 's' : ''} · ${h(n.annee)}</small></summary>
      ${contenu}</details>`;
  }

  // Date de l’examen du cours ouvert (directeur, 08/12/2026) : une par cours et par session, obligatoire pour valider.
  const dateExamen = (cours, session = etat.session) => datesExamen?.[session]?.[cours] || '';
  function champDateExamen() {
    const cours = nomCours(etat.role);
    if (!cours) return '';
    const lecture = coursLectureSeule(cours.id) || Boolean(encodageClos);
    const valeur = dateExamen(cours.id);
    return `<div class="date-examen"><label>Date de l’examen${saisieDirection ? ' · ' + h(cours.court || cours.nom) : ''}
      <input type="date" data-date-examen value="${h(valeur)}"${lecture ? ' disabled' : ''}></label>
      <small data-date-examen-etat role="status">${valeur ? '' : lecture ? 'Non indiquée.' : 'À indiquer avant de valider vos fiches.'}</small></div>`;
  }
  async function enregistrerDateExamen(champ) {
    const cours = etat.role, session = etat.session, date = champ.value;
    const etatTexte = champ.closest('.date-examen')?.querySelector('[data-date-examen-etat]');
    if (!date) { champ.value = dateExamen(cours); return; }
    try {
      // Essai d’encodage : la date reste à l’écran, rien ne part.
      if (serveur && !essaiLocal) await sauvegarderServeur('evaluation', {action:'examen', cours, session, date, versionGrille:ref.version});
      (datesExamen[session] ||= {})[cours] = date;
      if (!serveur) sauvegarderLocal(dossiers, responsable);
      if (etatTexte) { etatTexte.textContent = 'Date enregistrée.'; etatTexte.classList.remove('error'); }
    } catch (erreur) {
      champ.value = dateExamen(cours);
      if (etatTexte) { etatTexte.textContent = erreur.message || 'Date non enregistrée.'; etatTexte.classList.add('error'); }
    }
  }
  // Grille imprimée : la date de l’examen, une seule si tous les cours évalués ont la même, sinon une par cours.
  // Seconde session : seulement les cours réévalués.
  function datesExamenFeuille(enS2, reprises) {
    const session = enS2 ? 2 : 1;
    const dates = IFCEvaluation.coursEvaluateurs(ref).filter(c => !enS2 || ref.criteres.some(k => k.cours === c.id && reprises.includes(k.acquis)))
      .map(c => ({c, d:dateExamen(c.id, session)}));
    const connues = [...new Set(dates.map(x => x.d).filter(Boolean))];
    if (!connues.length) return {titre:'Date de l’examen', texte:'Non indiquée'};
    if (connues.length === 1 && dates.every(x => x.d)) return {titre:'Date de l’examen', texte:dateCourte(connues[0])};
    return {titre:'Dates des examens', texte:dates.map(x => (x.c.court || x.c.nom) + ' : ' + (x.d ? dateCourte(x.d) : 'non indiquée')).join(' · ')};
  }

  function choixSession() {
    if (!etudiants.some(e => session2(e.id) && concerneS2(e.id))) return '';
    return `<div class="sessions filtres-grille" role="group" aria-label="Session">${[1,2].map(s =>
      `<button type="button" class="btn" data-session="${s}" aria-pressed="${etat.session===s}">Session ${s}</button>`).join('')}</div>`;
  }

  function listeProf() {
    const cours = nomCours(etat.role);
    const n = totalValides(cours.id);
    const total = etudiantsSession().length;
    const aFaire = etudiantsSession().filter(e => !fiche(e.id,etat.role).valide && !verrouillee(e.id,etat.role));
    const continuer = encodageClos
      ? `<p class="message">L’encodage est clôturé par la direction depuis le ${h(dateCourte(encodageClos))}. Vos fiches sont en lecture seule.</p>${blocSignature()}`
      : aFaire.length ? `<div class="continuer">${bouton('Continuer : '+aFaire.length+' étudiant'+(aFaire.length>1?'s':'')+' à évaluer →',`data-fiche="${h(aFaire[0].id)}"`,'btn primary')}</div>${blocSignature()}`
      : blocSignature() || `<p class="message">Toutes vos fiches sont validées. Vous pouvez encore les modifier tant que la direction n’a pas clôturé l’encodage.${resteAutresCours()}</p>`;
    return `${entete('Mes évaluations',h([cours.nom,ref.titre,groupe].filter(Boolean).join(' · ')))}
      ${mesGroupes()}${choixSession()}${bandeauLecture()}${serveur?.lectureSeule && !essaiLocal ? '' : aideEncodage() + `<section class="panel aide-onglet" aria-labelledby="aide-onglet-titre"><h2 id="aide-onglet-titre">Comment ça marche</h2>${texteAide()}</section>`}${champDateExamen()}${continuer}
      <div class="panel progress-panel"><div><b>${n} étudiants évalués sur ${total}</b><small>Session ${etat.session} · ${h(nomProf(cours.id))}${(serveur?.donnees.estResponsable || responsable === cours.id) ? ' · Responsable de l’UE' : ''}</small></div>${progress(n,Math.max(total,1),'Évaluations validées')}</div>
      <section class="panel list-panel">${recherche()}<div id="resultats" aria-live="polite">${tableProf()}</div></section>`;
  }

  // Aide en trois étapes, repliable ; le navigateur se souvient si l’enseignant l’a refermée.
  function aideEncodage() {
    let fermee = true;
    try { fermee = localStorage.getItem('ifc-evaluations-aide') !== 'ouverte'; } catch {}
    return `<details class="panel aide-encodage" data-aide${fermee ? '' : ' open'}><summary>Comment ça marche</summary>${texteAide()}</details>`;
  }
  function texteAide() {
    return `<ol>
      <li><b>Ouvrez un étudiant</b>, ou cliquez sur <b>Continuer</b> pour aller au prochain à évaluer.</li>
      <li><b>Pour chaque critère, donnez Acquis ou Non acquis</b> (dans la grille du groupe : un clic sur la case, ou les touches A et N). Un non acquis demande une courte justification ; il n’y a alors pas de points de maîtrise.</li>
      <li><b>Donnez les points de maîtrise</b> (tapez-les ; sur téléphone, faites glisser la jauge), puis <b>Valider et suivant</b>.</li></ol>
      <p>Tout s’enregistre au fur et à mesure. Une fiche validée reste modifiable tant que la direction n’a pas clôturé l’encodage.</p>`;
  }
  function tableProf() {
    // Les fiches à faire d’abord, puis les fiches validées, chaque bloc dans l’ordre alphabétique.
    const aFaire = e => !fiche(e.id,etat.role).valide && !verrouillee(e.id,etat.role);
    const base = [...etudiantsSession().filter(aFaire), ...etudiantsSession().filter(e => !aFaire(e))];
    const liste = base.filter(e => norm(e.nom+' '+matricule(e.id)).includes(norm(etat.texte)));
    return `<div class="count">${liste.length} étudiant(s) sur ${base.length}</div>
      ${liste.length?`<div class="table-wrap"><table><thead><tr><th>Étudiant</th><th>Évaluation</th><th>Fiche</th></tr></thead><tbody>
      ${liste.map(e=>{
        const f = fiche(e.id,etat.role);
        return `<tr><th scope="row">${h(e.nom)}<small>${h(matricule(e.id))}</small></th><td>${statutFiche(e.id)}</td><td>${bouton(f.valide?'Consulter →':'Évaluer →',`data-fiche="${e.id}" aria-label="${f.valide?'Consulter':'Évaluer'} ${h(e.nom)}"`,'btn subtle')}</td></tr>`;
      }).join('')}</tbody></table></div>`:'<p class="empty">Aucun étudiant trouvé.</p>'}`;
  }
  // Statut de la fiche d’un étudiant pour le cours ouvert : À faire → Commencée → Validée, puis En modification ou Conseil passé.
  function statutFiche(id) {
    const f = fiche(id, etat.role);
    const contenu = Object.values(f.notes).some(n => n.etat || n.observation) || Object.values(f.maitrise).some(Boolean);
    return verrouillee(id, etat.role) ? badge('verrou','Conseil passé') : f.rouverte ? badge('incomplet','En modification')
      : f.valide ? badge('A','Validée') : contenu ? badge('incomplet','Commencée') : badge('vide','À faire');
  }

  // Critères que l’enseignant évalue dans cette session : en seconde session, ceux des acquis à représenter.
  const criteresSession = (id, cours) => ref.criteres.filter(c => c.cours === cours
    && (etat.session !== 2 || (session2(id)?.reprises || []).includes(c.acquis)));
  // Prochain étudiant à évaluer après celui-ci (ordre de la liste, en repartant du début).
  const prochainAFaire = id => {
    const liste = etudiantsSession();
    const i = liste.findIndex(e => e.id === id);
    return [...liste.slice(i + 1), ...liste.slice(0, Math.max(i, 0))]
      .find(e => !fiche(e.id, etat.role).valide && !verrouillee(e.id, etat.role))?.id || '';
  };
  const voisins = id => {
    const liste = etudiantsSession();
    const i = liste.findIndex(e => e.id === id);
    return {precedent: liste[i-1]?.id || '', suivant: liste[i+1]?.id || ''};
  };

  // Jauge des points (fiche par élève, surtout sur téléphone) : au demi-point ; tant qu’elle n’a pas bougé, « Pas encore noté ».
  const texteJauge = (val, max) => val === '' || val === null || val === undefined ? 'Pas encore noté' : fmt(Number(val)) + ' / ' + fmt(max);
  // Échec d’enregistrement : bandeau rouge avec Réessayer ; la saisie reste à l’écran et dans la copie de secours de l’onglet.
  let dernierEssai = null;
  function afficherEchec(formulaire, erreur, bouton) {
    formulaire.querySelector('[data-echec]')?.remove();
    const bandeau = document.createElement('div');
    bandeau.className = 'bandeau-erreur';
    bandeau.setAttribute('role', 'alert');
    bandeau.dataset.echec = '';
    bandeau.innerHTML = `<p><b>Non enregistré.</b> ${h(erreur.message || 'Enregistrement impossible.')} Votre saisie reste à l’écran.</p>`
      + (erreur.session && navigationAnnuelle?.url
        ? `<a class="btn" href="${h(navigationAnnuelle.url)}">Se reconnecter</a>`
        : '<button type="button" class="btn" data-reessayer>Réessayer</button>');
    formulaire.querySelector('.form-actions').before(bandeau);
    dernierEssai = bouton || null;
    const indicateur = formulaire.querySelector('[data-auto-etat]');
    if (indicateur) indicateur.textContent = 'Non enregistré';
  }
  // Pop-up de signature : dessin au doigt, à la souris ou au stylet, ou reprise de la dernière signature ; confirmation obligatoire.
  function ouvrirSignature() {
    const s = etatSignature();
    if (!s.peut) return;
    const cours = coursSignature().map(id => nomCours(id)?.court || nomCours(id)?.nom || id);
    const derniere = signature.derniere;
    const boite = document.createElement('dialog');
    boite.className = 'signature-dialogue';
    boite.setAttribute('aria-labelledby', 'signature-titre');
    boite.innerHTML = `<form method="dialog" data-signature-form>
      <h2 id="signature-titre">Signer mes fiches</h2>
      <p class="signature-contexte"><b>${h(serveur?.donnees?.groupe || groupe)}</b> · ${h(cours.join(', '))}${etat.session === 2 ? ' · Seconde session' : ''}<br>
        ${s.validees} fiche${s.validees > 1 ? 's' : ''} validée${s.validees > 1 ? 's' : ''} sur ${s.attendues}</p>
      ${derniere ? `<div class="signature-choix" role="group" aria-label="Signature">
        ${bouton('Reprendre ma signature', 'data-signature-mode="reprendre" aria-pressed="true"')}${bouton('Dessiner une nouvelle', 'data-signature-mode="dessin" aria-pressed="false"')}</div>
        <div class="signature-reprise" data-signature-reprise><img src="${h(derniere)}" alt="Votre dernière signature"></div>` : ''}
      <div class="signature-zone" data-signature-zone${derniere ? ' hidden' : ''}>
        <canvas aria-label="Zone de signature : signez avec le doigt, la souris ou un stylet"></canvas>
        <span class="signature-invite" aria-hidden="true">Signez ici</span>
        ${bouton('Effacer', 'data-signature-effacer', 'btn subtle')}
      </div>
      <label class="signature-confirme"><input type="checkbox" data-signature-confirme> Je confirme mes évaluations pour ce groupe.</label>
      <p class="message" role="status" data-signature-message>${essaiLocal || !serveur ? 'Essai : la signature n’est pas envoyée au site.' : ''}</p>
      <div class="signature-actions">${bouton('Annuler', 'data-signature-annuler', 'btn subtle')}<button type="submit" class="btn primary" data-signature-ok disabled>Signer</button></div>
    </form>`;
    document.body.append(boite);
    const canvas = boite.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    let mode = derniere ? 'reprendre' : 'dessin';
    let traits = 0, boiteTrace = null, enCours = null;
    const valider = () => {
      boite.querySelector('[data-signature-ok]').disabled = !boite.querySelector('[data-signature-confirme]').checked || (mode === 'dessin' && !traits);
      boite.querySelector('.signature-invite').hidden = traits > 0;
    };
    const preparer = () => {
      const r = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(r.width * ratio));
      canvas.height = Math.max(1, Math.round(r.height * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111';
      traits = 0; boiteTrace = null; valider();
    };
    const point = e => { const r = canvas.getBoundingClientRect(); return {x:e.clientX - r.left, y:e.clientY - r.top}; };
    const etendre = p => {
      boiteTrace = boiteTrace ? {x1:Math.min(boiteTrace.x1, p.x), y1:Math.min(boiteTrace.y1, p.y), x2:Math.max(boiteTrace.x2, p.x), y2:Math.max(boiteTrace.y2, p.y)}
        : {x1:p.x, y1:p.y, x2:p.x, y2:p.y};
    };
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      enCours = point(e);
      etendre(enCours);
      ctx.beginPath(); ctx.moveTo(enCours.x, enCours.y); ctx.lineTo(enCours.x + 0.1, enCours.y + 0.1); ctx.stroke();
    });
    canvas.addEventListener('pointermove', e => {
      if (!enCours) return;
      const p = point(e);
      ctx.beginPath(); ctx.moveTo(enCours.x, enCours.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      etendre(p);
      enCours = p;
    });
    const finTrait = () => { if (!enCours) return; enCours = null; traits++; valider(); };
    canvas.addEventListener('pointerup', finTrait);
    canvas.addEventListener('pointercancel', finTrait);
    // L’image envoyée : le tracé seul, recadré, au plus 600 × 200 px (fond transparent).
    const image = () => {
      const ratio = canvas.width / canvas.getBoundingClientRect().width;
      const marge = 6;
      const x = Math.max(0, (boiteTrace.x1 - marge) * ratio), y = Math.max(0, (boiteTrace.y1 - marge) * ratio);
      const l = Math.min(canvas.width - x, (boiteTrace.x2 - boiteTrace.x1 + 2 * marge) * ratio), ht = Math.min(canvas.height - y, (boiteTrace.y2 - boiteTrace.y1 + 2 * marge) * ratio);
      const echelle = Math.min(1, 600 / l, 200 / ht);
      const sortie = document.createElement('canvas');
      sortie.width = Math.max(40, Math.round(l * echelle));
      sortie.height = Math.max(20, Math.round(ht * echelle));
      sortie.getContext('2d').drawImage(canvas, x, y, l, ht, (sortie.width - l * echelle) / 2, (sortie.height - ht * echelle) / 2, l * echelle, ht * echelle);
      return sortie.toDataURL('image/png');
    };
    const fermer = () => { boite.close(); boite.remove(); };
    boite.addEventListener('cancel', e => { e.preventDefault(); fermer(); });
    boite.addEventListener('change', valider);
    boite.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-signature-annuler')) fermer();
      if (b.hasAttribute('data-signature-effacer')) preparer();
      if (b.dataset.signatureMode) {
        mode = b.dataset.signatureMode;
        for (const x of boite.querySelectorAll('[data-signature-mode]')) x.setAttribute('aria-pressed', String(x === b));
        boite.querySelector('[data-signature-reprise]').hidden = mode !== 'reprendre';
        boite.querySelector('[data-signature-zone]').hidden = mode !== 'dessin';
        if (mode === 'dessin') preparer();
        valider();
      }
    });
    boite.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const ok = boite.querySelector('[data-signature-ok]');
      const info = boite.querySelector('[data-signature-message]');
      if (ok.disabled) return;
      ok.disabled = true;
      const valeurs = {session:etat.session, confirme:true, ...(mode === 'reprendre' ? {reprendre:true} : {image:image()})};
      try {
        let resultat;
        if (!serveur || essaiLocal) {
          // Maquette ou essai : rien ne part au site.
          resultat = {session:etat.session, etat:{...fichesSignature(), peutSigner:true, signee:{date:new Date().toISOString(), valide:true}}};
          if (mode === 'dessin' && !essaiLocal) signature.derniere = valeurs.image;
        } else {
          resultat = await sauvegarderServeur('signature', valeurs);
          if (mode === 'dessin') signature.derniere = valeurs.image;
        }
        const cle = cleSignature();
        signature.sessions = {...signature.sessions, [cle]:resultat.etat};
        // Maquette : la signature faite à l’écran apparaît sur les feuilles de la vue Direction (sur le site, la direction la reçoit du site).
        if (!serveur) signature.feuilles = signatureLocale(valeurs.image || signature.derniere);
        signeesAuChargement[cle] = fichesSignature().cle;
        fermer();
        message = essaiLocal ? 'Essai : signature faite à l’écran, rien n’est enregistré.' : 'Fiches signées. Merci.';
        render();
        const m = main.querySelector('#message');
        if (m) m.textContent = message;
        main.querySelector('.signature-etat')?.scrollIntoView({block:'nearest'});
      } catch (erreur) {
        info.textContent = erreur.message || 'La signature n’a pas été enregistrée.';
        info.classList.add('error');
        ok.disabled = false;
      }
    });
    boite.showModal();
    if (!derniere) preparer();
    valider();
  }
  // Lecture seule : un bandeau dit pourquoi on ne peut pas encoder et où le faire.
  function bandeauLecture() {
    if (!serveur?.lectureSeule || saisieDirection) return '';
    const n = navigationAnnuelle;
    if (essaiLocal) {
      const qui = n.essai ? n.essai.nom : n.enseignants.find(p => p.id === n.prof)?.nom || 'ce professeur';
      return `<p class="lecture-seule essai-local" role="note"><b>Essai : rien n’est enregistré.</b> Vous voyez l’espace de ${h(qui)} et vous pouvez encoder comme lui pour vérifier : `
        + `cases, justifications, points, validation. Rien ne part au site ; recharger la page efface tout.</p>`;
    }
    const prof = n?.direction && n.prof ? n.enseignants.find(p => p.id === n.prof)?.nom : '';
    const texte = n?.essai ? 'Compte d’essai : vous voyez l’espace de ' + n.essai.nom + ' tel qu’il le voit. Rien ne peut être encodé ici.'
      : prof ? 'Vue de ' + prof + ', en lecture seule : la direction voit son espace sans pouvoir encoder. Pour encoder à sa place : page IFC Évaluations sur T:, Suivi et Conseil, le groupe, puis « Saisir les fiches ».'
      : navigationAnnuelle?.annee ? 'Année ' + navigationAnnuelle.annee + ' en consultation : elle n’est plus l’année active, rien ne peut être modifié.'
      : 'Consultation en lecture seule : rien ne peut être modifié ici.';
    return `<p class="lecture-seule" role="note">${h(texte)}</p>`;
  }
  const compteAA = (liste, notes) => {
    const faits = liste.filter(c => notes[c.id]?.etat).length;
    return liste.every(c => notes[c.id]?.etat === 'A') ? `${faits}/${liste.length} · tout A` : `${faits}/${liste.length}`;
  };
  const compteCriteres = (criteres, notes) => {
    const n = v => criteres.filter(c => (notes[c.id]?.etat || '') === v).length;
    return `${n('A')} A · ${n('NA')} NA · ${n('')} à faire`;
  };

  // Encodage du groupe sur grand écran : tous les étudiants du cours dans une grille (A / NA par critère, regroupés par acquis),
  // l’étudiant choisi dans un panneau à droite. La grille ne fait que cocher les réponses du formulaire du panneau :
  // enregistrement automatique, contrôles, verrous et « Valider et suivant » restent ceux de la fiche.
  // La page reprend la fiche par élève sur téléphone et quand la grille ne tient pas dans la largeur.
  const criteresCours = () => ref.criteres.filter(c => c.cours === etat.role);
  const modeGrille = () => !chef() && !saisieDirection && ['prof','fiche'].includes(etat.vue) && Boolean(nomCours(etat.role))
    && largeurContenu() >= Math.max(960, 180 + criteresCours().length * largeurColonne() + 330);
  // Largeur utile de la page, sans ses marges intérieures.
  const largeurContenu = () => { const st = getComputedStyle(main); return main.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight); };
  // Colonnes de 36 px, resserrées à 32 px pour les grilles longues (jusqu’à 25 critères sur un écran de 1366 px).
  const largeurColonne = () => criteresCours().length > 18 ? 32 : 36;
  const largeurUtile = () => {
    const n = Math.max(criteresCours().length, 1);
    return Math.max(largeurColonne(), Math.min(150, Math.floor((largeurContenu() - 180 - 330 - 24) / n)));
  };
  const filtresGrille = [['tous','Tous'],['afaire','À faire'],['valides','Validées']];
  function encodageGroupe() {
    const cours = nomCours(etat.role);
    const liste = etudiantsSession();
    const aFaire = liste.filter(e => !fiche(e.id, etat.role).valide && !verrouillee(e.id, etat.role));
    // À l’ouverture de la liste, la grille se place sur le prochain étudiant à évaluer.
    if (etat.vue === 'prof' && aFaire.length && !aFaire.some(e => e.id === etat.etudiant)) etat.etudiant = aFaire[0].id;
    if (!liste.some(e => e.id === etat.etudiant)) etat.etudiant = liste[0]?.id;
    const n = totalValides(cours.id);
    const lectureCours = coursLectureSeule(cours.id) || Boolean(encodageClos);
    const groupesAA = ref.acquis.map(a => ({a, criteres:criteresCours().filter(c => c.acquis === a.id)})).filter(g => g.criteres.length);
    const colonnes = groupesAA.flatMap(g => g.criteres.map((c, i) => ({...c, debut:i === 0})));
    const ligne = e => {
      const f = fiche(e.id, etat.role);
      const modifiable = !f.valide && !verrouillee(e.id, etat.role) && !lectureCours;
      const reprises = etat.session === 2 ? (session2(e.id)?.reprises || []) : null;
      const cases = colonnes.map(c => {
        const classe = c.debut ? ' class="debut-aa"' : '';
        if (reprises && !reprises.includes(c.acquis)) return `<td${classe}><span class="cellule hors" title="Gardé de la première session"></span></td>`;
        const val = f.notes[c.id]?.etat || '';
        return `<td${classe}><button type="button" class="cellule" data-cellule="${h(c.id)}" data-etat="${val}"${modifiable ? '' : ' aria-disabled="true"'}
          aria-label="${h(c.id + ' · ' + e.nom + ' : ' + ({A:'acquis', NA:'non acquis'}[val] || 'à évaluer'))}">${val}</button></td>`;
      }).join('');
      return `<tr data-ligne="${h(e.id)}"${e.id === etat.etudiant ? ' aria-current="true"' : ''}><th scope="row"><button type="button" class="ligne-etudiant" data-fiche="${h(e.id)}"
        aria-label="${f.valide ? 'Consulter' : 'Évaluer'} ${h(e.nom)}"><b>${h(e.nom)}</b><span class="ligne-meta"><small>${h(matricule(e.id))}</small>${statutFiche(e.id)}</span></button></th>${cases}</tr>`;
    };
    const etatEncodage = encodageClos
      ? blocSignature(true) || `<p class="message">L’encodage est clôturé par la direction depuis le ${h(dateCourte(encodageClos))}. Vos fiches sont en lecture seule.</p>`
      : aFaire.length ? `<div class="continuer">${bouton('Continuer : '+aFaire.length+' étudiant'+(aFaire.length>1?'s':'')+' à évaluer →',`data-fiche="${h(aFaire[0].id)}"`)}</div>`
      : blocSignature(true) || `<p class="message">Toutes vos fiches sont validées. Vous pouvez encore les modifier tant que la direction n’a pas clôturé l’encodage.${resteAutresCours()}</p>`;
    return `${entete('Mes évaluations',h([cours.nom,ref.titre,groupe].filter(Boolean).join(' · ')))}
      ${choixSession()}${bandeauLecture()}${serveur?.lectureSeule && !essaiLocal ? '' : aideEncodage()}${champDateExamen()}
      <div class="encodage" data-encodage>
        <div class="encodage-tete">
        <div class="encodage-barre">
          ${navigationAnnuelle?.groupes?.length > 1 ? `<label class="barre-groupe">Groupe <select data-changer-groupe aria-label="Changer de groupe">${optionsGroupes(navigationAnnuelle)}</select></label>` : ''}
          <div class="meter"><span><b>${n} / ${liste.length}</b> fiches validées${(serveur?.donnees.estResponsable || responsable === cours.id) ? ' · responsable de l’UE' : ''}</span>${progress(n, Math.max(liste.length,1), 'Fiches validées')}</div>
          <label class="sr-only" for="recherche">Rechercher un étudiant</label><input id="recherche" type="search" value="${h(etat.texte)}" placeholder="Nom ou matricule">
          <div class="filtres-grille" role="group" aria-label="Afficher">${filtresGrille.map(([id, lib]) =>
            `<button type="button" class="btn" data-filtre-grille="${id}" aria-pressed="${(etat.filtreGrille || 'tous') === id}">${lib}</button>`).join('')}</div>
          ${etatEncodage}
        </div>
        <p class="critere-focus" aria-live="polite" data-critere-focus>${lectureCours ? 'Lecture seule : cliquez une case pour lire le libellé complet du critère.' : 'Cliquez une case : vide, puis A, puis NA. Au clavier : A, N, Suppr et les flèches.'}</p>
        </div>
        <div class="encodage-zone">
          <div class="encodage-grille">
            <table class="grille-groupe${largeurUtile() >= 110 ? ' avec-texte' : ''}" style="--col:${largeurUtile()}px"><thead>
              <tr><th scope="col" rowspan="2" class="col-etudiant">Étudiant</th>${groupesAA.map(g => `<th scope="colgroup" colspan="${g.criteres.length}" class="aa debut-aa" title="${h(g.a.titre)}">${h(g.a.id)}</th>`).join('')}</tr>
              <tr>${colonnes.map(c => `<th scope="col" class="code${c.debut ? ' debut-aa' : ''}" data-col="${h(c.id)}" title="${h(c.texte)}"><span class="code-id">${h(c.id)}</span>${largeurUtile() >= 110 ? `<span class="code-texte">${h(c.texte)}</span>` : ''}</th>`).join('')}</tr>
            </thead><tbody>${liste.map(ligne).join('')}</tbody></table>
            <p class="empty" data-grille-vide hidden>Aucun étudiant ne correspond. Effacez la recherche ou choisissez « Tous ».</p>
          </div>
          <aside class="encodage-panneau" aria-labelledby="panneau-titre">${etat.etudiant ? formulaire(true) : ''}</aside>
        </div>
      </div>`;
  }
  // Un seul défilement, celui de la page. La barre d’outils et le libellé du critère restent collés en haut ;
  // les en-têtes de la grille et le panneau se collent juste en dessous (hauteur mesurée).
  let observateurs = [];
  function ajusterHauteur() {
    const encodage = main.querySelector('[data-encodage]');
    const tete = encodage?.querySelector('.encodage-tete');
    if (!tete) return;
    encodage.style.setProperty('--haut-tete', tete.offsetHeight + 'px');
    encodage.style.setProperty('--haut-thead', (encodage.querySelector('.grille-groupe thead')?.offsetHeight || 60) + 'px');
  }
  function suivreBarre() {
    for (const o of observateurs) o.disconnect();
    observateurs = [];
    const tete = main.querySelector('.encodage-tete');
    if (!tete) return;
    const taille = new ResizeObserver(ajusterHauteur);
    taille.observe(tete);
    observateurs.push(taille);
    ajusterHauteur();
  }
  window.addEventListener('resize', ajusterHauteur);
  // Recherche et filtre de la grille : les lignes restent en place, seules celles qui ne correspondent pas sont masquées.
  function filtrerGrille() {
    const filtre = etat.filtreGrille || 'tous';
    let visibles = 0;
    for (const tr of main.querySelectorAll('.grille-groupe tbody tr')) {
      const id = tr.dataset.ligne;
      const e = etudiants.find(x => x.id === id);
      const f = fiche(id, etat.role);
      const garde = norm(e.nom + ' ' + matricule(id)).includes(norm(etat.texte))
        && (filtre === 'tous' || (filtre === 'valides' ? f.valide : !f.valide && !verrouillee(id, etat.role)));
      tr.hidden = !garde;
      if (garde) visibles++;
    }
    const vide = main.querySelector('[data-grille-vide]');
    if (vide) vide.hidden = visibles > 0;
  }
  // Une case reprend la réponse du formulaire de l’étudiant ouvert.
  function majCase(bouton, val) {
    const e = etudiants.find(x => x.id === bouton.closest('tr').dataset.ligne);
    bouton.dataset.etat = val;
    bouton.textContent = val;
    bouton.setAttribute('aria-label', bouton.dataset.cellule + ' · ' + e.nom + ' : ' + ({A:'acquis', NA:'non acquis'}[val] || 'à évaluer'));
  }
  function synchroniserGrille() {
    const form = main.querySelector('#evaluation');
    const ligneOuverte = main.querySelector(`.grille-groupe tr[data-ligne="${CSS.escape(etat.etudiant || '')}"]`);
    if (!form || !ligneOuverte) return;
    const notes = {};
    for (const b of ligneOuverte.querySelectorAll('.cellule[data-cellule]')) {
      const val = form.querySelector(`[name="etat-${CSS.escape(b.dataset.cellule)}"]:checked`)?.value || '';
      majCase(b, val);
      notes[b.dataset.cellule] = {etat:val};
    }
    const compte = main.querySelector('[data-compte-criteres]');
    if (compte) compte.textContent = compteCriteres(criteresSession(etat.etudiant, etat.role), notes);
  }
  // Donner une réponse dans la grille : pour un autre étudiant, sa fiche s’ouvre d’abord (la fiche ouverte est enregistrée).
  let apresRendu = null;
  let dernierMode = null;  // grille ou fiche au dernier affichage
  function appliquerCase(id, critere, val, avancer = false) {
    if (id !== etat.etudiant) {
      apresRendu = () => appliquerCase(id, critere, val, avancer);
      naviguer('fiche', {etudiant:id});
      return;
    }
    const radios = [...main.querySelectorAll(`#evaluation [name="etat-${CSS.escape(critere)}"]`)];
    const caseGrille = main.querySelector(`.grille-groupe tr[data-ligne="${CSS.escape(id)}"] [data-cellule="${CSS.escape(critere)}"]`);
    if (!radios.length || radios[0].matches(':disabled') || !caseGrille || caseGrille.getAttribute('aria-disabled') === 'true') return;
    for (const r of radios) r.checked = r.value === val;
    radios[0].dispatchEvent(new Event('change', {bubbles:true}));
    radios[0].dispatchEvent(new Event('input', {bubbles:true}));
    synchroniserGrille();
    (avancer ? caseVoisine(caseGrille, 'suite') : caseGrille)?.focus();
  }
  // Case voisine dans la grille : à droite, à gauche, au-dessus, en dessous, ou la suite (fin de ligne : étudiant suivant).
  function caseVoisine(caseGrille, sens) {
    const ligne = caseGrille.closest('tr');
    const cases = tr => [...tr.querySelectorAll('.cellule[data-cellule]')];
    const lignes = [...main.querySelectorAll('.grille-groupe tbody tr:not([hidden])')];
    const i = cases(ligne).indexOf(caseGrille), j = lignes.indexOf(ligne);
    if (sens === 'droite') return cases(ligne)[i + 1];
    if (sens === 'gauche') return cases(ligne)[i - 1];
    const autre = lignes[sens === 'haut' ? j - 1 : j + 1];
    const libre = b => b.getAttribute('aria-disabled') !== 'true';
    if (sens === 'suite') return cases(ligne).slice(i + 1).find(libre) || (autre && cases(autre).find(libre));
    return autre && (cases(autre)[i] || cases(autre).at(-1));
  }

  // La fiche d’un étudiant : en page entière (téléphone, saisie de la direction) ou dans le panneau de la grille du groupe.
  // Dans le panneau, les A / NA se donnent dans la grille : le formulaire garde les réponses et n’affiche que les justifications.
  function formulaire(panneau = false) {
    const f = fiche(etat.etudiant,etat.role);
    const cours = nomCours(etat.role);
    const verrou = verrouillee(etat.etudiant, cours.id);
    const lectureSeule = coursLectureSeule(cours.id) || verrou || Boolean(encodageClos);
    const criteres = criteresSession(etat.etudiant, cours.id);
    const titreAcquis = id => { const a = ref.acquis.find(x => x.id === id); return a ? a.id + ' · ' + a.titre : id; };
    const {precedent, suivant} = voisins(etat.etudiant);
    const d = decisionSession(etat.etudiant);
    const secours = !lectureSeule && lireSecours(etat.etudiant, cours.id);
    const repris = etat.session === 2 ? (session2(etat.etudiant)?.reprises || []) : [];
    const navigation = `<div class="fiche-navigation">${bouton('← Précédent', `data-fiche="${h(precedent)}"${precedent?'':' disabled'}`)}${bouton('Suivant →', `data-fiche="${h(suivant)}"${suivant?'':' disabled'}`)}${bouton('Mes évaluations','data-vue="prof"','btn subtle')}</div>`;
    // Saisie de la direction : passer d’un cours à l’autre pour le même étudiant, avec l’état de chaque fiche.
    const coursOnglets = ref.cours.filter(c => etat.session !== 2 || concerneS2(etat.etudiant, c.id));
    const ongletsCours = saisieDirection && coursOnglets.length > 1 ? `<div class="cours-fiche no-print" role="group" aria-label="Cours de cet étudiant">${coursOnglets.map(c => {
      const g = fiche(etat.etudiant, c.id);
      const libelle = g.valide ? badge('A','Validée') : Object.values(g.notes || {}).some(n => n.etat || n.observation) ? badge('incomplet','Brouillon') : badge('vide','À faire');
      return `<button type="button" data-cours-fiche="${h(c.id)}"${c.id === cours.id ? ' aria-current="true"' : ''}><b>${h(c.court || c.nom)}</b>${libelle}</button>`;
    }).join('')}</div>` : '';
    // Fiche par élève : critères regroupés par acquis quand il y en a plusieurs ; un acquis tout en A se replie.
    const question = c => {
      const n = f.notes[c.id] || {};
      return `<div class="question" data-critere="${h(c.id)}"><div class="question-title"><b>${c.id}</b><div><strong>${h(c.texte)}</strong><small>${h(titreAcquis(c.acquis))}</small></div></div>
        <fieldset class="choices choix-an"><legend class="sr-only">État du critère ${c.id}</legend>
        ${[['A','Acquis'],['NA','Non acquis']].map(([val,lib])=>`<label class="${val}"><input type="radio" name="etat-${c.id}" value="${val}" ${(n.etat||'')===val?'checked':''}>${lib}</label>`).join('')}
        </fieldset>
        <label class="justification"${n.etat==='NA'||n.observation?'':' hidden'}>Justification du non acquis<textarea name="note-${c.id}" rows="2" maxlength="2000" placeholder="Expliquez en une phrase ce qui manque.">${h(n.observation)}</textarea></label>
      </div>`;
    };
    const blocsAA = ref.acquis.map(a => ({a, criteres:criteres.filter(c => c.acquis === a.id)})).filter(b => b.criteres.length);
    const liste = etudiantsSession();
    const fleche = (sens, cible, libelle) => `<button type="button" class="btn" data-fiche="${h(cible)}" aria-label="${libelle}"${cible ? '' : ' disabled'}>`
      + `<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="${sens === 'haut' ? 'M4 10l4-4 4 4' : 'M4 6l4 4 4-4'}"/></svg></button>`;
    const tete = panneau
      ? `<div class="panneau-tete"><div><h2 id="panneau-titre" tabindex="-1">${h(nomEtudiant(etat.etudiant))}</h2>`
        + `<small>${h(matricule(etat.etudiant))} · ${liste.findIndex(e => e.id === etat.etudiant) + 1} sur ${liste.length}</small></div>`
        + `<div class="panneau-fleches">${fleche('haut', precedent, 'Étudiant précédent')}${fleche('bas', suivant, 'Étudiant suivant')}</div></div>`
      : entete(h(nomEtudiant(etat.etudiant)),h(cours.nom)+(etat.session===2?' · Seconde session':''),navigation) + ongletsCours;
    const sectionCriteres = panneau
      ? `<div class="sr-only" aria-hidden="true" data-radios-grille>${criteres.map(c => ['A','NA'].map(val =>
          `<input type="radio" tabindex="-1" name="etat-${h(c.id)}" value="${val}" ${(f.notes[c.id]?.etat||'')===val?'checked':''}>`).join('')).join('')}</div>
        <section class="panel questions panneau-criteres"><div class="panel-top"><h2>Critères</h2><small data-compte-criteres>${compteCriteres(criteres, f.notes)}</small></div>
          ${criteres.length ? '' : '<p class="note">Aucun critère de ce cours à réévaluer dans cette session. Seule la maîtrise est à noter.</p>'}
          ${!f.valide && !lectureSeule && criteres.length ? `<div class="tout-etat" role="group" aria-label="Tous les critères de ce cours"><span>Tout le cours</span>${bouton('Tout en Acquis','data-tout-etat="A"')}${bouton('Tout en Non acquis','data-tout-etat="NA"')}</div>` : ''}
          ${criteres.map(c => {
            const n = f.notes[c.id] || {};
            return `<div class="question" data-critere="${h(c.id)}"${n.etat==='NA'||n.observation?'':' hidden'}><label class="justification"><span><b>${h(c.id)}</b> · non acquis : justification</span><small>${h(c.texte)}</small>
              <textarea name="note-${h(c.id)}" rows="2" maxlength="2000" placeholder="Expliquez en une phrase ce qui manque.">${h(n.observation)}</textarea></label></div>`;
          }).join('')}
        </section>`
      : `<section class="panel questions"><div class="panel-top"><h2>Critères à évaluer</h2><small>${criteres.length} critères</small></div>
            ${criteres.length ? '' : '<p class="note">Aucun critère de ce cours à réévaluer dans cette session. Seule la maîtrise est à noter.</p>'}
            ${!f.valide && !lectureSeule && criteres.length ? `<div class="tout-etat" role="group" aria-label="Tous les critères de ce cours"><span>Tout le cours</span>${bouton('Tout en Acquis','data-tout-etat="A"')}${bouton('Tout en Non acquis','data-tout-etat="NA"')}</div>` : ''}
            ${blocsAA.length > 1 && !f.valide && !lectureSeule ? `<div class="aller-vide">${bouton('Aller à la case vide','data-case-vide')}</div>` : ''}
            ${blocsAA.length > 1 ? blocsAA.map(({a, criteres:liste}) => {
              const toutA = liste.every(c => f.notes[c.id]?.etat === 'A');
              return `<details class="bloc-aa" data-aa="${h(a.id)}"${toutA ? '' : ' open'}><summary><b>${h(a.id)}</b> · ${h(a.titre)} <small data-compte-aa>${compteAA(liste, f.notes)}</small></summary>${liste.map(question).join('')}</details>`;
            }).join('') : criteres.map(question).join('')}
          </section>`;
    return `${tete}
      <div class="form-meta">${verrou?badge('A','Conseil passé'):f.rouverte?badge('incomplet','En modification'):f.valide?badge('A','Évaluation validée'):badge('incomplet','À compléter')}${f.parDirection?badge('vide','Encodée par la direction'+(typeof f.parDirection==='string'?' le '+dateCourte(f.parDirection):'')):''}${panneau ? '' : `<small>${h(matricule(etat.etudiant))}</small>`}</div>
      ${panneau ? '' : champDateExamen()}
      ${encodageClos && !verrou ? `<p class="message">L’encodage est clôturé par la direction depuis le ${h(dateCourte(encodageClos))}. Pour une correction, adressez-vous à la direction.</p>` : ''}
      ${verrou ? `<p class="message">Le Conseil des études a statué${d?.dateConseil?' le '+h(dateCourte(d.dateConseil)):''}. Pour corriger cette fiche, demandez à la direction de la rouvrir.</p>` : ''}
      ${repris.length ? `<p class="message">Seconde session · acquis à représenter : ${h(repris.join(', '))}. Les autres acquis gardent l’évaluation de première session.</p>` : ''}
      ${secours && secours.revision === (f.revision || 0) ? `<div class="message secours" role="status">Une saisie non enregistrée de ${h(new Date(secours.date).toLocaleTimeString('fr-BE',{hour:'2-digit',minute:'2-digit'}))} a été retrouvée.
        ${bouton('Reprendre cette saisie','data-secours="reprendre"','btn primary')}${bouton('Ignorer','data-secours="ignorer"','btn subtle')}</div>` : ''}
      <form id="evaluation">
        <fieldset class="evaluation-fields" ${f.valide || lectureSeule?'disabled':''}>
          ${sectionCriteres}
        </fieldset>
        <fieldset class="evaluation-fields motivation-fields" data-motivation-bloc ${f.valide || lectureSeule?'disabled':''}${criteres.some(c => f.notes[c.id]?.etat === 'NA') ? '' : ' hidden'}>
          <section class="panel questions"><div class="panel-top"><h2>${etat.session === 2 ? 'Motivation du refus' : 'Motivation de l’ajournement'}</h2></div>
            <label class="justification"><span>Ce texte figure sur la motivation remise à l’étudiant.</span>
              <textarea name="motivation" rows="3" maxlength="4000" placeholder="${etat.session === 2 ? 'Expliquez pourquoi l’UE n’est pas réussie.' : 'Expliquez pourquoi l’UE n’est pas encore réussie et ce que l’étudiant doit retravailler.'}">${h(f.motivation)}</textarea></label>
          </section>
        </fieldset>
        <fieldset class="evaluation-fields maitrise-fields" ${lectureSeule?'disabled data-lecture':''}>
          <section class="panel questions"><div class="panel-top"><h2>Degré de maîtrise</h2></div>
            <p class="note">${panneau ? 'Tapez le nombre de points pour chaque critère ; Entrée passe au suivant.' : 'Faites glisser la jauge, ou tapez le nombre de points, pour chaque critère.'}</p>
            <p class="consequence" data-sans-maitrise hidden>Un critère est non acquis : l’acquis n’est pas atteint. Pas de points de maîtrise. Décision : ${etat.session === 2 ? 'refus' : 'ajournement'}, avec la motivation ci-dessus.</p>
            <div class="dimensions">${ref.dimensions.map((lib,i)=>`<div class="dimension">
              <label>${h(lib)} <span>Points sur ${fmt(maxPoints[i])}</span><input type="number" name="point-${i}" min="0" max="${maxPoints[i]}" step="any" inputmode="decimal" value="${h(f.points?.[i])}"></label>
              ${panneau ? '' : `<div class="jauge"><input type="range" class="jauge-curseur${f.points?.[i] == null || f.points?.[i] === '' ? ' vide' : ''}" data-jauge="${i}" min="0" max="${maxPoints[i]}" step="0.5"
                value="${h(f.points?.[i] ?? 0)}" aria-label="${h('Points : ' + lib)}" aria-valuetext="${h(texteJauge(f.points?.[i], maxPoints[i]))}"><output data-jauge-valeur="${i}">${h(texteJauge(f.points?.[i], maxPoints[i]))}</output></div>`}
              <details class="remarque"${f.maitrise[i]?' open':''}><summary>+ Ajouter une remarque</summary><textarea name="dim-${i}" rows="2" maxlength="2000" aria-label="Remarque facultative">${h(f.maitrise[i])}</textarea></details>
            </div>`).join('')}</div></section>
        </fieldset>
        <div class="form-actions">${annonce()}${lectureSeule ? '<p>Consultation en lecture seule.</p>'
          : f.valide ? `<button type="submit" class="btn" value="modifier">Modifier cette fiche</button>${suivant?bouton('Étudiant suivant →',`data-fiche="${h(suivant)}"`,'btn primary'):''}`
          : `<span class="auto-etat" data-auto-etat aria-live="polite"></span><button type="submit" value="brouillon" data-auto hidden tabindex="-1">Enregistrer</button>${saisieDirection && coursSuivant(etat.etudiant) ? '<button type="submit" class="btn" value="valider-cours">Valider et cours suivant →</button>' : ''}<button type="submit" class="btn primary" value="${prochainAFaire(etat.etudiant)?'valider-suivant':'valider'}">${prochainAFaire(etat.etudiant)?'Valider et suivant →':'Valider'}</button>`}</div>
      </form>`;
  }

  function grille() {
    return `<div class="no-print">${entete('Grille individuelle',piloteGips?'Fiche de travail · '+h(groupe):'Aperçu de la grille IFC · Données fictives',
      bouton('Imprimer / PDF','data-print','btn primary')+(chef()?bouton('Imprimer toutes les grilles','data-print-toutes'):''))}<div class="controls">${choixSession()}${choixEtudiant()}</div></div>
      ${feuille(etat.etudiant)}`;
  }
  // Impression : A4 paysage, une page par feuille si elle tient (réduite au plus à 80 %), sinon plusieurs pages lisibles.
  // La mise en page imprimée (classe « impression ») sert aussi à mesurer : avant, pendant et après Imprimer ou Ctrl+P.
  function preparerImpression() {
    document.documentElement.classList.add('impression');
    window.IFCEvaluation.ajusterFeuillesImpression(document);
  }
  function finImpression() {
    document.documentElement.classList.remove('impression');
    for (const feuille of document.querySelectorAll('.sheet')) { feuille.style.zoom = ''; feuille.classList.remove('feuille-longue'); }
  }
  window.addEventListener('beforeprint', preparerImpression);
  window.addEventListener('afterprint', finImpression);
  // Toutes les feuilles du groupe, une page chacune, puis retour à l’écran en cours.
  // Chrome prépare l’aperçu après window.print() : la page ne se réaffiche qu’après l’impression, sinon il n’imprime qu’une feuille.
  async function imprimerToutes() {
    const liste = etat.session === 2 ? etudiants.filter(e => session2(e.id)) : etudiants;
    main.innerHTML = '<div class="impression-toutes">' + liste.map(e => feuille(e.id)).join('') + '</div>';
    await document.fonts?.ready;
    await Promise.all([...main.querySelectorAll('img')].map(img => img.complete ? null : new Promise(ok => { img.onload = img.onerror = ok; })));
    await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
    window.addEventListener('afterprint', () => render(), {once:true});
    window.print();
  }
  function feuille(id, session = etat.session) {
    const s2 = session2(id);
    const enS2 = session === 2 && Boolean(s2);
    const reprises = enS2 ? s2.reprises || [] : [];
    const dossier = enS2 ? IFCEvaluation.dossierSession2(ref, dossiers[id], s2, reprises) : dossiers[id];
    const decision = enS2 ? s2.decision : dossiers[id].decision;
    const {acquis,resultat,seuil,maitrise,pourcentage} = bilan(ref,dossier);
    const appreciation = i => ref.cours.filter(c=>dossier.fiches[c.id].valide && dossier.fiches[c.id].maitrise[i]).map(c=>`<li><b>${h(c.court)}</b> · ${h(dossier.fiches[c.id].maitrise[i])}</li>`);
    const proposition = resultat === 'A' ? 'Réussite à examiner' : resultat === 'NA' ? 'Ajournement' : 'En attente d’évaluations';
    const examen = datesExamenFeuille(enS2, reprises);
    return `
      <article class="sheet">
        <header class="sheet-top">
          <img class="sheet-logo" src="https://ifc.ixelles.be/wp-content/uploads/2021/09/cropped-LOGO-IFC-202-150h-1.png" alt="Logo de l’Institut Fernand Cocq">
          <div class="sheet-ecole"><b>Institut Fernand Cocq</b>
            <dl><div><dt>Année scolaire</dt><dd>${h(ref.annee)} · Session ${enS2 ? 2 : 1}${ref.version?' · Grille v'+ref.version:''}</dd></div>
              <div><dt>Section</dt><dd>${h(ref.section)}</dd></div>
              <div><dt>UE</dt><dd>${h(ref.titre)}</dd></div>
              <div><dt>Code DP</dt><dd>${h(ref.dossierPedagogique || ref.code)}</dd></div>
              <div><dt>${h(examen.titre)}</dt><dd>${h(examen.texte)}</dd></div></dl></div>
          ${serveur?'':'<span class="demo-stamp">Spécimen</span>'}
        </header>
        <div class="student-line"><strong>${h(nomEtudiant(id))}</strong><span>${h(matricule(id))}</span></div>
        <p class="teachers"><strong>Enseignants</strong> · ${comptes.map(c=>h(c.nom)).join(' · ')}</p>
        <p class="intro">${h(ref.introduction)}</p>
        <div class="table-wrap"><table class="rubric"><thead><tr><th>Acquis d’apprentissage</th><th>Critère d’évaluation</th><th>Validation</th></tr></thead>
        ${ref.acquis.map(a=>{
          const criteres = ref.criteres.filter(c=>c.acquis===a.id);
          return `<tbody>${criteres.map((c,i)=>{
            const f = dossier.fiches[c.cours];
            const val = f.valide && f.notes[c.id]?.etat || 'vide';
            const note = f.valide && f.notes[c.id]?.observation;
            return `<tr>${i===0?`<th scope="rowgroup" rowspan="${criteres.length}"><b>${a.id} · ${h(a.titre)}</b><p>${h(a.texte)}</p>${a.points?`<ul>${a.points.map(p=>`<li>${h(p)}</li>`).join('')}</ul>`:''}${badge(acquis[a.id])}${enS2?`<small class="session-acquis">${reprises.includes(a.id)?'Repassé en seconde session':'Gardé de la première session'}</small>`:''}</th>`:''}
              <td><b>${c.id}</b> ${h(c.texte)}${note?`<small>${h(note)}</small>`:''}</td><td>${badge(val)}</td></tr>`;
          }).join('')}</tbody>`;
        }).join('')}</table></div>
        <section class="sheet-summary"><h3>Seuil de réussite</h3><p>${seuil===50?'Atteint · seuil de 50/100':resultat==='NA'?'Non atteint':'Évaluation incomplète'}</p>
        ${resultat==='NA' ? (codeDecision(decision) ? '' : `<p class="resultat-na"><b>Résultat proposé</b> · ${enS2 ? 'Refus' : 'Ajournement'}</p>`) : `<h3>Degré de maîtrise</h3><ul>${ref.dimensions.map((lib,i)=>{
          const {moyenne,saisies} = maitrise.dimensions[i];
          const observations = appreciation(i);
          const resume = moyenne === null
            ? `${saisies} notes sur ${maitrise.attendues} · moyenne en attente`
            : `${fmt(moyenne)} / ${fmt(maitrise.dimensions[i].max)}`;
          return `<li>${h(lib)} · <b>${resume}</b>${observations.length?`<ul>${observations.join('')}</ul>`:''}</li>`;
        }).join('')}</ul>
        <p><b>Points de maîtrise</b> · ${maitrise.total===null?'En attente':fmt(maitrise.total)+' / 50'}</p>
        <p><b>Cote proposée</b> · ${pourcentage!==null?fmt(pourcentage)+' / 100':seuil===50?'En attente des notes de maîtrise':'—'}</p>
        ${codeDecision(decision) ? '' : `<p><b>Proposition</b> · ${proposition}</p>`}`}${enS2 ? `<p><b>Seconde session</b> · acquis représentés : ${h(reprises.join(', '))} ; le reste vient de la première session.</p>` : ''}${resumeDecision(decision, enS2 ? 2 : 1)}</section>
        ${signaturesFeuille(id, enS2, s2)}
      </article>`;
  }

  // Décision du Conseil, lue seulement : elle se saisit sur T: dans Conseil des études.
  function resumeDecision(d, session) {
    const code = codeDecision(d);
    if (!code) return `<p><b>Décision du Conseil · session ${session}</b> · En attente</p>`;
    if (typeof d === 'string') return `<p><b>Décision du Conseil des études</b> · ${h(decisions[code])} (exemple fictif)</p>`;
    return `<p><b>Décision du Conseil · session ${session}</b> · <strong class="decision-forte">${h(decisions[code])}</strong>${d.cote!=null?' · '+fmt(d.cote)+' / 100':''}${d.dateConseil?' · '+h(dateCourte(d.dateConseil)):''}</p>`
      + (d.motivation ? `<p class="motivation">${h(d.motivation)}</p>` : '')
      + (d.reprises?.length ? `<p><b>Acquis à représenter</b> · ${h(d.reprises.join(', '))}</p>` : '');
  }
  function resumeSession2(id) {
    const s2 = session2(id);
    if (!s2) return '';
    const b = bilan(ref, IFCEvaluation.dossierSession2(ref, dossiers[id], s2, s2.reprises));
    return `<h3>Seconde session</h3><p>${b.resultat==='A'?'Seuil atteint'+(b.pourcentage!==null?' · cote proposée '+fmt(b.pourcentage)+' / 100':' · maîtrise en attente')
      :b.resultat==='NA'?'Seuil non atteint · résultat proposé : refus':'Évaluations de seconde session à compléter'}</p>${resumeDecision(s2.decision, 2)}`;
  }

  function conseil() {
    const id = etat.etudiant;
    const dossier = dossiers[id];
    const {resultat,acquis,compte,pourcentage} = bilan(ref,dossier);
    const manques = ref.criteres.filter(c=>dossier.fiches[c.cours].valide && dossier.fiches[c.cours].notes[c.id]?.etat==='NA');
    return `${entete('Délibération','Préparation du Conseil des études · Session 1',bouton('Voir la grille →',`data-grille="${id}"`))}<div class="controls">${choixEtudiant()}</div>
      <div class="overview"><section class="panel briefing"><h2>Bilan pédagogique</h2><p>${resultat==='A'?'Seuil atteint (50/100). '+(pourcentage===null?'Notes de maîtrise en attente.':'Cote proposée : '+fmt(pourcentage)+' / 100.'):resultat==='NA'?'Seuil non atteint. Aucune cote attribuée.':'Évaluations à compléter.'}</p><div class="dots">${Object.entries(acquis).map(([a,v])=>badge(v,a+' · '+libelles[v])).join('')}</div><p>${compte.manquants} critère(s) à valider.</p></section>
        <section class="panel briefing"><h2>Conseil des études</h2><p><b>Responsable de l’UE</b> · ${h(titreResponsable())}</p><p><b>Proposition</b> · ${resultat==='A'?'Réussite à examiner':resultat==='NA'?'Ajournement à examiner':'En attente'}</p>${resumeDecision(dossier.decision, 1)}${resumeSession2(id)}${serveur?'<small>La décision se saisit sur T: dans Conseil des études.</small>':'<small>Les décisions de cet aperçu sont des exemples.</small>'}</section></div>
      <section class="panel briefing"><h2>Points à reprendre</h2>${manques.length?`<ul>${manques.map(c=>`<li><b>${c.acquis} · ${c.id}</b> ${h(c.texte)}<br>${h(dossier.fiches[c.cours].notes[c.id].observation)}</li>`).join('')}</ul>`:'<p>Aucun critère marqué non acquis dans les fiches validées.</p>'}</section>`;
  }

  // Liste des groupes : un intertitre par promotion quand le site les connaît.
  function optionsGroupes(n) {
    const libelle = g => option(g.id,[g.id,g.classe,g.titre].filter(Boolean).join(' · '),n.groupe);
    if (!n.groupes.some(g => (g.promotions || []).length)) return n.groupes.map(libelle).join('');
    const sections = n.sectionsPromotions || {};
    if (Object.values(sections).some(Boolean) && !n.direction) {
      // Une option par groupe et par section : « AUXI4, AUXIBF · titre » ; le groupe ouvert n’est sélectionné qu’une fois.
      const parSection = new Map();
      const titre = g => String(g.titre);
      for (const g of n.groupes) {
        const codes = [...(g.promotions || [])].sort(comparerPromotions);
        const lieux = new Map();
        for (const c of codes.length ? codes : ['']) {
          const s = c && sections[c] || '';
          if (!lieux.has(s)) lieux.set(s, []);
          if (c) lieux.get(s).push(c);
        }
        for (const [s, cs] of lieux) {
          if (!parSection.has(s)) parSection.set(s, []);
          parSection.get(s).push({g, cle:cs.join(', '), rang:cs[0] || ''});
        }
      }
      let choisi = false;
      const ligne = ({g, cle}) => {
        const sel = g.id === n.groupe && !choisi;
        if (sel) choisi = true;
        return `<option value="${h(g.id)}"${sel ? ' selected' : ''}>${h([cle, titre(g)].filter(Boolean).join(' · '))}</option>`;
      };
      // Sections dans l’ordre de l’école : celle qui contient la première promotion d’abord ; « Autres groupes » à la fin.
      const tete = s => parSection.get(s).map(x => x.rang).filter(Boolean).sort(comparerPromotions)[0] || '';
      return [...parSection.keys()].sort((a, b) => (a === '') - (b === '') || comparerPromotions(tete(a), tete(b))).map(s =>
        '<optgroup label="'+h(s || 'Autres groupes')+'">'+parSection.get(s)
          .sort((a, b) => comparerPromotions(a.rang, b.rang) || titre(a.g).localeCompare(titre(b.g), 'fr', {numeric:true})).map(ligne).join('')+'</optgroup>').join('');
    }
    const blocs = new Map();
    for (const g of n.groupes) {
      const cle = (g.promotions || []).join(' · ');
      if (!blocs.has(cle)) blocs.set(cle, []);
      blocs.get(cle).push(g);
    }
    return [...blocs.keys()].sort(comparerPromotions).map(cle =>
      '<optgroup label="'+h(cle || 'Sans promotion')+'">'+blocs.get(cle).map(libelle).join('')+'</optgroup>').join('');
  }

  function navigationGroupes() {    if (!navigationAnnuelle?.annee) return;
    const n = navigationAnnuelle;
    const barre = document.createElement('div');
    // Pour l’enseignant, la liste des groupes fait double emploi avec « Mes groupes » : elle se masque sur l’écran de la grille.
    barre.className = 'navigation-groupes controls no-print' + (n.direction || n.essai ? '' : ' liste-enseignant');
    barre.innerHTML = (n.direction && n.annees.length > 1
      ? '<label>Année scolaire <select name="annee">'+n.annees.map(a=>option(a,a,n.annee)).join('')+'</select></label>' : '')
      + (n.direction ? '<label>Voir comme un professeur <select name="enseignant">'+option('','Vue direction',n.prof)
        +n.enseignants.map(p=>option(p.id,p.nom,n.prof)).join('')+'</select></label>' : '')
      + '<label>UE et groupe <select name="groupe">'+ (n.groupes.length ? optionsGroupes(n)
        : '<option>Aucun groupe attribué</option>') + '</select></label>'
      + (n.prof && n.direction ? '<p class="badge vide">Vue professeur · Lecture seule</p>' : '')
      + (n.essai ? '<p class="badge essai">Compte d’essai · vue de '+h(n.essai.nom)+' · lecture seule jusqu’au '+h(dateCourte(String(n.essai.expire).slice(0,10)))+'</p>' : '');
    barre.addEventListener('change', event => {
      if (!event.target.matches('select')) return;
      if (enregistrement || (etat.sale && !window.confirm('Quitter cette fiche sans enregistrer les modifications ?'))) {
        event.target.value = {annee:n.annee, enseignant:n.prof, groupe:n.groupe}[event.target.name];
        return;
      }
      const url = new URL(n.url);
      if (n.direction) {
        url.searchParams.set('annee', barre.querySelector('[name=annee]')?.value || n.annee);
        const prof = barre.querySelector('[name=enseignant]').value;
        if (prof) url.searchParams.set('enseignant', prof);
      }
      const groupeChoisi = barre.querySelector('[name=groupe]').value;
      if (groupeChoisi && event.target.name === 'groupe') url.searchParams.set('groupe', groupeChoisi);
      window.location.assign(url.href);
    });
    main.before(barre);
  }

  function sommaireGips() {
    const titre = ref.titre || 'Évaluations IFC';
    const situation = !navigationAnnuelle.groupe ? 'Aucun groupe attribué.'
      : !serveur.donnees.grilleDisponible ? 'Grille d’évaluation à publier.'
        : 'Aucun étudiant à évaluer pour ce groupe à la date de référence.';
    const cours = chef() ? ref.cours : ref.cours.filter(c => comptes.some(p => p.id === c.id));
    // Pas de blocs « Mes groupes » ici : le menu « UE et groupe » du haut de page suffit (choix du directeur).
    return entete(h(titre), h(groupe) + ' · ' + h(ref.code))+
      '<p class="message">'+h(situation)+'</p>'+
      (cours.length ? '<section class="panel briefing"><h2>Cours</h2><ul>'+cours.map(c=>
        '<li>'+h(c.nom)+' · '+h(c.organisees ?? '—')+' périodes · '+h(c.autonomieAttribuee ?? '—')+' en autonomie</li>').join('')+'</ul></section>' : '')+
      (etudiants.length ? '<section class="panel briefing"><h2>Étudiants</h2><ul>'+etudiants
        .map(e=>'<li>'+h(e.nom)+' · '+h(e.matricule)+'</li>').join('')+'</ul></section>' : '');
  }

  // Téléphone : barre d’icônes en bas en page autonome, ou collée en haut dans IFC Campus (pour éviter deux barres en bas).
  const dansCampus = (() => {
    try { return window.self !== window.top && Boolean(window.top.document.querySelector('#ecran-appli')); }
    catch { return window.self !== window.top; }
  })();
  if (dansCampus) document.body.classList.add('dans-campus');
  const barreApp = document.createElement('nav');
  barreApp.className = 'barre-app no-print';
  barreApp.setAttribute('aria-label', 'Navigation rapide');
  if (dansCampus && main) main.before(barreApp);
  else document.body.append(barreApp);
  const icones = {
    groupes:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    etudiants:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.8a3.3 3.3 0 0 1 0 6.4M18.5 14.8c1.7.7 2.7 2.4 3 5.2"/>',
    encoder:'<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    aide:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.6"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/>'
  };
  // Téléphone : chaque bouton montre un écran à lui (Groupes, Étudiants, Encoder, Aide), comme les onglets d’une app.
  // La feuille de style masque le reste de la liste selon body[data-onglet] ; sur ordinateur, tout reste affiché.
  function majBarreApp(visible) {
    document.body.classList.toggle('avec-barre-app', visible);
    barreApp.hidden = !visible;
    if (!visible) { delete document.body.dataset.onglet; return; }
    const avecGroupes = Boolean(navigationAnnuelle?.groupes?.length && !navigationAnnuelle.direction);
    const avecAide = !(serveur?.lectureSeule && !essaiLocal);
    if (!avecGroupes && etat.onglet === 'groupes' || !avecAide && etat.onglet === 'aide') etat.onglet = 'etudiants';
    const onglet = etat.vue === 'fiche' ? 'encoder' : etat.onglet || 'etudiants';
    document.body.dataset.onglet = onglet;
    if (onglet === 'groupes') { const g = main.querySelector('[data-mes-groupes]'); if (g) g.open = true; }
    const aFaire = etudiantsSession().filter(e => !fiche(e.id, etat.role).valide && !verrouillee(e.id, etat.role));
    // Encoder : la fiche en cours si elle n’est pas validée, sinon la prochaine à faire.
    const enCours = etat.etudiant && aFaire.some(e => e.id === etat.etudiant) ? etat.etudiant : aFaire[0]?.id;
    const item = (cle, libelle, attributs, pastille = '') => `<button type="button" data-barre-app="${cle}"${attributs}${onglet === cle ? ' aria-current="page"' : ''}>
      <svg viewBox="0 0 24 24" aria-hidden="true">${icones[cle]}</svg><span>${libelle}</span>${pastille}</button>`;
    // Ligne collée en haut (Étudiants et Encoder) : on sait toujours dans quelle UE on est, même après avoir défilé.
    main.querySelector('.contexte-ue')?.remove();
    if (onglet === 'etudiants' || onglet === 'encoder') {
      const ouvert = navigationAnnuelle?.groupes?.find(g => g.id === navigationAnnuelle.groupe);
      const eleve = onglet === 'encoder' ? etudiants.find(e => e.id === etat.etudiant) : null;
      const detail = eleve ? eleve.nom : [ouvert?.promotions?.join(', '), nomCours(etat.role).nom].filter(Boolean).join(' · ');
      const contenu = `<b>${h(ouvert?.titre || ref.titre || groupe)}</b><small>${h(detail)}</small>`;
      main.insertAdjacentHTML('afterbegin', avecGroupes
        ? `<button type="button" class="contexte-ue" data-contexte-groupes aria-label="${h('UE ouverte : ' + (ouvert?.titre || ref.titre || groupe) + '. Changer de groupe')}">${contenu}<span aria-hidden="true">Changer</span></button>`
        : `<p class="contexte-ue">${contenu}</p>`);
    }
    barreApp.innerHTML = (avecGroupes ? item('groupes', 'Groupes', '') : '')
      + item('etudiants', 'Étudiants', '')
      + item('encoder', 'Encoder', enCours || etat.vue === 'fiche' ? ` data-etudiant="${h(enCours || etat.etudiant)}" aria-label="${h('Encoder : ' + aFaire.length + ' à évaluer')}"` : ' disabled',
        aFaire.length ? `<b class="barre-app-compte" aria-hidden="true">${aFaire.length}</b>` : '')
      + (avecAide ? item('aide', 'Aide', '') : '');
  }
  main.addEventListener('click', event => {
    if (event.target.closest?.('[data-contexte-groupes]')) barreApp.querySelector('[data-barre-app=groupes]')?.click();
  });
  barreApp.addEventListener('click', event => {
    const b = event.target.closest('[data-barre-app]');
    if (!b || b.disabled || b.getAttribute('aria-current') === 'page') return;
    const cle = b.dataset.barreApp;
    if (cle === 'encoder') { naviguer('fiche', {etudiant:b.dataset.etudiant}); return; }
    // Depuis une fiche, naviguer() enregistre d’abord, puis affiche l’onglet choisi.
    if (etat.vue === 'fiche') { naviguer('prof', {onglet:cle}); return; }
    etat.onglet = cle;
    render();
    window.scrollTo(0, 0);
    main.focus({preventScroll:true});
  });

  function render() {
    majBarreApp(false);
    // Cours sans rien à réévaluer en seconde session : on reste en première session.
    if (etat.session === 2 && !etudiants.some(e => session2(e.id) && concerneS2(e.id))) etat.session = 1;
    if (organisation && (!serveur.donnees.grilleDisponible || !etudiants.length || !etat.role)) {
      rechercheGlobale.hidden = true;
      profile.closest('label').hidden = true;
      menu.hidden = true;
      main.innerHTML = sommaireGips();
      return;
    }
    const pages = chef()?Object.keys(titres):['prof'];
    rechercheGlobale.value = etat.texte;
    profile.innerHTML = (!serveur || serveur.direction ? option('direction','Direction',etat.role) : '') +
      (!serveur || !serveur.direction ? '<optgroup label="Cours">' +
        comptes.map(p=>option(p.id,nomCours(p.id).court,etat.role)).join('') + '</optgroup>' : '');
    nav.innerHTML = pages.map(v=>`<button type="button" data-vue="${v}" ${v===etat.vue || (v==='prof'&&etat.vue==='fiche')?'aria-current="page"':''}>${titres[v]||'Mes évaluations'}</button>`).join('') + (!serveur && chef()
      ? '<button type="button" data-grilles-t>Grilles des UE sur T:</button>' : '');
    const pagesHtml = {accueil,etudiants:listeEtudiants,cours:suiviCours,prof:listeProf,fiche:()=>formulaire(),grille,conseil};
    const enGrille = modeGrille();
    dernierMode = enGrille;
    main.innerHTML = enGrille ? encodageGroupe() : pagesHtml[etat.vue]();
    if (etat.vue === 'fiche' || enGrille) majMaitrise();
    if (enGrille) {
      filtrerGrille();
      suivreBarre();
    }
    majBarreApp(!chef() && !enGrille && Boolean(etat.role));
    const suite = apresRendu;
    apresRendu = null;
    suite?.();
  }

  function naviguer(vue, {role=etat.role, etudiant=etat.etudiant, filtre='tous', texte='', onglet='etudiants'}={}) {
    // Fiche ouverte (page entière ou panneau de la grille) : on enregistre d’abord, puis on change d’écran.
    const ficheOuverte = etat.vue === 'fiche' || Boolean(main.querySelector('[data-encodage]'));
    if ((etat.sale || enregistrement) && ficheOuverte && boutonAuto()) {
      // Si la saisie a encore changé pendant l’enregistrement, naviguer() enregistre de nouveau avant de partir.
      sauverPuis(() => naviguer(vue, {role, etudiant, filtre, texte, onglet}));
      return;
    }
    if (enregistrement) {
      profile.value = etat.role;
      return;
    }
    if (etat.sale && !window.confirm('Quitter cette fiche ? Les dernières modifications ne sont pas enregistrées.')) {
      profile.value = etat.role;
      return;
    }
    menu.open=false;
    // Dans la grille du groupe, changer d’étudiant garde la page en place : seul le panneau change.
    const resterEnGrille = Boolean(main.querySelector('[data-encodage]')) && ['prof','fiche'].includes(vue) && role === etat.role;
    Object.assign(etat,{vue,role,etudiant,filtre,texte,onglet,sale:false});
    message = '';
    render();
    if (resterEnGrille && main.querySelector('[data-encodage]')) {
      // L’étudiant suivant reste en vue sous la barre collée, sans remonter en haut de la page.
      main.querySelector('.grille-groupe tr[aria-current]')?.scrollIntoView({block:'nearest'});
      if (!document.activeElement?.closest?.('.grille-groupe')) main.querySelector('#panneau-titre')?.focus({preventScroll:true});
      return;
    }
    main.focus({preventScroll:true});
    window.scrollTo(0,0);
  }

  document.querySelector('#accueil-ifc').addEventListener('click',()=>naviguer(chef()?'accueil':'prof'));
  document.querySelector('#recherche-globale').addEventListener('submit',event=>{
    event.preventDefault();
    naviguer(chef()?'etudiants':'prof',{texte:rechercheGlobale.value.trim()});
  });
  menu.addEventListener('keydown',event=>{
    if (event.key !== 'Escape' || !menu.open) return;
    menu.open=false;
    menu.querySelector('summary').focus();
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) menu.open=false;
    const b = event.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-grilles-t') && !serveur && chef() && !enregistrement) {
      if (!etat.sale || window.confirm('Quitter sans enregistrer les dernières modifications ?')) {
        etat.sale = false;
        window.location.assign('Grilles%20des%20UE.html');
      }
      return;
    }
    if (b.dataset.vue) naviguer(b.dataset.vue);
    if (b.dataset.prof && !serveur) naviguer('prof',{role:b.dataset.prof});
    if (b.dataset.grille) naviguer('grille',{etudiant:b.dataset.grille});
    if (b.dataset.fiche) naviguer('fiche',{etudiant:b.dataset.fiche});
    if (b.dataset.coursFiche) naviguer('fiche',{role:b.dataset.coursFiche});
    if (b.dataset.filtre) naviguer('etudiants',{filtre:b.dataset.filtre});
    if (b.hasAttribute('data-print')) window.print();
    if (b.hasAttribute('data-print-toutes')) imprimerToutes();
    if (b.hasAttribute('data-signer') && !enregistrement) sauverPuis(ouvrirSignature);
    if (b.dataset.session && Number(b.dataset.session) !== etat.session) {
      if (etat.sale && !window.confirm('Quitter cette fiche ? Les dernières modifications ne sont pas enregistrées.')) return;
      etat.session = Number(b.dataset.session);
      naviguer('prof');
    }
    // Choisir un groupe mène directement à son encodage : le groupe déjà ouvert sans recharger, un autre après le chargement (#encodage).
    if (b.dataset.groupe && b.dataset.groupe === navigationAnnuelle?.groupe) allerEncodage();
    else if (b.dataset.groupe && navigationAnnuelle?.url) {
      if (etat.sale && !window.confirm('Quitter cette fiche ? Les dernières modifications ne sont pas enregistrées.')) return;
      const url = new URL(navigationAnnuelle.url);
      url.searchParams.set('groupe', b.dataset.groupe);
      url.hash = 'encodage';
      window.location.assign(url.href);
    }
    if (b.dataset.secours) {
      const sauvegarde = lireSecours(etat.etudiant, etat.role);
      const formulaire = document.querySelector('#evaluation');
      if (b.dataset.secours === 'reprendre' && sauvegarde && formulaire) {
        for (const [nom, valeur] of Object.entries(sauvegarde.valeurs)) {
          const champs = formulaire.querySelectorAll(`[name="${CSS.escape(nom)}"]`);
          for (const champ of champs) {
            if (champ.type === 'radio') champ.checked = champ.value === valeur;
            else champ.value = valeur;
          }
        }
        // Grille du groupe : les cases et les justifications suivent la saisie reprise.
        for (const r of formulaire.querySelectorAll('[data-radios-grille] input:checked')) r.dispatchEvent(new Event('change', {bubbles:true}));
        synchroniserGrille();
        majMaitrise();
        etat.sale = true;
      } else oublierSecours(etat.etudiant, etat.role);
      b.closest('.secours')?.remove();
    }
  });
  profile.addEventListener('change',()=>naviguer(profile.value==='direction'?'accueil':saisieDirection&&etat.vue==='fiche'?'fiche':'prof',{role:profile.value}));
  // Un seul critère non acquis suffit : l’acquis et l’UE ne sont pas atteints, la maîtrise n’est pas notée.
  function majMaitrise() {
    const bloc = main.querySelector('.maitrise-fields');
    if (!bloc) return;
    const na = Boolean(main.querySelector('input[type=radio][name^="etat-"][value="NA"]:checked'));
    bloc.disabled = na || bloc.hasAttribute('data-lecture');
    bloc.querySelector('.dimensions').hidden = na;
    bloc.querySelector('[data-sans-maitrise]').hidden = !na;
    // Un Non acquis : l’enseignant motive l’ajournement (ou le refus en seconde session).
    const motivation = main.querySelector('[data-motivation-bloc]');
    if (motivation) motivation.hidden = !na;
    const points = main.querySelector('button[value="points"]');
    if (points) points.hidden = na;
  }
  main.addEventListener('change',event=>{
    if (event.target.matches?.('input[type=radio][name^="etat-"]')) majMaitrise();
    if (event.target.matches?.('[data-date-examen]')) enregistrerDateExamen(event.target);
    if (event.target.id==='choix-etudiant') naviguer(etat.vue,{etudiant:event.target.value});
    if (event.target.id==='filtre') {
      etat.filtre=event.target.value;
      document.querySelector('#resultats').innerHTML=tableEtudiants();
    }
  });
  // Brouillon automatique : enregistré peu après la dernière saisie, et avant de quitter la fiche.
  let minuterie = null, relance = null;
  const attenteBrouillon = [];
  const boutonAuto = () => main.querySelector('#evaluation button[data-auto]');
  function programmerBrouillon() {
    clearTimeout(minuterie);
    if (!boutonAuto()) return;
    minuterie = setTimeout(() => { const b = boutonAuto(); if (b && etat.sale) b.form.requestSubmit(b); }, 1200);
  }
  function sauverPuis(suite) {
    clearTimeout(minuterie);
    const b = boutonAuto();
    if (!b || (!etat.sale && !enregistrement)) return suite();
    attenteBrouillon.push(suite);
    if (!enregistrement) b.form.requestSubmit(b);
  }
  // La jauge remplit le champ des points (et l’inverse) ; le champ reste la valeur enregistrée.
  main.addEventListener('input', event => {
    const curseur = event.target.closest?.('.jauge-curseur');
    if (!curseur) return;
    const champ = main.querySelector(`#evaluation [name="point-${curseur.dataset.jauge}"]`);
    curseur.classList.remove('vide');
    champ.value = curseur.value;
    champ.dispatchEvent(new Event('input', {bubbles:true}));
  });
  // Ordinateur : Entrée dans un champ de points passe au degré suivant, puis au bouton Valider (sans envoyer le formulaire).
  main.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || !event.target.matches?.('#evaluation input[name^="point-"]')) return;
    event.preventDefault();
    const i = Number(event.target.name.slice('point-'.length));
    const suivant = main.querySelector(`#evaluation [name="point-${i + 1}"]`);
    (suivant || main.querySelector('#evaluation .form-actions button.btn.primary[type=submit]'))?.focus();
  });
  main.addEventListener('toggle',event=>{
    if (event.target.matches?.('[data-aide]')) { try { localStorage.setItem('ifc-evaluations-aide', event.target.open ? 'ouverte' : 'fermee'); } catch {} }
    if (event.target.matches?.('[data-mes-groupes]') && !document.body.classList.contains('avec-barre-app')) { try { localStorage.setItem('ifc-evaluations-mes-groupes', event.target.open ? 'ouvert' : 'ferme'); } catch {} }
    if (event.target.matches?.('[data-mes-groupes], [data-aide]')) ajusterHauteur();
  }, true);
  main.addEventListener('change',event=>{
    const radio = event.target.closest?.('input[type=radio][name^="etat-"]');
    if (!radio) return;
    const question = radio.closest('.question');
    const justification = question?.querySelector('.justification');
    if (!justification) return;
    const zone = justification.querySelector('textarea');
    justification.hidden = radio.value !== 'NA' && !zone.value.trim();
    if (radio.value === 'NA') zone.focus();
  });
  main.addEventListener('input',event=>{
    if (event.target.closest('#evaluation') && event.target.name?.startsWith('point-')) {
      const i = event.target.name.slice('point-'.length);
      const curseur = main.querySelector(`.jauge-curseur[data-jauge="${i}"]`);
      const sortie = main.querySelector(`[data-jauge-valeur="${i}"]`);
      const texte = texteJauge(event.target.value, Number(event.target.max));
      if (curseur && event.target.value !== '') { curseur.value = event.target.value; curseur.classList.remove('vide'); }
      if (curseur && event.target.value === '') curseur.classList.add('vide');
      curseur?.setAttribute('aria-valuetext', texte);
      if (sortie) sortie.textContent = texte;
    }
    if (event.target.closest('#evaluation') && boutonAuto()) programmerBrouillon();
  });
  main.addEventListener('input',event=>{
    if (event.target.id==='recherche') {
      etat.texte=event.target.value;
      rechercheGlobale.value=etat.texte;
      if (main.querySelector('[data-encodage]')) filtrerGrille();
      else document.querySelector('#resultats').innerHTML=chef()?tableEtudiants():tableProf();
    }
    if (event.target.closest('#evaluation, #coordination')) etat.sale=true;
    const evaluation = event.target.closest('#evaluation');
    if (evaluation) {
      // Les boutons radio non cochés n’apparaissent pas : on garde l’état vide pour les restaurer.
      const valeurs = {};
      for (const champ of evaluation.querySelectorAll('input[type=radio]')) valeurs[champ.name] ??= '';
      for (const [nom, valeur] of new FormData(evaluation)) valeurs[nom] = String(valeur);
      try {
        if (!essaiLocal) sessionStorage.setItem(cleSecours(etat.etudiant, etat.role),
          JSON.stringify({revision:fiche(etat.etudiant,etat.role).revision || 0, date:Date.now(), valeurs}));
      } catch {}
    }
  });
  window.addEventListener('beforeunload',event=>{
    if (!etat.sale) return;
    event.preventDefault();
    event.returnValue='';
  });

  main.addEventListener('submit',async event=>{
    const formulaire = event.target;
    if (formulaire.id !== 'evaluation' && formulaire.id !== 'coordination') return;
    event.preventDefault();
    const auto = Boolean(event.submitter?.hasAttribute('data-auto'));
    if (enregistrement) { if (!auto) relance = event.submitter; return; }
    if (formulaire.id === 'coordination') {
      if (!chef()) return;
      const choix = new FormData(formulaire).get('responsable');
      if (!comptes.some(c => c.id === choix && c.actif !== false)) return;
      const status = formulaire.querySelector('#message');
      enregistrement = true;
      formulaire.querySelector('button[type=submit]').disabled = true;
      formulaire.querySelector('select').disabled = true;
      try {
        if (serveur) {
          const resultat = await sauvegarderServeur('coordination',{cours:choix,revision:versionResponsable});
          versionResponsable = resultat.revision;
        } else sauvegarderLocal(dossiers,choix);
        responsable = choix;
        etat.sale = false;
        status.classList.remove('error');
        status.textContent = 'Responsable enregistré.';
      } catch (erreur) {
        status.classList.add('error');
        status.textContent = erreur.message || 'Enregistrement impossible.';
      } finally {
        enregistrement = false;
        formulaire.querySelector('button[type=submit]').disabled = false;
        formulaire.querySelector('select').disabled = false;
      }
      return;
    }
    if (chef()) return;
    const courante = fiche(etat.etudiant,etat.role);
    const passerAuSuivant = event.submitter?.value === 'valider-suivant';
    const passerAuCours = event.submitter?.value === 'valider-cours';
    const action = passerAuSuivant || passerAuCours ? 'valider' : event.submitter?.value;
    if (!action || (courante.valide && !['points','modifier'].includes(action)) || verrouillee(etat.etudiant, etat.role) || encodageClos) return;
    if (action === 'modifier') {
      // L’enseignant rouvre lui-même sa fiche validée, tant que la direction n’a pas clôturé l’encodage.
      enregistrement = true;
      try {
        const suivants = structuredClone(dossiers);
        const place = etat.session === 2 ? suivants[etat.etudiant].session2.fiches : suivants[etat.etudiant].fiches;
        if (serveur) {
          place[etat.role] = await sauvegarderServeur('evaluation',{etudiant:etat.etudiant,cours:etat.role,action,session:etat.session,
            revision:courante.revision || 0,versionGrille:ref.version,notes:{},maitrise:{},points:{}});
        } else {
          place[etat.role] = {...courante, valide:false, rouverte:true};
          sauvegarderLocal(suivants,responsable);
        }
        dossiers = suivants;
        message = 'Fiche rouverte : corrigez-la, puis validez de nouveau.';
        render();
      } catch (erreur) {
        afficherEchec(formulaire, erreur, event.submitter);
      } finally { enregistrement = false; }
      return;
    }
    const data = new FormData(event.target);
    const criteres = criteresSession(etat.etudiant, etat.role);
    const notes = courante.valide ? courante.notes : Object.fromEntries(criteres.map(({id})=>[id,{
      etat:data.get('etat-'+id) || '', observation:String(data.get('note-'+id) ?? '').trim()
    }]));
    const valide = courante.valide || action === 'valider';
    const status = document.querySelector('#message');
    // Motivation : seulement avec un Non acquis ; une fiche validée garde la sienne.
    const avecNA = Object.values(notes).some(n => n?.etat === 'NA');
    const motivation = courante.valide ? (courante.motivation || '') : avecNA ? String(data.get('motivation') ?? '').trim() : '';
    const points = Object.fromEntries(ref.dimensions.map((_,i)=>{
      const valeur = data.get('point-'+i);
      return [i,valeur === '' || valeur === null ? null : Number(valeur)];
    }));
    const grilleIncomplete = ref.dimensions.some((_,i) => !pointValide(points[i],maxPoints[i]));
    const sansDate = action === 'valider' && !dateExamen(etat.role);
    if (sansDate) main.querySelector('[data-date-examen]:not([disabled])')?.focus();
    const erreur = sansDate ? 'Indiquez d’abord la date de l’examen de ce cours.'
      : action === 'valider' ? erreurValidation(criteres,notes,motivation,etat.session)
      : action === 'points' && grilleIncomplete ? 'Renseignez une note valide pour chaque critère de maîtrise.' : '';
    if (erreur) {
      status.textContent=erreur;
      status.classList.add('error');
      return;
    }
    const maitrise = Object.fromEntries(ref.dimensions.map((_,i)=>[i,String(data.get('dim-'+i) ?? '').trim()]));
    const suivants = structuredClone(dossiers);
    const place = etat.session === 2 ? suivants[etat.etudiant].session2.fiches : suivants[etat.etudiant].fiches;
    place[etat.role]={valide,notes,maitrise,points,motivation};
    enregistrement = true;
    // Le brouillon automatique ne bloque pas la saisie ; la validation, si.
    const sections = auto ? [] : [...formulaire.querySelectorAll('fieldset.evaluation-fields')].filter(f => !f.disabled);
    const actions = auto ? [] : [...formulaire.querySelectorAll('button[type=submit]')];
    for (const champ of [...sections,...actions]) champ.disabled = true;
    const saisieAvant = auto ? JSON.stringify([...new FormData(formulaire)]) : '';
    if (auto && formulaire.querySelector('[data-auto-etat]')) formulaire.querySelector('[data-auto-etat]').textContent = 'Enregistrement…';
    let echec = null;
    try {
      if (serveur) {
        const resultat = await sauvegarderServeur('evaluation',{
          etudiant:etat.etudiant,cours:etat.role,action,session:etat.session,revision:courante.revision || 0,versionGrille:ref.version,notes,maitrise,points,motivation
        });
        place[etat.role] = resultat;
      } else sauvegarderLocal(suivants,responsable);
    } catch (erreur) {
      echec = erreur;
    } finally {
      enregistrement = false;
      for (const champ of [...sections,...actions]) champ.disabled = false;
    }
    // Ce qui attendait la fin de l’enregistrement (changer d’étudiant, valider) ne part qu’une fois la fiche à jour en mémoire :
    // sinon le site recevrait l’ancienne révision et refuserait la fiche.
    const attente = attenteBrouillon.splice(0);
    const aRelancer = relance?.isConnected ? relance : null;
    relance = null;
    if (echec) {
      afficherEchec(formulaire, echec, event.submitter);
      return;
    }
    formulaire.querySelector('[data-echec]')?.remove();
    dossiers=suivants;
    if (auto) {
      // Brouillon automatique : on garde la page telle quelle ; si l’enseignant a continué à taper, un nouvel enregistrement suivra.
      const indicateur = formulaire.querySelector('[data-auto-etat]');
      if (indicateur) indicateur.textContent = 'Enregistré à ' + new Date().toLocaleTimeString('fr-BE',{hour:'2-digit',minute:'2-digit'});
      status.classList.remove('error');
      if (JSON.stringify([...new FormData(formulaire)]) === saisieAvant) { etat.sale = false; oublierSecours(etat.etudiant, etat.role); }
      else if (!aRelancer && !attente.length) programmerBrouillon();
      if (aRelancer) aRelancer.form.requestSubmit(aRelancer);
      else for (const suite of attente) suite();
      return;
    }
    etat.sale=false;
    oublierSecours(etat.etudiant, etat.role);
    if (passerAuCours && coursSuivant(etat.etudiant)) {
      const fait = nomCours(etat.role).court || nomCours(etat.role).nom;
      naviguer('fiche', {role:coursSuivant(etat.etudiant)});
      message = fait + ' validé pour ' + nomEtudiant(etat.etudiant) + '.';
      document.querySelector('#message').textContent = message;
      return;
    }
    if (passerAuSuivant && prochainAFaire(etat.etudiant)) {
      const precedent = nomEtudiant(etat.etudiant);
      naviguer('fiche',{etudiant:prochainAFaire(etat.etudiant)});
      message = 'Évaluation de '+precedent+' validée.';
      document.querySelector('#message').textContent = message;
      return;
    }
    if (valide && action === 'valider' && !saisieDirection && !prochainAFaire(etat.etudiant)) {
      // Dernière fiche : retour à la liste, qui annonce que tout est validé.
      naviguer('prof');
      message = 'Évaluation de ' + nomEtudiant(etat.etudiant) + ' validée. Toutes vos fiches sont validées.';
      document.querySelector('#message') && (document.querySelector('#message').textContent = message);
      return;
    }
    if (valide) {
      message=action==='points' ? 'Points enregistrés.' : 'Évaluation validée.';
      render();
      document.querySelector('#message').tabIndex=-1;
      document.querySelector('#message').focus();
    } else {
      message='Brouillon enregistré.';
      status.classList.remove('error');
      status.textContent=message;
    }
  });
  // Grille du groupe : clic sur une case (vide, puis A, puis NA), filtres et « Cases vides en Acquis » de l’étudiant ouvert.
  main.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-reessayer')) {
      const form = b.closest('form');
      b.closest('[data-echec]').remove();
      const cible = dernierEssai?.isConnected ? dernierEssai : boutonAuto();
      if (form && cible) form.requestSubmit(cible);
      return;
    }
    if (b.matches('.cellule[data-cellule]') && b.getAttribute('aria-disabled') !== 'true') {
      appliquerCase(b.closest('tr').dataset.ligne, b.dataset.cellule, {'':'A', A:'NA', NA:''}[b.dataset.etat || '']);
    }
    if (b.dataset.filtreGrille) {
      etat.filtreGrille = b.dataset.filtreGrille;
      for (const x of main.querySelectorAll('[data-filtre-grille]')) x.setAttribute('aria-pressed', String(x === b));
      filtrerGrille();
    }
    // Tout le cours en Acquis, ou tout en Non acquis (chaque non acquis garde sa justification à écrire).
    if (b.dataset.toutEtat) {
      const valeur = b.dataset.toutEtat;
      let dernier = null;
      for (const c of criteresSession(etat.etudiant, etat.role)) {
        const radio = main.querySelector(`#evaluation [name="etat-${CSS.escape(c.id)}"][value="${valeur}"]`);
        if (!radio) continue;
        radio.checked = true;
        radio.dispatchEvent(new Event('change', {bubbles:true}));
        dernier = radio;
      }
      dernier?.dispatchEvent(new Event('input', {bubbles:true}));
      if (main.querySelector('#evaluation [data-radios-grille]')) synchroniserGrille();
      if (valeur === 'NA') {
        for (const q of main.querySelectorAll('#evaluation .panneau-criteres .question[data-critere]')) q.hidden = false;
        main.querySelector('#evaluation .justification textarea')?.focus();
      }
    }
  });
  main.addEventListener('change', event => {
    const choix = event.target.closest?.('[data-changer-groupe]');
    if (!choix || !navigationAnnuelle?.url || choix.value === navigationAnnuelle.groupe) return;
    if (etat.sale && !window.confirm('Quitter cette fiche ? Les dernières modifications ne sont pas enregistrées.')) { choix.value = navigationAnnuelle.groupe; return; }
    const url = new URL(navigationAnnuelle.url);
    url.searchParams.set('groupe', choix.value);
    if (navigationAnnuelle.direction && navigationAnnuelle.prof) url.searchParams.set('enseignant', navigationAnnuelle.prof);
    if (navigationAnnuelle.direction) url.searchParams.set('annee', navigationAnnuelle.annee);
    url.hash = 'encodage';
    window.location.assign(url.href);
  });
  // Descend à l’encodage : la grille du groupe (ordinateur) ou la liste des étudiants (téléphone, onglet Étudiants).
  function allerEncodage() {
    if (etat.vue !== 'prof' && etat.vue !== 'fiche') return;
    if (etat.vue === 'prof' && document.body.dataset.onglet && document.body.dataset.onglet !== 'etudiants') { etat.onglet = 'etudiants'; render(); }
    const cible = main.querySelector('[data-encodage]') || main.querySelector('.continuer') || main.querySelector('.list-panel');
    if (!cible) return;
    cible.scrollIntoView({block:'start'});
    (main.querySelector('.grille-groupe tr[aria-current] .ligne-etudiant') || cible.querySelector('button'))?.focus({preventScroll:true});
  }
  // Clavier dans la grille : A, N, Suppr donnent la réponse et passent à la case suivante ; les flèches se déplacent.
  main.addEventListener('keydown', event => {
    const b = event.target.closest?.('.cellule[data-cellule]');
    if (!b || event.ctrlKey || event.metaKey || event.altKey) return;
    const fleches = {ArrowRight:'droite', ArrowLeft:'gauche', ArrowUp:'haut', ArrowDown:'bas'};
    if (fleches[event.key]) {
      event.preventDefault();
      caseVoisine(b, fleches[event.key])?.focus();
      return;
    }
    const val = {a:'A', n:'NA', Delete:'', Backspace:''}[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (val === undefined || b.getAttribute('aria-disabled') === 'true') return;
    event.preventDefault();
    appliquerCase(b.closest('tr').dataset.ligne, b.dataset.cellule, val, true);
  });
  // Au-dessus de la grille, le libellé complet du critère qui a le focus ; sa colonne est marquée.
  main.addEventListener('focusin', event => {
    const b = event.target.closest?.('.cellule[data-cellule]');
    if (!b) return;
    const c = ref.criteres.find(x => x.id === b.dataset.cellule);
    const barre = main.querySelector('[data-critere-focus]');
    if (barre && c) barre.innerHTML = `<b class="mono">${h(c.id)}</b> · ${h(c.acquis)} · ${h(c.texte)}`;
    for (const th of main.querySelectorAll('.grille-groupe th.code')) th.classList.toggle('actif', th.dataset.col === b.dataset.cellule);
  });
  // Panneau : la justification d’un critère apparaît dès qu’il passe en non acquis.
  main.addEventListener('change', event => {
    const radio = event.target.closest?.('[data-radios-grille] input');
    if (!radio) return;
    const critere = radio.name.slice('etat-'.length);
    const question = main.querySelector(`.panneau-criteres .question[data-critere="${CSS.escape(critere)}"]`);
    if (!question) return;
    const na = main.querySelector(`#evaluation [name="etat-${CSS.escape(critere)}"][value="NA"]`)?.checked;
    question.hidden = !na && !question.querySelector('textarea').value.trim();
  });
  // Fiche par élève : compteur de l’acquis mis à jour à chaque réponse, et accès direct à la première case vide.
  main.addEventListener('change', event => {
    const bloc = event.target.closest?.('.bloc-aa');
    if (!bloc || !event.target.matches('input[type=radio]')) return;
    const notes = {};
    for (const q of bloc.querySelectorAll('.question')) notes[q.dataset.critere] = {etat:q.querySelector('input:checked')?.value || ''};
    bloc.querySelector('[data-compte-aa]').textContent = compteAA(Object.keys(notes).map(id => ({id})), notes);
  });
  main.addEventListener('click', event => {
    if (!event.target.closest('[data-case-vide]')) return;
    const vide = [...main.querySelectorAll('#evaluation .question')].find(q => !q.querySelector('input:checked'));
    if (!vide) return;
    const bloc = vide.closest('details');
    if (bloc) bloc.open = true;
    vide.scrollIntoView({block:'center'});
    vide.querySelector('input')?.focus({preventScroll:true});
  });
  // Bascule grille / fiche quand la largeur change (fenêtre redimensionnée), jamais au milieu d’une saisie.
  new ResizeObserver(() => {
    if (dernierMode === null || etat.sale || enregistrement) return;
    if (modeGrille() !== dernierMode) render();
  }).observe(main);
  navigationGroupes();
  render();
  if (location.hash === '#encodage') {
    history.replaceState(null, '', location.pathname + location.search);
    requestAnimationFrame(() => requestAnimationFrame(allerEncodage));
  }
})();
