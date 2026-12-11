const {chromium}=require(require('path').join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const fs=require('fs'),path=require('path');
const root=process.argv[2],shots=process.argv[3];
(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const p=await b.newPage({viewport:{width:1500,height:950}});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 const json=fs.readFileSync(path.join(root,'data/gips_2026-2027.json'),'utf8');
 await p.addInitScript(j=>{window.__J=j;window.showDirectoryPicker=async()=>{const r=await navigator.storage.getDirectory();
   if(!sessionStorage.w){sessionStorage.w=1;for await(const [n] of r.entries())await r.removeEntry(n,{recursive:true});}
   const d=await r.getDirectoryHandle('data',{create:true});const w=await(await d.getFileHandle('gips_2026-2027.json',{create:true})).createWritable();await w.write(j);await w.close();
   r.requestPermission=async()=>'granted';return r}; if(!sessionStorage.w)indexedDB.deleteDatabase('dotation-ifc');},json);
 const srv=require('http').createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});s.end(d)})}).listen(8765);await p.goto('http://localhost:8765/Dotation%20IFC.html');
p.on('dialog',d=>d.dismiss()); await p.fill('#who','Test');await p.click('#btnOpen');await p.waitForSelector('#app:not([hidden])',{timeout:8000}).catch(async e=>{console.log('gate',await p.textContent('#gateErr'));throw e});
 const cnt=await p.$$eval('#tbl tbody tr[data-id]',t=>t.length);console.log('lignes',cnt);
 // enveloppes
 await p.fill('[data-env="2026"]','10065');await p.press('[data-env="2026"]','Tab');
 // UE a cheval: 014LS8A 31/08/2026-25/01/2027, SS 120 => 150
 await p.click('button[data-a=prop][data-id="014LS8A"]');
 const v=await p.$$eval('tr[data-id="014LS8A"] input',i=>i.map(x=>x.value+(x.disabled?'D':'')));console.log('prop LS8A',v);
 await p.fill('tr[data-id="014LS8A"] input[data-c=convN]','10');await p.press('tr[data-id="014LS8A"] input[data-c=convN]','Enter');
 console.log('statut LS8A',await p.textContent('tr[data-id="014LS8A"] td.r'));
 // UE 2026 seule : 014CALFA cols N+1 desactivees
 console.log('CALFA',await p.$$eval('tr[data-id="014CALFA"] input',i=>i.map(x=>x.disabled?'D':'-').join('')));
 await p.click('#btnFill');await p.click('#ovYes');
 await p.waitForTimeout(2500);
 console.log('save',await p.textContent('#saveState'));
 console.log('kpi',(await p.textContent('#kpis')).replace(/\s+/g,' ').slice(0,400));
 await p.screenshot({path:shots+'/full.png'});await p.evaluate(async()=>{const r=await navigator.storage.getDirectory();const a=[];for await(const [n] of (await r.getDirectoryHandle('_archives',{create:true})).entries())a.push(n);console.log('ARCH '+a.length)});
 // relire le fichier ecrit
 const book=await p.evaluate(async()=>{const r=await navigator.storage.getDirectory();const f=await(await r.getFileHandle('Dotation_IFC.xlsx')).getFile();const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});
   const v=XLSX.utils.sheet_to_json(wb.Sheets.Ventilation);return{n:v.length,ls:v.find(x=>x.Groupe==='014LS8A'),P2:JSON.stringify(wb.Sheets.Ventilation.P2),F2:JSON.stringify(wb.Sheets.Ventilation.F2),D2e:JSON.stringify(wb.Sheets.Enveloppes.D2),env:XLSX.utils.sheet_to_json(wb.Sheets.Enveloppes),C2:JSON.stringify(wb.Sheets.Enveloppes.C2)}});
 console.log(JSON.stringify(book));const b64=await p.evaluate(async()=>{const r=await navigator.storage.getDirectory();const f=await(await r.getFileHandle('Dotation_IFC.xlsx')).getFile();const u=new Uint8Array(await f.arrayBuffer());let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s)});fs.writeFileSync(shots+'/book.xlsx',Buffer.from(b64,'base64'));
 // rechargement: persistance
 await p.reload();await p.click('#btnOpen');await p.waitForSelector('#app:not([hidden])',{timeout:8000}).catch(async e=>{console.log('gate',await p.textContent('#gateErr'));throw e});
 console.log('apres reload LS8A',await p.$$eval('tr[data-id="014LS8A"] input',i=>i.map(x=>x.value).join('|')),'env',await p.inputValue('[data-env="2026"]'));
 // filtre fin entre
 await p.click('.chip[data-st=both]');console.log('a cheval',await p.$$eval('#tbl tbody tr[data-id]',t=>t.length));
 await p.setViewportSize({width:390,height:800});await p.screenshot({path:shots+'/mobile.png'});
 console.log('erreurs',errs);await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
