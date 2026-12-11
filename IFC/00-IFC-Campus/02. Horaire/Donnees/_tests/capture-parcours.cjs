const path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const sp='C:/Users/bbenissa/AppData/Local/Temp/claude/C--Users-bbenissa/012f4bd3-b034-453d-8f40-362588d47473/scratchpad/';
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const err=[];
const u=pathToFileURL(path.join(__dirname,'../app/index.html')).href;
for(const theme of ['clair','sombre']){const c=await b.newContext({viewport:{width:1440,height:960}});await c.clock.setFixedTime(new Date('2026-10-01T10:00:00+02:00'));
 await c.addInitScript(t=>{try{localStorage.setItem('horaires-theme',t)}catch(e){}},theme);const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));
 await p.goto(u);await p.evaluate(()=>{etat.vue='parcours';ouvrir('section','Educ 1A');});await p.waitForTimeout(700);await p.screenshot({path:sp+'pc_'+theme+'_section.png'});
 if(theme==='clair'){await p.evaluate(()=>{etat.vue='parcours';ouvrir('prof','PARIS N.');});await p.waitForTimeout(600);await p.screenshot({path:sp+'pc_prof.png'});
  await p.evaluate(()=>{etat.page='liste';etat.liste='section';etat.listeVue='ensemble';rendre();});await p.waitForTimeout(600);await p.screenshot({path:sp+'pc_ensemble.png'});
  await p.locator('[data-parcours]').nth(3).click();await p.waitForTimeout(500);console.log('clic ensemble ->',await p.evaluate(()=>etat.type+' '+etat.id+' '+etat.vue));
  await p.locator('.tl-barre').first().click();await p.waitForTimeout(400);console.log('clic barre ->',await p.evaluate(()=>etat.vue+' '+etat.semaine));}
 await c.close();}
console.log('erreurs:',err);await b.close();})();
