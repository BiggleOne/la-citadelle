const path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
(async()=>{const nav=await chromium.launch({channel:'msedge',headless:true});const p=await nav.newPage({viewport:{width:1440,height:900}});
const err=[];p.on('pageerror',e=>err.push(e.stack));p.on('console',m=>m.type()==='error'&&err.push(m.text()));
await p.goto(pathToFileURL(path.join(__dirname,'../',process.argv[2]||'app/index.html')).href);
await p.click('#bAdmin');await p.fill('#mdp','IFC2026');await p.keyboard.press('Enter');await p.waitForTimeout(500);
for(const m of ['attributions','donnees']){await p.click(`#menu [data-menu="${m}"]`);await p.waitForTimeout(400);
 console.log(m,(await p.innerText('#app')).slice(0,120).replace(/\n/g,' | '));}
console.log('erreurs',err);await nav.close();})();
