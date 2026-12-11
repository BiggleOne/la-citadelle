// Page unique de la direction sur T: : onglets, réglages mémorisés, envoi au site, accueil et répertoire.
// Les onglets Grilles (grilles.js), Année et comptes (direction-t.js) et Suivi et Conseil (conseil-t.js) s’appuient sur window.IFCDirection.
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = v => String(v ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const nombre = new Intl.NumberFormat('fr-BE');
  const dateLongue = iso => iso ? new Date(iso.length === 10 ? iso + 'T12:00:00' : iso)
    .toLocaleDateString('fr-BE', {day:'numeric', month:'long', year:'numeric'}) : '';
  const dateCourte = iso => /^\d{4}-\d{2}-\d{2}/.test(iso || '') ? iso.slice(0, 10).split('-').reverse().join('/') : '—';
  const emettre = (nom, detail) => window.dispatchEvent(new CustomEvent(nom, {detail}));

  // Thème
  const theme = el('theme');
  const themeKey = 'ifc-evaluations-theme';
  function appliquerTheme(sombre) {
    document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair';
    theme.setAttribute('aria-pressed', String(sombre));
  }
  try { appliquerTheme(localStorage.getItem(themeKey) === 'sombre'); } catch { appliquerTheme(false); }
  theme.addEventListener('click', () => {
    const sombre = theme.getAttribute('aria-pressed') !== 'true';
    appliquerTheme(sombre);
    try { localStorage.setItem(themeKey, sombre ? 'sombre' : 'clair'); } catch {}
  });

  // Réglages : site et clé Direction, gardés dans ce navigateur comme pour les horaires.
  const cleReglages = 'ifc-evaluations-direction';
  const siteDefaut = 'https://ifc.ixelles.be/';
  let reglages = {site: siteDefaut, cle: ''};
  try { reglages = {...reglages, ...JSON.parse(localStorage.getItem(cleReglages) || '{}')}; } catch {}
  function memoriser(prochain) {
    reglages = {...reglages, ...prochain};
    try { localStorage.setItem(cleReglages, JSON.stringify(reglages)); } catch {}
    emettre('ifc-reglages', {aCle: aCle()});
    voyants();
  }
  const aCle = () => /^[a-f0-9]{64}$/.test(reglages.cle || '');

  function adresse(route) {
    const url = new URL(reglages.site || siteDefaut);
    const local = ['127.0.0.1', 'localhost'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash) {
      throw new Error('Indique l’adresse HTTPS du site dans Réglages.');
    }
    url.pathname = url.pathname.replace(/\/+$/, '') + '/';
    url.searchParams.set('rest_route', '/ifc-evaluations/v1/' + route);
    return url;
  }
  async function poster(route, corps, delai = 30000) {
    if (!aCle()) throw new Error('Renseigne la clé Direction dans Réglages.');
    const texte = JSON.stringify({cle: reglages.cle, ...corps});
    if (new TextEncoder().encode(texte).length > 90000) throw new Error('L’envoi dépasse la limite du site (90 Ko).');
    let reponse;
    try {
      reponse = await fetch(adresse(route), {method:'POST', headers:{'Content-Type':'text/plain'}, credentials:'omit',
        body: texte, signal: AbortSignal.timeout(delai)});
    } catch {
      throw new Error('Le site ne répond pas. Vérifie la connexion internet puis réessaie.');
    }
    const donnees = await reponse.json().catch(() => ({}));
    if (!reponse.ok) {
      const erreur = new Error(reponse.status === 403 ? 'Clé Direction refusée par le site. Vérifie-la dans Réglages.'
        : donnees.message || 'Le site a refusé la demande.');
      erreur.status = reponse.status;
      throw erreur;
    }
    return donnees;
  }

  // Dossier sur T:, mémorisé dans le navigateur. L’autorisation d’écrire se redemande une fois par session.
  function baseLocale() {
    return new Promise((ok, ko) => {
      const r = indexedDB.open('ifc-evaluations', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('poignees');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
  }
  async function stockage(mode, travail) {
    const db = await baseLocale();
    return new Promise((ok, ko) => {
      const requete = travail(db.transaction('poignees', mode).objectStore('poignees'));
      requete.onsuccess = () => ok(requete.result);
      requete.onerror = () => ko(requete.error);
    }).finally(() => db.close());
  }
  let dossierConnecte = false;

  window.IFCDirection = {
    site: () => reglages.site || siteDefaut,
    aCle,
    adresse,
    poster,
    envoyer: (action, parametres = {}) => poster('direction-t', {action, ...parametres}),
    lireDossier: () => stockage('readonly', s => s.get('racine')).catch(() => null),
    memoriserDossier: poignee => stockage('readwrite', s => s.put(poignee, 'racine')).catch(() => {}),
    dossierConnecte: () => dossierConnecte,
    vue: () => vueCourante,
  };

  // Onglets : l’adresse (#grilles, #suivi…) garde l’onglet au rechargement.
  const vues = [...document.querySelectorAll('[data-vue]')];
  const liens = [...document.querySelectorAll('.onglets-direction a')];
  let vueCourante = '';
  function afficherVue() {
    const demandee = location.hash.slice(1);
    const vue = vues.some(v => v.dataset.vue === demandee) ? demandee : 'accueil';
    for (const v of vues) v.hidden = v.dataset.vue !== vue;
    for (const a of liens) {
      if (a.hash === '#' + vue) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    if (vue !== vueCourante) {
      vueCourante = vue;
      window.scrollTo(0, 0);
      bandeau();
      emettre('ifc-vue', {vue});
    }
  }
  window.addEventListener('hashchange', afficherVue);

  // État en tête de page, écrit en texte (« Site OK · T: OK · GIPS 24/11 ») ; un problème devient un lien vers l’onglet qui le règle.
  function voyants() {
    const org = window.IFCGipsActif?.organisation;
    const items = [
      ['#reglages', aCle() ? 'Site OK' : 'Clé à saisir', aCle(), 'La clé Direction permet d’envoyer au site.'],
      ['#grilles', dossierConnecte ? 'T: OK' : 'T: à autoriser', dossierConnecte, 'Le dossier sur T: garde les grilles.'],
      ['#repertoire', org ? 'GIPS ' + dateCourte(org.date) : 'GIPS absent', Boolean(org), 'Date de l’extrait GIPS lu à l’ouverture.'],
    ];
    el('voyants').innerHTML = items.map(([lien, texte, ok, aide]) => ok
      ? `<span class="voyant ok" title="${h(aide)}">${h(texte)}</span>`
      : `<a href="${lien}" class="voyant" title="${h(aide)}">${h(texte)}</a>`).join('<span aria-hidden="true">·</span>');
  }
  function bandeau() {
    el('bandeau-t').hidden = dossierConnecte || !['accueil', 'grilles'].includes(vueCourante);
  }
  window.addEventListener('ifc-dossier-t', e => {
    dossierConnecte = Boolean(e.detail?.connecte);
    voyants();
    bandeau();
    accueil();
    el('reglage-dossier').innerHTML = dossierConnecte
      ? 'Dossier connecté. Les grilles s’enregistrent dans <code>Donnees/grilles-locales.json</code>.'
      : 'Les grilles s’enregistrent dans <code>Donnees/grilles-locales.json</code>. Choisis une fois le dossier <b>05. Evaluation IFC</b>.';
  });
  el('bandeau-autoriser').addEventListener('click', () => window.IFCGrillesConnecter?.());
  el('reglage-choisir-t').addEventListener('click', () => window.IFCGrillesConnecter?.(true));

  // Accueil : état et liste de ce qui reste à faire.
  const etat = {grilles: null, suivi: null, annee: null};
  window.addEventListener('ifc-grilles', e => { etat.grilles = e.detail; accueil(); });
  window.addEventListener('ifc-suivi', e => { etat.suivi = e.detail; accueil(); });
  window.addEventListener('ifc-annee', e => { etat.annee = e.detail; accueil(); });
  function anomalies(org) {
    const cours = org.groupes.flatMap(g => g.cours);
    return {sansEnseignant: cours.filter(c => !c.enseignants.length).length, sansAdresse: org.enseignants.filter(p => !p.adresse).length};
  }
  // Accueil « À traiter » : une liste d’actions triée par échéance, chacune avec son bouton ; l’état tient en une ligne.
  let accueilTout = false;
  const joursAvant = iso => Math.round((new Date(iso + 'T12:00:00') - new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00')) / 86400000);
  const pluriel = (n, mot) => nombre.format(n) + ' ' + mot + (n > 1 ? 's' : '');
  function accueil() {
    const org = window.IFCGipsActif?.organisation;
    const cat = window.IFCGipsActif?.catalogue;
    const items = [];
    // priorite : 0 réglage manquant, 1 site, 2 échéance d’un groupe (triée par date), 3 travail de fond.
    const ajouter = (priorite, quand, titre, detail, action) => items.push({priorite, quand, titre, detail, action});
    if (!aCle()) ajouter(0, '', 'Saisir la clé Direction', 'Sans elle, rien ne part sur le site et le suivi reste vide.', {libelle:'Régler', lien:'#reglages'});
    if (!dossierConnecte) ajouter(0, '', 'Autoriser le dossier sur T:', 'Nécessaire pour enregistrer les grilles et les promotions.', {libelle:'Autoriser', autoriser:true});
    const etatLigne = [];
    if (org) {
      el('accueil-annee').textContent = org.annee;
      etatLigne.push(`<a href="#repertoire">GIPS du ${dateCourte(org.date)}</a> · ${nombre.format(org.groupes.length)} groupes · ${nombre.format(org.etudiants.length)} étudiants · ${nombre.format(org.enseignants.length)} enseignants`);
    }
    const a = etat.annee;
    if (a) {
      if (!a.active) ajouter(1, '', 'Publier l’année sur le site', 'Aucune année n’est encore publiée : les enseignants ne voient rien.', {libelle:'Publier', lien:'#annee'});
      else if (a.comparaison && (a.comparaison.ajoutes + a.comparaison.modifies + a.comparaison.absents)) {
        ajouter(1, '', 'Republier l’année', a.comparaison.modifies + ' groupe(s) modifié(s) et ' + a.comparaison.ajoutes + ' ajout(s) depuis la dernière publication.', {libelle:'Republier', lien:'#annee'});
      }
      // Comptes (07/12/2026) : plus de demandes à valider, seulement les connexions refusées à attribuer.
      if (a.comptes?.refus?.length) ajouter(1, '', a.comptes.refus.length + ' connexion(s) refusée(s)', 'Adresse Microsoft inconnue : attribue-la à l’enseignant dans Comptes enseignants.', {libelle:'Attribuer', lien:'#annee'});
    }
    const s = etat.suivi;
    if (s) {
      const aujourdhui = new Date().toISOString().slice(0, 10);
      for (const g of s.groupes) {
        const titre = g.id + ' · ' + g.titre;
        const manquantes = g.attendues - g.valides;
        const aDecider = g.etudiants - g.decisions;
        if (!g.grille) {
          if (g.fin && joursAvant(g.fin) >= 0 && joursAvant(g.fin) <= 45) ajouter(2, g.fin, titre, 'Se termine ' + quandFin(g.fin) + ' : aucune grille publiée, les enseignants ne peuvent pas encoder.', {libelle:'Préparer la grille', lien:'#grilles'});
          continue;
        }
        if (g.fin && g.fin < aujourdhui) {
          const parts = [manquantes > 0 ? pluriel(manquantes, 'fiche') + ' manquante' + (manquantes > 1 ? 's' : '') : '', g.valides && aDecider > 0 ? pluriel(aDecider, 'décision') + ' à prendre' : ''].filter(Boolean);
          if (parts.length) ajouter(2, g.fin, titre, 'Terminé le ' + dateCourte(g.fin) + ' : ' + parts.join(' · ') + '.', {libelle: manquantes > 0 ? 'Ouvrir' : 'Délibérer', groupe:g.id, retard:true});
        } else if (g.fin && joursAvant(g.fin) <= 30 && manquantes > 0) {
          ajouter(2, g.fin, titre, 'Se termine ' + quandFin(g.fin) + ' : ' + pluriel(manquantes, 'fiche') + ' manquante' + (manquantes > 1 ? 's' : '') + '.', {libelle:'Ouvrir', groupe:g.id});
        }
      }
      const valides = s.groupes.reduce((n, g) => n + g.valides, 0);
      const attendues = s.groupes.reduce((n, g) => n + g.attendues, 0);
      etatLigne.push(`<a href="#suivi">Fiches validées ${attendues ? Math.round(100 * valides / attendues) + ' %' : '·'}</a> (${nombre.format(valides)} / ${nombre.format(attendues)} · ${nombre.format(s.groupes.reduce((n, g) => n + g.brouillons, 0))} brouillons)`);
    } else if (aCle()) etatLigne.push('Suivi en cours de chargement depuis le site');
    if (cat) {
      const organisees = cat.ues.filter(u => u.groupes.length);
      const source = etat.grilles?.ues || window.IFCGrillesEtat?.ues || [];
      const trouver = u => source.find(e => e.codeGips && e.codeGips.toUpperCase() === u.code.toUpperCase());
      const publiees = organisees.filter(u => trouver(u)?.etat === 'publiee').length;
      const brouillons = organisees.filter(u => trouver(u)?.etat === 'brouillon').length;
      etatLigne.push(`<a href="#grilles">Grilles publiées ${publiees} / ${organisees.length}</a> (${brouillons} en brouillon)`);
      if (organisees.length - publiees) ajouter(3, '', (organisees.length - publiees) + ' UE organisées sans grille publiée', 'Les enseignants de ces groupes ne peuvent pas encoder. ' + brouillons + ' grille(s) en brouillon sur T:.', {libelle:'Grilles des UE', lien:'#grilles'});
    }
    if (org) {
      const x = anomalies(org);
      const n = x.sansEnseignant + x.sansAdresse;
      if (n) {
        etatLigne.push(`<a href="#annee">${n} point(s) à corriger dans GIPS</a>`);
        ajouter(3, '', 'Faire corriger ' + n + ' points dans GIPS', x.sansEnseignant + ' cours sans enseignant · ' + x.sansAdresse + ' enseignants sans adresse école.', {libelle:'Voir', lien:'#annee'});
      }
    }
    el('accueil-etat').innerHTML = etatLigne.join(' · ') || 'Ouvre la page avec le raccourci « Ouvrir IFC Évaluations ».';
    items.sort((x, y) => x.priorite - y.priorite || (x.quand || '9').localeCompare(y.quand || '9'));
    const visibles = accueilTout ? items : items.slice(0, 12);
    el('afaire').innerHTML = visibles.map(t => `<li${t.action.retard ? ' class="en-retard"' : ''}>
      <span class="echeance">${t.quand ? dateCourte(t.quand) : t.priorite < 2 ? 'Maintenant' : ''}</span>
      <span class="quoi"><b>${h(t.titre)}</b><small>${h(t.detail)}</small></span>
      ${t.action.groupe ? `<button type="button" class="btn" data-ouvrir-groupe="${h(t.action.groupe)}">${h(t.action.libelle)}</button>`
        : t.action.autoriser ? `<button type="button" class="btn" data-autoriser-t>${h(t.action.libelle)}</button>`
        : `<a class="btn" href="${t.action.lien}">${h(t.action.libelle)}</a>`}</li>`).join('')
      || '<li><span class="echeance"></span><span class="quoi"><b>Rien d’urgent.</b><small>Tout est à jour d’après l’extrait GIPS et le site.</small></span></li>';
    el('afaire-compte').textContent = items.length ? pluriel(items.length, 'action') : '';
    el('afaire-tout').hidden = items.length <= 12;
    el('afaire-tout').textContent = accueilTout ? 'Voir les 12 premières' : 'Voir tout (' + items.length + ')';
  }
  const quandFin = iso => {
    const j = joursAvant(iso);
    return j === 0 ? 'aujourd’hui' : j === 1 ? 'demain' : 'le ' + dateCourte(iso) + ' (dans ' + j + ' jours)';
  };
  el('afaire-tout').addEventListener('click', () => { accueilTout = !accueilTout; accueil(); });
  el('afaire').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-autoriser-t')) window.IFCGrillesConnecter?.();
    if (b.dataset.ouvrirGroupe) {
      // Ouvre directement le groupe dans Suivi et Conseil.
      window.IFCConseilOuvrir?.(b.dataset.ouvrirGroupe);
      location.hash = '#suivi';
    }
  });

  // Aides repliables : le navigateur se souvient de celles que la direction a ouvertes (préférence d’affichage seulement).
  const cleAides = 'ifc-evaluations-aides';
  let aidesOuvertes = {};
  try { aidesOuvertes = JSON.parse(localStorage.getItem(cleAides) || '{}'); } catch {}
  for (const d of document.querySelectorAll('details[data-aide]')) {
    if (aidesOuvertes[d.dataset.aide]) d.open = true;
    d.addEventListener('toggle', () => {
      aidesOuvertes[d.dataset.aide] = d.open;
      try { localStorage.setItem(cleAides, JSON.stringify(aidesOuvertes)); } catch {}
    });
  }

  // Répertoire : lu dans l’extrait GIPS actif, sans fichier à choisir.
  const rep = {mode: 'groupes', detail: null};
  let index = null;
  function indexer() {
    const org = window.IFCGipsActif?.organisation;
    if (!org) return null;
    const etudiants = new Map(org.etudiants.map(p => [p.id, p]));
    const enseignants = new Map(org.enseignants.map(p => [p.id, p]));
    const groupesEtudiant = new Map(), coursEnseignant = new Map();
    for (const g of org.groupes) {
      for (const i of g.inscrits) {
        if (!groupesEtudiant.has(i.id)) groupesEtudiant.set(i.id, []);
        groupesEtudiant.get(i.id).push([g, i]);
      }
      for (const c of g.cours) for (const p of c.enseignants) {
        if (!coursEnseignant.has(p)) coursEnseignant.set(p, []);
        coursEnseignant.get(p).push([g, c]);
      }
    }
    return {org, etudiants, enseignants, groupesEtudiant, coursEnseignant, groupes: new Map(org.groupes.map(g => [g.id, g]))};
  }
  // Promotions finales d’un groupe (réglage de la direction appliqué), sinon celles de GIPS.
  const promos = g => window.IFCPromotions ? IFCPromotions.de(g) : (g.promotions || []);
  const nomPersonne = p => p ? ([p.prenom, p.nom].filter(Boolean).join(' ') || 'Fiche sans nom') : 'Fiche introuvable';
  // Ordre alphabétique des personnes : nom de famille, puis prénom.
  const triPersonne = (a, b) => [a?.nom, a?.prenom].join(' ').localeCompare([b?.nom, b?.prenom].join(' '), 'fr', {sensitivity:'base'});
  const lien = (type, id, texte) => `<button type="button" class="btn subtle catalogue-open" data-ouvrir="${h(type)}" data-id="${h(id)}">${h(texte)}</button>`;
  const tableau = (titres, lignes) => lignes.length ? '<div class="table-wrap"><table><thead><tr>' + titres.map(t => `<th scope="col">${h(t)}</th>`).join('')
    + '</tr></thead><tbody>' + lignes.map(l => '<tr>' + l.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>'
    : '<p class="empty">Aucune ligne.</p>';
  // Vue d’un professeur sur le site (« Voir comme un professeur », lecture seule pour la direction).
  function vueProfesseur(id, groupe) {
    const base = window.IFCDirection.site().replace(/\/?$/, '/');
    const url = new URL('evaluation-ifc/', base);
    if (index.org.annee) url.searchParams.set('annee', index.org.annee);
    url.searchParams.set('enseignant', id);
    if (groupe) url.searchParams.set('groupe', groupe);
    return url.href;
  }
  function repertoire() {
    index = index || indexer();
    const zone = el('repertoire-resultats');
    for (const b of document.querySelectorAll('[data-repertoire]')) {
      b.setAttribute('aria-pressed', String(b.dataset.repertoire === rep.mode));
    }
    if (!index) { zone.innerHTML = '<p class="empty">Aucun extrait GIPS. Ouvre la page avec le raccourci « Ouvrir IFC Évaluations ».</p>'; return; }
    el('repertoire-source').textContent = 'Extrait GIPS ' + index.org.annee + ' du ' + dateLongue(index.org.date) + '.';
    if (rep.detail) { zone.innerHTML = '<div class="catalogue-detail"><button type="button" class="btn" data-retour>← Retour à la liste</button>' + fiche() + '</div>'; return; }
    const termes = norm(el('repertoire-recherche').value).trim().split(/\s+/).filter(Boolean);
    const trouve = texte => termes.every(t => norm(texte).includes(t));
    let lignes, titres;
    if (rep.mode === 'groupes') {
      const liste = index.org.groupes.filter(g => trouve([g.id, g.classe, g.titre, ...promos(g), ...g.cours.map(c => c.nom)].join(' ')))
        .sort((a, b) => a.id.localeCompare(b.id, 'fr', {numeric: true}));
      titres = ['Groupe', 'Promotion', 'Unité d’enseignement', 'Fin', 'Inscrits', 'Cours'];
      lignes = liste.map(g => [lien('groupe', g.id, g.id), h(promos(g).join(' · ') || '—'), h(g.titre), dateCourte(g.fin),
        nombre.format(g.inscrits.length), nombre.format(g.cours.length)]);
    } else {
      const etudiant = rep.mode === 'etudiants';
      const liste = index.org[rep.mode].filter(p => trouve([p.id, p.nom, p.prenom, p.adresse].join(' ')))
        .sort(triPersonne);
      titres = etudiant ? ['Matricule', 'Nom', 'Groupes'] : ['Code GIPS', 'Nom', 'Adresse école', 'Cours'];
      lignes = liste.map(p => etudiant
        ? [h(p.id), lien('etudiant', p.id, nomPersonne(p)), nombre.format((index.groupesEtudiant.get(p.id) || []).length)]
        : [h(p.id), lien('enseignant', p.id, nomPersonne(p)), p.adresse ? h(p.adresse) : '<span class="badge NA">manquante</span>',
          nombre.format((index.coursEnseignant.get(p.id) || []).length)]);
    }
    const total = lignes.length;
    zone.innerHTML = `<p class="repertoire-total">${nombre.format(total)} résultat(s)${total > 80 ? ' · 80 premiers affichés, affine la recherche' : ''}</p>`
      + tableau(titres, lignes.slice(0, 80));
  }
  function fiche() {
    const [type, id] = rep.detail;
    if (type === 'groupe') {
      const g = index.groupes.get(id);
      const cours = g.cours.map(c => [h(c.id), h(c.nom), [...c.enseignants].sort((a, b) => triPersonne(index.enseignants.get(a), index.enseignants.get(b))).map(p => lien('enseignant', p, nomPersonne(index.enseignants.get(p))
        + ((c.remplacants || []).includes(p) ? ' (remplaçant)' : ''))).join(' · ') || '<span class="badge NA">aucun</span>']);
      const inscrits = [...g.inscrits].sort((a, b) => triPersonne(index.etudiants.get(a.id), index.etudiants.get(b.id))).map(i => [h(i.id), lien('etudiant', i.id, nomPersonne(index.etudiants.get(i.id))), dateCourte(i.inscrit), dateCourte(i.sorti), h(i.statut || '—')]);
      return `<section class="panel briefing"><h2>${h(g.id)} · ${h(g.titre)}</h2><p>${h(g.classe)}${promos(g).length ? ' · promotion ' + h(promos(g).join(' · ')) : ''} · du ${dateCourte(g.debut)} au ${dateCourte(g.fin)}</p></section>`
        + `<h3>Cours et enseignants · ${cours.length}</h3>` + tableau(['Code', 'Cours', 'Enseignants'], cours)
        + `<h3>Inscriptions · ${inscrits.length}</h3>` + tableau(['Matricule', 'Étudiant', 'Inscription', 'Sortie', 'Statut'], inscrits);
    }
    if (type === 'etudiant') {
      const p = index.etudiants.get(id);
      const lignes = (index.groupesEtudiant.get(id) || []).map(([g, i]) => [lien('groupe', g.id, g.id), h(g.titre), dateCourte(i.inscrit), dateCourte(i.sorti), h(i.statut || '—')]);
      return `<section class="panel briefing"><h2>${h(nomPersonne(p))}</h2><p>Matricule ${h(id)}</p></section>` + tableau(['Groupe', 'UE', 'Inscription', 'Sortie', 'Statut'], lignes);
    }
    const p = index.enseignants.get(id);
    const surSite = groupe => '<a class="btn subtle" target="_blank" rel="noopener" href="' + h(vueProfesseur(id, groupe)) + '">'
      + (groupe ? 'Sur le site ↗' : 'Voir comme ce professeur sur le site ↗') + '</a>';
    const lignes = (index.coursEnseignant.get(id) || []).map(([g, c]) => [lien('groupe', g.id, g.id), h(c.nom), dateCourte(g.fin),
      (c.remplacants || []).includes(id) ? 'Remplaçant' : 'Titulaire', surSite(g.id)]);
    return `<section class="panel briefing"><h2>${h(nomPersonne(p))}</h2><p>Code GIPS ${h(id)} · ${p?.adresse ? h(p.adresse) : 'adresse école manquante dans GIPS'}</p>`
      + `<p class="repertoire-site">${surSite('')}<span class="note">Ses groupes et ses fiches tels qu’il les voit, en lecture seule. Il faut être connecté au site avec un compte de la direction.</span></p></section>`
      + tableau(['Groupe', 'Cours', 'Fin du groupe', 'Rôle', 'Sa vue'], lignes);
  }
  el('repertoire-recherche').addEventListener('input', () => { rep.detail = null; repertoire(); });
  document.querySelector('[data-vue="repertoire"]').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.repertoire) { rep.mode = b.dataset.repertoire; rep.detail = null; el('repertoire-recherche').value = ''; }
    else if (b.dataset.ouvrir) rep.detail = [b.dataset.ouvrir, b.dataset.id];
    else if (b.hasAttribute('data-retour')) rep.detail = null;
    else return;
    repertoire();
    window.scrollTo(0, 0);
  });

  // Réglages
  const champSite = el('reglage-site'), champCle = el('reglage-cle');
  champSite.value = reglages.site;
  champCle.value = reglages.cle;
  el('reglage-voir').addEventListener('click', e => {
    const voir = champCle.type === 'password';
    champCle.type = voir ? 'text' : 'password';
    e.target.textContent = voir ? 'Masquer' : 'Afficher';
    e.target.setAttribute('aria-pressed', String(voir));
  });
  el('reglages-form').addEventListener('submit', async e => {
    e.preventDefault();
    const message = el('reglage-message');
    message.classList.remove('error');
    const cle = champCle.value.trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(cle)) { message.textContent = 'La clé Direction compte 64 caractères (chiffres et lettres de a à f).'; message.classList.add('error'); return; }
    try { new URL(champSite.value); } catch { message.textContent = 'Adresse du site invalide.'; message.classList.add('error'); return; }
    memoriser({site: champSite.value.trim(), cle});
    message.textContent = 'Test en cours…';
    try {
      const r = await IFCDirection.envoyer('actualiser');
      message.textContent = 'Clé enregistrée et acceptée par le site.' + (r.active ? ' Année active : ' + r.active + '.' : ' Aucune année publiée pour l’instant.');
      emettre('ifc-site-pret');
    } catch (erreur) {
      message.textContent = 'Clé enregistrée, mais le test a échoué : ' + erreur.message;
      message.classList.add('error');
    }
  });
  el('reglage-oublier').addEventListener('click', () => {
    memoriser({cle: ''});
    champCle.value = '';
    el('reglage-message').textContent = 'Clé retirée de ce navigateur.';
  });

  // Compte d’essai : la direction se connecte avec Microsoft comme un professeur choisi, en lecture seule.
  const essaiProf = el('essai-prof'), essaiAdresse = el('essai-adresse'), essaiEtat = el('essai-etat');
  function remplirEssai() {
    index = index || indexer();
    const choisi = essaiProf.value;
    const profs = index ? [...index.enseignants.values()].filter(p => (index.coursEnseignant.get(p.id) || []).length).sort(triPersonne) : [];
    essaiProf.innerHTML = '<option value="">Choisir un professeur</option>'
      + profs.map(p => `<option value="${h(p.id)}">${h(nomPersonne(p))} · ${h(p.id)}</option>`).join('');
    essaiProf.value = choisi;
  }
  function afficherEssai(essai) {
    essaiEtat.classList.remove('error');
    if (!essai) { essaiEtat.textContent = 'Aucun compte d’essai actif.'; return; }
    essaiAdresse.value = essai.adresse;
    remplirEssai();
    essaiProf.value = essai.enseignant;
    essaiEtat.textContent = 'Actif jusqu’au ' + dateLongue(essai.expire) + ' : ' + essai.adresse + ' ouvre l’espace de ' + essai.nom + '.';
  }
  function erreurEssai(message) {
    essaiEtat.textContent = message;
    essaiEtat.classList.add('error');
  }
  async function envoyerEssai(parametres) {
    essaiEtat.classList.remove('error');
    essaiEtat.textContent = 'Envoi au site…';
    try { afficherEssai((await IFCDirection.envoyer('essai', parametres)).essai); }
    catch (erreur) { erreurEssai(erreur.message); }
  }
  async function chargerEssai() {
    remplirEssai();
    if (!aCle()) { essaiEtat.textContent = 'Renseigne d’abord la clé Direction ci-dessus.'; return; }
    try { afficherEssai((await IFCDirection.envoyer('actualiser')).essai); }
    catch (erreur) { erreurEssai(erreur.message); }
  }
  el('essai-activer').addEventListener('click', () => {
    const adresseEssai = essaiAdresse.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(adresseEssai)) return erreurEssai('Indique ton adresse Microsoft complète.');
    if (!essaiProf.value) return erreurEssai('Choisis le professeur dont tu veux voir l’espace.');
    envoyerEssai({adresse: adresseEssai, enseignant: essaiProf.value});
  });
  el('essai-arreter').addEventListener('click', () => envoyerEssai({arreter: true}));

  window.addEventListener('ifc-promotions', () => { if (vueCourante === 'repertoire') repertoire(); });
  window.addEventListener('ifc-gips-actualise', () => { index = null; voyants(); accueil(); if (vueCourante === 'repertoire') repertoire(); remplirEssai(); });
  window.addEventListener('ifc-vue', e => {
    if (e.detail.vue === 'repertoire') repertoire();
    if (e.detail.vue === 'accueil') accueil();
    if (e.detail.vue === 'reglages') chargerEssai();
  });
  voyants();
  accueil();
  // Après les autres scripts de la page : leurs écouteurs sont alors en place.
  document.addEventListener('DOMContentLoaded', () => {
    afficherVue();
    // Les onglets chargent l’état du site une fois au démarrage, si la clé est connue.
    if (aCle()) emettre('ifc-site-pret');
  });
})();
