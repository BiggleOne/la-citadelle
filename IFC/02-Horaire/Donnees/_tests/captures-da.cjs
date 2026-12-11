const path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const sp='C:/Users/bbenissa/AppData/Local/Temp/claude/C--Users-bbenissa/012f4bd3-b034-453d-8f40-362588d47473/scratchpad/';
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const p=await b.newPage({viewport:{width:1440,height:960}});
const err=[];p.on('pageerror',e=>err.push(e.message));
const u=pathToFileURL(path.join(__dirname,'../_maquette/da-index.html')).href;
for(const [n,h] of [['accueil',''],['section','#section|Educ 1A'],['annee','#prof|PARIS N.@annee'],['locaux','#locaux']]){await p.goto('about:blank');await p.goto(u+h);await p.waitForTimeout(1200);await p.screenshot({path:sp+'da_'+n+'.png'});}
await p.goto(u);await p.evaluate(()=>{etat.admin=true;rendre();});await p.waitForTimeout(300);await p.screenshot({path:sp+'da_admin.png'});
console.log('erreurs:',err);await b.close();})();
