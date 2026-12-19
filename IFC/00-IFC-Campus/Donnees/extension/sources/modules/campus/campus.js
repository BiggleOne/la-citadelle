// IFC Campus : page d’arrivée (vitrine), navigation entre les espaces, et connexion Microsoft unique.
// Connexion (1.3.0) : le prof arrive, la page essaie de le reconnaître sans rien demander (compte Microsoft déjà ouvert dans
// le navigateur), sinon elle ouvre la page Microsoft en plein écran, qui revient ici. Le site vérifie ensuite le jeton comme
// avant (mêmes adresses, même contrôle du compte et de la fiche GIPS). Le compte Microsoft reste mémorisé dans le navigateur
// (localStorage, comme l’appli Horaires) pour que Mes horaires le reconnaisse. Aucune autre donnée n’est gardée.
(() => {
  'use strict';
  const corps = document.body;
  const appli = document.querySelector('#ecran-appli');
  const vitrine = document.querySelector('#ecran-vitrine');
  if (!appli) return;
  const lire = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const ecrire = (k, v) => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } };

  /* ---------- espaces ---------- */
  const vues = [...appli.querySelectorAll('.vue')].map(v => v.id.slice(4));
  function montrer(v) {
    if (!vues.includes(v)) v = 'accueil';
    appli.dataset.vue = v;
    for (const n of vues) {
      const s = document.querySelector('#vue-' + n);
      s.hidden = n !== v;
      const cadre = s.querySelector('iframe');
      if (n === v && cadre && !cadre.getAttribute('src')) cadre.src = cadre.dataset.src;
    }
    for (const a of appli.querySelectorAll('.cote-nav a, .onglets a')) {
      if (a.dataset.vue === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
  }
  function entrer(v) {
    corps.dataset.ecran = 'appli';
    appli.hidden = false;
    montrer(v);
  }
  function versVitrine() {
    if (!vitrine) return;
    corps.dataset.ecran = 'vitrine';
    vitrine.scrollTop = 0;
  }
  document.addEventListener('click', e => {
    // « Compléter » : ouvre Mes évaluations directement sur le bon groupe.
    const lien = e.target.closest('[data-adresse]');
    const cadre = lien && document.querySelector('#vue-' + lien.dataset.vue + ' iframe');
    if (cadre) cadre.src = lien.dataset.adresse;
    // Vitrine : « Entrer » et les tuiles des espaces (l’adresse prend #espace, l’appli s’ouvre dessus).
    const entree = e.target.closest('[data-entrer]');
    if (entree) entrer(entree.dataset.entrer);
    if (e.target.closest('[data-vitrine]')) { history.pushState(null, '', location.pathname + location.search); versVitrine(); }
    const masquer = e.target.closest('[data-masquer-dev]');
    if (masquer) {
      const bandeau = masquer.closest('.bandeau-dev');
      bandeau.hidden = true;
      ecrire('ifcc.dev.' + bandeau.dataset.dev, '1');   // préférence d’interface, pour la session seulement
    }
  });
  for (const b of document.querySelectorAll('.bandeau-dev')) { if (lire('ifcc.dev.' + b.dataset.dev)) b.hidden = true; }
  addEventListener('hashchange', () => {
    if (corps.dataset.ecran === 'passage') return;
    const v = location.hash.slice(1);
    if (!v && vitrine && !appli.hidden) versVitrine(); else if (vues.includes(v)) entrer(v);
  });

  // Déconnexion : le compte Microsoft mémorisé et tous les brouillons de l’onglet sont oubliés (poste partagé).
  function oublierMicrosoft(client) {
    try {
      for (const k of Object.keys(localStorage)) {
        if (k.startsWith('msal.') || (client && k.includes(client))) localStorage.removeItem(k);
      }
    } catch (e) { /* stockage indisponible : rien à oublier */ }
    try {
      for (const k of Object.keys(sessionStorage)) {
        if (k === 'ifcp-brouillon' || k.startsWith('ifcc.') || k.startsWith('ifc-evaluations-secours:')
            || k.startsWith('msal.') || (client && k.includes(client))) {
          sessionStorage.removeItem(k);
        }
      }
    } catch (e) { /* stockage indisponible */ }
  }
  for (const b of document.querySelectorAll('[data-sortir]')) {
    b.addEventListener('click', e => {
      e.preventDefault();
      oublierMicrosoft(appli.dataset.client);
      const cible = b.getAttribute('href') || appli.dataset.sortie;
      if (cible) location.assign(cible);
    });
  }

  /* ---------- vitrine : heure, apparitions, carte qui suit la souris ---------- */
  if (vitrine) {
    const horloge = vitrine.querySelector('[data-horloge]');
    const tic = () => { const d = new Date(); horloge.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    if (horloge) { tic(); setInterval(tic, 15000); }
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if ('IntersectionObserver' in window && !calme) {
      vitrine.classList.add('v-anime');
      const io = new IntersectionObserver(entrees => {
        for (const x of entrees) if (x.isIntersecting) { x.target.classList.add('v-vu'); io.unobserve(x.target); }
      }, {root: vitrine, threshold: 0.12});
      for (const n of vitrine.querySelectorAll('.v-apparait')) io.observe(n);
    }
    const carte = vitrine.querySelector('.v-carte');
    const heros = vitrine.querySelector('.v-heros');
    if (carte && heros && !calme && matchMedia('(pointer: fine) and (min-width: 901px)').matches) {
      heros.addEventListener('pointermove', e => {
        const r = heros.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        carte.style.transform = 'rotate(' + (-1.5 + x * 2) + 'deg) translate(' + (x * 8) + 'px,' + (y * 8) + 'px)';
      });
    }
  }

  // Personne connectée : vitrine d’abord, sauf si l’adresse vise déjà un espace (#horaires…).
  if (!appli.hidden) {
    ecrire('ifcc.connexion.essai', null);
    const v = location.hash.slice(1);
    if (vues.includes(v) || !vitrine) entrer(v); else montrer('accueil');
    return;
  }

  /* ---------- connexion ---------- */
  const bouton = document.querySelector('#entrer-ms');
  const etat = document.querySelector('#etat-ms');
  const horaireSeul = document.querySelector('#horaire-seul');
  if (horaireSeul) horaireSeul.addEventListener('click', () => { location.hash = 'horaires'; entrer('horaires'); });
  if (!bouton) return;
  const config = bouton.dataset;
  const ESSAI = 'ifcc.connexion.essai', REPRISE = 'ifcc.connexion.reprise';
  const boutons = [bouton, ...document.querySelectorAll('[data-connecter]')];
  class ErreurSite extends Error {}
  let client = null;

  async function envoyer(url, donnees = {}) {
    const r = await fetch(url, {
      method: 'POST', credentials: 'same-origin', referrerPolicy: 'same-origin',
      headers: {'Content-Type': 'application/json'}, body: JSON.stringify(donnees), cache: 'no-store'
    });
    const resultat = await r.json().catch(() => null);
    if (!resultat) throw new ErreurSite('Le site a refusé la demande de connexion (erreur ' + r.status + '). Prévenez la direction.');
    if (!r.ok || !resultat.success) throw new ErreurSite(resultat.data?.message || 'La connexion a échoué. Réessayez.');
    return resultat.data;
  }
  const demande = (nonce, plus) => Object.assign({nonce, scopes: ['openid', 'profile', 'email']}, plus);
  const expiree = e => e instanceof ErreurSite && /expir/i.test(e.message);

  function messageMicrosoft(e) {
    const code = e?.errorCode || '';
    if (code === 'interaction_in_progress') return 'Une connexion Microsoft était déjà en cours. Rechargez la page.';
    if (code === 'user_cancelled' || code === 'access_denied') return 'La connexion Microsoft a été annulée. Cliquez sur « Se connecter avec Microsoft » pour recommencer.';
    return 'La connexion Microsoft n’a pas abouti' + (code ? ' (' + code + ')' : '') + '. Réessayez.';
  }
  // La page passe de l’écran « On te reconnaît… » à la vitrine, avec le bouton de connexion.
  function vitrineConnexion(message) {
    corps.dataset.ecran = 'vitrine';
    if (message) etat.textContent = message;
    for (const b of boutons) b.disabled = !client;
  }
  // Une connexion interrompue (retour arrière sur la page Microsoft) laisse un verrou dans l’onglet : on le lève.
  function leverVerrou() {
    try { for (const k of Object.keys(sessionStorage)) if (k.includes('interaction.status')) sessionStorage.removeItem(k); } catch (e) { /* rien */ }
  }
  async function ouvrir(reponse) {
    etat.textContent = 'Ouverture de votre espace…';
    await envoyer(config.ouvrir, {jeton: reponse.idToken});
    client.setActiveAccount(reponse.account);
    ecrire(REPRISE, null);
    location.replace(config.page);   // la page revient avec la session : vitrine à ton nom
  }
  async function versMicrosoft(choisir) {
    const {nonce} = await envoyer(config.challenge);   // le site garde la demande 6 minutes
    ecrire(ESSAI, String(Date.now()));
    await client.loginRedirect(demande(nonce, {redirectUri: config.page, ...(choisir ? {prompt: 'select_account'} : {})}));
  }

  for (const b of boutons) {
    b.addEventListener('click', async () => {
      if (!client) return;
      for (const x of boutons) x.disabled = true;
      etat.textContent = 'Ouverture de la page Microsoft…';
      try { await versMicrosoft(true); } catch (e) { vitrineConnexion(e instanceof ErreurSite ? e.message : messageMicrosoft(e)); }
    });
  }

  (async () => {
    if (!window.msal?.PublicClientApplication) throw new Error();
    client = new window.msal.PublicClientApplication({
      auth: {clientId: config.client, authority: 'https://login.microsoftonline.com/' + config.tenant, redirectUri: config.page, navigateToLoginRequestUrl: false},
      // Demande en cours gardée dans l’onglet (sessionStorage) : elle doit survivre au passage par la page Microsoft.
      cache: {cacheLocation: 'localStorage', temporaryCacheLocation: 'sessionStorage'},
      system: {iframeHashTimeout: 8000}
    });
    await client.initialize();

    // 1. Retour de la page Microsoft
    let reponse = null, erreur = null;
    try { reponse = await client.handleRedirectPromise(); } catch (e) { erreur = e; }
    if (reponse?.idToken) {
      try { await ouvrir(reponse); return; } catch (e) {
        // Demande périmée (mot de passe tapé lentement) : un nouvel essai, la session Microsoft est maintenant ouverte.
        if (expiree(e) && !lire(REPRISE)) { ecrire(REPRISE, '1'); await versMicrosoft(false); return; }
        ecrire(REPRISE, null);
        if (horaireSeul) horaireSeul.hidden = false;
        vitrineConnexion(e.message);
        return;
      }
    }
    if (erreur) { leverVerrou(); vitrineConnexion(messageMicrosoft(erreur)); return; }
    leverVerrou();

    // Pas de reconnexion automatique juste après « Sortir », ni en boucle si la page Microsoft vient d’être quittée.
    const recent = Date.now() - Number(lire(ESSAI) || 0) < 120000;
    if (config.auto !== '1' || recent) {
      vitrineConnexion(recent && config.auto === '1' ? 'La connexion Microsoft n’a pas été terminée. Cliquez sur « Se connecter avec Microsoft » pour recommencer.' : '');
      return;
    }

    // 2. Reconnaissance silencieuse : un compte Microsoft de l’école déjà ouvert dans ce navigateur suffit.
    try {
      const {nonce} = await envoyer(config.challenge);
      await ouvrir(await client.ssoSilent(demande(nonce, {redirectUri: config.retour})));
      return;
    } catch (e) {
      if (e instanceof ErreurSite && !expiree(e)) {   // compte reconnu mais refusé par le site : message, pas de page Microsoft
        if (horaireSeul) horaireSeul.hidden = false;
        vitrineConnexion(e.message);
        return;
      }
    }

    // 3. Page Microsoft en plein écran, qui revient ici.
    await versMicrosoft(false);
  })().catch(e => {
    vitrineConnexion(e instanceof ErreurSite ? e.message : client ? messageMicrosoft(e) : 'Impossible de préparer la connexion Microsoft. Rechargez la page ou prévenez la direction.');
  });
})();
