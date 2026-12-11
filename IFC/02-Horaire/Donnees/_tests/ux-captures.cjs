// Captures de comparaison (profs + public, ordinateur, téléphone, PDF). Usage : node _tests/ux-captures.cjs avant|apres
const path = require('path'), fs = require('fs');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const RACINE = path.join(__dirname, '..'), SORTIE = path.join(RACINE, 'output', 'ux', process.argv[2] || 'apres');
fs.mkdirSync(SORTIE, {recursive: true});
const MSAL = "window.msal={PublicClientApplication:class{async initialize(){}getActiveAccount(){return {}}getAllAccounts(){return[{}]}setActiveAccount(){}async acquireTokenSilent(){return{idToken:'x'}}}}";
const SEMAINE = '2026-10-12';
async function ouvrir(b, page, vp) {
  const c = await b.newContext(vp);
  await c.addInitScript(() => { try { localStorage.setItem('horaires-ifc-moi-passe', '1'); } catch (e) {} });
  const html = fs.readFileSync(path.join(RACINE, '_wordpress/horaires-ifc/app', page), 'utf8');
  await c.route('https://test.local/**', r => { const u = r.request().url();
    if (u.endsWith('/app/' + page)) return r.fulfill({contentType: 'text/html', body: html});
    if (u.endsWith('msal-browser.min.js')) return r.fulfill({contentType: 'text/javascript', body: MSAL});
    if (u.includes('v1/config')) return r.fulfill({contentType: 'application/json', body: '{"tenant":"t","client":"c"}'});
    if (u.includes('v1/donnees')) return r.fulfill({contentType: 'application/json', body: fs.readFileSync(path.join(RACINE, '_exports/wordpress/donnees-enseignants.json'), 'utf8')});
    if (u.includes('v1/public')) return r.fulfill({contentType: 'application/json', body: fs.readFileSync(path.join(RACINE, '_exports/wordpress/donnees-public.json'), 'utf8')});
    return r.continue(); });
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(e.message));
  await p.goto('https://test.local/app/' + page, {waitUntil: 'networkidle'}); await p.waitForTimeout(700);
  return {c, p, err};
}
const sec = async p => { await p.evaluate(s => { const S = DONNEES.sections.find(x => x.id === 'Educ 1A') || DONNEES.sections[0]; ouvrir('section', S.id, s); }, SEMAINE); await p.waitForTimeout(500); };
(async () => {
  const b = await chromium.launch({channel: 'msedge'});
  for (const [page, n] of [['index.html', 'profs'], ['public.html', 'public']]) {
    let o = await ouvrir(b, page, {viewport: {width: 1440, height: 900}});
    await o.p.screenshot({path: path.join(SORTIE, n + '-1-accueil.png')});
    if (n === 'public') { await o.p.evaluate(() => { etat.page = 'liste'; etat.liste = 'section'; rendre(); }); await o.p.waitForTimeout(300); }
    await sec(o.p); await o.p.screenshot({path: path.join(SORTIE, n + '-2-semaine.png'), fullPage: true});
    await o.p.emulateMedia({media: 'print'}); console.log(n, await o.p.evaluate(() => { const e = document.querySelector('.imp-tete'); return e ? getComputedStyle(e).display + ' ' + getComputedStyle(e).color + ' ' + e.getBoundingClientRect().top : 'absent'; })); await o.p.pdf({path: path.join(SORTIE, n + '-semaine.pdf'), format: 'A4', landscape: true, printBackground: true}); await o.p.emulateMedia({media: 'screen'});
    await o.p.click('[data-vue="annee"]'); await o.p.waitForTimeout(400); await o.p.screenshot({path: path.join(SORTIE, n + '-3-annee.png')});
    await o.p.click('[data-vue="semaine"]').catch(() => {});
    if (o.err.length) console.log(n, 'ERREURS', o.err);
    await o.c.close();
    o = await ouvrir(b, page, {viewport: {width: 390, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
    if (n === 'public') await o.p.screenshot({path: path.join(SORTIE, n + '-4-tel-liste.png')});
    await sec(o.p); await o.p.screenshot({path: path.join(SORTIE, n + '-5-tel-semaine.png')});
    await o.c.close();
  }
  await b.close(); console.log('captures dans', SORTIE);
})().catch(e => { console.error(e); process.exit(1); });
