// Retrait des surcharges CSS par « point fixe » : on retire ENSEMBLE toutes les déclarations candidates,
// on compare le style calculé de chaque élément visé sur chaque écran ; chaque écart fait remettre
// les candidates qui touchent cet élément et cette propriété. On recommence jusqu'à zéro écart partout.
// Règles redondantes : elles sont jugées ensemble, plus jamais une par une.
// node _import/nettoyer-css-point-fixe.cjs <entrée.html> <page de test admin> <candidates.json> <sortie.html>
const path = require('path'), fs = require('fs'), {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const [entree, pageTest, fichierCandidates, sortie] = process.argv.slice(2);
const PREPA = fs.readFileSync(path.join(__dirname, '../_tests/index-frise-stabilisation.cjs'), 'utf8').match(/const PREPA = `([\s\S]*?)`;/)[1];
const NAVS = [`etat.page='accueil'`, `etat.page='index'`, `etat.page='ecole'`, `etat.page='locaux'`, `etat.page='etudiants'`, `etat.page='attributions'`, `etat.page='donnees'`, `Object.assign(etat,{page:'liste',liste:'local'})`,
  ...['section', 'prof', 'local', 'etudiant'].flatMap(t => ['semaine', 'annee', 'parcours', 'grille'].map(v => `Object.assign(etat,{page:'entite',type:'${t}',id:__ID('${t}'),vue:'${v}'})`))];
const SECTION = `Object.assign(etat,{page:'entite',type:'section',id:__ID('section'),vue:'semaine'})`;
const OUV = [`ixToggleTools(true)`, `ouvrirFicheCours(__SE.ue,__SE.sections[0],__SE.id)`, `ouvrirSeance(__SE.id)`, `ouvrirAbsence(null,{})`, `ouvrirImpression()`, `changerMdp()`];
const ETATS = NAVS.map(n => [n, '']).concat(OUV.map(o => [SECTION, o]));
const CONTEXTES = [['encodage', 1366, 768, 'clair'], ['encodage', 1366, 768, 'sombre'], ['encodage', 390, 844, 'clair'], ['encodage', 390, 844, 'sombre'], ['encodage', 1920, 1080, 'clair'],
  ['public', 1366, 768, 'clair'], ['public', 390, 844, 'sombre'], ['profs', 390, 844, 'clair'], ['profs', 1366, 768, 'sombre']];
const listeRegles = () => {
  const out = [], parcourir = (liste, media) => { [...liste].forEach(r => { if (r instanceof CSSMediaRule) parcourir(r.cssRules, media.concat(r.media.mediaText)); else if (r instanceof CSSSupportsRule) parcourir(r.cssRules, media); else if (r instanceof CSSStyleRule) out.push({r, media}); }); };
  [...document.styleSheets].forEach(sh => { if (!sh.href) parcourir(sh.cssRules, []); });
  return out;
};

(async () => {
  const b = await chromium.launch({channel: 'chrome', headless: true});
  const cand = JSON.parse(fs.readFileSync(fichierCandidates, 'utf8')).inutiles;   // { idRègle: [propriétés longues] }
  let tour = 0;
  for (;;) {
    tour++;
    const remettre = new Set();
    for (const [role, w, h, theme] of CONTEXTES) {
      const fichier = role === 'profs' ? pageTest.replace('Prive', 'Public').replace('stab.html', 'profs-stab.html') : role === 'public' ? pageTest.replace('Prive', 'Public') : pageTest;
      const ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: w < 500, hasTouch: w < 500, timezoneId: 'Europe/Brussels', reducedMotion: 'reduce'});
      await ctx.clock.setFixedTime(new Date('2026-11-19T10:30:00+01:00'));
      await ctx.route(u => !u.href.startsWith('file:'), r => r.abort());
      await ctx.addInitScript(([r, t]) => { try { if (r === 'encodage') sessionStorage.setItem('horaires-index-frise-admin', '1'); localStorage.setItem('horaires-index-frise-theme', t); } catch(e){} window.print = () => {}; window.open = () => null; }, [role, theme]);
      const p = await ctx.newPage(); p.on('dialog', d => d.dismiss().catch(() => {}));
      await p.goto(pathToFileURL(path.resolve(fichier)).href); await p.waitForTimeout(700);
      if (role === 'encodage') await p.evaluate(PREPA);
      await p.evaluate(`window.__REGLES = (${listeRegles.toString()})(); (() => { const S = D.sections[0].id; window.__SE = D.seances.find(s => s.ue && s.sections.includes(S) && s.date >= AUJOURDHUI); window.__ID = t => t === 'section' ? S : t === 'prof' ? __SE.profs[0] : t === 'local' ? __SE.local : (window.ETU && ETU.etudiants[0] ? ETU.etudiants[0].id : S); })();`);
      await p.addStyleTag({content: '*,*::before,*::after{transition:none!important;animation:none!important}'});
      await p.evaluate(cand => { window.__CAND = cand; window.__PROPS = [...new Set(Object.values(cand).flat())]; }, cand);
      for (const [nav, ov] of ETATS) {
        const r = await p.evaluate(([n, o]) => {
          try { ixToggleTools(false); } catch(e){} try { fermer(); } catch(e){}
          try { eval(n); rendre(); scrollTo(0, 300); if (o) eval(o); } catch(e) { return []; }
          // éléments visés par une règle candidate (dans ce contexte d'écran)
          const vises = new Set();
          for (const id of Object.keys(__CAND)) { const x = __REGLES[+id]; if (!x) continue; try { document.querySelectorAll(x.r.selectorText).forEach(el => vises.add(el)); } catch(e){} }
          const els = [...vises];
          const photo = () => els.map(el => { const c = getComputedStyle(el); return __PROPS.map(pr => c.getPropertyValue(pr)); });
          const avant = photo();
          const sauve = [];   // règles entières, telles qu'écrites : on les remet à l'identique (raccourcis et var() compris)
          for (const [id, props] of Object.entries(__CAND)) { const x = __REGLES[+id]; if (!x) continue; sauve.push([x.r, x.r.style.cssText]); for (const pr of props) x.r.style.removeProperty(pr); }
          const apres = photo();
          sauve.forEach(([r, texte]) => { r.style.cssText = texte; });
          // chaque écart (élément, propriété) : remettre les candidates qui touchent cet élément et cette propriété
          const rem = [];
          els.forEach((el, i) => __PROPS.forEach((pr, k) => {
            if (avant[i][k] === apres[i][k]) return;
            for (const [id, props] of Object.entries(__CAND)) { if (!props.includes(pr)) continue; const x = __REGLES[+id]; if (!x) continue; let m = false; try { m = el.matches(x.r.selectorText); } catch(e){} if (m) rem.push(id + '|' + pr); }
          }));
          return rem;
        }, [nav, ov]).catch(() => []);
        r.forEach(k => remettre.add(k));
      }
      await ctx.close();
    }
    for (const k of remettre) { const i = k.indexOf('|'), id = k.slice(0, i), pr = k.slice(i + 1); if (cand[id]) { cand[id] = cand[id].filter(x => x !== pr); if (!cand[id].length) delete cand[id]; } }
    const n = Object.values(cand).reduce((a, l) => a + l.length, 0);
    console.log(`tour ${tour} : ${remettre.size} déclarations remises, ${n} restent retirables`);
    if (!remettre.size || tour >= 6) break;
  }
  // écriture : même méthode que la réécriture validée (0 écart quand rien n'est retiré)
  const ctx = await b.newContext(); await ctx.route(u => !u.href.startsWith('file:'), r => r.abort());
  const p = await ctx.newPage(); await p.goto(pathToFileURL(path.resolve(pageTest)).href); await p.waitForTimeout(300);
  const feuilles = await p.evaluate(([cand, src]) => {
    const regles = eval('(' + src + ')')();
    for (const [id, props] of Object.entries(cand)) { const x = regles[+id]; if (x) props.forEach(pr => x.r.style.removeProperty(pr)); }
    const internes = [...document.styleSheets].filter(sh => !sh.href);
    const nettoyer = (liste, parent) => { for (let i = liste.length - 1; i >= 0; i--) { const r = liste[i];
      if (r instanceof CSSMediaRule || r instanceof CSSSupportsRule) { nettoyer(r.cssRules, r); if (!r.cssRules.length) parent.deleteRule(i); }
      else if (r instanceof CSSStyleRule && !r.style.length) parent.deleteRule(i); } };
    internes.forEach(sh => nettoyer(sh.cssRules, sh));
    return internes.map(sh => [...sh.cssRules].map(r => r.cssText).join('\n'));
  }, [cand, listeRegles.toString()]);
  await ctx.close(); await b.close();
  let k = 0;
  const html = fs.readFileSync(entree, 'utf8').replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, css, c) => a + '\n' + feuilles[k++] + '\n' + c);
  if (k !== feuilles.length) throw new Error('nombre de feuilles différent');
  fs.writeFileSync(sortie, html);
  fs.writeFileSync(sortie + '.retirees.json', JSON.stringify(cand, null, 1));
  console.log(`écrit : ${Math.round(fs.statSync(entree).size / 1024)} Ko → ${Math.round(fs.statSync(sortie).size / 1024)} Ko`);
})().catch(e => { console.error(e); process.exit(1); });
