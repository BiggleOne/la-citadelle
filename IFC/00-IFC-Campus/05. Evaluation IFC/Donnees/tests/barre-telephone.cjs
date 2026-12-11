// Barre d’icônes sur téléphone (aperçu enseignant, données fictives) : un écran par bouton (Groupes, Étudiants, Encoder, Aide), Valider et suivant au-dessus, rien sur ordinateur.
// node tests/barre-telephone.cjs [dossier des captures]
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const D = path.join(__dirname, '..'), SORTIE = process.argv[2];
const groupes = Array.from({length:5}, (_, i) => ({id:'G' + (i + 1), titre:'Unité fictive ' + (i + 1), fin:'2027-02-12', promotions:[], avancement:{valides:i, attendues:20}}));
const navigation = {url:'https://exemple.test/evaluation-ifc/', annee:'2026-2027', groupe:'G1', direction:false, prof:'P1', annees:['2026-2027'], enseignants:[], groupes};
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport:{width:390, height:844}, hasTouch:true, isMobile:true});
  page.on('pageerror', e => console.log('ERREUR', e.message));
  await page.addInitScript(nav => { let s; Object.defineProperty(window, 'IFCServeur', {configurable:true, get:() => s,
    set:v => { s = {...v, direction:false, lectureSeule:false, navigation:nav, evaluation:'https://exemple.test/fiche', nonce:'x'}; }}); }, navigation);
  await page.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.fulfill({status:204}));
  await page.goto(pathToFileURL(path.join(D, 'apercu-enseignant.html')).href);
  await page.addScriptTag({path:path.join(D, 'data/referentiel.js')});
  await page.addScriptTag({path:path.join(D, 'data/demonstration.js')});
  await page.evaluate(() => { const d = window.IFCDemonstration; window.postMessage({type:'ifc-apercu', referentiel:window.IFCReferentiel,
    groupe:{id:'G1', etudiants:d.etudiants.slice(0, 19), comptes:d.comptes.filter(c => c.id === 'psy'), dossiers:d.dossiers}}, '*'); });
  await page.waitForSelector('.barre-app button');
  const barre = page.locator('.barre-app');
  assert.deepEqual(await barre.locator('button span').allTextContents(), ['Groupes', 'Étudiants', 'Encoder', 'Aide']);
  assert.ok(await barre.evaluate(e => Math.round(e.getBoundingClientRect().bottom) === innerHeight), 'Barre en bas de l’écran.');
  const visible = sel => page.evaluate(sel => [...document.querySelectorAll(sel)].some(e => e.getClientRects().length > 0), sel);
  // Étudiants (écran d’arrivée) : la liste seule, sans les groupes ni l’aide.
  assert.ok(await visible('.list-panel') && !(await visible('.mes-groupes')) && !(await visible('.aide-encodage')), 'Étudiants : la liste seule.');
  // L’UE ouverte reste collée en haut en défilant (Étudiants, puis Encoder).
  const contexte = () => page.locator('.contexte-ue').evaluate(e => ({haut:Math.round(e.getBoundingClientRect().top), texte:e.textContent}));
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(300);
  let ctx = await contexte();
  assert.ok(ctx.haut === 0 && ctx.texte.includes('Unité fictive 1'), 'Étudiants : l’UE reste visible en haut : ' + JSON.stringify(ctx));
  if (SORTIE) await page.screenshot({path:path.join(SORTIE, 'onglet-etudiants.png')});
  // Encoder : la fiche, Valider et suivant juste au-dessus de la barre.
  await barre.locator('[data-barre-app=encoder]').click();
  await page.waitForSelector('#evaluation');
  const actions = await page.locator('.form-actions').evaluate(e => Math.round(e.getBoundingClientRect().bottom));
  const haut = await barre.evaluate(e => Math.round(e.getBoundingClientRect().top));
  assert.ok(actions <= haut + 1, 'Valider et suivant juste au-dessus de la barre : ' + actions + ' / ' + haut);
  assert.equal(await barre.locator('[aria-current=page] span').textContent(), 'Encoder');
  // La page ne se décale pas en largeur, même si un bloc est trop large (contenu réel plus long que les données d’essai).
  await page.evaluate(() => { const p = document.createElement('div'); p.style.width = '700px'; p.textContent = 'Bloc trop large'; document.querySelector('#evaluation').prepend(p); });
  assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= document.documentElement.clientWidth), 'La page ne se décale pas à gauche ou à droite.');
  assert.equal(await page.locator('.jauge-curseur').first().evaluate(e => getComputedStyle(e).touchAction), 'pan-y', 'La jauge capte le glissement horizontal.');
  if (SORTIE) await page.screenshot({path:path.join(SORTIE, 'onglet-encoder.png')});
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(300);
  ctx = await contexte();
  assert.ok(ctx.haut === 0 && ctx.texte.includes('Unité fictive 1') && ctx.texte.includes('Mila'), 'Encoder : l’UE et l’étudiant restent visibles : ' + JSON.stringify(ctx));
  if (SORTIE) await page.screenshot({path:path.join(SORTIE, 'contexte-encoder.png')});
  // Groupes : en touchant la ligne de l’UE, les groupes seuls, ouverts.
  await page.locator('.contexte-ue').click();
  await page.waitForSelector('[data-mes-groupes]');
  assert.ok(await page.locator('[data-mes-groupes]').evaluate(e => e.open) && !(await visible('.list-panel')), 'Groupes : les groupes seuls.');
  assert.equal(await page.evaluate(() => scrollY), 0);
  if (SORTIE) await page.screenshot({path:path.join(SORTIE, 'onglet-groupes.png')});
  // Aide : l’aide seule, déjà ouverte.
  await barre.locator('[data-barre-app=aide]').click();
  assert.ok(await visible('.aide-onglet') && !(await visible('.mes-groupes')) && !(await visible('.list-panel')), 'Aide : l’aide seule.');
  if (SORTIE) await page.screenshot({path:path.join(SORTIE, 'onglet-aide.png')});
  await barre.locator('[data-barre-app=etudiants]').click();
  assert.ok(await visible('.list-panel'), 'Retour à la liste.');
  await page.setViewportSize({width:1366, height:800});
  await page.waitForTimeout(300);
  assert.equal(await barre.evaluate(e => getComputedStyle(e).display), 'none', 'Pas de barre sur ordinateur.');
  assert.equal(await page.locator('.contexte-ue:visible').count(), 0, 'Pas de ligne d’UE sur ordinateur.');
  assert.ok(!(await visible('.aide-onglet')), 'Sur ordinateur, l’aide reste repliable dans la liste.');
  console.log('Barre d’icônes validée.');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
