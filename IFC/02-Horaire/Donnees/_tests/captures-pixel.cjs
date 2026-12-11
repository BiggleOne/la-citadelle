// Captures de référence à heure figée, pour comparer deux versions pixel à pixel.
// node _tests/captures-pixel.cjs <page.html> <dossier> ; comparer : python _tests/comparer-pixel.py <dossier A> <dossier B>
const path = require('path'), fs = require('fs'), {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const [fichier, dossier] = process.argv.slice(2); fs.mkdirSync(dossier, {recursive: true});
const PREPA = fs.readFileSync(path.join(__dirname, 'index-frise-stabilisation.cjs'), 'utf8').match(/const PREPA = `([\s\S]*?)`;/)[1];
const E = [
  ['accueil', `etat.page='accueil'`], ['accueil-bas', `etat.page='accueil'`, '', 900], ['index', `etat.page='index'`], ['ecole', `etat.page='ecole'`],
  ['locaux', `etat.page='locaux'`], ['etudiants', `etat.page='etudiants'`], ['attributions', `etat.page='attributions'`], ['donnees', `etat.page='donnees'`],
  ['section-semaine', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'semaine'})`], ['section-semaine-repliee', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'semaine'})`, '', 'repli'],
  ['section-annee', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'annee'})`, '', 400], ['section-parcours', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'parcours'})`, '', 400],
  ['section-grille', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'grille'})`, '', 'repli'], ['prof-semaine', `Object.assign(etat,{page:'entite',type:'prof',id:__P,vue:'semaine'})`],
  ['prof-grille', `Object.assign(etat,{page:'entite',type:'prof',id:__P,vue:'grille'})`, '', 'repli'], ['local', `Object.assign(etat,{page:'entite',type:'local',id:__L,vue:'semaine'})`],
  ['etudiant', `Object.assign(etat,{page:'entite',type:'etudiant',id:__E,vue:'semaine'})`],
  ['menu', `etat.page='accueil'`, `ixToggleTools(true)`], ['fiche-cours', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'semaine'})`, `ouvrirFicheCours(__SE.ue,__SE.sections[0],__SE.id)`],
  ['seance', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'semaine'})`, `ouvrirSeance(__SE.id)`], ['absence', `etat.page='accueil'`, `ouvrirAbsence(null,{})`],
  ['prof-cours', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'semaine'})`, `(()=>{ouvrirFicheCours(__SE.ue,__SE.sections[0],__SE.id);document.querySelector('#fenetre [data-prof-cours]').click()})()`],
  ['impression', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'semaine'})`, `ouvrirImpression()`], ['mdp', `etat.page='accueil'`, `(()=>{quitterEncodage();changerMdp()})()`],
];
(async () => {
  const b = await chromium.launch({channel: 'chrome', headless: true});
  for (const [w, h] of [[1366, 768], [390, 844]]) for (const theme of ['clair', 'sombre']) {
    const ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: w < 500, hasTouch: w < 500, timezoneId: 'Europe/Brussels', reducedMotion: 'reduce'});
    await ctx.clock.setFixedTime(new Date('2026-11-19T10:30:00+01:00'));
    await ctx.route(u => !u.href.startsWith('file:'), r => r.abort());   // pas de réseau : polices de secours identiques à chaque capture
    await ctx.addInitScript(t => { try { sessionStorage.setItem('horaires-index-frise-admin', '1'); localStorage.setItem('horaires-index-frise-theme', t); } catch(e){} }, theme);
    const p = await ctx.newPage(); await p.goto(pathToFileURL(path.resolve(fichier)).href, {waitUntil: 'load'}); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(900);
    await p.evaluate(PREPA);
    await p.evaluate(() => { const S = D.sections[0].id; window.__S = S; window.__SE = D.seances.find(s => s.ue && s.sections.includes(S) && s.date >= AUJOURDHUI); window.__P = __SE.profs[0]; window.__L = __SE.local; window.__E = window.ETU && ETU.etudiants[0] ? ETU.etudiants[0].id : null; });
    for (const [nom, nav, ov, y] of E) {
      await p.evaluate(([n, o, y]) => { try { ixToggleTools(false); } catch(e){} try { fermer(); } catch(e){} if (!etat.encodage && n) { } eval(n); rendre(); scrollTo(0, 0);
        if (y === 'repli') { const t = document.querySelector('.st-onglets'); if (t) scrollTo(0, t.getBoundingClientRect().top + scrollY - document.querySelector('body>header').offsetHeight + 1); } else if (y) scrollTo(0, y);
        if (o) eval(o); }, [nav, ov || '', y || 0]).catch(e => console.log('écran', nom, e.message));
      await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(450);
      await p.screenshot({path: path.join(dossier, `${nom}-${w}-${theme}.png`)});
      await p.evaluate(PREPA).catch(() => {});   // remet l'encodage simulé si un écran l'a quitté
    }
    await p.emulateMedia({media: 'print'});
    await p.evaluate(() => { fermer(); etat.page = 'locaux'; rendre(); });
    await p.pdf({path: path.join(dossier, `impression-locaux-${w}-${theme}.pdf`), preferCSSPageSize: true, printBackground: true}).catch(() => {});
    await ctx.close();
  }
  console.log('captures :', fs.readdirSync(dossier).length);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
