// Signature des fiches par l’enseignant : bouton quand tout est validé, pop-up de dessin, reprise de la dernière signature,
// signature à refaire, téléphone. Données fictives (aperçu enseignant) et site imité. Lancer : node Donnees/tests/signature.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.IFC_PLAYWRIGHT ||
  path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const D = path.resolve(__dirname, '..');
const navigation = {url:'https://exemple.test/evaluation-ifc/', annee:'2026-2027', groupe:'G1', direction:false, annees:['2026-2027'],
  enseignants:[], groupes:[{id:'G1', titre:'UE d’essai', fin:'2027-02-12', promotions:[]}]};
// Petite image PNG valide (1 × 1) pour la signature déjà enregistrée.
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

async function ouvrir(browser, {largeur = 1366, hauteur = 900, signee = null, derniere = null} = {}) {
  const page = await browser.newPage({viewport:{width:largeur, height:hauteur}});
  const erreurs = [];
  const envois = [];
  page.on('pageerror', e => erreurs.push(e.message));
  await page.addInitScript(({nav, signee, derniere}) => {
    let s;
    Object.defineProperty(window, 'IFCServeur', {configurable:true, get:() => s,
      set:v => { s = {...v, direction:false, lectureSeule:false, navigation:nav, nonce:'x',
        evaluation:'https://exemple.test/fiche', signature:'https://exemple.test/signature',
        donnees:{...v.donnees, organisation:true, grilleDisponible:true,
          signature:{sessions:{1:{attendues:25, validees:25, peutSigner:true, signee}, 2:{attendues:0, validees:0, peutSigner:false, signee:null}}, derniere}}}; }});
  }, {nav:navigation, signee, derniere});
  await page.route('**/*', async r => {
    const url = r.request().url();
    if (url.startsWith('file:') || url.startsWith('data:')) return r.continue();
    if (url === 'https://exemple.test/signature') {
      envois.push(JSON.parse(r.request().postData()));
      return r.fulfill({status:200, contentType:'application/json',
        body:JSON.stringify({session:1, etat:{attendues:25, validees:25, peutSigner:true, signee:{date:'2026-12-07 09:30:00', valide:true}}})});
    }
    return r.fulfill({status:204});
  });
  await page.goto(pathToFileURL(path.join(D, 'apercu-enseignant.html')).href);
  await page.addScriptTag({path:path.join(D, 'data/referentiel.js')});
  await page.addScriptTag({path:path.join(D, 'data/demonstration.js')});
  // Toutes les fiches du cours « psy » sont validées : l’enseignant peut signer.
  await page.evaluate(() => {
    const d = window.IFCDemonstration;
    const ref = window.IFCReferentiel;
    const criteres = ref.criteres.filter(c => c.cours === 'psy');
    for (const dossier of Object.values(d.dossiers)) {
      dossier.decision = null;
      delete dossier.session2;
      dossier.fiches.psy = {valide:true, revision:1, maitrise:{}, notes:Object.fromEntries(criteres.map(c => [c.id, {etat:'A', observation:''}])),
        points:Object.fromEntries(ref.dimensions.map((_, i) => [i, 5]))};
    }
    window.postMessage({type:'ifc-apercu', referentiel:ref,
      groupe:{id:'G1', etudiants:d.etudiants, comptes:d.comptes.filter(c => c.id === 'psy'), dossiers:d.dossiers}}, '*');
  });
  return {page, erreurs, envois};
}

async function dessiner(page) {
  const zone = await page.locator('.signature-zone canvas').boundingBox();
  await page.mouse.move(zone.x + 40, zone.y + 120);
  await page.mouse.down();
  for (const [x, y] of [[90, 60], [140, 140], [200, 70], [260, 130], [330, 90]]) await page.mouse.move(zone.x + x, zone.y + y, {steps:4});
  await page.mouse.up();
}

(async () => {
  const browser = await chromium.launch();

  // 1. Ordinateur : grille du groupe, bouton dans la barre, dessin à la souris.
  {
    const {page, erreurs, envois} = await ouvrir(browser);
    await page.waitForSelector('.grille-groupe');
    const bouton = page.locator('.encodage-barre [data-signer]');
    assert.equal(await bouton.textContent(), 'Signer mes fiches');
    const barre = await page.locator('.encodage-tete').evaluate(e => e.offsetHeight);
    assert.ok(barre <= 110, 'La barre collée reste fine avec le bouton : ' + barre + ' px.');
    await bouton.click();
    const dialogue = page.locator('dialog.signature-dialogue[open]');
    await dialogue.waitFor();
    assert.match(await dialogue.locator('.signature-contexte').textContent(), /25 fiches validées sur 25/);
    const signer = dialogue.locator('[data-signature-ok]');
    assert.ok(await signer.isDisabled(), 'Signer est grisé avant le dessin et la confirmation.');
    await dialogue.locator('[data-signature-confirme]').check();
    assert.ok(await signer.isDisabled(), 'La confirmation seule ne suffit pas.');
    await dessiner(page);
    assert.ok(!(await signer.isDisabled()), 'Dessin et confirmation : Signer devient possible.');
    await dialogue.locator('[data-signature-effacer]').click();
    assert.ok(await signer.isDisabled(), 'Effacer retire le dessin.');
    await dessiner(page);
    await signer.click();
    await page.waitForSelector('dialog.signature-dialogue', {state:'detached'});
    assert.equal(envois.length, 1);
    const envoi = envois[0];
    assert.equal(envoi.confirme, true);
    assert.equal(envoi.session, 1);
    assert.equal(envoi.annee, '2026-2027');
    assert.equal(envoi.groupe, 'G1');
    assert.match(envoi.image, /^data:image\/png;base64,/);
    const dims = await page.evaluate(src => new Promise(ok => { const i = new Image(); i.onload = () => ok([i.width, i.height]); i.src = src; }), envoi.image);
    assert.ok(dims[0] >= 40 && dims[0] <= 600 && dims[1] >= 20 && dims[1] <= 200, 'Image recadrée et bornée : ' + dims.join(' × '));
    assert.match(await page.locator('.encodage-barre .signature-etat').textContent(), /Signées.*7 décembre 2026/);
    assert.equal(await page.locator('[data-signer]').count(), 0, 'Plus de bouton une fois signé.');
    assert.deepEqual(erreurs, []);
    await page.close();
  }

  // 2. Signature à refaire : une fiche a changé ; la dernière signature se reprend d’un clic, sans renvoyer l’image.
  {
    const {page, erreurs, envois} = await ouvrir(browser, {signee:{date:'2026-12-01 08:00:00', valide:false}, derniere:PNG});
    await page.waitForSelector('.grille-groupe');
    assert.match(await page.locator('.encodage-barre .signature-etat').textContent(), /changé depuis votre signature du 1 décembre 2026/);
    await page.locator('[data-signer]').click();
    const dialogue = page.locator('dialog.signature-dialogue[open]');
    await dialogue.waitFor();
    assert.ok(await dialogue.locator('.signature-reprise img').isVisible(), 'La dernière signature est montrée.');
    assert.ok(await dialogue.locator('.signature-zone').isHidden(), 'La zone de dessin reste fermée en mode reprise.');
    await dialogue.locator('[data-signature-confirme]').check();
    await dialogue.locator('[data-signature-ok]').click();
    await page.waitForSelector('dialog.signature-dialogue', {state:'detached'});
    assert.equal(envois[0].reprendre, true);
    assert.equal(envois[0].image, undefined, 'La signature reprise n’est pas renvoyée.');
    // Échap ferme sans rien envoyer.
    assert.deepEqual(erreurs, []);
    await page.close();
  }

  // 3. Téléphone : bloc sous la liste, pop-up à la largeur de l’écran, Annuler et Échap n’envoient rien.
  {
    const {page, erreurs, envois} = await ouvrir(browser, {largeur:390, hauteur:844});
    await page.waitForSelector('[data-signer]');
    assert.ok(await page.locator('.signature-etat [data-signer].primary').isVisible(), 'Signer mes fiches est le bouton principal sur téléphone.');
    await page.locator('[data-signer]').click();
    const dialogue = page.locator('dialog.signature-dialogue[open]');
    await dialogue.waitFor();
    const boite = await dialogue.boundingBox();
    assert.ok(boite.x >= 0 && boite.x + boite.width <= 390, 'Le pop-up tient dans la largeur : ' + JSON.stringify(boite));
    assert.equal(await page.locator('.signature-zone canvas').evaluate(c => getComputedStyle(c).touchAction), 'none', 'Le doigt dessine sans faire défiler.');
    const cible = await dialogue.locator('[data-signature-confirme]').boundingBox();
    assert.ok(cible.height >= 20, 'Case de confirmation lisible.');
    await dialogue.locator('[data-signature-annuler]').click();
    await page.waitForSelector('dialog.signature-dialogue', {state:'detached'});
    await page.locator('[data-signer]').click();
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog.signature-dialogue', {state:'detached'});
    assert.equal(envois.length, 0, 'Annuler et Échap n’envoient rien.');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, 'La page garde la largeur de l’écran.');
    assert.deepEqual(erreurs, []);
    await page.close();
  }
  // 4. Téléphone avec une signature à reprendre : les deux choix tiennent dans le pop-up, rien ne dépasse.
  {
    const {page, erreurs} = await ouvrir(browser, {largeur:360, hauteur:740, derniere:PNG});
    await page.waitForSelector('[data-signer]');
    await page.locator('[data-signer]').click();
    const dialogue = page.locator('dialog.signature-dialogue[open]');
    await dialogue.waitFor();
    const debordements = await dialogue.evaluate(d => {
      const b = d.getBoundingClientRect();
      return [d, ...d.querySelectorAll('*')].filter(e => e.offsetParent !== null || e === d).map(e => e.getBoundingClientRect())
        .filter(r => r.width && (r.left < Math.max(0, b.left) - 0.5 || r.right > Math.min(innerWidth, b.right) + 0.5)).length;
    });
    assert.equal(debordements, 0, 'Aucun élément du pop-up ne sort de l’écran.');
    await dialogue.locator('[data-signature-mode=dessin]').click();
    assert.ok(await dialogue.locator('.signature-zone canvas').isVisible());
    assert.deepEqual(erreurs, []);
    await page.close();
  }

  await browser.close();
  console.log('Signature validée : bouton quand tout est validé, dessin, effacer, confirmation, envoi, reprise de la signature, à refaire, téléphone.');
})().catch(e => { console.error(e); process.exit(1); });
