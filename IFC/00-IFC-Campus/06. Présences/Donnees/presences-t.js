// IFC Campus · Présences, page du secrétariat sur T: (07/12/2026).
// Les présences vivent sur le site. Cette page les lit et les corrige par la route ifc-campus/v1/presences-t,
// avec la clé Direction d'IFC Évaluations (même réglage, gardé dans ce navigateur). Rien n'est écrit sur T:.
// Seul un résumé chiffré (sans nom) est gardé dans le navigateur pour l'accueil du portail IFC Campus.
// ?demo : données fictives (Donnees/maquettes/demo.js), aucun envoi au site.
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  const JOURS_LONGS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const dt = d => new Date(d + 'T12:00:00');
  const court = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '';
  const complet = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
  const jour = d => JOURS[dt(d).getDay()] + ' ' + court(d);
  const jourLong = d => { const x = dt(d); return JOURS_LONGS[x.getDay()] + ' ' + x.getDate() + ' ' + MOIS[x.getMonth()] + ' ' + x.getFullYear(); };
  const heure = () => new Date().toTimeString().slice(0, 5);
  const horodate = v => { const m = String(v || '').match(/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d))?/); return m ? m[3] + '/' + m[2] + '/' + m[1] + (m[4] ? ' à ' + m[4] + ':' + m[5] : '') : '?'; };
  const LIB = {P: 'Présent', A: 'Absent', CM: 'CM (certificat médical)', '': 'Pas encore encodé'};
  const ETATS = {'': 'Séance normale', prof_absent: 'Prof absent', pas_de_cours: 'Pas de cours'};
  const CYCLE = ['', 'P', 'A', 'CM'];
  const DEMO = new URLSearchParams(location.search).has('demo');
  const APERCU = new URLSearchParams(location.search).has('apercu');
  const COPIE = Boolean(window.IFC_COPIE_TRAVAIL) && !DEMO;   // posé par ../Donnees/copie-travail.js
  if (window.self !== window.top) document.body.classList.add('dans-portail');

  /* ---------- réglages et site ---------- */
  const CLE_REGLAGES = 'ifc-evaluations-direction';   // partagé avec IFC Évaluations : une seule clé à coller
  const SITE_DEFAUT = 'https://ifc.ixelles.be/';
  let reglages = {site: SITE_DEFAUT, cle: ''};
  try { reglages = {...reglages, ...JSON.parse(localStorage.getItem(CLE_REGLAGES) || '{}')}; } catch {}
  const aCle = () => DEMO || /^[a-f0-9]{64}$/.test(reglages.cle || '');
  function memoriser(prochain) {
    reglages = {...reglages, ...prochain};
    try { localStorage.setItem(CLE_REGLAGES, JSON.stringify(reglages)); } catch {}
  }
  function adresse() {
    const url = new URL(reglages.site || SITE_DEFAUT);
    const local = ['127.0.0.1', 'localhost'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash) {
      throw new Error('Indiquez l’adresse HTTPS du site dans Réglages.');
    }
    url.pathname = url.pathname.replace(/\/+$/, '') + '/';
    url.searchParams.set('rest_route', '/ifc-campus/v1/presences-t');
    return url;
  }
  async function envoyer(action, params = {}) {
    if (DEMO) return window.IFCPresencesDemo.envoyer(action, JSON.parse(JSON.stringify(params)));
    if (!aCle()) throw Object.assign(new Error('Renseignez la clé Direction dans Réglages (la même que pour IFC Évaluations).'), {reglages: true});
    const texte = JSON.stringify({cle: reglages.cle, action, ...params});
    let r;
    try {
      r = await fetch(adresse(), {method: 'POST', headers: {'Content-Type': 'text/plain'}, credentials: 'omit', body: texte, signal: AbortSignal.timeout(30000)});
    } catch (e) {
      if (window.IFC_COPIE_TRAVAIL) throw new Error('Copie de travail : rien n’est envoyé au site depuis ce dossier.');
      throw new Error('Le site ne répond pas. Vérifiez la connexion internet puis réessayez.');
    }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      if (r.status === 403) throw Object.assign(new Error('Clé Direction refusée par le site. Vérifiez-la dans Réglages.'), {reglages: true});
      throw new Error(d.message || 'Le site a refusé la demande (erreur ' + r.status + ').');
    }
    return d;
  }

  /* ---------- état de la page ---------- */
  let suivi = null;        // vue d’ensemble de l’école
  let ue = null;           // tableau de l’UE ouverte
  let groupe = '';         // UE ouverte
  let vue = 'suivi';
  let filtres = {section: '', prof: '', manquantes: false, aEncoder: false};
  let enAttente = [];      // cases modifiées pas encore envoyées
  let minuterie = 0;
  let curseur = {l: 0, c: 0};
  let suiviPerime = false;

  const contenu = $('#contenu');
  function erreur(e) {
    contenu.innerHTML = '<div class="page-tete"><h1 class="page-titre">Présences</h1></div><div class="zone"><div class="bandeau bandeau--erreur" role="alert">'
      + h(e.message) + (e.reglages ? ' <a class="btn" href="#reglages">Ouvrir les réglages</a>' : ' <button type="button" class="btn" data-action="recharger">Réessayer</button>') + '</div></div>';
  }
  function etatSite() {
    const el = $('#etat-site');
    if (DEMO) { el.textContent = 'Données fictives (démo) · rien n’est envoyé'; return; }
    if (COPIE) { el.textContent = 'Copie de travail · rien n’est lu ni envoyé'; return; }
    let hote = '';
    try { hote = new URL(reglages.site || SITE_DEFAUT).hostname; } catch {}
    el.textContent = (hote || 'site ?') + ' · ' + (aCle() ? 'clé Direction enregistrée' : 'clé Direction manquante');
  }

  /* ---------- navigation ---------- */
  function montrer() {
    const [v, g] = location.hash.slice(1).split('/');
    vue = ['suivi', 'ue', 'correspondances', 'reglages'].includes(v) ? v : 'suivi';
    for (const a of document.querySelectorAll('.ifc-nav a')) {
      if (a.dataset.vue === vue) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    fermerPanneau();
    // Après des corrections, le suivi est relu pour que les chiffres soient justes.
    if (vue === 'suivi' && suiviPerime) { suiviPerime = false; suivi = null; }
    if (vue === 'reglages') return afficherReglages();
    if (COPIE) return afficherCopie();
    if (!suivi) return chargerSuivi().then(() => montrer(), () => {});
    if (vue === 'suivi') return afficherSuivi();
    if (vue === 'correspondances') return afficherCorrespondances();
    const choisi = decodeURIComponent(g || '') || groupe || (suivi.ues[0] || {}).groupe || '';
    return choisi && (choisi !== groupe || !ue) ? ouvrirUE(choisi) : afficherUE();
  }
  addEventListener('hashchange', montrer);

  async function chargerSuivi() {
    contenu.innerHTML = '<div class="zone"><div class="squelette"></div><div class="squelette"></div><div class="squelette"></div></div>';
    try {
      suivi = await envoyer('suivi');
    } catch (e) {
      suivi = null;
      erreur(e);
      throw e;
    }
    resumerPourLePortail();
    $('#nb-corr').textContent = suivi.sansGroupe.length ? '(' + suivi.sansGroupe.length + ')' : '';
  }
  const maintenantLocal = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); };
  // Pour l’accueil du portail IFC Campus : des chiffres seulement, jamais de nom.
  function resumerPourLePortail() {
    const manquantes = suivi.ues.reduce((n, u) => n + u.manquantes, 0);
    const retard = suivi.ues.reduce((n, u) => n + u.retard, 0);
    const verifier = suivi.ues.reduce((n, u) => n + u.verifier, 0);
    try { localStorage.setItem('ifc-presences-resume', JSON.stringify({manquantes, retard, verifier, codes: suivi.sansGroupe.length, le: maintenantLocal(), demo: DEMO})); } catch {}
  }

  /* ---------- suivi des encodages ---------- */
  function afficherSuivi() {
    const sections = [...new Set(suivi.ues.flatMap(u => u.sections))].sort((a, b) => a.localeCompare(b, 'fr'));
    const profs = [...new Set(suivi.ues.flatMap(u => u.profs || []))].sort((a, b) => a.localeCompare(b, 'fr'));
    let ues = suivi.ues.filter(u => (!filtres.section || u.sections.includes(filtres.section)) && (!filtres.prof || (u.profs || []).includes(filtres.prof))
      && (!filtres.manquantes || u.manquantes || u.verifier));
    ues.sort((a, b) => (b.retard - a.retard) || (b.manquantes - a.manquantes) || (b.verifier - a.verifier) || a.titre.localeCompare(b.titre, 'fr'));
    const total = suivi.ues.reduce((n, u) => n + u.manquantes, 0);
    const retard = suivi.ues.reduce((n, u) => n + u.retard, 0);
    const verifier = suivi.ues.reduce((n, u) => n + u.verifier, 0);
    let html = '<div class="page-tete"><div><div class="fil">Au ' + h(jourLong(suivi.aujourdhui)) + ' · horaire publié le ' + h(horodate(suivi.horaire)) + ' · GIPS du ' + h(horodate(suivi.gips))
      + '</div><h1 class="page-titre">Suivi des encodages</h1></div><div class="page-actions"><button type="button" class="btn" data-action="actualiser">Actualiser</button></div></div><div class="zone">';
    html += '<p class="resume">' + (total ? '<b class="num">' + total + '</b> liste' + (total > 1 ? 's' : '') + ' de présence pas encore encodée' + (total > 1 ? 's' : '')
      + (retard ? ', dont <b class="num">' + retard + '</b> en retard (plus de ' + suivi.delai + ' jours : le prof ne peut plus encoder)' : '') + '.'
      : 'Toutes les séances passées sont encodées.') + (verifier ? ' <span class="badge badge--warn">' + verifier + ' séance' + (verifier > 1 ? 's' : '') + ' à vérifier</span>' : '') + '</p>';
    if (suivi.sansGroupe.length) {
      html += '<p class="bandeau bandeau--attention">' + suivi.sansGroupe.length + ' code' + (suivi.sansGroupe.length > 1 ? 's' : '') + ' de l’horaire ne '
        + (suivi.sansGroupe.length > 1 ? 'sont reliés' : 'est relié') + ' à aucune UE GIPS : leurs séances n’ont pas de liste. <a class="btn" href="#correspondances">Régler</a></p>';
    }
    html += '<div class="filtres"><label class="champ"><span>Section</span><select data-filtre="section"><option value="">Toutes</option>'
      + sections.map(s => '<option' + (s === filtres.section ? ' selected' : '') + '>' + h(s) + '</option>').join('') + '</select></label>'
      + '<label class="champ"><span>Prof</span><select data-filtre="prof"><option value="">Tous</option>'
      + profs.map(p => '<option' + (p === filtres.prof ? ' selected' : '') + '>' + h(p) + '</option>').join('') + '</select></label>'
      + '<label class="coche"><input type="checkbox" data-filtre="manquantes"' + (filtres.manquantes ? ' checked' : '') + '> Seulement les UE à compléter</label></div>';
    html += '<div class="colonnes-suivi"><section aria-labelledby="t-ues"><h2 class="section-titre" id="t-ues">Par UE <span class="fil num">' + ues.length + '</span></h2>'
      + '<table class="tableau"><thead><tr><th>UE</th><th>Sections</th><th class="n">Passées</th><th class="n">Encodées</th><th class="n">Manquantes</th><th class="n">En retard</th><th></th></tr></thead><tbody>';
    for (const u of ues) {
      const etat = u.retard ? '<span class="badge badge--ko">' + u.retard + '</span>' : '<span class="num">0</span>';
      html += '<tr><td><b>' + h(u.titre) + '</b><span class="sous mono">' + h(u.groupe) + '</span>' + (u.verifier ? ' <span class="badge badge--warn">' + u.verifier + ' à vérifier</span>' : '') + '</td>'
        + '<td>' + h(u.sections.join(', ')) + '</td><td class="n num">' + u.echues + '</td><td class="n num">' + u.encodees + '</td>'
        + '<td class="n">' + (u.manquantes ? '<span class="badge badge--warn">' + u.manquantes + '</span>' : u.echues ? '<span class="badge badge--ok">0</span>' : '<span class="num">0</span>') + '</td>'
        + '<td class="n">' + etat + '</td><td class="n"><a class="btn" href="#ue/' + encodeURIComponent(u.groupe) + '">Ouvrir</a></td></tr>';
    }
    if (!ues.length) html += '<tr><td colspan="7" class="note">Aucune UE ne correspond aux filtres.</td></tr>';
    html += '</tbody></table></section><section aria-labelledby="t-profs"><h2 class="section-titre" id="t-profs">Par prof</h2>'
      + '<p class="note">Le prof voit ses listes à encoder sur son accueil. Pour le prévenir, ouvrez son nom et copiez la liste.</p><div class="par-prof">';
    const parProf = suivi.profs.filter(p => p.manquantes && (!filtres.prof || p.nom === filtres.prof));
    for (const p of parProf) {
      html += '<details' + (filtres.prof === p.nom ? ' open' : '') + '><summary><span class="p-nom">' + h(p.nom) + '</span><span class="badge badge--warn">' + p.manquantes + ' à encoder</span>'
        + (p.retard ? '<span class="badge badge--ko">' + p.retard + ' en retard</span>' : '') + '</summary><ul class="p-liste">'
        + (p.seances || []).map(s => '<li><span class="mono">' + h(jour(s.date) + ' ' + s.debut) + '</span> <span>' + h(s.cours) + ' · ' + h(s.titre) + (s.sections.length ? ' · ' + h(s.sections.join(', ')) : '') + '</span> '
          + (s.retard ? '<span class="badge badge--ko">verrouillée</span>' : '<span class="sous">il peut encoder jusqu’au ' + h(court(s.limite)) + '</span>')
          + ' <a href="#ue/' + encodeURIComponent(s.groupe) + '">ouvrir l’UE</a></li>').join('')
        + '</ul><button type="button" class="btn" data-action="copier-prof" data-prof="' + h(p.nom) + '">Copier la liste</button></details>';
    }
    if (!parProf.length) html += '<p class="note">Aucun prof n’a de liste à encoder.</p>';
    html += '</div></section></div></div>';
    contenu.innerHTML = html;
  }

  // Texte prêt à coller dans un message au prof (aucun nom d’étudiant).
  function texteProf(nom) {
    const p = suivi.profs.find(x => x.nom === nom);
    if (!p) return '';
    const lignes = (p.seances || []).map(s => '- ' + jourLong(s.date) + ' à ' + s.debut + ' : ' + s.cours + ' (' + s.titre + (s.sections.length ? ', ' + s.sections.join(', ') : '') + ')'
      + (s.retard ? ' : délai passé, à voir avec le secrétariat' : ' : à encoder dans IFC Campus jusqu’au ' + court(s.limite)));
    return 'Bonjour,\n\n' + (lignes.length > 1 ? 'Ces listes de présence ne sont pas encore encodées :' : 'Cette liste de présence n’est pas encore encodée :') + '\n\n' + lignes.join('\n') + '\n\nMerci,\nLe secrétariat de l’IFC\n';
  }
  function copierProf(nom) {
    navigator.clipboard.writeText(texteProf(nom)).then(() => toast('Liste copiée : collez-la dans votre message à ' + nom + '.'), () => toast('Copie impossible dans ce navigateur.'));
  }
  window.IFCPresencesTexteProf = texteProf;   // pour les tests

  /* ---------- une UE ---------- */
  async function ouvrirUE(g) {
    groupe = g;
    contenu.innerHTML = '<div class="zone"><div class="squelette"></div><div class="squelette"></div></div>';
    try {
      ue = await envoyer('ue', {groupe});
    } catch (e) { ue = null; return erreur(e); }
    curseur = {l: 0, c: 0};
    afficherUE();
  }
  const inscrit = (e, d) => !(e.inscrit && e.inscrit > d) && !(e.sorti && e.sorti <= d);
  const marque = (s, e) => (ue.marques[s.cle] || {})[e.id] || null;
  const valeur = (s, e) => (marque(s, e) || {}).v || '';
  const colonnes = () => ue.seances.filter(s => !filtres.aEncoder || s.aEncoder);

  function badgeSeance(s) {
    if (s.etat) return '<span class="badge badge--verrou">' + ETATS[s.etat] + '</span>';
    if (s.date > ue.aujourdhui) return '<span class="badge">À venir</span>';
    if (s.encodee) return '<span class="badge badge--ok">Encodée</span>';
    if (!s.actifs) return '<span class="badge">Aucun inscrit</span>';
    if (s.retard) return '<span class="badge badge--ko">En retard</span>';
    if (s.aEncoder) return '<span class="badge badge--warn">À encoder</span>';
    return '<span class="badge">Aujourd’hui</span>';
  }
  function initiales(nom) { return String(nom).replace(/\s+[A-Z][a-z-]*\.$/, '').split(/[\s-]+/)[0]; }
  function titreCours(s) { return s.court || s.nom; }

  function totaux(e) {
    const t = {P: 0, A: 0, CM: 0};
    for (const s of ue.seances) { if (s.etat || !inscrit(e, s.date)) continue; const v = valeur(s, e); if (v) t[v]++; }
    return t;
  }

  function afficherUE() {
    if (!ue) return;
    const g = ue.groupe;
    const cols = colonnes();
    const echues = ue.seances.filter(s => s.echue && s.actifs);
    const enc = echues.filter(s => s.encodee).length;
    const manq = echues.filter(s => !s.encodee).length;
    const retard = echues.filter(s => s.retard).length;
    const options = [...suivi.ues].sort((a, b) => (a.sections[0] || '').localeCompare(b.sections[0] || '', 'fr') || a.titre.localeCompare(b.titre, 'fr'));
    let html = '<div class="page-tete"><div><div class="fil">' + h(g.sections.join(', ')) + ' · <span class="mono">' + h(g.code) + '</span> · groupe GIPS <span class="mono">' + h(g.id) + '</span>'
      + (g.debut ? ' · du ' + complet(g.debut) + ' au ' + complet(g.fin) : '') + '</div><h1 class="page-titre">' + h(g.titre) + '</h1></div>'
      + '<div class="page-actions"><label class="champ choix-ue"><span class="cache">Changer d’UE</span><select data-action="choisir-ue">'
      + options.map(u => '<option value="' + h(u.groupe) + '"' + (u.groupe === g.id ? ' selected' : '') + '>' + h(u.sections.join(', ') + ' · ' + u.titre) + '</option>').join('')
      + '</select></label><button type="button" class="btn btn--primaire" data-action="imprimer">Imprimer</button></div></div><div class="zone">';
    html += '<div class="barre-ue"><span>Encodées : <b class="num">' + enc + '</b> sur <b class="num">' + echues.length + '</b> séances passées</span>'
      + (manq ? '<span class="badge badge--warn">' + manq + ' non encodée' + (manq > 1 ? 's' : '') + '</span>' : '') + (retard ? '<span class="badge badge--ko">' + retard + ' en retard</span>' : '')
      + (ue.orphelines.length ? '<span class="badge badge--warn">' + ue.orphelines.length + ' à vérifier</span>' : '')
      + '<label class="coche"><input type="checkbox" data-filtre="aEncoder"' + (filtres.aEncoder ? ' checked' : '') + '> Seulement les séances à encoder</label>'
      + '<span class="enregistrement" id="enregistrement" aria-live="polite"></span></div>';
    html += '<p class="aide">Clic sur une case : présent, absent, CM, vide. Au clavier : flèches, <kbd>P</kbd>, <kbd>A</kbd>, <kbd>C</kbd> (CM), <kbd>Suppr</kbd>. Clic sur une date : état de la séance (prof absent, pas de cours).</p>';
    if (ue.orphelines.length) html += orphelines();
    if (!ue.etudiants.length) html += '<p class="bandeau">Aucun étudiant inscrit dans GIPS pour cette UE.</p>';
    html += '<div class="grille-cadre"><table class="grille" role="grid" aria-label="Présences de ' + h(g.titre) + '"><thead><tr><th class="fige nom" rowspan="2" scope="col">Étudiant</th>';
    const parDate = [];
    for (const s of cols) { const d = parDate[parDate.length - 1]; if (d && d.date === s.date) d.n++; else parDate.push({date: s.date, n: 1}); }
    html += parDate.map(d => '<th colspan="' + d.n + '" class="date" scope="colgroup">' + h(jour(d.date)) + '</th>').join('');
    html += '<th colspan="3" class="tot" scope="colgroup">Totaux</th></tr><tr>';
    cols.forEach((s, i) => {
      html += '<th class="seance' + (s.aEncoder ? ' manque' : '') + (s.retard ? ' retard' : '') + (s.etat ? ' etat' : '') + '" scope="col">'
        + '<button type="button" data-action="seance" data-col="' + i + '" title="' + h(s.nom + ' · ' + s.debut + '-' + s.fin + ' · ' + s.profs.join(', ')) + '">'
        + '<span class="c-cours">' + h(titreCours(s)) + '</span><span class="c-prof">' + h(s.profs.map(initiales).join(', ') || 'sans prof') + '</span></button></th>';
    });
    html += '<th class="tot" scope="col">Prés.</th><th class="tot" scope="col">Abs.</th><th class="tot" scope="col">CM</th></tr></thead><tbody>';
    ue.etudiants.forEach((e, l) => {
      html += '<tr><th class="fige nom" scope="row"><b>' + h(e.nom) + '</b> ' + h(e.prenom) + (e.sorti ? '<span class="sous">sorti le ' + court(e.sorti) + '</span>' : '') + '</th>';
      cols.forEach((s, c) => {
        if (s.etat) {
          if (l === 0) html += '<td class="etat-col" rowspan="' + ue.etudiants.length + '"><span>' + h(ETATS[s.etat]) + '</span></td>';
          return;
        }
        if (!inscrit(e, s.date)) { html += '<td class="hors" title="Pas inscrit à cette date"></td>'; return; }
        const m = marque(s, e);
        const v = m ? m.v : '';
        html += '<td><button type="button" class="pc" data-l="' + l + '" data-c="' + c + '" data-v="' + v + '"' + (m && m.role === 'secretariat' ? ' data-secr' : '')
          + ' aria-label="' + h(e.nom + ' ' + e.prenom + ', ' + jour(s.date) + ' ' + titreCours(s) + ' : ' + LIB[v] + (m && m.role === 'secretariat' ? ', noté par le secrétariat' : '')) + '"'
          + ' tabindex="' + (l === curseur.l && c === curseur.c ? 0 : -1) + '">' + symbole(v) + '</button></td>';
      });
      const t = totaux(e);
      html += '<td class="tot num">' + t.P + '</td><td class="tot num">' + t.A + '</td><td class="tot num">' + t.CM + '</td></tr>';
    });
    html += '</tbody></table></div>';
    if (!cols.length) html += '<p class="vide">' + (filtres.aEncoder ? 'Aucune séance à encoder dans cette UE.' : 'Aucune séance « cours » dans l’horaire pour cette UE.') + '</p>';
    html += '<p class="aide">Point dans le coin d’une case : corrigée par le secrétariat (le prof ne peut plus la changer). Cases grisées : étudiant pas encore inscrit ou déjà sorti.</p></div>';
    contenu.innerHTML = html;
    if (APERCU) { document.body.classList.add('apercu'); construireImpression(); }
    if (!document.querySelector('.grille button.pc[tabindex="0"]')) document.querySelector('.grille button.pc')?.setAttribute('tabindex', '0');
  }
  function symbole(v) {
    if (v === 'P') return '<span class="barre-v" aria-hidden="true"></span>';
    if (v === 'A') return '<span class="barre-h" aria-hidden="true"></span>';
    if (v === 'CM') return '<span class="cm" aria-hidden="true">CM</span>';
    return '';
  }

  function orphelines() {
    const libres = ue.seances.filter(s => !s.etat && !Object.keys(ue.marques[s.cle] || {}).length);
    let html = '<section class="orphelines" aria-labelledby="t-orph"><h2 class="section-titre" id="t-orph">À vérifier : séances encodées qui ne sont plus dans l’horaire</h2>';
    for (const o of ue.orphelines) {
      const cours = ue.cours.find(c => c.id === o.cours);
      const memes = libres.filter(s => s.cours === o.cours);
      html += '<div class="orph"><span><b>' + h(o.date ? jour(o.date) : '?') + ' ' + h(o.debut) + '</b> · ' + h(cours ? cours.nom : o.cours) + ' · ' + o.marques + ' marque' + (o.marques > 1 ? 's' : '')
        + (o.etat ? ' · ' + h(ETATS[o.etat]) : '') + '</span><label class="champ"><span class="cache">Rattacher à</span><select data-orph="' + h(o.cle) + '"><option value="">Rattacher à la séance…</option>'
        + (memes.length ? memes : libres).map(s => '<option value="' + h(s.cle) + '">' + h(jour(s.date) + ' ' + s.debut + ' · ' + titreCours(s)) + '</option>').join('')
        + '</select></label><button type="button" class="btn" data-action="rattacher" data-orph="' + h(o.cle) + '">Rattacher</button></div>';
    }
    return html + '<p class="aide">L’horaire a changé après l’encodage (séance déplacée ou supprimée). Rien n’est perdu : rattache les marques à la bonne séance, ou laisse-les ici.</p></section>';
  }

  /* ---------- modifications : envoi groupé, annulation 5 s ---------- */
  function poser(l, c, v, pile = true) {
    const s = colonnes()[c], e = ue.etudiants[l];
    if (!s || !e || s.etat || !inscrit(e, s.date)) return null;
    const avant = valeur(s, e);
    if (avant === v) return null;
    ue.marques[s.cle] = ue.marques[s.cle] || {};
    if (v) ue.marques[s.cle][e.id] = {v, role: 'secretariat', le: ''}; else delete ue.marques[s.cle][e.id];
    if (pile) {
      // Plusieurs clics sur la même case avant l’envoi : un seul changement, depuis la valeur d’origine.
      const deja = enAttente.findIndex(m => m.seance === s.cle && m.etudiant === e.id);
      if (deja < 0) enAttente.push({seance: s.cle, etudiant: e.id, valeur: v, avant});
      else if (enAttente[deja].avant === v) enAttente.splice(deja, 1);
      else enAttente[deja].valeur = v;
    }
    return {seance: s.cle, etudiant: e.id, valeur: v, avant};
  }
  function majCase(l, c) {
    const b = document.querySelector('.grille button.pc[data-l="' + l + '"][data-c="' + c + '"]');
    if (!b) return;
    const s = colonnes()[c], e = ue.etudiants[l], m = marque(s, e), v = m ? m.v : '';
    b.dataset.v = v;
    b.toggleAttribute('data-secr', Boolean(m && m.role === 'secretariat'));
    b.innerHTML = symbole(v);
    b.setAttribute('aria-label', e.nom + ' ' + e.prenom + ', ' + jour(s.date) + ' ' + titreCours(s) + ' : ' + LIB[v] + (m && m.role === 'secretariat' ? ', noté par le secrétariat' : ''));
    const t = totaux(e);
    const cells = b.closest('tr').querySelectorAll('td.tot');
    cells[0].textContent = t.P; cells[1].textContent = t.A; cells[2].textContent = t.CM;
  }
  function planifier() {
    const el = $('#enregistrement');
    if (el) { el.dataset.etat = ''; el.textContent = 'Enregistrement…'; }
    clearTimeout(minuterie);
    minuterie = setTimeout(envoyerAttente, 650);
  }
  async function envoyerAttente() {
    if (!enAttente.length) {
      const el = $('#enregistrement');
      if (el && el.dataset.etat === '') { el.dataset.etat = 'ok'; el.textContent = 'Rien à enregistrer'; }
      return;
    }
    const lot = enAttente;
    enAttente = [];
    const el = $('#enregistrement');
    try {
      const r = await envoyer('marquer', {groupe, marques: lot.map(({seance, etudiant, valeur}) => ({seance, etudiant, valeur}))});
      remplacerTableau(r.tableau);
      if (el) { el.dataset.etat = 'ok'; el.textContent = 'Enregistré à ' + heure(); }
      toast(lot.length === 1 ? '1 case modifiée' : lot.length + ' cases modifiées', () => annuler(lot));
    } catch (e) {
      enAttente = lot.concat(enAttente);
      if (el) { el.dataset.etat = 'erreur'; el.textContent = 'Non enregistré'; }
      const zone = document.querySelector('.zone');
      zone?.querySelector('.bandeau--erreur.envoi')?.remove();
      zone?.insertAdjacentHTML('afterbegin', '<div class="bandeau bandeau--erreur envoi" role="alert">' + h(e.message) + ' <button type="button" class="btn" data-action="reessayer">Réessayer</button></div>');
    }
  }
  async function annuler(lot) {
    try {
      const r = await envoyer('marquer', {groupe, marques: lot.map(m => ({seance: m.seance, etudiant: m.etudiant, valeur: m.avant}))});
      remplacerTableau(r.tableau, true);
      toast('Modification annulée');
    } catch (e) { toast('Annulation impossible : ' + e.message); }
  }
  // Réponse du site : on garde la position du curseur ; la grille n’est redessinée que si demandé ou si les statuts ont changé.
  function remplacerTableau(t, redessiner = false) {
    const avant = JSON.stringify(ue.seances.map(s => [s.encodee, s.aEncoder, s.etat]));
    ue = t;
    // Cases cliquées pendant l’envoi : encore à envoyer, on les garde à l’écran.
    for (const m of enAttente) {
      ue.marques[m.seance] = ue.marques[m.seance] || {};
      if (m.valeur) ue.marques[m.seance][m.etudiant] = {v: m.valeur, role: 'secretariat', le: ''}; else delete ue.marques[m.seance][m.etudiant];
    }
    if (vue !== 'ue') return;
    if (!redessiner) for (const b of document.querySelectorAll('.grille button.pc')) majCase(+b.dataset.l, +b.dataset.c);
    if (redessiner || avant !== JSON.stringify(ue.seances.map(s => [s.encodee, s.aEncoder, s.etat]))) {
      const focus = {...curseur};
      afficherUE();
      focaliser(focus.l, focus.c);
    }
    marquerSuiviPerime();
  }
  function marquerSuiviPerime() { suiviPerime = true; }

  let toastMin = 0;
  function toast(texte, action) {
    const t = $('#toast');
    t.innerHTML = '<span>' + h(texte) + '</span>' + (action ? '<button type="button" class="btn">Annuler</button>' : '');
    t.hidden = false;
    clearTimeout(toastMin);
    if (action) t.querySelector('button').onclick = () => { t.hidden = true; action(); };
    toastMin = setTimeout(() => { t.hidden = true; }, 5000);
  }

  function focaliser(l, c) {
    const nbL = ue.etudiants.length, nbC = colonnes().length;
    l = Math.max(0, Math.min(nbL - 1, l));
    c = Math.max(0, Math.min(nbC - 1, c));
    const b = document.querySelector('.grille button.pc[data-l="' + l + '"][data-c="' + c + '"]');
    if (!b) return false;
    document.querySelectorAll('.grille button.pc[tabindex="0"]').forEach(x => x.setAttribute('tabindex', '-1'));
    b.setAttribute('tabindex', '0');
    b.focus();
    curseur = {l, c};
    return true;
  }

  /* ---------- panneau d’une séance ---------- */
  function ouvrirPanneau(c) {
    const s = colonnes()[c];
    if (!s) return;
    const p = $('#panneau');
    const actifs = ue.etudiants.filter(e => inscrit(e, s.date));
    const vides = actifs.filter(e => !valeur(s, e)).length;
    p.innerHTML = '<div class="panneau-tete"><h2 id="panneau-titre">' + h(jourLong(s.date)) + '</h2><button type="button" class="btn btn--lien" data-action="fermer">Fermer</button></div>'
      + '<dl><dt>Heure</dt><dd class="mono">' + h(s.debut + '-' + s.fin) + '</dd><dt>Cours</dt><dd>' + h(s.nom) + (s.court ? ' <span class="mono">(' + h(s.court) + ')</span>' : '') + '</dd>'
      + '<dt>Prof</dt><dd>' + h(s.profs.join(', ') || 'aucun dans l’horaire') + '</dd>' + (s.local ? '<dt>Local</dt><dd class="mono">' + h(s.local) + '</dd>' : '')
      + '<dt>Statut</dt><dd>' + badgeSeance(s) + '</dd>'
      + (s.par ? '<dt>Dernier enregistrement</dt><dd>' + (s.par.role === 'secretariat' ? 'secrétariat' : 'prof') + ', le ' + h(String(s.par.le).slice(8, 10) + '/' + String(s.par.le).slice(5, 7) + ' à ' + String(s.par.le).slice(11, 16)) + '</dd>' : '')
      + '<dt>Délai du prof</dt><dd>jusqu’au ' + h(court(s.limite)) + '</dd></dl>'
      + '<fieldset class="etats"><legend>État de la séance</legend>'
      + Object.entries(ETATS).map(([k, lib]) => '<label><input type="radio" name="etat" value="' + k + '"' + ((s.etat || '') === k ? ' checked' : '') + '> ' + lib + '</label>').join('')
      + '</fieldset><p class="aide">« Prof absent » et « Pas de cours » s’impriment en travers de la colonne. Les cases déjà encodées restent gardées.</p>'
      + (!s.etat && vides ? '<button type="button" class="btn" data-action="tous-presents" data-col="' + c + '">Mettre présents les ' + vides + ' cases vides</button>' : '');
    p.dataset.col = c;
    p.hidden = false;
    p.querySelector('input[name="etat"]:checked')?.focus();
  }
  function fermerPanneau() { const p = $('#panneau'); if (!p.hidden) { p.hidden = true; p.innerHTML = ''; } }

  $('#panneau').addEventListener('change', async e => {
    if (e.target.name !== 'etat') return;
    const c = +$('#panneau').dataset.col;
    const s = colonnes()[c];
    try {
      const r = await envoyer('seance', {groupe, seance: s.cle, etat: e.target.value});
      const avant = s.etat;
      remplacerTableau(r.tableau, true);
      marquerSuiviPerime();
      const nouvelle = colonnes().findIndex(x => x.cle === s.cle);
      if (nouvelle >= 0) ouvrirPanneau(nouvelle); else fermerPanneau();
      toast('Séance : ' + ETATS[e.target.value], async () => {
        try { remplacerTableau((await envoyer('seance', {groupe, seance: s.cle, etat: avant})).tableau, true); fermerPanneau(); toast('Modification annulée'); } catch (x) { toast(x.message); }
      });
    } catch (x) { toast(x.message); }
  });

  /* ---------- correspondances ---------- */
  function afficherCorrespondances() {
    const groupes = [...suivi.groupes].sort((a, b) => a.titre.localeCompare(b.titre, 'fr') || a.id.localeCompare(b.id));
    const manuelles = Object.entries(suivi.correspondances || {});
    let html = '<div class="page-tete"><div><div class="fil">Codes de l’horaire ↔ groupes GIPS</div><h1 class="page-titre">Correspondances</h1></div></div><div class="zone">'
      + '<p class="aide">Le lien se fait tout seul quand le code de l’horaire suit la règle (<span class="mono">4EAC1-1-A</span> = groupe GIPS <span class="mono">014EAC1A</span>). Les codes ci-dessous ne la suivent pas, ou leur groupe n’existe pas encore dans GIPS. Choisissez le groupe, ou « Pas de liste de présence ».</p>';
    if (!suivi.sansGroupe.length) html += '<p class="bandeau">Tous les codes de l’horaire sont reliés.</p>';
    else {
      html += '<table class="tableau"><thead><tr><th>Code dans l’horaire</th><th>UE (horaire)</th><th>Sections</th><th class="n">Séances</th><th>Groupe GIPS</th></tr></thead><tbody>';
      for (const s of suivi.sansGroupe) {
        html += '<tr><td class="mono">' + h(s.code) + '</td><td>' + h(s.libelle) + '</td><td>' + h(s.sections.join(', ')) + '</td><td class="n num">' + s.seances + '</td>'
          + '<td><select data-corr="' + h(s.code) + '"><option value="">À choisir' + (s.propose ? ' (attendu : ' + h(s.propose) + ', absent de GIPS)' : '') + '</option><option value="-">Pas de liste de présence</option>'
          + groupes.map(g => '<option value="' + h(g.id) + '">' + h(g.id + ' · ' + g.titre) + '</option>').join('') + '</select></td></tr>';
      }
      html += '</tbody></table><p><button type="button" class="btn btn--primaire" data-action="enregistrer-corr">Enregistrer les correspondances</button></p>';
    }
    if (manuelles.length) {
      html += '<h2 class="section-titre">Déjà réglées</h2><table class="tableau"><thead><tr><th>Code</th><th>Réglage</th><th></th></tr></thead><tbody>'
        + manuelles.map(([code, g]) => '<tr><td class="mono">' + h(code) + '</td><td>' + (g === '-' ? 'Pas de liste de présence' : h(g + ' · ' + ((suivi.groupes.find(x => x.id === g) || {}).titre || '?'))) + '</td>'
          + '<td class="n"><button type="button" class="btn" data-action="oublier-corr" data-code="' + h(code) + '">Revenir à l’automatique</button></td></tr>').join('') + '</tbody></table>';
    }
    contenu.innerHTML = html + '</div>';
  }
  async function enregistrerCorrespondances(choix) {
    try {
      suivi = await envoyer('correspondances', {correspondances: choix});
      $('#nb-corr').textContent = suivi.sansGroupe.length ? '(' + suivi.sansGroupe.length + ')' : '';
      resumerPourLePortail();
      ue = null;
      afficherCorrespondances();
      toast('Correspondances enregistrées');
    } catch (e) { toast(e.message); }
  }

  /* ---------- réglages ---------- */
  function afficherReglages() {
    contenu.innerHTML = '<div class="page-tete"><div><div class="fil">Partagés avec IFC Évaluations, gardés dans ce navigateur</div><h1 class="page-titre">Réglages</h1></div></div><div class="zone etroite">'
      + (DEMO ? '<p class="bandeau">Mode démo : données fictives, aucun envoi au site.</p>' : '')
      + '<form id="form-reglages"><label class="champ"><span>Adresse du site</span><input name="site" type="url" required value="' + h(reglages.site || SITE_DEFAUT) + '"></label>'
      + '<label class="champ"><span>Clé Direction</span><input name="cle" type="password" autocomplete="off" spellcheck="false" placeholder="64 caractères" value="' + h(reglages.cle || '') + '">'
      + '<span class="aide">La même clé que dans les Réglages d’IFC Évaluations. Elle se crée dans WordPress, page IFC Évaluations.</span></label>'
      + '<p><button class="btn btn--primaire">Enregistrer</button></p></form></div>';
  }
  document.addEventListener('submit', e => {
    if (e.target.id !== 'form-reglages') return;
    e.preventDefault();
    const f = new FormData(e.target);
    const cle = String(f.get('cle') || '').trim().toLowerCase();
    if (cle && !/^[a-f0-9]{64}$/.test(cle)) { toast('La clé doit faire 64 caractères (chiffres et lettres a à f).'); return; }
    memoriser({site: String(f.get('site') || SITE_DEFAUT).trim(), cle});
    etatSite();
    suivi = null; ue = null;
    toast('Réglages enregistrés');
    location.hash = 'suivi';
  });

  /* ---------- évènements ---------- */
  contenu.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('pc')) {
      const l = +b.dataset.l, c = +b.dataset.c;
      curseur = {l, c};
      const v = CYCLE[(CYCLE.indexOf(b.dataset.v || '') + 1) % CYCLE.length];
      if (poser(l, c, v)) { majCase(l, c); planifier(); }
      focaliser(l, c);
      return;
    }
    const a = b.dataset.action;
    if (a === 'recharger') { suivi = null; montrer(); }
    else if (a === 'actualiser') { suivi = null; ue = null; montrer(); }
    else if (a === 'imprimer') imprimer();
    else if (a === 'seance') ouvrirPanneau(+b.dataset.col);
    else if (a === 'reessayer') envoyerAttente();
    else if (a === 'enregistrer-corr') {
      const choix = {};
      for (const s of contenu.querySelectorAll('select[data-corr]')) if (s.value) choix[s.dataset.corr] = s.value;
      if (!Object.keys(choix).length) { toast('Choisissez au moins un groupe.'); return; }
      enregistrerCorrespondances(choix);
    } else if (a === 'oublier-corr') enregistrerCorrespondances({[b.dataset.code]: ''});
    else if (a === 'rattacher') {
      const vers = contenu.querySelector('select[data-orph="' + CSS.escape(b.dataset.orph) + '"]').value;
      if (!vers) { toast('Choisissez la séance de l’horaire.'); return; }
      envoyer('rattacher', {groupe, de: b.dataset.orph, vers}).then(r => { remplacerTableau(r.tableau, true); toast('Séance rattachée'); }).catch(x => toast(x.message));
    }
  });
  $('#panneau').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.action === 'fermer') fermerPanneau();
    if (b.dataset.action === 'tous-presents') {
      const c = +b.dataset.col;
      const s = colonnes()[c];
      ue.etudiants.forEach((el, l) => { if (inscrit(el, s.date) && !valeur(s, el)) { poser(l, c, 'P'); majCase(l, c); } });
      planifier();
      fermerPanneau();
    }
  });
  contenu.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.action === 'choisir-ue') { location.hash = 'ue/' + encodeURIComponent(t.value); return; }
    if (t.dataset.filtre) {
      filtres[t.dataset.filtre] = t.type === 'checkbox' ? t.checked : t.value;
      if (vue === 'suivi') afficherSuivi(); else { curseur = {l: 0, c: 0}; afficherUE(); }
    }
  });
  contenu.addEventListener('keydown', e => {
    const b = e.target.closest?.('button.pc');
    if (!b || e.ctrlKey || e.altKey || e.metaKey) return;
    const l = +b.dataset.l, c = +b.dataset.c;
    const fleches = {ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Enter: [1, 0]};
    if (fleches[e.key]) { e.preventDefault(); focaliser(l + fleches[e.key][0], c + fleches[e.key][1]); return; }
    const k = e.key.toLowerCase();
    const v = k === 'p' ? 'P' : k === 'a' ? 'A' : k === 'c' ? 'CM' : (e.key === 'Delete' || e.key === 'Backspace') ? '' : null;
    if (v === null) return;
    e.preventDefault();
    if (poser(l, c, v)) { majCase(l, c); planifier(); }
    focaliser(l + 1, c) || focaliser(l, c);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fermerPanneau(); });
  addEventListener('beforeunload', e => { if (enAttente.length) { envoyerAttente(); e.preventDefault(); } });

  /* ---------- impression A4 paysage ---------- */
  const PAR_PAGE = 24;   // colonnes de séances par feuille (8 mm chacune)
  function imprimer() {
    if (!ue) return;
    construireImpression();
    const img = $('#impression img');
    const lancer = () => { window.print(); };
    if (img && !img.complete) { img.onload = img.onerror = lancer; } else lancer();
  }
  function construireImpression() {
    const g = ue.groupe;
    const cols = ue.seances;   // toutes les séances, sans filtre
    const morceaux = [];
    for (let i = 0; i < cols.length; i += PAR_PAGE) morceaux.push(cols.slice(i, i + PAR_PAGE));
    if (!morceaux.length) morceaux.push([]);
    const coursProfs = ue.cours.map(c => h(c.nom) + (c.profs.length ? ' (' + h(c.profs.join(', ')) + ')' : '')).join(' · ');
    const legende = '<p class="i-legende"><span class="barre-v"></span> présent · <span class="barre-h"></span> absent · <b>CM</b> certificat médical (absence justifiée) · case grisée : pas inscrit à cette date</p>';
    let html = '';
    morceaux.forEach((part, p) => {
      const dernier = p === morceaux.length - 1;
      html += '<section class="feuille"><header class="i-tete"><img src="Donnees/assets/logo-ifc.jpeg" alt=""><div><b>Commune d’Ixelles · Institut Fernand Cocq</b>'
        + '<span>Liste de présence · année scolaire ' + h(ue.annee) + '</span></div><div class="i-ue"><b>' + h(g.titre) + '</b><span>' + h(g.sections.join(', ')) + ' · <span class="mono">' + h(g.code) + '</span> · <span class="mono">' + h(g.id) + '</span></span>'
        + '<span>Page ' + (p + 1) + ' sur ' + morceaux.length + (part.length ? ' · du ' + complet(part[0].date) + ' au ' + complet(part[part.length - 1].date) : '') + '</span></div></header>'
        + '<p class="i-cours">' + coursProfs + '</p><table class="i-grille"><thead><tr><th class="i-nom" rowspan="2">Étudiant</th>';
      const parDate = [];
      for (const s of part) { const d = parDate[parDate.length - 1]; if (d && d.date === s.date) d.n++; else parDate.push({date: s.date, n: 1}); }
      html += parDate.map(d => '<th colspan="' + d.n + '" class="i-date">' + h(court(d.date)) + '</th>').join('');
      html += (dernier ? '<th colspan="3" class="i-tot">Totaux</th>' : '') + '</tr><tr>';
      html += part.map(s => '<th class="i-seance"><span>' + h(titreCours(s)) + '</span></th>').join('') + (dernier ? '<th class="i-tot">Prés.</th><th class="i-tot">Abs.</th><th class="i-tot">CM</th>' : '') + '</tr></thead><tbody>';
      ue.etudiants.forEach((e, l) => {
        html += '<tr><th class="i-nom"><b>' + h(e.nom) + '</b> ' + h(e.prenom) + '</th>';
        for (const s of part) {
          if (s.etat) { if (l === 0) html += '<td class="i-etat" rowspan="' + ue.etudiants.length + '"><span>' + h(ETATS[s.etat]) + '</span></td>'; continue; }
          if (!inscrit(e, s.date)) { html += '<td class="i-hors"></td>'; continue; }
          html += '<td>' + symbole(valeur(s, e)) + '</td>';
        }
        if (dernier) { const t = totaux(e); html += '<td class="i-tot">' + t.P + '</td><td class="i-tot">' + t.A + '</td><td class="i-tot">' + t.CM + '</td>'; }
        html += '</tr>';
      });
      html += '</tbody></table>' + legende + '<p class="i-pied">Imprimé le ' + complet(new Date().toISOString().slice(0, 10)) + ' à ' + heure() + '</p></section>';
    });
    $('#impression').innerHTML = html;
  }
  window.IFCPresencesImpression = construireImpression;   // pour les tests

  /* ---------- démarrage ---------- */
  // Copie de travail (file://) : la garde bloque tout envoi au site, la page ne peut donc rien lire.
  // On le dit simplement et on propose la même page avec des données fictives.
  function afficherCopie() {
    contenu.innerHTML = '<div class="page-tete"><div><div class="fil">Copie de travail</div><h1 class="page-titre">Présences</h1></div></div><div class="zone etroite">'
      + '<p class="bandeau" role="status">Cette page n’est pas encore en service. Elle lira les listes encodées par les profs quand l’extension IFC Campus 1.3.2 sera installée sur le site, après la bascule. D’ici là, rien n’est lu ni envoyé.</p>'
      + '<p>Pour voir comment elle fonctionne, ouvrez-la avec des données fictives : vous pouvez cliquer, corriger et imprimer, rien n’est gardé.</p>'
      + '<p class="actions-copie"><a class="btn btn--primaire" href="?demo">Voir avec des données fictives</a>'
      + '<a class="btn" href="Donnees/maquettes/Pr%C3%A9sences%20-%20maquette.html" target="_blank" rel="noopener">Voir la maquette complète (prof et secrétariat)</a></p></div>';
  }
  function demarrer() {
    etatSite();
    if (!COPIE && !aCle() && !location.hash.startsWith('#reglages')) { location.hash = 'reglages'; }
    montrer();
  }
  if (DEMO) {
    const s = document.createElement('script');
    s.src = 'Donnees/maquettes/demo.js';
    s.onload = demarrer;
    s.onerror = () => erreur(new Error('Données de démo introuvables (Donnees/maquettes/demo.js).'));
    document.head.append(s);
  } else demarrer();
})();
