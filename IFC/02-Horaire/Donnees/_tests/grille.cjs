// Grille de l'année (admin) : peindre, prolonger, gomme, annuler, verrous. Aperçu isolé : rien n'est écrit sur T:.
const path = require('path'), fs = require('fs'), assert = require('assert/strict');
const {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const root = path.join(__dirname, '..'), output = path.join(root, 'output', 'grille');
const fichier = path.join(root, 'output', 'preview-grille', 'index.html');
let nb = 0;
function ok(n, condition){ assert.ok(condition, n); nb++; console.log('OK', n); }
const memoire = p => p.evaluate(() => JSON.parse(MEMOIRE_PREVIEW.texte.replace('window.DONNEES = ', '').replace(/;\s*$/, '')));
(async () => {
  fs.mkdirSync(output, {recursive:true});
  const nav = await chromium.launch({channel:'msedge', headless:true});
  try {
    const p = await nav.newPage({viewport:{width:1600, height:1000}}), erreurs = [];
    p.on('pageerror', e => erreurs.push(e.message));
    await p.goto(pathToFileURL(fichier).href);
    await p.waitForSelector('.gr-table');
    ok('Bouton Grille visible et actif', await p.locator('[data-vue="grille"].actif').count() === 1);
    ok('Admin : Grille en premier dans les choix de vue', await p.evaluate(() => document.querySelector('.vue-choix button').dataset.vue === 'grille'));
    ok('Lien vers une date précise : ouvre la semaine', await p.evaluate(() => { ouvrir('section', 'Educ 1A', '2026-12-02'); const r = etat.vue === 'semaine' && etat.semaine === '2026-11-30'; etat.vue = 'grille'; rendre(); return r; }));
    ok('Une ligne par jour ouvrable de l’année', await p.locator('[data-gr-jour]').count() > 180);
    ok('Colonnes = créneaux de la section (Educ 1A : 4)', await p.locator('.gr-table thead th').count() === 6);
    ok('Pinceaux = cours de la section + gomme', await p.locator('[data-gr-brush]').count() === await p.evaluate(() => D.ues.filter(u => u.section === 'Educ 1A').length + 1));
    await p.screenshot({path:path.join(output, 'grille-clair.png')});

    // Cas : un cours et une case future libre, sans conflit
    const cas = await p.evaluate(() => {
      for (const u of D.ues.filter(x => x.section === 'Educ 1A' && x.periodes && x.profs.length)){
        GR.brush = u.id; GR.local = localDeUE(u, 'Educ 1A');
        for (const td of document.querySelectorAll('td.gr-c[data-gr]:not(.gr-plein):not(.gr-verrou):not(.gr-couvert)')){
          const k = td.dataset.gr, [j, ci] = k.split('|'); if (j <= '2026-11-20' || conge(j)) continue;
          if (!obstacles(candidatGrille(u, j, GR.cols[+ci])).length){ GR.brush = null; return {ue:u.id, k, j}; }
        }
      }
      GR.brush = null; return null;
    });
    ok('Case libre trouvée pour le test', !!cas);
    const n0 = await p.evaluate(() => D.seances.length);
    await p.locator(`[data-gr-brush="${cas.ue}"]`).click();
    ok('Le pinceau choisi est mis en évidence', await p.locator(`[data-gr-brush="${cas.ue}"].on`).count() === 1);
    await p.locator(`td[data-gr="${cas.k}"]`).click();
    await p.waitForFunction(() => ENR.etat === 'ok' && D.journal[0].quoi.startsWith('Grille'));
    ok('Un clic crée une vraie séance', await p.evaluate(n0 => D.seances.length === n0 + 1, n0));
    const s = await p.evaluate(c => D.seances.find(s => s.ue === c.ue && s.date === c.j && GR.cols.some(x => x.debut === s.debut)), cas);
    ok('Séance complète (section, prof du cours, local, type, statut)', s && s.sections[0] === 'Educ 1A' && s.profs.length && s.local && s.type === 'cours' && s.statut === 'prevue');
    ok('Séance enregistrée dans donnees.js (mémoire de l’aperçu)', (await memoire(p)).seances.some(x => x.id === s.id));
    ok('La case affiche le cours', await p.locator(`td[data-gr="${cas.k}"].gr-plein`).count() === 1);

    await p.locator('[data-gr-undo]').click();
    await p.waitForFunction(() => ENR.etat === 'ok' && D.journal[0].quoi.includes('annulation'));
    ok('Annuler retire la séance et enregistre', await p.evaluate(n0 => D.seances.length === n0, n0) && !(await memoire(p)).seances.some(x => x.id === s.id));

    // Glisser sur plusieurs jours du même créneau (vers le bas)
    const lignes = await p.evaluate(c => { const [j, ci] = c.k.split('|'); const r = [...document.querySelectorAll('[data-gr-jour]')].map(x => x.dataset.grJour); const i = r.indexOf(j);
      return r.slice(i, i + 3).map(d => d + '|' + ci); }, cas);
    await p.evaluate(k => document.querySelector(`td[data-gr="${k}"]`).scrollIntoView({block:'center'}), lignes[1]);
    const a = await p.locator(`td[data-gr="${lignes[0]}"]`).boundingBox(), b = await p.locator(`td[data-gr="${lignes[2]}"]`).boundingBox();
    console.log('  (élément sous le pointeur :', await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e.tagName + '.' + e.className + ' ' + (e.dataset.gr || ''); }, [a.x + 20, a.y + 10]), ')');
    await p.mouse.move(a.x + 20, a.y + 10); await p.mouse.down(); await p.mouse.move(b.x + 20, b.y + 10, {steps:8}); await p.mouse.up();
    await p.waitForFunction(() => ENR.etat === 'ok');
    const peintes = await p.evaluate(l => l.filter(k => infoCase(k).ici.length).length, lignes);
    ok('Glisser peint plusieurs cases en un seul geste (journal unique)', peintes >= 2 && await p.evaluate(() => /séances ajoutées/.test(D.journal[0].quoi)));

    // Glisser rapide (bug signalé le 15/11) puis glisser au bord : aucune case sautée. Semaines vidées en mémoire pour l'essai.
    const vides = await p.evaluate(() => {
      const ids = new Set(D.seances.filter(s => s.sections.includes('Educ 1A') && s.date >= '2027-01-11' && s.date <= '2027-03-26').map(s => s.id));
      D.seances = D.seances.filter(s => !ids.has(s.id)); indexer(); rafraichirGrille();
      return GR.jours.filter(j => j >= '2027-01-11' && j <= '2027-03-26' && !conge(j)).map(j => j + '|1');
    });
    const rapide = vides.slice(0, 10);
    await p.evaluate(k => document.querySelector(`td[data-gr="${k}"]`).scrollIntoView({block:'center'}), rapide[5]);
    const r0 = await p.locator(`td[data-gr="${rapide[0]}"]`).boundingBox(), r1 = await p.locator(`td[data-gr="${rapide[9]}"]`).boundingBox();
    await p.mouse.move(r0.x + 20, r0.y + 10); await p.mouse.down(); await p.mouse.move(r1.x + 20, r1.y + 10, {steps:2}); await p.mouse.up();
    await p.waitForFunction(() => ENR.etat === 'ok');
    ok('Glisser rapide : toutes les cases entre le début et la fin sont peintes', await p.evaluate(l => l.every(k => infoCase(k).ici.length), rapide));
    const loin = vides[vides.length - 1];
    await p.evaluate(k => document.querySelector(`td[data-gr="${k}"]`).scrollIntoView({block:'center'}), rapide[9]);
    const cadre = await p.locator('[data-gr-cadre]').boundingBox(), d0 = await p.locator(`td[data-gr="${vides[10]}"]`).boundingBox();
    await p.mouse.move(d0.x + 20, d0.y + 10); await p.mouse.down(); await p.mouse.move(d0.x + 20, cadre.y + cadre.height - 8, {steps:4});
    await p.waitForFunction(k => infoCase(k).ici.length > 0, loin, {timeout:15000}).catch(() => {});
    await p.mouse.up(); await p.waitForFunction(() => ENR.etat === 'ok');
    ok('Glisser au bord : la grille défile et continue à peindre', await p.evaluate(l => l.slice(10).every(k => infoCase(k).ici.length), vides));

    // Gomme
    await p.locator(`[data-gr-brush="__gomme__"]`).click();
    await p.locator(`td[data-gr="${lignes[0]}"]`).click();
    await p.waitForFunction(() => ENR.etat === 'ok' && /retirée/.test(D.journal[0].quoi));
    ok('La gomme retire la séance', await p.evaluate(k => !infoCase(k).ici.length, lignes[0]));

    // Prolonger (Maj + clic)
    await p.locator(`[data-gr-brush="${cas.ue}"]`).click();
    const complet = await p.evaluate(u => compteGrille(ue(u)).tot >= ue(u).periodes - 2.5, cas.ue);
    if (complet){
      await p.locator(`td[data-gr="${lignes[0]}"]`).click({modifiers:['Shift']});
      ok('Cours déjà complet : prolonger n’ajoute rien et le dit', /Rien à ajouter/.test(await p.locator('#toast').textContent()));
      await p.evaluate(u => { ue(u).periodes = Math.round(compteGrille(ue(u)).tot) + 10; }, cas.ue);   // en mémoire seulement (aperçu)
    }
    const avant = await p.evaluate(u => compteGrille(ue(u)).tot, cas.ue);
    await p.locator(`td[data-gr="${lignes[0]}"]`).click({modifiers:['Shift']});
    await p.waitForFunction(() => ENR.etat === 'ok');
    const apres = await p.evaluate(u => ({tot:compteGrille(ue(u)).tot, cible:ue(u).periodes}), cas.ue);
    ok('Prolonger ajoute des séances vers les périodes à donner', apres.tot > avant && (apres.tot >= apres.cible - 2.5 || await p.evaluate(() => /fin d’année|Sautés/.test(document.querySelector('#toast').textContent))));
    ok('Prolonger ne dépasse pas d’une séance entière', apres.tot - apres.cible < 2.2);
    await p.screenshot({path:path.join(output, 'grille-apres-prolonger.png')});

    // Verrous : date passée et conflit de prof
    const passee = await p.evaluate(() => document.querySelector('tr.gr-passe td.gr-c[data-gr]')?.dataset.gr);
    const nAvant = await p.evaluate(() => D.seances.length);
    await p.locator(`td[data-gr="${passee}"]`).click();
    ok('Date passée refusée par défaut', await p.evaluate(n => D.seances.length === n, nAvant) && /passée/.test(await p.locator('#toast').textContent()));
    // Conflit de prof : une séance fictive (mémoire) du même prof dans une autre section, au même moment qu'une case libre
    const conflit = await p.evaluate(() => {
      const u = ue(GR.brush), prof = u.profs[0];
      const td = [...document.querySelectorAll('td.gr-c[data-gr]:not(.gr-plein):not(.gr-verrou):not(.gr-couvert)')].find(t => t.dataset.gr.split('|')[0] > '2026-12-01' && !conge(t.dataset.gr.split('|')[0]));
      const [j, ci] = td.dataset.gr.split('|'), c = GR.cols[+ci];
      D.seances.push({id:999901, date:j, debut:c.debut, fin:c.fin, ue:'', sections:['TBJ1A'], profs:[prof], adesigner:false, local:'999', type:'cours', objet:'', code:'', statut:'prevue', groupe:''}); indexer();
      return td.dataset.gr;
    });
    await p.locator(`td[data-gr="${conflit}"]`).click();
    ok('Prof déjà en cours ailleurs : case refusée et expliquée', await p.evaluate(k => !infoCase(k).ici.length, conflit) && /refusée.*déjà en TBJ1A/.test(await p.locator('#toast').textContent()));
    await p.evaluate(() => { D.seances = D.seances.filter(s => s.id !== 999901); indexer(); });

    // Sans pinceau : un clic ouvre la fiche du cours
    await p.keyboard.press('Escape');
    const plein = await p.evaluate(() => document.querySelector('td.gr-c.gr-plein[data-gr]').dataset.gr);
    await p.locator(`td[data-gr="${plein}"]`).click();
    ok('Sans pinceau, un clic ouvre la fiche du cours', await p.locator('#voile.vu, .fiche-cours, #fenetre').first().isVisible());
    await p.keyboard.press('Escape'); await p.evaluate(() => fermer());

    // Autres vues inchangées, sections et profs
    await p.locator('[data-vue="semaine"]').click();
    ok('Retour à la vue Semaine', await p.locator('.gr-table').count() === 0);
    // Grille d'un prof : ses cours de toutes les sections comme pinceaux, on fait sa distribution
    await p.evaluate(() => ouvrir('prof', 'LLOREDA M.'));
    ok('Bouton Grille aussi sur la fiche d’un prof', await p.locator('[data-vue="grille"]').count() === 1);
    await p.locator('[data-vue="grille"]').click(); await p.waitForSelector('.gr-table');
    ok('Pinceaux = cours du prof, classés par section', await p.evaluate(() => document.querySelectorAll('[data-gr-brush]').length === uesGrille('prof', 'LLOREDA M.').length + 1
      && document.querySelectorAll('.gr-sec').length === new Set(uesGrille('prof', 'LLOREDA M.').map(u => u.section)).size && document.querySelectorAll('.gr-sec').length > 1));
    ok('Colonnes = créneaux du prof (toutes sections)', await p.evaluate(() => GR.cols.length >= 5 && GR.cols.some(c => c.debut === '17:40') && GR.cols.some(c => c.debut === '08:45')));
    ok('Cases du prof affichées avec leur section', await p.locator('td.gr-c.gr-plein small').count() > 0);
    await p.screenshot({path:path.join(output, 'grille-prof.png')});
    const casP = await p.evaluate(() => {
      for (const u of GR.ues.filter(x => x.periodes)){
        GR.mode = 'cours'; GR.local = localDeUE(u);
        for (const td of document.querySelectorAll('td.gr-c[data-gr]:not(.gr-plein):not(.gr-verrou):not(.gr-couvert)')){
          const k = td.dataset.gr, [j, ci] = k.split('|'); if (j <= '2026-11-25' || conge(j)) continue;
          if (!obstacles(candidatGrille(u, j, GR.cols[+ci])).length) return {ue:u.id, section:u.section, k, j, debut:GR.cols[+ci].debut};
        }
      }
      return null;
    });
    ok('Case libre trouvée pour le prof', !!casP);
    await p.locator(`[data-gr-brush="${casP.ue}"]`).click();
    await p.locator(`td[data-gr="${casP.k}"]`).click();
    await p.waitForFunction(() => ENR.etat === 'ok' && D.journal[0].quoi.startsWith('Grille LLOREDA'));
    const sp = await p.evaluate(c => D.seances.find(s => s.ue === c.ue && s.date === c.j && s.debut === c.debut), casP);
    ok('Séance créée dans la section du cours, avec ce prof', sp && sp.sections[0] === casP.section && sp.profs.includes('LLOREDA M.'));
    ok('La séance apparaît aussi dans l’horaire de la section', await p.evaluate(s => PAR_DATE[s.date].some(x => x.id === s.id && x.sections.includes(s.sections[0])), sp));
    await p.keyboard.press('Control+z');
    await p.waitForFunction(() => ENR.etat === 'ok' && D.journal[0].quoi.includes('annulation'));
    ok('Ctrl + Z annule le geste sur la grille du prof', await p.evaluate(id => !D.seances.some(s => s.id === id), sp.id));
    await p.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; etat.vue = 'grille'; ouvrir('section', 'Alpha et conv'); });
    await p.waitForSelector('.gr-table');
    ok('Sous-groupes (Alpha) verrouillés', await p.locator('td.gr-c.gr-verrou.gr-plein').count() > 0);
    await p.screenshot({path:path.join(output, 'grille-sombre-alpha.png')});
    ok('Aucune erreur JavaScript', erreurs.length === 0 || (console.log(erreurs), false));
    console.log(`\n${nb} contrôles réussis. Captures : ${output}`);
  } finally { await nav.close(); }
})().catch(e => { console.error('ÉCHEC', e.message); process.exit(1); });
