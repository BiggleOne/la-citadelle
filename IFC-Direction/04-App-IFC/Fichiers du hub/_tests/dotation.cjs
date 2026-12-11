// Test automatique de la vue Dotation de « App IFC.html » (avec une préparation 2027-2028 créée dans un dossier virtuel). node _tests/dotation.cjs "<dossier 04 - App IFC>" "<dossier captures>"
const {chromium}=require(require('path').join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const fs=require('fs'),path=require('path');const root=process.argv[2],shots=process.argv[3];
const SUB=fs.existsSync(path.join(root,'Fichiers du hub'))?path.join(root,'Fichiers du hub'):root,PG=SUB===root?'_pages/':encodeURIComponent('Fichiers du hub')+'/_pages/';
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const p=await b.newPage({viewport:{width:1600,height:950}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|404/.test(m.text()))errs.push(m.text())});
 const files={'gips_2026-2027.json':fs.readFileSync(path.join(SUB,'data/gips_2026-2027.json'),'utf8'),'horaire_donnees.js':fs.readFileSync(path.join(SUB,'data/horaire_donnees.js'),'utf8')};
 const B64=fs.readFileSync(path.join(SUB,'data/dotation_ifc_copie.xlsx')).toString('base64');
 await p.addInitScript(([F,B])=>{window.showDirectoryPicker=async()=>{const r=await navigator.storage.getDirectory();
   if(!sessionStorage.w){sessionStorage.w=1;for await(const [n] of r.entries())await r.removeEntry(n,{recursive:true});}
   const d=await r.getDirectoryHandle('data',{create:true});for(const [n,t] of Object.entries(F)){const w=await(await d.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close()}
   {const bin=Uint8Array.from(atob(B),c=>c.charCodeAt(0));const w=await(await d.getFileHandle('dotation_ifc_copie.xlsx',{create:true})).createWritable();await w.write(bin);await w.close()}
   r.requestPermission=async()=>'granted';return r};if(!sessionStorage.w){indexedDB.deleteDatabase('app-ifc');localStorage.clear()}},[files,B64]);
 const srv=require('http').createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});s.end(d)})}).listen(8769);
 // 1. preparation 2027-2028 (copie)
 await p.goto('http://localhost:8769/'+PG+encodeURIComponent("Préparation de l'année.html"));await p.click('#btnOpen');await p.waitForSelector('#vNew:not([hidden])',{timeout:15000});
 await p.check('input[name=mode][value=copie]');await p.click('#btnCreer');await p.waitForSelector('#tabs:not([hidden])',{timeout:20000});await p.waitForTimeout(1500);
 // 2. controle -> dotation
 await p.goto('http://localhost:8769/'+PG+'App%20IFC.html');await p.click('#btnOpen');await p.waitForSelector('#app:not([hidden])',{timeout:20000});
 await p.selectOption('#selSource','service');await p.waitForTimeout(800);
 await p.click('#vsw button[data-v=dot]');await p.waitForTimeout(2500);
 console.log('cartes',(await p.textContent('#dotk')).replace(/\s+/g,' '));
 await p.fill('[data-env="2026"][data-f=dot]','4500');await p.press('[data-env="2026"][data-f=dot]','Tab');await p.waitForTimeout(1500);
 console.log('apres enveloppe',(await p.textContent('#dotk')).replace(/\s+/g,' ').slice(0,260));
 const dump=await p.evaluate(()=>ventilerTout().map(({o,c,v})=>({g:o.g?.id,code:o.code,niv:v.niv,fin:v.fin,pc:v.pc,dotN:v.dotN,dotN1:v.dotN1,convN:v.convN,convN1:v.convN1,fseN:v.fseN,fseN1:v.fseN1,R26:c.R26,R27:c.R27})));
 fs.writeFileSync(shots+'/dot_dump.json',JSON.stringify(dump));
 await p.selectOption('#fSec','TBJ2');await p.waitForTimeout(800);console.log('TBJ2 pied',(await p.textContent('#tdot tfoot')).replace(/\s+/g,' '));
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#btnExport')]);await dl.saveAs(shots+'/dot_export.xlsx');console.log('export',dl.suggestedFilename());
 await p.screenshot({path:shots+'/dotation.png'});console.log('kpis visibles en vue dotation',await p.isVisible('#kpis'),'dotk',await p.isVisible('#dotk'));
 await p.selectOption('#fSec','');await p.selectOption('#selSource','2027-2028');await p.waitForTimeout(2500);console.log('prep cartes',(await p.textContent('#dotk')).replace(/\s+/g,' '));
 await p.click('#vsw button[data-v=ctrl]');console.log('retour controle lignes',await p.$$eval('#tbl tbody tr[data-id]',t=>t.length));
 const book=await p.evaluate(async()=>{const r=await navigator.storage.getDirectory();const f=await(await r.getFileHandle('App_IFC.xlsx')).getFile();const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});return XLSX.utils.sheet_to_json(wb.Sheets.Enveloppes)});console.log('enveloppes',JSON.stringify(book));
 console.log('erreurs',errs);await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
