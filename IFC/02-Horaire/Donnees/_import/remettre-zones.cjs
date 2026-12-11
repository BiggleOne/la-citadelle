// Après comparaison pixel : remet les déclarations candidates qui touchent les éléments (et leurs parents,
// pour les propriétés héritées) situés dans les zones qui diffèrent, puis réécrit les feuilles.
// node _import/remettre-zones.cjs <entrée.html> <page de test> <candidates.json> <zones.json> <sortie.html>
// zones.json : [{"ecran": "prof-semaine", "w":1366, "h":768, "theme":"clair", "zone":[x0,y0,x1,y1]}, ...]
const path = require('path'), fs = require('fs'), {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const [entree, pageTest, fichierCand, fichierZones, sortie] = process.argv.slice(2);
const PREPA = fs.readFileSync(path.join(__dirname, '../_tests/index-frise-stabilisation.cjs'), 'utf8').match(/const PREPA = `([\s\S]*?)`;/)[1];
const E = Object.fromEntries(eval('[' + fs.readFileSync(path.join(__dirname, '../_tests/captures-pixel.cjs'), 'utf8').match(/const E = \[([\s\S]*?)\n\];/)[1] + ']').map(e => [e[0], e]));
const listeRegles = () => { const out = [], parcourir = (liste, media) => { [...liste].forEach(r => { if (r instanceof CSSMediaRule) parcourir(r.cssRules, media.concat(r.media.mediaText)); else if (r instanceof CSSSupportsRule) parcourir(r.cssRules, media); else if (r instanceof CSSStyleRule) out.push({r, media}); }); }; [...document.styleSheets].forEach(sh => { if (!sh.href) parcourir(sh.cssRules, []); }); return out; };
(async () => {
  const cand = JSON.parse(fs.readFileSync(fichierCand, 'utf8')), zones = JSON.parse(fs.readFileSync(fichierZones, 'utf8'));
  const b = await chromium.launch({channel: 'chrome', headless: true});
  let remises = 0;
  for (const z of zones) {
    const [nom, nav, ov, y] = E[z.ecran];
    const ctx = await b.newContext({viewport: {width: z.w, height: z.h}, isMobile: z.w < 500, hasTouch: z.w < 500, timezoneId: 'Europe/Brussels', reducedMotion: 'reduce'});
    await ctx.clock.setFixedTime(new Date('2026-11-19T10:30:00+01:00'));
    await ctx.route(u => !u.href.startsWith('file:'), r => r.abort());
    await ctx.addInitScript(t => { try { sessionStorage.setItem('horaires-index-frise-admin', '1'); localStorage.setItem('horaires-index-frise-theme', t); } catch(e){} }, z.theme);
    const p = await ctx.newPage(); await p.goto(pathToFileURL(path.resolve(pageTest)).href); await p.waitForTimeout(800); await p.evaluate(PREPA);
    await p.evaluate(`window.__REGLES = (${listeRegles.toString()})(); (() => { const S = D.sections[0].id; window.__S = S; window.__SE = D.seances.find(s => s.ue && s.sections.includes(S) && s.date >= AUJOURDHUI); window.__P = __SE.profs[0]; window.__L = __SE.local; window.__E = window.ETU && ETU.etudiants[0] ? ETU.etudiants[0].id : null; })();`);
    const ids = await p.evaluate(([n, o, y, zone, cand]) => {
      try { fermer(); } catch(e){} eval(n); rendre(); scrollTo(0, 0);
      if (y === 'repli') { const t = document.querySelector('.st-onglets'); if (t) scrollTo(0, t.getBoundingClientRect().top + scrollY - document.querySelector('body>header').offsetHeight + 1); } else if (y) scrollTo(0, y);
      if (o) eval(o);
      const [x0, y0, x1, y1] = zone, touches = new Set();
      for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (r.right < x0 || r.left > x1 || r.bottom < y0 || r.top > y1 || r.width < 1) continue; for (let a = el; a && a !== document.documentElement; a = a.parentElement) touches.add(a); }
      const rem = [];
      for (const id of Object.keys(cand)) { const x = __REGLES[+id]; if (!x) continue; try { if ([...touches].some(el => el.matches(x.r.selectorText))) rem.push(id); } catch(e){} }
      return rem;
    }, [nav, ov || '', y || 0, z.zone, cand]);
    ids.forEach(id => { if (cand[id]) { remises += cand[id].length; delete cand[id]; } });
    await ctx.close();
  }
  // écriture (même méthode que les autres outils)
  const ctx = await b.newContext(); await ctx.route(u => !u.href.startsWith('file:'), r => r.abort());
  const p = await ctx.newPage(); await p.goto(pathToFileURL(path.resolve(pageTest)).href); await p.waitForTimeout(300);
  const feuilles = await p.evaluate(([cand, src]) => {
    const regles = eval('(' + src + ')')();
    for (const [id, props] of Object.entries(cand)) { const x = regles[+id]; if (x) props.forEach(pr => x.r.style.removeProperty(pr)); }
    const internes = [...document.styleSheets].filter(sh => !sh.href);
    const nettoyer = (liste, parent) => { for (let i = liste.length - 1; i >= 0; i--) { const r = liste[i]; if (r instanceof CSSMediaRule || r instanceof CSSSupportsRule) { nettoyer(r.cssRules, r); if (!r.cssRules.length) parent.deleteRule(i); } else if (r instanceof CSSStyleRule && !r.style.length) parent.deleteRule(i); } };
    internes.forEach(sh => nettoyer(sh.cssRules, sh));
    return internes.map(sh => [...sh.cssRules].map(r => r.cssText).join('\n'));
  }, [cand, listeRegles.toString()]);
  await ctx.close(); await b.close();
  let k = 0; const html = fs.readFileSync(entree, 'utf8').replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, css, c) => a + '\n' + feuilles[k++] + '\n' + c);
  fs.writeFileSync(sortie, html); fs.writeFileSync(fichierCand.replace(/\.json$/, '-zones.json'), JSON.stringify(cand, null, 1));
  console.log(`${remises} déclarations remises ; ${Object.values(cand).reduce((a, l) => a + l.length, 0)} restent retirées ; ${Math.round(fs.statSync(sortie).size / 1024)} Ko`);
})().catch(e => { console.error(e); process.exit(1); });
