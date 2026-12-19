// IFC Campus · Présences : l’espace du prof. Il voit ses UE (en cours, à venir, passées) et seulement ses séances,
// et encode présent / absent du jour de la séance jusqu’à 7 jours après. Tout est contrôlé par le site.
//
// Téléphone (07/12/2026) : l’appel se fait en classe, d’une main.
// - « Aujourd’hui » en tête, avec « Faire l’appel » ;
// - l’appel s’ouvre en plein écran (sans la barre d’onglets), une ligne par étudiant, gros boutons ;
// - le bouton du bas guide : « Encore N à indiquer », puis « Enregistrer · … », puis « Terminé » ;
// - le retour du téléphone ramène aux séances (pas hors de l’appli) ;
// - un appel pas encore enregistré survit au rechargement de l’onglet : sessionStorage de cet onglet seulement,
//   numéros GIPS et P / A, aucun nom ; effacé dès l’enregistrement ou l’abandon ;
// - l’écran reste allumé pendant l’appel quand le téléphone le permet.
(() => {
  'use strict';
  const vue = document.querySelector('#vue-presences');
  const app = document.querySelector('#presences-app');
  if (!vue || !app) return;
  const API = vue.dataset.api;
  const NONCE = vue.dataset.nonce;
  const appli = document.querySelector('#ecran-appli');
  const mobile = matchMedia('(max-width: 720px)');

  const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  const JOURS_LONGS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const jour = d => { const x = new Date(d + 'T12:00:00'); return JOURS[x.getDay()] + ' ' + d.slice(8, 10) + '/' + d.slice(5, 7); };
  const jourLong = d => { const x = new Date(d + 'T12:00:00'); return JOURS_LONGS[x.getDay()] + ' ' + d.slice(8, 10) + '/' + d.slice(5, 7); };
  const court = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '';
  const heure = () => new Date().toTimeString().slice(0, 5);
  const pluriel = (n, mot) => n + ' ' + mot + (n > 1 ? 's' : '');

  let resume = null;          // vue d’ensemble (mes UE, à encoder, aujourd’hui)
  let tableau = null;         // UE ouverte (seulement mes séances)
  let onglet = 'en-cours';
  let choix = null;           // clé de la séance ouverte
  let saisie = {};            // étudiant → P / A (pas encore enregistré)
  let modifie = false;
  let repris = false;         // appel repris d’un brouillon de l’onglet
  let demande = null;         // {groupe, seance} venu d’un bouton « Encoder » de l’accueil
  let etape = 'seances';      // téléphone : « seances » (choisir) ou « appel »
  let reqResume = 0;          // évite qu’une réponse lente écrase un choix plus récent
  let reqUE = 0;

  /* ---------- échanges avec le site ---------- */
  function adresse(chemin, params = {}) {
    const url = new URL(API, location.href);
    if (url.searchParams.has('rest_route')) url.searchParams.set('rest_route', url.searchParams.get('rest_route').replace(/\/?$/, '/') + chemin);
    else url.pathname = url.pathname.replace(/\/?$/, '/') + chemin;
    for (const [k, v] of Object.entries(params || {})) url.searchParams.set(k, v);
    return url.href;
  }
  async function api(chemin, params, corps) {
    let r;
    try {
      r = await fetch(adresse(chemin, params), {
        method: corps ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store',
        headers: {'X-WP-Nonce': NONCE, ...(corps ? {'Content-Type': 'application/json'} : {})},
        body: corps ? JSON.stringify(corps) : undefined,
      });
    } catch {
      throw new Error(navigator.onLine === false
        ? 'Pas de réseau. Votre liste reste à l’écran : réessayez dès que le réseau revient.'
        : 'Le site ne répond pas. Vérifiez votre connexion puis réessayez.');
    }
    const d = await r.json().catch(() => null);
    if (r.status === 401 || d?.code === 'rest_cookie_invalid_nonce') throw new Error('Votre session a expiré. Rechargez la page pour vous reconnecter.');
    if (!r.ok) throw new Error(d?.message || 'Le site a refusé la demande (erreur ' + r.status + ').');
    return d;
  }

  /* ---------- brouillon de l’onglet (aucun nom, conservé par séance) ---------- */
  const BROUILLON = 'ifcp-brouillon';
  const cleBrouillon = (g, c) => g + '\n' + c;
  function lireBrouillons() {
    try {
      const brut = JSON.parse(sessionStorage.getItem(BROUILLON) || 'null');
      if (!brut || typeof brut !== 'object') return {};
      if (brut.groupe && brut.cle && brut.saisie) return {[cleBrouillon(brut.groupe, brut.cle)]: brut.saisie};
      return brut;
    } catch { return {}; }
  }
  function lireBrouillon(groupe, cle) {
    return lireBrouillons()[cleBrouillon(groupe, cle)] || null;
  }
  function ecrireBrouillon() {
    const s = seanceChoisie();
    if (!s || !modifie || !tableau) return;
    try {
      const tous = lireBrouillons();
      tous[cleBrouillon(tableau.groupe.id, s.cle)] = saisie;
      sessionStorage.setItem(BROUILLON, JSON.stringify(tous));
    } catch { /* stockage plein ou refusé : tant pis */ }
  }
  function effacerBrouillon(groupe, cle) {
    try {
      if (!groupe || !cle) { sessionStorage.removeItem(BROUILLON); return; }
      const tous = lireBrouillons();
      delete tous[cleBrouillon(groupe, cle)];
      if (Object.keys(tous).length) sessionStorage.setItem(BROUILLON, JSON.stringify(tous));
      else sessionStorage.removeItem(BROUILLON);
    } catch { /* rien */ }
  }

  /* ---------- écran allumé et mode appel (téléphone) ---------- */
  let verrou = null;
  async function garderEcran(oui) {
    try {
      if (oui && !verrou && 'wakeLock' in navigator && document.visibilityState === 'visible') {
        verrou = await navigator.wakeLock.request('screen');
        verrou.addEventListener('release', () => { verrou = null; });
      } else if (!oui && verrou) { await verrou.release(); verrou = null; }
    } catch { verrou = null; }
  }
  function modeAppel() {
    const actif = mobile.matches && location.hash === '#presences' && Boolean(tableau) && etape === 'appel';
    if (appli) appli.toggleAttribute('data-appel', actif);
    app.classList.toggle('p-en-appel', Boolean(tableau) && etape === 'appel');
    garderEcran(actif);
    // Le bouton « retour » du téléphone ramène aux séances.
    if (actif && !history.state?.ifcpAppel) history.pushState({ifcpAppel: true}, '');
  }
  let ignorerRetour = false;
  function quitterHistorique() { if (history.state?.ifcpAppel) { ignorerRetour = true; history.back(); } }
  addEventListener('popstate', () => {
    if (ignorerRetour) { ignorerRetour = false; return; }
    if (etape !== 'appel' || !tableau || !mobile.matches || history.state?.ifcpAppel) return;
    if (modifie && !abandonner()) { history.pushState({ifcpAppel: true}, ''); return; }
    etape = 'seances';
    afficherUE();
  });
  mobile.addEventListener('change', modeAppel);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') modeAppel(); });

  /* ---------- liste de mes UE ---------- */
  async function chargerResume() {
    const ticket = ++reqResume;
    reqUE++;   // annule tout chargement d’UE antérieur
    app.innerHTML = '<div class="squelette"></div><div class="squelette"></div><div class="squelette"></div>';
    try {
      const d = await api('presences');
      if (ticket !== reqResume) return;
      resume = d;
    } catch (e) {
      if (ticket !== reqResume) return;
      app.innerHTML = '<div class="bandeau bandeau--erreur" role="alert">' + h(e.message)
        + ' <button type="button" class="btn" data-action="recharger">Réessayer</button></div>';
      return;
    }
    majCompteur();
    if (demande) { const d = demande; demande = null; return ouvrirUE(d.groupe, d.seance); }
    afficherListe();
  }

  const jourOuvert = s => !s.encodee && !s.etat;
  function majCompteur() {
    const n = resume ? resume.aEncoder.length : 0;
    for (const lien of document.querySelectorAll('a[data-vue="presences"]')) {
      let c = lien.querySelector('.compteur');
      if (!n) { c?.remove(); continue; }
      if (!c) { c = document.createElement('span'); c.className = 'compteur num'; lien.append(' ', c); }
      c.textContent = n;
      c.setAttribute('aria-label', n + ' à encoder');
    }
    // Accueil : les rappels déjà encodés disparaissent (cours du jour compris).
    const restantes = new Set([...(resume?.aEncoder || []), ...(resume?.jour || []).filter(jourOuvert)].map(a => a.groupe + '\n' + a.cle));
    for (const b of document.querySelectorAll('[data-encoder][data-seance]')) {
      if (!app.contains(b) && !restantes.has(b.dataset.encoder + '\n' + b.dataset.seance)) b.closest('.a-traiter')?.remove();
    }
    const bloc = document.querySelector('.rappels');
    if (bloc && !bloc.querySelector('.a-traiter')) bloc.closest('.colonnes')?.remove();
  }

  function ligneAEncoder(a) {
    const delai = a.verrouillee
      ? '<span class="badge badge--ko">Verrouillée</span><span>Délai passé : prévenez le secrétariat.</span>'
      : '<span class="badge badge--warn">À encoder</span><span>' + (a.jours <= 0 ? 'Dernier jour.' : 'Encore <span class="num">' + a.jours + '</span> jour' + (a.jours > 1 ? 's' : '') + '.') + '</span>';
    return '<div class="a-traiter"><div><div class="titre">' + h(jourLong(a.date)) + ' · <span class="mono">' + h(a.debut + '-' + a.fin) + '</span> · ' + h(a.cours) + '</div>'
      + '<div class="detail"><span>' + h(a.titre) + '</span>' + (a.sections ? '<span>' + h(a.sections) + '</span>' : '') + '</div>'
      + '<div class="detail">' + delai + '</div></div>'
      + (a.verrouillee ? '' : '<button type="button" class="btn" data-action="encoder" data-groupe="' + h(a.groupe) + '" data-seance="' + h(a.cle) + '">Encoder</button>') + '</div>';
  }

  function carteJour(s) {
    const statut = s.etat ? '<span class="badge badge--verrou">' + (s.etat === 'prof_absent' ? 'Prof absent' : 'Pas de cours') + '</span>'
      : s.encodee ? '<span class="badge badge--ok">Appel fait</span>'
      : s.faites ? '<span class="badge badge--warn">' + s.faites + ' sur ' + s.actifs + '</span>' : '';
    const bouton = s.etat ? ''
      : '<button type="button" class="btn' + (s.encodee ? '' : ' btn--primaire') + '" data-action="encoder" data-groupe="' + h(s.groupe) + '" data-seance="' + h(s.cle) + '">'
        + (s.encodee ? 'Revoir l’appel' : 'Faire l’appel') + '</button>';
    return '<div class="a-traiter p-jour"><div><div class="titre"><span class="mono">' + h(s.debut + '-' + s.fin) + '</span> · ' + h(s.cours) + '</div>'
      + '<div class="detail"><span>' + h(s.titre) + '</span>' + (s.sections ? '<span>' + h(s.sections) + '</span>' : '')
      + (s.local ? '<span>local <span class="mono">' + h(s.local) + '</span></span>' : '') + '</div>'
      + (statut ? '<div class="detail">' + statut + '</div>' : '') + '</div>' + bouton + '</div>';
  }

  function afficherListe() {
    tableau = null; choix = null; saisie = {}; modifie = false; repris = false; etape = 'seances';
    quitterHistorique();
    modeAppel();
    const groupes = {'en-cours': [], 'a-venir': [], 'passe': []};
    for (const u of resume.ues) groupes[u.statut].push(u);
    groupes.passe.reverse();
    if (!groupes[onglet].length) onglet = ['en-cours', 'a-venir', 'passe'].find(o => groupes[o].length) || 'en-cours';
    const noms = {'en-cours': 'En cours', 'a-venir': 'À venir', 'passe': 'Passés'};
    const duJour = resume.jour || [];
    const aEncoder = resume.aEncoder.filter(a => !duJour.some(j => j.cle === a.cle));
    let html = '<div class="page-tete"><div><div class="fil">Présences</div><h1 class="page-titre">Mes listes de présence</h1></div>'
      + '<div class="page-actions"><span>Modifiable jusqu’à ' + resume.delai + ' jours après la séance</span></div></div>';
    if (duJour.length) {
      html += '<section class="p-bloc" aria-labelledby="p-jour"><h2 class="section-titre" id="p-jour">Aujourd’hui <span class="fil">' + h(jourLong(resume.aujourdhui)) + '</span></h2>'
        + duJour.map(carteJour).join('') + '</section>';
    }
    if (aEncoder.length) {
      html += '<section class="p-bloc" aria-labelledby="p-a-encoder"><h2 class="section-titre" id="p-a-encoder">À encoder <span class="fil num">'
        + aEncoder.length + '</span></h2>' + aEncoder.map(ligneAEncoder).join('') + '</section>';
    }
    html += '<section class="p-bloc" aria-label="Mes UE"><div class="p-onglets" role="tablist">'
      + Object.keys(noms).map(o => '<button type="button" role="tab" data-onglet="' + o + '" aria-selected="' + (o === onglet) + '">'
        + noms[o] + ' <span class="num">' + groupes[o].length + '</span></button>').join('') + '</div><div role="tabpanel">';
    if (!groupes[onglet].length) html += '<p class="vide">Aucune UE ici.</p>';
    for (const u of groupes[onglet]) {
      const avancement = u.echues
        ? '<span><span class="num">' + u.encodees + '</span> séance' + (u.encodees > 1 ? 's' : '') + ' encodée' + (u.encodees > 1 ? 's' : '') + ' sur <span class="num">' + u.echues + '</span> passée' + (u.echues > 1 ? 's' : '') + '</span>'
        : '<span>Première séance le <span class="mono">' + court(u.premiere) + '</span></span>';
      html += '<div class="a-traiter"><div><div class="titre">' + h(u.titre) + '</div>'
        + '<div class="detail">' + (u.sections ? '<span>' + h(u.sections) + '</span>' : '') + '<span>' + h(u.cours.join(', ')) + '</span>'
        + '<span class="mono">' + court(u.premiere) + ' → ' + court(u.derniere) + '</span></div>'
        + '<div class="detail">' + (u.manquantes ? '<span class="badge badge--warn">' + u.manquantes + ' à encoder</span>' : u.echues ? '<span class="badge badge--ok">À jour</span>' : '')
        + avancement + '</div></div>'
        + '<button type="button" class="btn" data-action="ue" data-groupe="' + h(u.groupe) + '">Ouvrir</button></div>';
    }
    app.innerHTML = html + '</div></section>';
  }

  /* ---------- une UE : mes séances et l’appel ---------- */
  async function ouvrirUE(groupe, seance) {
    if (modifie) ecrireBrouillon();
    const ticket = ++reqUE;
    reqResume++;
    app.innerHTML = '<div class="squelette"></div><div class="squelette"></div>';
    let lu;
    try {
      lu = await api('presences/ue', {groupe});
    } catch (e) {
      if (ticket !== reqUE) return;
      app.innerHTML = '<div class="bandeau bandeau--erreur" role="alert">' + h(e.message)
        + ' <button type="button" class="btn" data-action="liste">Retour à mes listes</button></div>';
      return;
    }
    if (ticket !== reqUE) return;
    tableau = lu;
    const miennes = tableau.seances.filter(s => s.mienne);
    const auj = tableau.aujourdhui;
    choix = seance && miennes.some(s => s.cle === seance) ? seance
      : (miennes.find(s => s.date === auj && !s.encodee && !s.etat) || miennes.find(s => s.aEncoder && s.modifiable)
        || [...miennes].reverse().find(s => s.echue) || miennes[0] || {}).cle || null;
    etape = seance && choix === seance ? 'appel' : 'seances';
    preparerSaisie();
    afficherUE();
  }

  const seanceChoisie = () => tableau?.seances.find(s => s.cle === choix) || null;
  const inscrit = (e, d) => !(e.inscrit && e.inscrit > d) && !(e.sorti && e.sorti <= d);

  function preparerSaisie() {
    saisie = {}; modifie = false; repris = false;
    const s = seanceChoisie();
    if (!s) return;
    const marques = tableau.marques[s.cle] || {};
    for (const e of tableau.etudiants) if (marques[e.id]) saisie[e.id] = marques[e.id].v;
    const b = lireBrouillon(tableau.groupe.id, s.cle);
    if (b && !tableau.essai && s.modifiable && !s.etat) {
      for (const e of tableau.etudiants) {
        if (marques[e.id]?.role !== 'secretariat' && ['P', 'A'].includes(b[e.id])) saisie[e.id] = b[e.id];
      }
      modifie = true;
      repris = true;
    }
  }

  function badgeSeance(s) {
    if (s.etat === 'prof_absent') return '<span class="badge badge--verrou">Prof absent</span>';
    if (s.etat === 'pas_de_cours') return '<span class="badge badge--verrou">Pas de cours</span>';
    if (s.date > tableau.aujourdhui) return '<span class="badge">À venir</span>';
    if (s.encodee) return '<span class="badge badge--ok">Encodée</span>';
    if (s.retard) return '<span class="badge badge--ko">Verrouillée</span>';
    if (!s.actifs) return '<span class="badge">Aucun inscrit</span>';
    if (s.date === tableau.aujourdhui) return '<span class="badge badge--warn">Aujourd’hui</span>';
    return '<span class="badge badge--warn">À encoder</span>';
  }

  function afficherUE() {
    const g = tableau.groupe;
    const miennes = tableau.seances.filter(s => s.mienne);
    let html = '<div class="page-tete p-tete-ue"><div><div class="fil"><button type="button" class="btn btn--lien" data-action="liste">Mes listes</button> · '
      + h(g.sections.join(', ')) + ' · <span class="mono">' + h(g.code) + '</span></div><h1 class="page-titre">' + h(g.titre) + '</h1></div></div>';
    html += '<div class="p-ue" data-etape="' + etape + '"><nav class="p-seances" aria-label="Mes séances"><h2 class="section-titre">Mes séances <span class="fil num">' + miennes.length + '</span></h2><ol>';
    for (const s of miennes) {
      html += '<li><button type="button" data-action="seance" data-seance="' + h(s.cle) + '"' + (s.cle === choix ? ' aria-current="true"' : '') + '>'
        + '<span class="p-quand">' + h(jour(s.date)) + ' <span class="mono">' + h(s.debut) + '</span></span><span class="p-cours">' + h(s.nom) + '</span>' + badgeSeance(s) + '</button></li>';
    }
    html += '</ol></nav><section class="p-encodage" tabindex="-1">' + encodage() + '</section></div>';
    app.innerHTML = html;
    app.querySelector('.p-seances [aria-current]')?.scrollIntoView({block: 'nearest'});
    modeAppel();
  }

  function comptes(s) {
    const marques = tableau.marques[s.cle] || {};
    const actifs = tableau.etudiants.filter(e => inscrit(e, s.date));
    return {
      actifs, marques,
      libres: actifs.filter(e => marques[e.id]?.role !== 'secretariat'),
      p: actifs.filter(e => (saisie[e.id] || '') === 'P').length,
      a: actifs.filter(e => ['A', 'CM'].includes(saisie[e.id] || '')).length,
    };
  }

  function encodage() {
    const s = seanceChoisie();
    if (!s) return '<p class="vide">Aucune séance à votre nom dans cette UE.</p>';
    const futur = s.date > tableau.aujourdhui;
    const essai = Boolean(tableau.essai);
    const lecture = essai || futur || !s.modifiable || Boolean(s.etat);
    let html = '<div class="p-appel-tete"><button type="button" class="btn btn--lien p-retour" data-action="retour">‹ Mes séances</button>'
      + '<h2 class="section-titre">' + h(jourLong(s.date)) + ' <span class="mono">' + h(s.debut + '-' + s.fin) + '</span></h2>'
      + '<p class="p-meta">' + h(s.nom) + (s.local ? ' · local <span class="mono">' + h(s.local) + '</span>' : '') + (s.profs.length > 1 ? ' · ' + h(s.profs.join(', ')) : '') + '</p></div>';
    if (essai) html += '<p class="bandeau" role="status">Compte d’essai : consultation seulement, rien n’est enregistré.</p>';
    else if (s.etat) html += '<p class="bandeau" role="status">Le secrétariat a noté cette séance « ' + (s.etat === 'prof_absent' ? 'Prof absent' : 'Pas de cours') + ' ». Contactez-le si ce n’est pas exact.</p>';
    else if (futur) html += '<p class="bandeau" role="status">Cette séance n’a pas encore eu lieu. Vous pourrez l’encoder à partir du ' + h(jourLong(s.date)) + '.</p>';
    else if (!s.modifiable) html += '<p class="bandeau bandeau--attention" role="status">Le délai est passé (modifiable jusqu’au ' + court(s.limite) + '). Pour corriger, prévenez le secrétariat.</p>';
    if (repris && !lecture) html += '<p class="bandeau bandeau--attention p-repris" role="status">Appel repris là où vous l’aviez laissé. Pensez à l’enregistrer.</p>';
    const {actifs, marques, libres, p, a} = comptes(s);
    if (!actifs.length) return html + '<p class="vide">Aucun étudiant inscrit à cette date.</p>';
    const reste = actifs.length - p - a;
    if (!lecture) {
      html += '<div class="p-outils">' + (libres.some(e => !saisie[e.id]) ? '<button type="button" class="btn p-tous" data-action="tous">Tous présents</button><span class="p-aide">puis touchez les absents</span>' : '')
        + '<span class="p-comptes num">' + pluriel(p, 'présent') + ' · ' + pluriel(a, 'absent')
        + (reste ? ' · <b>' + reste + ' à indiquer</b>' : '') + '</span></div>';
    }
    html += '<ul class="p-eleves">';
    for (const e of tableau.etudiants) {
      const nom = '<span class="p-nom"><b>' + h(e.nom) + '</b> ' + h(e.prenom) + '</span>';
      if (!inscrit(e, s.date)) {
        html += '<li class="p-hors">' + nom + '<span class="p-note">' + (e.inscrit && e.inscrit > s.date ? 'Inscrit le ' + court(e.inscrit) : 'Sorti le ' + court(e.sorti)) + '</span></li>';
        continue;
      }
      const m = marques[e.id];
      if (m?.role === 'secretariat') {
        const lib = {P: 'Présent', A: 'Absent', CM: 'CM'}[m.v] || m.v;
        html += '<li class="p-secr">' + nom + '<span class="p-note"><span class="badge ' + (m.v === 'P' ? 'badge--ok' : 'badge--verrou') + '">' + h(lib) + '</span> secrétariat</span></li>';
        continue;
      }
      const v = saisie[e.id] || '';
      html += '<li data-eleve="' + h(e.id) + '" data-v="' + v + '">' + nom + '<span class="seg" role="radiogroup" aria-label="' + h(e.nom + ' ' + e.prenom) + '">'
        + '<button type="button" role="radio" data-v="A" data-valeur="P" aria-checked="' + (v === 'P') + '"' + (lecture ? ' disabled' : '') + '>Présent</button>'
        + '<button type="button" role="radio" data-v="NA" data-valeur="A" aria-checked="' + (v === 'A') + '"' + (lecture ? ' disabled' : '') + '>Absent</button></span></li>';
    }
    html += '</ul>';
    if (!lecture && libres.length) {
      let action;
      if (reste) action = '<button type="button" class="btn btn--primaire p-action" data-action="suivant">Encore ' + reste + ' à indiquer</button>';
      else if (modifie || !s.encodee) action = '<button type="button" class="btn btn--primaire p-action" data-action="enregistrer">Enregistrer · ' + pluriel(p, 'présent') + ', ' + pluriel(a, 'absent') + '</button>';
      else action = '<button type="button" class="btn p-action" data-action="termine">Terminé</button>';
      html += '<div class="p-pied"><span class="enregistrement" id="p-etat" aria-live="polite" data-etat="' + (modifie ? '' : s.encodee ? 'ok' : '') + '">'
        + (modifie ? 'Non enregistré' : s.encodee ? 'Liste enregistrée' : 'Pas encore encodée') + '</span>'
        + '<span class="p-limite">Modifiable jusqu’au <span class="mono">' + court(s.limite) + '</span></span>' + action + '</div>';
    }
    return html;
  }

  function rafraichirEncodage() {
    const zone = app.querySelector('.p-encodage');
    if (!zone) return;
    const focus = document.activeElement?.closest('[data-eleve]')?.dataset.eleve;
    const valeur = document.activeElement?.dataset?.valeur;
    const defile = vue.scrollTop;
    zone.innerHTML = encodage();
    vue.scrollTop = defile;   // le téléphone ne saute pas en haut à chaque toucher
    if (focus) zone.querySelector('[data-eleve="' + CSS.escape(focus) + '"] [data-valeur="' + (valeur || 'P') + '"]')?.focus({preventScroll: true});
  }

  function noter(id, v) {
    saisie[id] = v;
    modifie = true;
    try { navigator.vibrate?.(8); } catch { /* rien */ }
    ecrireBrouillon();
  }

  async function enregistrer(bouton) {
    const s = seanceChoisie();
    bouton.setAttribute('aria-busy', 'true');
    bouton.disabled = true;
    bouton.textContent = 'Enregistrement…';
    const etat = app.querySelector('#p-etat');
    if (etat) { etat.dataset.etat = ''; etat.textContent = 'Enregistrement…'; }
    try {
      const r = await api('presences/encoder', null, {groupe: tableau.groupe.id, seance: s.cle, marques: saisie});
      const g = tableau.groupe.id;
      tableau = r.tableau;
      effacerBrouillon(g, s.cle);
      preparerSaisie();
      afficherUE();
      const zone = app.querySelector('.p-encodage');
      const {p, a} = comptes(seanceChoisie());
      zone?.querySelector('.p-appel-tete')?.insertAdjacentHTML('afterend', '<p class="bandeau bandeau--ok p-fait" role="status">Liste enregistrée : ' + pluriel(p, 'présent') + ', ' + pluriel(a, 'absent') + '.</p>');
      const e2 = app.querySelector('#p-etat');
      if (e2) { e2.dataset.etat = 'ok'; e2.textContent = 'Enregistré à ' + heure(); }
      api('presences').then(d => { resume = d; majCompteur(); }).catch(() => {});
    } catch (e) {
      rafraichirEncodage();
      app.querySelector('.p-encodage .p-appel-tete')?.insertAdjacentHTML('afterend', '<div class="bandeau bandeau--erreur" role="alert">' + h(e.message) + '</div>');
      const b2 = app.querySelector('[data-action="enregistrer"]');
      if (b2) b2.textContent = 'Réessayer d’enregistrer';
      const e2 = app.querySelector('#p-etat');
      if (e2) { e2.dataset.etat = 'erreur'; e2.textContent = 'Non enregistré'; }
      app.querySelector('.bandeau--erreur')?.scrollIntoView({block: 'nearest'});
    }
  }
  addEventListener('online', () => {
    if (!modifie || !app.querySelector('.bandeau--erreur')) return;
    app.querySelector('.bandeau--erreur').textContent = 'Le réseau est revenu : vous pouvez enregistrer.';
  });

  /* ---------- actions ---------- */
  app.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const a = b.dataset.action;
    if (b.dataset.onglet) { onglet = b.dataset.onglet; afficherListe(); app.querySelector('[data-onglet="' + onglet + '"]')?.focus(); return; }
    if (b.dataset.valeur) {
      noter(b.closest('[data-eleve]').dataset.eleve, b.dataset.valeur);
      rafraichirEncodage();
      return;
    }
    if (a === 'recharger') chargerResume();
    else if (a === 'liste' || a === 'termine') { if (!modifie || abandonner()) chargerResume(); }
    else if (a === 'ue' || a === 'encoder') ouvrirUE(b.dataset.groupe, b.dataset.seance);
    else if (a === 'retour') {
      if (modifie && !abandonner()) return;
      etape = 'seances';
      quitterHistorique();
      afficherUE();
    } else if (a === 'seance') {
      if (modifie && b.dataset.seance !== choix && !abandonner()) return;
      if (b.dataset.seance !== choix) { choix = b.dataset.seance; preparerSaisie(); }
      etape = 'appel';
      afficherUE();
      vue.scrollTop = 0;
      app.querySelector('.p-encodage')?.focus();
    } else if (a === 'tous') {
      const s = seanceChoisie();
      const marques = tableau.marques[s.cle] || {};
      for (const el of tableau.etudiants) if (inscrit(el, s.date) && marques[el.id]?.role !== 'secretariat' && !saisie[el.id]) saisie[el.id] = 'P';
      modifie = true;
      try { navigator.vibrate?.(8); } catch { /* rien */ }
      ecrireBrouillon();
      rafraichirEncodage();
    } else if (a === 'suivant') {
      // « Encore N à indiquer » : amène au premier étudiant oublié.
      const ligne = [...app.querySelectorAll('[data-eleve]')].find(l => !saisie[l.dataset.eleve]);
      if (!ligne) return;
      ligne.scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
      ligne.classList.remove('p-oubli'); void ligne.offsetWidth; ligne.classList.add('p-oubli');
      ligne.querySelector('[data-valeur="P"]')?.focus({preventScroll: true});
    } else if (a === 'enregistrer') enregistrer(b);
  });

  // Quitter une liste non enregistrée : un second toucher confirme (pas de fenêtre du navigateur).
  let confirmation = 0;
  function abandonner() {
    if (Date.now() - confirmation < 4000) { modifie = false; repris = false; effacerBrouillon(tableau?.groupe?.id, seanceChoisie()?.cle); return true; }
    confirmation = Date.now();
    const zone = app.querySelector('.p-encodage');
    zone?.querySelector('.p-quitter')?.remove();
    zone?.querySelector('.p-appel-tete')?.insertAdjacentHTML('afterend', '<p class="bandeau bandeau--attention p-quitter" role="alert">Liste non enregistrée. Enregistrez-la, ou cliquez encore une fois pour l’abandonner.</p>');
    zone?.querySelector('.p-quitter')?.scrollIntoView({block: 'nearest'});
    return false;
  }

  // Clavier : P ou A sur une ligne, puis l’étudiant suivant.
  app.addEventListener('keydown', e => {
    const ligne = e.target.closest?.('[data-eleve]');
    if (!ligne || e.ctrlKey || e.altKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (k !== 'p' && k !== 'a') return;
    const b = ligne.querySelector('[data-valeur="' + k.toUpperCase() + '"]');
    if (!b || b.disabled) return;
    e.preventDefault();
    noter(ligne.dataset.eleve, k.toUpperCase());
    const suivant = ligne.nextElementSibling?.closest('[data-eleve]')?.dataset.eleve;
    rafraichirEncodage();
    app.querySelector('[data-eleve="' + CSS.escape(suivant || ligne.dataset.eleve) + '"] [data-valeur="P"]')?.focus();
  });

  /* ---------- ouverture de l’espace ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-encoder][data-seance]');
    if (b && !app.contains(b)) demande = {groupe: b.dataset.encoder, seance: b.dataset.seance};
  }, true);
  let charge = false;
  function surVue() {
    if (location.hash !== '#presences') { modeAppel(); return; }
    if (!charge || demande) { charge = true; if (demande && resume) { const d = demande; demande = null; ouvrirUE(d.groupe, d.seance); } else chargerResume(); }
    else modeAppel();
  }
  addEventListener('hashchange', surVue);
  addEventListener('beforeunload', e => { if (modifie) { ecrireBrouillon(); e.preventDefault(); } });
  surVue();
})();
