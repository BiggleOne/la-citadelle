const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const root=path.join(process.env.USERPROFILE,'Documents/HUB EPEP/Plateforme EPEP');
const output=path.join(root,'_previews/harmonisation-2.13.1');
fs.mkdirSync(output,{recursive:true});
const server=http.createServer((req,res)=>{
 let s=fs.readFileSync(req.url==='/avant'?path.join(root,'Backup/2026-09-15-harmonisation-225939/Plateforme-v2.html'):path.join(root,'_previews/Plateforme-v2-preview.html'),'utf8');
 if(req.url==='/avant')s=s.replace('<script type="text/babel"','<script>window.EPEP_PREVIEW_MODE=true;</script><script type="text/babel"');
 res.setHeader('Content-Type','text/html; charset=utf-8');res.end(s);
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});
 try{const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const version of ['avant','apres']){await page.goto(`http://127.0.0.1:${server.address().port}/${version}`);await page.waitForSelector('#epep-app .app',{timeout:60000});await page.waitForTimeout(800);await page.screenshot({path:path.join(output,`dashboard-${version}.png`)});}
 console.log('BOUTONS',await page.locator('.main .btn').evaluateAll(es=>es.slice(0,8).map(e=>({text:e.innerText,bg:getComputedStyle(e).backgroundColor,radius:getComputedStyle(e).borderRadius}))));
 assert.equal(await page.getByRole('button',{name:'Dashboard',exact:true}).count(),1);
 const view=page.getByRole('button',{name:'Voir',exact:true}).first();assert.equal(await view.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');assert.equal(await view.evaluate(e=>getComputedStyle(e).borderRadius),'10px');
 await page.getByRole('button',{name:'Nouveautés',exact:true}).click();await page.waitForSelector('.modal');assert.match(await page.locator('.modal').innerText(),/présentation plus cohérente/);await page.locator('.modal .close-btn').click();
 await page.getByRole('button',{name:'Par Fonction',exact:true}).click();console.log('FONCTION',await page.locator('.main').innerText());await page.screenshot({path:path.join(output,'fonction-apres.png')});
 const add=page.locator('.screen-hero-actions button,.co-hero-actions button').filter({hasText:/projet/i}).first();
 if(await add.count())await add.click();else await page.getByRole('button',{name:/Nouveau projet/i}).first().click();
 await page.waitForSelector('.modal');await page.screenshot({path:path.join(output,'formulaire-desktop.png')});
 console.log('CHAMPS',await page.locator('.modal input,.modal select,.modal textarea').evaluateAll(es=>es.map(e=>({tag:e.tagName,radius:getComputedStyle(e).borderRadius,height:e.getBoundingClientRect().height}))));
 for(const width of [390,768]){await page.setViewportSize({width,height:844});await page.waitForTimeout(200);const close=page.locator('.modal .close-btn');await close.click({trial:true});await page.locator('.modal-body').evaluate(e=>e.scrollTop=e.scrollHeight);await page.screenshot({path:path.join(output,`formulaire-${width}.png`)});const foot=await page.locator('.modal-foot').boundingBox();assert(foot.y+foot.height<=845,'Pied de modale visible');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
 await page.locator('.modal .close-btn').click();await page.setViewportSize({width:1440,height:1000});
 for(const name of ['Calendrier','Législatif et Organisationnel',"Contrat d'Objectifs",'Co-Enseignement','Ressources Pédagogiques','Qualification / Stage']){await page.getByRole('button',{name,exact:true}).first().click();await page.waitForTimeout(200);console.log('ECRAN',name,(await page.locator('.main').innerText()).slice(0,450));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:path.join(output,name.startsWith('Ressources')?'ressources-apres.png':name.startsWith('Calendrier')?'calendrier-apres.png':name.startsWith('Qualification')?'stages-apres.png':name.startsWith('Co-')?'coenseignement-apres.png':name.startsWith('Contrat')?'contrats-apres.png':'informations-apres.png')});}
 await page.getByRole('button',{name:'Calendrier',exact:true}).click();
 for(const name of ['Qualification','Stages'])await page.locator('.agenda-type-filter').filter({hasText:new RegExp('^'+name+'$')}).click();
 assert.equal(await page.locator('.agenda-type-filter[aria-pressed="true"]').count(),2);
 await page.locator('.agenda-type-filter').filter({hasText:/^Tous$/}).focus();await page.keyboard.press('Enter');assert.equal(await page.locator('.agenda-type-filter[aria-pressed="true"]').innerText(),'Tous');
 for(const name of ['Semaine','Liste','Mois'])await page.getByRole('button',{name,exact:true}).click();
 await page.getByRole('button',{name:'Par Fonction',exact:true}).click();await page.getByRole('button',{name:'Nouveau PV',exact:true}).click();await page.setViewportSize({width:390,height:844});await page.locator('.modal-body').evaluate(e=>e.scrollTop=e.scrollHeight);await page.locator('.modal .close-btn').click({trial:true});await page.screenshot({path:path.join(output,'pv-mobile.png')});await page.locator('.modal .close-btn').click();await page.setViewportSize({width:1440,height:1000});
 await page.getByRole('button',{name:'Ressources Pédagogiques',exact:true}).click();await page.getByRole('tab',{name:/Profils formation/}).click();assert.equal(await page.locator('.cecp-folder-card').count(),2);await page.locator('.cecp-folder-card').filter({hasText:'Bois'}).click();assert.equal(await page.locator('.cecp-file-row').count(),1);
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(output,'ressources-mobile.png')});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);console.log('OK : navigation, boutons, nouveautés, formulaire desktop/mobile, profils, aucune erreur JavaScript.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
