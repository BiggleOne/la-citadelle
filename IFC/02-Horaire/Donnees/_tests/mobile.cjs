// Appli des enseignants sur téléphone (390 x 844) : captures + contrôles (pas de débordement, un jour à la fois, Mon horaire).
// Connexion et serveur simulés. Usage : node _tests/mobile.cjs
const path = require('path'), fs = require('fs');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const RACINE = path.join(__dirname, '..'), SORTIE = path.join(RACINE, 'output', 'mobile');
fs.mkdirSync(SORTIE, {recursive: true});
const MSAL = "window.msal={PublicClientApplication:class{async initialize(){}getActiveAccount(){return {}}getAllAccounts(){return[{}]}setActiveAccount(){}async acquireTokenSilent(){return{idToken:'x'}}}}";
let ok = 0, ko = 0;
const verifier = (nom, cond, detail = '') => { cond ? ok++ : ko++; console.log(`${cond ? 'OK ' : 'ÉCHEC'}  ${nom}${!cond && detail ? '  -> ' + detail : ''}`); };

(async () => {
  const b = await chromium.launch({channel: 'msedge'});
  const c = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
  const html = fs.readFileSync(path.join(RACINE, '_wordpress/horaires-ifc/app/index.html'), 'utf8');
  await c.route('https://test.local/app/index.html', r => r.fulfill({contentType: 'text/html', body: html}));
  await c.route('https://test.local/app/msal-browser.min.js', r => r.fulfill({contentType: 'text/javascript', body: MSAL}));
  await c.route(/horaires-ifc\/v1\/config/, r => r.fulfill({contentType: 'application/json', body: '{"tenant":"t","client":"c"}'}));
  await c.route(/horaires-ifc\/v1\/donnees/, r => r.fulfill({contentType: 'application/json', body: fs.readFileSync(path.join(RACINE, '_exports/wordpress/donnees-enseignants.json'), 'utf8')}));
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(e.message));
  // largeur réelle : le bord droit le plus à droite parmi les éléments visibles (un débordement masqué compte aussi)
  const largeur = () => p.evaluate(() => { let m = document.documentElement.scrollWidth;
    for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width && r.height && getComputedStyle(e).visibility !== 'hidden') m = Math.max(m, Math.round(r.right)); }
    return m; });
  const shot = n => p.screenshot({path: path.join(SORTIE, n + '.png')});
  await p.goto('https://test.local/app/index.html', {waitUntil: 'networkidle'}); await p.waitForTimeout(600);

  verifier('accueil : carte « Bienvenue »', await p.isVisible('#moiChoix'));
  verifier('accueil : rien ne déborde', await largeur() <= 390, await largeur());
  verifier('menu en bas de l’écran', (await p.locator('#menu').boundingBox()).y > 700);
  await shot('1-accueil');
  for (const [m, n] of [['section', '2-sections'], ['prof', '3-profs'], ['local', '4-locaux']]) {
    await p.click(`#menu [data-menu="${m}"]`); await p.waitForTimeout(500);
    verifier(`${n} : rien ne déborde`, await largeur() <= 390, await largeur());
    await shot(n);
  }
  verifier('locaux : liste du jour', await p.isVisible('.loc-mobile') && !(await p.isVisible('table.locaux')));

  await p.click('#bMoi'); await p.waitForTimeout(300);
  const nom = await p.locator('#moiChoix option').nth(3).textContent();
  await p.selectOption('#moiChoix', nom); await p.click('[data-moi="ok"]'); await p.waitForTimeout(600);
  verifier('« Voir mon horaire » ouvre la fiche du prof', (await p.textContent('#app')).includes(nom), nom);
  verifier('un seul jour affiché', await p.locator('.grille thead th.jc:visible').count() === 1, await p.locator('.grille thead th.jc:visible').count());
  verifier('fiche du prof : rien ne déborde', await largeur() <= 390, await largeur());
  await shot('5-mon-horaire');
  await p.click('.mjours [data-mjour="2"]'); await p.waitForTimeout(300);
  verifier('onglet Mercredi', /Mercredi/.test(await p.locator('.grille thead th.jc:visible').textContent()));

  await p.reload({waitUntil: 'networkidle'}); await p.waitForTimeout(600);
  verifier('au retour, l’appli s’ouvre sur « Mon horaire »', (await p.textContent('#app')).includes(nom) && await p.locator('#bMoi.actif').count() === 1);

  await c.close();
  // ordinateur : grille complète inchangée
  const d = await b.newContext({viewport: {width: 1400, height: 900}});
  for (const [u, f] of [['index.html', html]]) await d.route('https://test.local/app/' + u, r => r.fulfill({contentType: 'text/html', body: f}));
  await d.route('https://test.local/app/msal-browser.min.js', r => r.fulfill({contentType: 'text/javascript', body: MSAL}));
  await d.route(/horaires-ifc\/v1\/config/, r => r.fulfill({contentType: 'application/json', body: '{"tenant":"t","client":"c"}'}));
  await d.route(/horaires-ifc\/v1\/donnees/, r => r.fulfill({contentType: 'application/json', body: fs.readFileSync(path.join(RACINE, '_exports/wordpress/donnees-enseignants.json'), 'utf8')}));
  const q = await d.newPage(); await q.goto('https://test.local/app/index.html', {waitUntil: 'networkidle'}); await q.waitForTimeout(500);
  await q.click('#menu [data-menu="section"]'); await q.waitForTimeout(300); await q.locator('#app .cartes > *').first().click(); await q.waitForTimeout(500);
  verifier('ordinateur : 5 jours affichés', await q.locator('.grille thead th.jc:visible').count() === 5);
  verifier('ordinateur : onglets de jours cachés', !(await q.isVisible('.mjours')));
  await q.screenshot({path: path.join(SORTIE, '6-ordinateur-section.png')});
  await b.close();
  verifier('aucune erreur JavaScript', err.length === 0, err.join(' | '));
  console.log(`\n${ok} OK, ${ko} échec(s)`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
