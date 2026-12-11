const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
(async()=>{
 const nav=await chromium.launch({channel:'msedge',headless:true});let r;
 try{const p=await nav.newPage();await p.goto(pathToFileURL(path.join(__dirname,'../app/index.html')).href);
 r=await p.evaluate(()=>{
  const fiche=s=>({id:s.id,date:s.date,debut:s.debut,fin:s.fin,sections:s.sections.join(', '),code:s.code,cours:nomCours(s),profs:s.profs.join(', '),local:s.local});
  const paires=[];Object.values(PAR_DATE).forEach(l=>{const b=l.filter(bloque);for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){const a=b[i],c=b[j];if(chev(a,c)){const rr=raisons(a,c);if(rr.length)paires.push({raisons:rr,a:fiche(a),b:fiche(c)});}}});
  return {au:AUJOURDHUI,conflits:conflits().liste,paires,conges:D.seances.filter(s=>bloque(s)&&conge(s.date)).map(fiche),depassements:D.ues.filter(u=>u.periodes&&avancement(u).reste < -3).map(u=>({section:u.section,code:u.code,nom:u.nom,profs:u.profs,attribue:u.periodes,prevu:avancement(u).prev,exces:-avancement(u).reste})),nonPlanifiees:D.ues.filter(u=>u.periodes&&!D.seances.some(s=>s.ue===u.id&&actif(s))).map(u=>({section:u.section,code:u.code,nom:u.nom,profs:u.profs})),sansProf:D.seances.filter(s=>bloque(s)&&!s.profs.length).map(fiche),sansLocal:D.seances.filter(s=>bloque(s)&&!s.local).map(fiche),suspens:D.suspens};
 });}finally{await nav.close();}
 const groupes={};for(const x of r.paires){const k=x.raisons.map(z=>z.texte).join(' ; ')+' | '+x.a.debut+'-'+x.a.fin+' / '+x.b.debut+'-'+x.b.fin+' | '+x.a.code+' ('+x.a.profs+') / '+x.b.code+' ('+x.b.profs+')'; (groupes[k]||=[]).push(x.a.date);}
 const lignes=['# Alertes restantes dans les horaires IFC','',`Contrôle du ${r.au}. Données locales, lecture seule. Les alertes de périodes et les notes sont à vérifier : elles ne prouvent pas toutes une erreur.`, '',`Conflits affichés : ${r.conflits.length} sur l’année, dont ${r.conflits.filter(x=>x.date>=r.au).length} à partir du ${r.au}.`, '', '## Conflits par cours et créneau'];
 for(const [k,dates] of Object.entries(groupes))lignes.push('',`### ${k}`,`${dates.length} occurrence(s) : ${dates.sort().join(', ')}`);
 const table=(titre,arr,cols)=>{lignes.push('',`## ${titre} (${arr.length})`,'',`| ${cols.join(' | ')} |`,`| ${cols.map(()=>'---').join(' | ')} |`);for(const a of arr)lignes.push('| '+cols.map(k=>String(Array.isArray(a[k])?a[k].join(', '):a[k]??'').replaceAll('|','/').replace(/\r?\n/g,' ')).join(' | ')+' |');};
 table('Cours pendant les congés',r.conges,['date','debut','fin','sections','code','profs','local']);
 table('Dépassements de plus de 3 périodes',r.depassements.map(x=>({...x,prevu:+x.prevu.toFixed(2),exces:+x.exces.toFixed(2)})),['section','code','nom','profs','attribue','prevu','exces']);
 table('UE sans séance planifiée',r.nonPlanifiees,['section','code','nom','profs']);
 table('Activités sans professeur renseigné',r.sansProf,['date','debut','sections','code','cours','local']);
 table('Activités sans local renseigné',r.sansLocal,['date','debut','sections','code','cours','profs']);
 table('Notes en suspens',r.suspens,['titre','detail']);
 const out=path.join(__dirname,'../_exports');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'alertes-restantes-2026-10-12.md'),lignes.join('\n')+'\n');
 console.log(JSON.stringify({au:r.au,conflits:r.conflits.length,futurs:r.conflits.filter(x=>x.date>=r.au).length,groupes,conges:r.conges,depassements:r.depassements,nonPlanifiees:r.nonPlanifiees,sansProf:r.sansProf.length,sansLocal:r.sansLocal.length,suspens:r.suspens},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
