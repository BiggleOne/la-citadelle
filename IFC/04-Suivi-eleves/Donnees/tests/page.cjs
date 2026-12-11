// Test de la page « Suivi des élèves » (développement uniquement, ne modifie rien).
// node Donnees/tests/page.cjs "<dossier du projet>" "<dossier des captures>" ["<texte à chercher>"]
const path = require('path'), fs = require('fs');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const root = process.argv[2], shots = process.argv[3], cherche = process.argv[4] || 'djeye';
fs.mkdirSync(shots, {recursive: true});
const url = 'file:///' + path.join(root, 'Suivi des élèves.html').replace(/\\/g, '/');
const ligne = t => t.split('\n').join(' ');
(async () => {
  const b = await chromium.launch({executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const p = await b.newPage({viewport: {width: 1440, height: 900}});
  const errs = [], req = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts/.test(m.text())) errs.push(m.text()); });
  p.on('request', r => { if (!r.url().startsWith('file:') && !/fonts\.(googleapis|gstatic)/.test(r.url())) req.push(r.url()); });
  const t0 = Date.now();
  await p.goto(url); await p.waitForSelector('#listeRes .personne');
  console.log('Chargement de la liste :', Date.now() - t0, 'ms');
  console.log('Filtres :', (await p.$$eval('.chip', x => x.map(e => e.innerText))).map(ligne).join(' | '));
  console.log('Cartes affichées (inscrits cette année) :', (await p.$$('#listeRes .personne')).length);
  await p.screenshot({path: path.join(shots, '0_liste.png')});
  for (const f of ['ancien', 'archive', 'tous']) { await p.click('.chip[data-f="' + f + '"]'); await p.waitForTimeout(200); console.log('Filtre', f, ':', (await p.$$('#listeRes .personne')).length, 'cartes', (await p.$('.archive-aide')) ? '+ aide archives' : ''); }
  await p.fill('#filtreQ', 'zzzz inexistant'); await p.waitForTimeout(200);
  console.log('Recherche sans résultat :', ligne(await p.innerText('#listeRes')).slice(0, 220));
  await p.fill('#filtreQ', cherche); await p.waitForTimeout(200);
  console.log('Recherche « ' + cherche + ' » :', (await p.$$eval('#listeRes .personne', x => x.map(e => e.innerText))).map(ligne).join(' | '));
  await p.click('#listeRes .personne'); await p.waitForSelector('.identite');
  console.log('Identité :', ligne(await p.innerText('.identite')));
  for (const c of await p.$$('.carte')) console.log('Carte :', ligne(await c.innerText()).slice(0, 200));
  console.log('Plans :', (await p.$$eval('.plan-carte h3', x => x.map(e => e.innerText))).join(' | '), '|', (await p.$$('.plan-carte .st')).length, 'stations');
  for (const r of await p.$$('.an')) console.log('Récap :', ligne(await r.innerText()).slice(-90));
  await p.screenshot({path: path.join(shots, '1_page.png'), fullPage: true});
  await p.click('#retour'); await p.waitForSelector('#listeRes');
  console.log('Retour à la liste :', !!(await p.$('#filtreQ')));
  // quelques étudiants au hasard : aucune erreur à l'ouverture
  const cles = await p.evaluate(() => PERSONNES.filter((x, i) => i % 97 === 0).map(x => x.cle));
  for (const c of cles) { await p.goto(url + '#' + encodeURIComponent(c)); await p.waitForTimeout(120); }
  console.log('Ouverture de', cles.length, 'fiches au hasard : OK');
  await p.keyboard.press('Control+k'); await p.waitForTimeout(200); await p.keyboard.type('zzzz'); await p.waitForTimeout(200);
  console.log('Palette sans résultat avec aide :', !!(await p.$('#palRes .archive-aide')));
  await p.keyboard.press('Escape');
  await p.setViewportSize({width: 390, height: 840}); await p.goto(url); await p.waitForTimeout(500);
  console.log('Défilement horizontal mobile (liste) :', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1));
  await p.screenshot({path: path.join(shots, '2_liste_mobile.png')});
  console.log('Erreurs JS :', errs.length ? errs.join(' / ') : 'aucune', '| Appels externes :', req.length ? req.join(', ') : 'aucun');
  await b.close();
})();
