// Parcours automatique de l'interface : clique chaque type d'action visible, état par état,
// et liste ce que l'utilisateur peut atteindre. Bac à sable, écritures simulées en mémoire.
// node crawl.cjs <fichier.html> <role: admin|encodage|public> <sortie.json>
const path = require('path'), fs = require('fs'), {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const [fichier, role, sortie] = process.argv.slice(2);

const FAUX = `
window.fauxDossier = function(nom){
  const fichiers = {}, sous = {};
  const fichier = (n) => fichiers[n] ||= { contenu:'', t:1, kind:'file', name:n,
    async getFile(){ const f = this; return { lastModified:f.t, text: async () => f.contenu }; },
    async createWritable(){ const f = this; let tampon = '';
      return { async write(s){ tampon = s; }, async close(){ f.contenu = tampon; f.t++; } }; } };
  const d = { nom, name:nom, fichiers, sous, kind:'directory',
    async getFileHandle(n){ return fichier(n); },
    async getDirectoryHandle(n){ return sous[n] ||= fauxDossier(n); },
    async isSameEntry(o){ return o === d; }, async queryPermission(){ return 'granted'; }, async requestPermission(){ return 'granted'; },
    async *entries(){ for (const [n, f] of Object.entries(fichiers)) yield [n, f]; } };
  return d;
};`;
const PREPA = `(async () => { const prive = fauxDossier('prive'), pub = fauxDossier('public');
  const fh = await prive.getFileHandle('donnees.js'); fh.contenu = 'window.DONNEES = ' + JSON.stringify(D) + ';';
  Object.assign(ENR, {dossier:prive, fichier:fh, derniere:fh.t, public:pub, etat:'ok', erreur:'', bloque:false, version:0, ecrite:0, chaine:Promise.resolve(true), pubEtat:'aucune', sauvegardeA:0});
  etat.admin = true; etat.encodage = true; rendre(); })()`;

// actions jamais cliquées (destructrices, sortie de rôle, fenêtres externes)
const INTERDIT = /^(#bAdmin|data-ix-menu-auth|data-suppr|data-fsuppr|data-abs-suppr|data-restaurer|data-deconnexion|data-quitter|data-publier-profs|data-reessayer-pub|data-reessayer|data-secours|data-export|data-export-at|data-imprimer|data-imp|data-imp-lot|data-imprime|data-gr-undo|data-plan-annuler|data-ix-copy|data-v4-paint|data-plan-deplacer|data-plan-destination|data-gr|data-plan-jour|data-plan-date|data-plan-debut|data-mdp|#bImprimer|#cOui|data-valider|data-enreg|data-v4-prevenu|data-v4-unprevenu|data-chg-vu|data-modif|data-fenreg)/;
const GARDER_VALEUR = /^(data-menu|data-vue|data-onglet|data-onglet-direct|data-liste-vue|data-theme-choix|data-abs-type|data-gr-type|data-imp|data-imp-lot|data-export|data-tri|data-v4-tab|data-v4-situation|data-filtre-at|data-filtre-etu|data-filtre|data-plan-panneau|data-retour-vue|data-sem)$/;

(async () => {
  const nav = await chromium.launch({channel: 'msedge', headless: true});
  const ctx = await nav.newContext({viewport: {width: 1440, height: 900}, timezoneId: 'Europe/Brussels', acceptDownloads: true});
  let page = null; ctx.on("page", p => { if (page && p !== page) p.close().catch(() => {}); });
  await ctx.addInitScript(r => { try { if (r !== 'public') { sessionStorage.setItem('horaires-admin', '1'); sessionStorage.setItem('horaires-index-frise-admin', '1'); } } catch(e){}
    window.print = () => {}; }, role);
  page = await ctx.newPage();
  const erreurs = [];
  page.on('pageerror', e => erreurs.push({etat: courant, msg: e.message}));
  page.on('dialog', d => d.dismiss().catch(() => {}));
  let courant = 'chargement';
  await page.goto(pathToFileURL(path.resolve(fichier)).href, {waitUntil: 'load'});
  await page.waitForTimeout(800);
  await page.addScriptTag({content: FAUX});
  if (role === 'encodage') { await page.evaluate(PREPA); await page.waitForTimeout(300); }

  // --- outils dans la page
  await page.addScriptTag({content: `
  window.__vis = el => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    for (let x = el; x; x = x.parentElement){ const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; } return true; };
  window.__sig = el => {     const d = [...el.attributes].filter(a => a.name.startsWith('data-') && !['data-tip','data-theme'].includes(a.name) || (a.name === 'data-theme' && el.tagName === 'BUTTON'));
    if (d.length){ const a = d[0]; return a.name + (${GARDER_VALEUR}.test(a.name) ? '=' + a.value : ''); }
    if (el.id) return '#' + el.id;
    const t = (el.getAttribute('aria-label') || el.textContent || el.value || '').trim().replace(/\\s+/g, ' ').slice(0, 40);
    return (el.tagName === 'SELECT' ? 'select:' : el.tagName === 'INPUT' ? 'input:' + el.type + ':' : 'txt:') + (t || el.className); };
  window.__actions = () => { const vus = new Map();
    for (const el of document.querySelectorAll('button, a[href], select, input:not([type=hidden]), textarea, [role=button], [tabindex="0"], [data-nav], [data-seance], [data-fiche], [data-cours], [data-basc], [data-menu], [data-vue], [data-onglet], [data-sem], [data-add], [data-ix-seance]')){
      if (!__vis(el) || el.disabled) continue; const s = __sig(el); if (!vus.has(s)) vus.set(s, (el.textContent || el.getAttribute('aria-label') || el.placeholder || '').trim().replace(/\\s+/g, ' ').slice(0, 50)); }
    return [...vus]; };
  window.__cle = () => { const e = {}; for (const [k, v] of Object.entries(etat)) if (!['id','semaine','recents','filtre','filtreEtu','jourMobile','jourProg','cible','indexCible','trop','reste','ok','neutre','indexRecherche','vueChoisie'].includes(k) && (v === null || typeof v !== 'object')) e[k] = v;
    if (e.page !== 'entite') { delete e.type; delete e.vue; delete e.v4Legacy; } if (e.page !== 'liste') { delete e.liste; delete e.listeVue; } if (e.page !== 'donnees') delete e.onglet; const f = document.querySelector('#fenetre'), voile = document.querySelector('#voile');
    const ouvert = voile && voile.classList.contains('vu') ? (f.className + ':' + ((f.querySelector('.type') || {}).textContent || '') + ':' + ((f.querySelector('h2') || {}).textContent || '').replace(/[0-9].*/, '').slice(0, 25)) : '';
    const menu = typeof ixMenuOpened !== 'undefined' && ixMenuOpened ? 'menu' : '';
    if (ouvert || menu) return 'OVERLAY|' + etat.admin + etat.encodage + '|' + ouvert + '|' + menu; return JSON.stringify(e) + '||'; };
  window.__snap = () => JSON.stringify(etat);
  window.__restaurer = (s) => { try { if (typeof ixToggleTools === 'function') ixToggleTools(false); } catch(e){} try { fermer(); } catch(e){}
    const o = JSON.parse(s); for (const k of Object.keys(etat)) if (!(k in o)) delete etat[k]; Object.assign(etat, o); rendre(); window.scrollTo(0,0); };
  `});

  const selecteur = (sig) => {
    if (sig.startsWith('#')) return sig;
    if (sig.startsWith('data-')) { const [n, ...v] = sig.split('='); return v.length ? `[${n}="${v.join('=').replace(/"/g, '\\"')}"]` : `[${n}]`; }
    return null;
  };
  const cliquer = async (sig) => {
    const sel = selecteur(sig);
    return page.evaluate(({sel, sig}) => {
      const tous = sel ? [...document.querySelectorAll(sel)] : [...document.querySelectorAll('button, a[href], select, input, textarea, [role=button], [tabindex="0"]')].filter(e => __sig(e) === sig);
      const el = tous.find(e => __vis(e) && !e.disabled); if (!el) return false;
      if (el.tagName === 'SELECT'){ if (el.options.length > 1){ el.selectedIndex = Math.min(1, el.options.length - 1); el.dispatchEvent(new Event('change', {bubbles:true})); el.dispatchEvent(new Event('input', {bubbles:true})); } return true; }
      if (el.tagName === 'INPUT' && !['button','submit','checkbox','radio'].includes(el.type)){ el.focus(); return true; }
      el.scrollIntoView({block:'center'}); el.click(); return true; }, {sel, sig});
  };

  const etats = new Map();   // cle -> {chemin, actions, base, pas}
  const file = [];
  const base0 = await page.evaluate('__snap()');
  const k0 = await page.evaluate('__cle()');
  file.push({cle: k0, base: base0, pas: [], chemin: ['(départ)']});
  const MAX = +process.env.MAX_ETATS || 160;
  let clics = 0;
  const allerA = async (n) => { await page.evaluate(s => __restaurer(s), n.base); await page.waitForTimeout(60);
    for (const p of n.pas){ await cliquer(p); await page.waitForTimeout(120); } };

  while (file.length && etats.size < MAX) {
    const n = file.shift(); if (etats.has(n.cle)) continue;
    courant = n.chemin.join(' > ');
    await allerA(n);
    const cleReelle = await page.evaluate('__cle()');
    const actions = await page.evaluate('__actions()');
    etats.set(n.cle, {chemin: n.chemin, actions});
    for (const [sig, libelle] of actions) {
      if (INTERDIT.test(sig)) continue;
      if (/^(input:|txt:$)/.test(sig)) continue;
      await allerA(n);
      courant = [...n.chemin, sig].join(' > ');
      const ok = await cliquer(sig).catch(() => false); clics++;
      if (!ok) continue;
      await page.waitForTimeout(150);
      const k = await page.evaluate('__cle()').catch(() => null);
      if (!k || etats.has(k) || file.some(f => f.cle === k)) continue;
      const overlay = k.startsWith('OVERLAY');
      const snap = await page.evaluate('__snap()');
      file.push(overlay ? {cle: k, base: n.base, pas: [...n.pas, sig], chemin: [...n.chemin, sig + ' «' + libelle + '»']}
                        : {cle: k, base: snap, pas: [], chemin: [...n.chemin, sig + ' «' + libelle + '»']});
    }
  }
  const toutes = {};
  for (const [cle, e] of etats) for (const [sig, lib] of e.actions) (toutes[sig] ||= {libelle: lib, ou: []}).ou.length < 3 && toutes[sig].ou.push(e.chemin.join(' > '));
  fs.writeFileSync(sortie, JSON.stringify({fichier, role, nbEtats: etats.size, clics, restants: file.length, actions: toutes, etats: [...etats].map(([k, e]) => ({cle: k, chemin: e.chemin, nb: e.actions.length})), erreurs}, null, 1));
  console.log(`${role} ${path.basename(fichier)} : ${etats.size} états, ${Object.keys(toutes).length} actions distinctes, ${clics} clics, ${erreurs.length} erreurs JS, ${file.length} états non visités`);
  await nav.close();
})().catch(e => { console.error(e); process.exit(1); });
