// Absences (un jour ou plage, remplaçant) et derniers changements (rien n'est écrit sur disque)
const path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const S=process.argv[2]||'.';
(async()=>{const nav=await chromium.launch({channel:'msedge',headless:true});
const ctx=await nav.newContext({viewport:{width:1440,height:1100}});await ctx.clock.setFixedTime(new Date('2026-10-06T10:00:00+02:00'));
const p=await ctx.newPage();const err=[];p.on('pageerror',e=>err.push(e.stack));
await p.goto(pathToFileURL(path.join(__dirname,'../app/index.html')).href);
await p.evaluate(()=>{etat.admin=true;etat.encodage=true;rendre();});
// plage du 06/10 au 09/10, PARIS N. remplacé par PLATEAU N.
await p.click('[data-abs-ajout]');await p.selectOption('#aProf','PARIS N.');await p.click('[data-abs-type="plage"]');
await p.fill('#aDu','2026-10-06');await p.fill('#aAu','2026-10-09');await p.fill('#aRemp','GANDAR Ch.');await p.dispatchEvent('#aRemp','input');
const info=await p.innerText('#aInfo');await p.click('#fenetre .pied .btn:not(.discret)');await p.waitForTimeout(300);
const r=await p.evaluate(()=>{const o={};const a=D.absences[0];o.abs=a;o.journal=D.journal[0].quoi;
 o.accueil=document.querySelector('.acc-duo').innerText.slice(0,200);
 ouvrir('prof','PARIS N.');etat.semaine='2026-10-05';etat.vue='semaine';rendre();o.badgesAbsent=document.querySelectorAll('.badge.abs').length;
 etat.vue='annee';rendre();o.miniAbsent=document.querySelectorAll('.mini.absent').length;
 ouvrir('prof','GANDAR Ch.');etat.vue='semaine';rendre();o.badgesRemp=document.querySelectorAll('.badge.remp').length;
 o.ancienne=(()=>{D.absences.push({id:'x',prof:'X',date:'2026-10-06',moment:'journee'});return true;})();
 o.erreurFin=(()=>{ouvrirAbsence();document.querySelector('#aProf').value='PARIS N.';document.querySelector('[data-abs-type="plage"]').click();document.querySelector('#aDu').value='2026-10-10';document.querySelector('#aAu').value='2026-10-01';document.querySelector('#fAbs').requestSubmit();const t=document.querySelector('#aErr').textContent;fermer();return t;})();
 return o;});
console.log(info,JSON.stringify(r,null,1));
await p.evaluate(()=>{ouvrir('prof','PARIS N.');etat.semaine='2026-10-05';etat.vue='semaine';rendre();});await p.waitForTimeout(300);await p.screenshot({path:S+'/abs-prof.png'});
await p.evaluate(()=>{ouvrir('prof','GANDAR Ch.');rendre();});await p.waitForTimeout(300);await p.screenshot({path:S+'/abs-remp.png'});
await p.evaluate(()=>{etat.page='accueil';rendre();});await p.waitForTimeout(300);await p.screenshot({path:S+'/abs-accueil.png'});
console.log('erreurs',err);await nav.close();})();
