// Page publique « Horaires des sections » : aucune connexion, aucun nom de prof, sections seulement, charte d'Ixelles.
// Serveur simulé avec _exports/wordpress/donnees-public.json (même règle que l'extension). Usage : node _tests/page-publique.cjs
const path = require('path'), fs = require('fs');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const RACINE = path.join(__dirname, '..'), SORTIE = path.join(RACINE, 'output', 'public');
fs.mkdirSync(SORTIE, {recursive: true});
const PUB = fs.readFileSync(path.join(RACINE, '_exports/wordpress/donnees-public.json'), 'utf8');
const ENS = JSON.parse(fs.readFileSync(path.join(RACINE, '_exports/wordpress/donnees-enseignants.json'), 'utf8'));
const NOMS = [...new Set(ENS.profs.map(p => p.nom.split(/\s+/)[0].toUpperCase().replace(/\.$/, '')).filter(n => n.length > 2 && n !== 'XXX'))];
const contientNom = txt => { const T = txt.toUpperCase(); return NOMS.filter(n => new RegExp('(^|[^A-ZÀ-Ü])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-ZÀ-Ü]|$)').test(T)); };
let ok = 0, ko = 0;
const verifier = (nom, cond, detail = '') => { cond ? ok++ : ko++; console.log(`${cond ? 'OK ' : 'ÉCHEC'}  ${nom}${!cond && detail ? '  -> ' + detail : ''}`); };

async function page(b, vp) {
  const c = await b.newContext(vp);
  const html = fs.readFileSync(path.join(RACINE, '_wordpress/horaires-ifc/app/public.html'), 'utf8');
  const appels = [];
  await c.route('https://test.local/**', r => {
    const u = r.request().url(); appels.push(u);
    if (u.endsWith('/app/public.html')) return r.fulfill({contentType: 'text/html', body: html});
    if (u.includes('horaires-ifc/v1/public')) return r.fulfill({contentType: 'application/json', body: PUB});
    return r.fulfill({status: 404, body: ''});
  });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(e.message));
  await p.goto('https://test.local/wp-content/plugins/horaires-ifc/app/public.html', {waitUntil: 'networkidle'}); await p.waitForTimeout(600);
  return {c, p, err, appels};
}

(async () => {
  verifier('données publiques : aucun nom de prof', contientNom(PUB).length === 0, contientNom(PUB).join(', '));
  const D = JSON.parse(PUB);
  verifier('données publiques : ni profs, ni changements, ni absences', D.profs.length === 0 && D.changements.length === 0 && D.absences.length === 0);
  verifier('données publiques : locaux présents sur les séances', D.seances.filter(s => s.local).length > 3000);

  const b = await chromium.launch({channel: 'msedge'});
  // ordinateur
  let o = await page(b, {viewport: {width: 1400, height: 900}});
  verifier('aucune connexion demandée', !o.appels.some(u => /config|donnees|msal/.test(u)), o.appels.join(' '));
  verifier('s’ouvre sur la liste des sections', /Sections/.test(await o.p.textContent('#app')) && await o.p.locator('#app .cartes > *').count() > 10);
  const menus = await o.p.locator('#menu [data-menu]').evaluateAll(l => l.map(x => x.dataset.menu));
  verifier('menu : Sections seulement', menus.join() === 'section', menus.join());
  verifier('couleur Ixelles (teal) appliquée', await o.p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().toUpperCase()) === '#00928E');
  await o.p.screenshot({path: path.join(SORTIE, '1-sections-ordinateur.png')});
  await o.p.locator('#app .cartes > *').first().click(); await o.p.waitForTimeout(500);
  verifier('horaire d’une section avec les locaux', /local \d/i.test(await o.p.textContent('#app')));
  verifier('aucun nom de prof à l’écran (section)', contientNom(await o.p.textContent('body')).length === 0, contientNom(await o.p.textContent('body')).join(', '));
  await o.p.screenshot({path: path.join(SORTIE, '2-section-ordinateur.png')});
  await o.p.fill('#q', 'varsia'); await o.p.waitForTimeout(300);
  verifier('recherche : aucun prof trouvé', await o.p.locator('#res .item').count() === 0 && await o.p.locator('#res .rien').count() === 1, await o.p.locator('#res').textContent());
  await o.p.fill('#q', '110'); await o.p.waitForTimeout(300);
  verifier('recherche : pas de local', !/Local 110/.test(await o.p.locator('#res').textContent()));
  await o.p.fill('#q', '');
  for (const v of ['annee', 'parcours']) {
    const bt = o.p.locator(`[data-vue="${v}"]`).first();
    if (await bt.count()) { await bt.click(); await o.p.waitForTimeout(500);
      verifier(`aucun nom de prof à l’écran (vue ${v})`, contientNom(await o.p.textContent('body')).length === 0, contientNom(await o.p.textContent('body')).join(', ')); }
  }
  verifier('aucune erreur JavaScript (ordinateur)', o.err.length === 0, o.err.join(' | '));
  await o.c.close();

  // téléphone
  o = await page(b, {viewport: {width: 390, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
  await o.p.screenshot({path: path.join(SORTIE, '3-sections-telephone.png')});
  await o.p.locator('#app .cartes > *').nth(2).click(); await o.p.waitForTimeout(500);
  const large = await o.p.evaluate(() => { let m = 0; for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width && r.height) m = Math.max(m, Math.round(r.right)); } return m; });
  verifier('téléphone : rien ne déborde', large <= 390, large);
  verifier('téléphone : un jour à la fois', await o.p.locator('.grille thead th.jc:visible').count() === 1);
  verifier('téléphone : lien « Site de l’IFC »', await o.p.isVisible('.site-retour'));
  await o.p.screenshot({path: path.join(SORTIE, '4-section-telephone.png')});
  verifier('aucune erreur JavaScript (téléphone)', o.err.length === 0, o.err.join(' | '));
  await b.close();
  console.log(`\n${ok} OK, ${ko} échec(s)`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
