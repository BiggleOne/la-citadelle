// Retire les déclarations CSS qui n'ont aucun effet. Pour chaque écran (rôles, thèmes, tailles, fenêtres ouvertes),
// chaque déclaration est désactivée dans le navigateur : si le style calculé des éléments qu'elle vise ne change
// sur aucun écran, elle est inutile (écrasée par une autre règle). Une déclaration jamais évaluable
// (aucun élément visé, :hover, ::before, @media print...) est gardée par prudence.
// Écriture : le navigateur réécrit les feuilles après retrait (Edge et Chrome sont les navigateurs prévus).
// node _import/nettoyer-css-ecrasees.cjs <entrée.html> <page de test admin (output/essai-T/Prive/...)> <sortie.html>
const path = require('path'), fs = require('fs'), {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const [entree, pageTest, sortie] = process.argv.slice(2);
const PREPA = fs.readFileSync(path.join(__dirname, '../_tests/index-frise-stabilisation.cjs'), 'utf8').match(/const PREPA = `([\s\S]*?)`;/)[1];
const NAVS = [`etat.page='accueil'`, `etat.page='index'`, `etat.page='ecole'`, `etat.page='locaux'`, `etat.page='etudiants'`, `etat.page='attributions'`, `etat.page='donnees'`, `Object.assign(etat,{page:'liste',liste:'local'})`,
  ...['section', 'prof', 'local', 'etudiant'].flatMap(t => ['semaine', 'annee', 'parcours', 'grille'].map(v => `Object.assign(etat,{page:'entite',type:'${t}',id:__ID('${t}'),vue:'${v}'})`))];
const SECTION = `Object.assign(etat,{page:'entite',type:'section',id:__ID('section'),vue:'semaine'})`;
const OUV = [`ixToggleTools(true)`, `ouvrirFicheCours(__SE.ue,__SE.sections[0],__SE.id)`, `ouvrirSeance(__SE.id)`, `ouvrirAbsence(null,{})`, `ouvrirImpression()`, `changerMdp()`];
const ETATS = NAVS.map(n => [n, '']).concat(OUV.map(o => [SECTION, o]));
const CONTEXTES = [['encodage', 1366, 768, 'clair'], ['encodage', 1366, 768, 'sombre'], ['encodage', 390, 844, 'clair'], ['encodage', 390, 844, 'sombre'], ['encodage', 1920, 1080, 'clair'],
  ['public', 1366, 768, 'clair'], ['public', 390, 844, 'sombre'], ['profs', 390, 844, 'clair'], ['profs', 1366, 768, 'sombre']];
const listeRegles = () => {   // exécuté dans la page : règles de style des feuilles internes, dans l'ordre du document
  const out = [], parcourir = (liste, media) => { [...liste].forEach(r => { if (r instanceof CSSMediaRule) parcourir(r.cssRules, media.concat(r.media.mediaText)); else if (r instanceof CSSSupportsRule) parcourir(r.cssRules, media); else if (r instanceof CSSStyleRule) out.push({r, media}); }); };
  [...document.styleSheets].forEach(sh => { if (!sh.href) parcourir(sh.cssRules, []); });
  return out;
};

(async () => {
  const b = await chromium.launch({channel: 'chrome', headless: true});
  const utile = new Set(), evaluee = new Set();
  let nbRegles = 0;
  for (const [role, w, h, theme] of CONTEXTES) {
    const fichier = role === 'profs' ? pageTest.replace('Prive', 'Public').replace('stab.html', 'profs-stab.html') : role === 'public' ? pageTest.replace('Prive', 'Public') : pageTest;
    const ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: w < 500, hasTouch: w < 500, timezoneId: 'Europe/Brussels', reducedMotion: 'reduce'});
    await ctx.clock.setFixedTime(new Date('2026-11-19T10:30:00+01:00'));
    await ctx.route(u => !u.href.startsWith('file:'), r => r.abort());
    await ctx.addInitScript(([r, t]) => { try { if (r === 'encodage') sessionStorage.setItem('horaires-index-frise-admin', '1'); localStorage.setItem('horaires-index-frise-theme', t); } catch(e){} window.print = () => {}; window.open = () => null; }, [role, theme]);
    const p = await ctx.newPage(); p.on('dialog', d => d.dismiss().catch(() => {}));
    await p.goto(pathToFileURL(path.resolve(fichier)).href); await p.waitForTimeout(700);
    if (role === 'encodage') await p.evaluate(PREPA);
    await p.evaluate(`(${listeRegles.toString()})`).catch(() => {});
    nbRegles = await p.evaluate(`window.__REGLES = (${listeRegles.toString()})(); (() => { const S = D.sections[0].id; window.__SE = D.seances.find(s => s.ue && s.sections.includes(S) && s.date >= AUJOURDHUI); window.__ID = t => t === 'section' ? S : t === 'prof' ? __SE.profs[0] : t === 'local' ? __SE.local : (window.ETU && ETU.etudiants[0] ? ETU.etudiants[0].id : S); })(); __REGLES.length`);
    // animations coupées APRÈS l'inventaire des règles : la feuille ajoutée n'en fait pas partie
    await p.addStyleTag({content: '*,*::before,*::after{transition:none!important;animation:none!important}'});
    for (const [nav, ov] of ETATS) {
      const r = await p.evaluate(([n, o]) => {
        try { ixToggleTools(false); } catch(e){} try { fermer(); } catch(e){}
        try { eval(n); rendre(); scrollTo(0, 300); if (o) eval(o); } catch(e) { return {u: [], ev: []}; }
        const u = [], ev = [];
        __REGLES.forEach((x, id) => {
          if (x.media.some(m => /print/.test(m) || !matchMedia(m).matches)) return;
          if (/:(hover|focus|active|visited|focus-visible|focus-within|target|checked|disabled|placeholder)|::/.test(x.r.selectorText)) return;
          let els; try { els = [...document.querySelectorAll(x.r.selectorText)].slice(0, 25); } catch(e) { return; }
          if (!els.length) return;
          // propriétés à valeur vide = sous-propriétés d'un raccourci avec var() : jamais candidates (illisibles une à une)
          const props = [...x.r.style].filter(pr => !pr.startsWith('--') && !/^(transition|animation)/.test(pr) && x.r.style.getPropertyValue(pr) !== '');
          if (!props.length) return;
          const lire = () => els.map(el => { const c = getComputedStyle(el); return props.map(pr => c.getPropertyValue(pr)).join('\u0001'); }).join('\u0002');
          const texte = x.r.style.cssText;   // sauvegarde de la règle entière, telle qu'écrite (raccourcis et var() compris)
          const avant = lire();
          props.forEach(pr => x.r.style.removeProperty(pr));
          const apres = lire();
          x.r.style.cssText = texte;
          props.forEach(pr => ev.push(id + '|' + pr));
          if (avant === apres) return;
          for (const pr of props) {
            const l1 = els.map(el => getComputedStyle(el).getPropertyValue(pr)).join('\u0002');
            x.r.style.removeProperty(pr);
            const l2 = els.map(el => getComputedStyle(el).getPropertyValue(pr)).join('\u0002');
            x.r.style.cssText = texte;
            if (l1 !== l2) u.push(id + '|' + pr);
          }
        });
        return {u, ev};
      }, [nav, ov]).catch(() => ({u: [], ev: []}));
      r.u.forEach(k => utile.add(k)); r.ev.forEach(k => evaluee.add(k));
    }
    await ctx.close();
    console.log(`contexte ${role} ${w}px ${theme} : ${evaluee.size} déclarations évaluées, ${utile.size} utiles`);
  }
  const inutiles = {};
  for (const k of evaluee) if (!utile.has(k)) { const i = k.indexOf('|'); (inutiles[k.slice(0, i)] ||= []).push(k.slice(i + 1)); }
  // écriture : page vierge, retrait via le CSSOM, règles vides supprimées, feuilles réécrites par le navigateur
  const ctx = await b.newContext(); await ctx.route(u => !u.href.startsWith('file:'), r => r.abort());
  const p = await ctx.newPage(); await p.goto(pathToFileURL(path.resolve(pageTest)).href); await p.waitForTimeout(300);
  const feuilles = await p.evaluate(([inutiles, src]) => {
    const regles = eval('(' + src + ')')();
    for (const [id, props] of Object.entries(inutiles)) { const x = regles[+id]; if (x) props.forEach(pr => x.r.style.removeProperty(pr)); }
    const internes = [...document.styleSheets].filter(sh => !sh.href);
    const nettoyer = (liste, parent) => { for (let i = liste.length - 1; i >= 0; i--) { const r = liste[i];
      if (r instanceof CSSMediaRule || r instanceof CSSSupportsRule) { nettoyer(r.cssRules, r); if (!r.cssRules.length) parent.deleteRule(i); }
      else if (r instanceof CSSStyleRule && !r.style.length) parent.deleteRule(i); } };
    internes.forEach(sh => nettoyer(sh.cssRules, sh));
    return internes.map(sh => [...sh.cssRules].map(r => r.cssText).join('\n'));
  }, [inutiles, listeRegles.toString()]);
  await ctx.close(); await b.close();
  let k = 0;
  const html = fs.readFileSync(entree, 'utf8').replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, css, c) => a + '\n' + feuilles[k++] + '\n' + c);
  if (k !== feuilles.length) throw new Error(`nombre de feuilles différent : ${k} dans le fichier, ${feuilles.length} dans la page`);
  fs.writeFileSync(sortie, html);
  fs.writeFileSync(sortie + '.inutiles.json', JSON.stringify({nbRegles, evaluees: evaluee.size, utiles: utile.size, inutiles}, null, 1));
  const n = Object.values(inutiles).reduce((a, l) => a + l.length, 0);
  console.log(`${n} propriétés inutiles retirées dans ${Object.keys(inutiles).length} règles (sur ${nbRegles}) ; ${Math.round(fs.statSync(entree).size / 1024)} Ko → ${Math.round(fs.statSync(sortie).size / 1024)} Ko`);
})().catch(e => { console.error(e); process.exit(1); });
