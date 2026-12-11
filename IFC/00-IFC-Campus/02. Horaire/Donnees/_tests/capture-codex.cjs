const path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const sp='C:/Users/bbenissa/AppData/Local/Temp/claude/C--Users-bbenissa/012f4bd3-b034-453d-8f40-362588d47473/scratchpad/';
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const c=await b.newContext({viewport:{width:1440,height:960}});
await c.clock.setFixedTime(new Date('2026-09-30T10:50:00+02:00'));const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));
await p.goto(pathToFileURL(path.join(__dirname,'../_maquette/maquette-codex.html')).href);await p.waitForTimeout(1500);
await p.screenshot({path:sp+'codex_1.png'});await p.screenshot({path:sp+'codex_full.png',fullPage:true});
const liens=await p.evaluate(()=>[...document.querySelectorAll('button,a,[role=tab]')].map(e=>e.textContent.trim()).filter(Boolean).slice(0,40));
console.log('boutons:',liens.join(' | '));console.log('hauteur:',await p.evaluate(()=>document.body.scrollHeight));console.log('erreurs:',err);await b.close();})();
