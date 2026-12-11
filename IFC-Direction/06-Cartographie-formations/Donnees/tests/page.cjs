// Test de la page « Cartographie des formations » (developpement uniquement, ne modifie rien).
// node Donnees/tests/page.cjs "<dossier du projet>" "<dossier des captures>" ["<nom du fichier html>"]
const path = require('path'), fs = require('fs');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const root = process.argv[2], shots = process.argv[3], page = process.argv[4] || 'Cartographie des formations.html';
fs.mkdirSync(shots, {recursive: true});
const url = 'file:///' + path.join(root, page).replace(/\\/g, '/');
const attendre = p => p.waitForTimeout(1600); // laisse finir les animations
(async () => {
  const b = await chromium.launch({executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const p = await b.newPage({viewport: {width: 1440, height: 900}});
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts/.test(m.text())) errs.push(m.text()); if (m.type() === 'warning') errs.push('WARN ' + m.text()); });
  await p.goto(url); await attendre(p);
  console.log('Accueil :', (await p.$$eval('.bande[data-sid] .tot b', x => x.map(e => e.textContent))).join(' | '));
  await p.screenshot({path: path.join(shots, '1_accueil.png'), fullPage: true});
  for (const sid of ['AE', 'LDS-M', 'LDS-A', 'LDS-AT', 'TB', 'ED', 'CESS', 'CESSL', 'CESI', 'BEPS', 'OFFICE', 'GEST', 'ALPHA',
                     'LG-ELEM', 'LG-INTER', 'LG-AVANCE', 'LG-ATELIERS', 'LG-SITUATION', 'LG-INITIATION', 'LG-FLE', 'LDS-INT']) {
    await p.goto(url + '#' + sid); await p.waitForTimeout(300);
    console.log(sid, '|', (await p.textContent('.l-compo .etat')).trim(), '|', (await p.$$('#carte .st')).length, 'stations');
  }
  await p.goto(url + '#AE/plan'); await attendre(p);
  console.log('Thème :', await p.evaluate(() => document.documentElement.dataset.theme), '| animations finies :', !(await p.evaluate(() => document.documentElement.classList.contains('premiere'))));
  console.log('Étiquette découverte :', (await p.textContent('#carte .st[data-code="985211U21D1"] .etq span')).trim());
  await p.screenshot({path: path.join(shots, '2_AE_plan.png'), fullPage: true});
  await p.click('#theme'); await p.waitForTimeout(300);
  console.log('Après clic thème :', await p.evaluate(() => document.documentElement.dataset.theme));
  await p.screenshot({path: path.join(shots, '2b_AE_plan_sombre.png'), fullPage: true});
  await p.click('#theme'); await p.waitForTimeout(200);
  await p.click('#carte .st[data-code="985219U21D1"] .anneau'); await p.waitForTimeout(700);
  console.log('Itinéraire stage insertion :', await p.$$eval('#carte .st.on', g => g.map(x => x.dataset.code).join(' ')));
  console.log('Tiroir ouvert :', await p.$eval('#tiroir', t => t.classList.contains('ouvert')), '|', (await p.textContent('#tiroir h3')).trim());
  await p.screenshot({path: path.join(shots, '3_AE_tiroir.png')});
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  console.log('Tiroir après Échap :', await p.$eval('#tiroir', t => t.classList.contains('ouvert')));
  await p.goto(url + '#AE/compo'); await attendre(p);
  await p.screenshot({path: path.join(shots, '4_AE_compo.png'), fullPage: true});
  await p.goto(url + '#LDS-A/plan'); await attendre(p);
  await p.screenshot({path: path.join(shots, '5_LDSA_plan.png'), fullPage: true});
  await p.goto(url + '#TB/plan'); await attendre(p);
  await p.screenshot({path: path.join(shots, '5b_TB_plan.png'), fullPage: true});
  await p.click('#carte .st[data-code="715501U21D1"] .anneau'); await p.waitForTimeout(700);
  console.log('Itinéraire stage TB :', await p.$$eval('#carte .st.on', g => g.map(x => x.dataset.code).join(' ')));
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.goto(url + '#TB/compo'); await attendre(p);
  await p.screenshot({path: path.join(shots, '5c_TB_compo.png'), fullPage: true});
  await p.goto(url + '#AE/table'); await p.waitForTimeout(400);
  console.log('Tableau, 1re ligne :', (await p.textContent('.tableau tbody tr')).replace(/\s+/g, ' ').trim().slice(0, 90));
  await p.screenshot({path: path.join(shots, '6_AE_table.png'), fullPage: true});
  await p.goto(url); await p.waitForTimeout(300);
  await p.keyboard.press('Control+k'); await p.fill('#q', 'déonto'); await p.waitForTimeout(200);
  console.log('Recherche « déonto » :', (await p.$$('#palRes .r')).length, 'résultats');
  await p.fill('#q', '447'); await p.waitForTimeout(200);
  console.log('Recherche « 447 » :', (await p.textContent('#palRes .r b')).trim());
  await p.fill('#q', 'déonto'); await p.waitForTimeout(200);
  await p.screenshot({path: path.join(shots, '7_recherche.png')});
  await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  console.log('Après Entrée :', decodeURIComponent(await p.evaluate(() => location.hash)));
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#csvTout')]);
  const f = path.join(shots, 'export.csv'); await dl.saveAs(f);
  console.log('CSV :', fs.readFileSync(f, 'utf8').split('\r\n').filter(Boolean).length - 1, 'lignes');
  const m = await b.newPage({viewport: {width: 390, height: 844}});
  m.on('pageerror', e => errs.push('mobile ' + e.message));
  await m.goto(url + '#AE/plan'); await attendre(m);
  console.log('Mobile, débordement horizontal :', await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 'px');
  await m.screenshot({path: path.join(shots, '8_mobile.png'), fullPage: true});
  console.log('Erreurs :', errs.length ? errs : 'aucune');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
