// Seconde session (données fictives) : un cours sans acquis à représenter garde toute sa fiche de première session ;
// l’impression des grilles suit la session affichée sur T: (une feuille par session).
// node Donnees/tests/sessions.cjs
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const D = path.join(__dirname, '..');
const IFCEvaluation = require(path.join(D, 'evaluation.js'));

// 1. Règle de calcul, sans navigateur.
const ref = {cours:[{id:'C1', periodes:20}, {id:'C2', periodes:20}], acquis:[{id:'A1'}, {id:'A2'}], dimensions:['D1', 'D2'],
  criteres:[{id:'K1', cours:'C1', acquis:'A1', requis:true}, {id:'K2', cours:'C2', acquis:'A2', requis:true}]};
const s1 = {fiches:{C1:{valide:true, notes:{K1:{etat:'NA', observation:'x'}}, points:{}, maitrise:{}},
  C2:{valide:true, notes:{K2:{etat:'A'}}, points:{0:20, 1:5}, maitrise:{0:'gardé'}}}};
const s2 = {fiches:{C1:{valide:true, notes:{K1:{etat:'A'}}, points:{0:10, 1:10}, maitrise:{}}}};
const fusion = IFCEvaluation.dossierSession2(ref, s1, s2, ['A1']);
assert.equal(fusion.fiches.C2.gardee, true, 'C2 n’a rien à représenter : sa fiche de première session est gardée.');
assert.deepEqual(fusion.fiches.C2.points, {0:20, 1:5}, 'Ses points de maîtrise sont gardés.');
const b = IFCEvaluation.bilan(ref, fusion);
assert.equal(b.resultat, 'A');
assert.equal(Math.round(b.pourcentage * 10) / 10, 72.5, '50 + moyenne (10 et 20, puis 10 et 5) = 72,5.');

// 2. Impression du groupe depuis T: : session 1, puis session 2.
(async () => {
  const browser = await chromium.launch();
  for (const session of [1, 2]) {
    const page = await browser.newPage({viewport:{width:1366, height:900}});
    const erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    await page.addInitScript(() => {
      window.print = () => { const t = document.querySelector('.impression-toutes');
        window.imprime = t ? {feuilles:t.querySelectorAll('.sheet').length, texte:t.innerText} : null; };
    });
    await page.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.fulfill({status:204}));
    await page.goto(pathToFileURL(path.join(D, 'apercu-enseignant.html')).href);
    await page.addScriptTag({path:path.join(D, 'data/referentiel.js')});
    await page.addScriptTag({path:path.join(D, 'data/demonstration.js')});
    await page.evaluate(s => {
      const ref = window.IFCReferentiel, demo = window.IFCDemonstration;
      const etudiants = demo.etudiants.slice(0, 3);
      const fiche = (cours, etat, points) => ({valide:true, revision:1, notes:Object.fromEntries(ref.criteres.filter(c => c.cours === cours.id)
        .map(c => [c.id, {etat:etat(c), observation:etat(c) === 'NA' ? 'Justification fictive' : ''}])), points, maitrise:{}});
      const pleins = Object.fromEntries(ref.dimensions.map((_, i) => [i, 6]));
      const dossiers = Object.fromEntries(etudiants.map((e, n) => {
        const ajourne = n === 0;
        const fiches = Object.fromEntries(ref.cours.map(c => [c.id, fiche(c, k => ajourne && k.acquis === 'A3' ? 'NA' : 'A', ajourne && ref.criteres.some(k => k.cours === c.id && k.acquis === 'A3') ? {} : pleins)]));
        const session2 = ajourne ? {reprises:['A3'], decision:{decision:'reussite', cote:70, dateConseil:'2027-06-20'},
          fiches:Object.fromEntries(ref.cours.filter(c => ref.criteres.some(k => k.cours === c.id && k.acquis === 'A3')).map(c => [c.id, fiche(c, () => 'A', pleins)]))} : null;
        return [e.id, {fiches, decision:ajourne ? {decision:'ajourne', motivation:'Acquis A3 non atteint.', reprises:['A3'], dateConseil:'2027-01-20'} : null, session2}];
      }));
      // Dates des examens : session 1, deux dates (un cours a passé son examen un autre jour) ; session 2, une seule date.
      const coursA3 = ref.cours.filter(c => ref.criteres.some(k => k.cours === c.id && k.acquis === 'A3')).map(c => c.id);
      const datesExamen = {1:Object.fromEntries(ref.cours.map((c, i) => [c.id, i === 0 ? '2026-12-12' : '2026-12-15'])),
        2:Object.fromEntries(coursA3.map(c => [c, '2027-06-18']))};
      window.postMessage({type:'ifc-apercu', referentiel:{...ref, annee:'2026-2027'}, groupe:{id:'G1', etudiants, comptes:demo.comptes, dossiers, datesExamen},
        vue:'grille', imprimer:true, session:s}, '*');
    }, session);
    await page.waitForFunction(() => window.imprime);
    const {feuilles, texte} = await page.evaluate(() => window.imprime);
    if (session === 1) {
      assert.equal(feuilles, 3, 'Session 1 : une feuille par étudiant.');
      assert.match(texte, /Session 1/);
      assert.doesNotMatch(texte, /Session 2|Seconde session|Gardé de la première session/, 'Session 1 : rien de la seconde session.');
      assert.match(texte, /Décision du Conseil · session 1 · Ajournement/);
      assert.match(texte, /Dates des examens\s+[^\n]*: 12 décembre 2026 · [^\n]*: 15 décembre 2026/, 'Plusieurs cours, plusieurs dates : une par cours.');
    } else {
      assert.match(texte, /Date de l’examen\s+18 juin 2027/, 'Seconde session : la date des cours réévalués.');
      assert.equal(feuilles, 1, 'Session 2 : seulement l’étudiant ajourné.');
      assert.match(texte, /Session 2/);
      assert.match(texte, /Gardé de la première session/, 'Les acquis non représentés viennent de la première session.');
      assert.equal((texte.match(/Gardé de la première session/g) || []).length, 3, 'Une seule mention par acquis gardé (A1, A2, A4), pas par critère.');
      assert.match(texte, /Repassé en seconde session/);
      assert.match(texte, /Décision du Conseil · session 2 · Réussite/);
      assert.doesNotMatch(texte, /session 1 · Ajournement/, 'Session 2 : pas la décision de première session.');
    }
    // La feuille tient sur une page, comme en première session (au plus réduite à 80 %).
    await page.emulateMedia({media:'print'});
    const longues = await page.evaluate(() => { window.dispatchEvent(new Event('beforeprint')); return document.querySelectorAll('.impression-toutes .sheet.feuille-longue').length; });
    if (session === 2) assert.equal(longues, 0, 'Session 2 : la feuille tient sur une page.');
    assert.ok(await page.locator('.impression-toutes .decision-forte').count() > 0, 'La décision est en gras.');
    assert.deepEqual(erreurs, []);
    await page.close();
  }
  // 3. Saisie de la direction : « Valider et cours suivant » garde le même étudiant et ouvre le cours suivant.
  {
    const page = await browser.newPage({viewport:{width:1366, height:900}});
    const erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    await page.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.fulfill({status:204}));
    await page.goto(pathToFileURL(path.join(D, 'apercu-enseignant.html')).href);
    await page.addScriptTag({path:path.join(D, 'data/referentiel.js')});
    await page.addScriptTag({path:path.join(D, 'data/demonstration.js')});
    await page.evaluate(() => {
      // La page T: imitée : chaque fiche envoyée revient validée, comme le site.
      window.addEventListener('message', e => {
        if (e.data?.type !== 'ifc-saisie') return;
        const {action, ...v} = e.data.valeurs;
        window.postMessage({type:'ifc-saisie-retour', id:e.data.id, ok:true, resultat:{valide:action === 'valider', notes:v.notes, points:v.points,
          maitrise:v.maitrise, revision:(v.revision || 0) + 1, parDirection:'2026-11-30'}}, '*');
      });
      const ref = window.IFCReferentiel, demo = window.IFCDemonstration;
      const etudiants = demo.etudiants.slice(0, 2);
      const dossiers = Object.fromEntries(etudiants.map(e => [e.id, {fiches:{}, decision:null, session2:null}]));
      window.postMessage({type:'ifc-apercu', referentiel:{...ref, annee:'2026-2027'}, groupe:{id:'G1', etudiants, comptes:demo.comptes, dossiers},
        saisie:true, anneeActive:true}, '*');
    });
    await page.waitForSelector('[data-fiche]');
    await page.locator('[data-fiche]').first().click();
    await page.waitForSelector('#evaluation');
    const avant = {cours:await page.locator('#profile').inputValue(), eleve:await page.locator('main h1').textContent()};
    // Sans date d’examen, la validation est refusée ; la direction l’indique au-dessus de la fiche.
    await page.locator('[data-tout-etat="A"]').click();
    for (const champ of await page.locator('#evaluation input[name^="point-"]').all()) await champ.fill('6');
    await page.locator('button[value="valider-cours"]').click();
    await page.waitForFunction(() => /date de l’examen/.test(document.querySelector('#message')?.textContent || ''));
    await page.locator('[data-date-examen]').fill('2026-12-15');
    await page.waitForFunction(() => /Date enregistrée/.test(document.querySelector('[data-date-examen-etat]')?.textContent || ''));
    await page.locator('[data-tout-etat="A"]').click();
    for (const champ of await page.locator('#evaluation input[name^="point-"]').all()) await champ.fill('6');
    await page.locator('button[value="valider-cours"]').click();
    await page.waitForFunction(c => document.querySelector('#profile').value !== c, avant.cours);
    assert.equal(await page.locator('main h1').textContent(), avant.eleve, 'Même étudiant.');
    assert.notEqual(await page.locator('#profile').inputValue(), avant.cours, 'Cours suivant.');
    assert.match(await page.locator('#message').textContent(), /validé pour/);
    assert.deepEqual(erreurs, []);
    await page.close();
  }
  await browser.close();
  console.log('Sessions validées : cours sans acquis à représenter gardé de la première session, impression par session (1 puis 2), « Valider et cours suivant » en saisie de la direction.');
})().catch(e => { console.error(e); process.exit(1); });
