const {chromium}=require(require('path').join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const fs=require('fs'),path=require('path');const root=process.argv[2],shots=process.argv[3];
(async()=>{
 const srv=require('http').createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});s.end(d)})}).listen(8766);
 const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const p=await b.newPage({viewport:{width:1500,height:950}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const json=fs.readFileSync(path.join(root,'data/gips_2026-2027.json'),'utf8');
 await p.addInitScript(j=>{window.showDirectoryPicker=async()=>{const r=await navigator.storage.getDirectory();
   if(!sessionStorage.w){sessionStorage.w=1;for await(const [n] of r.entries())await r.removeEntry(n,{recursive:true});}
   const d=await r.getDirectoryHandle('data',{create:true});const w=await(await d.getFileHandle('gips_2026-2027.json',{create:true})).createWritable();await w.write(j);await w.close();
   r.requestPermission=async()=>'granted';return r};if(!sessionStorage.w)indexedDB.deleteDatabase('dotation-ifc');},json);
 await p.goto('http://localhost:8766/Dotation%20IFC.html');await p.fill('#who','Test');await p.click('#btnOpen');await p.waitForSelector('#app:not([hidden])');
 const rows=()=>p.$$eval('#tbl tbody tr[data-id]',t=>t.length);
 await p.click('th[data-k=admin]');console.log('tri admin',await p.$$eval('#tbl td.adm',t=>t.slice(0,6).map(x=>x.textContent)));
 await p.click('button[data-a=excl][data-id="01NCCA"]');console.log("apres exclusion",await rows(),await p.textContent(".chip[data-st=off]"),await p.textContent("tr[data-id=\"01NCCA\"] td.r"));
 await p.click('.chip[data-st=off]');console.log('retirees',await rows());await p.click('.chip[data-st=all]');
 await p.check('#grp');console.log('groupes',await p.$$eval('#tbl tr.gh .gt',t=>t.length),'lignes',await rows());
 await p.click('button[data-a=prop][data-id="014FGFA"]');
 const dup=await p.$$eval('tr[data-id="014FGFA"] input[data-c=dotN]',i=>i.map(x=>x.value));console.log('doublon FGFA',dup);
 await p.fill('tr[data-id="014FGFA"] >> nth=0 >> input[data-c=fseN]','5');await p.press('tr[data-id="014FGFA"] >> nth=0 >> input[data-c=fseN]','Tab');
 console.log('sync',await p.$$eval('tr[data-id="014FGFA"] input[data-c=fseN]',i=>i.map(x=>x.value)),'pied',await p.textContent('#tbl tfoot td:nth-child(8)'));
 console.log('gh',(await p.textContent('#tbl tr.gh')).replace(/\s+/g,' '));
 await p.selectOption('#fSec',{index:2});console.log('filtre section',await rows(),await p.$$eval('#tbl tr.gh .gt',t=>t.map(x=>x.textContent)));
 await p.screenshot({path:shots+'/group.png'});
 await p.waitForTimeout(1500);console.log('save',await p.textContent('#saveState'),'erreurs',errs);await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
