const path=require('path'),{pathToFileURL}=require('url');const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});
for(const [f,nom] of [['site/Public/index.html','ANCIENNE secrétariat'],['site/Public/_previews/Index-frise/preview-scroll.html','NOUVELLE secrétariat'],['site/Public/_previews/Index-frise/profs.html','NOUVELLE profs']]){
const ctx=await b.newContext({viewport:{width:1366,height:768}});const p=await ctx.newPage();const pops=[];ctx.on('page',x=>pops.push(x));await p.goto(pathToFileURL(path.resolve(f)).href);await p.waitForTimeout(700);
const r={};
for(const [ecran,nav] of [['accueil',"etat.page='accueil'"],['section',"Object.assign(etat,{page:'entite',type:'section',id:D.sections[0].id,vue:'semaine'})"],['locaux',"etat.page='locaux'"]]){
await p.evaluate(n=>{try{fermer()}catch(e){};eval(n);rendre()},nav);await p.waitForTimeout(200);
const btns=await p.evaluate(()=>[...document.querySelectorAll('button,a')].filter(e=>/imprim/i.test(e.textContent)&&e.getBoundingClientRect().width>0).map(e=>e.textContent.trim().slice(0,30)));
let dialogue=null;if(btns.length){await p.locator('button,a',{hasText:/Imprim/}).filter({visible:true}).first().click().catch(()=>{});await p.waitForTimeout(500);
dialogue=await p.evaluate(()=>{const f=document.querySelector('#fenetre');return document.querySelector('#voile').classList.contains('vu')?(f.querySelector('h2')||{}).textContent+' | options: '+[...f.querySelectorAll('button,label')].map(e=>e.textContent.trim()).filter(Boolean).slice(0,14).join(' / '):'(pas de fenêtre)'})}
r[ecran]={boutons:btns,dialogue};}
// liens partageables
r.hash=await p.evaluate(()=>{Object.assign(etat,{page:'entite',type:'prof',id:profsNoms()[0],vue:'semaine'});rendre();return location.hash||'(aucun)'});
console.log('== '+nom+'\n'+JSON.stringify(r,null,1));await ctx.close()}
await b.close()})();
