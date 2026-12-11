const path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const sp='C:/Users/bbenissa/AppData/Local/Temp/claude/C--Users-bbenissa/012f4bd3-b034-453d-8f40-362588d47473/scratchpad/';
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const c=await b.newContext({viewport:{width:1440,height:960}});await c.clock.setFixedTime(new Date('2026-10-15T11:00:00+02:00'));
const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));
await p.goto(pathToFileURL(path.join(__dirname,'../app/index.html')).href);
await p.evaluate(()=>{etat.vue='semaine';ouvrir('section','Educ 1A');});await p.waitForTimeout(400);
await p.locator('.seance').first().click();await p.waitForTimeout(500);await p.screenshot({path:sp+'fiche_grille.png'});
console.log('fiche depuis grille:',await p.locator('#fenetre h2').textContent(), '| lignes:',await p.locator('.fs-seance').count(),'| passees:',await p.locator('.fs-seance.passee').count(),'| prochaine:',await p.locator('.fs-seance.prochaine').count());
await p.evaluate(()=>{fermer();etat.vue='parcours';ouvrir('prof','PARIS N.');});await p.waitForTimeout(400);await p.screenshot({path:sp+'parcours_ue.png'});
await p.locator('.tl-barre').nth(2).click();await p.waitForTimeout(400);console.log('fiche depuis parcours:',await p.locator('#fenetre h2').textContent());
await p.evaluate(()=>{fermer();etat.vue='parcours';ouvrir('local','304');});await p.waitForTimeout(400);console.log('parcours local 304 lignes:',await p.locator('.tl-ligne').count());
await p.evaluate(()=>{etat.page='locaux';rendre();});await p.locator('.occ').first().click();await p.waitForTimeout(300);console.log('fiche depuis locaux:',await p.locator('#fenetre h2').textContent());
// clic sur une séance de la fiche -> ouvre la semaine
await p.locator('.fs-seance').last().click();await p.waitForTimeout(300);console.log('apres clic seance:',await p.evaluate(()=>etat.page+' '+etat.type+' '+etat.id+' '+etat.vue+' '+etat.semaine));
// impression en lot
await p.evaluate(()=>{window.print=()=>{};imprimerLot('section',false);});await p.emulateMedia({media:'print'});
await p.pdf({path:sp+'lot_sections.pdf',preferCSSPageSize:true,printBackground:true});
console.log('erreurs:',err);await b.close();})();
