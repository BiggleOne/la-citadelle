const path = require('path'), fs = require('fs'), assert = require('assert/strict');
const {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const root=path.join(__dirname,'..'), output=path.join(root,'output','deplacements');
const fichier=path.join(root,'output','preview-deplacements','index.html');
let nb=0;
function ok(n,condition){assert.ok(condition,n);nb++;console.log('OK',n);}
(async()=>{
 fs.mkdirSync(output,{recursive:true});
 const nav=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await nav.newPage({viewport:{width:1600,height:1000}}), erreurs=[];
  p.on('pageerror',e=>erreurs.push(e.message));
  await p.goto(pathToFileURL(fichier).href);
  await p.waitForSelector('.plan-double');
  const initial=await p.evaluate(()=>JSON.stringify(D.seances));
  // Jeu isolé, mêmes structures que les données réelles ; aucun fichier métier modifié.
  await p.evaluate(()=>{
    const base=D.seances.find(s=>s.type==='cours'&&s.profs.length&&s.sections.includes('Educ 1A'));
    window.CAS={...base,id:990001,date:'2026-11-09',debut:'08:45',fin:'10:35',local:'312',statut:'prevue',groupe:''};
    D.seances=[CAS,{...CAS,id:990002,date:'2026-11-16'},{...CAS,id:990003,date:'2026-11-13',debut:'13:15',fin:'15:05',sections:['TBJ1A'],profs:['AUTRE'],local:'312'}];
    D.absences=[];D.conges=[];indexer();etat.semaine='2026-11-09';PLAN.prof=CAS.profs[0];PLAN.double=true;rendre();
  });
  const source=p.locator('[data-plan-cours="990001"]').first();
  const destination=p.locator('[data-plan-date="2026-11-13"][data-plan-debut="17:40"]').first();
  await source.dragTo(destination);
  await p.waitForSelector('#planConfirmer');
  ok('Glisser du lundi matin au vendredi soir ouvre une confirmation',await p.locator('#planHeure').inputValue()==='17:40');
  ok('Aucune mutation avant confirmation',await p.evaluate(()=>D.seances.find(s=>s.id===990001).date==='2026-11-09'));
  await p.locator('#fenetre [data-fermer]').last().click();
  ok('Annuler garde la séance intacte',await p.evaluate(()=>D.seances.find(s=>s.id===990001).debut==='08:45'));
  await source.dragTo(destination);await p.locator('#planConfirmer').click();
  await p.waitForFunction(()=>ENR.etat==='ok'&&PLAN.dernier);
  ok('Déplacement enregistré et durée conservée',await p.evaluate(()=>{const s=D.seances.find(s=>s.id===990001);return s.date==='2026-11-13'&&s.debut==='17:40'&&s.fin==='19:30'&&JSON.parse(MEMOIRE_PREVIEW.texte.replace('window.DONNEES = ','').replace(/;\s*$/,'')).seances.some(x=>x.id===s.id&&x.fin==='19:30');}));
  ok('Les deux panneaux montrent le même déplacement',await p.locator('[data-plan-date="2026-11-13"] [data-plan-cours="990001"]').count()===2);
  await p.locator('[data-plan-annuler]').click();await p.locator('#cOui').click();
  await p.waitForFunction(()=>ENR.etat==='ok'&&!PLAN.dernier);
  ok('Annulation restaure date et heure',await p.evaluate(()=>D.seances.find(s=>s.id===990001).date==='2026-11-09'));
  await p.locator('[data-plan-selection="990001"]').first().click();
  await p.locator('[data-plan-date="2026-11-13"][data-plan-debut="13:15"] [data-plan-destination]').first().click();
  ok('Conflit de local bloque la confirmation',await p.locator('#planConfirmer').isDisabled()&&(await p.locator('#planVerification').innerText()).includes('local 312'));
  await p.locator('#fenetre [data-fermer]').last().click();
  await p.locator('[data-vue="annee"]').click();
  ok('Vue annuelle complète avec matin, après-midi et soir',await p.locator('.plan-semaine').count()>35&&await p.locator('[data-plan-date="2027-06-15"]').count()===10);
  await p.locator('[data-plan-selection="990002"]').first().click();
  await p.locator('[data-plan-deplacer]').click();
  await p.locator('#planDate').fill('2026-12-07');await p.locator('#planHeure').fill('13:15');
  ok('Sélection multiple décalée de façon cohérente',await p.evaluate(()=>candidatsPlan(seancesPlan(),PLAN.ancre,'2026-12-07','13:15').map(s=>s.date).join(',')==='2026-12-07,2026-12-14'));
  await p.locator('#planConfirmer').click();await p.waitForFunction(()=>ENR.etat==='ok'&&PLAN.dernier);
  ok('Deux séances déplacées et journalisées',await p.evaluate(()=>D.seances.filter(s=>s.id<990003).every(s=>s.debut==='13:15'&&s.fin==='15:05')&&D.journal[0].quoi.startsWith('Déplacement :')));
  const protections=await p.evaluate(()=>{
    const s=D.seances[0]; const juge=c=>verifierPlan([c]).join(' ');
    const resultat={weekend:juge({...s,date:'2026-12-12'}).includes('week-end'),hors:juge({...s,date:'2027-07-15'}).includes('hors de'),minuit:verifierPlan(candidatsPlan([s],s.id,s.date,'23:30')).length>0};
    D.conges.push({du:'2026-12-15',au:'2026-12-15',label:'Congé test'});resultat.conge=juge({...s,date:'2026-12-15'}).includes('Congé test');
    D.absences.push({id:1,prof:s.profs[0],du:'2026-12-16',au:'2026-12-16',moment:'journee'});resultat.absence=juge({...s,date:'2026-12-16'}).includes('absent');
    D.absences[0].remplacant='AUTRE';D.seances.push({...s,id:990004,date:'2026-12-16',sections:['TBJ1A'],profs:['AUTRE'],local:'110'});indexer();resultat.remplacement=juge({...s,date:'2026-12-16'}).includes('remplacement compris');
    return resultat;
  });
  Object.entries(protections).forEach(([k,v])=>ok('Protection : '+k,v));
  // Glisser réel en vue annuelle vers un autre mois et un autre moment.
  await p.evaluate(()=>{D.absences=[];D.conges=[];D.seances=D.seances.filter(s=>s.id<990003);indexer();PLAN.selection.clear();PLAN.ancre=null;PLAN.double=false;rendre();});
  await p.locator('[data-plan-mois]').selectOption({label:'Décembre 2026'});
  const dragSource=p.locator('[data-plan-cours="990001"]');
  await dragSource.scrollIntoViewIfNeeded();
  const box=await dragSource.boundingBox();
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();
  await p.mouse.move(box.x+box.width/2+15,box.y+box.height/2+5,{steps:4});
  await p.locator('[data-plan-date="2026-12-11"][data-plan-debut="17:40"]').hover();
  await p.mouse.up();
  await p.waitForSelector('#voile.vu #planConfirmer');
  ok('Glisser annuel vers le soir ouvre la bonne destination',await p.locator('#planDate').inputValue()==='2026-12-11'&&await p.locator('#planHeure').inputValue()==='17:40');
  await p.locator('#planConfirmer').click();await p.waitForFunction(()=>ENR.etat==='ok'&&PLAN.dernier);
  ok('Déplacement annuel effectif',await p.evaluate(()=>D.seances.find(s=>s.id===990001).debut==='17:40'));
  // Un échec d'écriture reste visible, sans faux succès, puis le réessai fonctionne.
  await p.evaluate(()=>{window.ecritureNormale=fichierPreview.createWritable;fichierPreview.createWritable=async()=>{throw Error('Panne simulée');};PLAN.selection=new Set([990001]);PLAN.ancre=990001;proposerPlan('2026-12-10','08:45');});
  await p.locator('#planConfirmer').click();await p.waitForFunction(()=>ENR.etat==='echec');
  ok('Échec d’écriture signalé sans possibilité d’annulation trompeuse',await p.evaluate(()=>!PLAN.dernier&&document.querySelector('#bandeau').innerText.includes('PAS enregistrées')));
  await p.evaluate(async()=>{fichierPreview.createWritable=ecritureNormale;await reessayer();});
  ok('Réessai après échec',await p.evaluate(()=>ENR.etat==='ok'));
  const casMoteur=await p.evaluate(()=>{
    const sauvegarde=D.seances, base={...D.seances[0],date:'2026-12-17',debut:'08:45',fin:'10:35',groupe:''};
    const autre={...base,id:999101,profs:['AUTRE'],local:'110'};
    const resultat={};
    try{
      D.seances=[{...autre,sections:['TBJ1A'],profs:base.profs}];indexer();resultat.prof=verifierPlan([base]).some(e=>e.includes('déjà en'));
      D.seances=[autre];indexer();resultat.section=verifierPlan([base]).some(e=>e.includes('a déjà'));
      D.seances=[{...autre,groupe:'B'}];indexer();resultat.sousGroupes=verifierPlan([{...base,groupe:'A'}]).length===0;
      D.seances=[base,{...base,id:999102,date:'2026-12-10'}];indexer();
      resultat.lotIgnoreOrigines=verifierPlan(candidatsPlan(D.seances,999102,'2026-12-17','08:45')).length===0;
      resultat.conflitInterne=verifierPlan([base,{...base,id:999102}]).length>0;
    }finally{D.seances=sauvegarde;indexer();}
    return resultat;
  });
  Object.entries(casMoteur).forEach(([k,v])=>ok('Moteur : '+k,v));
  await p.evaluate(()=>{PLAN.selection=new Set([990001]);PLAN.ancre=990001;proposerPlan('2026-12-18','08:45');D.seances.find(s=>s.id===990001).note='Changement concurrent';});
  await p.locator('#planConfirmer').click();
  ok('Une séance modifiée pendant la confirmation bloque le déplacement',await p.evaluate(()=>D.seances.find(s=>s.id===990001).date==='2026-12-10'&&document.querySelector('#fenetre').innerText.includes('Une séance a changé')));
  await p.evaluate(()=>fermer());
  await p.evaluate(()=>{etat.encodage=false;rendre();});
  ok('Glisser-déposer indisponible en consultation',await p.locator('[data-plan-cours][draggable="true"]').count()===0&&await p.locator('[data-plan-selection]').count()===0);
  await p.reload();await p.waitForSelector('.plan-double');
  ok('Recharger la prévisualisation restaure les données de départ',await p.evaluate(()=>JSON.stringify(D.seances))===initial);
  await p.locator('[data-vue="annee"]').click();
  await p.locator('[data-plan-mois="section"]').selectOption({label:'Novembre 2026'});
  await p.evaluate(()=>window.scrollTo(0,0));
  await p.waitForTimeout(350);
  await p.screenshot({path:path.join(output,'annee-double.png')});
  await p.locator('[data-vue="semaine"]').click();
  await p.evaluate(()=>window.scrollTo(0,0));
  await p.waitForTimeout(350);
  await p.screenshot({path:path.join(output,'semaine-double.png')});
  await p.pdf({path:path.join(output,'semaine-double.pdf'),format:'A4',landscape:true});
  await p.evaluate(()=>{document.documentElement.dataset.theme='sombre';});
  await p.waitForTimeout(350);
  await p.screenshot({path:path.join(output,'semaine-sombre.png')});
  await p.setViewportSize({width:390,height:844});
  ok('Pas de débordement global sur téléphone',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.screenshot({path:path.join(output,'mobile.png')});
  ok('Aucune erreur JavaScript',erreurs.length===0);
  console.log(nb,'contrôles réussis');
 }finally{await nav.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
