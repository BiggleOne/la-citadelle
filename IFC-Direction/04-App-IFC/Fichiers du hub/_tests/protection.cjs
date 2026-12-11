// Vérifie la séparation entre le vrai hub et le hub de test (développement uniquement, dossiers virtuels du navigateur).
// node _tests/protection.cjs "<dossier contenant Hub IFC.html>" "<dossier contenant Hub IFC (TEST).html>"
const {chromium}=require(require('path').join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const fs=require('fs'),path=require('path');const vrai=process.argv[2],test=process.argv[3];
const data=d=>({'gips_2026-2027.json':fs.readFileSync(path.join(d,'Fichiers du hub/data/gips_2026-2027.json'),'utf8'),'horaire_donnees.js':fs.readFileSync(path.join(d,'Fichiers du hub/data/horaire_donnees.js'),'utf8')});
async function essai(b,racine,page,port,avecRepere){
  const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(([F,R])=>{window.showDirectoryPicker=async()=>{const r=await navigator.storage.getDirectory();for await(const [n] of r.entries())await r.removeEntry(n,{recursive:true});
    const s=await r.getDirectoryHandle('Fichiers du hub',{create:true}),d=await s.getDirectoryHandle('data',{create:true});
    for(const [n,t] of Object.entries(F)){const w=await(await d.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close()}
    if(R){const w=await(await s.getFileHandle('DOSSIER DE TEST.txt',{create:true})).createWritable();await w.write('test');await w.close()}
    return r}},[data(racine),avecRepere]);
  const srv=require('http').createServer((q,s)=>{const f=path.join(racine,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});s.end(d)})}).listen(port);
  await p.goto(`http://localhost:${port}/`+encodeURIComponent(page));await p.click('#hubOpen');
  await Promise.race([p.waitForSelector('#hubDash:not([hidden])',{timeout:40000}),p.waitForFunction(()=>document.getElementById('hubErr').textContent,null,{timeout:40000})]).catch(()=>{});
  const r={ouvert:await p.isVisible('#hubDash'),erreur:await p.textContent('#hubErr'),bandeau:await p.isVisible('#hubTest'),bases:(await p.evaluate(async()=>(await indexedDB.databases()).map(x=>x.name))).join(','),errs};
  await p.close();srv.close();return r;
}
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  console.log('hub TEST sur dossier de test  ',JSON.stringify(await essai(b,test,'Hub IFC (TEST).html',8781,true)));
  console.log('hub TEST sur dossier sans repère',JSON.stringify(await essai(b,test,'Hub IFC (TEST).html',8782,false)));
  console.log('vrai hub sur dossier de test   ',JSON.stringify(await essai(b,vrai,'Hub IFC.html',8783,true)));
  console.log('vrai hub sur vrai dossier      ',JSON.stringify(await essai(b,vrai,'Hub IFC.html',8784,false)));
  await b.close()})().catch(e=>{console.error(e);process.exit(1)});
