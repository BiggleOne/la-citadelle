const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const {pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const root=path.join(__dirname,'..'),out=path.join(root,'output','panneaux');
let n=0;function ok(nom,val){assert.ok(val,nom);console.log('OK',nom);n++;}
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.join(root,'output/preview-deplacements/index.html')).href);
  await p.locator('[data-vue="annee"]').click();
  const initial=await p.evaluate(()=>JSON.stringify(D.seances));
  const left=p.locator('[data-plan-cadre="section"]'),right=p.locator('[data-plan-cadre="prof"]');
  const tops=()=>p.evaluate(()=>[...document.querySelectorAll('.plan-cadre')].map(c=>c.scrollTop));
  const before=await tops();await p.locator('[data-plan-mois="prof"]').selectOption({label:'Mars 2027'});
  const after=await tops();ok('Choisir mars pour le professeur laisse la section en place',before[0]===after[0]&&before[1]!==after[1]);
  await right.hover();await p.mouse.wheel(0,460);await p.waitForTimeout(180);
  const wheel=await tops();ok('Roulette indépendante dans le panneau professeur',wheel[0]===after[0]&&wheel[1]>after[1]);
  await p.locator('[data-plan-mois="section"]').selectOption({label:'Novembre 2026'});
  const box=await left.boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await p.mouse.wheel(0,200);await p.waitForTimeout(150);
  ok('Une ligne identifiable par jour',await p.locator('[data-plan-cadre="section"] .plan-jour-ligne').count()>180);
  const heights=await p.locator('[data-plan-cadre="section"] .plan-jour-ligne').evaluateAll(rows=>rows.map(r=>r.getBoundingClientRect().height));
  heights.sort((a,b)=>a-b);console.log('Hauteur médiane',heights[Math.floor(heights.length/2)]);await p.screenshot({path:path.join(out,'annee-independante.png')});ok('Journées compactes : hauteur médiane inférieure à 170 px',heights[Math.floor(heights.length/2)]<170);
  await p.screenshot({path:path.join(out,'annee-independante.png')});
  // Jeu de données en mémoire pour un déplacement réel à la souris, sans fichier métier.
  await p.evaluate(()=>{const s=D.seances.find(s=>s.type==='cours'&&s.sections.includes('Educ 1A')&&s.profs.length);D.seances=[{...s,id:990201,date:'2026-11-09',debut:'08:45',fin:'10:35',statut:'prevue'}];D.absences=[];D.conges=[];indexer();PLAN.prof=s.profs[0];PLAN.selection.clear();etat.semaine='2026-11-09';rendre();allerSemainePlan('2026-11-09');});
  const source=left.locator('[data-plan-cours="990201"]');await source.scrollIntoViewIfNeeded();const b=await source.boundingBox();
  await p.mouse.move(b.x+15,b.y+15);await p.mouse.down();await p.mouse.move(b.x+35,b.y+20,{steps:5});
  ok('Le glissement est actif',await p.evaluate(()=>PLAN.glisse));
  const r=await right.boundingBox();await p.mouse.move(r.x+r.width/2,Math.min(r.y+r.height/2,850),{steps:5});
  const dragBefore=await tops();await p.mouse.wheel(0,650);await p.waitForTimeout(160);const dragAfter=await tops();
  ok('La roulette fonctionne pendant le glissement',dragAfter[1]>dragBefore[1]&&dragAfter[0]===dragBefore[0]&&await p.evaluate(()=>PLAN.glisse));
  await p.mouse.move(r.x+r.width/2,Math.min(r.y+r.height,1000)-12);const edgeBefore=await tops();await p.waitForTimeout(600);const edgeAfter=await tops();
  ok('Défilement continu au bord sans déplacer la souris',edgeAfter[1]>edgeBefore[1]+80&&edgeAfter[0]===edgeBefore[0]);
  await p.mouse.move(r.x+r.width/2,r.y+160);await p.keyboard.press('Escape');await p.mouse.up();
  ok('Échap interrompt sans déplacement',await p.evaluate(()=>!PLAN.glisse&&!document.querySelector('.plan-fantome')&&D.seances[0].date==='2026-11-09'));
  await source.scrollIntoViewIfNeeded();const b2=await source.boundingBox();await p.mouse.move(b2.x+15,b2.y+15);await p.mouse.down();await p.mouse.move(b2.x+35,b2.y+20,{steps:4});
  const r2=await right.boundingBox();await p.mouse.move(r2.x+r2.width/2,r2.y+160,{steps:4});await p.mouse.wheel(0,400);await p.waitForTimeout(120);
  const destination=await right.locator('.plan-zone:not(.plan-invalide)').evaluateAll(zones=>{const c=zones[0].closest('.plan-cadre').getBoundingClientRect();const z=zones.find(z=>{const r=z.getBoundingClientRect();return r.top>c.top+55&&r.bottom<Math.min(c.bottom,innerHeight)-60;});const r=z.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,date:z.dataset.planDate,heure:z.dataset.planDebut};});
  await p.mouse.move(destination.x,destination.y,{steps:3});await p.mouse.up();
  ok('Déposer après défilement ouvre la date réellement survolée',await p.locator('#planDate').inputValue()===destination.date&&await p.locator('#planHeure').inputValue()===destination.heure);
  await p.keyboard.press('Escape');
  // Longue distance : sélection d'origine à gauche, destination en mars à droite.
  if(await left.locator('[data-plan-selection="990201"]').getAttribute('aria-pressed')!=='true')await left.locator('[data-plan-selection="990201"]').click();
  await p.locator('[data-plan-mois="prof"]').selectOption({label:'Mars 2027'});
  await right.locator('[data-plan-date="2027-03-01"][data-plan-debut="17:40"] [data-plan-destination]').click();const selected=await tops();
  ok('Destination éloignée précise et confirmation avant modification',await p.locator('#planDate').inputValue()==='2027-03-01'&&await p.locator('#planHeure').inputValue()==='17:40'&&await p.evaluate(()=>D.seances[0].date==='2026-11-09'));
  await p.keyboard.press('Escape');ok('Les deux positions sont conservées après confirmation annulée',(await tops()).every((v,i)=>v===selected[i]));
  await p.reload();await p.locator('[data-vue="annee"]').click();ok('Données réelles inchangées',await p.evaluate(()=>JSON.stringify(D.seances))===initial);
  await p.evaluate(()=>document.documentElement.dataset.theme='sombre');await p.screenshot({path:path.join(out,'annee-sombre.png')});
  await p.pdf({path:path.join(out,'annee.pdf'),format:'A4',landscape:true});
  await p.setViewportSize({width:390,height:844});ok('Pas de débordement global sur téléphone',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:path.join(out,'mobile.png')});
  ok('Aucune erreur JavaScript',errors.length===0);console.log(n,'contrôles réussis');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
