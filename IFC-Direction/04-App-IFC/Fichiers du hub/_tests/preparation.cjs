// Test automatique de « Préparation de l'année.html » et de la lecture de la préparation par « App IFC.html ». node _tests/preparation.cjs "<dossier 04 - App IFC>" "<dossier captures>". Rien n'est écrit dans le vrai dossier (dossier virtuel du navigateur).
const {chromium}=require(require('path').join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const fs=require('fs'),path=require('path');const root=process.argv[2],shots=process.argv[3];
const SUB=fs.existsSync(path.join(root,'Fichiers du hub'))?path.join(root,'Fichiers du hub'):root,PG=SUB===root?'_pages/':encodeURIComponent('Fichiers du hub')+'/_pages/';
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const p=await b.newPage({viewport:{width:1600,height:950}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|404/.test(m.text()))errs.push(m.text())});
 p.on('dialog',d=>{errs.push('DIALOG');d.dismiss()});
 const files={'gips_2026-2027.json':fs.readFileSync(path.join(SUB,'data/gips_2026-2027.json'),'utf8'),'horaire_donnees.js':fs.readFileSync(path.join(SUB,'data/horaire_donnees.js'),'utf8')};
 await p.addInitScript(F=>{window.showDirectoryPicker=async()=>{const r=await navigator.storage.getDirectory();
   if(!sessionStorage.w){sessionStorage.w=1;for await(const [n] of r.entries())await r.removeEntry(n,{recursive:true});}
   const d=await r.getDirectoryHandle('data',{create:true});for(const [n,t] of Object.entries(F)){const w=await(await d.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close()}
   r.requestPermission=async()=>'granted';return r};if(!sessionStorage.w){indexedDB.deleteDatabase('app-ifc');localStorage.clear()}},files);
 const srv=require('http').createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});s.end(d)})}).listen(8768);
 await p.goto('http://localhost:8768/'+PG+encodeURIComponent("Préparation de l'année.html"));await p.fill('#who','Test');await p.click('#btnOpen');
 await p.waitForSelector('#vNew:not([hidden])',{timeout:15000});console.log('form',await p.inputValue('#nAnnee'),await p.inputValue('#nDeb'),await p.inputValue('#nFin'));
 await p.check('input[name=mode][value=copie]');await p.click('#btnCreer');await p.waitForSelector('#tabs:not([hidden])',{timeout:20000});await p.waitForTimeout(1500);
 console.log('annee',(await p.textContent('#aInfo')).replace(/\s+/g,' '),'| save',await p.textContent('#saveState'));
 console.log('conges',await p.$$eval('#tConges tr',t=>t.length-1));
 // grille TBJ1A
 await p.click('#tabs button[data-t=grille]');await p.selectOption('#gSec','TBJ1A');
 const br=async id=>(await p.textContent(`.br[data-b="${id}"]`)).replace(/\s+/g,' ').trim();
 console.log(await br('TBJ1A#4'));console.log((await p.textContent('#gTot')).replace(/\s+/g,' '));
 // gomme toutes les cases de 4MA1 puis prolonger
 const ma=await p.evaluate(()=>{const n=S.P.seances.length;S.P.seances=S.P.seances.filter(s=>s.ue!=='TBJ1A#4'||s.type==='2e session');buildBusy();renderGrid();renderSideG();return n-S.P.seances.length});console.log('retirees',ma);
 await p.click('.br[data-b="TBJ1A#4"]');
 const k=await p.evaluate(()=>{const d=days().find(d=>new Date(d+'T12:00').getDay()===4&&d>='2027-09-28');return d+'|0'});
 await p.click(`td.c[data-k="${k}"]`,{modifiers:['Shift']});console.log('toast',await p.textContent('#toast'));console.log(await br('TBJ1A#4'));
 await p.screenshot({path:shots+'/prep_grille.png'});
 // offre : ajouter une UE du catalogue
 await p.click('#tabs button[data-t=offre]');console.log('orgs',await p.$$eval('#tOrgs tr',t=>t.length-1));
 await p.click('#btnAddUE');await p.fill('#dQ','4MA1');await p.click('#dCat div[data-c]');console.log('org propose',await p.inputValue('#dOrg'),await p.textContent('#dInfo'));
 await p.selectOption('#dSec','TBJ1A');await p.click('#ovYes');console.log('toast',await p.textContent('#toast'),'orgs',await p.$$eval('#tOrgs tr',t=>t.length-1));
 await p.screenshot({path:shots+'/prep_offre.png'});
 // controles + bascule
 await p.click('#tabs button[data-t=bascule]');console.log((await p.textContent('#checks')).replace(/\s+/g,' ').slice(0,900));
 await p.click('#btnBascule');await p.click('#ovYes');await p.waitForTimeout(1500);console.log('bascule',(await p.textContent('#basculeRes')).replace(/\s+/g,' '));
 const D=await p.evaluate(async()=>{const r=await navigator.storage.getDirectory();const t=await(await(await(await(await r.getDirectoryHandle('_exports')).getDirectoryHandle('bascule_2027-2028')).getFileHandle('donnees.js')).getFile()).text();const D=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));return{keys:Object.keys(D),annee:D.annee,n:D.seances.length,s0:D.seances[0],ue0:D.ues[0],sec:D.sections.length,conges:D.conges[0],pref:t.slice(0,18)}});
 console.log(JSON.stringify(D));
 await p.screenshot({path:shots+'/prep_bascule.png'});
 await p.waitForTimeout(1500);console.log('save',await p.textContent('#saveState'));
 // page de controle sur la preparation
 await p.goto('http://localhost:8768/'+PG+'App%20IFC.html');await p.click('#btnOpen');await p.waitForSelector('#app:not([hidden])',{timeout:20000}).catch(async e=>{console.log('gate',await p.textContent('#gateErr'));throw e});
 console.log('sources',await p.$$eval('#selSource option',o=>o.map(x=>x.textContent)));
 await p.selectOption('#selSource','2027-2028');await p.waitForTimeout(2500);
 console.log('src',(await p.textContent('#src')).replace(/\s+/g,' '));console.log('kpi',(await p.textContent('#kpis')).replace(/\s+/g,' '));console.log('chips',(await p.textContent('#chips')).replace(/\s+/g,' '));
 const lg=async id=>(await p.textContent(`tr[data-id="${id}"]`)).replace(/\s+/g,' ').trim();
 for(const id of ['4MA1-1-A','4MA1-2-A','4EITB-1-A','4CPDB-1-A'])console.log(' ',await lg(id).catch(()=>'absent '+id));
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#btnExport')]);await dl.saveAs(shots+'/export_prep.xlsx');console.log('export',dl.suggestedFilename());
 await p.screenshot({path:shots+'/controle_prep.png'});
 await p.selectOption('#selSource','service');await p.waitForTimeout(1500);console.log('retour service',(await p.textContent('#chips')).replace(/\s+/g,' '));
 await p.goto('http://localhost:8768/'+PG+encodeURIComponent("Préparation de l'année.html"));
 // rechargement
 await p.click('#btnOpen');await p.waitForSelector('#tabs:not([hidden])',{timeout:20000});
 await p.click('#tabs button[data-t=grille]');await p.selectOption('#gSec','TBJ1A');console.log('reload',await br('TBJ1A#4'));
 const book=await p.evaluate(async()=>{const r=await navigator.storage.getDirectory();const a=[];for await(const [n] of r.entries())a.push(n);return a});console.log('fichiers',book);
 console.log('erreurs',errs);await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
