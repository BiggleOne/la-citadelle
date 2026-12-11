// Test automatique de « Hub IFC.html » (développement uniquement). node _tests/hub.cjs "<dossier 04 - App IFC>" "<dossier captures>"
// Les fichiers sont servis depuis un dossier virtuel du navigateur : rien n'est écrit dans le vrai dossier.
const {chromium}=require(require('path').join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const fs=require('fs'),path=require('path');const root=process.argv[2],shots=process.argv[3];
const SUB=fs.existsSync(path.join(root,'Fichiers du hub'))?path.join(root,'Fichiers du hub'):root,PG=SUB===root?'_pages/':encodeURIComponent('Fichiers du hub')+'/_pages/';
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const p=await b.newPage({viewport:{width:1600,height:950}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|404/.test(m.text()))errs.push(m.text())});
 p.on('dialog',d=>{errs.push('DIALOG');d.dismiss()});
 const files={'gips_2026-2027.json':fs.readFileSync(path.join(SUB,'data/gips_2026-2027.json'),'utf8'),'horaire_donnees.js':fs.readFileSync(path.join(SUB,'data/horaire_donnees.js'),'utf8')};
 const B64=fs.existsSync(path.join(SUB,'data/dotation_ifc_copie.xlsx'))?fs.readFileSync(path.join(SUB,'data/dotation_ifc_copie.xlsx')).toString('base64'):'';
 await p.addInitScript(([F,B])=>{window.showDirectoryPicker=async()=>{const r=await navigator.storage.getDirectory();
   if(!sessionStorage.w){sessionStorage.w=1;for await(const [n] of r.entries())await r.removeEntry(n,{recursive:true});}
   const d=await r.getDirectoryHandle('data',{create:true});for(const [n,t] of Object.entries(F)){const w=await(await d.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close()}
   if(B){const bin=Uint8Array.from(atob(B),c=>c.charCodeAt(0));const w=await(await d.getFileHandle('dotation_ifc_copie.xlsx',{create:true})).createWritable();await w.write(bin);await w.close()}
   return r};if(!sessionStorage.w){indexedDB.deleteDatabase('app-ifc');localStorage.clear()}},[files,B64]);
 const srv=require('http').createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});s.end(d)})}).listen(8770);
 await p.goto('http://localhost:8770/Hub%20IFC.html');await p.fill('#hubWho','Test');await p.click('#hubOpen');
 await p.waitForSelector('#hubDash:not([hidden])',{timeout:40000}).catch(async e=>{console.log('ERR',await p.textContent('#hubErr'),errs);throw e});await p.waitForTimeout(1500);
 const txt=async s=>(await p.textContent(s)).replace(/\s+/g,' ').trim();
 console.log('ACCUEIL',(await txt('#hubDash')).slice(0,900));await p.screenshot({path:shots+'/hub_accueil.png'});
 await p.click('#hubNav a[data-v=controle]');await p.waitForTimeout(800);console.log('CONTROLE lignes',await p.$$eval('#ctrl-tbl tbody tr[data-id]',t=>t.length),'titre',await txt('#mod-ctrl .brand'));
 await p.fill('#ctrl-tbl tr[data-id="4BCAS-1-A"] input[data-c=note]','note hub');await p.press('#ctrl-tbl tr[data-id="4BCAS-1-A"] input[data-c=note]','Enter');await p.waitForTimeout(1500);console.log('save ctrl',await txt('#ctrl-saveState'));
 await p.screenshot({path:shots+'/hub_controle.png'});
 await p.click('#hubNav a[data-v=dotation]');await p.waitForTimeout(2000);console.log('DOTATION',(await txt('#ctrl-dotk')).slice(0,200),'| table visible',await p.isVisible('#ctrl-twd'),'| ctrl table cachee',!(await p.isVisible('#ctrl-twc')));
 await p.screenshot({path:shots+'/hub_dotation.png'});
 await p.click('#hubNav a[data-v=annee]');await p.waitForTimeout(500);console.log('PREP formulaire',await p.isVisible('#prep-vNew'));
 await p.check('input[name=mode][value=copie]');await p.click('#prep-btnCreer');await p.waitForSelector('#prep-vAnnee:not([hidden])',{timeout:30000});await p.waitForTimeout(1500);console.log('PREP',(await txt('#prep-aInfo')).slice(0,160));
 await p.click('#hubNav a[data-v=grille]');await p.waitForTimeout(800);await p.selectOption('#prep-gSec','TBJ1A');console.log('GRILLE',(await txt('#prep-gTot')));
 await p.click('#prep-brushes .br[data-b="TBJ1A#4"]');await p.keyboard.press('Control+z');console.log('toast',await txt('#prep-toast'));
 await p.screenshot({path:shots+'/hub_grille.png'});
 await p.click('#hubNav a[data-v=offre]');await p.waitForTimeout(500);console.log('OFFRE orgs',await p.$$eval('#prep-tOrgs tr',t=>t.length-1));
 await p.click('#hubNav a[data-v=bascule]');await p.waitForTimeout(800);console.log('BASCULE',(await txt('#prep-checks')).slice(0,160));
 await p.click('#hubNav a[data-v=suivi]');await p.waitForTimeout(300);console.log('SUIVI visible',await p.isVisible('#mod-suivi h1'));
 await p.click('#hubNav a[data-v=accueil]');await p.waitForTimeout(2500);console.log('ACCUEIL 2',(await txt('#hubDash')).slice(0,700));
 console.log('sources ctrl',await p.$$eval('#ctrl-selSource option',o=>o.map(x=>x.textContent)));
 await p.setViewportSize({width:390,height:800});await p.screenshot({path:shots+'/hub_mobile.png'});console.log('largeur mobile',await p.evaluate(()=>document.documentElement.scrollWidth));
 console.log('erreurs',errs);await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
