// Bouton « Publier pour les profs » (Données, mode admin). Le site WordPress est simulé : rien ne part sur Internet.
// Usage : node _tests/publier-profs.cjs [app/index.html]
const path = require('path'), {pathToFileURL} = require('url'), zlib = require('zlib');
let morceaux = [], tailles = [], etat_ok = false;
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));

const SITE = 'https://site-test.invalid';
const CLE = 'a'.repeat(64);
let ok = 0, ko = 0;
const verifier = (nom, cond, detail = '') => { cond ? ok++ : ko++; console.log(`${cond ? 'OK ' : 'ÉCHEC'}  ${nom}${!cond && detail ? '  -> ' + detail : ''}`); };

(async () => {
  const nav = await chromium.launch({channel: 'msedge'});
  const p = await nav.newPage({viewport: {width: 1440, height: 900}});
  const err = []; p.on('pageerror', e => err.push(e.message));
  let recu = null, reponse = {status: 200, body: {ok: true, seances: 0}};
  await p.route(SITE + '/**', async r => {
    const c = JSON.parse(r.request().postData());
    tailles.push(r.request().postData().length);
    morceaux[c.partie] = c.gzip;
    if (morceaux.filter(Boolean).length < c.total) return r.fulfill({status: 200, contentType: 'application/json', headers: {'Access-Control-Allow-Origin': '*'}, body: JSON.stringify({ok: true, partiel: true})});
    const donnees = JSON.parse(zlib.gunzipSync(Buffer.from(morceaux.join(''), 'base64')).toString('utf8'));
    morceaux = [];
    recu = {url: r.request().url(), type: r.request().headers()['content-type'], corps: {cle: c.cle, donnees}};
    reponse.body.seances = donnees.seances.length;
    await r.fulfill({status: reponse.status, contentType: 'application/json', headers: {'Access-Control-Allow-Origin': '*'}, body: JSON.stringify(reponse.body)});
  });
  await p.goto(pathToFileURL(path.join(__dirname, '..', process.argv[2] || 'app/index.html')).href);
  await p.click('#bAdmin'); await p.fill('#mdp', 'IFC2026'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  await p.click('#menu [data-menu="donnees"]'); await p.waitForTimeout(300);
  verifier('bouton visible dans Données', await p.isVisible('[data-publier-profs]'));

  // reproduit le bug du 13/10 : ouvrir puis fermer « Encoder des cours » laissait un écouteur qui rouvrait ce formulaire
  await p.click('[data-menu="donnees"]').catch(() => {});
  if (await p.isVisible('#bEncoder')) { await p.evaluate(() => { etat.encodage = true; ouvrirAjout(null, null); }); await p.waitForTimeout(300); await p.evaluate(() => fermer()); etat_ok = true; }
  await p.click('[data-publier-profs]');
  await p.fill('#pSite', 'https://exemple.invalid'); await p.click('#pCle'); await p.waitForTimeout(300);
  verifier('quitter le champ adresse ne rouvre pas « Encoder des cours »', await p.isVisible('#pCle') && await p.isVisible('#pSite'));
  await p.fill('#pSite', 'pas une adresse'); await p.fill('#pCle', CLE); await p.click('#pOk');
  verifier('adresse invalide refusée avant envoi', recu === null && /invalide/.test(await p.textContent('#pInfo')));
  await p.fill('#pSite', SITE + '/'); await p.fill('#pCle', 'courte'); await p.click('#pOk');
  verifier('clé invalide refusée avant envoi', recu === null && /64/.test(await p.textContent('#pInfo')));

  await p.fill('#pCle', CLE); await p.click('#pOk'); await p.waitForTimeout(600);
  verifier('envoi à la bonne adresse', recu && recu.url === SITE + '/?rest_route=/horaires-ifc/v1/publier', recu && recu.url);
  verifier('envoi en text/plain (pas de requête préalable)', recu && /text\/plain/.test(recu.type));
  const d = recu.corps.donnees;
  verifier('clé transmise', recu.corps.cle === CLE);
  verifier('ni absences ni élèves', d.absences.length === 0 && !d.etudiants && !(d.changements || []).some(c => /^Absence/.test(c.quoi)));
  verifier('ni journal, ni paramètres, ni mot de passe, ni disponibilités', !d.journal && !d.parametres && !JSON.stringify(d).includes('"mdp"') && d.profs.every(x => Object.keys(x).join() === 'nom'));
  verifier('ni notes de séances', d.seances.every(s => !('note' in s)));
  verifier('horaire complet envoyé', d.seances.length > 1000 && d.sections.length > 0);
  verifier('chaque envoi sous la limite du pare-feu (100 Ko)', tailles.length > 0 && Math.max(...tailles) < 100000, tailles.join(', '));
  verifier('message de réussite', /Publié pour les profs/.test(await p.textContent('#toast')));

  reponse = {status: 403, body: {ok: false, erreur: 'Clé de publication refusée.'}};
  await p.click('[data-publier-profs]'); await p.fill('#pSite', SITE); await p.fill('#pCle', CLE); await p.click('#pOk'); await p.waitForTimeout(600);
  verifier('refus du site affiché clairement', /Clé de publication refusée/.test(await p.textContent('#pInfo')));
  await p.screenshot({path: path.join(__dirname, '..', 'output', 'wordpress', 'publier-profs-refus.png')});

  verifier('aucune erreur JavaScript', err.length === 0, err.join(' | '));
  await nav.close();
  console.log(`\n${ok} OK, ${ko} échec(s)`);
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
