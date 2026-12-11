const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.IFC_PLAYWRIGHT ||
  path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));

async function run() {
  const browser = await chromium.launch({channel:'chrome'});
  const page = await browser.newPage({viewport:{width:1366,height:900}});
  const erreurs = [];
  page.on('pageerror',err => erreurs.push(err.message));
  const fichier = path.resolve(__dirname,'../Maquette.html');
  try {
    const ouvrirMenu = async nom => {
      await page.locator('#menu summary').click();
      await page.getByRole('navigation').getByRole('button',{name:nom,exact:true}).click();
    };
    const capturer = async nom => {
      if (!process.env.IFC_CAPTURE) return;
      await page.screenshot({path:path.join(process.env.IFC_CAPTURE,nom+'.png'),fullPage:true});
    };
    await page.goto(pathToFileURL(fichier).href);
    assert.equal(await page.locator('h1').textContent(),'Vue d’ensemble');
    assert.equal(await page.locator('.course').count(),6);
    // Reprendre aussi une sauvegarde dans l’ancien format, sans responsable.
    await page.evaluate(() => localStorage.setItem('ifc-evaluations-demo-v1',JSON.stringify(window.IFCDemonstration.dossiers)));
    await page.reload();
    await ouvrirMenu('Suivi par cours');
    const responsable = page.getByLabel('Enseignant responsable');
    assert.equal(await responsable.inputValue(),'');
    await responsable.selectOption('com');
    await page.getByRole('button',{name:'Enregistrer le responsable'}).click();
    assert.match(await page.locator('#message').textContent(),/Responsable enregistré/);
    await page.reload();
    assert.match(await page.locator('.hero').textContent(),/Responsable de l’UE · Éloïse Sureau/);
    await page.locator('#profile').selectOption('com');
    assert.match(await page.locator('.encodage-barre').textContent(),/responsable de l’UE/i);
    assert.equal(await page.getByLabel('Enseignant responsable').count(),0);
    await page.locator('#profile').selectOption('direction');
    await capturer('accueil-clair');
    await page.getByRole('button',{name:'Mode sombre'}).click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'sombre');
    await capturer('accueil-sombre');
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'sombre');
    await page.getByRole('button',{name:'Mode sombre'}).click();
    await page.locator('#q').fill('IFC-002');
    await page.locator('#q').press('Enter');
    assert.equal(await page.locator('tbody tr').count(),1);
    assert.match(await page.locator('tbody').textContent(),/Nora Aveline/);
    await ouvrirMenu('Vue d’ensemble');
    await page.getByRole('button',{name:'Ouvrir les étudiants'}).click();
    assert.equal(await page.locator('tbody tr').count(),25);
    await page.locator('#filtre').selectOption('ajourne');
    assert.equal(await page.locator('tbody tr').count(),1);
    await page.getByRole('button',{name:'Ouvrir la grille de Alma Aubépine'}).click();
    assert.equal(await page.locator('.rubric th[rowspan]').count(),4);
    assert.equal(await page.locator('.rubric tbody tr').count(),17);
    // Décision du Conseil déjà prise : elle remplace la proposition.
    assert.match(await page.locator('.sheet-summary').textContent(),/Décision du Conseil des études · Ajournement/);
    assert.doesNotMatch(await page.locator('.sheet-summary').textContent(),/Résultat proposé|Proposition/);
    assert.doesNotMatch(await page.locator('.sheet-summary').textContent(),/Degré de maîtrise|Points de maîtrise|Cote proposée/);
    assert.doesNotMatch(await page.locator('.sheet-summary').textContent(),/0\/100/);
    await page.locator('#choix-etudiant').selectOption('002');
    assert.match(await page.locator('.sheet-summary').textContent(),/seuil de 50\/100/);
    // Moyennes pondérées par les périodes et l’autonomie des cours (20, 24, 24, 24, 16 et 12 sur 120).
    const maitriseComplete = await page.locator('.sheet-summary').textContent();
    assert.match(maitriseComplete,/La précision et la clarté de la présentation · 9,13 \/ 12,5/);
    assert.match(maitriseComplete,/Points de maîtrise · 36,53 \/ 50/);
    assert.match(maitriseComplete,/Cote proposée · 86,53 \/ 100/);
    await page.locator('#choix-etudiant').selectOption('003');
    assert.match(await page.locator('.sheet-summary').textContent(),/0 notes sur 6/);
    assert.match(await page.locator('.sheet-summary').textContent(),/Cote proposée · En attente des notes de maîtrise/);
    // Valider la fiche ouverte avec le bouton principal (« Valider et suivant » ou « Valider »).
    const valider = async () => {
      await page.locator('.form-actions button.btn.primary[type=submit]').click();
      await page.waitForFunction(() => !document.querySelector('#evaluation button[data-auto]') || /validée|choisissez|justification|Renseignez|motivation/i.test(document.querySelector('#message')?.textContent || ''));
    };
    for (const [cours, note] of [['com',8],['psy',9],['san',10],['org',11],['art',12],['deo',10]]) {
      await page.locator('#profile').selectOption(cours);
      await page.getByRole('button',{name:'Consulter Ilyas Averse'}).click();
      assert.equal(await page.locator('#evaluation [name^="etat-"]').first().isDisabled(),true);
      // Fiche validée : l’enseignant la rouvre lui-même pour ajouter ses points.
      await page.getByRole('button',{name:'Modifier cette fiche'}).click();
      assert.match(await page.locator('.form-meta').textContent(),/En modification/);
      assert.equal(await page.locator('[name="point-0"]').inputValue(),'');
      for (const [i,point] of [note,8,9,10].entries()) {
        await page.locator('[name="point-'+i+'"]').fill(String(point));
      }
      await valider();
      assert.match(await page.locator('#message').textContent(),/Ilyas Averse validée|Évaluation validée/);
      if (cours === 'art') {
        await page.locator('#profile').selectOption('direction');
        await ouvrirMenu('Grille individuelle');
        await page.locator('#choix-etudiant').selectOption('003');
        assert.match(await page.locator('.sheet-summary').textContent(),/5 notes sur 6/);
        assert.match(await page.locator('.sheet-summary').textContent(),/Cote proposée · En attente des notes de maîtrise/);
      }
    }
    await page.locator('#profile').selectOption('direction');
    await ouvrirMenu('Grille individuelle');
    await page.locator('#choix-etudiant').selectOption('003');
    assert.match(await page.locator('.sheet-summary').textContent(),/La précision et la clarté de la présentation · 9,93 \/ 12,5/);
    assert.match(await page.locator('.sheet-summary').textContent(),/Cote proposée · 86,93 \/ 100/);
    await page.locator('#profile').selectOption('com');
    await page.getByRole('button',{name:'Consulter Ilyas Averse'}).click();
    await page.getByRole('button',{name:'Modifier cette fiche'}).click();
    const noteCommunication = page.locator('[name="point-0"]');
    assert.equal(await noteCommunication.inputValue(),'8');
    // Sur ordinateur, les points se tapent ; Entrée passe au degré suivant.
    await noteCommunication.fill('0');
    await noteCommunication.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement?.name), 'point-1');
    assert.equal(await page.locator('.encodage-panneau .jauge-curseur').count(), 0, 'Pas de jauge sur ordinateur.');
    assert.equal(await noteCommunication.inputValue(),'0');
    await valider();
    await page.locator('#profile').selectOption('direction');
    await ouvrirMenu('Grille individuelle');
    await page.locator('#choix-etudiant').selectOption('003');
    assert.match(await page.locator('.sheet-summary').textContent(),/Cote proposée · 85,6 \/ 100/);
    await page.locator('#choix-etudiant').selectOption('014');
    assert.match(await page.locator('.sheet-summary').textContent(),/Évaluation incomplète/);
    await page.emulateMedia({media:'print'});
    assert.equal(await page.locator('.app-header').isVisible(),false);
    assert.equal(await page.locator('.sheet').isVisible(),true);
    assert.equal(await page.locator('.sheet').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
    await capturer('grille-impression');
    await page.emulateMedia({media:'screen'});

    await page.locator('#profile').selectOption('com');
    assert.match(await page.locator('.continuer').textContent(),/Continuer : \d+ étudiants? à évaluer/);
    assert.match(await page.locator('.aide-encodage').textContent(),/Comment ça marche/);
    assert.equal(await page.locator('#profile optgroup option').count(),6);
    assert.equal(await page.locator('nav button').count(),1);
    // Sur ordinateur : la grille du groupe (une ligne par étudiant, une case par critère) et le panneau de l’étudiant choisi.
    assert.equal(await page.locator('.grille-groupe').isVisible(),true);
    assert.equal(await page.locator('.grille-groupe th.code').count(),2);
    await page.locator('[data-filtre-grille="valides"]').click();
    assert.ok(await page.locator('.grille-groupe tbody tr:not([hidden])').count() > 10, 'Filtre « Validées ».');
    await page.locator('[data-filtre-grille="tous"]').click();
    await page.locator('#recherche').fill('garance');
    assert.equal(await page.locator('.grille-groupe tbody tr:not([hidden])').count(),1);
    await page.getByRole('button',{name:'Évaluer Nina Garance'}).click();
    assert.match(await page.locator('.panneau-tete').textContent(),/Nina Garance/);
    assert.equal(await page.locator('.question').count(),2);
    // Fiche sans jargon : ni code de l’UE ni origine des critères ; deux boutons par critère.
    assert.doesNotMatch(await page.locator('.page-head, main').first().textContent(),/UE 98 52 13 U 21 D1|Complément proposé|Non évalué/);
    await capturer('fiche-enseignant');
    assert.match(await page.locator('.question').first().textContent(),/C3\.8/);
    assert.equal(await page.locator('.question').first().locator('.justification').isVisible(),false);
    await page.locator('.form-actions button.btn.primary[type=submit]').click();
    assert.match(await page.locator('#message').textContent(),/choisissez/i);
    const c38 = page.locator('[name="etat-C3.8"][value="NA"]');
    // Au clavier dans la grille : N sur C3.8, puis le focus passe seul à C3.9, où A suffit.
    const caseC38 = page.locator('.grille-groupe tr[aria-current] [data-cellule="C3.8"]');
    await caseC38.focus();
    assert.match(await page.locator('[data-critere-focus]').textContent(),/C3\.8 · A3 · Propose des modes de communication/);
    await page.keyboard.press('n');
    assert.equal(await c38.isChecked(),true);
    assert.equal(await caseC38.getAttribute('data-etat'),'NA');
    assert.equal(await page.locator('.question[data-critere="C3.8"] .justification').isVisible(),true, 'La justification apparaît pour un non acquis.');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.cellule),'C3.9', 'Le focus passe au critère suivant.');
    await page.keyboard.press('a');
    assert.equal(await page.locator('[name="etat-C3.9"][value="A"]').isChecked(),true);
    await page.locator('.form-actions button.btn.primary[type=submit]').click();
    assert.match(await page.locator('#message').textContent(),/justification/i);
    await page.locator('[name="note-C3.8"]').fill('Justification fictive pour le test.');
    // Un critère non acquis : la maîtrise disparaît de la fiche et n’est pas enregistrée.
    assert.equal(await page.locator('.maitrise-fields .dimensions').isVisible(),false);
    assert.match(await page.locator('[data-sans-maitrise]').textContent(),/Pas de points de maîtrise/);
    // Un non acquis : l’enseignant motive l’ajournement avant de valider (directeur, 08/12/2026).
    assert.equal(await page.locator('[data-motivation-bloc]').isVisible(),true, 'La motivation apparaît avec un non acquis.');
    assert.match(await page.locator('[data-motivation-bloc] h2').textContent(),/Motivation de l’ajournement/);
    await page.locator('.form-actions button.btn.primary[type=submit]').click();
    assert.match(await page.locator('#message').textContent(),/motivation de l’ajournement/i);
    await page.locator('[name="motivation"]').fill('Motivation fictive pour le test.');
    // Brouillon enregistré tout seul, sans bouton.
    await page.waitForFunction(() => /Enregistré à/.test(document.querySelector('[data-auto-etat]')?.textContent || ''));
    await page.reload();
    await page.locator('#profile').selectOption('com');
    await page.getByRole('button',{name:'Évaluer Nina Garance'}).click();
    assert.equal(await c38.isChecked(),true);
    assert.equal(await page.locator('[name="note-C3.8"]').inputValue(),'Justification fictive pour le test.');
    assert.equal(await page.locator('[name="motivation"]').inputValue(),'Motivation fictive pour le test.', 'La motivation est gardée avec le brouillon.');
    await valider();
    assert.match(await page.locator('#message').textContent(),/Nina Garance validée/);
    // « Valider et suivant » ouvre le prochain étudiant à évaluer ; la fiche de Nina est validée et figée.
    assert.doesNotMatch(await page.locator('.panneau-tete').textContent(),/Nina Garance/);
    await page.getByRole('button',{name:'Consulter Nina Garance'}).click();
    assert.equal(await c38.isDisabled(),true);
    assert.equal(await page.locator('.grille-groupe tr[aria-current] [data-cellule="C3.8"]').getAttribute('aria-disabled'),'true', 'Une fiche validée se lit sans se modifier.');
    // « Tout en Non acquis » puis « Tout en Acquis » pour l’étudiant ouvert, dans un cours à quatre critères.
    await page.locator('#profile').selectOption('psy');
    await page.locator('[data-filtre-grille="afaire"]').click();
    await page.locator('.grille-groupe tbody tr:not([hidden]) .ligne-etudiant').first().click();
    await page.locator('[data-tout-etat="NA"]').click();
    assert.deepEqual([...new Set(await page.locator('.grille-groupe tr[aria-current] .cellule[data-cellule]').evaluateAll(b => b.map(x => x.dataset.etat)))], ['NA'], 'Tout le cours en NA.');
    assert.ok(await page.locator('.panneau-criteres .question[data-critere]:not([hidden])').count() > 0, 'Les justifications s’ouvrent.');
    await page.locator('[data-tout-etat="A"]').click();
    assert.deepEqual([...new Set(await page.locator('.grille-groupe tr[aria-current] .cellule[data-cellule]').evaluateAll(b => b.map(x => x.dataset.etat)))], ['A'], 'Tout le cours en A.');
    await page.locator('#profile').selectOption('direction');
    await ouvrirMenu('Grille individuelle');
    await page.locator('#choix-etudiant').selectOption('014');
    assert.match(await page.locator('.rubric').textContent(),/Justification fictive pour le test/);
    assert.doesNotMatch(await page.locator('.sheet-summary').textContent(),/Appréciation fictive/);
    assert.match(await page.locator('.sheet-summary').textContent(),/Résultat proposé · Ajournement/);
    assert.doesNotMatch(await page.locator('.sheet-summary').textContent(),/Degré de maîtrise|Points de maîtrise|Cote proposée/);
    await ouvrirMenu('Délibération');
    assert.match(await page.locator('main').textContent(),/Justification fictive pour le test/);

    // Échec d’enregistrement : bandeau rouge (role alert) avec Réessayer, la saisie reste à l’écran.
    await page.locator('#profile').selectOption('org');
    await page.locator('[data-filtre-grille="afaire"]').click();
    await page.locator('.grille-groupe tbody tr:not([hidden]) .ligne-etudiant').first().click();
    await page.evaluate(() => localStorage.setItem('ifc-evaluations-demo-v1', localStorage.getItem('ifc-evaluations-demo-v1') + ' '));
    await page.locator('.grille-groupe tr[aria-current] .cellule[data-cellule]').first().click();
    await page.waitForSelector('#evaluation [data-echec][role=alert]');
    assert.match(await page.locator('[data-echec]').textContent(),/Non enregistré\..*autre onglet.*Votre saisie reste à l’écran/);
    assert.equal(await page.locator('[data-echec] [data-reessayer]').isVisible(),true);
    assert.match(await page.locator('[data-auto-etat]').textContent(),/Non enregistré/);
    page.once('dialog', d => d.accept());
    await page.reload();
    await page.setViewportSize({width:390,height:844});
    await ouvrirMenu('Vue d’ensemble');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    await capturer('accueil-mobile');
    await page.getByRole('button',{name:'Ouvrir les étudiants'}).click();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    await page.getByRole('button',{name:'Ouvrir la grille de Alma Aubépine'}).click();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    // Fiche enseignant sur téléphone : rien ne déborde, le bouton principal reste visible en bas de l’écran.
    await page.locator('#profile').selectOption('psy');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    await page.locator('.continuer button').click();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    assert.equal(await page.locator('.form-actions').evaluate(e=>getComputedStyle(e).position),'sticky');
    // Sur téléphone, une jauge par degré : tant qu’elle n’a pas bougé, « Pas encore noté » ; en la glissant, le champ se remplit.
    const jauge = page.locator('.jauge-curseur[data-jauge="0"]');
    assert.equal(await page.locator('[data-jauge-valeur="0"]').textContent(), 'Pas encore noté');
    await jauge.focus();
    for (let k = 0; k < 19; k++) await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('[name="point-0"]').inputValue(), '9.5');
    assert.equal(await page.locator('[data-jauge-valeur="0"]').textContent(), '9,5 / 12,5');
    assert.equal(await page.locator('.form-actions button.btn.primary').isVisible(),true);
    await capturer('fiche-mobile');
    assert.deepEqual(erreurs,[]);
    console.log('Parcours validés : 25 étudiants, six cours, filtres, seuils, grille A4, brouillon, validation, délibération et affichage mobile.');
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});