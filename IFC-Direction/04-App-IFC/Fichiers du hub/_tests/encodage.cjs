// Test du parcours du Directeur dans « Hub IFC.html » : nouvelle année depuis ses sections, organisations créées à la main,
// horaire, puis tableau d'encodage Gips. node _tests/encodage.cjs "<dossier 04 - App IFC>" "<dossier captures>". Rien n'est écrit dans le vrai dossier.
const {chromium}=require(require('path').join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const fs=require('fs'),path=require('path');const root=process.argv[2],shots=process.argv[3];
const SUB=fs.existsSync(path.join(root,'Fichiers du hub'))?path.join(root,'Fichiers du hub'):root,PG=SUB===root?'_pages/':encodeURIComponent('Fichiers du hub')+'/_pages/';
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const p=await b.newPage({viewport:{width:1600,height:950}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|404/.test(m.text()))errs.push(m.text())});
 p.on('dialog',d=>{errs.push('DIALOG');d.dismiss()});
 const files={'gips_2026-2027.json':fs.readFileSync(path.join(SUB,'data/gips_2026-2027.json'),'utf8'),'horaire_donnees.js':fs.readFileSync(path.join(SUB,'data/horaire_donnees.js'),'utf8')};
 await p.addInitScript(F=>{window.showDirectoryPicker=async()=>{const r=await navigator.storage.getDirectory();
   if(!sessionStorage.w){sessionStorage.w=1;for await(const [n] of r.entries())await r.removeEntry(n,{recursive:true});}
   const base=await r.getDirectoryHandle('Fichiers du hub',{create:true}),d=await base.getDirectoryHandle('data',{create:true}); /* comme sur T: on choisit la racine */ for(const [n,t] of Object.entries(F)){const w=await(await d.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close()}
   return r};if(!sessionStorage.w){indexedDB.deleteDatabase('app-ifc');localStorage.clear()}},files);
 const srv=require('http').createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/javascript'});s.end(d)})}).listen(8771);
 const txt=async s=>(await p.textContent(s)).replace(/\s+/g,' ').trim();
 await p.goto('http://localhost:8771/Hub%20IFC.html');await p.fill('#hubWho','Directeur');await p.click('#hubOpen');await p.waitForSelector('#hubDash:not([hidden])',{timeout:40000});
 // 1. nouvelle annee : mes sections, je cree les organisations
 await p.click('#hubNav a[data-v=annee]');console.log('mode par defaut',await p.$eval('#prep-nMode input:checked',i=>i.value));
 await p.click('#prep-btnCreer');await p.waitForSelector('#prep-vAnnee:not([hidden])',{timeout:30000});await p.waitForTimeout(1200);console.log('1.',(await txt('#prep-aInfo')).slice(0,170));
 // 2. organisations : 4MA1 dans TBJ1A, puis 4MA1 dans AUXI BF, puis 2LN1 dans TBJ1A
 await p.click('#hubNav a[data-v=offre]');
 const ajoute=async(ue,sec)=>{await p.click('#prep-btnAddUE');await p.fill('#prep-dQ',ue);await p.click(`#prep-dCat div[data-c="${ue}"]`);await p.selectOption('#prep-dSec',sec);
   const info=await txt('#prep-dInfo'),org=await p.inputValue('#prep-dOrg');await p.click('#prep-ovYes');console.log('  ajout',ue,sec,'n° org',org,'|',info.slice(0,140))};
 await ajoute('4MA1','TBJ1A');await ajoute('4MA1','AUXI BF');await ajoute('2LN1','TBJ1A');
 console.log('2. organisations',await p.$$eval('#prep-tOrgs tr',t=>t.slice(1).map(r=>r.innerText.split('\t').slice(0,4).join(' ').replace(/\s+/g,' '))));
 await p.selectOption('#prep-lSec','TBJ1A');await p.fill('#prep-tLines tr:nth-child(2) input[data-k=profs]','PIRLOT Ph.');await p.press('#prep-tLines tr:nth-child(2) input[data-k=profs]','Tab');
 // 3. horaire : 4MA1 le jeudi 30/09/2027 creneau 1, prolonger ; 2LN1 le lundi 04/10/2027 creneau 3, prolonger
 await p.click('#hubNav a[data-v=grille]');await p.selectOption('#prep-gSec','TBJ1A');
 const pinceau=async code=>p.click(`#prep-brushes .br:has-text("${code}")`);
 await pinceau('4MA1');await p.click('#prep-grid td.c[data-k="2027-09-30|0"]',{modifiers:['Shift']});console.log('3. ',await txt('#prep-toast'));
 await pinceau('2LN1');await p.click('#prep-grid td.c[data-k="2027-10-04|2"]',{modifiers:['Shift']});console.log('   ',await txt('#prep-toast'));
 await p.selectOption('#prep-gSec','AUXI BF');await pinceau('4MA1');await p.click('#prep-grid td.c[data-k="2028-01-11|1"]',{modifiers:['Shift']});console.log('   ',await txt('#prep-toast'));
 await p.screenshot({path:shots+'/enc_grille.png'});
 // 4. tableau general
 await p.click('#hubNav a[data-v=encodage]');await p.waitForTimeout(500);
 console.log('4. kpis',await txt('#prep-eKpis'));
 for(const r of await p.$$eval('#prep-tEnc tr',t=>t.slice(1).map(r=>[...r.querySelectorAll('td')].map(td=>td.querySelector('input')?td.querySelector('input').value:td.innerText).join(' | ').replace(/\s+/g,' '))))console.log('   ',r);
 // correction : retenu 2027 de 4MA1-1-A a 40, puis export
 await p.fill('#prep-tEnc tr[data-code="4MA1-1-A"] input[data-k=r1]','40');await p.press('#prep-tEnc tr[data-code="4MA1-1-A"] input[data-k=r1]','Tab');
 console.log('   apres saisie',(await txt('#prep-tEnc tr[data-code="4MA1-1-A"]')).slice(0,200));
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#prep-btnExpEnc')]);await dl.saveAs(shots+'/encodage_gips.xlsx');console.log('export',dl.suggestedFilename());
 await p.screenshot({path:shots+'/enc_tableau.png'});
 await p.click('#hubNav a[data-v=accueil]');await p.waitForTimeout(2500);console.log('5. accueil',(await txt('#hubDash .dc:nth-child(3)')));
 console.log('fichiers racine',await p.evaluate(async()=>{const r=await navigator.storage.getDirectory(),a=[],b=[];for await(const [n] of r.entries())a.push(n);for await(const [n] of (await r.getDirectoryHandle('Fichiers du hub')).entries())b.push(n);return a.join(',')+' | dans Fichiers du hub : '+b.join(',')}));
 console.log('erreurs',errs);await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
