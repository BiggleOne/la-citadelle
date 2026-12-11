const path = require('path'), fs = require('fs'), assert = require('assert');
const {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
(async () => {
  const root = path.join(__dirname, '..');
  const dir = path.join(root, '_exports/Teams');
  const file = fs.readdirSync(dir).filter(x => x.endsWith('.html')).sort().at(-1);
  const out = path.join(root, 'output/teams'); fs.mkdirSync(out, {recursive:true});
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const context = await browser.newContext({viewport:{width:1440,height:1000},offline:true});
    const p = await context.newPage(), errors = [], requests = [];
    p.on('pageerror',e => errors.push(e.message));
    p.on('request',r => requests.push(r.url()));
    await p.goto(pathToFileURL(path.join(dir,file)).href);
    assert(await p.locator('#app').innerText());
    assert.equal(await p.locator('#bAdmin').isVisible(),false);
    assert((await p.locator('#bandeau').innerText()).includes('téléchargez le nouveau fichier'));
    for (const menu of ['accueil','section','prof','local','etudiants']) {
      await p.locator(`#menu [data-menu="${menu}"]`).click();
      assert((await p.locator('#app').innerText()).length > 30);
      await p.screenshot({path:path.join(out,menu+'.png')});
    }
    for (const type of ['section','prof','local']) {
      await p.evaluate(t => {const id = t==='section' ? D.sections[0].id : t==='prof' ? D.profs[0].nom : D.locaux[0].nom; ouvrir(t,id);},type);
      for (const vue of ['semaine','annee','parcours']) {
        await p.evaluate(v => {etat.vue=v;rendre();},vue);
        assert((await p.locator('#app').innerText()).length > 30);
        await p.screenshot({path:path.join(out,type+'-'+vue+'.png')});
      }
    }
    await p.pdf({path:path.join(out,'impression.pdf'),format:'A4',landscape:true,printBackground:true});
    await p.reload();
    assert.equal(await p.locator('#bAdmin').isVisible(),false);
    assert.deepEqual(errors,[]);
    assert(requests.every(u => u === pathToFileURL(path.join(dir,file)).href), 'Dépendance externe');
    console.log('OK : ouverture hors connexion, menus, vues, impression, consultation seule, aucune dépendance externe ni erreur JavaScript.');
  } finally {await browser.close();}
})().catch(e => {console.error(e);process.exit(1);});
