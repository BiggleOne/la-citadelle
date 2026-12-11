const path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const p=await b.newPage();
await p.goto(pathToFileURL(path.join(__dirname,'../app/index.html')).href);
const r=await p.evaluate(()=>{const out=[];etat.admin=true;
 const cas=[['accueil'],['liste','section','fiches'],['liste','section','ensemble'],['liste','prof'],['liste','local'],['locaux'],['donnees']];
 for(const enc of [false,true]){etat.encodage=enc;
  for(const c of cas){try{etat.page=c[0];if(c[1])etat.liste=c[1];etat.listeVue=c[2]||'fiches';rendre();out.push('ok '+c.join('/')+' enc='+enc)}catch(e){out.push('ERREUR '+c.join('/')+' enc='+enc+' : '+e.message+' | '+(e.stack||'').split('\n')[1])}}
  for(const t of [['section','Educ 1A'],['prof','PARIS N.'],['local','304']])for(const v of ['semaine','annee','parcours']){try{etat.vue=v;etat.page='entite';etat.type=t[0];etat.id=t[1];rendre();out.push('ok '+t.join(':')+'/'+v+' enc='+enc)}catch(e){out.push('ERREUR '+t.join(':')+'/'+v+' enc='+enc+' : '+e.message+' | '+(e.stack||'').split('\n')[1])}}
  for(const o of Object.keys(TYPES)){try{etat.page='donnees';etat.onglet=o;rendre();}catch(e){out.push('ERREUR donnees/'+o+' : '+e.message)}}}
 return out.filter(x=>x.startsWith('ERREUR'));});
console.log(r.length?r.join('\n'):'aucune erreur');await b.close();})();
