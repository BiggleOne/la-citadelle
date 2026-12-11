const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert/strict');
(async () => {
 const browser = await chromium.launch({headless:true});
 try {
 const page = await browser.newPage({viewport:{width:1440,height:1000}});
 const errors=[];
 page.on('pageerror', e=>errors.push(e.message));
 await page.goto('file:///'+path.resolve(__dirname,'_previews/Plateforme-v2-preview.html').replace(/\\/g,'/'));
 await page.waitForSelector('#epep-app .app', {timeout:60000});
 await page.getByText('Ressources pédagogiques',{exact:true}).first().click();
 await page.getByRole('tab',{name:/Profils formation/}).click();
 assert.equal(await page.locator('.cecp-folder-card').count(),2);
 await page.locator('.cecp-folder-card').filter({hasText:'Bois'}).click();
 assert.equal(await page.locator('.cecp-file-row').count(),1);
 await page.locator('.cecp-folder-card').filter({hasText:'Certifications'}).click();
 assert.match(await page.locator('.cecp-file-row').innerText(),/\.docx/);
 await page.locator('.cecp-search-wrap input').fill('formation');
 assert.equal(await page.locator('.cecp-file-row').count(),1);
 await page.getByRole('tab',{name:/Programme CECP/}).click();
 assert.equal(await page.locator('.cecp-folder-card').count(),3);
 assert.equal(await page.locator('.cecp-search-wrap input').inputValue(),'');
 await page.getByRole('tab',{name:/Profils formation/}).click();
 await page.locator('.cecp-folder-card').filter({hasText:'Vente'}).click();
 assert.match(await page.locator('.cecp-empty').innerText(),/Dossier vide/);
 await page.locator('.cecp-breadcrumbs button').first().click();
 await page.screenshot({path:path.join(__dirname,'_previews/Profils-desktop.png')});
 await page.setViewportSize({width:390,height:844});
 await page.waitForTimeout(600);
 await page.screenshot({path:path.join(__dirname,'_previews/Profils-mobile.png')});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.getByRole('tab',{name:/Ressources de l'équipe/}).click();
 assert.equal(await page.getByText('Exemple - Profil de formation.pdf',{exact:true}).count(),0);
 assert.deepEqual(errors,[]);
 console.log('OK : secteurs, sous-dossiers, PDF/Word, recherche, dossier vide, retour CECP, exclusion équipe, mobile, aucune erreur JavaScript.');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
