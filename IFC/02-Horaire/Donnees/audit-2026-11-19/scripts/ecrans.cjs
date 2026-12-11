// Contrôle d'affichage multi-écrans + accessibilité (axe-core) sur la preview.
// node ecrans.cjs <fichier.html> <role: admin|encodage|public|profs> <dossier-sortie> [axe]
const path = require('path'), fs = require('fs'), {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const [fichier, role, out, avecAxe] = process.argv.slice(2);
fs.mkdirSync(out, {recursive: true});
const AXE = fs.readFileSync(path.join(__dirname, 'vendor/axe.min.js'), 'utf8');
const FORMATS = (process.env.FORMATS || '360x740,390x844,430x932,768x1024,1024x768,1280x720,1366x768,1536x864,1920x1080,2560x1440').split(',').map(f => f.split('x').map(Number));
const PREPA = `(async () => {
  const fx = n => { const fichiers = {}; const fichier = k => fichiers[k] ||= {contenu:'', t:1, kind:'file', name:k, async getFile(){ const f=this; return {lastModified:f.t, text: async()=>f.contenu}; }, async createWritable(){ const f=this; let b=''; return {async write(s){b=s;}, async close(){f.contenu=b; f.t++;}}; }};
    const d = {name:n, kind:'directory', fichiers, async getFileHandle(k){ return fichier(k); }, async getDirectoryHandle(k){ return fx(k); }, async isSameEntry(o){ return o===d; }, async *entries(){}}; return d; };
  const prive = fx('prive'), pub = fx('public'); const fh = await prive.getFileHandle('donnees.js'); fh.contenu = 'window.DONNEES = ' + JSON.stringify(D) + ';';
  Object.assign(ENR, {dossier:prive, fichier:fh, derniere:fh.t, public:pub, etat:'ok', erreur:'', bloque:false, version:0, ecrite:0, chaine:Promise.resolve(true), pubEtat:'aucune', sauvegardeA:0});
  etat.admin = true; etat.encodage = true; rendre(); })()`;

// Écrans : [nom, script de navigation, rôles concernés]
const ECRANS = [
  ['accueil', `etat.page='accueil'`],
  ['index', `etat.page='index'`],
  ['ecole', `etat.page='ecole'`],
  ['section-semaine', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'semaine',v4Legacy:false})`],
  ['section-annee', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'annee',v4Legacy:false})`],
  ['section-parcours', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'parcours',v4Legacy:false})`],
  ['section-encoder', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'encode',v4Legacy:false})`, ['admin','encodage']],
  ['section-planif', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'grille',v4Legacy:true})`, ['admin','encodage']],
  ['prof-semaine', `Object.assign(etat,{page:'entite',type:'prof',id:__P,vue:'semaine',v4Legacy:false})`, ['admin','encodage','public','profs']],
  ['prof-annee', `Object.assign(etat,{page:'entite',type:'prof',id:__P,vue:'annee',v4Legacy:false})`, ['admin','encodage','public','profs']],
  ['prof-parcours', `Object.assign(etat,{page:'entite',type:'prof',id:__P,vue:'parcours',v4Legacy:false})`, ['admin','encodage','public','profs']],
  ['local', `Object.assign(etat,{page:'entite',type:'local',id:__L,vue:'semaine',v4Legacy:false})`],
  ['locaux', `etat.page='locaux'`],
  ['etudiants', `etat.page='etudiants'`, ['admin','encodage','public']],
  ['etudiant', `Object.assign(etat,{page:'entite',type:'etudiant',id:__E,vue:'semaine',v4Legacy:false})`, ['admin','encodage','public']],
  ['liste-sections', `Object.assign(etat,{page:'liste',liste:'section'})`],
  ['suivi', `etat.page='suivi'`, ['admin','encodage','public']],
  ['attributions', `etat.page='attributions'`, ['admin','encodage']],
  ['donnees', `etat.page='donnees'`, ['admin','encodage']],
  ['menu', `etat.page='accueil'`, null, `ixToggleTools(true)`],
  ['fiche-cours', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'semaine',v4Legacy:false})`, null, `ouvrirFicheCours(__U,__S)`],
  ['seance', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'semaine',v4Legacy:false})`, null, `ouvrirSeance(__SE)`],
  ['absence', `etat.page='accueil'`, ['encodage'], `ouvrirAbsence(null,{})`],
  ['ajout', `Object.assign(etat,{page:'entite',type:'section',id:__S,vue:'semaine',v4Legacy:false})`, ['encodage'], `ouvrirAjout()`],
];

const MESURE = () => {
  const vw = innerWidth, res = {debordePage: document.documentElement.scrollWidth - vw, horsEcran: [], coupes: [], chevauchements: [], petitesCibles: [], petitTexte: 0, exemplesPetitTexte: []};
  const vis = el => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity !== 0; };
  const nom = el => (el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + ' «' + (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) + '»');
  const dansDefilement = el => { for (let x = el.parentElement; x && x !== document.body; x = x.parentElement){ const s = getComputedStyle(x); if (/(auto|scroll)/.test(s.overflowX) && x.scrollWidth > x.clientWidth) return true; if (/(hidden|clip)/.test(s.overflowX)) return 'masque'; } return false; };
  const tous = [...document.querySelectorAll('body *')].filter(el => !['SCRIPT','STYLE','svg','path','OPTION'].includes(el.tagName) && vis(el));
  for (const el of tous){
    const r = el.getBoundingClientRect();
    if ((r.right > vw + 2 || r.left < -2) && !dansDefilement(el) && getComputedStyle(el).position !== 'fixed') res.horsEcran.push(nom(el) + ` [${Math.round(r.left)}→${Math.round(r.right)}]`);
    const s = getComputedStyle(el);
    if (el.children.length === 0 && el.textContent.trim() && el.scrollWidth > el.clientWidth + 2 && /(hidden|clip)/.test(s.overflowX) && s.textOverflow !== 'ellipsis') res.coupes.push(nom(el));
    if (el.children.length === 0 && el.textContent.trim()) { const fs = parseFloat(s.fontSize); if (fs < 12){ res.petitTexte++; if (res.exemplesPetitTexte.length < 5) res.exemplesPetitTexte.push(nom(el) + ' ' + fs + 'px'); } }
  }
  const inter = [...document.querySelectorAll('button, a[href], select, input:not([type=hidden]), [role=button], [data-nav], [data-seance], [data-ix-seance], [data-cours]')].filter(vis);
  for (const el of inter){ const r = el.getBoundingClientRect(); if (r.width < 24 || r.height < 24) res.petitesCibles.push(nom(el) + ` ${Math.round(r.width)}x${Math.round(r.height)}`); }
  const boites = inter.map(el => [el, el.getBoundingClientRect()]).filter(([, r]) => r.top < innerHeight * 3);
  for (let i = 0; i < boites.length; i++) for (let j = i + 1; j < boites.length; j++){
    const [a, ra] = boites[i], [b, rb] = boites[j]; if (a.contains(b) || b.contains(a)) continue;
    const ix = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), iy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
    if (ix > 4 && iy > 4 && res.chevauchements.length < 8) res.chevauchements.push(nom(a) + ' ⟂ ' + nom(b));
  }
  res.horsEcran = res.horsEcran.slice(0, 8); res.coupes = res.coupes.slice(0, 8); res.nbPetitesCibles = res.petitesCibles.length; res.petitesCibles = res.petitesCibles.slice(0, 8);
  return res;
};

(async () => {
  const nav = await chromium.launch({channel: 'msedge', headless: true});
  const rapport = [];
  for (const [w, h] of FORMATS) for (const theme of (w === 390 || w === 1920 ? ['clair', 'sombre'] : ['clair'])) {
    const ctx = await nav.newContext({viewport: {width: w, height: h}, timezoneId: 'Europe/Brussels', hasTouch: w < 800, isMobile: w < 500});
    await ctx.addInitScript(([r, th]) => { try { if (r === 'admin' || r === 'encodage') sessionStorage.setItem('horaires-index-frise-admin', '1'); localStorage.setItem('horaires-index-frise-theme', th); } catch(e){} window.print = () => {}; window.open = () => null; }, [role, theme]);
    const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.dismiss().catch(() => {}));
    await page.goto(pathToFileURL(path.resolve(fichier)).href, {waitUntil: 'load'}); await page.waitForTimeout(700);
    if (role === 'encodage') { await page.evaluate(PREPA); await page.waitForTimeout(200); }
    await page.evaluate(() => { const S = D.sections[0].id; const se = D.seances.find(s => s.ue && s.sections.includes(S) && s.date >= AUJOURDHUI) || D.seances.find(s => s.ue);
      Object.assign(window, {__S: S, __P: (typeof profsNoms === 'function' ? profsNoms()[0] : null), __L: (typeof locauxIds === 'function' ? locauxIds()[0] : null), __E: (window.ETU && ETU.etudiants && ETU.etudiants[0] ? ETU.etudiants[0].id : null), __U: se.ue, __SE: se.id}); });
    for (const [nomE, nav_, roles, overlay] of ECRANS) {
      if (roles && !roles.includes(role)) continue;
      const nbErr = erreurs.length;
      const ok = await page.evaluate(([n, o]) => { try { try { ixToggleTools(false); } catch(e){} try { fermer(); } catch(e){} eval(n); rendre(); window.scrollTo(0, 0); if (o) eval(o); return true; } catch(e){ return 'ERREUR ' + e.message; } }, [nav_, overlay]);
      await page.waitForTimeout(350);
      const m = await page.evaluate(MESURE);
      const titre = await page.evaluate(() => (document.querySelector('#app h1, #app h2, #fenetre h2') || {}).textContent || '');
      const fichierCap = `${nomE}-${w}x${h}-${theme}.png`;
      if (process.env.CAPTURES !== '0') await page.screenshot({path: path.join(out, fichierCap), fullPage: w < 800 || /^(accueil|index|section-semaine|fiche-cours|menu)$/.test(nomE), timeout: 20000}).catch(() => {});
      let axe = null;
      if (avecAxe && (w === 1440 || w === 1920 || w === 390) ) {
        await page.addScriptTag({content: AXE}).catch(() => {});
        axe = await page.evaluate(async () => { const r = await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']}, resultTypes: ['violations']});
          return r.violations.map(v => ({id: v.id, impact: v.impact, aide: v.help, nb: v.nodes.length, exemples: v.nodes.slice(0, 3).map(n => n.target.join(' ') + (n.any[0] && n.any[0].message ? ' :: ' + n.any[0].message.slice(0, 160) : ''))})); }).catch(e => [{id: 'axe-erreur', aide: e.message}]);
      }
      rapport.push({ecran: nomE, role, format: `${w}x${h}`, theme, nav: ok, titre: titre.trim().slice(0, 60), erreursJS: erreurs.slice(nbErr), ...m, axe, capture: fichierCap});
    }
    await ctx.close();
    console.log(`${role} ${w}x${h} ${theme} fait`);
  }
  fs.writeFileSync(path.join(out, 'rapport.json'), JSON.stringify(rapport, null, 1));
  await nav.close();
})().catch(e => { console.error(e); process.exit(1); });
