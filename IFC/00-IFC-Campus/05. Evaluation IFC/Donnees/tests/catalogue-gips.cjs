const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.IFC_PLAYWRIGHT ||
  path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const groupe={id:'G-A',classe:'CL1',intitule:'Unité Démo',formation:'F1',codePedagogique:'TEST001',debut:'2026-10-06',fin:'2026-11-13'};
const donnees={
  format:'ifc-gips/1',annee:'2026-2027',extraitLe:'2026-11-23T12:00:00Z',
  groupes:[groupe,{...groupe,id:'G-B',intitule:'',codePedagogique:''}],
  cours:[{id:'1',groupe:'G-A',code:'CO1',intitule:'Cours démo'}],
  etudiants:[{id:'E-1',nom:'Étudiant',prenom:'Fictif'}],
  enseignants:[{id:'P-1',nom:'Enseignant',prenom:'Fictif'}],
  inscriptions:[{groupe:'G-A',etudiant:'E-1',inscrit:'2026-10-06',sorti:null,statut:'TEST'}],
  attributions:[{id:'1',cours:'1',enseignant:'P-1',debut:'2026-10-06',fin:'2026-11-13',remplacement:false}]
};
const testFile={name:'ecole-fictive.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(donnees))};
async function test(page) {
  const requetes=[];
  const erreurs=[];
  page.on('request',r=>requetes.push(r.url()));
  page.on('pageerror',e=>erreurs.push(e.message));
  await page.locator('#source').setInputFiles(testFile);
  await page.getByText('Extrait chargé en mémoire.').waitFor();
  assert.match(await page.locator('#synthese').textContent(),/1 ligne\(s\) à rapprocher/);
  await page.getByRole('searchbox').fill('Cours demo');
  await page.getByRole('button',{name:'G-A',exact:true}).click();
  assert.match(await page.locator('.catalogue-detail').textContent(),/Enseignant Fictif/);
  assert.match(await page.locator('.catalogue-detail').textContent(),/Étudiant Fictif/);
  await page.getByRole('button',{name:'Enseignant Fictif',exact:true}).click();
  assert.match(await page.locator('.catalogue-detail').textContent(),/Cours démo/);
  await page.getByRole('button',{name:'Étudiants',exact:true}).click();
  await page.getByRole('searchbox').fill('E-1');
  await page.getByRole('button',{name:'Étudiant Fictif',exact:true}).click();
  assert.match(await page.locator('.catalogue-detail').textContent(),/Unité Démo/);
  await page.locator('#source').setInputFiles({name:'autre.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await page.getByText('Impossible de lire ce fichier.',{exact:false}).waitFor();
  assert.equal(await page.locator('#catalogue').isVisible(),false);
  assert.deepEqual(requetes,[]);
  assert.deepEqual(erreurs,[]);
}
module.exports={test};
if (require.main===module) (async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto(pathToFileURL(path.resolve(__dirname,'../Repertoire GIPS.html')).href);
    await test(page);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    console.log('Répertoire local : relations dans les deux sens, recherche, entrée invalide et absence de transfert vérifiées.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});