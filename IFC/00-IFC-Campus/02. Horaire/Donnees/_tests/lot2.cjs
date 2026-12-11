// Tests du lot 2 (moteur d'horaires) — Edge sans interface, données de test en mémoire (rien n'est écrit).
// Lancer depuis la racine du projet :  node _tests/lot2.cjs
const path = require('path'), fs = require('fs'), {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const resultats = [];
const verif = (nom, ok, detail = '') => { resultats.push({nom, ok, detail}); console.log((ok ? '  OK   ' : '  ÉCHEC ') + nom + (detail ? ' — ' + detail : '')); };

(async () => {
  const nav = await chromium.launch({channel: 'msedge', headless: true});
  const ctx = await nav.newContext({viewport: {width: 1440, height: 1000}, timezoneId: 'Europe/Brussels'});
  await ctx.clock.setFixedTime(new Date('2026-10-07T09:00:00+02:00'));
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
  try {
    await page.goto(pathToFileURL(path.join(__dirname, '../app/index.html')).href);
    const r = await page.evaluate(() => {
      const res = {}, original = JSON.parse(JSON.stringify(D));
      const reset = () => { Object.keys(D).forEach(k => delete D[k]); Object.assign(D, JSON.parse(JSON.stringify(original))); indexer(); };
      const base = {...D.seances.find(s => s.type === 'cours' && s.profs.length && s.sections[0] === 'Educ 1A'), date:'2026-10-06', debut:'08:45', fin:'10:35', statut:'prevue', groupe:''};
      const isoler = l => { D.seances = l; D.conges = D.conges.filter(c => c.du > '2026-10-10' || c.au < '2026-10-01'); indexer(); };

      // A01 : deux séances identiques dans la même section
      isoler([{...base, id:1}, {...base, id:2}]);
      res.a01 = {conflits: conflits().liste.length, obstacles: obstacles({...base, id:3}).length};
      // même section, même heure, profs et locaux différents : le groupe a deux cours
      isoler([{...base, id:1}, {...base, id:2, profs:['AUTRE X.'], local:'999'}]);
      res.groupe = conflits().liste.map(x => x.texte);
      // sous-groupes différents (Alpha 2 / Alpha 3) : permis s'ils ont local et prof différents
      isoler([{...base, id:1, groupe:'Alpha 2'}, {...base, id:2, groupe:'Alpha 3', profs:['AUTRE X.'], local:'999'}]);
      res.sousGroupesOk = conflits().liste.length;
      isoler([{...base, id:1, groupe:'Alpha 2'}, {...base, id:2, groupe:'Alpha 3', profs:['AUTRE X.']}]);
      res.sousGroupesMemeLocal = conflits().liste.map(x => x.texte);
      // sections différentes, même prof : détecté comme avant
      isoler([{...base, id:1}, {...base, id:2, sections:['Educ 2'], local:'999'}]);
      res.autreSection = conflits().liste.length;
      reset();

      // A04 : dates
      etat.admin = true; etat.encodage = true; ouvrir('section', 'Educ 1A');
      ouvrirAjout('2026-10-06', '08:45-10:35'); F.mode = 'une'; F.date = ''; afficherAjout();
      res.dateVide = {bouton: document.querySelector('[data-valider]').disabled};
      F.date = '2026-10-10'; afficherAjout(); res.samedi = {bouton: document.querySelector('[data-valider]').disabled, motif: document.querySelector('.recap').innerText.includes('week-end')};
      F.date = '2027-07-12'; afficherAjout(); res.horsAnnee = {bouton: document.querySelector('[data-valider]').disabled};
      F.mode = 'serie'; F.n = 40; F.date = '2027-06-07';
      const serie = serieF(); res.serie = {max: serie.filter(x => x.date).map(x => x.date).sort().pop(), hors: serie.some(x => x.statut === 'hors'), au: ANNEE.au};
      fermer(); reset();

      // A06 : une séance pendant un congé reste visible et est signalée
      const cg = D.conges.find(c => c.label.toLowerCase().includes('automne'));
      D.seances.push({...base, id:99999, date:cg.du, sections:['Educ 1A']}); indexer();
      etat.page = 'entite'; etat.type = 'section'; etat.id = 'Educ 1A'; etat.semaine = lundi(cg.du); etat.vue = 'semaine'; rendre();
      res.conge = {carte: !!document.querySelector('[data-seance="99999"]'), badge: document.querySelector('[data-seance="99999"]')?.innerText.includes('pendant un congé')};
      etat.page = 'accueil'; rendre();
      res.congeAlerte = document.querySelector('#app').innerText.includes('pendant un congé');
      reset();

      // A12 : validation des fiches
      const test = (type, i, v) => { FI = {type, i, v}; return validerFiche(); };
      res.profDouble = test('profs', '', {nom: D.profs[0].nom.toLowerCase(), dispo:''});
      const ueAvec = D.ues.find(u => D.seances.some(s => s.ue === u.id));
      res.ueDeplacee = test('ues', String(D.ues.indexOf(ueAvec)), {...ueAvec, section: D.sections.find(s => s.id !== ueAvec.section).id, prof1:'', prof2:''});
      res.congeInverse = test('conges', '', {label:'Test', du:'2026-11-10', au:'2026-11-01'});
      res.negatif = test('locaux', '', {id:'TEST', info:'', cap:'-3'});
      res.valide = test('profs', '', {nom:'NOUVEAU Z.', dispo:''});

      // A13 : un cours annulé ne figure plus dans « Au programme »
      const ann = {...base, id:88888, date:'2026-10-07', statut:'annulee'};
      D.seances.push(ann); indexer(); etat.jourProg = '2026-10-07'; etat.page = 'accueil'; rendre();
      res.annule = !document.querySelector('.prog [data-seance="88888"]');
      reset();
      return res;
    });
    verif('A01 - deux séances identiques de la même section : conflit détecté', r.a01.conflits > 0 && r.a01.obstacles > 0, JSON.stringify(r.a01));
    verif('A01 - un groupe ne peut pas avoir deux cours en même temps', r.groupe.some(t => t.includes('a deux cours en même temps')), r.groupe.join(' | '));
    verif('Sous-groupes différents, local et prof différents : autorisé', r.sousGroupesOk === 0);
    verif('Sous-groupes différents dans le même local : conflit', r.sousGroupesMemeLocal.some(t => t.includes('Le local')), r.sousGroupesMemeLocal.join(' | '));
    verif('Même prof dans deux sections : toujours détecté', r.autreSection > 0);
    verif('A04 - date vide : ajout impossible', r.dateVide.bouton === true);
    verif('A04 - samedi : ajout impossible, motif affiché', r.samedi.bouton === true && r.samedi.motif, JSON.stringify(r.samedi));
    verif('A04 - date hors de l’année scolaire : ajout impossible', r.horsAnnee.bouton === true);
    verif('A04 - série de 40 : aucune date après la fin de l’année, séances non placées signalées', r.serie.max <= r.serie.au && r.serie.hors, JSON.stringify(r.serie));
    verif('A06 - cours pendant un congé : visible dans la grille avec la mention', r.conge.carte && r.conge.badge, JSON.stringify(r.conge));
    verif('A06 - cours pendant un congé : signalé dans « À régler »', r.congeAlerte);
    verif('A12 - prof en double refusé (même en minuscules)', !!r.profDouble, r.profDouble);
    verif('A12 - cours avec séances : changement de section refusé', !!r.ueDeplacee, r.ueDeplacee);
    verif('A12 - congé qui finit avant de commencer : refusé', !!r.congeInverse, r.congeInverse);
    verif('A12 - nombre négatif refusé', !!r.negatif, r.negatif);
    verif('A12 - fiche correcte acceptée', r.valide === '');
    verif('A13 - cours annulé absent de « Au programme »', r.annule);
    verif('Aucune erreur JavaScript pendant les tests', erreurs.length === 0, erreurs.join(' | '));
  } catch (e) { verif('Exécution des tests', false, e.stack); }
  finally { await nav.close(); }
  const ko = resultats.filter(r => !r.ok).length;
  fs.writeFileSync(path.join(__dirname, 'resultats-lot2.json'), JSON.stringify({date: new Date().toISOString(), resultats}, null, 2));
  console.log(`\n${resultats.length - ko} / ${resultats.length} tests réussis`);
  process.exit(ko ? 1 : 0);
})();
