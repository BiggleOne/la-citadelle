// Onglet « Année et comptes » : publier l’organisation GIPS, valider les comptes enseignants, points à corriger dans GIPS.
(() => {
  'use strict';
  const element = id => document.getElementById(id);
  const actualiser = element('annee-actualiser');
  const publier = element('publier-organisation');
  const message = element('annee-message');
  let organisation, revisionGips, gzip, etat, occupe = false;

  // Comptes enseignants (directeur, 07/12/2026) : la direction inscrit l’adresse Microsoft de chaque enseignant ; une adresse
  // enregistrée ouvre l’accès dès la connexion. Remplace les demandes à valider. Le cadre est construit ici : la page
  // IFC Evaluations.html était verrouillée par un navigateur (même procédé que conseil-t.js).
  const DOMAINE_ECOLE = 'secondairexl.com';
  const ancien = element('demandes')?.closest('section');
  const cadre = document.createElement('section');
  cadre.className = 'panel briefing comptes-enseignants';
  cadre.setAttribute('aria-labelledby', 'titre-comptes');
  cadre.innerHTML = `<h2 id="titre-comptes">Comptes enseignants</h2>
    <details class="aide-repliable" data-aide="comptes"><summary>Comment ça marche</summary><p class="note">Inscris l’adresse Microsoft de chaque enseignant, puis « Enregistrer sur le site ». L’enseignant entre dès sa première connexion, sans autre validation. Une autre adresse est refusée et apparaît dans « Connexions refusées », où tu peux l’attribuer à un enseignant. L’adresse école de GIPS (@${DOMAINE_ECOLE}) est proposée quand elle existe. Retirer une adresse ne coupe pas un compte déjà relié.</p></details>
    <div class="comptes-filtres filtres-grille" role="group" aria-label="Afficher">
      <button type="button" class="btn" data-comptes-filtre="tous" aria-pressed="true">Tous</button><button type="button" class="btn" data-comptes-filtre="completer" aria-pressed="false">À compléter</button></div>
    <div id="comptes-refus"></div>
    <div id="comptes" aria-live="polite"><p class="note">Actualise depuis le site pour voir les comptes.</p></div>
    <div class="reglages-actions"><button type="button" class="btn" id="comptes-enregistrer" disabled>Enregistrer sur le site</button>
      <p id="comptes-message" class="message" role="status"></p></div>`;
  if (ancien) ancien.remove();
  message.after(cadre);
  const zoneComptes = element('comptes');
  const zoneRefus = element('comptes-refus');
  const enregistrer = element('comptes-enregistrer');
  const messageComptes = element('comptes-message');
  let comptes = null, filtreComptes = 'tous';
  const libelle = p => (p.nom.toUpperCase() + ' ' + p.prenom).trim() || 'Fiche GIPS sans nom (' + p.id + ')';
  const enseignantsTries = () => [...(organisation?.enseignants || [])].sort((a, b) => libelle(a).localeCompare(libelle(b), 'fr'));
  const proposee = p => String(p.adresse || '').toLowerCase().endsWith('@' + DOMAINE_ECOLE) ? p.adresse.toLowerCase() : '';
  const saisies = () => Object.fromEntries([...zoneComptes.querySelectorAll('input[data-gips]')].map(i => [i.dataset.gips, i.value.trim().toLowerCase()]));
  const modifie = () => Boolean(comptes) && [...zoneComptes.querySelectorAll('input[data-gips]')].some(i => i.value.trim().toLowerCase() !== (comptes.adresses[i.dataset.gips] || ''));
  function etatCompte(p, valeur) {
    if (comptes.relies.includes(p.id)) return ['A', 'Relié'];
    const site = comptes.adresses[p.id] || '';
    if (valeur && valeur === site) return ['vide', 'Autorisé, pas encore connecté'];
    if (valeur) return ['incomplet', 'À enregistrer'];
    return ['NA', 'À compléter'];
  }
  function afficherComptes() {
    if (!comptes || !organisation) return;
    const lignes = enseignantsTries().map(p => {
      const valeur = comptes.adresses[p.id] || (comptes.relies.includes(p.id) ? '' : proposee(p));
      const [classe, texte] = etatCompte(p, valeur);
      return `<tr data-ligne-gips="${h(p.id)}" data-etat="${classe}"><th scope="row">${h(libelle(p))}<small>${h(p.adresse || 'pas d’adresse dans GIPS')}</small></th>
        <td><label class="sr-only" for="adresse-${h(p.id)}">Adresse Microsoft de ${h(libelle(p))}</label>
          <input type="email" id="adresse-${h(p.id)}" data-gips="${h(p.id)}" value="${h(valeur)}" placeholder="prenom.nom@${DOMAINE_ECOLE}" autocomplete="off" spellcheck="false"></td>
        <td data-etat-texte><span class="badge ${classe}">${h(texte)}</span></td></tr>`;
    }).join('');
    zoneComptes.innerHTML = `<div class="table-wrap"><table class="comptes-table"><thead><tr><th>Enseignant</th><th>Adresse Microsoft</th><th>État</th></tr></thead><tbody>${lignes}</tbody></table></div>`;
    const options = enseignantsTries().map(p => `<option value="${h(p.id)}">${h(libelle(p))}</option>`).join('');
    zoneRefus.innerHTML = comptes.refus.length ? `<h3>Connexions refusées <small>${comptes.refus.length}</small></h3>
      <p class="note">Adresses inconnues, ces 30 derniers jours. Attribue-les à l’enseignant, puis enregistre.</p><ul class="comptes-refus">${comptes.refus.map(r =>
        `<li><span><b class="mono">${h(r.adresse)}</b>${r.nom ? ' · ' + h(r.nom) : ''} <small>${h(new Date(r.date).toLocaleString('fr-BE', {day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'}))}</small></span>
        <label>Attribuer à <select data-attribuer="${h(r.adresse)}"><option value="">Choisir…</option>${options}</select></label></li>`).join('')}</ul>` : '';
    filtrerComptes();
    majBoutons();
  }
  function majLigne(input) {
    const p = organisation.enseignants.find(e => e.id === input.dataset.gips);
    const [classe, texte] = etatCompte(p, input.value.trim().toLowerCase());
    const tr = input.closest('tr');
    tr.dataset.etat = classe;
    tr.querySelector('[data-etat-texte]').innerHTML = `<span class="badge ${classe}">${h(texte)}</span>`;
  }
  function filtrerComptes() {
    for (const tr of zoneComptes.querySelectorAll('tr[data-ligne-gips]')) tr.hidden = filtreComptes === 'completer' && tr.dataset.etat !== 'NA';
  }
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  zoneComptes.addEventListener('input', e => { if (e.target.matches('input[data-gips]')) { majLigne(e.target); majBoutons(); } });
  zoneRefus.addEventListener('change', e => {
    const choix = e.target.closest('[data-attribuer]');
    const champ = choix?.value && zoneComptes.querySelector(`input[data-gips="${CSS.escape(choix.value)}"]`);
    if (!champ) return;
    champ.value = choix.dataset.attribuer;
    majLigne(champ);
    champ.closest('tr').hidden = false;
    champ.scrollIntoView({block:'center'});
    champ.focus();
    majBoutons();
    messageComptes.classList.remove('error');
    messageComptes.textContent = 'Adresse attribuée. Pense à enregistrer sur le site.';
  });
  cadre.addEventListener('click', e => {
    const b = e.target.closest('[data-comptes-filtre]');
    if (!b) return;
    filtreComptes = b.dataset.comptesFiltre;
    for (const x of cadre.querySelectorAll('[data-comptes-filtre]')) x.setAttribute('aria-pressed', String(x === b));
    filtrerComptes();
  });
  enregistrer.addEventListener('click', async () => {
    if (occupe) return;
    const valeurs = saisies();
    const doublon = Object.values(valeurs).filter(Boolean).find((v, i, t) => t.indexOf(v) !== i);
    messageComptes.classList.remove('error');
    if (doublon) { messageComptes.textContent = 'La même adresse est donnée à deux enseignants : ' + doublon + '.'; messageComptes.classList.add('error'); return; }
    const invalide = Object.values(valeurs).find(v => v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
    if (invalide) { messageComptes.textContent = 'Adresse invalide : ' + invalide + '.'; messageComptes.classList.add('error'); return; }
    occupe = true;
    majBoutons();
    try {
      const r = await IFCDirection.envoyer('autorisations', {adresses: valeurs});
      comptes = r.comptes;
      afficherComptes();
      messageComptes.textContent = r.autorisees + ' adresse(s) autorisée(s) sur le site.';
    } catch (erreur) {
      messageComptes.textContent = erreur.message;
      messageComptes.classList.add('error');
    } finally { occupe = false; majBoutons(); }
  });
  // Avertir avant de quitter seulement si la direction a tapé ou attribué une adresse (les propositions GIPS ne comptent pas).
  let saisieFaite = false;
  cadre.addEventListener('input', () => { saisieFaite = true; });
  zoneRefus.addEventListener('change', () => { saisieFaite = true; });
  enregistrer.addEventListener('click', () => { if (!occupe) setTimeout(() => { if (!modifie()) saisieFaite = false; }, 0); });
  window.addEventListener('beforeunload', e => { if (saisieFaite && modifie()) { e.preventDefault(); e.returnValue = ''; } });

  function majBoutons() {
    actualiser.disabled = occupe;
    publier.disabled = occupe || !organisation || !etat;
    enregistrer.disabled = occupe || !comptes || !modifie();
  }

  function afficher(reponse) {
    etat = reponse;
    element('annee-publiee').textContent = reponse.active
      ? 'Année active sur le site : ' + reponse.active + (reponse.revision ? ' · ' + reponse.groupes + ' groupes dans la version publiée.' : '.')
      : 'Aucune année publiée sur le site.';
    const comparaison = element('comparaison');
    comparaison.replaceChildren();
    if (reponse.comparaison) {
      const v = reponse.comparaison;
      const resume = document.createElement('p');
      resume.textContent = v.ajoutes + v.modifies + v.absents
        ? 'Par rapport au site : ' + v.ajoutes + ' ajout(s) · ' + v.modifies + ' groupe(s) modifié(s) · ' + v.absents + ' groupe(s) absent(s) de l’extrait.'
        : 'Le site est à jour avec cet extrait.';
      comparaison.append(resume);
      if (v.details.length) {
        const liste = document.createElement('ul');
        for (const detail of v.details) {
          const ligne = document.createElement('li');
          ligne.textContent = detail;
          liste.append(ligne);
        }
        comparaison.append(liste);
      }
    }
    // Site plus ancien que la 1.7.2 : pas de liste des comptes, on le dit.
    if (reponse.comptes) { comptes = reponse.comptes; afficherComptes(); }
    else zoneComptes.innerHTML = '<p class="note">Le site doit être en version 1.7.2 ou plus pour gérer les adresses des enseignants.</p>';
    window.dispatchEvent(new CustomEvent('ifc-annee', {detail: reponse}));
  }

  async function executer(tache, silencieux = false) {
    if (occupe) return;
    occupe = true;
    majBoutons();
    message.classList.remove('error');
    if (!silencieux) message.textContent = '';
    try { const texte = await tache(); if (!silencieux) message.textContent = texte; }
    catch (erreur) { message.textContent = erreur.message; message.classList.add('error'); }
    finally { occupe = false; chargerOrganisation(); majBoutons(); }
  }

  async function compresser(donnees) {
    const flux = new Blob([JSON.stringify(donnees)]).stream().pipeThrough(new CompressionStream('gzip'));
    const contenu = new Uint8Array(await new Response(flux).arrayBuffer());
    let binaire = '';
    for (const octet of contenu) binaire += String.fromCharCode(octet);
    return btoa(binaire);
  }

  function chargerOrganisation() {
    if (occupe) return;
    const paquet = window.IFCGipsActif;
    const lot = paquet?.organisation;
    if (lot?.format !== 'ifce-organisation/1' || !Array.isArray(lot.groupes)) {
      element('apercu').textContent = 'Aucun extrait GIPS. Ouvre la page avec le raccourci « Ouvrir IFC Évaluations ».';
      return;
    }
    if (revisionGips === paquet.revision) return;
    revisionGips = paquet.revision;
    organisation = lot;
    gzip = etat = null;
    element('comparaison').replaceChildren();
    element('apercu').textContent = 'Extrait GIPS ' + lot.annee + ' du ' + lot.date.split('-').reverse().join('/') + ' · ' + lot.groupes.length
      + ' groupes · ' + lot.etudiants.length + ' étudiants · ' + lot.enseignants.length + ' enseignants';
    afficherAnomalies(lot);
    majBoutons();
  }

  function afficherAnomalies(lot) {
    const libelle = p => (p.prenom + ' ' + p.nom).trim() || 'Fiche GIPS sans nom (' + p.id + ')';
    const nom = id => {
      const p = lot.enseignants.find(e => e.id === id);
      return p ? libelle(p) : id;
    };
    const sansEnseignant = [], partages = [];
    for (const g of lot.groupes) {
      for (const c of g.cours) {
        const ligne = g.id + ' · ' + c.nom;
        if (!c.enseignants.length) sansEnseignant.push(ligne + (g.inscrits.length ? '' : ' (aucun inscrit)'));
        else if (c.enseignants.length > 1) partages.push(ligne + ' · ' + c.enseignants.map(id =>
          nom(id) + ((c.remplacants || []).includes(id) ? ' (remplaçant)' : '')).join(', '));
      }
    }
    const sansAdresse = lot.enseignants.filter(p => !p.adresse).map(libelle)
      .sort((a, b) => a.localeCompare(b, 'fr'));
    const blocs = [
      ['Cours sans enseignant', 'Personne ne pourra encoder ces cours.', sansEnseignant],
      ['Enseignants sans adresse école', 'Leur connexion Microsoft ne pourra pas être reconnue. Renseigne l’adresse école dans leur fiche GIPS.', sansAdresse],
      ['Cours partagés ou avec remplaçant', 'À titre d’information : chaque enseignant listé peut encoder la fiche du cours.', partages],
    ];
    const zone = element('anomalies');
    zone.replaceChildren();
    for (const [titre, aide, lignes] of blocs) {
      const bloc = document.createElement('details');
      const resume = document.createElement('summary');
      resume.textContent = titre + ' · ' + lignes.length;
      bloc.append(resume);
      const explication = document.createElement('p');
      explication.textContent = lignes.length ? aide : 'Rien à signaler.';
      bloc.append(explication);
      if (lignes.length) {
        const liste = document.createElement('ul');
        for (const texte of lignes) {
          const item = document.createElement('li');
          item.textContent = texte;
          liste.append(item);
        }
        bloc.append(liste);
      }
      zone.append(bloc);
    }
  }

  const cible = () => organisation ? {annee: organisation.annee, gzip} : {};
  async function etatSite() {
    // Les promotions réglées par la direction (Promotions de l’école) partent avec l’année.
    if (organisation && !gzip) gzip = await compresser(window.IFCPromotions ? IFCPromotions.appliquer(organisation) : organisation);
    afficher(await IFCDirection.envoyer('actualiser', cible()));
    return 'État du site actualisé.';
  }
  window.addEventListener('ifc-gips-actualise', chargerOrganisation);
  window.addEventListener('ifc-site-pret', () => executer(etatSite, true));
  window.addEventListener('ifc-reglages', () => { etat = null; majBoutons(); });
  window.addEventListener('ifc-promotions', () => { gzip = null; });
  chargerOrganisation();
  actualiser.addEventListener('click', async () => {
    await window.IFCRelireGips();
    return executer(etatSite);
  });
  publier.addEventListener('click', () => executer(async () => {
    if (!organisation || !etat) return 'Actualise depuis le site.';
    if (window.IFCPromotions?.modifie()) throw new Error('Enregistre d’abord les promotions sur T: (cadre Promotions de l’école).');
    if (!gzip) gzip = await compresser(window.IFCPromotions ? IFCPromotions.appliquer(organisation) : organisation);
    if (!window.confirm('Publier l’extrait GIPS ' + organisation.annee + ' sur le site ? Les évaluations déjà encodées sont conservées.')) return '';
    afficher(await IFCDirection.envoyer('publier-organisation', {revision: etat.revision, gzip}));
    return 'Année publiée sur le site.';
  }));
})();
