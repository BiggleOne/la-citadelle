// Groupes d’un enseignant rangés par section, puis par promotion : menu « Groupe » sur ordinateur, blocs sur téléphone (données fictives).
// node tests/mes-groupes.cjs [dossier des captures]
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const D = path.join(__dirname, '..'), SORTIE = process.argv[2];
const g = (id, titre, promotions) => ({id, titre, fin:'2027-02-12', promotions, avancement:{valides:1, attendues:19}});
const groupes = [g('G1', 'Accueil des enfants', ['AUXI4', 'AUXIBF']), g('G2', 'Développement de l’enfant', ['AUXI4']),
  g('G3', 'Bureautique', ['TB1']), g('G4', 'Communication', ['TB1']), g('G5', 'Comptabilité', ['TB2']), g('G6', 'Remise à niveau', ['ACTIRIS']), g('G7', 'Atelier libre', [])];
const navigation = {url:'https://exemple.test/evaluation-ifc/', annee:'2026-2027', groupe:'G1', direction:false, prof:'P1', annees:['2026-2027'], enseignants:[], groupes,
  ordrePromotions:['TB1', 'TB2', 'AUXI4', 'AUXIBF', 'ACTIRIS'], sectionsPromotions:{TB1:'Technicien de bureau', TB2:'Technicien de bureau', AUXI4:"Auxiliaire de l'enfance", AUXIBF:"Auxiliaire de l'enfance"}};
(async () => {
  const browser = await chromium.launch();
  for (const [largeur, hauteur, nom] of [[1366, 900, 'ordinateur'], [900, 800, 'tablette'], [390, 844, 'telephone']]) {
    const page = await browser.newPage({viewport:{width:largeur, height:hauteur}, isMobile:largeur < 700, hasTouch:largeur < 700});
    page.on('pageerror', e => console.log('ERREUR', e.message));
    await page.addInitScript(nav => { let s; Object.defineProperty(window, 'IFCServeur', {configurable:true, get:() => s,
      set:v => { s = {...v, direction:false, lectureSeule:false, navigation:nav, evaluation:'https://exemple.test/fiche', nonce:'x'}; }}); }, navigation);
    await page.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.fulfill({status:204}));
    await page.goto(pathToFileURL(path.join(D, 'apercu-enseignant.html')).href);
    await page.addScriptTag({path:path.join(D, 'data/referentiel.js')});
    await page.addScriptTag({path:path.join(D, 'data/demonstration.js')});
    await page.evaluate(() => { const d = window.IFCDemonstration; window.postMessage({type:'ifc-apercu', referentiel:window.IFCReferentiel,
      groupe:{id:'G1', etudiants:d.etudiants.slice(0, 19), comptes:d.comptes.filter(c => c.id === 'psy'), dossiers:d.dossiers}}, '*'); });
    if (largeur > 700 && largeur < 960) {
      // Liste (largeur moyenne) : pas de blocs ; le menu « UE et groupe » du haut, rangé par section, suffit.
      await page.waitForSelector('.list-panel');
      assert.ok(!(await page.locator('.mes-groupes').isVisible()), 'Pas de blocs Mes groupes sur la liste.');
      const haut = page.locator('.navigation-groupes [name=groupe]');
      assert.ok(await haut.isVisible(), 'Le menu UE et groupe est visible.');
      assert.equal(await haut.locator('optgroup').first().getAttribute('label'), 'Technicien de bureau');
    } else if (largeur >= 700) {
      // Ordinateur : pas de blocs au-dessus de la grille ; le menu « Groupe » est visible tout de suite, rangé par section puis promotion.
      await page.waitForSelector('[data-encodage]');
      assert.equal(await page.locator('.mes-groupes').count(), 0, 'Pas de blocs Mes groupes sur l’écran de la grille.');
      const menu = page.locator('.encodage-barre [data-changer-groupe]');
      assert.ok(await menu.isVisible(), 'Le menu Groupe est visible dès le haut de page.');
      const plan = await menu.evaluate(m => [...m.querySelectorAll('optgroup')].map(o => [o.label, [...o.children].map(x => x.textContent)]));
      assert.deepEqual(plan, [
        ['Technicien de bureau', ['TB1 · Bureautique', 'TB1 · Communication', 'TB2 · Comptabilité']],
        ["Auxiliaire de l'enfance", ['AUXI4, AUXIBF · Accueil des enfants', 'AUXI4 · Développement de l’enfant']],
        ['Autres groupes', ['ACTIRIS · Remise à niveau', 'Atelier libre']]], 'Menu : ' + JSON.stringify(plan));
      assert.equal(await menu.inputValue(), 'G1');
      if (SORTIE) await page.screenshot({path:path.join(SORTIE, 'menu-groupes-ordinateur.png')});
      const depart = page.waitForRequest(rq => rq.url().startsWith('https://exemple.test/evaluation-ifc/'));
      await menu.selectOption('G3');
      assert.equal(new URL((await depart).url()).searchParams.get('groupe'), 'G3', 'Le menu part vers le groupe choisi.');
    } else {
      // Téléphone : l’onglet Groupes garde ses blocs, rangés par section puis promotion.
      await page.waitForSelector('.mes-groupes .section-bloc', {state:'attached'});
      await page.waitForTimeout(300);
      await page.locator('[data-barre-app=groupes]').click();
      const plan = await page.locator('.mes-groupes .section-bloc').evaluateAll(blocs => blocs.map(b => [b.querySelector('.section-titre').textContent,
        [...b.querySelectorAll('.promotion-bloc')].map(p => p.querySelector('.promotion-titre').firstChild.textContent + ':' + [...p.querySelectorAll('.groupe-carte b')].map(x => x.textContent).join('/'))]));
      assert.deepEqual(plan, [
        ['Technicien de bureau', ['TB1:Bureautique/Communication', 'TB2:Comptabilité']],
        ["Auxiliaire de l'enfance", ['AUXI4:Accueil des enfants/Développement de l’enfant', 'AUXIBF:Accueil des enfants']],
        ['Autres groupes', ['ACTIRIS:Remise à niveau', 'Sans promotion:Atelier libre']]], nom + ' : ' + JSON.stringify(plan));
      if (SORTIE) await page.locator('.mes-groupes').screenshot({path:path.join(SORTIE, 'mes-groupes-' + nom + '.png')});
      // Le groupe ouvert mène à la liste des étudiants (onglet Étudiants), sans recharger.
      await page.locator('.mes-groupes .groupe-carte[aria-current]').first().click();
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => document.body.dataset.onglet), 'etudiants');
      assert.ok(await page.locator('.continuer').evaluate(e => Math.abs(e.getBoundingClientRect().top) < 12), 'La page descend à la liste des étudiants.');
    }
    await page.close();
  }
  console.log('Groupes validés : section, puis promotion, « Autres groupes » à la fin ; menu sur ordinateur et tablette, blocs sur téléphone seulement ; choix d’un groupe vers l’encodage.');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
