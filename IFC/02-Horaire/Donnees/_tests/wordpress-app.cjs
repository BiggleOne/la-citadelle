// Test de l'appli enseignants dans la page WordPress (WordPress Playground local, voir README).
// La connexion Microsoft est simulée : on remplace msal-browser.min.js par un faux module.
// Usage : node _tests/wordpress-app.cjs [url] [dossier-captures]
const path = require('path'), fs = require('fs');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));

const URL_WP = process.argv[2] || 'http://127.0.0.1:9400';
const SORTIE = process.argv[3] || path.join(__dirname, '..', 'output', 'wordpress');
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(URL_WP)) { console.error('URL non locale refusée.'); process.exit(1); }
const PAGE = URL_WP + '/acces-reserve-horaires/';
const DONNEES = fs.readFileSync(path.join(__dirname, '..', '_exports', 'wordpress', 'donnees-enseignants.json'), 'utf8');
fs.mkdirSync(SORTIE, {recursive: true});

const fauxMsal = (connecte) => `window.msal = { PublicClientApplication: class {
  async initialize(){}
  getActiveAccount(){ return ${connecte} ? {username:'prof@test'} : null }
  getAllAccounts(){ return ${connecte} ? [{username:'prof@test'}] : [] }
  setActiveAccount(){}
  async acquireTokenSilent(){ return {idToken:'faux.jeton.test'} }
  async loginPopup(){ return {idToken:'faux.jeton.test', account:{username:'prof@test'}} }
  async clearCache(){}
}};`;

let ok = 0, ko = 0;
const verifier = (nom, cond, detail = '') => { cond ? ok++ : ko++; console.log(`${cond ? 'OK ' : 'ÉCHEC'}  ${nom}${!cond && detail ? '  -> ' + detail : ''}`); };

async function ouvrir(b, {connecte, servirDonnees}) {
  const ctx = await b.newContext({viewport: {width: 1400, height: 950}});
  await ctx.route('**/msal-browser.min.js', r => r.fulfill({contentType: 'text/javascript', body: fauxMsal(connecte)}));
  if (servirDonnees) await ctx.route(/rest_route=%2Fhoraires-ifc%2Fv1%2Fdonnees|rest_route=\/horaires-ifc\/v1\/donnees/,
    r => r.fulfill({contentType: 'application/json', body: DONNEES}));
  const p = await ctx.newPage();
  const erreurs = [];
  p.on('pageerror', e => erreurs.push(e.message));
  await p.goto(PAGE, {waitUntil: 'networkidle'});
  const cadre = p.frameLocator('iframe[title="Horaires IFC"]');
  return {ctx, p, cadre, erreurs};
}

(async () => {
  const b = await chromium.launch({channel: 'msedge'});

  // 1. pas encore connecté : bouton de connexion, rien d'autre
  let o = await ouvrir(b, {connecte: false, servirDonnees: false});
  await o.cadre.locator('#hifc-connexion').waitFor({state: 'visible', timeout: 15000});
  verifier('page WordPress : cadre et bouton « Se connecter avec Microsoft »', await o.cadre.locator('#hifc-connexion').isVisible());
  verifier('aucun horaire visible avant connexion', await o.cadre.locator('#app').innerHTML() === '');
  await o.p.screenshot({path: path.join(SORTIE, 'app-connexion.png')});
  await o.ctx.close();

  // 2. connecté, mais le serveur refuse le jeton (faux) : message clair
  o = await ouvrir(b, {connecte: true, servirDonnees: false});
  await o.cadre.locator('#hifc-msg').filter({hasText: /./}).waitFor({timeout: 15000});
  const msg = await o.cadre.locator('#hifc-msg').textContent();
  verifier('jeton refusé par le serveur : message affiché', msg.length > 0, msg);
  console.log('      message :', msg);
  verifier('bouton « Changer de compte » proposé', await o.cadre.locator('#hifc-autre').isVisible());
  verifier('toujours aucun horaire', await o.cadre.locator('#app').innerHTML() === '');
  await o.p.screenshot({path: path.join(SORTIE, 'app-refus.png')});
  await o.ctx.close();

  // 3. connecté et accepté : l'appli démarre
  o = await ouvrir(b, {connecte: true, servirDonnees: true});
  await o.cadre.locator('#app').filter({hasText: /./}).waitFor({timeout: 20000});
  verifier('porte de connexion retirée', await o.cadre.locator('#hifc-porte').count() === 0);
  verifier('appli affichée', (await o.cadre.locator('#app').textContent()).length > 50);
  verifier('menu Étudiants masqué', !(await o.cadre.locator('.etu-menu').isVisible()));
  verifier('bloc des absences masqué', !(await o.cadre.getByText('Profs absents aujourd').isVisible()));
  verifier('pas d’accès admin', !(await o.cadre.locator('#bAdmin').isVisible()));
  verifier('aucune erreur JavaScript', o.erreurs.length === 0, o.erreurs.join(' | '));
  await o.p.screenshot({path: path.join(SORTIE, 'app-accueil.png')});
  await o.cadre.locator('[data-menu="prof"]').click();
  await o.p.waitForTimeout(800);
  const t = await o.cadre.locator('#app').textContent();
  verifier('vue Profs avec les noms', /ABRAMOWICZ/.test(t));
  await o.p.screenshot({path: path.join(SORTIE, 'app-profs.png')});
  await o.ctx.close();

  await b.close();
  console.log(`\n${ok} OK, ${ko} échec(s)`);
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
