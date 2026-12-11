// Couverture CSS et JS : quelles règles et quelles fonctions servent réellement, sur tous les écrans, rôles, thèmes et tailles.
// node _tests/couverture.cjs <page.html> <sortie.json>
// La page est parcourue en admin + encodage simulé, secrétariat et profs n'ajoutent pas de code différent (même fichier).
const path = require('path'), fs = require('fs'), {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const [fichier, sortie] = process.argv.slice(2);
const PREPA = fs.readFileSync(path.join(__dirname, 'index-frise-stabilisation.cjs'), 'utf8').match(/const PREPA = `([\s\S]*?)`;/)[1];
const ECRANS = [
  `etat.page='accueil'`, `etat.page='index'`, `etat.page='ecole'`, `etat.page='locaux'`, `etat.page='etudiants'`, `etat.page='attributions'`, `etat.page='donnees'`,
  `Object.assign(etat,{page:'liste',liste:'local'})`, `etat.page='liste';etat.liste='section'`,
  ...['section', 'prof', 'local', 'etudiant'].flatMap(t => ['semaine', 'annee', 'parcours', 'grille'].map(v => `Object.assign(etat,{page:'entite',type:'${t}',id:__ID('${t}'),vue:'${v}'})`)),
];
const OUVERTURES = [``, `ixToggleTools(true)`, `ouvrirFicheCours(__SE.ue,__SE.sections[0],__SE.id)`, `ouvrirSeance(__SE.id)`, `ouvrirAbsence(null,{})`, `ouvrirImpression()`, `demanderMdp()`];
(async () => {
  const b = await chromium.launch({channel: 'chrome', headless: true});
  const feuilles = new Map(), jsUtile = new Map();
  for (const [w, h, theme] of [[1366, 768, 'clair'], [1920, 1080, 'sombre'], [390, 844, 'clair']]) for (const role of ['encodage', 'public']) {
    const ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: w < 500, hasTouch: w < 500});
    await ctx.addInitScript(([r, t]) => { try { if (r !== 'public') sessionStorage.setItem('horaires-index-frise-admin', '1'); localStorage.setItem('horaires-index-frise-theme', t); } catch(e){} window.print = () => {}; window.open = () => null; }, [role, theme]);
    const p = await ctx.newPage(); p.on('dialog', d => d.dismiss().catch(() => {}));
    await p.coverage.startCSSCoverage({resetOnNavigation: false}); await p.coverage.startJSCoverage({resetOnNavigation: false, reportAnonymousScripts: true});
    await p.goto(pathToFileURL(path.resolve(fichier)).href); await p.waitForTimeout(800);
    if (role === 'encodage') await p.evaluate(PREPA);
    await p.evaluate(() => { const S = D.sections[0].id; window.__SE = D.seances.find(s => s.ue && s.sections.includes(S) && s.date >= AUJOURDHUI); window.__ID = t => t === 'section' ? S : t === 'prof' ? __SE.profs[0] : t === 'local' ? __SE.local : (window.ETU && ETU.etudiants[0] ? ETU.etudiants[0].id : S); });
    for (const nav of ECRANS) for (const ov of OUVERTURES) {
      await p.evaluate(([n, o]) => { try { ixToggleTools(false); } catch(e){} try { fermer(); } catch(e){} try { eval(n); rendre(); scrollTo(0, 400); if (o) eval(o); } catch(e){} }, [nav, ov]).catch(() => {});
      await p.waitForTimeout(60);
    }
    await p.emulateMedia({media: 'print'}); await p.evaluate(() => { etat.page = 'locaux'; rendre(); }); await p.waitForTimeout(100); await p.emulateMedia({media: 'screen'});
    for (const e of await p.coverage.stopCSSCoverage()) { const f = feuilles.get(e.text) || {texte: e.text, plages: []}; f.plages.push(...e.ranges); feuilles.set(e.text, f); }
    for (const e of await p.coverage.stopJSCoverage()) { if (!e.source || e.source.length < 50000) continue; for (const f of e.functions) if (f.functionName && f.ranges[0].count > 0) jsUtile.set(f.functionName, true); else if (f.functionName && !jsUtile.has(f.functionName)) jsUtile.set(f.functionName, false); }
    await ctx.close();
  }
  const declarees = [...jsUtile].filter(([n]) => n && !/^(anonymous)?$/.test(n));
  const mortes = declarees.filter(([, u]) => !u).map(([n]) => n).sort();
  const union = l => { const t = [...l].sort((a, b) => a.start - b.start), u = []; for (const r of t) { const d = u.at(-1); if (d && r.start <= d.end) d.end = Math.max(d.end, r.end); else u.push({start: r.start, end: r.end}); } return u; };
  let total = 0, utile = 0; const parFeuille = [];
  for (const f of feuilles.values()) { const u = union(f.plages), n = u.reduce((a, r) => a + r.end - r.start, 0); total += f.texte.length; utile += n; parFeuille.push({taille: f.texte.length, utile: n, debut: f.texte.slice(0, 60), plages: u}); }
  fs.writeFileSync(sortie, JSON.stringify({css: {total, utile, ratio: total ? +(utile / total).toFixed(3) : 0, feuilles: parFeuille.map(f => ({taille: f.taille, utile: f.utile, debut: f.debut}))}, plagesCss: parFeuille.map(f => f.plages), fonctionsNonAppelees: mortes, nbFonctions: declarees.length}, null, 1));
  console.log(`CSS : ${Math.round(utile / 1024)} Ko utilisés sur ${Math.round(total / 1024)} Ko (${Math.round(utile / total * 100)} %) | fonctions jamais appelées : ${mortes.length} sur ${declarees.length}`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
