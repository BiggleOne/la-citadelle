// Pages du site dans la nouvelle DA (nouvelle.html profs, nouvelle-public.html élèves), avec un serveur simulé.
// Les données servies sont celles de T: triées EXACTEMENT comme l'extension (hifc_publier / hifc_version_publique).
// Connexion Microsoft simulée (faux msal-browser.min.js). Captures : output/site-nouvelle-da/
// node _tests/site-nouvelle-da.cjs ["T:/Ecole_IFC/02. Horaire/Prive/donnees.js"]
const path = require('path'), fs = require('fs');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const RACINE = path.join(__dirname, '..'), APP = path.join(RACINE, '_wordpress/horaires-ifc/app'), SORTIE = path.join(RACINE, 'output/site-nouvelle-da');
fs.mkdirSync(SORTIE, {recursive: true});
const brut = fs.readFileSync(process.argv[2] || 'T:/Ecole_IFC/02. Horaire/Prive/donnees.js', 'utf8');
const D0 = JSON.parse(brut.replace(/^\uFEFF?window\.DONNEES = /, '').replace(/;\s*$/, ''));
const garder = (x, cles) => Object.fromEntries(cles.map(k => [k, x && k in x ? x[k] : null]));
// noms à ne jamais voir sur la page publique : le nom de famille de chaque prof
const NOMS = [...new Set(D0.profs.map(p => String(p.nom).trim().split(/\s+/)[0].toUpperCase().replace(/\.$/, '')).filter(n => n.length > 2 && !/^(XXX|A|DE|LE|LA)$/.test(n)))];
const contientNom = t => { const T = t.toUpperCase(); return NOMS.filter(n => new RegExp('(^|[^A-ZÀ-Ü])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-ZÀ-Ü]|$)').test(T)); };
let ENS, PUB, ESSAI;

// Données envoyées au site : fabriquées par la vraie publication de l'admin (versionProfs de la version réelle),
// avec, en mémoire seulement, une absence d'essai sans remplaçant et un remplacement d'essai (01/12/2026).
async function donneesPubliees(b) {
  const ctx = await b.newContext();
  await ctx.route('**/*', r => { const u = r.request().url();
    if (u.endsWith('/Prive/index.html')) return r.fulfill({contentType: 'text/html; charset=utf-8', body: fs.readFileSync(path.join(RACINE, '_installation/nouvelle-da/index.html'), 'utf8')});
    if (u.endsWith('/Prive/donnees.js')) return r.fulfill({contentType: 'text/javascript; charset=utf-8', body: brut});
    if (u.startsWith('https://t.test/')) return r.fulfill({status: 404, body: ''});
    return r.abort(); });
  const p = await ctx.newPage(); await p.goto('https://t.test/Prive/index.html'); await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const libre = s => s.date >= AUJOURDHUI && s.ue && s.type === 'cours' && s.statut !== 'annulee' && s.profs.length === 1 && !absSeance(s).length;
    // première paire de séances libres de la même section et de la même semaine, avec deux profs différents
    let s1, s2;
    for (const a of D.seances.filter(libre)) { const b = D.seances.find(s => libre(s) && s.id !== a.id && s.sections[0] === a.sections[0] && lundi(s.date) === lundi(a.date) && s.profs[0] !== a.profs[0]); if (b) { s1 = a; s2 = b; break; } }
    D.absences.push({id: 'essai-absent', prof: s1.profs[0], du: s1.date, au: s1.date, moment: 'journee'});
    const remp = D.profs.map(p => p.nom).find(n => n !== s2.profs[0] && n !== s1.profs[0] && !absentA(n, s2.date, s2.debut, s2.ue));
    D.absences.push({id: 'essai-remplace', prof: s2.profs[0], du: s2.date, au: s2.date, moment: 'journee', remplacant: remp});
    const attendus = D.seances.filter(s => s.statut !== 'annulee' && ixStatut(s)?.cancel).length;
    return {V: versionProfs(), absent: s1.id, remplace: s2.id, section: s1.sections[0], semaine: lundi(s1.date), attendus};
  });
  await ctx.close();
  return r;
}
// tri de l'extension (horaires-ifc.php : hifc_publier puis hifc_version_publique), à garder identique
function trierCommeExtension(V) {
  const CLES = ['version', 'annee', 'maj', 'sections', 'ues', 'profs', 'locaux', 'conges', 'seances', 'absences', 'changements', 'publique', 'enseignants'];
  const E = Object.fromEntries(Object.entries(V).filter(([k]) => CLES.includes(k)));
  E.profs = E.profs.map(p => ({nom: String(p.nom || '')})); E.absences = []; E.changements = [];
  E.seances = E.seances.map(s => { const c = {...s}; delete c.note; if ('absent' in c && c.absent !== true) delete c.absent; return c; }); E.publique = true; E.enseignants = true;
  const P = {version: E.version ?? null, annee: E.annee ?? null, maj: E.maj ?? null, sections: E.sections, conges: E.conges || [],
    locaux: (E.locaux || []).map(L => garder(L, ['id', 'info', 'cap'])),
    ues: E.ues.map(u => ({...garder(u, ['id', 'section', 'code', 'nom', 'libelle', 'periodes']), profs: []})),
    seances: E.seances.map(s => ({...garder(s, ['id', 'date', 'debut', 'fin', 'ue', 'sections', 'local', 'type', 'code', 'statut', 'groupe']), profs: [], adesigner: false, ...(s.absent === true ? {absent: true} : {})})),
    profs: [], changements: [], absences: [], publique: true, site: true};
  return [E, P];
}

let ok = 0, ko = 0;
const c = (vrai, texte, detail = '') => { console.log((vrai ? '  OK     ' : '  ÉCHEC  ') + texte + (!vrai && detail ? '  -> ' + detail : '')); vrai ? ok++ : ko++; };
const fauxMsal = connecte => `window.msal = { PublicClientApplication: class { async initialize(){} getActiveAccount(){ return ${connecte} ? {username:'prof@test'} : null }
  getAllAccounts(){ return ${connecte} ? [{username:'prof@test'}] : [] } setActiveAccount(){} async acquireTokenSilent(){ return {idToken:'faux.jeton.test'} }
  async loginPopup(){ return {idToken:'faux.jeton.test', account:{username:'prof@test'}} } async clearCache(){} }};`;

async function ouvrir(b, fichier, vp, {connecte = true, moi = '', ancre = ''} = {}) {
  const ctx = await b.newContext({...vp, isMobile: vp.viewport.width < 500, hasTouch: vp.viewport.width < 500});
  // ce que le navigateur a gardé de l'ancienne page profs (même clé) : le nom choisi dans « C'est moi »
  if (moi) await ctx.addInitScript(m => { try { localStorage.setItem('horaires-ifc-moi', m); } catch(e){} }, moi);
  const appels = [];
  await ctx.route('**/*', r => {
    const u = r.request().url();
    if (!u.startsWith('https://site.test/')) return r.abort();
    appels.push(u);
    if (u.includes('/app/' + fichier)) return r.fulfill({contentType: 'text/html; charset=utf-8', body: fs.readFileSync(path.join(APP, fichier), 'utf8')});
    if (u.endsWith('msal-browser.min.js')) return r.fulfill({contentType: 'text/javascript', body: fauxMsal(connecte)});
    if (u.includes('horaires-ifc/v1/config')) return r.fulfill({contentType: 'application/json', body: '{"tenant":"t","client":"c"}'});
    if (u.includes('horaires-ifc/v1/donnees')) return r.fulfill({contentType: 'application/json', body: JSON.stringify(ENS)});
    if (u.includes('horaires-ifc/v1/public')) return r.fulfill({contentType: 'application/json', body: JSON.stringify(PUB)});
    return r.fulfill({status: 404, body: ''});
  });
  const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message));
  await p.goto('https://site.test/wp-content/plugins/horaires-ifc/app/' + fichier + (ancre ? '#' + encodeURIComponent(ancre) : '')); await p.waitForTimeout(1200);
  return {ctx, p, err, appels};
}
const visibles = p => p.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent || e.getClientRects().length).length, '[data-encodage],[data-publier-profs],#bAdmin,[data-ix-menu-auth],[data-menu="etudiants"],[data-menu="attributions"],[data-menu="donnees"]');

(async () => {
  const b = await chromium.launch({channel: 'chrome', headless: true});
  ESSAI = await donneesPubliees(b); [ENS, PUB] = trierCommeExtension(ESSAI.V);
  console.log('Données servies (publication de l’admin, puis tri de l’extension)');
  const marques = l => l.seances.filter(s => 'absent' in s);
  c(marques(PUB).every(s => s.absent === true) && marques(ENS).every(s => s.absent === true), 'marque « absent » : seulement true, rien d’autre');
  c(marques(ENS).length === ESSAI.attendus && marques(PUB).length === ESSAI.attendus, `${ESSAI.attendus} cours sans prof disponible marqués (comme l’admin)`, `${marques(ENS).length} / ${marques(PUB).length}`);
  c(PUB.seances.find(s => s.id === ESSAI.absent)?.absent === true, 'absence d’essai sans remplaçant : cours marqué');
  c(!PUB.seances.find(s => s.id === ESSAI.remplace)?.absent, 'remplacement d’essai : cours non marqué');
  c(contientNom(JSON.stringify(PUB)).length === 0, 'version publique : aucun nom de prof dans les données', contientNom(JSON.stringify(PUB)).slice(0, 5).join(', '));
  c(ENS.absences.length === 0 && !('parametres' in ENS) && !('journal' in ENS), 'version profs : ni absences, ni journal, ni mot de passe');

  console.log('\n1. Page profs, non connecté');
  let o = await ouvrir(b, 'nouvelle.html', {viewport: {width: 1366, height: 800}}, {connecte: false});
  c(await o.p.isVisible('#hifc-connexion'), 'bouton « Se connecter avec Microsoft » visible');
  c(!o.appels.some(u => u.includes('v1/donnees')), 'aucune donnée demandée avant la connexion');
  await o.p.screenshot({path: path.join(SORTIE, 'profs-porte-1366.png')}); await o.ctx.close();

  for (const [w, h] of [[1366, 800], [390, 844]]) {
    console.log(`\n2. Page profs, connecté (${w} px)`);
    o = await ouvrir(b, 'nouvelle.html', {viewport: {width: w, height: h}});
    c(!(await o.p.$('#hifc-porte')) && !o.err.length, 'horaires chargés, aucune erreur JS', o.err[0]);
    c(await o.p.evaluate(() => PUBLIC && ENSEIGNANTS && !etat.admin && !window.ETU), 'mode profs : consultation, sans étudiants');
    c(await visibles(o.p) === 0, 'aucun accès admin, encodage, étudiants, attributions ni données');
    c(await o.p.evaluate(async () => (await activerEncodage()) === false && !etat.encodage), 'encodage impossible');
    await o.p.screenshot({path: path.join(SORTIE, `profs-accueil-${w}.png`)});
    const r = await o.p.evaluate(() => { const S = D.sections[0].id, se = D.seances.find(s => s.ue && s.sections.includes(S) && s.date >= AUJOURDHUI), out = {};
      ouvrir('section', S); out.section = document.querySelector('#app').innerText.includes(se.profs[0] || '§');
      ouvrir('prof', se.profs[0]); out.prof = etat.page === 'entite' && etat.type === 'prof';
      ouvrir('local', se.local); out.local = etat.type === 'local';
      ouvrir('section', S); ouvrirFicheCours(se.ue, S, se.id); out.fiche = document.querySelector('#fenetre.fiche-cours') !== null && !document.querySelector('#fenetre [data-modif]');
      fermer(); etat.page = 'accueil'; rendre(); out.absences = !/Profs absents/i.test(document.querySelector('#app').innerText); return out; });
    c(r.section, 'fiche section : noms des profs visibles (page réservée au personnel)');
    c(r.prof && r.local, 'fiches prof et local accessibles');
    c(r.fiche, 'fiche d’un cours : consultation, sans bouton Modifier');
    c(r.absences, 'aucun bloc « Profs absents »');
    await o.p.evaluate(() => { ouvrir('section', D.sections[0].id); scrollTo(0, 0); }); await o.p.waitForTimeout(300);
    await o.p.screenshot({path: path.join(SORTIE, `profs-section-${w}.png`)});
    c(!o.err.length, 'aucune erreur JS pendant la navigation', o.err[0]);
    await o.ctx.close();
  }

  console.log('\n2b. Page profs : nom retenu (« Mon horaire ») et liens directs');
  const nom = ENS.profs.map(p => p.nom).find(n => ENS.seances.some(s => s.profs.includes(n)));
  o = await ouvrir(b, 'nouvelle.html', {viewport: {width: 1366, height: 800}}, {moi: nom});
  c(!o.err.length && await o.p.evaluate(n => etat.page === 'entite' && etat.type === 'prof' && etat.id === n && document.querySelector('#app').innerText.length > 200, nom), 'nom retenu : la page s’ouvre directement sur l’horaire du prof', o.err[0]);
  await o.p.screenshot({path: path.join(SORTIE, 'profs-moi-1366.png')}); await o.ctx.close();
  o = await ouvrir(b, 'nouvelle.html', {viewport: {width: 1366, height: 800}}, {ancre: 'section|' + ENS.sections[1].id});
  c(!o.err.length && await o.p.evaluate(id => etat.type === 'section' && etat.id === id && document.querySelector('#app').innerText.length > 200, ENS.sections[1].id), 'lien direct vers une section (Copier le lien)', o.err[0]); await o.ctx.close();
  o = await ouvrir(b, 'nouvelle-public.html', {viewport: {width: 1366, height: 800}}, {ancre: 'section|' + ENS.sections[1].id + '@annee'});
  c(!o.err.length && await o.p.evaluate(id => etat.type === 'section' && etat.id === id && etat.vue === 'annee', ENS.sections[1].id), 'page élèves : lien direct vers une section, vue année', o.err[0]); await o.ctx.close();
  o = await ouvrir(b, 'nouvelle-public.html', {viewport: {width: 1366, height: 800}}, {ancre: 'prof|' + nom});
  c(!o.err.length && await o.p.evaluate(() => etat.type !== 'prof'), 'page élèves : un lien vers un prof n’ouvre rien', o.err[0]); await o.ctx.close();

  for (const [w, h] of [[1366, 800], [390, 844]]) {
    console.log(`\n3. Page élèves / public (${w} px)`);
    o = await ouvrir(b, 'nouvelle-public.html', {viewport: {width: w, height: h}});
    c(!(await o.p.$('#hifc-porte')) && !o.err.length, 'horaires chargés sans connexion, aucune erreur JS', o.err[0]);
    c(!o.appels.some(u => /msal|v1\/config|v1\/donnees/.test(u)), 'aucune connexion ni donnée réservée demandée');
    c(await visibles(o.p) === 0, 'aucun accès admin, encodage, étudiants, attributions ni données');
    await o.p.screenshot({path: path.join(SORTIE, `public-accueil-${w}.png`)});
    // tous les écrans qu'un élève peut ouvrir : accueil, chaque section (semaine, année, parcours), fiche de chaque cours de la semaine
    const fuites = await o.p.evaluate(() => { const vus = new Set(), lire = (o) => { const t = document.body.innerText + ' ' + [...document.querySelectorAll('[title],[aria-label]')].map(e => (e.title || '') + ' ' + (e.getAttribute('aria-label') || '')).join(' '); vus.add(o + '§' + t); };
      etat.page = 'accueil'; rendre(); lire('accueil'); etat.page = 'index'; rendre(); lire('index');
      for (const s of D.sections) for (const v of ['semaine', 'annee', 'parcours']) { etat.vue = v; ouvrir('section', s.id); lire(s.id + ' ' + v); }
      for (const s of D.sections) { etat.vue = 'semaine'; ouvrir('section', s.id); const ues = [...new Set(D.seances.filter(x => x.sections.includes(s.id) && x.ue).map(x => x.ue))].slice(0, 6);
        for (const u of ues) { const se = D.seances.find(x => x.ue === u && x.sections.includes(s.id)); ouvrirFicheCours(u, s.id, se.id); lire('fiche ' + u); fermer(); } }
      try { ouvrir('prof', 'X'); } catch(e){} const refus = etat.type !== 'prof';
      return {textes: [...vus], refus}; });
    const trouves = new Set(); fuites.textes.forEach(t => contientNom(t.split('§')[1]).forEach(n => trouves.add(n + ' (' + t.split('§')[0] + ')')));
    c(trouves.size === 0, `aucun nom de prof sur ${fuites.textes.length} écrans (accueil, sections, fiches de cours)`, [...trouves].slice(0, 5).join(', '));
    c(fuites.refus, 'aucune fiche prof ouvrable');
    await o.p.evaluate(() => { etat.vue = 'semaine'; ouvrir('section', D.sections[0].id); scrollTo(0, 0); }); await o.p.waitForTimeout(300);
    await o.p.screenshot({path: path.join(SORTIE, `public-section-${w}.png`)});
    c(!o.err.length, 'aucune erreur JS', o.err[0]);
    await o.ctx.close();
  }
  // 4. « Prof absent » hachuré sur les deux pages du site (01/12/2026)
  for (const [fichier, quoi] of [['nouvelle-public.html', 'élèves'], ['nouvelle.html', 'profs']]) for (const [w, h] of [[1366, 800], [390, 844]]) {
    console.log(`\n4. Page ${quoi} : prof absent (${w} px)`);
    o = await ouvrir(b, fichier, {viewport: {width: w, height: h}});
    const r = await o.p.evaluate(({S, L, A, R}) => { etat.vue = 'semaine'; ouvrir('section', S); etat.semaine = L; rendre();
      const lire = id => { const e = document.querySelector(`[data-ix-seance="${id}"]`); return e && {cancel: e.classList.contains('cancelled'), texte: e.innerText + ' ' + (e.getAttribute('aria-label') || ''), fond: getComputedStyle(e).backgroundImage}; };
      const a = lire(A), rm = lire(R), e = document.querySelector(`[data-ix-seance="${A}"]`); if (e) e.scrollIntoView({block: 'center'});
      etat.vue = 'annee'; rendre(); const an = [...document.querySelectorAll('.yd-cours.cancelled')].length;
      etat.vue = 'semaine'; rendre(); const e2 = document.querySelector(`[data-ix-seance="${A}"]`); if (e2) e2.scrollIntoView({block: 'center'});
      return {a, rm, an}; }, {S: ESSAI.section, L: ESSAI.semaine, A: ESSAI.absent, R: ESSAI.remplace});
    const statutAttendu = fichier === 'nouvelle-public.html' ? 'Pas cours' : 'Prof absent';
    c(r.a && r.a.cancel && r.a.texte.includes(statutAttendu) && /gradient/.test(r.a.fond), 'cours sans prof : « Prof absent », hachuré', JSON.stringify(r.a));
    c(r.rm && !r.rm.cancel && !/Pas cours|Prof absent|Remplacé/.test(r.rm.texte), 'cours remplacé : affiché normalement', JSON.stringify(r.rm));
    c(r.an > 0, `vue année : ${r.an} case(s) hachurée(s)`);
    if (quoi === 'élèves') c(contientNom(r.a.texte + ' ' + r.rm.texte).length === 0, 'aucun nom de prof sur ces cours', contientNom(r.a.texte).join(', '));
    await o.p.waitForTimeout(200); await o.p.screenshot({path: path.join(SORTIE, `${quoi === 'élèves' ? 'public' : 'profs'}-absent-${w}.png`)});
    c(!o.err.length, 'aucune erreur JS', o.err[0]);
    await o.ctx.close();
  }

  // 5. Téléphone : l'écran sert à l'horaire (02/12/2026)
  for (const [fichier, quoi] of [['nouvelle-public.html', 'élèves'], ['nouvelle.html', 'profs']]) for (const [w, h] of [[360, 740], [390, 844], [430, 932]]) {
    console.log(`\n5. Page ${quoi} sur téléphone (${w} px)`);
    o = await ouvrir(b, fichier, {viewport: {width: w, height: h}});
    const r = await o.p.evaluate(async S => { const pause = t => new Promise(r => setTimeout(r, t)), out = {};
      const larg = () => document.documentElement.scrollWidth <= innerWidth + 1;
      out.tete = getComputedStyle(document.querySelector('body > header')).position !== 'sticky' && document.querySelector('body > header').offsetHeight <= 120;
      for (const v of ['semaine', 'annee', 'parcours']) { etat.vue = v; ouvrir('section', S); scrollTo(0, 0); await pause(150); out[v] = larg(); }
      etat.vue = 'semaine'; ouvrir('section', S); await pause(100);
      const cartes = [...document.querySelectorAll('.ix-day.mobile-selected .ix-event')]; out.cartes = cartes.length ? Math.max(...cartes.map(e => e.offsetHeight)) : 0;
      // 07/12/2026 : le jour testé est aujourd'hui ; un intitulé long (écrit en entier) peut prendre 3 lignes.
      // Ce qui compte : la journée tient sur un écran, et aucune carte ne dépasse 4 lignes de nom.
      out.journee = cartes.length ? Math.round(cartes[cartes.length - 1].getBoundingClientRect().bottom - cartes[0].getBoundingClientRect().top) : 0;
      out.hauteur = innerHeight;
      etat.vue = 'annee'; ouvrir('section', S); await pause(100);
      // vue-annee-jours 03/12/2026 : un jour par ligne, cours empilés, chaque case dans la largeur de l'écran avec son nom
      const cases = [...document.querySelectorAll('.yd-cours:not(.stage)')];
      out.cases = cases.length ? Math.max(...cases.map(e => e.offsetHeight)) : 0;
      out.casesLarges = cases.length > 0 && cases.every(e => e.offsetWidth >= innerWidth * 0.6 && e.getBoundingClientRect().right <= innerWidth + 1);
      out.nomsVisibles = cases.length > 0 && cases.slice(0, 20).every(e => e.querySelector('b') && e.querySelector('b').textContent.trim().length > 0);
      out.sansLegende = !document.querySelector('.st-legende');
      etat.vue = 'semaine'; rendre(); return out; }, ENS.sections.find(s => ENS.seances.filter(x => x.sections.includes(s.id)).length > 100).id);
    c(r.tete, 'barre du haut : compacte et non collée');
    c(r.semaine && r.annee && r.parcours, 'aucun défilement horizontal (Semaine, Toute l’année, Parcours)', JSON.stringify(r));
    c(r.cartes > 0 && r.cartes <= 140 && r.journee <= r.hauteur, `Semaine : cartes compactes, la journée tient sur un écran (carte la plus haute ${r.cartes} px, journée ${r.journee} px sur ${r.hauteur})`);
    c(r.cases > 0 && r.cases <= 70 && r.casesLarges && r.nomsVisibles, `Toute l’année : un cours par case (${r.cases} px), nom du cours écrit, dans la largeur de l’écran`, JSON.stringify(r));
    c(r.sansLegende, 'Toute l’année : pas de légende en bas (les noms sont dans les cases)');
    c(!o.err.length, 'aucune erreur JS', o.err[0]);
    await o.ctx.close();
  }

  await b.close();
  console.log(`\n${ok} OK, ${ko} échec(s)`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
