(() => {
  'use strict';
  const bouton = document.querySelector('#entrer-ms');
  const etat = document.querySelector('#etat-ms');
  const config = bouton.dataset;
  // Le site garde une demande 6 minutes : on la renouvelle avant.
  const VALIDITE = 4 * 60000;
  let client;
  let challenge = '';
  let recueLe = 0;
  let preparation = null;
  let enCours = false;
  let relance = 0;

  async function envoyer(url, donnees = {}) {
    const r = await fetch(url,{
      method:'POST',credentials:'same-origin',
      // Le site refuse les envois vers wp-admin sans page d’origine : on l’indique, au site seulement.
      referrerPolicy:'same-origin',
      headers:{'Content-Type':'application/json'},body:JSON.stringify(donnees),cache:'no-store'
    });
    const resultat = await r.json().catch(() => null);
    if (!resultat) throw new Error('Le site a refusé la demande de connexion (erreur ' + r.status + '). Préviens la direction.');
    if (!r.ok || !resultat.success) throw new Error(resultat.data?.message || 'La connexion a échoué. Réessaie.');
    return resultat.data;
  }
  function preparer() {
    if (!preparation) {
      preparation = envoyer(config.challenge)
        .then(reponse => { challenge = reponse.nonce; recueLe = Date.now(); })
        .finally(() => { preparation = null; });
    }
    return preparation;
  }
  function pret() {
    return Boolean(challenge) && Date.now() - recueLe < VALIDITE;
  }
  // Prépare la demande à l’avance : la fenêtre Microsoft doit s’ouvrir tout de suite
  // au clic, sinon certains navigateurs la bloquent.
  async function rearmer(message) {
    bouton.disabled = true;
    try {
      await preparer();
    } catch (e) {
      message = e.message || 'Impossible de préparer la connexion. Recharge la page.';
    }
    if (message !== undefined) etat.textContent = message;
    bouton.disabled = false;
  }
  function messageMicrosoft(e, duree) {
    const code = e?.errorCode || '';
    if (code === 'popup_window_error' || code === 'empty_window_error') {
      return 'Le navigateur a bloqué la fenêtre Microsoft. Autorise les fenêtres surgissantes pour ce site, puis réessaie.';
    }
    if (code === 'user_cancelled' && duree < 4000) {
      return 'Le navigateur a perdu le lien avec la fenêtre Microsoft. Ferme-la, puis réessaie. Si cela recommence, ouvre la page dans Edge ou Chrome.';
    }
    if (code === 'user_cancelled') return 'La fenêtre Microsoft a été fermée avant la fin. Réessaie.';
    if (code === 'interaction_in_progress') return 'Une autre connexion Microsoft est encore ouverte. Ferme ses fenêtres, recharge la page et réessaie.';
    return 'La connexion Microsoft n’a pas abouti' + (code ? ' (' + code + ')' : '') + '. Réessaie.';
  }

  bouton.addEventListener('click',async ()=>{
    if (!client) return;
    // Une fenêtre Microsoft reste ouverte sans revenir : on repart d’une page neuve.
    if (enCours) { window.location.reload(); return; }
    if (!pret()) { rearmer('C’est prêt : clique de nouveau sur « Se connecter avec Microsoft ».'); return; }
    const nonce = challenge;
    challenge = '';
    enCours = true;
    bouton.disabled = true;
    etat.textContent = 'Termine la connexion dans la fenêtre Microsoft qui vient de s’ouvrir.';
    const ouverture = Date.now();
    relance = window.setTimeout(() => {
      etat.textContent = 'La fenêtre Microsoft reste sur « Connexion en cours… » ? Ferme-la et clique ici pour recommencer.';
      bouton.disabled = false;
    }, 20000);
    let reponse;
    try {
      reponse = await client.loginPopup({nonce,scopes:['openid','profile','email'],prompt:'select_account'});
    } catch (e) {
      window.clearTimeout(relance);
      enCours = false;
      // Le site n’a pas encore utilisé cette demande : elle reste valable.
      challenge = nonce;
      etat.textContent = messageMicrosoft(e, Date.now() - ouverture);
      bouton.disabled = false;
      return;
    }
    window.clearTimeout(relance);
    bouton.disabled = true;
    etat.textContent = 'Ouverture de ton espace…';
    try {
      const session = await envoyer(config.ouvrir,{jeton:reponse.idToken});
      window.location.assign(session.destination);
    } catch (e) {
      enCours = false;
      rearmer(e.message);
    }
  });

  // Renouvelle la demande quand la page est restée ouverte longtemps.
  function entretenir() {
    if (client && !enCours && !preparation && !pret()) rearmer();
  }
  window.setInterval(entretenir, 30000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') entretenir(); });
  window.addEventListener('pageshow', entretenir);

  (async ()=>{
    if (!window.msal?.PublicClientApplication) throw new Error();
    client = new window.msal.PublicClientApplication({
      auth:{clientId:config.client,authority:'https://login.microsoftonline.com/'+config.tenant,redirectUri:config.retour},
      // Verrou de connexion en mémoire : un essai interrompu ne bloque plus l’essai suivant après un rechargement.
      cache:{cacheLocation:'memoryStorage',temporaryCacheLocation:'memoryStorage'}
    });
    await client.initialize();
    await preparer();
    etat.textContent = '';
    bouton.disabled = false;
  })().catch(e=>{
    etat.textContent = client && e?.message ? e.message
      : 'Impossible de préparer Microsoft. Recharge la page ou contacte la direction.';
  });
})();
