const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const root = path.resolve(__dirname, '..');
const source = process.argv[2] || path.join(root, '_installation');
const output = path.join(root, 'output', 'installation-2026-11-04');
(async () => {
  fs.mkdirSync(output, {recursive:true});
  const browser = await chromium.launch({channel:'msedge', headless:true});
  try {
    for (const version of ['Prive', 'Public']) {
      const page = await browser.newPage({viewport:{width:1440,height:1000}});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(pathToFileURL(path.join(source, version, 'index.html')).href);
      assert.equal(await page.evaluate(() => PUBLIC), version === 'Public');
      if (version === 'Prive') {
        await page.click('#bAdmin');
        await page.fill('#mdp', 'IFC2026');
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => etat.admin);
      }
      const menus = await page.locator('#menu [data-menu]:visible').evaluateAll(nodes => nodes.map(n => n.dataset.menu));
      for (const menu of menus) {
        await page.click(`#menu [data-menu="${menu}"]`);
        assert.ok((await page.innerText('#app')).trim().length > 0);
        await page.screenshot({path:path.join(output, `${version}-${menu}.png`)});
      }
      await page.evaluate(() => { ouvrir('section', 'Educ 1A'); etat.vue='annee'; rendre(); });
      await page.pdf({path:path.join(output, `${version}-annee.pdf`), format:'A4', landscape:true});
      assert.deepEqual(errors, []);
      console.log(`${version}: ${menus.length} écrans, captures et impression OK, aucune erreur JavaScript`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
