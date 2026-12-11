// Grille au volume maximal (25 critères en 5 acquis, 7 degrés de maîtrise), données fictives, sur la maquette enseignant.
// Vérifie : grille du groupe sans défilement horizontal en 1366 px, bascule sur la fiche quand ça ne tient plus,
// fiche par acquis sur téléphone. Lancer : node Donnees/tests/grille-longue.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.IFC_PLAYWRIGHT ||
  path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));

const DONNEES = path.resolve(__dirname, '..');
const box = {window:{}};
vm.runInNewContext(fs.readFileSync(path.join(DONNEES, 'data/referentiel.js'), 'utf8'), box);
const ref = box.window.IFCReferentiel;
ref.acquis = [1,2,3,4,5].map(i => ({id:'AA' + i, titre:'Acquis fictif ' + i, texte:'Texte fictif.', points:[]})).concat(ref.acquis);
ref.criteres = Array.from({length:25}, (_, i) => ({id:'C' + (i + 1), acquis:'AA' + Math.ceil((i + 1) / 5), cours:'com',
  texte:'Critère fictif numéro ' + (i + 1) + ' pour une grille longue.', requis:true})).concat(ref.criteres.filter(c => c.cours !== 'com'));
ref.dimensions = ['Degré 1','Degré 2','Degré 3','Degré 4','Degré 5','Degré 6','Degré 7'];
ref.ponderations = [10,5,10,5,10,5,5];
const source = 'window.IFCReferentiel = ' + JSON.stringify(ref) + ';';

(async () => {
  const browser = await chromium.launch();
  const ouvrir = async largeur => {
    const page = await browser.newPage({viewport:{width:largeur, height:800}});
    const erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    await page.route('**/data/referentiel.js', r => r.fulfill({contentType:'text/javascript', body:source}));
    await page.goto(pathToFileURL(path.join(DONNEES, 'Maquette.html')).href);
    await page.locator('#profile').selectOption('com');
    return {page, erreurs};
  };
  const debordement = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  try {
    // 1366 px : la grille du groupe tient, 25 colonnes, sans défilement latéral.
    let {page, erreurs} = await ouvrir(1366);
    await page.waitForSelector('.grille-groupe');
    assert.equal(await page.locator('.grille-groupe th.code').count(), 25);
    assert.equal(await page.locator('.grille-groupe th.aa').count(), 5);
    assert.equal(await debordement(page), 0);
    assert.equal(await page.locator('.encodage-grille').evaluate(e => e.scrollWidth - e.clientWidth), 0, 'Pas de défilement horizontal de la grille.');
    assert.equal(await page.locator('.encodage-panneau .dimension').count(), 7, 'Les sept degrés sont dans le panneau.');
    assert.equal(await page.locator('.encodage-panneau [name="point-1"]').getAttribute('max'), '5', 'Chaque degré garde son maximum.');
    // Portable à 100 % (1366 × 640 utiles) : un seul défilement, celui de la page ; la barre et les en-têtes restent collés en haut.
    await page.setViewportSize({width:1366, height:640});
    await page.locator('.aide-encodage summary').click();
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(300);
    assert.equal(await page.locator('.encodage-tete').evaluate(e => Math.round(e.getBoundingClientRect().top)), 0, 'La barre reste collée en haut.');
    assert.ok(await page.locator('.encodage-tete').evaluate(e => e.getBoundingClientRect().height <= 110), 'La barre collée reste fine, même avec l’aide ouverte.');
    assert.ok(await page.locator('.grille-groupe thead th.code').first().evaluate(e => e.getBoundingClientRect().top > 0 && e.getBoundingClientRect().bottom < 300), 'Les en-têtes de colonnes restent visibles.');
    assert.ok(await page.locator('.encodage-panneau .form-actions').evaluate(e => e.getBoundingClientRect().bottom <= innerHeight), 'Valider et suivant reste visible.');
    assert.equal(await page.locator('.encodage-grille').evaluate(e => getComputedStyle(e).overflowY), 'visible', 'Pas de défilement propre à la grille.');
    assert.deepEqual(erreurs, []);
    await page.close();
    // 1100 px : la grille ne tient plus, la page reprend la fiche par élève.
    ({page, erreurs} = await ouvrir(1100));
    assert.equal(await page.locator('.grille-groupe').count(), 0);
    assert.equal(await page.locator('.continuer button').isVisible(), true);
    assert.equal(await debordement(page), 0);
    await page.close();
    // Téléphone : fiche rangée par acquis, compteur par acquis, accès à la première case vide.
    ({page, erreurs} = await ouvrir(390));
    await page.locator('.continuer button').click();
    assert.equal(await page.locator('.bloc-aa').count(), 5);
    await page.locator('[data-case-vide]').click();
    assert.equal(await page.evaluate(() => document.activeElement?.name?.startsWith('etat-')), true, 'Le focus va sur la première case vide.');
    const premier = page.locator('.bloc-aa').first();
    for (const q of await premier.locator('.question').all()) await q.locator('label.A').click();
    assert.match(await premier.locator('[data-compte-aa]').textContent(), /5\/5 · tout A/);
    assert.equal(await debordement(page), 0);
    assert.deepEqual(erreurs, []);
    console.log('Grille longue validée : 25 critères et 7 degrés en 1366 px (barre et en-têtes collés en défilant, 640 px de haut), fiche en 1100 px, fiche par acquis sur téléphone.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
