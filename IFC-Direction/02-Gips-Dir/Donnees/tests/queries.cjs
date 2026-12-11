const {chromium}=require(require('path').join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const assert=require('assert/strict'),path=require('path');const root=process.argv[2];
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,downloadsPath:path.join(root,'Donnees','tests')});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:1100},acceptDownloads:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file:///'+root.replace(/\\/g,'/')+(process.argv.includes('--preview')?'/Pilotage_IFC.html#queries':'/Pilotage_IFC.html#queries'));await page.locator('.query-card').first().waitFor();assert.equal(await page.locator('.query-card').count(),9);
 await page.screenshot({path:path.join(root,'Donnees','tests','apercu-requetes.png'),fullPage:true,animations:'disabled'});
 const expected=await page.evaluate(()=>{const d=window.DATA;const end=new Date(d.meta.capturedAt.slice(0,10)+'T00:00:00Z');end.setUTCDate(end.getUTCDate()+30);return {sections:d.sections.length+1,capacity:d.groups.length,exits:d.registrations.filter(r=>r.leftAt).length,dossiers:d.students.filter(s=>s.complete===false).length,teachers:new Set(d.assignments.map(a=>a.teacherId)).size,unassigned:d.courses.filter(c=>!d.assignments.some(a=>String(a.courseId)===String(c.id))).length,soon:d.groups.filter(g=>g.startsAt&&g.startsAt.slice(0,10)>d.meta.capturedAt.slice(0,10)&&g.startsAt.slice(0,10)<=end.toISOString().slice(0,10)).length,nocapacity:d.groups.filter(g=>!(g.capacity>0)).length,noclass:d.groups.filter(g=>!d.classes.some(c=>String(c.id)===String(g.classId))).length};});
 for(const [id,count] of Object.entries(expected)){
  await page.locator(`[data-query="${id}"]`).click();assert.equal(await page.evaluate(()=>window.IFC_TEST.visibleCount()),count,id);
  await page.locator('#thead [data-sort]').last().click();
  await page.locator('#search').fill('zzzz_impossible_6789');assert.equal(await page.evaluate(()=>window.IFC_TEST.visibleCount()),0,id+' recherche');
  await page.locator('#reset').click();assert.equal(await page.locator('#filter').inputValue(),id);assert.equal(await page.evaluate(()=>window.IFC_TEST.visibleCount()),count);
  const section=await page.locator('#section option').nth(1).getAttribute('value');await page.locator('#section').selectOption(section);assert(await page.evaluate(()=>window.IFC_TEST.visibleCount())<=count);await page.locator('#reset').click();
  if(id==='exits'){const promise=page.waitForEvent('download');await page.locator('#export').click();await(await promise).saveAs(path.join(root,'Donnees','tests','controle-sorties.xlsx'));await page.locator('#tbody [data-detail="student"]').first().click();await page.locator('dialog[open]').waitFor();await page.keyboard.press('Escape');}
  if(id==='teachers'){const sum=await page.evaluate(()=>window.DATA.assignments.reduce((n,a)=>n+(Number(a.periods)||0),0));let total=0;do{total+=await page.locator('#tbody tr').evaluateAll(rr=>rr.reduce((n,r)=>n+Number(r.cells[1]?.textContent||0),0));if(await page.locator('#next').isDisabled())break;await page.locator('#next').click();}while(true);assert.equal(total,sum,'Somme periodes');}
  await page.locator('#allQueries').click();
 }
 await page.locator('[data-query="capacity"]').click();await page.locator('#thead [data-sort="7"]').click();await page.locator('#filter').selectOption('noclass');assert.equal(await page.evaluate(()=>window.IFC_TEST.visibleCount()),expected.noclass);
 await page.locator('#allQueries').click();await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:path.join(root,'Donnees','tests','apercu-requetes-mobile.png'),fullPage:true,animations:'disabled'});
 assert.deepEqual(errors,[]);console.log(JSON.stringify({resultat:'OK',requetes:expected,erreursJS:errors.length},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
