const path=require('path');const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const p=await b.newPage({viewport:{width:1440,height:1000}});
try{await p.goto(process.argv[2],{waitUntil:'domcontentloaded',timeout:45000});await p.waitForTimeout(4000);
console.log('TITRE',await p.title());
console.log(await p.evaluate(()=>[...document.querySelectorAll('a')].map(a=>a.href).filter(h=>!/lapa\.ninja/.test(h)&&h.startsWith('http')).slice(0,15).join('\n')));
console.log(await p.evaluate(()=>document.body.innerText.slice(0,1500)));
await p.screenshot({path:process.argv[3],fullPage:false});}catch(e){console.log('ERR',e.message)}await b.close();})();
