const path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const sp='C:/Users/bbenissa/AppData/Local/Temp/claude/C--Users-bbenissa/012f4bd3-b034-453d-8f40-362588d47473/scratchpad/';
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const c=await b.newContext({viewport:{width:1440,height:960},timezoneId:'Europe/Brussels'});
await c.clock.setFixedTime(new Date('2026-09-30T10:50:00+02:00'));const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));
const u=pathToFileURL(path.join(__dirname,'../_maquette/da-index.html')).href;
await p.goto(u);await p.waitForTimeout(1200);await p.screenshot({path:sp+'da_matin.png'});
await p.goto('about:blank');await p.goto(u+'#section|Educ 1A');await p.waitForTimeout(1200);await p.screenshot({path:sp+'da_section2.png'});
console.log('erreurs:',err);await b.close();})();
