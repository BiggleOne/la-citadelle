const {chromium}=require('playwright');
const path=require('path');
const assert=require('assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file:///'+path.resolve(__dirname,'Hub-v2.html').replace(/\\/g,'/'));
 await page.waitForFunction(()=>!document.getElementById('authModal').classList.contains('open'));
 const cdp=await page.context().newCDPSession(page);
 async function swipe(){
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:195,y:720}]});
  for(let y=690;y>=210;y-=30){
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:195,y}]});
   await page.waitForTimeout(20);
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForTimeout(350);
  return page.evaluate(()=>window.scrollY);
 }
 const first=await swipe();
 console.log('Défilement tactile initial :',first);
 assert.ok(first>100,'Le geste tactile doit faire défiler la page');
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.getByRole('button',{name:'Menu',exact:true}).click();
 assert.equal(await page.locator('#mobileMenuToggle').getAttribute('aria-expanded'),'true');
 await page.locator('#mobileMenuToggle').click();
 await page.evaluate(()=>openModal('modalIT'));
 assert.equal(await page.locator('#modalIT').evaluate(e=>getComputedStyle(e).pointerEvents),'all');
 await page.locator('#modalIT .modal-close').click();
 await page.evaluate(()=>window.scrollTo(0,0));
 const afterModal=await swipe(); assert.ok(afterModal>100);
 // Simule le conteneur Elementor moderne autour du widget HTML.
 await page.evaluate(()=>{
  const wrapper=document.createElement('div'); wrapper.className='e-con';
  const hub=document.getElementById('epep-hub'); hub.before(wrapper); wrapper.append(hub);
  wrapper.style.cssText='height:100vh;overflow:hidden'; window.scrollTo(0,0);
 });
 const embedded=await swipe(); assert.ok(embedded>100,'Défilement dans Elementor');
 for(let i=0;i<4;i++)await swipe();
 await page.screenshot({path:path.join(__dirname,'_mobile-touch-bottom.png')});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.setViewportSize({width:1440,height:900});
 assert.equal(await page.locator('#epep-hub').evaluate(e=>getComputedStyle(e).position),'fixed');
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({first,afterModal,embedded,errors}));
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
