// Parcourt les 4 dispositions du hub de test et prend des captures (développement uniquement, dossier virtuel du navigateur).
// node _tests/dispositions.cjs "<04 - App IFC TEST>" "<captures>"
const {chromium}=require(require('path').join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const fs=require('fs'),path=require('path');const root=process.argv[2],shots=process.argv[3],SUB=path.join(root,'Fichiers du hub');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const p=await b.newPage({viewport:{width:1500,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|404/.test(m.text()))errs.push(m.text())});
 const F={'gips_2026-2027.json':fs.readFileSync(path.join(SUB,'data/gips_2026-2027.json'),'utf8'),'horaire_donnees.js':fs.readFileSync(path.join(SUB,'data/horaire_donnees.js'),'utf8')};
 await p.addInitScript(F=>{window.showDirectoryPicker=async()=>{const r=await navigator.storage.getDirectory();
   if(!sessionStorage.w){sessionStorage.w=1;for await(const [n] of r.entries())await r.removeEntry(n,{recursive:true});}
   const s=await r.getDirectoryHandle('Fichiers du hub',{create:true}),d=await s.getDirectoryHandle('data',{create:true});
   for(const [n,t] of Object.entries(F)){const w=await(await d.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close()}
   const w=await(await s.getFileHandle('DOSSIER DE TEST.txt',{create:true})).createWritable();await w.write('test');await w.close();return r};
   if(!sessionStorage.w){indexedDB.deleteDatabase('app-ifc-test');localStorage.clear()}},F);
 const srv=require('http').createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});s.end(d)})}).listen(8790);
 await p.goto('http://localhost:8790/'+encodeURIComponent('Hub IFC (TEST).html'));await p.click('#hubOpen');await p.waitForSelector('#hubDash:not([hidden])',{timeout:40000});
 // préparation créée pour que les étapes aient du contenu
 await p.click('#hubNav a[data-v=annee]');await p.click('#prep-btnCreer');await p.waitForSelector('#prep-vAnnee:not([hidden])',{timeout:30000});await p.waitForTimeout(1000);
 const txt=async s=>(await p.textContent(s)).replace(/\s+/g,' ').trim();
 for(const d of [0,1,2,3]){
   await p.click(`#hubDisp button[data-d="${d}"]`);await p.waitForTimeout(2200);
   console.log(`== disposition ${d} | menu latéral visible : ${await p.isVisible('#hubNav')} | barre du haut : ${await p.isVisible('#hubTop')}`);
   if(d<2)console.log('   menu :',(await txt('#hubLinks')).slice(0,240));else console.log('   haut :',(await txt('#hubTop')).slice(0,200));
   if(d===2)console.log('   accueil :',(await txt('#hubDash')).slice(0,260));
   await p.screenshot({path:`${shots}/disp${d}_accueil.png`});
   // aller sur l'étape « UE et organisations »
   if(d<2)await p.click('#hubNav a[data-v=offre]');else if(d===2)await p.click('#hubDash .tache[data-go]');else await p.click('#hubTop .tn-tab:nth-of-type(3)');
   await p.waitForTimeout(800);if(d>=2)console.log('   étape :',(await txt('#hubTop')).slice(0,240));
   if(d>=2){const s=await p.$('#hubTop .tn-nav button.pri');if(s&&await s.isEnabled()){await s.click();await p.waitForTimeout(600);console.log('   après Suivant :',location=(await p.evaluate(()=>location.hash)))}}
   await p.screenshot({path:`${shots}/disp${d}_etape.png`});
   await p.evaluate(()=>location.hash='');
   if(d<2)await p.click('#hubNav a[data-v=accueil]');else await p.click('#hubTop [data-v=accueil]');await p.waitForTimeout(1500);
 }
 console.log('erreurs',errs);await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
