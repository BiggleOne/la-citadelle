// Test automatique de « App IFC.html » (développement uniquement).
// node _tests/page.cjs "<dossier 04 - App IFC>" "<dossier captures>"
// Les fichiers sont servis depuis un dossier virtuel du navigateur : rien n'est écrit dans le vrai dossier.
const {chromium}=require(require('path').join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const fs=require('fs'),path=require('path');
const root=process.argv[2],shots=process.argv[3];
const SUB=fs.existsSync(path.join(root,'Fichiers du hub'))?path.join(root,'Fichiers du hub'):root,PG=SUB===root?'_pages/':encodeURIComponent('Fichiers du hub')+'/_pages/';
(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const p=await b.newPage({viewport:{width:1600,height:950}});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts/.test(m.text()))errs.push(m.text())});
 const files={'gips_2026-2027.json':fs.readFileSync(path.join(SUB,'data/gips_2026-2027.json'),'utf8'),'horaire_donnees.js':fs.readFileSync(path.join(SUB,'data/horaire_donnees.js'),'utf8')};
 await p.addInitScript(F=>{window.showDirectoryPicker=async()=>{const r=await navigator.storage.getDirectory();
   if(!sessionStorage.w){sessionStorage.w=1;for await(const [n] of r.entries())await r.removeEntry(n,{recursive:true});}
   const d=await r.getDirectoryHandle('data',{create:true});for(const [n,t] of Object.entries(F)){const w=await(await d.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close()}
   r.requestPermission=async()=>'granted';return r};if(!sessionStorage.w)indexedDB.deleteDatabase('app-ifc');},files);
 const srv=require('http').createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});s.end(d)})}).listen(8766);
 await p.goto('http://localhost:8766/'+PG+'App%20IFC.html');p.on('dialog',d=>{errs.push('DIALOG '+d.message());d.dismiss()});
 await p.fill('#who','Test');await p.click('#btnOpen');
 await p.waitForSelector('#app:not([hidden])',{timeout:15000}).catch(async e=>{console.log('gate',await p.textContent('#gateErr'));throw e});
 console.log('lignes',await p.$$eval('#tbl tbody tr[data-id]',t=>t.length));
 console.log('chips',(await p.textContent('#chips')).replace(/\s+/g,' '));
 console.log('kpi',(await p.textContent('#kpis')).replace(/\s+/g,' '));
 const ligne=async id=>(await p.textContent(`tr[data-id="${id}"]`)).replace(/\s+/g,' ').trim();
 for(const id of ['2LN1-1-A','4EITB-1-A','4STB-1-A','4MA1-1-A','4EDC-1-A','4III-1-A'])console.log(' ',await ligne(id));
 // filtre section TBJ1A
 await p.selectOption('#fSec','TBJ1A');console.log('TBJ1A',await p.$$eval('#tbl tbody tr[data-id]',t=>t.length),(await p.textContent('#tbl tfoot')).replace(/\s+/g,' '));
 await p.screenshot({path:shots+'/tbj1a.png'});
 // accepter l'ecart 2LN1, saisir un retenu sur 4BCAS, reprendre la proposition sur 4EDC
 await p.click('button[data-a=ok][data-id="2LN1-1-A"]');
 await p.fill('tr[data-id="4BCAS-1-A"] input[data-c=r26]','15');await p.press('tr[data-id="4BCAS-1-A"] input[data-c=r26]','Enter');
 await p.fill('tr[data-id="4BCAS-1-A"] input[data-c=note]','Test de saisie');await p.press('tr[data-id="4BCAS-1-A"] input[data-c=note]','Enter');
 await p.click('button[data-a=prop][data-id="4EDC-1-A"]');
 await p.fill('tr[data-id="4MA1-1-A"] input[data-c=r26]','999');await p.press('tr[data-id="4MA1-1-A"] input[data-c=r26]','Enter');
 console.log('toast',await p.textContent('#toast'));
 await p.waitForTimeout(2500);
 for(const id of ['2LN1-1-A','4BCAS-1-A','4EDC-1-A','4MA1-1-A'])console.log(' apres',await ligne(id));
 console.log('save',await p.textContent('#saveState'));
 const book=await p.evaluate(async()=>{const r=await navigator.storage.getDirectory();const f=await(await r.getFileHandle('App_IFC.xlsx')).getFile();const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});return XLSX.utils.sheet_to_json(wb.Sheets.Saisies)});
 console.log('xlsx',JSON.stringify(book));
 // rechargement : persistance
 await p.reload();await p.click('#btnOpen');await p.waitForSelector('#app:not([hidden])',{timeout:15000});
 await p.selectOption('#fSec','TBJ1A');
 for(const id of ['2LN1-1-A','4BCAS-1-A','4EDC-1-A'])console.log(' reload',await ligne(id));
 // export
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#btnExport')]);await dl.saveAs(shots+'/export.xlsx');console.log('export',dl.suggestedFilename());
 await p.selectOption('#fSec','');await p.click('.chip[data-st=all]');
 await p.screenshot({path:shots+'/tout.png'});
 await p.setViewportSize({width:390,height:800});await p.screenshot({path:shots+'/mobile.png'});
 console.log('erreurs',errs);await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
