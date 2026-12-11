const path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const sp='C:/Users/bbenissa/AppData/Local/Temp/claude/C--Users-bbenissa/012f4bd3-b034-453d-8f40-362588d47473/scratchpad/';
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const c=await b.newContext({viewport:{width:1440,height:960}});
await c.clock.setFixedTime(new Date('2026-09-30T10:50:00+02:00'));const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));
await p.goto(pathToFileURL(path.join(__dirname,'../_maquette/maquette-codex.html')).href);await p.waitForTimeout(1000);
for(const n of ['Horaires','Locaux','Données']){await p.locator('.nav button',{hasText:n}).first().click();await p.waitForTimeout(700);
 await p.screenshot({path:sp+'codex_'+n.normalize('NFD').replace(/[^a-z]/gi,'')+'.png'});console.log(n,'->',(await p.locator('main h1, main h2').first().textContent().catch(()=>'?')));}
await p.locator('button',{hasText:'Encoder des cours'}).first().click().catch(()=>{});await p.waitForTimeout(600);await p.screenshot({path:sp+'codex_encoder.png'});
console.log('erreurs:',err);await b.close();})();
