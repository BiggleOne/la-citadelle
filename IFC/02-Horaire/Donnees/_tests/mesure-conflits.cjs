const path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const p=await b.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));
await p.goto(pathToFileURL(path.join(__dirname,'../app/index.html')).href);
const r=await p.evaluate(()=>{const c=conflits();const parType={};const parSection={};
 c.liste.forEach(x=>{x.texte.split(' ; ').forEach(t=>{const ty=/a deux cours en même temps \(/.test(t)&&/^[A-Z]/.test(t)&&!/Le local/.test(t)?(D.profs.some(p=>t.startsWith(p.nom))?'prof':'section'):/Le local/.test(t)?'local':'?';parType[ty]=(parType[ty]||0)+1;});parSection[x.section]=(parSection[x.section]||0)+1;});
 const ex={};c.liste.forEach(x=>{const k=x.section;if(!ex[k])ex[k]=[];if(ex[k].length<3)ex[k].push(x.date+' '+x.debut+' : '+x.texte);});
 return {total:c.liste.length,seancesTouchees:c.ids.size,parType,parSection,exemples:ex,annee:ANNEE,pendantConge:D.seances.filter(s=>bloque(s)&&conge(s.date)).length};});
console.log(JSON.stringify(r,null,1));console.log('erreurs:',err);await b.close();})();
