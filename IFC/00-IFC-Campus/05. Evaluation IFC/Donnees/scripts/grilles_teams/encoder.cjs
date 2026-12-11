// Encode les grilles du plan (plan.py) comme brouillons, par l'éditeur de la page IFC Évaluations, sur une copie de la bibliothèque de T:
// (stockage privé de Chrome). Aucun envoi au site. Produit grilles-locales.json et grilles-etat.js, à recopier ensuite sur T:.
// Usage : node Donnees/scripts/grilles_teams/encoder.cjs <racine du projet> <plan.json> <sortie> [codes GIPS…]
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const {chromium} = require(process.env.IFC_PLAYWRIGHT || path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const [projetArg, planArg, sortie, ...filtre] = process.argv.slice(2);
const projet = path.resolve(projetArg);
const plan = JSON.parse(fs.readFileSync(planArg, 'utf8')).plan.filter(u => !filtre.length || filtre.includes(u.codeGips));
const actuel = fs.readFileSync(path.join(projet, 'Donnees/grilles-locales.json'), 'utf8');
fs.mkdirSync(sortie, {recursive:true});
const types = {'.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css', '.woff2':'font/woff2', '.json':'application/json'};
const serveur = () => new Promise(ok => { const s = http.createServer((req, res) => {
  const f = path.resolve(projet, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (req.method !== 'GET' || !f.startsWith(projet + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {'Content-Type': types[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(res);
}); s.listen(0, '127.0.0.1', () => ok(s)); });

// Remplit les champs d'une ligne de l'éditeur (acquis ou critère) et prévient l'éditeur, comme une saisie.
function remplirLigne(ligne, valeurs) {
  for (const [cle, valeur] of Object.entries(valeurs)) {
    const champ = ligne.querySelector(`:scope > .grille-champs [data-champ="${cle}"], :scope > .grille-champs details [data-champ="${cle}"]`);
    if (!champ) throw new Error('Champ introuvable : ' + cle);
    champ.value = valeur;
    champ.dispatchEvent(new Event('input', {bubbles:true}));
    champ.dispatchEvent(new Event('change', {bubbles:true}));
  }
}

(async () => {
  const local = await serveur();
  const browser = await chromium.launch({channel:'chrome'});
  const ctx = await browser.newContext({viewport:{width:1366, height:900}});
  const page = await ctx.newPage();
  const rapport = [], erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  page.on('dialog', d => d.accept());
  await ctx.addInitScript(texte => {
    window.showDirectoryPicker = async () => {
      const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('reel', {create:true});
      await r.getFileHandle('IFC Evaluations.html', {create:true});
      const d = await r.getDirectoryHandle('Donnees', {create:true});
      try { await d.getFileHandle('grilles-locales.json'); }
      catch { const w = await (await d.getFileHandle('grilles-locales.json', {create:true})).createWritable(); await w.write(texte); await w.close(); }
      return r;
    };
  }, actuel);
  await ctx.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.goto('http://127.0.0.1:' + local.address().port + '/IFC%20Evaluations.html#grilles');
  await page.waitForSelector('[data-ouvrir-ue]');
  await page.click('#bandeau-autoriser');
  await page.getByText('Dossier T: connecté').waitFor();
  for (const u of plan) {
    const ligneRapport = {codeGips:u.codeGips, titre:u.titre};
    try {
      await page.fill('#gips-recherche', u.codeGips);
      const code = await page.evaluate(g => {
        const motif = new RegExp('(^|[^A-Za-z0-9])' + g + '([^A-Za-z0-9]|$)');
        const b = [...document.querySelectorAll('[data-ouvrir-ue]')].find(x => motif.test((x.closest('tr,li,article') || x).innerText));
        return b?.dataset.ouvrirUe || null;
      }, u.codeGips);
      if (!code) throw new Error('UE introuvable dans la liste');
      await page.click(`[data-ouvrir-ue="${code}"]`);
      await page.waitForSelector('#fiche-ue:not([hidden])');
      ligneRapport.code = code;
      ligneRapport.avant = (await page.locator('#etat-version').innerText()).trim();
      await page.click('#onglet-acquis');
      if (await page.locator('#grille-acquis [data-ligne="acquis"]').count()) throw new Error('La grille a déjà des acquis : non modifiée');
      if (u.introduction) {
        await page.locator('summary', {hasText:'Introduction aux acquis'}).evaluate(s => { s.parentElement.open = true; });
        await page.fill('#grille-intro', u.introduction);
      }
      await page.click('[data-coller="acquis"]');
      await page.fill('#coller-acquis-texte', u.acquis.map((_, i) => 'Acquis ' + (i + 1) + ' | x').join('\n'));
      await page.click('#coller-acquis-ajouter');
      const lignesAcquis = page.locator('#grille-acquis [data-ligne="acquis"]');
      for (const [i, a] of u.acquis.entries()) {
        await lignesAcquis.nth(i).evaluate(remplirLigne, {id:a.id, titre:a.titre, texte:a.texte});
      }
      for (const [i, a] of u.acquis.entries()) {
        const criteres = u.criteres.filter(c => c.acquis === a.id);
        if (!criteres.length) continue;
        const ligne = lignesAcquis.nth(i);
        await ligne.locator('[data-coller-criteres]').click();
        await ligne.locator('[data-texte-coller]').fill(criteres.map(() => 'x').join('\n'));
        await ligne.locator('[data-ajouter-colles]').click();
        const rangs = ligne.locator('[data-criteres] > [data-ligne="criteres"]');
        const n = await rangs.count();
        if (n !== criteres.length) throw new Error(`${a.id} : ${n} critères créés pour ${criteres.length}`);
        for (const [j, c] of criteres.entries()) {
          const valeurs = {id:c.id, texte:c.texte, origine:c.origine};
          if (c.cours) valeurs.cours = c.cours;
          await rangs.nth(j).evaluate(remplirLigne, valeurs);
        }
      }
      await page.click('#onglet-maitrise');
      await page.fill('#grille-dimensions', u.dimensions.join('\n'));
      ligneRapport.bareme = (await page.locator('#grille-barreme').innerText()).trim();
      await page.getByRole('button', {name:'Enregistrer sur T:'}).click();
      await page.waitForFunction(() => !/à enregistrer/.test(document.querySelector('#etat-version').textContent), null, {timeout:15000});
      ligneRapport.message = (await page.locator('#grille-message').innerText()).trim();
      await page.click('#onglet-publication');
      ligneRapport.manquants = (await page.locator('#grille-manquants').innerText()).replace(/\s+/g, ' ').trim();
      ligneRapport.ok = /Brouillon enregistré/.test(ligneRapport.message);
    } catch (e) {
      ligneRapport.ok = false;
      ligneRapport.erreur = e.message.split('\n')[0];
      await page.screenshot({path:path.join(sortie, 'echec-' + u.codeGips + '.png')}).catch(() => {});
    }
    rapport.push(ligneRapport);
    console.log((ligneRapport.ok ? 'OK    ' : 'ÉCHEC ') + u.codeGips.padEnd(7) + u.titre.slice(0, 55) + (ligneRapport.erreur ? ' · ' + ligneRapport.erreur : '')
      + (ligneRapport.manquants ? ' · à compléter : ' + ligneRapport.manquants : ''));
    if (await page.locator('#fiche-ue:not([hidden])').count()) await page.click('#retour-ues');
    await page.fill('#gips-recherche', '');
  }
  const fichiers = await page.evaluate(async () => {
    const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('reel')).getDirectoryHandle('Donnees');
    const lire = async n => (await (await d.getFileHandle(n)).getFile()).text();
    return {biblio: await lire('grilles-locales.json'), etat: await lire('grilles-etat.js')};
  });
  fs.writeFileSync(path.join(sortie, 'grilles-locales.json'), fichiers.biblio);
  fs.writeFileSync(path.join(sortie, 'grilles-etat.js'), fichiers.etat);
  fs.writeFileSync(path.join(sortie, 'rapport.json'), JSON.stringify({rapport, erreurs}, null, 1));
  console.log(rapport.filter(r => r.ok).length + ' / ' + rapport.length + ' enregistrées · erreurs de page : ' + JSON.stringify(erreurs));
  await browser.close(); local.close();
})();
