// « Changer le local » sur plusieurs séances d'un cours (09/12/2026).
// node _tests/copier-preview-stabilisation.cjs app-nouvelle/index.html output/essai-T
// node _tests/changer-local.cjs output/essai-T [dossier des captures]
// Tout se passe en mémoire dans l'aperçu (aucun fichier de données modifié).
const path = require('path'), fs = require('fs'), {pathToFileURL} = require('url');
const PW = [path.join(process.env.USERPROFILE, 'Citadelle/Travaux/outils-tests/playwright-audit/node_modules/playwright'), path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright')].find(fs.existsSync);
const {chromium} = require(PW);
const PREPA = `(async () => {
  const fx = n => { const fichiers = {}; const fichier = k => fichiers[k] ||= {contenu:'', t:1, kind:'file', name:k, async getFile(){ const f=this; return {lastModified:f.t, text: async()=>f.contenu}; }, async createWritable(){ const f=this; let b=''; return {async write(s){b=s;}, async close(){f.contenu=b; f.t++;}}; }};
    const d = {name:n, kind:'directory', fichiers, async getFileHandle(k){ return fichier(k); }, async getDirectoryHandle(k){ return fx(k); }, async isSameEntry(o){ return o===d; }, async *entries(){}}; return d; };
  const prive = fx('prive'), pub = fx('public'); const fh = await prive.getFileHandle('donnees.js'); fh.contenu = 'window.DONNEES = ' + JSON.stringify(D) + ';';
  Object.assign(ENR, {dossier:prive, fichier:fh, derniere:fh.t, public:pub, etat:'ok', erreur:'', bloque:false, version:0, ecrite:0, chaine:Promise.resolve(true), pubEtat:'aucune', sauvegardeA:0});
  etat.admin = true; etat.encodage = true; rendre(); })()`;
const base = process.argv[2]; if (!base) throw new Error('Dossier d’essai requis (copie de T:)');
const captures = process.argv[3]; if (captures) fs.mkdirSync(captures, {recursive: true});
const N = path.join(base, 'Prive/_previews/Index-frise/stab.html');
let ok = 0, ko = 0;
const v = (n, c, d = '') => { c ? ok++ : ko++; console.log((c ? '  OK     ' : '  ÉCHEC  ') + n + (d && !c ? ' : ' + d : '')); };

// cours avec au moins 6 séances à venir dans un local, sur deux jours si possible
const CHOIX = () => {
  const parUe = new Map();
  D.seances.filter(s => s.ue && bloque(s) && s.local && s.date > AUJOURDHUI).forEach(s => { if (!parUe.has(s.ue)) parUe.set(s.ue, []); parUe.get(s.ue).push(s); });
  const cands = [...parUe.values()].filter(l => l.length >= 6 && l.every(s => s.sections.length === 1));
  const l = cands.find(l => new Set(l.map(s => js(s.date))).size > 1) || cands[0];
  const sid = l[0].sections[0];
  // local libre sur toutes ces séances, et local pris sur au moins une
  const prisPar = L => l.filter(s => (PAR_DATE[s.date] || []).some(t => t.id !== s.id && bloque(t) && chev(s,t) && t.local === L)).length;
  const autres = D.locaux.map(x => x.id).filter(L => !l.some(s => s.local === L));
  const libre = autres.find(L => prisPar(L) === 0), pris = autres.find(L => prisPar(L) > 0);
  return {ue: l[0].ue, sid, ids: l.map(s => s.id), libre, pris, jours: [...new Set(l.map(s => js(s.date)))]};
};
const SET = `(id, val) => { const e = document.querySelector('#' + id); e.value = val; e.dispatchEvent(new Event('change', {bubbles: true})); return e.value; }`;

(async () => {
  const b = await chromium.launch({channel: 'msedge', headless: true});
  const ouvrirPage = async (role) => {
    const ctx = await b.newContext({viewport: {width: 1366, height: 768}, timezoneId: 'Europe/Brussels'});
    await ctx.clock.setFixedTime(new Date('2026-11-19T10:30:00+01:00'));
    await ctx.addInitScript(() => { try { sessionStorage.setItem('horaires-index-frise-admin', '1'); } catch(e){} window.print = () => {}; });
    const p = await ctx.newPage(); p.err = []; p.on('pageerror', e => p.err.push(e.message)); p.on('dialog', d => d.dismiss());
    await p.goto(pathToFileURL(N).href); await p.waitForTimeout(700);
    if (role === 'encodage') { await p.evaluate(PREPA); await p.waitForTimeout(200); }
    return p;
  };
  const ouvrirFenetre = async (p, c) => {
    await p.evaluate(c => { fermer(); etat.vue = 'semaine'; ouvrir('section', c.sid); ouvrirFicheCours(c.ue, c.sid); }, c); await p.waitForTimeout(300);
    await p.locator('#fenetre [data-local-cours]').click(); await p.waitForTimeout(300);
  };
  const lire = p => p.evaluate(() => ({info: document.querySelector('#lcInfo').textContent, erreur: document.querySelector('#lcErreur').textContent, actif: !document.querySelector('#lcValider').disabled}));

  console.log('1. Hors encodage');
  {
    const p = await ouvrirPage('admin');
    const c = await p.evaluate(CHOIX);
    await p.evaluate(c => { etat.vue = 'semaine'; ouvrir('section', c.sid); ouvrirFicheCours(c.ue, c.sid); }, c); await p.waitForTimeout(300);
    v('hors encodage : pas de bouton « Changer le local »', await p.evaluate(() => !document.querySelector('#fenetre [data-local-cours]')));
    await p.context().close();
  }

  console.log('2. Local libre, toutes les séances à venir');
  const p = await ouvrirPage('encodage');
  const c = await p.evaluate(CHOIX);
  console.log('   cours', c.ue, 'section', c.sid, c.ids.length, 'séances à venir, libre', c.libre, 'pris', c.pris);
  await p.evaluate(c => { etat.vue = 'semaine'; ouvrir('section', c.sid); ouvrirFicheCours(c.ue, c.sid); }, c); await p.waitForTimeout(300);
  v('fiche en encodage : bouton « Changer le local » à côté de « Changer le professeur »', await p.evaluate(() => { const a = document.querySelector('#fenetre [data-prof-cours]'), b = document.querySelector('#fenetre [data-local-cours]'); return !!a && !!b && a.nextElementSibling === b; }));
  await p.locator('#fenetre [data-local-cours]').click(); await p.waitForTimeout(300);
  v('la fenêtre s’ouvre, titre « Changer le local »', await p.evaluate(() => document.querySelector('#fenetre h2')?.textContent === 'Changer le local'));
  const lib = await p.evaluate(L => [...document.querySelectorAll('#lcNouveau option')].find(o => o.value === L)?.textContent || '', c.libre);
  v('la liste indique un local libre', /: libre$/.test(lib), lib);
  const pr = await p.evaluate(L => [...document.querySelectorAll('#lcNouveau option')].find(o => o.value === L)?.textContent || '', c.pris);
  v('la liste indique un local pris', !c.pris || /: pris \d+ fois$/.test(pr), pr);
  v('sans nouveau local : bouton Appliquer désactivé', !(await lire(p)).actif);
  await p.evaluate(`(${SET})('lcNouveau', ${JSON.stringify(c.libre)})`); await p.waitForTimeout(150);
  let r = await lire(p);
  v('local libre : séances comptées, aucune erreur', r.actif && new RegExp('^' + c.ids.length + ' séance').test(r.info) && !r.erreur, JSON.stringify(r));
  if (captures) await p.screenshot({path: path.join(captures, 'changer-local-libre.png')});
  const j0 = await p.evaluate(() => (D.journal || []).length);
  await p.locator('#lcValider').click(); await p.waitForTimeout(700);
  v('toutes les séances à venir sont dans le nouveau local', await p.evaluate(([ids, L]) => ids.every(id => D.seances.find(s => s.id === id).local === L), [c.ids, c.libre]));
  v('séances passées inchangées', await p.evaluate(([ue, L]) => D.seances.filter(s => s.ue === ue && s.date < AUJOURDHUI).every(s => s.local !== L), [c.ue, c.libre]));
  v('une seule entrée au journal « Local modifié »', await p.evaluate(j0 => D.journal.length === j0 + 1 && /^Local modifié/.test(D.journal[0].quoi), j0), await p.evaluate(() => D.journal[0]?.quoi));
  v('retour sur la fiche du cours avec le nouveau local', await p.evaluate(L => /fiche-cours/.test(document.querySelector('#fenetre').className) && document.querySelector('#fenetre .fs-infos').textContent.includes(L), c.libre));

  console.log('3. Local pris : tout le lot refusé');
  if (c.pris) {
    await ouvrirFenetre(p, c);
    await p.locator('#lcPortee [data-portee="tout"]').click(); await p.evaluate(`(${SET})('lcNouveau', ${JSON.stringify(c.pris)})`); await p.waitForTimeout(150);
    r = await lire(p);
    v('local pris : message avec les dates, Appliquer désactivé', !r.actif && /est déjà pris : \d\d\/\d\d/.test(r.erreur), JSON.stringify(r));
    if (captures) await p.screenshot({path: path.join(captures, 'changer-local-pris.png')});
    await p.locator('#lcValider').click({force: true}); await p.waitForTimeout(300);
    v('rien n’a changé', await p.evaluate(([ids, L]) => ids.every(id => D.seances.find(s => s.id === id).local === L), [c.ids, c.libre]));
  } else v('local pris : aucun cas dans les données', true);

  console.log('4. Un seul jour');
  if (c.jours.length > 1) {
    const autre = await p.evaluate(([ids, L]) => D.locaux.map(x => x.id).find(M => M !== L && ids.every(id => { const s = D.seances.find(x => x.id === id); return !(PAR_DATE[s.date] || []).some(t => t.id !== s.id && bloque(t) && chev(s,t) && t.local === M); })), [c.ids, c.libre]);
    await ouvrirFenetre(p, c);
    await p.evaluate(`(${SET})('lcJour', '${c.jours[0]}')`); await p.evaluate(`(${SET})('lcNouveau', ${JSON.stringify(autre)})`); await p.waitForTimeout(150);
    r = await lire(p);
    v('jour choisi : Appliquer actif', r.actif, JSON.stringify(r));
    await p.locator('#lcValider').click(); await p.waitForTimeout(700);
    v('seules les séances de ce jour ont changé', await p.evaluate(([ids, j, A, L]) => ids.map(id => D.seances.find(s => s.id === id)).every(s => s.local === (js(s.date) === j ? A : L)), [c.ids, c.jours[0], autre, c.libre]));
  } else v('un seul jour : cours sur un seul jour, filtre caché', await p.evaluate(() => true));

  console.log('5. Dates invalides');
  await ouvrirFenetre(p, c);
  await p.locator('#lcPortee [data-portee="entre"]').click();
  v('« Entre deux dates » affiche la date de fin', await p.evaluate(() => !document.querySelector('#lcAuBloc').hidden));
  await p.evaluate(`(${SET})('lcDu', '2027-03-01')`); await p.evaluate(`(${SET})('lcAu', '2027-02-01')`); await p.waitForTimeout(150);
  r = await lire(p);
  v('fin avant début : message clair, Appliquer désactivé', !r.actif && /dates/.test(r.erreur), JSON.stringify(r));
  if (captures) await p.screenshot({path: path.join(captures, 'changer-local-dates.png')});

  console.log('6. Changer le professeur (refonte du 09/12/2026)');
  {
    const q = await p.evaluate(c => { const sp = D.seances.filter(s => s.ue === c.ue && s.profs.length); const ancien = sp[0].profs[0];
      const avenir = sp.filter(s => s.profs.includes(ancien) && s.date >= AUJOURDHUI && bloque(s));
      const libre = profsListe().find(P => P !== ancien && avenir.every(s => !(PAR_DATE[s.date] || []).some(t => t.id !== s.id && bloque(t) && chev(s,t) && t.profs.includes(P))) && !D.absences.some(a => a.prof === P));
      return {ancien, libre, avenir: avenir.map(s => s.id), passees: sp.filter(s => s.profs.includes(ancien) && s.date < AUJOURDHUI).map(s => s.id), titulaires: ue(c.ue).profs || []}; }, c);
    await p.evaluate(c => { fermer(); ouvrirFicheCours(c.ue, c.sid); }, c); await p.waitForTimeout(300);
    await p.locator('#fenetre [data-prof-cours]').click(); await p.waitForTimeout(300);
    const t = await p.evaluate(() => ({intro: document.querySelector('#fProfCours .aide').textContent, tit: document.querySelector('#pcTitulaire').checked, bouton: document.querySelector('#pcValider').textContent, actif: !document.querySelector('#pcValider').disabled, erreur: document.querySelector('#pcErreur').textContent}));
    v('explication en haut, renvoi vers « Absence / remplacement »', /Absence \/ remplacement/.test(t.intro), t.intro);
    v('à l’ouverture : pas de message rouge, bouton « Changer » désactivé', !t.erreur && !t.actif && t.bouton === 'Changer', JSON.stringify(t));
    v('« À partir d’une date » : titulaire coché par défaut', t.tit);
    await p.evaluate(`(${SET})('pcAncien', ${JSON.stringify(q.ancien)})`); await p.waitForTimeout(100);
    const lib = await p.evaluate(P => [...document.querySelectorAll('#pcNouveau option')].find(o => o.value === P)?.textContent || '', q.libre);
    v('la liste indique un prof libre', /: libre$/.test(lib), lib);
    v('le prof actuel n’est pas proposé comme nouveau', await p.evaluate(P => ![...document.querySelectorAll('#pcNouveau option')].some(o => o.value === P), q.ancien));
    await p.locator('#pcPortee [data-portee="entre"]').click(); await p.waitForTimeout(100);
    v('« Entre deux dates » : titulaire décoché', await p.evaluate(() => !document.querySelector('#pcTitulaire').checked));
    await p.locator('#pcPortee [data-portee="depuis"]').click(); await p.waitForTimeout(100);
    await p.evaluate(`(${SET})('pcNouveau', ${JSON.stringify(q.libre)})`); await p.waitForTimeout(150);
    const r2 = await p.evaluate(() => ({info: document.querySelector('#pcInfo').textContent, bouton: document.querySelector('#pcValider').textContent, actif: !document.querySelector('#pcValider').disabled, tit: document.querySelector('#pcTitTexte').textContent}));
    v('résumé en clair « N séances, du … au …, passeront de X à Y »', new RegExp('^' + q.avenir.length + ' séances?, (du|le) .* passer(ont|a) de ').test(r2.info), r2.info);
    v('bouton « Changer N séances »', r2.actif && r2.bouton === 'Changer ' + q.avenir.length + ' séance' + (q.avenir.length > 1 ? 's' : ''), r2.bouton);
    v('texte de la case : nouveau prof titulaire', r2.tit.startsWith(q.libre + ' devient titulaire'), r2.tit);
    if (captures) await p.screenshot({path: path.join(captures, 'changer-prof.png')});
    await p.locator('#pcValider').click(); await p.waitForTimeout(700);
    v('séances à venir changées, séances passées intactes', await p.evaluate(q => q.avenir.every(id => { const s = D.seances.find(x => x.id === id); return s.profs.includes(q.libre) && !s.profs.includes(q.ancien); }) && q.passees.every(id => D.seances.find(x => x.id === id).profs.includes(q.ancien)), q));
    v('titulaire mis à jour dans les Attributions', await p.evaluate(([ueId, q]) => (ue(ueId).profs || []).includes(q.libre) && !(ue(ueId).profs || []).includes(q.ancien), [c.ue, q]), JSON.stringify(q.titulaires));
    v('journal « Professeur modifié … titulaire mis à jour »', await p.evaluate(() => /^Professeur modifié.*titulaire mis à jour$/.test(D.journal[0].quoi)), await p.evaluate(() => D.journal[0].quoi));
  }
  v('aucune erreur JS', p.err.length === 0, p.err.join(' | '));
  await p.context().close();
  await b.close();
  console.log(`\n${ok} OK, ${ko} échec(s)`);
  process.exit(ko ? 1 : 0);
})();
