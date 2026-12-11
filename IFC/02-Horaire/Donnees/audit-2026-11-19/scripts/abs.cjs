const path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const PREPA=fs.readFileSync('ecrans.cjs','utf8').match(/const PREPA = `([\s\S]*?)`;/)[1];
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});
for(const [f,nom] of [['site/Prive/index.html','ANCIENNE'],['site/Prive/_previews/Index-frise/preview-scroll.html','NOUVELLE']]){
const ctx=await b.newContext({viewport:{width:1366,height:768}});await ctx.addInitScript(()=>{try{sessionStorage.setItem('horaires-admin','1');sessionStorage.setItem('horaires-index-frise-admin','1')}catch(e){}});const p=await ctx.newPage();await p.goto(pathToFileURL(path.resolve(f)).href);await p.waitForTimeout(700);await p.evaluate(PREPA);await p.waitForTimeout(300);
const r=await p.evaluate(async()=>{const out={};
 const scan=()=>({ajout:document.querySelectorAll('[data-abs-ajout]').length,modif:document.querySelectorAll('[data-abs-modif]').length,suppr:document.querySelectorAll('[data-abs-suppr]').length,boutonsAbs:[...document.querySelectorAll('button')].filter(b=>/absence/i.test(b.textContent)&&b.getBoundingClientRect().width>0).map(b=>b.textContent.trim().slice(0,40))});
 for(const pg of ['accueil','suivi','donnees']){if(!PAGES[pg]){out[pg]='(page absente)';continue}etat.page=pg;rendre();await new Promise(r=>setTimeout(r,150));out[pg]=scan();}
 // prof absent : fiche prof
 Object.assign(etat,{page:'entite',type:'prof',id:D.absences[0]?.prof||profsNoms()[0],vue:'semaine',v4Legacy:false});rendre();await new Promise(r=>setTimeout(r,150));out.ficheProf=scan();
 // fiche cours
 const se=D.seances.find(s=>s.ue&&s.date>=AUJOURDHUI);ouvrirFicheCours(se.ue,se.sections[0]);await new Promise(r=>setTimeout(r,200));out.ficheCours=scan();fermer();
 // ouvrirSeance
 ouvrirSeance(se.id);await new Promise(r=>setTimeout(r,200));out.seance=scan();fermer();
 out.nbAbsences=D.absences.length;return out});
console.log('== '+nom);for(const [k,v] of Object.entries(r))console.log('  '+k+': '+JSON.stringify(v));await ctx.close()}
await b.close()})();
