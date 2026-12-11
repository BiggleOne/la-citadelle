const path=require('path'),{pathToFileURL}=require('url');const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const ctx=await b.newContext({viewport:{width:1366,height:768}});await ctx.addInitScript(()=>{try{sessionStorage.setItem('horaires-index-frise-admin','1')}catch(e){}});const p=await ctx.newPage();
await p.goto(pathToFileURL(path.resolve('site/Prive/_previews/Index-frise/preview-scroll.html')).href);await p.waitForTimeout(700);
const vus=[];for(let i=0;i<30;i++){await p.keyboard.press('Tab');await p.waitForTimeout(40);vus.push(await p.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return 'body';const s=getComputedStyle(e);const vis=(s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0)||s.boxShadow!=='none';return (vis?'✓ ':'✗ ')+e.tagName.toLowerCase()+' «'+(e.textContent||e.placeholder||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,30)+'» outline='+s.outlineStyle+' '+s.outlineWidth+' '+s.outlineColor}))}
console.log(vus.join('\n'));
// raccourci « / »
await p.evaluate(()=>{document.activeElement.blur();window.scrollTo(0,0)});await p.keyboard.press('/');await p.waitForTimeout(100);console.log('raccourci / → focus recherche :',await p.evaluate(()=>document.activeElement&&document.activeElement.id==='q'));
// menu : ouvrir au clavier, Échap ferme, focus rendu
await p.evaluate(()=>document.activeElement.blur());const menuBtn=p.locator('button',{hasText:'Menu'}).first();await menuBtn.focus();await p.keyboard.press('Enter');await p.waitForTimeout(250);
const ouvert=await p.evaluate(()=>typeof ixMenuOpened!=='undefined'&&ixMenuOpened);const dansMenu=await p.evaluate(()=>!!document.activeElement.closest('.ix-menu-panel'));await p.keyboard.press('Escape');await p.waitForTimeout(250);
console.log('menu clavier : ouvert',ouvert,'focus dans menu',dansMenu,'Échap ferme',await p.evaluate(()=>!ixMenuOpened),'focus rendu au bouton',await p.evaluate(()=>/Menu/.test(document.activeElement.textContent||'')));
// piège de focus dans la fiche cours
await p.evaluate(()=>{const S=D.sections[0].id;const se=D.seances.find(s=>s.ue&&s.sections.includes(S)&&s.date>=AUJOURDHUI);Object.assign(etat,{page:'entite',type:'section',id:S,vue:'semaine'});rendre();ouvrirFicheCours(se.ue,S)});await p.waitForTimeout(500);
const f=[];for(let i=0;i<6;i++){await p.keyboard.press('Tab');f.push(await p.evaluate(()=>!!document.activeElement.closest('#fenetre')))}console.log('fiche cours : focus reste dans le panneau sur 6 Tab :',f.join(','), ' role dialog :',await p.evaluate(()=>document.querySelector('#fenetre').getAttribute('role')+' aria-modal='+document.querySelector('#fenetre').getAttribute('aria-modal')));
await b.close()})();
