// Onglet « Suivi et Conseil » : avancement de tous les groupes, puis bilans, décisions, seconde session et réouverture d’un groupe.
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const vue = el('vue-suivi');
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = v => new Intl.NumberFormat('fr-BE', {maximumFractionDigits: 2}).format(v);
  const norm = v => String(v ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const {bilan, dossierSession2, decisionsPossibles, coursEvaluateurs} = window.IFCEvaluation;
  const libelles = {A:'Acquis', NA:'Non acquis', incomplet:'Incomplet', vide:'Non évalué'};
  const decisions = {reussite:'Réussite', ajourne:'Ajournement', refus:'Refus'};
  const etats = {valide:['A','Validée'], brouillon:['incomplet','Brouillon'], rouverte:['incomplet','Rouverte'], vide:['vide','À commencer']};
  const badge = (classe, texte) => `<span class="badge ${classe}">${h(texte)}</span>`;
  const dateLongue = iso => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('fr-BE', {day:'numeric', month:'long', year:'numeric'}) : '';
  const dateCourte = iso => iso ? iso.split('-').reverse().join('/') : '—';
  const message = el('suivi-message');
  let suivi = null, donnees = null, session = 1, choisi = '', occupe = false;
  // Conseil : étudiant sélectionné, filtre de la grille, décision prête à partir (annulable pendant 5 secondes).
  let selection = '', filtreConseil = 'tous', enAttente = null;

  const annee = () => window.IFCGipsActif?.organisation?.annee;
  // Lignes squelettes pendant un chargement (pas d’écran blanc, pas d’animation).
  const squelette = (lignes, colonnes) => Array.from({length:lignes}, () =>
    `<tr class="squelette" aria-hidden="true">${'<td><span></span></td>'.repeat(colonnes)}</tr>`).join('');
  // Étudiants par ordre alphabétique (nom de famille, puis prénom), d’après l’extrait GIPS ; à défaut, le nom affiché.
  function trierEtudiants(source) {
    const gips = new Map((window.IFCGipsActif?.organisation?.etudiants || []).map(p => [p.id, [p.nom, p.prenom].join(' ')]));
    const cle = e => gips.get(e.id) || e.nom || '';
    source.etudiants = [...(source.etudiants || [])].sort((a, b) => cle(a).localeCompare(cle(b), 'fr', {sensitivity:'base'}));
    return source;
  }
  const envoyer = (action, parametres = {}) => IFCDirection.envoyer(action, {annee: annee(), groupe: choisi, ...parametres});

  async function tache(travail) {
    if (occupe) return;
    occupe = true;
    vue.querySelectorAll('button').forEach(b => b.disabled = true);
    message.classList.remove('error');
    try { message.textContent = await travail(); }
    catch (e) { message.textContent = e.message; message.classList.add('error'); }
    finally { occupe = false; vue.querySelectorAll('button').forEach(b => b.disabled = false); }
    // Le message s’écrit en haut de la page : on le ramène à l’écran pour qu’il ne passe pas inaperçu.
    if (message.textContent) message.scrollIntoView({block:'nearest'});
  }

  // Vue d’ensemble : un tableau des groupes publiés sur le site.
  async function chargerSuivi() {
    if (!annee()) throw new Error('Aucun extrait GIPS : ouvre la page avec le raccourci « Ouvrir IFC Évaluations ».');
    if (!suivi) el('suivi-groupes').innerHTML = squelette(8, 8);
    suivi = await IFCDirection.envoyer('suivi', {annee: annee()});
    window.dispatchEvent(new CustomEvent('ifc-suivi', {detail: suivi}));
    afficherSuivi();
    return 'Suivi actualisé depuis le site.';
  }
  function afficherSuivi() {
    const corps = el('suivi-groupes');
    const vide = el('suivi-vide');
    if (!suivi) {
      corps.replaceChildren();
      vide.hidden = false;
      vide.textContent = IFCDirection.aCle() ? 'Clique sur « Actualiser depuis le site ».' : 'Renseigne la clé Direction dans Réglages pour voir l’encodage.';
      return;
    }
    const aujourdhui = new Date().toISOString().slice(0, 10);
    const termes = norm(el('suivi-recherche').value).trim().split(/\s+/).filter(Boolean);
    const filtre = el('suivi-filtre').value;
    const garder = g => termes.every(t => norm(g.id + ' ' + g.titre).includes(t)) && ({
      '': true,
      encours: g.valides + g.brouillons > 0,
      termines: Boolean(g.fin && g.fin < aujourdhui),
      adecider: g.valides > 0 && g.decisions < g.etudiants,
      sansgrille: !g.grille,
    })[filtre];
    // Promotions de l’école (réglées dans Année et comptes) : filtre et classement par promotion.
    const P = window.IFCPromotions;
    const choixPromotion = el('suivi-promotion');
    const promotion = choixPromotion.value;
    const avecPromotions = Boolean(P) && suivi.groupes.some(g => P.de(g.id).length);
    choixPromotion.closest('label').hidden = !avecPromotions;
    if (avecPromotions) {
      choixPromotion.innerHTML = '<option value="">Toutes</option>' + P.ordre().map(c => `<option value="${h(c)}">${h(c)}</option>`).join('')
        + '<option value="-">Sans promotion</option>';
      choixPromotion.value = [...choixPromotion.options].some(o => o.value === promotion) ? promotion : '';
    }
    const dansPromotion = g => !avecPromotions || !choixPromotion.value
      || (choixPromotion.value === '-' ? !P.de(g.id).length : P.de(g.id).includes(choixPromotion.value));
    const groupes = suivi.groupes.filter(g => garder(g) && dansPromotion(g))
      .sort((a, b) => (a.fin || '9').localeCompare(b.fin || '9') || a.id.localeCompare(b.id, 'fr'));
    const ligne = (g, code) => {
      const part = g.attendues ? Math.round(100 * g.valides / g.attendues) : 0;
      const termine = g.fin && g.fin < aujourdhui;
      const communes = avecPromotions ? P.de(g.id).filter(c => c !== code) : [];
      return `<tr><th scope="row"><span class="ue-code">${h(g.id)}</span><span>${h(g.titre)}</span>${communes.length ? `<span class="badge vide">commune avec ${h(communes.join(', '))}</span>` : ''}</th>
        <td>${dateCourte(g.fin)}${termine ? ' <span class="badge vide">terminé</span>' : ''}</td><td>${g.etudiants}</td>
        <td><div class="progression"><span class="progression-barre" aria-hidden="true"><span style="width:${part}%"></span></span>
          <span>${g.valides} / ${g.attendues}</span></div></td>
        <td>${g.brouillons || '—'}</td><td>${g.decisions} / ${g.etudiants}</td>
        <td>${g.grille ? badge('A', 'publiée') : badge('NA', 'manquante')}</td>
        <td><button type="button" class="btn subtle" data-groupe="${h(g.id)}">Ouvrir →</button></td></tr>`;
    };
    // Une ligne de titre par promotion : son avancement et ses décisions, comme un tableau de bord de la classe.
    const somme = (liste, champ) => liste.reduce((n, g) => n + (g[champ] || 0), 0);
    const titre = (code, liste) => `<tr class="promotion-ligne"><th scope="rowgroup" colspan="8"><b>${code ? h(code) : 'Sans promotion'}</b>
      <span>${liste.length} UE · fiches validées ${somme(liste, 'valides')} / ${somme(liste, 'attendues')} · décisions ${somme(liste, 'decisions')} / ${somme(liste, 'etudiants')}</span></th></tr>`;
    corps.innerHTML = avecPromotions
      ? P.regrouper(groupes, g => g.id).filter(b => !choixPromotion.value || b.code === (choixPromotion.value === '-' ? '' : choixPromotion.value)).map(b => titre(b.code, b.elements) + b.elements.map(g => ligne(g, b.code)).join('')).join('')
      : groupes.map(g => ligne(g, '')).join('');
    vide.hidden = Boolean(groupes.length);
    vide.textContent = 'Aucun groupe ne correspond.';
    const valides = suivi.groupes.reduce((n, g) => n + g.valides, 0), attendues = suivi.groupes.reduce((n, g) => n + g.attendues, 0);
    el('suivi-total').textContent = groupes.length + ' / ' + suivi.groupes.length + ' groupes · ' + valides + ' fiches validées sur ' + attendues;
  }

  // Un groupe : bilans calculés par evaluation.js à partir des fiches validées.
  const dossierS = (id, s = session) => {
    const d = donnees.dossiers[id];
    return s === 2 ? d.s2 : d.s1;
  };
  function bilanEtudiant(id, s = session) {
    const d = donnees.dossiers[id];
    const ref = donnees.referentiel;
    return s === 2 && d.s2 ? bilan(ref, dossierSession2(ref, d.s1, d.s2, d.s2.reprises)) : bilan(ref, d.s1);
  }
  const etudiantsSession = () => donnees.etudiants.filter(e => session === 1 || donnees.dossiers[e.id].s2);

  // Conseil des études : la grille du groupe à gauche, l’étudiant sélectionné dans un panneau à droite.
  // Décision possible ou non : evaluation.js (decisionsPossibles), la même règle que le site.
  const dossierBilan = (id, s = session) => {
    const d = donnees.dossiers[id];
    return s === 2 && d.s2 ? dossierSession2(donnees.referentiel, d.s1, d.s2, d.s2.reprises) : d.s1;
  };
  const libellesCourts = {reussite:'Réussite', ajourne:'Ajourn.', refus:'Refus'};
  function situation(id) {
    const ref = donnees.referentiel;
    const dossier = dossierBilan(id);
    const b = bilan(ref, dossier);
    const decision = dossierS(id).decision;
    const validees = coursEvaluateurs(ref).every(c => dossier.fiches[c.id]?.valide);
    const proposee = b.resultat === 'A' && b.pourcentage !== null ? 'reussite' : b.resultat === 'NA' ? (session === 1 ? 'ajourne' : 'refus') : '';
    const attente = enAttente?.id === id ? enAttente : null;
    return {b, dossier, decision, validees, proposee, attente, possibles:decisionsPossibles(ref, dossier, session),
      filtre: decision || attente ? 'decidees' : validees || b.resultat === 'NA' ? 'adecider' : 'attente'};
  }
  const filtresConseil = [['tous','Tous'], ['adecider','À décider'], ['attente','Fiches en attente'], ['decidees','Décidées']];
  const prochainADecider = apres => {
    const liste = etudiantsSession();
    const i = liste.findIndex(e => e.id === apres);
    return [...liste.slice(i + 1), ...liste.slice(0, Math.max(i, 0))].find(e => e.id !== apres && situation(e.id).filtre === 'adecider')?.id || '';
  };

  function afficherGroupe() {
    const ref = donnees.referentiel;
    el('suivi-liste').hidden = true;
    el('conseil').hidden = false;
    el('fil-groupe').textContent = donnees.groupe + (session === 2 ? ' · seconde session' : '');
    el('titre-groupe').textContent = 'Conseil des études · ' + (donnees.titreGroupe || ref.titre);
    el('resume-groupe').textContent = donnees.grilleDisponible
      ? 'Session ' + session + ' · ' + etudiantsSession().length + ' étudiants · ' + ref.cours.length + ' cours · grille v' + ref.version
      : 'La grille de cette UE n’est pas encore publiée : aucun bilan possible.';
    if (!el('conseil-date').value) el('conseil-date').value = new Date().toISOString().slice(0, 10);
    majCloture();
    const avecS2 = donnees.etudiants.some(e => donnees.dossiers[e.id].s2);
    if (!avecS2) session = 1;
    el('sessions').innerHTML = avecS2 ? [1, 2].map(s => `<button type="button" class="btn" data-session="${s}" aria-pressed="${s === session}">Session ${s}</button>`).join('') : '';
    const liste = etudiantsSession();
    const situations = new Map(liste.map(e => [e.id, situation(e.id)]));
    el('conseil-filtres').innerHTML = filtresConseil.map(([id, lib]) => {
      const n = id === 'tous' ? liste.length : liste.filter(e => situations.get(e.id).filtre === id).length;
      return `<button type="button" class="btn" data-filtre-conseil="${id}" aria-pressed="${filtreConseil === id}">${lib} <span class="mono">${n}</span></button>`;
    }).join('');
    el('conseil-entetes').innerHTML = `<tr><th scope="col" class="col-etudiant">Étudiant</th>${ref.acquis.map(a => `<th scope="col" class="aa" title="${h(a.titre)}">${h(a.id)}</th>`).join('')}
      <th scope="col">Fiches</th><th scope="col" class="num">Maîtrise /50</th><th scope="col" class="num">Cote prop.</th><th scope="col">Décision</th><th scope="col" class="num">Retenue</th><th scope="col">État</th></tr>`;
    const visibles = liste.filter(e => filtreConseil === 'tous' || situations.get(e.id).filtre === filtreConseil);
    if (!liste.some(e => e.id === selection)) selection = (liste.find(e => situations.get(e.id).filtre === 'adecider') || liste[0])?.id || '';
    el('etudiants').innerHTML = visibles.map(e => {
      const s = situations.get(e.id);
      const d = dossierS(e.id);
      const fiches = coursEvaluateurs(ref).map(c => d.fiches[c.id] || {etat:'vide'});
      const valides = fiches.filter(f => f.etat === 'valide').length;
      const code = s.attente?.lot.decision || s.decision?.decision || '';
      const choix = ['reussite', 'ajourne', 'refus'].map(k => {
        const p = s.possibles[k];
        return `<button type="button" class="seg" data-decider="${k}" aria-pressed="${code === k}"${p.ok ? '' : ` aria-disabled="true" title="${h(p.raison)}"`}>${libellesCourts[k]}</button>`;
      }).join('');
      // Décision automatique (fiches des enseignants) ou décision de la direction, qui la remplace.
      const etatLigne = s.attente ? badge('incomplet', 'Envoi dans 5 s') : s.decision ? badge('A', s.decision.auto ? 'Enregistrée' : 'Par la direction')
        : s.proposee ? badge('vide', 'Proposée') : badge('vide', 'En attente');
      return `<tr data-ligne="${h(e.id)}"${e.id === selection ? ' aria-current="true"' : ''}>
        <th scope="row"><button type="button" class="ligne-etudiant" data-etudiant="${h(e.id)}"><b>${h(e.nom)}</b><small>${h(e.matricule)}</small></button></th>
        ${ref.acquis.map(a => { const v = s.b.acquis[a.id]; return `<td><span class="badge ${v}" title="${h(a.id + ' · ' + libelles[v])}">${{A:'A', NA:'NA', incomplet:'I', vide:'·'}[v] || '·'}</span></td>`; }).join('')}
        <td>${valides} / ${fiches.length}</td>
        <td class="num">${s.b.maitrise.total !== null ? fmt(s.b.maitrise.total) : '·'}</td>
        <td class="num">${s.b.pourcentage !== null ? fmt(s.b.pourcentage) : '·'}</td>
        <td><div class="seg-groupe" role="group" aria-label="Décision pour ${h(e.nom)}">${choix}</div></td>
        <td class="num">${s.decision?.cote != null ? fmt(s.decision.cote) : '·'}</td>
        <td>${etatLigne}</td></tr>`;
    }).join('');
    el('conseil-vide').hidden = visibles.length > 0;
    el('detail').hidden = !selection;
    if (selection) afficherDetail(selection);
  }

  function afficherDetail(id) {
    const ref = donnees.referentiel;
    const e = donnees.etudiants.find(x => x.id === id);
    const d = dossierS(id);
    const s = situation(id);
    selection = id;
    for (const tr of el('etudiants').querySelectorAll('tr')) tr.toggleAttribute('aria-current', tr.dataset.ligne === id);
    const liste = etudiantsSession();
    const detail = el('detail');
    detail.hidden = false;
    detail.dataset.etudiant = id;
    el('detail-nom').textContent = e.nom;
    el('detail-matricule').textContent = e.matricule + ' · ' + (liste.findIndex(x => x.id === id) + 1) + ' sur ' + liste.length;
    el('detail-fiches').innerHTML = ref.cours.map(c => {
      const f = d.fiches[c.id] || {etat:'vide', revision:0};
      const [classe, texte] = etats[f.etat];
      const prof = donnees.comptes.find(x => x.id === c.id)?.nom || '';
      return `<li><div><b>${h(c.court || c.nom)}</b><small>${h(prof)}</small></div>${badge(classe, texte)}
        ${f.etat === 'valide' ? `<button type="button" class="btn subtle" data-rouvrir="${h(c.id)}" data-revision="${f.revision}">Rouvrir</button>` : ''}</li>`;
    }).join('');
    // Non acquis des fiches validées, avec la justification de l’enseignant.
    const manques = ref.criteres.filter(c => s.dossier.fiches[c.cours]?.valide && s.dossier.fiches[c.cours].notes?.[c.id]?.etat === 'NA');
    el('detail-manques').innerHTML = manques.length ? `<h3 class="panneau-section">Non acquis</h3><ul class="manques">${manques.map(c =>
      `<li><b class="mono">${h(c.id)}</b> · ${h(c.acquis)} · ${h(c.texte)}<span class="motivation">${h(s.dossier.fiches[c.cours].notes[c.id].observation || '')}</span></li>`).join('')}</ul>` : '';
    const form = el('decision');
    form.reset();
    const actuelle = d.decision;
    el('decision-proposition').textContent = s.proposee === 'reussite' ? 'Proposition : réussite · ' + fmt(s.b.pourcentage) + ' / 100'
      : s.proposee ? 'Proposition : ' + decisions[s.proposee].toLowerCase() : 'Fiches en attente';
    el('decision-actuelle').innerHTML = s.attente ? 'Envoi dans quelques secondes : <b>' + h(decisions[s.attente.lot.decision]) + '</b>.'
      : actuelle ? 'Enregistrée : <b>' + h(decisions[actuelle.decision]) + '</b>' + (actuelle.cote != null ? ' · ' + fmt(actuelle.cote) + ' / 100' : '')
        + (actuelle.auto ? ' · d’après les fiches des enseignants, le ' : ' · par la direction · Conseil du ') + h(dateLongue(actuelle.dateConseil)) + ' · révision ' + actuelle.revision
        + (actuelle.auto ? '<small>Elle suit les fiches jusqu’à la clôture de l’encodage. Enregistrer une autre décision ici la remplace et verrouille les fiches.</small>' : '')
        + (actuelle.motivation ? '<span class="motivation">' + h(actuelle.motivation) + '</span>' : '')
      : 'Proposée, pas encore enregistrée.';
    form.dataset.revision = String(actuelle?.revision || 0);
    // Choix impossibles estompés, avec la raison ; une décision déjà enregistrée reste lisible.
    for (const label of form.querySelectorAll('[data-decision]')) {
      const p = s.possibles[label.dataset.decision];
      const input = label.querySelector('input');
      input.disabled = !p.ok && actuelle?.decision !== input.value;
      label.toggleAttribute('data-impossible', !p.ok);
      label.title = p.ok ? '' : p.raison;
    }
    form.querySelector('[data-ajournement]').hidden = session === 2;
    // Pré-remplissage : la décision en vigueur, sinon la proposition calculée.
    const code = s.attente?.lot.decision || actuelle?.decision || s.proposee;
    if (code) form.elements.decision.value = code;
    form.elements.cote.value = actuelle?.cote ?? (s.b.pourcentage !== null ? Math.round(s.b.pourcentage * 100) / 100 : '');
    form.elements.motivation.value = actuelle?.motivation || '';
    const repris = new Set(actuelle?.reprises?.length ? actuelle.reprises : Object.entries(s.b.acquis).filter(([, v]) => v !== 'A').map(([a]) => a));
    el('reprises').innerHTML = ref.acquis.map(a => `<label><input type="checkbox" name="reprises" value="${h(a.id)}"${repris.has(a.id) ? ' checked' : ''}>
      ${h(a.id)} · ${h(a.titre)} ${badge(s.b.acquis[a.id], libelles[s.b.acquis[a.id]])}</label>`).join('');
    el('decision-enregistrer').textContent = prochainADecider(id) ? 'Enregistrer et suivant' : 'Enregistrer';
    for (const b of detail.querySelectorAll('[data-voisin]')) {
      const i = liste.findIndex(x => x.id === id) + Number(b.dataset.voisin);
      b.disabled = i < 0 || i >= liste.length;
    }
    majFormulaire();
  }

  function majFormulaire() {
    const form = el('decision');
    const code = form.elements.decision.value;
    form.querySelector('[data-cote]').hidden = code !== 'reussite';
    form.querySelector('[data-reprises]').hidden = code !== 'ajourne';
    form.querySelector('[data-motivation]').hidden = code === 'reussite' || !code;
  }

  // Décision : contrôlée ici, puis envoyée au site après 5 secondes, le temps de pouvoir l’annuler.
  function lotDecision() {
    const form = el('decision');
    const code = form.elements.decision.value;
    const s = situation(selection);
    if (!code) throw new Error('Choisis la décision.');
    if (!s.possibles[code].ok) throw new Error(decisions[code] + ' impossible : ' + s.possibles[code].raison.charAt(0).toLowerCase() + s.possibles[code].raison.slice(1));
    const lot = {etudiant:selection, session, revision:Number(form.dataset.revision), decision:code,
      motivation:form.elements.motivation.value.trim(), dateConseil:el('conseil-date').value};
    if (!lot.dateConseil) throw new Error('Indique la date du Conseil, en haut de la page.');
    if (code === 'reussite') {
      lot.cote = Number(form.elements.cote.value);
      if (!(lot.cote >= 50 && lot.cote <= 100)) throw new Error('Indique la cote retenue, entre 50 et 100.');
      lot.motivation = '';
    }
    if (code !== 'reussite' && !lot.motivation) throw new Error('Motive ' + (code === 'refus' ? 'le refus.' : 'l’ajournement.'));
    if (code === 'ajourne') {
      lot.reprises = [...form.querySelectorAll('[name=reprises]:checked')].map(c => c.value);
      if (!lot.reprises.length) throw new Error('Choisis les acquis à représenter en seconde session.');
    }
    return lot;
  }
  function preparerDecision() {
    let lot;
    try { lot = lotDecision(); }
    catch (e) {
      message.textContent = e.message;
      message.classList.add('error');
      return;
    }
    message.textContent = '';
    if (enAttente) envoyerMaintenant();
    const nom = donnees.etudiants.find(x => x.id === lot.etudiant).nom;
    enAttente = {id:lot.etudiant, lot, minuterie:setTimeout(envoyerMaintenant, 5000)};
    el('toast-texte').textContent = decisions[lot.decision] + ' pour ' + nom + ' · enregistrement dans 5 secondes';
    el('conseil-toast').hidden = false;
    const suivant = prochainADecider(lot.etudiant);
    if (suivant) selection = suivant;
    afficherGroupe();
  }
  async function envoyerMaintenant() {
    const p = enAttente;
    if (!p) return;
    if (occupe) { clearTimeout(p.minuterie); p.minuterie = setTimeout(envoyerMaintenant, 300); return; }
    clearTimeout(p.minuterie);
    enAttente = null;
    el('conseil-toast').hidden = true;
    const nom = donnees.etudiants.find(x => x.id === p.id)?.nom || p.id;
    await tache(async () => {
      try {
        await envoyer('conseil-decider', p.lot);
      } finally {
        await charger();
      }
      return 'Décision enregistrée pour ' + nom + '.';
    });
  }
  function annulerDecision() {
    const p = enAttente;
    if (!p) return;
    clearTimeout(p.minuterie);
    enAttente = null;
    el('conseil-toast').hidden = true;
    selection = p.id;
    afficherGroupe();
    message.classList.remove('error');
    message.textContent = 'Décision annulée : rien n’a été envoyé.';
  }
  el('toast-annuler').addEventListener('click', annulerDecision);
  // Le menu Imprimer se ferme dès qu’on clique ailleurs.
  document.addEventListener('click', event => { if (!event.target.closest('#conseil-imprimer')) el('conseil-imprimer').open = false; });
  window.addEventListener('beforeunload', event => { if (enAttente) { event.preventDefault(); event.returnValue = ''; } });
  // Choisir une décision (bouton de la grille, R, A ou F) : une réussite avec sa cote part tout de suite ; sinon le champ requis prend le focus.
  function choisirDecision(id, code) {
    if (id !== selection) afficherDetail(id);
    const form = el('decision');
    const input = form.querySelector(`[name=decision][value="${code}"]`);
    if (!input || input.disabled || !situation(id).possibles[code].ok) {
      message.textContent = decisions[code] + ' impossible pour ' + donnees.etudiants.find(x => x.id === id).nom + ' : ' + situation(id).possibles[code].raison.charAt(0).toLowerCase() + situation(id).possibles[code].raison.slice(1);
      message.classList.add('error');
      return;
    }
    input.checked = true;
    majFormulaire();
    const cote = Number(form.elements.cote.value);
    if (code === 'reussite' && cote >= 50 && cote <= 100) return preparerDecision();
    (code === 'reussite' ? form.elements.cote : form.elements.motivation).focus();
  }

  async function charger() {
    if (!choisi) throw new Error('Choisis un groupe.');
    donnees = trierEtudiants(await envoyer('conseil-groupe'));
    afficherGroupe();
    return 'Groupe chargé : ' + donnees.etudiants.length + ' étudiants.';
  }
  function retourListe() {
    el('conseil-toast').hidden = true;
    el('conseil').hidden = true;
    el('suivi-liste').hidden = false;
    message.textContent = '';
    afficherSuivi();
  }

  // Procès-verbal de la session affichée : une ligne par étudiant, bilans calculés et décisions enregistrées.
  function procesVerbal() {
    const ref = donnees.referentiel;
    const lignes = etudiantsSession().map((e, i) => {
      const d = dossierS(e.id);
      const b = bilanEtudiant(e.id);
      const dec = d.decision;
      const reprises = dec?.reprises?.length ? dec.reprises.join(', ') : '';
      return `<tr><td>${i + 1}</td><td>${h(e.matricule)}</td><th scope="row">${h(e.nom)}</th>`
        + ref.acquis.map(a => `<td class="pv-acquis">${{A:'M', NA:'NM', incomplet:'I', vide:'—'}[b.acquis[a.id]] || '—'}</td>`).join('')
        + `<td>${{A:'Atteint', NA:'Non atteint', incomplet:'Incomplet'}[b.resultat]}</td>`
        + `<td>${b.pourcentage !== null ? fmt(b.pourcentage) : '—'}</td>`
        + `<td><b>${dec ? h(decisions[dec.decision]) : 'À décider'}</b></td>`
        + `<td>${dec?.cote != null ? fmt(dec.cote) : ''}</td>`
        + `<td>${h(reprises)}</td><td class="pv-motivation">${h(dec?.motivation || '')}</td></tr>`;
    }).join('');
    const decs = etudiantsSession().map(e => dossierS(e.id).decision).filter(Boolean);
    const compte = code => decs.filter(x => x.decision === code).length;
    const dates = [...new Set(decs.map(x => x.dateConseil).filter(Boolean))].sort();
    el('pv').innerHTML = `<header class="pv-entete"><p>Institut Fernand Cocq · Année scolaire ${h(donnees.annee || annee())}</p>
        <h1>Procès-verbal du Conseil des études</h1>
        <p><b>${h(ref.titre)}</b>${ref.code ? ' · ' + h(ref.code) : ''}</p>
        <p>Groupe ${h(donnees.groupe)} · ${session === 2 ? 'Seconde' : 'Première'} session · Conseil du ${dates.length ? dates.map(dateLongue).join(', ') : '……………………'}</p></header>
      <table class="pv-table"><thead><tr><th scope="col">N°</th><th scope="col">Matricule</th><th scope="col">Étudiant</th>
        ${ref.acquis.map(a => `<th scope="col" class="pv-acquis">${h(a.id)}</th>`).join('')}
        <th scope="col">Seuil</th><th scope="col">Cote proposée</th><th scope="col">Décision</th><th scope="col">Cote retenue</th>
        <th scope="col">Acquis à représenter</th><th scope="col">Motivation</th></tr></thead><tbody>${lignes}</tbody></table>
      <p class="pv-legende">${ref.acquis.map(a => `<b>${h(a.id)}</b> ${h(a.titre)}`).join(' · ')}<br>M : maîtrisé · NM : non maîtrisé · I : incomplet. Cotes sur 100.</p>
      <p class="pv-totaux">${etudiantsSession().length} étudiants · ${compte('reussite')} réussite(s) · ${compte('ajourne')} ajournement(s) · ${compte('refus')} refus · ${etudiantsSession().length - decs.length} à décider</p>
      <div class="pv-signatures"><div>Le président du Conseil</div><div>Les membres du Conseil</div></div>
      <p class="pv-pied">Établi le ${dateLongue(new Date().toISOString().slice(0, 10))} à partir d’IFC Évaluations.</p>`;
    document.body.classList.add('impression-pv');
    window.print();
  }
  window.addEventListener('afterprint', () => { document.body.classList.remove('impression-pv', 'impression-motivations'); el('page-portrait')?.remove(); });

  // Motivations d’ajournement (session 1) et de refus : une page A4 par étudiant, d’après les modèles de l’IFC (Donnees/sources/motivations).
  // Acquis non atteints tirés de la grille, texte du Conseil repris ; tout reste modifiable à l’écran avant l’impression.
  const minuscule = t => t ? t.charAt(0).toLocaleLowerCase('fr') + t.slice(1) : '';
  // Motivation des enseignants : un paragraphe par ligne (un cours par paragraphe quand plusieurs cours motivent).
  const paragraphes = (t, classe = '') => String(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean)
    .map(x => '<p' + (classe ? ' class="' + classe + '"' : '') + '>' + h(x) + '</p>').join('');
  const dateNumerique = iso => iso ? iso.split('-').reverse().join('/') : '……………………';
  function nomPrenom(id) {
    const g = (window.IFCGipsActif?.organisation?.etudiants || []).find(p => p.id === id);
    return g ? [String(g.nom || '').toLocaleUpperCase('fr'), g.prenom].filter(Boolean).join(' ') : donnees.etudiants.find(e => e.id === id)?.nom || id;
  }
  // Section officielle de l’UE (Cartographie des formations), mot pour mot, avec son code.
  function sectionOfficielle(ref) {
    const code = String(ref.dossierPedagogique || ref.code || '').replace(/\s+/g, '');
    const s = (window.IFCReferentielOfficiel?.sections || []).filter(x => (x.ues || []).includes(code));
    const espace = c => String(c).replace(/^(\d\d)(\d\d)(\d\d)(S\d\d)(D\d)$/, '$1 $2 $3 $4 $5');
    return {nom:s.map(x => x.nom).join(' / ') || ref.section || '', code:s.map(x => espace(x.code)).join(' / ')};
  }
  function acquisNonAtteints(id, s, dec) {
    const b = bilanEtudiant(id, s);
    const na = donnees.referentiel.acquis.filter(a => b.acquis[a.id] === 'NA').map(a => a.id);
    return s === 1 && dec?.reprises?.length ? dec.reprises : na;
  }
  function listeAcquis(ids) {
    return '<ul>' + donnees.referentiel.acquis.filter(a => ids.includes(a.id)).map(a => '<li>' + h(minuscule(a.texte))
      + (a.points?.length ? '<ul>' + a.points.map(p => '<li>' + h(minuscule(p)) + '</li>').join('') + '</ul>' : '') + '</li>').join('') + '</ul>';
  }
  // Cours où un critère de ces acquis est non acquis : « partie communication ».
  function parties(id, s, ids) {
    const ref = donnees.referentiel, dossier = dossierBilan(id, s);
    const cours = [...new Set(ref.criteres.filter(k => ids.includes(k.acquis) && dossier.fiches[k.cours]?.valide
      && dossier.fiches[k.cours].notes?.[k.id]?.etat === 'NA').map(k => k.cours))];
    const noms = cours.map(c => ref.cours.find(x => x.id === c)?.nom).filter(Boolean).map(minuscule);
    return noms.length ? ' - partie ' + noms.join(' et ') : '';
  }
  const enteteIFC = () => `<header class="mot-entete"><img src="Donnees/assets/logo-ifc.jpeg" alt="Institut Fernand Cocq">
    <div><b>Commune d’Ixelles · Institut Fernand Cocq</b><span>Rue du Président, 54 · 1050 Ixelles · Tél. : 02/515.78.11</span>
    <span>Courriel : ifc@ixelles.brussels · Internet : www.ifcxl.be · Matricule : 2.132.024</span></div></header>`;
  // Signatures des enseignants (07/12/2026) : celles qui couvrent les fiches actuelles de l’étudiant (IFCEvaluation.signaturesFeuille).
  // Un enseignant sans signature valable garde son nom et une place vide, pour signer à la main ; l’alerte ne s’imprime pas.
  // La case « La direction » reste vide : la direction signe à la main.
  function signaturesConseil(e, s) {
    const d = donnees.dossiers[e.id];
    const cases = window.IFCEvaluation.signaturesFeuille?.(donnees.referentiel, donnees.signatures, e.id, d.s1,
      s === 2 ? d.s2 : null, s === 2 ? d.s2?.reprises : []) || [];
    const jour = iso => new Date(String(iso).replace(' ', 'T') + (/[Z+]/.test(String(iso)) ? '' : 'Z')).toLocaleDateString('fr-BE');
    const alertes = {refaire:'Signature à refaire : fiche modifiée après la signature', absente:'Pas encore signée sur le site'};
    return cases.length ? '<div class="mot-sig-liste">' + cases.map(c => `<div class="mot-sig" data-signature-etat="${c.etat}">
      <span class="mot-sig-zone">${c.etat === 'signee' && c.image ? `<img src="${h(c.image)}" alt="Signature de ${h(c.nom)}">` : c.etat === 'direction' ? 'Encodée par la direction' : ''}</span>
      <b>${h(c.nom)}</b>${c.etat === 'signee' ? '<small>Signé le ' + h(jour(c.date)) + '</small>' : ''}${alertes[c.etat] ? '<small class="mot-sig-alerte">' + alertes[c.etat] + '</small>' : ''}</div>`).join('') + '</div>' : '';
  }
  function pageAjournement(e) {
    const ref = donnees.referentiel, dec = dossierS(e.id, 1).decision, ids = acquisNonAtteints(e.id, 1, dec);
    return `<article class="mot-page" contenteditable="true" spellcheck="false">${enteteIFC()}
      <p class="mot-annee">Année scolaire : ${h(donnees.annee || annee())}</p>
      <h1>Motivation suite à une décision d’ajournement</h1>
      <dl class="mot-infos"><dt>Session</dt><dd>1re session</dd><dt>Nom – Prénom</dt><dd>${h(nomPrenom(e.id))}</dd>
        <dt>Unité d’enseignement</dt><dd>${h(ref.titre)}${h(parties(e.id, 1, ids))}</dd><dt>Date de délibération</dt><dd>${h(dateNumerique(dec?.dateConseil))}</dd></dl>
      <h2>Motivation</h2>
      <p>L’étudiant(e) n’a pas été en mesure :</p>${listeAcquis(ids)}
      ${paragraphes(dec?.motivation)}
      <div class="mot-signatures"><div>Le Conseil des études${signaturesConseil(e, 1)}</div><div>La direction</div></div>
    </article>`;
  }
  function pageRefus(e, s) {
    const ref = donnees.referentiel, dec = dossierS(e.id, s).decision, ids = acquisNonAtteints(e.id, s, dec), section = sectionOfficielle(ref);
    const ei = /épreuve intégrée/i.test(ref.titre || '');
    return `<article class="mot-page" contenteditable="true" spellcheck="false">${enteteIFC()}
      <p class="mot-date">Date : ${h(dateNumerique(new Date().toISOString().slice(0, 10)))}</p>
      <h1>Motivation d’une décision de refus</h1>
      <dl class="mot-infos"><dt>Année scolaire</dt><dd>${h(donnees.annee || annee())}</dd><dt>Date de délibération</dt><dd>${h(dateNumerique(dec?.dateConseil))}</dd>
        <dt>Session</dt><dd>${s === 2 ? '2e session' : '1re session'}</dd><dt>Nom – Prénom</dt><dd>${h(nomPrenom(e.id))}</dd>
        <dt>Section</dt><dd>${h(section.nom)}</dd><dt>Code de la section</dt><dd>${h(section.code)}</dd>
        <dt>Unité d’enseignement</dt><dd>${h(ref.titre)}</dd><dt>Code de l’unité d’enseignement</dt><dd>${h(ref.dossierPedagogique || ref.code || '')}</dd>
        <dt>Type d’unité d’enseignement</dt><dd>${ei ? '☐' : '☒'} autre que l’épreuve intégrée · ${ei ? '☒' : '☐'} épreuve intégrée</dd>
        <dt>Décision</dt><dd><b>Refus</b></dd></dl>
      <h2>Motivation de la décision</h2>
      <p><b>Base légale de la décision :</b></p>
      <ul><li>Décret organisant l’enseignement de promotion sociale du 16/04/1991 ;</li>
        <li>Arrêté du Gouvernement de la Communauté française portant règlement général des études de l’enseignement secondaire de promotion sociale du 02/09/2015.</li></ul>
      <p><b>Identification des acquis d’apprentissage non atteints :</b></p>
      <p>L’étudiant(e) n’a pas été en mesure :</p>${listeAcquis(ids)}
      <p><b>Explications :</b></p>${paragraphes(dec?.motivation, 'mot-explications') || '<p class="mot-explications"></p>'}
      <h2>Voies de recours interne</h2>
      <p>Tout étudiant a le droit d’introduire un recours contre une décision de refus prise à son égard par le Conseil des études réuni dans le cadre d’une unité d’enseignement.</p>
      <p>Pour toutes les modalités relatives au recours interne, veuillez vous référer au Règlement d’ordre intérieur transmis lors de l’inscription.</p>
      <div class="mot-signatures"><div>Les membres du Conseil des études${signaturesConseil(e, s)}</div><div>La direction</div></div>
    </article>`;
  }
  function ouvrirMotivations(type) {
    el('conseil-imprimer').open = false;
    if (type === 'ajourne' && session === 2) throw new Error('Les ajournements se décident en première session : passe en Session 1 pour leurs motivations.');
    const liste = etudiantsSession().filter(e => dossierS(e.id)?.decision?.decision === type);
    if (!liste.length) throw new Error(type === 'ajourne' ? 'Aucun ajournement décidé en première session pour ce groupe.'
      : 'Aucun refus décidé en ' + (session === 2 ? 'seconde' : 'première') + ' session pour ce groupe.');
    el('motivations-titre').textContent = (type === 'ajourne' ? 'Motivations d’ajournement' : 'Motivations de refus') + ' · ' + donnees.groupe + ' · '
      + liste.length + ' étudiant' + (liste.length > 1 ? 's' : '');
    el('motivations-pages').innerHTML = liste.map(e => type === 'ajourne' ? pageAjournement(e) : pageRefus(e, session)).join('');
    el('motivations').showModal();
    return liste.length + ' motivation(s) prête(s) : corrige si besoin, puis Imprimer / PDF.';
  }
  el('conseil-motivations-ajourne').addEventListener('click', async () => { await envoyerMaintenant(); if (donnees) tache(async () => ouvrirMotivations('ajourne')); });
  el('conseil-motivations-refus').addEventListener('click', async () => { await envoyerMaintenant(); if (donnees) tache(async () => ouvrirMotivations('refus')); });
  el('motivations-fermer').addEventListener('click', () => el('motivations').close());
  // Chrome prend l’orientation de la règle de page générale (paysage, pour le procès-verbal) : on impose le portrait le temps d’imprimer.
  el('motivations-imprimer').addEventListener('click', () => {
    if (!el('page-portrait')) document.head.insertAdjacentHTML('beforeend', '<style id="page-portrait">@page {size:A4 portrait;margin:0}</style>');
    document.body.classList.add('impression-motivations');
    window.print();
  });
  el('conseil-pv').addEventListener('click', async () => { el('conseil-imprimer').open = false; await envoyerMaintenant(); if (donnees) procesVerbal(); });
  // Clôture de l’encodage du groupe : les enseignants ne modifient plus leurs fiches (la direction peut encore saisir et rouvrir).
  // Le bouton est créé ici, à côté des autres actions du groupe.
  const boutonCloture = el('conseil-cloture');
  const etatCloture = el('etat-cloture');
  function majCloture() {
    const clos = donnees?.encodageClos;
    boutonCloture.textContent = clos ? 'Rouvrir l’encodage' : 'Clôturer l’encodage';
    etatCloture.textContent = clos ? 'Encodage clôturé le ' + dateCourte(clos) + ' : les enseignants ne modifient plus leurs fiches.'
      : 'Encodage ouvert : les enseignants peuvent encore modifier leurs fiches, même validées.';
  }
  boutonCloture.addEventListener('click', () => {
    if (!donnees) return;
    const clore = !donnees.encodageClos;
    const fiches = donnees.etudiants.flatMap(e => coursEvaluateurs(donnees.referentiel).map(c => donnees.dossiers[e.id].s1.fiches[c.id]));
    const validees = fiches.filter(f => f?.etat === 'valide').length;
    if (!window.confirm(clore ? 'Clôturer l’encodage du groupe ' + donnees.groupe + ' : ' + validees + ' fiche(s) validée(s) sur ' + fiches.length
      + '. Les enseignants ne pourront plus modifier leurs fiches.'
      : 'Rouvrir l’encodage du groupe ' + donnees.groupe + ' ? Les enseignants pourront de nouveau modifier leurs fiches.')) return;
    tache(async () => {
      const r = await envoyer('encodage-clore', {clos: clore});
      donnees.encodageClos = r.encodageClos;
      majCloture();
      return clore ? 'Encodage clôturé pour ' + donnees.groupe + '.' : 'Encodage rouvert pour ' + donnees.groupe + '.';
    });
  });
  // Remise à zéro du groupe : toutes les fiches et décisions sont effacées sur le site (définitif), le groupe repart sur la dernière grille publiée.
  el('conseil-zero').addEventListener('click', () => {
    if (!donnees) return;
    const code = window.prompt('Remettre à zéro le groupe ' + donnees.groupe + ' ?\n\nToutes les fiches de tous les cours (brouillons compris) et les décisions '
      + 'du Conseil seront effacées sur le site, sans copie. Le groupe prendra la dernière grille publiée.\n\nPour confirmer, recopiez le code du groupe : ' + donnees.groupe, '');
    if (code === null) return;
    if (code.replace(/\s+/g, '').toUpperCase() !== String(donnees.groupe).toUpperCase()) {
      message.textContent = 'Code différent' + (code.trim() ? ' (« ' + code.trim() + ' »)' : '') + ' : il faut recopier le code du groupe, ' + donnees.groupe + '. Rien n’a été effacé.';
      message.classList.add('error');
      message.scrollIntoView({block:'nearest'});
      return;
    }
    tache(async () => {
      const r = await envoyer('groupe-remettre-a-zero', {confirmation: donnees.groupe}).catch(e => {
        // Site encore sur une version sans remise à zéro.
        throw /Action Direction inconnue/.test(e.message) ? new Error('Le site n’a pas encore la version 1.6.17 de l’extension : installez-la, puis recommencez. Rien n’a été effacé.') : e;
      });
      await charger();
      return 'Groupe ' + r.groupe + ' remis à zéro : ' + r.fiches + ' version(s) de fiche et ' + r.decisions + ' décision(s) effacées. Il prendra la dernière grille publiée.';
    });
  });
  // Grilles du groupe et saisie de la direction : la page enseignant (interface.js) s’ouvre dans un cadre avec les fiches réelles.
  // Impression : lecture seule. Saisie : chaque enregistrement est relayé ici et envoyé au site avec la clé Direction.
  const fenetreGrilles = el('grilles-groupe'), cadreGrilles = el('grilles-groupe-cadre');
  let lotGrilles = null, saisieOuverte = false;
  function ouvrirCadre(source, mode) {
    const dossiers = Object.fromEntries(Object.entries(source.dossiers).map(([id, d]) => [id, {fiches:d.s1.fiches, decision:d.s1.decision,
      session2:d.s2 ? {fiches:d.s2.fiches, decision:d.s2.decision, reprises:d.s2.reprises || []} : null}]));
    lotGrilles = {type:'ifc-apercu', referentiel:{...source.referentiel, annee:source.referentiel.annee || source.annee},
      groupe:{id:source.groupe, etudiants:source.etudiants, comptes:source.comptes, dossiers, signatures:source.signatures || null,
        datesExamen:source.datesExamen || {}},
      theme:document.documentElement.dataset.theme,
      session,
      ...(mode === 'saisie' ? {saisie:true, anneeActive:source.anneeActive !== false} : {vue:'grille', imprimer:true})};
    saisieOuverte = mode === 'saisie';
    el('grilles-groupe-titre').textContent = (saisieOuverte ? 'Saisie de la direction · ' : 'Grilles du groupe ') + source.groupe
      + ' · ' + source.etudiants.length + ' étudiants';
    el('grilles-groupe-note').innerHTML = saisieOuverte
      ? 'Tous les cours du groupe. Choisis un cours en haut à droite, ou passe d’un cours à l’autre depuis la fiche d’un étudiant. Chaque fiche enregistrée part sur le site avec la clé Direction et porte la mention « Encodée par la direction ».'
      : 'Une feuille par étudiant, en A4 paysage, avec les résultats validés sur le site. Lecture seule. Pour réimprimer : <b>Imprimer toutes les grilles</b>.';
    cadreGrilles.src = 'Donnees/apercu-enseignant.html';
    fenetreGrilles.showModal();
  }
  el('conseil-grilles').addEventListener('click', async () => { el('conseil-imprimer').open = false; await envoyerMaintenant(); if (donnees) ouvrirCadre(donnees, 'impression'); });
  el('conseil-saisie').addEventListener('click', async () => {
    await envoyerMaintenant();
    if (!donnees || occupe) return;
    tache(async () => {
      const source = trierEtudiants(await envoyer('saisie-groupe'));
      if (!source.grilleDisponible) throw new Error('La grille de cette UE n’est pas publiée : la saisie n’est pas possible.');
      ouvrirCadre(source, 'saisie');
      return 'Saisie ouverte pour ' + source.groupe + '.';
    });
  });
  window.addEventListener('message', async event => {
    if (event.source !== cadreGrilles.contentWindow) return;
    if (event.data?.type === 'ifc-apercu-attente' && lotGrilles) cadreGrilles.contentWindow.postMessage(lotGrilles, '*');
    if (event.data?.type === 'ifc-saisie' && saisieOuverte) {
      const {action, ...valeurs} = event.data.valeurs || {};
      let retour;
      try { retour = {ok:true, resultat:await envoyer('saisie-fiche', {...valeurs, saisie:action})}; }
      catch (e) { retour = {ok:false, message:e.message}; }
      cadreGrilles.contentWindow?.postMessage({type:'ifc-saisie-retour', id:event.data.id, ...retour}, '*');
    }
  });
  el('grilles-groupe-fermer').addEventListener('click', () => fenetreGrilles.close());
  fenetreGrilles.addEventListener('close', () => {
    cadreGrilles.src = 'about:blank';
    lotGrilles = null;
    // Après une saisie, les bilans et la proposition de décision se recalculent avec les fiches enregistrées.
    if (saisieOuverte) { saisieOuverte = false; tache(charger); }
  });

  // Ouvrir un groupe (liste du Suivi ou accueil « À traiter ») : l’écran du Conseil s’affiche tout de suite, avec des lignes squelettes.
  function ouvrirGroupe(id) {
    if (occupe || !IFCDirection.aCle()) return;
    choisi = id;
    session = 1;
    selection = '';
    filtreConseil = 'tous';
    el('suivi-liste').hidden = true;
    el('conseil').hidden = false;
    el('fil-groupe').textContent = id;
    el('titre-groupe').textContent = 'Chargement du groupe ' + id + '…';
    for (const zone of ['resume-groupe', 'etat-cloture', 'conseil-filtres', 'conseil-entetes']) el(zone).textContent = '';
    el('etudiants').innerHTML = squelette(8, 9);
    el('detail').hidden = true;
    tache(async () => {
      try {
        const texte = await charger();
        el('titre-groupe').focus();
        return texte;
      } catch (e) {
        retourListe();
        throw e;
      }
    });
  }
  window.IFCConseilOuvrir = ouvrirGroupe;
  el('suivi-actualiser').addEventListener('click', () => tache(chargerSuivi));
  el('suivi-recherche').addEventListener('input', afficherSuivi);
  el('suivi-filtre').addEventListener('change', afficherSuivi);
  el('suivi-promotion').addEventListener('change', afficherSuivi);
  window.addEventListener('ifc-promotions', () => { if (suivi) afficherSuivi(); });
  el('conseil-retour').addEventListener('click', async () => { await envoyerMaintenant(); tache(async () => { retourListe(); return chargerSuivi(); }); });
  el('decision').addEventListener('change', majFormulaire);
  vue.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b || occupe) return;
    if (b.dataset.groupe) {
      window.scrollTo(0, 0);
      ouvrirGroupe(b.dataset.groupe);
    }
    if (b.dataset.session) { envoyerMaintenant(); session = Number(b.dataset.session); selection = ''; afficherGroupe(); }
    if (b.dataset.etudiant) { afficherDetail(b.dataset.etudiant); el('detail-nom').focus(); }
    if (b.dataset.voisin) deplacer(Number(b.dataset.voisin));
    if (b.dataset.filtreConseil) { filtreConseil = b.dataset.filtreConseil; afficherGroupe(); }
    if (b.dataset.decider && b.getAttribute('aria-disabled') !== 'true') choisirDecision(b.closest('tr').dataset.ligne, b.dataset.decider);
    else if (b.dataset.decider) { afficherDetail(b.closest('tr').dataset.ligne); message.textContent = b.title; message.classList.add('error'); }
    if (b.dataset.rouvrir) {
      const id = el('detail').dataset.etudiant;
      const cours = donnees.referentiel.cours.find(c => c.id === b.dataset.rouvrir);
      if (!window.confirm('Rouvrir la fiche « ' + (cours.court || cours.nom) + ' » pour que l’enseignant la corrige ?')) return;
      tache(async () => {
        await envoyer('conseil-rouvrir', {etudiant:id, cours:cours.id, session, revision:Number(b.dataset.revision)});
        await charger();
        return 'Fiche rouverte. L’enseignant peut la corriger puis la valider de nouveau.';
      });
    }
  });
  el('decision').addEventListener('submit', event => {
    event.preventDefault();
    if (!occupe) preparerDecision();
  });
  // Étudiant précédent ou suivant parmi les lignes affichées.
  function deplacer(sens) {
    const lignes = [...el('etudiants').querySelectorAll('tr')].map(tr => tr.dataset.ligne);
    const i = lignes.indexOf(selection);
    const cible = lignes[i < 0 ? 0 : i + sens];
    if (cible) { afficherDetail(cible); el('etudiants').querySelector(`tr[data-ligne="${CSS.escape(cible)}"]`)?.scrollIntoView({block:'nearest'}); }
  }
  // Clavier pendant le Conseil (hors saisie dans un champ) : flèches ou J/K pour l’étudiant, R, A, F pour décider, Échap ferme le menu.
  document.addEventListener('keydown', event => {
    if (el('conseil').hidden || vue.hidden || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
    if (event.key === 'Escape') { el('conseil-imprimer').open = false; return; }
    if (event.target.closest?.('input, textarea, select, [contenteditable]')) return;
    const touche = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const sens = {ArrowDown:1, j:1, ArrowUp:-1, k:-1}[touche];
    const code = {r:'reussite', a:'ajourne', f:'refus'}[touche];
    if (!sens && !code) return;
    if (!donnees || !selection || occupe) return;
    event.preventDefault();
    if (sens) deplacer(sens);
    else choisirDecision(selection, code);
  });
  // Chargé au démarrage (pour l’accueil) et à chaque retour sur l’onglet quand la liste est affichée.
  window.addEventListener('ifc-site-pret', () => tache(chargerSuivi));
  window.addEventListener('ifc-vue', e => {
    if (e.detail.vue === 'suivi' && IFCDirection.aCle() && suivi && !el('suivi-liste').hidden) tache(chargerSuivi);
  });
  window.addEventListener('ifc-reglages', afficherSuivi);
  afficherSuivi();
})();
