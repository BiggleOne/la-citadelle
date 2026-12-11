const path=require('path'),{pathToFileURL}=require('url');const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});
for(const [f,role] of [['site/Public/_previews/Index-frise/profs.html','profs'],['site/Prive/_previews/Index-frise/preview-scroll.html','admin']])for(const [w,h] of [[360,740],[390,844],[768,1024],[1366,768],[1920,1080]]){
const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:w<800,isMobile:w<500});const p=await ctx.newPage();await p.goto(pathToFileURL(path.resolve(f)).href);await p.waitForTimeout(600);
const r0=await p.evaluate(()=>{const S=D.sections[0].id;const se=D.seances.find(s=>s.ue&&s.sections.includes(S)&&s.date>=AUJOURDHUI);Object.assign(etat,{page:'entite',type:'section',id:S,vue:'semaine'});rendre();ouvrirFicheCours(se.ue,S);});await p.waitForTimeout(700);const r2=await p.evaluate(()=>{
const fen=document.querySelector('#fenetre');const x=fen.querySelector('header .fermer, .fermer, [data-fermer]');const rx=x.getBoundingClientRect();const top=document.elementFromPoint(rx.left+rx.width/2,rx.top+rx.height/2);
const zf=getComputedStyle(fen).zIndex;const fr=fen.getBoundingClientRect();
const voile=document.querySelector('#voile');const vr=voile.getBoundingClientRect();
return {fermerVisible: !!top&&(x===top||x.contains(top)), cache_par: top?(top.tagName+'.'+top.className+' «'+(top.textContent||'').trim().slice(0,25)+'»'):null, xY:Math.round(rx.top), panneau:[Math.round(fr.left),Math.round(fr.top),Math.round(fr.width)], zFenetre:zf, voileLibre: fr.left>5};});
console.log(role,w+'x'+h,JSON.stringify(r2));
// essai Echap
await p.keyboard.press('Escape');await p.waitForTimeout(200);console.log('   Echap ferme :',await p.evaluate(()=>!document.querySelector('#voile').classList.contains('vu')));await ctx.close()}
await b.close()})();
