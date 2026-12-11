// Données fictives en mémoire uniquement. Aucune écriture des horaires réels.
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
 const context=await browser.newContext({viewport:{width:1440,height:1050}});
 await context.clock.setFixedTime(new Date('2026-11-03T10:00:00+01:00'));
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('app/index.html')).href);
 // Cas réel signalé : fiche « XAD » avec espace final, remplacement sans espace.
 const reel=await p.evaluate(()=>{
   const a=D.absences.find(a=>a.prof==='AISSA D.'&&a.remplacant==='XAD');
   if(!a) return null;
   const attendues=coursAbsence(a),nom=profsNoms().find(n=>n.trim()==='XAD');
   ouvrir('prof',nom,'2026-11-09');etat.vue='semaine';rendre();
   const semaine=attendues.filter(s=>s.date>='2026-11-09'&&s.date<='2026-11-13');
   const visibles=semaine.every(s=>document.querySelector(`[data-seance="${s.id}"]`));
   etat.vue='annee';rendre();const annee=attendues.every(s=>document.querySelector(`[data-seance="${s.id}"]`));
   return {nom,nombre:attendues.length,semaine:semaine.length,visibles,annee,distinct:profsNoms().includes('XAD Informatique'),prochaine:attendues.filter(s=>s.date>=AUJOURDHUI).map(s=>s.date).sort()[0]};
 });
 if(reel){assert.equal(reel.nom,'XAD');assert.ok(reel.nombre>0);assert.ok(reel.semaine>0);assert.equal(reel.visibles,true);assert.equal(reel.annee,true);assert.equal(reel.distinct,true);console.log('AISSA vers XAD :',JSON.stringify(reel));}
 const sortieReelle=path.resolve('output/playwright/profs-cours');fs.mkdirSync(sortieReelle,{recursive:true});
 await p.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
 if(reel){await p.evaluate(()=>{etat.vue='semaine';rendre();});await p.screenshot({path:path.join(sortieReelle,'xad-semaine-reelle.png')});}
 const result=await p.evaluate(()=>{
   etat.admin=true;etat.encodage=true;
   enregistrer=()=>Promise.resolve();apres=()=>{};
   const original=D.seances.find(s=>s.type==='cours'&&s.profs.length),u=ue(original.ue),sid=original.sections[0];
   D.profs.push(...['TEST A','TEST B','TEST C','TEST D','TEST DUO'].map(nom=>({nom})));
   D.profs.push({nom:' TEST ESPACE ',dispo:''});
   D.absences.push({id:'test-espace',prof:' TEST A ',remplacant:' TEST ESPACE ',du:'2026-11-01',au:'2026-11-30',moment:'journee'});
   nettoyerNomsProfs();
   if(!profsNoms().includes('TEST ESPACE')||D.absences.at(-1).remplacant!=='TEST ESPACE') throw new Error('Espaces non corrigés');
   const base={...original,sections:[sid],profs:['TEST A','TEST DUO'],statut:'prevue'};
   u.profs=['TEST A','TEST DUO'];
   D.seances=['2026-11-02','2026-11-03','2026-11-04'].map((date,i)=>({...base,id:90000+i,date,profs:[...base.profs]}));
   D.absences=[];indexer();rendre();
   const value=(id,v)=>{document.querySelector(id).value=v;document.querySelector(id).dispatchEvent(new Event('change',{bubbles:true}));};
   ouvrirFicheCours(u.id,sid);document.querySelector('[data-prof-cours]').click();
   value('#pcAncien','TEST A');value('#pcNouveau','TEST B');value('#pcDu','2026-11-03');value('#pcAu','2026-11-03');
   document.querySelector('#fProfCours').requestSubmit();
   const periode=D.seances.map(s=>s.profs.join(','));const attributionPeriode=u.profs.join(',');
   ouvrirProfCours(u.id,sid);value('#pcAncien','TEST A');value('#pcNouveau','TEST C');value('#pcPortee','tout');document.querySelector('#fProfCours').requestSubmit();
   const tous=D.seances.map(s=>s.profs.join(','));const attributionTout=u.profs.join(',');
   ouvrirProfCours(u.id,sid);value('#pcNouveau','TEST D');value('#pcDu','2026-11-04');value('#pcAu','2026-11-02');const inverse=document.querySelector('#pcValider').disabled;
   D.seances.push({...base,id:90010,date:'2026-11-04',ue:'autre',profs:['TEST D']});indexer();
   value('#pcDu','2026-11-04');value('#pcAu','2026-11-04');const conflit=document.querySelector('#pcValider').disabled;
   D.seances=D.seances.slice(0,3).map((s,i)=>({...s,ue:i===0?u.id:'cours-test-'+i,profs:['TEST A']}));
   D.absences=[{id:'general',prof:'TEST A',du:'2026-11-02',au:'2026-11-04',moment:'journee'}];indexer();
   for(let i=0;i<3;i++){
     const s=D.seances[i];ouvrirAbsence(null,{cours:s.ue,prof:'TEST A',du:s.date,au:s.date});
     value('#aRemp',['TEST B','TEST C','TEST D'][i]);document.querySelector('#fAbs').requestSubmit();
   }
   const remplacements=D.seances.map(s=>absSeance(s)[0]?.remplacant);
   const filtres=['TEST B','TEST C','TEST D'].map(prof=>D.seances.filter(filtreDe('prof',prof)).length);
   if (!attributionsDe('TEST B').lignes.some(x=>x.u.id===u.id&&x.prev>0&&!x.officiel)) throw new Error('Remplacement absent des attributions');
   const absenceGenerale=coursAbsence(D.absences[0]).length;
   const exportSansAbsence=versionProfs().absences.length;
   const vues={};
   ouvrir('prof','TEST B');etat.semaine='2026-11-02';
   for(const vue of ['semaine','annee','parcours']){etat.vue=vue;rendre();vues[vue]=document.querySelector('#app').textContent.includes(u.nom.replace(/[–—]/g,'-'));}
   ouvrirAbsence(null,{cours:'cours-test-1',prof:'TEST A',du:'2026-11-05',au:'2026-11-05'});value('#aRemp','TEST NOUVEAU');document.querySelector('#fAbs').requestSubmit();
   const nouveauVisible=profsNoms().includes('TEST NOUVEAU');
   D.seances[0].profs=[];D.seances[0].adesigner=true;u.profs=[];indexer();
   ouvrirProfCours(u.id,sid);value('#pcAncien','');value('#pcNouveau','TEST D');value('#pcPortee','tout');document.querySelector('#fProfCours').requestSubmit();
   const designation=D.seances[0].profs.join(',')==='TEST D'&&!D.seances[0].adesigner&&u.profs.includes('TEST D');
   D.seances[0].profs=['TEST A'];indexer();
   ouvrirFicheCours(u.id,sid);
   return {periode,attributionPeriode,tous,attributionTout,inverse,conflit,remplacements,filtres,absenceGenerale,exportSansAbsence,vues,nouveauVisible,designation,fiche:document.querySelector('#fenetre').innerText};
 });
 assert.deepEqual(result.periode,['TEST A,TEST DUO','TEST B,TEST DUO','TEST A,TEST DUO']);
 assert.equal(result.attributionPeriode,'TEST A,TEST DUO');
 assert.deepEqual(result.tous,['TEST C,TEST DUO','TEST B,TEST DUO','TEST C,TEST DUO']);
 assert.equal(result.attributionTout,'TEST DUO,TEST C');
 assert.equal(result.inverse,true);assert.equal(result.conflit,true);
 assert.deepEqual(result.remplacements,['TEST B','TEST C','TEST D']);
 assert.deepEqual(result.filtres,[1,1,1]);assert.equal(result.absenceGenerale,0);
 assert.equal(result.exportSansAbsence,0);assert.equal(result.nouveauVisible,true);assert.equal(result.designation,true);
 assert.deepEqual(result.vues,{semaine:true,annee:true,parcours:true});
 assert.match(result.fiche,/remplacé par TEST B/);assert.deepEqual(errors,[]);
 const out=path.resolve('output/playwright/profs-cours');fs.mkdirSync(out,{recursive:true});
 await p.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
 await p.screenshot({path:path.join(out,'fiche.png')});
 await p.click('[data-prof-cours]');await p.screenshot({path:path.join(out,'changement.png')});
 await p.click('#pcRetour');await p.click('[data-absence-cours]');await p.screenshot({path:path.join(out,'absence.png')});
 await p.evaluate(()=>{fermer();ouvrir('section',D.seances[0].sections[0]);etat.semaine='2026-11-02';rendre();});
 await p.pdf({path:path.join(out,'horaire.pdf'),format:'A4',landscape:true,printBackground:true});
 console.log('OK : période inclusive, toutes les séances, duo conservé, attribution, dates invalides, conflit, trois remplaçants, priorité sur absence générale, fiches, captures et impression.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
