// Essai d’encodage : « Voir comme un professeur » (et compte d’essai) permet d’encoder à l’écran, rien ne part au site.
// Données fictives (aperçu enseignant). Lancer : node Donnees/tests/essai-encodage.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.IFC_PLAYWRIGHT ||
  path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const D = path.resolve(__dirname, '..');
const navigation = {url:'https://exemple.test/evaluation-ifc/', annee:'2026-2027', groupe:'G1', direction:true, prof:'P1', annees:['2026-2027'],
  enseignants:[{id:'P1', nom:'Essai Professeur'}], groupes:[{id:'G1', titre:'UE d’essai', fin:'2027-02-12', promotions:[]}]};
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport:{width:1366, height:900}});
  const envois = [];
  page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) envois.push(r.method() + ' ' + r.url()); });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  await page.addInitScript(nav => {
    let s;
    Object.defineProperty(window, 'IFCServeur', {configurable:true, get:() => s,
      set:v => { s = {...v, direction:false, lectureSeule:true, navigation:nav, evaluation:'https://exemple.test/fiche', nonce:'x'}; }});
  }, navigation);
  await page.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.fulfill({status:204}));
  await page.goto(pathToFileURL(path.join(D, 'apercu-enseignant.html')).href);
  await page.addScriptTag({path:path.join(D, 'data/referentiel.js')});
  await page.addScriptTag({path:path.join(D, 'data/demonstration.js')});
  await page.evaluate(() => {
    const d = window.IFCDemonstration;
    window.postMessage({type:'ifc-apercu', referentiel:window.IFCReferentiel,
      groupe:{id:'G1', etudiants:d.etudiants, comptes:d.comptes.filter(c => c.id === 'psy'), dossiers:d.dossiers}}, '*');
  });
  await page.waitForSelector('.grille-groupe');
  assert.match(await page.locator('.lecture-seule').textContent(), /Essai : rien n’est enregistré\..*Essai Professeur/);
  const ligne = page.locator('.grille-groupe tr[aria-current]');
  const cases = ligne.locator('.cellule[data-cellule]');
  assert.equal(await cases.evaluateAll(b => b.filter(x => x.getAttribute('aria-disabled') !== 'true').length), 4, 'Les cases de l’étudiant à faire se modifient.');
  await cases.first().focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('a');
  await page.waitForFunction(() => /Enregistré à/.test(document.querySelector('[data-auto-etat]')?.textContent || ''), null, {timeout:5000});
  assert.equal(await cases.evaluateAll(b => b.map(x => x.dataset.etat).join(' ')), 'A A A A');
  for (const [i, v] of [[0, 9.5], [1, 9.5], [2, 6.5], [3, 12.5]]) await page.locator(`.encodage-panneau [name="point-${i}"]`).fill(String(v));
  const nom = await page.locator('.panneau-tete h2').textContent();
  // Date de l’examen obligatoire pour valider ; en essai, elle reste à l’écran.
  await page.locator('.form-actions button.btn.primary[type=submit]').click();
  assert.match(await page.locator('#message').textContent(), /date de l’examen/);
  await page.locator('[data-date-examen]').fill('2026-12-15');
  await page.waitForFunction(() => /Date enregistrée/.test(document.querySelector('[data-date-examen-etat]')?.textContent || ''));
  await page.locator('.form-actions button.btn.primary[type=submit]').click();
  await page.waitForTimeout(400);
  assert.match(await page.locator('#message').textContent(), new RegExp(nom + ' validée'));
  assert.notEqual(await page.locator('.panneau-tete h2').textContent(), nom, 'Valider et suivant passe à l’étudiant suivant.');
  assert.equal(await page.locator('.grille-groupe tr', {hasText:nom}).locator('.badge').textContent(), 'Validée');
  assert.deepEqual(envois, [], 'Rien n’est envoyé au réseau.');
  assert.equal(await page.evaluate(() => sessionStorage.length), 0, 'Rien n’est gardé dans le navigateur.');
  assert.deepEqual(erreurs, []);
  console.log('Essai d’encodage validé : cases, enregistrement imité, points, Valider et suivant, sans aucun envoi.');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
