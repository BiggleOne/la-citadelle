// Parcours de la page unique de la direction (IFC Evaluations.html) dans Chrome.
// Le site est imité (réponses fictives) et le dossier T: est simulé dans le stockage privé du navigateur :
// aucun envoi réel, aucune écriture sur T:. Ce stockage n’existe pas en file:// : la page est servie en lecture seule sur 127.0.0.1. Usage : node Donnees/tests/direction.cjs  (IFC_CAPTURE=dossier pour les captures)
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const zlib = require('node:zlib');
const {chromium} = require(process.env.IFC_PLAYWRIGHT ||
  path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));

const projet = path.resolve(__dirname, '../..');
const types = {'.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css', '.woff2':'font/woff2', '.json':'application/json'};
function serveur() {
  // Lecture seule, limitée au dossier du projet et à cette machine.
  const s = http.createServer((req, res) => {
    const fichier = path.resolve(projet, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (req.method !== 'GET' || !fichier.startsWith(projet + path.sep) || !fs.existsSync(fichier) || !fs.statSync(fichier).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'Content-Type': types[path.extname(fichier)] || 'application/octet-stream', 'Cache-Control':'no-store'});
    fs.createReadStream(fichier).pipe(res);
  });
  return new Promise(ok => s.listen(0, '127.0.0.1', () => ok(s)));
}
const cle = 'ab'.repeat(32);
const ref = {code:'GIPS-TST', titre:'UE d’essai', section:'Section d’essai', annee:'2026-2027', version:1, introduction:'',
  cours:[{id:'C1', court:'Un', nom:'Cours un', periodes:20}, {id:'C2', court:'Deux', nom:'Cours deux', periodes:10}],
  acquis:[{id:'A1', titre:'Acquis un', texte:'Texte un'}, {id:'A2', titre:'Acquis deux', texte:'Texte deux'}],
  criteres:[{id:'K1', acquis:'A1', cours:'C1', texte:'Critère un', requis:true, origine:''},
    {id:'K2', acquis:'A2', cours:'C1', texte:'Critère deux', requis:true, origine:''},
    {id:'K3', acquis:'A2', cours:'C2', texte:'Critère trois', requis:true, origine:''}],
  dimensions:['Clarté', 'Pertinence']};
// Signatures des enseignants (07/12/2026) : le titulaire a signé la révision actuelle de E1, le second une révision dépassée.
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const signatures = {enseignants:[{id:'T1', nom:'Essai Titulaire', cours:['C1']}, {id:'T2', nom:'Essai Second', cours:['C2']}],
  sessions:{1:{T1:{date:'2026-12-07 09:30:00', empreinte:{C1:{E1:3}}, image:PNG}, T2:{date:'2026-12-06 10:00:00', empreinte:{C2:{E1:2}}, image:PNG}}, 2:{}}};
const valide = (notes, points) => ({etat:'valide', valide:true, revision:3, notes, points, maitrise:{}});

async function run() {
  const local = await serveur();
  const page_ = 'http://127.0.0.1:' + local.address().port + '/IFC%20Evaluations.html';
  const browser = await chromium.launch({channel:'chrome'});
  const contexte = await browser.newContext({viewport:{width:1366, height:900}});
  const page = await contexte.newPage();
  const erreurs = [], envois = [], externes = [];
  page.on('pageerror', e => erreurs.push(e.message));
  let reponsePrompt = '';
  page.on('dialog', d => d.type() === 'prompt' ? d.accept(reponsePrompt) : d.accept());
  page.on('request', r => { const u = new URL(r.url()); if (u.protocol !== 'data:' && !['ifc.ixelles.be', '127.0.0.1'].includes(u.hostname)) externes.push(r.url()); });
  // Dossier T: simulé : un dossier du stockage privé de Chrome avec la même structure que le projet.
  await contexte.addInitScript(() => {
    window.showDirectoryPicker = async () => {
      const racine = await (await navigator.storage.getDirectory()).getDirectoryHandle('projet-essai', {create:true});
      await racine.getFileHandle('IFC Evaluations.html', {create:true});
      await racine.getDirectoryHandle('Donnees', {create:true});
      return racine;
    };
  });
  // Impression interceptée dans tous les cadres : on garde ce qui aurait été imprimé.
  await contexte.addInitScript(() => {
    window.print = () => { const t = document.querySelector('.impression-toutes');
      window.imprimeToutes = t ? {feuilles:t.querySelectorAll('.sheet').length, texte:t.innerText} : null; };
  });
  let decisionE1 = null;  // Le site imité garde la décision enregistrée, comme le vrai.
  let comptesSite = {adresses:{}, relies:[], refus:[{adresse:'inconnu@ecole.test', nom:'Essai Inconnu', date:'2026-12-07T13:32:00Z'}]};
  await contexte.route('https://ifc.ixelles.be/**', async route => {
    // Le logo de l’école, affiché sur les feuilles, n’est pas un envoi au site.
    if (route.request().resourceType() === 'image') return route.fulfill({status:204});
    const lot = JSON.parse(route.request().postData() || '{}');
    const action = lot.action || (route.request().url().includes('publier-grille') ? 'publier-grille' : '?');
    envois.push({action, cle: lot.cle === cle, lot});
    if (action === 'conseil-decider') decisionE1 = {decision:lot.decision, motivation:lot.motivation, dateConseil:lot.dateConseil,
      reprises:lot.reprises || [], cote:lot.cote ?? null, revision:1};
    const reponses = {
      'actualiser': {active:'2026-2027', revision:3, groupes:149, etudiants:2, enseignants:2,
        demandes:[], comptes:comptesSite,
        comparaison:{ajoutes:0, modifies:2, absents:0, details:['TEST1 · inscriptions']}},
      'publier-organisation': {active:'2026-2027', revision:4, groupes:149, demandes:[], comptes:comptesSite, comparaison:{ajoutes:0, modifies:0, absents:0, details:[]}},
      'autorisations': action === 'autorisations' ? (() => {
        // Le site imité garde les adresses, comme le vrai : {gips: adresse}, adresse vide = retirée.
        comptesSite = {adresses:Object.fromEntries(Object.entries(lot.adresses || {}).filter(([, a]) => a)), relies:[], refus:[]};
        return {autorisees:Object.keys(comptesSite.adresses).length, comptes:comptesSite};
      })() : null,
      'suivi': {annee:'2026-2027', date:'2026-11-24', groupes:[
        {id:'TEST1', titre:'UE d’essai', fin:'2026-11-13', etudiants:2, cours:2, attendues:4, valides:3, brouillons:1, decisions:0, grille:true},
        {id:'TEST2', titre:'Autre UE d’essai', fin:'2027-06-20', etudiants:5, cours:1, attendues:5, valides:0, brouillons:0, decisions:0, grille:false}]},
      'conseil-groupe': {annee:'2026-2027', groupe:'TEST1', titreGroupe:'UE d’essai', grilleDisponible:true, referentiel:ref,
        etudiants:[{id:'E1', nom:'Essai Premier', matricule:'E1'}, {id:'E2', nom:'Nomunique', matricule:'E2'}],
        comptes:[{id:'C1', nom:'Essai Titulaire'}, {id:'C2', nom:'Essai Second'}], signatures,
        datesExamen:{1:{C1:'2026-12-12', C2:'2026-12-15'}},
        dossiers:{E1:{s1:{fiches:{C1:valide({K1:{etat:'A'}, K2:{etat:'NA', observation:'x'}}, {0:20, 1:20}), C2:valide({K3:{etat:'A'}}, {0:15, 1:15})}, decision:decisionE1}, s2:null},
          E2:{s1:{fiches:{C1:{etat:'brouillon', valide:false, revision:1, notes:{}, points:{}, maitrise:{}}, C2:{etat:'vide', valide:false, revision:0, notes:{}, points:{}, maitrise:{}}}, decision:null}, s2:null}}},
      'conseil-decider': {revision:1},
      'encodage-clore': {groupe:'TEST1', encodageClos:lot.clos ? '2026-11-27' : null},
      'groupe-remettre-a-zero': {groupe:'TEST1', fiches:5, decisions:1},
      // Saisie de la direction : le groupe avec le contenu des brouillons, puis la fiche enregistrée telle que le site la renvoie.
      'saisie-groupe': {annee:'2026-2027', groupe:'TEST1', titreGroupe:'UE d’essai', grilleDisponible:true, anneeActive:true, referentiel:ref,
        etudiants:[{id:'E1', nom:'Essai Premier', matricule:'E1'}, {id:'E2', nom:'Nomunique', matricule:'E2'}],
        comptes:[{id:'C1', nom:'Essai Titulaire'}, {id:'C2', nom:'Aucun enseignant attribué'}],
        datesExamen:{1:{C1:'2026-12-15', C2:'2026-12-15'}},
        dossiers:{E1:{s1:{fiches:{C1:valide({K1:{etat:'A'}, K2:{etat:'NA', observation:'x'}}, {0:20, 1:20}), C2:valide({K3:{etat:'A'}}, {0:15, 1:15})}, decision:decisionE1}, s2:null},
          E2:{s1:{fiches:{C1:{etat:'brouillon', valide:false, revision:1, notes:{K1:{etat:'A', observation:''}}, points:{}, maitrise:{}},
            C2:{etat:'vide', valide:false, revision:0, notes:{}, points:{}, maitrise:{}}}, decision:null}, s2:null}}},
      'saisie-fiche': {valide:lot.saisie !== 'brouillon', notes:lot.notes, points:lot.points, maitrise:lot.maitrise, revision:(lot.revision || 0) + 1, parDirection:'2026-11-25'},
      'publier-grille': {code:lot.grille?.code, version:(lot.attendue || 0) + 1, appliquee:true},
      'essai': {essai: lot.arreter ? null : {adresse:String(lot.adresse || '').toLowerCase(), enseignant:lot.enseignant,
        nom:'Professeur choisi', expire:'2026-12-04T10:00:00+00:00'}},
    };
    return route.fulfill({json: reponses[action] || {}});
  });
  const capturer = async nom => { if (process.env.IFC_CAPTURE) await page.screenshot({path:path.join(process.env.IFC_CAPTURE, nom + '.png'), fullPage:true}); };
  const texte = async sel => (await page.locator(sel).innerText()).replace(/\s+/g, ' ');

  try {
    // 1. Premier lancement : rien n’est réglé.
    await page.goto(page_);
    assert.match(await texte('#afaire'), /Saisir la clé Direction/);
    assert.match(await texte('#voyants'), /Clé à saisir/);
    assert.match(await texte('#accueil-etat'), /GIPS du .* groupes · .* étudiants/, 'L’extrait GIPS actif est lu.');
    assert.equal(await page.locator('.accueil-tuile').count(), 0, 'Plus de tuiles de chiffres.');
    assert.match(await texte('#afaire li:first-child'), /Maintenant Saisir la clé Direction .* Régler/);
    await capturer('1-accueil');

    // 2. Grilles : liste des UE, puis dossier T: autorisé depuis le bandeau.
    await page.click('.onglets-direction a[href="#grilles"]');
    assert.ok(await page.locator('[data-ouvrir-ue]').count() > 10, 'Les UE organisées sont listées.');
    assert.ok(await page.locator('#bandeau-t').isVisible(), 'Le bandeau propose d’autoriser T:.');
    await page.click('#bandeau-autoriser');
    await page.getByText('Dossier T: connecté').waitFor();
    assert.ok(await page.locator('#bandeau-t').isHidden());

    // 3. Réglages : la clé est testée puis retenue. Le suivi et l’année se chargent.
    await page.click('.onglets-direction a[href="#reglages"]');
    await page.fill('#reglage-cle', cle);
    await page.click('#reglages-form button[type=submit]');
    await page.getByText('Clé enregistrée et acceptée par le site').waitFor();
    await page.waitForFunction(() => /Fiches validées \d+ %/.test(document.querySelector('#accueil-etat').textContent));
    await page.click('.onglets-direction a[href="#accueil"]');
    assert.match(await texte('#accueil-etat'), /Fiches validées 33 % \(3 \/ 9 · 1 brouillons\)/);
    const afaire = await texte('#afaire');
    assert.match(afaire, /Republier l’année/);
    assert.match(afaire, /1 connexion\(s\) refusée\(s\)/);
    assert.doesNotMatch(afaire, /à valider/);
    assert.match(afaire, /13\/11\/2026 TEST1 · UE d’essai ?Terminé le 13\/11\/2026 : 1 fiche manquante · 2 décisions à prendre\. Ouvrir/);
    // Le groupe en retard passe avant le reste du travail de fond, et s’ouvre directement dans le Conseil.
    const lignes = await page.locator('#afaire li').allInnerTexts();
    assert.ok(lignes.findIndex(l => /TEST1/.test(l)) < lignes.findIndex(l => /sans grille publiée/.test(l)), 'Tri par échéance.');
    await page.locator('#afaire [data-ouvrir-groupe="TEST1"]').click();
    await page.waitForSelector('#conseil:not([hidden])');
    assert.match(await texte('#fil-groupe'), /TEST1/);
    await page.click('#conseil-retour');
    await page.waitForSelector('#suivi-liste:not([hidden])');
    await page.click('.onglets-direction a[href="#accueil"]');
    await page.waitForSelector('[data-vue="accueil"]:not([hidden])');
    assert.doesNotMatch(afaire, /Saisir la clé|Autoriser le dossier/);
    await capturer('2-accueil-regle');

    // 4. Suivi et Conseil : vue de tous les groupes, puis décision pour un étudiant.
    await page.click('.onglets-direction a[href="#suivi"]');
    await page.waitForSelector('#suivi-groupes tr:not(.squelette)');
    assert.equal(await page.locator('#suivi-groupes tr').count(), 2);
    await page.selectOption('#suivi-filtre', 'sansgrille');
    assert.equal(await page.locator('#suivi-groupes tr').count(), 1);
    await page.selectOption('#suivi-filtre', '');
    await capturer('3-suivi');
    await page.click('[data-groupe="TEST1"]');
    // Pendant le chargement, des lignes squelettes ; puis les vraies lignes des étudiants.
    await page.waitForSelector('#etudiants tr[data-ligne]');
    assert.equal(await page.locator('#etudiants tr').count(), 2);
    // Choix impossibles estompés, avec la raison : Nomunique n’a pas toutes ses fiches validées.
    const reussiteE2 = page.locator('tr[data-ligne="E2"] [data-decider="reussite"]');
    assert.equal(await reussiteE2.getAttribute('aria-disabled'), 'true');
    assert.match(await reussiteE2.getAttribute('title'), /fiches ne sont pas encore validées/);
    assert.equal(await page.locator('tr[data-ligne="E2"] [data-decider="refus"]').getAttribute('aria-disabled'), 'true');
    assert.equal(await texte('[data-filtre-conseil="adecider"]'), 'À décider 1');
    await page.click('[data-etudiant="E1"]');
    assert.equal(await page.locator('[name=decision]:checked').getAttribute('value'), 'ajourne');
    assert.equal(await page.locator('label[data-decision="reussite"]').getAttribute('data-impossible'), '', 'Pas de réussite avec un acquis non atteint.');
    // Clavier : F (refus) prépare le refus et met le curseur dans la motivation ; R est refusé avec la raison.
    await page.locator('#detail-nom').focus();
    await page.keyboard.press('r');
    assert.match(await texte('#suivi-message'), /Réussite impossible pour Essai Premier : un acquis n’est pas atteint/);
    await page.keyboard.press('f');
    assert.equal(await page.locator('[name=decision]:checked').getAttribute('value'), 'refus');
    assert.equal(await page.evaluate(() => document.activeElement?.name), 'motivation');
    await page.locator('label[data-decision="ajourne"]').click();
    await page.fill('[name=motivation]', 'Acquis deux non maîtrisé.');
    // Annuler pendant 5 secondes : rien ne part.
    const avantAnnulation = envois.filter(e => e.action === 'conseil-decider').length;
    await page.click('#decision button[type=submit]');
    assert.match(await texte('#conseil-toast'), /Ajournement pour Essai Premier · enregistrement dans 5 secondes/);
    await page.click('#toast-annuler');
    assert.match(await texte('#suivi-message'), /Décision annulée/);
    await page.waitForTimeout(5500);
    assert.equal(envois.filter(e => e.action === 'conseil-decider').length, avantAnnulation, 'Une décision annulée n’est pas envoyée.');
    await page.click('[data-etudiant="E1"]');
    await page.locator('label[data-decision="ajourne"]').click();
    await page.fill('[name=motivation]', 'Acquis deux non maîtrisé.');
    await page.click('#decision button[type=submit]');
    await page.getByText('Décision enregistrée pour Essai Premier.').waitFor({timeout:15000});
    assert.equal(envois.filter(e => e.action === 'conseil-decider').at(-1).lot.dateConseil, await page.locator('#conseil-date').inputValue(), 'La date du Conseil vient de l’en-tête.');
    await capturer('4-conseil');

    // 4 bis. Procès-verbal : l’impression est interceptée, le contenu et la mise en page imprimée sont vérifiés.
    await page.evaluate(() => { window.print = () => { window.imprime = true; }; });
    await page.click('#conseil-imprimer summary');
    await page.click('#conseil-pv');
    assert.ok(await page.evaluate(() => window.imprime && document.body.classList.contains('impression-pv')));
    const pv = (await page.locator('#pv').textContent()).replace(/\s+/g, ' ');
    assert.match(pv, /Procès-verbal du Conseil des études/);
    assert.match(pv, /Groupe TEST1 · Première session/);
    assert.match(pv, /Essai Premier.*Ajournement.*A2.*Acquis deux non maîtrisé\./);
    assert.match(pv, /2 étudiants · 0 réussite\(s\) · 1 ajournement\(s\) · 0 refus · 1 à décider/);
    if (process.env.IFC_CAPTURE) {
      await page.emulateMedia({media:'print'});
      await page.setViewportSize({width:1123, height:794});
      await page.screenshot({path:path.join(process.env.IFC_CAPTURE, '4-pv.png'), fullPage:true});
      await page.setViewportSize({width:1366, height:900});
      await page.emulateMedia({media:'screen'});
    }
    await page.evaluate(() => document.body.classList.remove('impression-pv'));

    // 4 bis bis. Motivations d’ajournement : une page par étudiant ajourné, acquis non atteints de la grille, texte du Conseil, modifiable.
    await page.click('#conseil-imprimer summary');
    await page.click('#conseil-motivations-ajourne');
    await page.locator('#motivations[open] .mot-page').first().waitFor();
    assert.equal(await page.locator('#motivations .mot-page').count(), 1, 'Une motivation par étudiant ajourné.');
    const motivation = (await page.locator('#motivations .mot-page').innerText()).replace(/\s+/g, ' ');
    assert.match(motivation, /MOTIVATION SUITE À UNE DÉCISION D’AJOURNEMENT/i);
    assert.match(motivation, /Session :? ?1re session/);
    assert.match(motivation, /L’étudiant\(e\) n’a pas été en mesure/);
    // Signatures : celle du titulaire (fiche inchangée) avec son image ; le second a une fiche modifiée depuis, sa place reste vide.
    assert.match(motivation, /Le Conseil des études Essai Titulaire Signé le 07\/12\/2026 Essai Second Signature à refaire[^.]*La direction/);
    assert.equal(await page.locator('#motivations .mot-page .mot-sig img').count(), 1, 'Seule la signature valable est imprimée.');
    assert.equal(await page.locator('#motivations .mot-sig-alerte').evaluate(e => { document.body.classList.add('impression-motivations'); return 1; }), 1);
    await page.emulateMedia({media:'print'});
    assert.ok(await page.locator('#motivations .mot-sig-alerte').isHidden(), 'L’alerte « à refaire » ne s’imprime pas.');
    await page.emulateMedia({media:'screen'});
    await page.evaluate(() => document.body.classList.remove('impression-motivations'));
    assert.equal(await page.locator('#motivations .mot-page').getAttribute('contenteditable'), 'true', 'Le texte se corrige avant d’imprimer.');
    await page.click('#motivations-imprimer');
    assert.ok(await page.evaluate(() => document.body.classList.contains('impression-motivations')));
    assert.match(await page.evaluate(() => document.getElementById('page-portrait')?.textContent || ''), /size:A4 portrait/, 'Les motivations s’impriment en portrait.');
    await page.evaluate(() => { document.body.classList.remove('impression-motivations'); document.getElementById('page-portrait')?.remove(); });
    await page.click('#motivations-fermer');
    await page.click('#conseil-imprimer summary');
    await page.click('#conseil-motivations-refus');
    await page.getByText('Aucun refus décidé en première session pour ce groupe.').waitFor();

    // 4 bis ter. Décision automatique (08/12/2026) : tirée des fiches et motivée par les enseignants, signalée comme telle ;
    // la décision saisie ici est celle de la direction. Sur la motivation imprimée, un paragraphe par cours.
    assert.match(await texte('tr[data-ligne="E1"]'), /Par la direction/, 'Décision de la direction signalée.');
    decisionE1 = {decision:'ajourne', motivation:'Cours un : Texte du titulaire.\n\nCours deux : Texte du second.', dateConseil:'2026-12-08',
      reprises:['A2'], cote:null, revision:2, auto:true};
    await page.click('#conseil-retour');
    await page.click('[data-groupe="TEST1"]');
    await page.waitForFunction(() => /Enregistrée/.test(document.querySelector('tr[data-ligne="E1"]')?.textContent || ''));
    await page.click('[data-etudiant="E1"]');
    assert.match(await texte('#decision-actuelle'), /d’après les fiches des enseignants/);
    assert.equal(await page.locator('[name=motivation]').inputValue(), decisionE1.motivation, 'La motivation des enseignants pré-remplit le formulaire.');
    await page.click('#conseil-imprimer summary');
    await page.click('#conseil-motivations-ajourne');
    await page.locator('#motivations[open] .mot-page').first().waitFor();
    assert.deepEqual((await page.locator('#motivations .mot-page > p').allInnerTexts()).filter(x => /Texte du/.test(x)),
      ['Cours un : Texte du titulaire.', 'Cours deux : Texte du second.'], 'Un paragraphe par cours.');
    await page.click('#motivations-fermer');

    // 4 ter. Grilles du groupe : une feuille par étudiant, résultats réels, sans point en cas de NA.
    await page.click('#conseil-imprimer summary');
    await page.click('#conseil-grilles');
    // Toutes les feuilles restent affichées jusqu’à la fin de l’impression (Chrome prépare son aperçu après window.print()).
    await page.frameLocator('#grilles-groupe-cadre').locator('.impression-toutes .sheet-top').first().waitFor();
    const cadreGrilles = page.frames().find(f => f.url().includes('apercu-enseignant.html'));
    await cadreGrilles.waitForFunction(() => window.imprimeToutes);
    const imprime = await cadreGrilles.evaluate(() => window.imprimeToutes);
    assert.equal(imprime.feuilles, 2, 'Une feuille par étudiant.');
    const premiere = imprime.texte.replace(/\s+/g, ' ').split('Institut Fernand Cocq Année')[1];
    // E1 a sa décision (ajournement) : elle remplace la proposition, sans aucun point.
    assert.match(premiere, /Code DP GIPS-TST.*Essai Premier.*Décision du Conseil · session 1 · Ajournement/);
    assert.doesNotMatch(premiere, /Proposition|Résultat proposé/);
    assert.doesNotMatch(premiere, /Points de maîtrise|Degré de maîtrise|Spécimen/, 'Aucun point ni tampon de démonstration en cas de NA.');
    // Signatures sur la grille : titulaire signé (image), second à refaire ; plus de case pour la direction (08/12/2026).
    assert.match(premiere, /Essai Titulaire Signé le 7 décembre 2026.*Essai Second Signature à refaire : fiche modifiée après la signature/);
    assert.doesNotMatch(premiere, /La direction Date et signature/, 'La grille ne porte plus la signature de la direction.');
    assert.match(premiere, /Dates des examens Un : 12 décembre 2026 · Deux : 15 décembre 2026/, 'La grille est datée par les examens de chaque cours.');
    assert.equal(await cadreGrilles.locator('.impression-toutes .sheet').first().locator('.sheet-signature img').count(), 1);
    assert.match(imprime.texte.replace(/\s+/g, ' ').split('Institut Fernand Cocq Année')[2], /Essai Titulaire Signature à refaire/, 'E2 : fiche du titulaire pas validée, signature à refaire.');
    await capturer('4-grilles-groupe');
    await page.click('#grilles-groupe-fermer');

    // 4 quater. Saisie de la direction : tous les cours, passage d’un cours à l’autre pour le même étudiant.
    await page.click('#conseil-saisie');
    const saisie = page.frameLocator('#grilles-groupe-cadre');
    await saisie.getByRole('button', {name:'Évaluer Nomunique'}).waitFor();
    assert.equal(await saisie.locator('.profile-label').textContent(), 'Cours');
    assert.deepEqual(await saisie.locator('#profile option').allTextContents(), ['Un', 'Deux']);
    await saisie.getByRole('button', {name:'Évaluer Nomunique'}).click();
    assert.equal(await saisie.locator('[name="etat-K1"][value="A"]').isChecked(), true, 'Le brouillon de l’enseignant est repris.');
    await saisie.locator('.question[data-critere="K2"] label.A').click();
    await saisie.locator('.form-actions button.btn.primary[type=submit]').click();
    await saisie.locator('#message', {hasText:'Évaluation validée'}).waitFor();
    assert.match(await saisie.locator('.form-meta').innerText(), /Encodée par la direction/);
    await saisie.locator('[data-cours-fiche="C2"]').click();
    assert.match(await saisie.locator('.page-title').innerText(), /Nomunique/);
    assert.match(await saisie.locator('main').innerText(), /Cours deux/);
    await saisie.locator('.question[data-critere="K3"] label.A').click();
    await saisie.locator('.form-actions button.btn.primary[type=submit]').click();
    await saisie.locator('#message', {hasText:'Évaluation validée'}).waitFor();
    assert.equal(await saisie.locator('.cours-fiche [aria-current]').innerText().then(t => /Deux[\s\S]*Validée/.test(t)), true);
    await capturer('4-saisie-direction');
    const saisies = envois.filter(e => e.action === 'saisie-fiche').map(e => [e.lot.etudiant, e.lot.cours, e.lot.saisie, e.lot.revision]);
    assert.deepEqual(saisies, [['E2', 'C1', 'valider', 1], ['E2', 'C2', 'valider', 0]]);
    const avant = envois.filter(e => e.action === 'conseil-groupe').length;
    await page.click('#grilles-groupe-fermer');
    await page.waitForFunction(() => document.querySelector('#grilles-groupe').open === false);
    await page.waitForTimeout(300);
    assert.equal(envois.filter(e => e.action === 'conseil-groupe').length, avant + 1, 'Le groupe se recharge après la saisie.');

    // 4 quinquies. Clôture de l’encodage du groupe, puis réouverture.
    await page.waitForSelector('#conseil-cloture:not([disabled])');
    assert.match(await page.locator('#etat-cloture').textContent(), /Encodage ouvert/);
    await page.click('#conseil-cloture');
    await page.getByText('Encodage clôturé pour TEST1.').waitFor();
    assert.match(await page.locator('#etat-cloture').textContent(), /Encodage clôturé le 27\/11\/2026/);
    assert.equal(await page.locator('#conseil-cloture').textContent(), 'Rouvrir l’encodage');
    await page.click('#conseil-cloture');
    await page.getByText('Encodage rouvert pour TEST1.').waitFor();
    assert.deepEqual(envois.filter(e => e.action === 'encodage-clore').map(e => e.lot.clos), [true, false]);

    // 4 sexies. Remise à zéro : un mauvais code n’envoie rien ; le bon code envoie la demande puis recharge le groupe.
    reponsePrompt = 'AUTRE';
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.click('#conseil-zero');
    await page.getByText('Code différent (« AUTRE ») : il faut recopier le code du groupe, TEST1. Rien n’a été effacé.').waitFor();
    assert.ok(await page.locator('#suivi-message').evaluate(e => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }), 'Le message est à l’écran.');
    assert.equal(envois.filter(e => e.action === 'groupe-remettre-a-zero').length, 0);
    const avantZero = envois.filter(e => e.action === 'conseil-groupe').length;
    reponsePrompt = 'test1';
    await page.click('#conseil-zero');
    await page.getByText('Groupe TEST1 remis à zéro : 5 version(s) de fiche et 1 décision(s) effacées.', {exact:false}).waitFor();
    assert.deepEqual(envois.filter(e => e.action === 'groupe-remettre-a-zero').map(e => e.lot.confirmation), ['TEST1']);
    assert.ok(envois.filter(e => e.action === 'conseil-groupe').length > avantZero, 'Le groupe se recharge après la remise à zéro.');
    reponsePrompt = '';
    await page.click('#conseil-retour');
    await page.waitForSelector('#suivi-liste:not([hidden])');

    // 5. Année et comptes : comparaison reçue du site, publication de l’année.
    await page.click('.onglets-direction a[href="#annee"]');
    assert.match(await texte('#comparaison'), /2 groupe\(s\) modifié\(s\)/);
    // 5 ter. Comptes enseignants (07/12/2026) : une ligne par enseignant GIPS, adresse école proposée, connexion refusée attribuée.
    assert.equal(await page.locator('#demandes, #publier-validations').count(), 0, 'Plus de demandes à valider.');
    const profs = await page.evaluate(() => IFCGipsActif.organisation.enseignants.map(p => ({id:p.id, adresse:(p.adresse || '').toLowerCase()})));
    assert.equal(await page.locator('#comptes tr[data-ligne-gips]').count(), profs.length);
    const avecEcole = profs.filter(p => p.adresse.endsWith('@secondairexl.com'));
    for (const p of avecEcole.slice(0, 3)) assert.equal(await page.inputValue(`#comptes input[data-gips="${p.id}"]`), p.adresse, 'Adresse école proposée.');
    const autre = profs.find(p => p.adresse && !p.adresse.endsWith('@secondairexl.com'));
    if (autre) assert.equal(await page.inputValue(`#comptes input[data-gips="${autre.id}"]`), '', 'Adresse hors école non proposée.');
    assert.ok(await page.isEnabled('#comptes-enregistrer'), 'Les propositions restent à enregistrer.');
    assert.match(await texte('#comptes-refus'), /inconnu@ecole\.test · Essai Inconnu/);
    const sansAdresse = profs.find(p => !p.adresse.endsWith('@secondairexl.com'));
    await page.click('[data-comptes-filtre="completer"]');
    assert.equal(await page.locator('#comptes tr[data-ligne-gips]:not([hidden])').count(), profs.length - avecEcole.length, 'Filtre « À compléter ».');
    await page.selectOption('[data-attribuer="inconnu@ecole.test"]', sansAdresse.id);
    assert.equal(await page.inputValue(`#comptes input[data-gips="${sansAdresse.id}"]`), 'inconnu@ecole.test');
    assert.match(await texte(`#comptes tr[data-ligne-gips="${sansAdresse.id}"]`), /À enregistrer/);
    // Doublon : refusé sur T:, rien n’est envoyé.
    const envoisAvant = envois.filter(e => e.action === 'autorisations').length;
    await page.click('[data-comptes-filtre="tous"]');
    await page.fill(`#comptes input[data-gips="${avecEcole[0].id}"]`, 'INCONNU@ecole.test');
    await page.click('#comptes-enregistrer');
    await page.getByText('La même adresse est donnée à deux enseignants : inconnu@ecole.test.').waitFor();
    assert.equal(envois.filter(e => e.action === 'autorisations').length, envoisAvant);
    await page.fill(`#comptes input[data-gips="${avecEcole[0].id}"]`, avecEcole[0].adresse);
    await page.click('#comptes-enregistrer');
    await page.getByText(/adresse\(s\) autorisée\(s\) sur le site/).waitFor();
    const envoi = envois.filter(e => e.action === 'autorisations').at(-1).lot.adresses;
    assert.equal(envoi[sansAdresse.id], 'inconnu@ecole.test');
    assert.equal(envoi[avecEcole[0].id], avecEcole[0].adresse);
    assert.equal(Object.keys(envoi).length, profs.length, 'Toute la liste part, adresses vides comprises.');
    assert.match(await texte(`#comptes tr[data-ligne-gips="${sansAdresse.id}"]`), /Autorisé, pas encore connecté/);
    assert.equal(await page.locator('#comptes-refus li').count(), 0, 'La connexion attribuée quitte la liste des refus.');
    assert.ok(await page.isDisabled('#comptes-enregistrer'), 'Rien de plus à enregistrer.');
    if (process.env.IFC_CAPTURE) await page.locator('.comptes-enseignants').screenshot({path:path.join(process.env.IFC_CAPTURE, 'comptes-enseignants.png')});
    // 5 bis. Promotions de l’école : ordre, code regroupé, groupe classé à la main, enregistrés sur T: puis publiés.
    await page.waitForSelector('#promotions .promotions-ordre li');
    const ordreAffiche = async () => (await page.locator('#promotions .promotions-ordre li b').allInnerTexts()).map(t => t.trim());
    const ordre0 = await ordreAffiche();
    assert.ok(ordre0.length >= 3, 'Les promotions de GIPS sont listées : ' + ordre0.join(', '));
    await page.click('#promotions [data-descendre="0"]');
    assert.deepEqual((await ordreAffiche()).slice(0, 2), [ordre0[1], ordre0[0]], 'La première promotion descend d’un cran.');
    await page.fill('#promotions [name=tete]', ordre0[2].toLowerCase());
    await page.click('#promotions [data-tete] button');
    assert.deepEqual((await ordreAffiche()).slice(0, 3), [ordre0[2], ordre0[1], ordre0[0]], 'Mettre en tête place la promotion devant les autres.');
    const codeFusion = await page.locator('#promotions [data-renommer]').last().getAttribute('data-renommer');
    const cible = ordre0.find(c => c !== codeFusion);
    await page.fill(`#promotions [data-renommer="${codeFusion}"]`, cible.toLowerCase());
    await page.press(`#promotions [data-renommer="${codeFusion}"]`, 'Tab');
    assert.ok(!(await ordreAffiche()).includes(codeFusion), codeFusion + ' est regroupé dans ' + cible + '.');
    await page.locator('#promotions details').last().evaluate(d => { d.open = true; });
    const champGroupe = page.locator('#promotions [data-groupe-promotion]').last();
    const groupeEssai = await champGroupe.getAttribute('data-groupe-promotion');
    await champGroupe.fill('essai 1');
    await champGroupe.press('Tab');
    assert.ok((await ordreAffiche()).includes('ESSAI1'), 'La promotion saisie à la main est ajoutée (mise en forme ESSAI1).');
    await page.click('#publier-organisation');
    await page.getByText('Enregistre d’abord les promotions sur T:').waitFor();
    await page.click('#promotions-enregistrer');
    await page.getByText('Promotions enregistrées sur T:').waitFor();
    const reglageT = await page.evaluate(async () => {
      const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('projet-essai')).getDirectoryHandle('Donnees');
      return (await (await d.getFileHandle('promotions-reglage.js')).getFile()).text();
    });
    assert.match(reglageT, /window\.IFCPromotionsReglage = /);
    assert.ok(reglageT.includes('"ESSAI1"') && reglageT.includes('"' + codeFusion + '": "' + cible + '"'), 'Le réglage est écrit sur T:.');
    await capturer('5-promotions');
    await page.click('#publier-organisation');
    await page.getByText('Année publiée sur le site.').waitFor();
    const publie = JSON.parse(zlib.gunzipSync(Buffer.from(envois.filter(e => e.action === 'publier-organisation').at(-1).lot.gzip, 'base64')).toString('utf8'));
    assert.deepEqual(publie.ordrePromotions.slice(0, 3), [ordre0[2], ordre0[1], ordre0[0]], 'L’ordre de l’école part au site.');
    assert.ok(!publie.ordrePromotions.includes(codeFusion) && publie.ordrePromotions.includes('ESSAI1'));
    assert.deepEqual(publie.groupes.find(g => g.id === groupeEssai).promotions, ['ESSAI1'], 'Le groupe classé à la main part avec sa promotion.');
    assert.ok(publie.groupes.every(g => !g.promotions.includes(codeFusion)), 'Le code regroupé ne part plus.');
    assert.ok(publie.sectionsPromotions && Object.keys(publie.sectionsPromotions).every(c => publie.ordrePromotions.includes(c)), 'Les sections des promotions partent au site.');
    assert.ok(!Object.hasOwn(publie.sectionsPromotions, 'ESSAI1'), 'Une promotion sans section proposée reste dans « Autres groupes ».');
    await capturer('5-annee');

    // 6. Grilles : publication avec la clé des Réglages, version confirmée sur T:.
    await page.click('.onglets-direction a[href="#grilles"]');
    const pilote = await page.evaluate(() => window.IFCReferentiel.code);
    if (!await page.locator(`[data-ouvrir-ue="${pilote}"]`).count()) await page.uncheck('#gips-organisees');
    await page.click(`[data-ouvrir-ue="${pilote}"]`);
    // 6 bis. Aperçu enseignant : la page enseignant avec la grille ouverte, sans toucher à la maquette du navigateur.
    await page.click('#apercu-ouvrir');
    const cadre = page.frameLocator('#apercu-cadre');
    await cadre.locator('.sheet-top').waitFor();
    assert.match((await cadre.locator('main').innerText()).replace(/\s+/g, ' '), new RegExp(await page.evaluate(() => window.IFCReferentiel.titre.slice(0, 30))));
    await cadre.locator('#profile').selectOption({index:1});
    await cadre.locator('main [data-fiche]').first().click();
    await cadre.locator('main input[type=radio]').first().waitFor();
    assert.doesNotMatch(await cadre.locator('main').innerText(), /Conseil des études a statué/, 'Aucune fiche d’essai n’est verrouillée par une décision.');
    await capturer('6-apercu');
    await page.click('#apercu-fermer');
    assert.equal(await page.evaluate(() => localStorage.getItem('ifc-evaluations-demo-v1')), null);
    await page.click('#onglet-publication');
    await page.click('#publier-grille');
    await page.waitForFunction(() => /^Version \d+ publiée\./.test(document.querySelector('#grille-message').textContent));
    const surT = await page.evaluate(async () => {
      const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('projet-essai')).getDirectoryHandle('Donnees');
      return JSON.parse(await (await (await d.getFileHandle('grilles-locales.json')).getFile()).text());
    });
    const publiee = surT.ues.find(e => e.grille.code === pilote);
    assert.ok(publiee.versionPubliee >= 2 && publiee.brouillon === false, 'La version publiée est notée sur T:.');
    await capturer('6-grille');

    // 7. Rechargement : clé et dossier retenus, sans nouvelle saisie.
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#voyants').textContent.includes('T:') && !document.querySelector('#voyants').textContent.includes('à autoriser'));
    assert.doesNotMatch(await texte('#voyants'), /Clé à saisir|à autoriser/);

    // 8. Répertoire : lu dans l’extrait GIPS, sans fichier à choisir.
    await page.click('.onglets-direction a[href="#repertoire"]');
    await page.waitForSelector('#repertoire-resultats [data-ouvrir]');
    assert.ok(await page.locator('#repertoire-resultats [data-ouvrir]').count() > 10);
    await page.locator('#repertoire-resultats [data-ouvrir="groupe"]').first().click();
    assert.match(await texte('#repertoire-resultats'), /Cours et enseignants/);
    // Fiche d’un enseignant : lien vers sa vue sur le site (« Voir comme un professeur »), sans quitter la page.
    await page.locator('#repertoire-resultats [data-ouvrir="enseignant"]').first().click();
    const vue = page.locator('#repertoire-resultats a', {hasText:'Voir comme ce professeur sur le site'});
    const adresse = new URL(await vue.getAttribute('href'));
    assert.equal(adresse.origin + adresse.pathname, 'https://ifc.ixelles.be/evaluation-ifc/');
    assert.ok(adresse.searchParams.get('enseignant') && adresse.searchParams.get('annee') === '2026-2027', adresse.href);
    assert.equal(await vue.getAttribute('target'), '_blank');
    assert.ok(new URL(await page.locator('#repertoire-resultats td a').first().getAttribute('href')).searchParams.get('groupe'), 'Lien par groupe.');
    await capturer('7-repertoire-enseignant');

    // 9. Réglages : compte d’essai pour se connecter avec Microsoft comme un professeur, en lecture seule.
    await page.click('.onglets-direction a[href="#reglages"]');
    await page.waitForFunction(() => /Aucun compte d’essai actif/.test(document.querySelector('#essai-etat').textContent));
    assert.ok(await page.locator('#essai-prof option').count() > 5, 'Les professeurs de l’extrait GIPS sont proposés.');
    await page.click('#essai-activer');
    assert.match(await texte('#essai-etat'), /adresse Microsoft complète/);
    await page.fill('#essai-adresse', 'Essai.Direction@example.test');
    await page.click('#essai-activer');
    assert.match(await texte('#essai-etat'), /Choisis le professeur/);
    const profEssai = await page.locator('#essai-prof option').nth(1).getAttribute('value');
    await page.selectOption('#essai-prof', profEssai);
    await page.click('#essai-activer');
    await page.waitForFunction(() => /Actif jusqu’au/.test(document.querySelector('#essai-etat').textContent));
    assert.match(await texte('#essai-etat'), /essai\.direction@example\.test ouvre l’espace de Professeur choisi/);
    const envoiEssai = envois.filter(e => e.action === 'essai').at(-1).lot;
    assert.equal(envoiEssai.enseignant, profEssai);
    await capturer('8-reglages-essai');
    await page.click('#essai-arreter');
    await page.waitForFunction(() => /Aucun compte d’essai actif/.test(document.querySelector('#essai-etat').textContent));
    assert.equal(envois.filter(e => e.action === 'essai').at(-1).lot.arreter, true);

    const actions = envois.map(e => e.action);
    for (const a of ['actualiser', 'suivi', 'conseil-groupe', 'conseil-decider', 'saisie-groupe', 'saisie-fiche', 'encodage-clore', 'publier-organisation', 'publier-grille', 'essai']) assert.ok(actions.includes(a), 'Envoi ' + a);
    assert.ok(envois.every(e => e.cle), 'Chaque envoi porte la clé des Réglages.');
    assert.deepEqual(externes, [], 'Aucun appel à un autre site.');
    assert.deepEqual(erreurs, []);
    console.log('OK · page unique · ' + actions.length + ' envois imités (' + [...new Set(actions)].join(', ') + ')');
  } finally {
    await browser.close();
    local.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
