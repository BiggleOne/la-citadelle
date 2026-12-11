const path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const sp='C:/Users/bbenissa/AppData/Local/Temp/claude/C--Users-bbenissa/012f4bd3-b034-453d-8f40-362588d47473/scratchpad/';
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const c=await b.newContext({viewport:{width:1440,height:960}});
await c.clock.setFixedTime(new Date('2026-10-01T10:00:00+02:00'));const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));
const u=pathToFileURL('C:/Users/bbenissa/Documents/IFC/Attributions/Fichier Aland/index.html').href;
await p.goto(u+'#educ-1a');await p.waitForTimeout(1500);await p.screenshot({path:sp+'tl_ligne.png'});
const vues=await p.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>/Ligne|Chrono|ensemble/i.test(t)));console.log('vues',vues);
for(const v of ['Chronologique','Vue d']){const bt=p.locator('button',{hasText:v}).first();if(await bt.count()){await bt.click();await p.waitForTimeout(800);await p.screenshot({path:sp+'tl_'+v.slice(0,5).replace(/\W/g,'')+'.png'});}}
await p.goto('about:blank');await p.goto(u+'#prof=PARIS N.');await p.waitForTimeout(1200);await p.screenshot({path:sp+'tl_prof.png'});
console.log('erreurs:',err);await b.close();})();
