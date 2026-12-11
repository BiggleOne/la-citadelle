const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
(async()=>{
 const out=path.join(__dirname,'../output/playwright/sections-actiris');fs.mkdirSync(out,{recursive:true});
 const nav=await chromium.launch({channel:'msedge',headless:true});
 try {
 const p=await nav.newPage({viewport:{width:1440,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.join(__dirname,'../app/index.html')).href);
 const ids=['BAPA Soir','Act. FR Sept','Act. FR Nov','Act. FR Janv','Act. FR Mars','Act. FR Mai','Act S. O. 2','Act S. O. 1'];
 for(const [i,id] of ids.entries()){
  const r=await p.evaluate(id=>{ouvrir('section',id);etat.vue='parcours';rendre();return {ues:D.ues.filter(u=>u.section===id).length,seances:D.seances.filter(s=>s.sections.includes(id)).length,visible:document.querySelector('#app').innerText.includes(id)};},id);
  assert.equal(r.ues,[4,3,3,4,4,4,5,5][i]);assert.equal(r.seances,[122,75,75,100,100,100,0,0][i]);assert(r.visible);
  await p.screenshot({path:path.join(out,`section-${i+1}.png`),fullPage:true});
  console.log(id,JSON.stringify(r));
 }
 const liens=await p.evaluate(()=>({orphelines:D.seances.filter(s=>(s.ue&&!D.ues.some(u=>u.id===s.ue))||s.sections.some(id=>!D.sections.some(x=>x.id===id))).length,info:D.ues.filter(u=>u.section==='Actiris 26 27').length}));
 assert.equal(liens.orphelines,0);assert.equal(liens.info,0);
 assert(await p.evaluate(()=>!D.sections.some(s=>s.id==='Actiris 26 27')));
 assert(await p.evaluate(()=>!D.sections.some(s=>s.id==='S1790860252590')));
 const locaux=await p.evaluate(()=>{
  const q=D.seances.filter(s=>s.profs.includes('QUIBUS I.')&&s.statut!=='annulee');
  const f=D.seances.filter(s=>s.profs.includes('DEFACQZ Th.')&&s.statut!=='annulee');
  const paires=q.flatMap(a=>f.filter(b=>a.date===b.date&&a.debut<b.fin&&b.debut<a.fin).map(b=>[a,b]));
  return {n:paires.length,ok:paires.every(([a,b])=>a.local==='113'&&b.local==='112')};
 });assert.equal(locaux.n,75);assert(locaux.ok);console.log('75 chevauchements : QUIBUS 113 / DEFACQZ 112.');
 const bapa=await p.evaluate(()=>{
  const ss=D.seances.filter(s=>s.sections.includes('BAPA Soir'));
  const m=ss.filter(s=>s.profs.includes('MUSEUR S.'));
  return {n:m.length,ok:m.every(s=>s.local==='305')&&ss.filter(s=>s.profs.includes('DIEU J.')).every(s=>s.local==='317'),conflits:conflits().liste.filter(c=>c.section==='BAPA Soir').length};
 });assert.equal(bapa.n,30);assert(bapa.ok);assert.equal(bapa.conflits,0);console.log('BAPA : 30 séances MUSEUR au 305, DIEU au 317, zéro conflit.');
 await p.evaluate(()=>{ouvrir('local','305','2026-12-14');etat.vue='semaine';rendre();});
 await p.screenshot({path:path.join(out,'bapa-local-305.png'),fullPage:true});
 const verhamme=await p.evaluate(()=>{
  const ss=D.seances.filter(s=>s.date>='2026-10-12'&&s.statut!=='annulee'&&s.sections.includes('TBJ1A')&&s.profs.includes('VERHAMME P.'));
  const counts={};ss.forEach(s=>counts[s.local]=(counts[s.local]||0)+1);
  return {counts,conflits:ss.filter(s=>conflits().ids.has(s.id)).length};
 });assert.deepEqual(verhamme.counts,{'301':45,'312':3,'112':2});assert.equal(verhamme.conflits,0);console.log('VERHAMME : 50 séances, 301/312/112, aucun conflit.');
 const cess=await p.evaluate(()=>{const ss=D.seances.filter(s=>s.date>='2026-10-14'&&s.statut!=='annulee'&&s.sections.includes('Neerl CESS UE2')&&s.profs.includes('VERHAMME P.'));return {n:ss.length,ok:ss.every(s=>s.local==='110'),conflits:ss.filter(s=>conflits().ids.has(s.id)).length};});
 assert.equal(cess.n,53);assert(cess.ok);assert.equal(cess.conflits,0);console.log('VERHAMME CESS : 53 séances au 110, aucun conflit.');
 await p.evaluate(()=>{ouvrir('prof','VERHAMME P.','2026-10-12');etat.vue='semaine';rendre();});
 await p.screenshot({path:path.join(out,'verhamme-locaux.png'),fullPage:true});
 await p.emulateMedia({media:'print'});await p.pdf({path:path.join(out,'verhamme-locaux.pdf'),format:'A4',landscape:true});
 assert.deepEqual(errors,[]);console.log('OK : huit sections, ancienne section retirée, références et impression, aucune erreur JavaScript.');
 } finally {await nav.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
