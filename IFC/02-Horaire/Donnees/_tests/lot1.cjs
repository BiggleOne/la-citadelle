// Tests du lot 1 (enregistrement fiable) — Edge sans interface, fichiers simulés en mémoire.
// Lancer depuis la racine du projet :  node _tests/lot1.cjs
const path = require('path'), fs = require('fs'), {pathToFileURL} = require('url'), {execSync} = require('child_process');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const racine = path.join(__dirname, '..');
const url = (f, h = '') => pathToFileURL(path.join(racine, f)).href + h;

// faux fichiers : écriture différée (délai réglable), échecs à la demande
const FAUX = `
window.fauxDossier = function(nom){
  const fichiers = {}, sous = {};
  const fichier = (n) => fichiers[n] ||= { contenu:'', t:1, delai:0, panne:false,
    kind:'file',
    async getFile(){ const f = this; return { lastModified:f.t, text: async () => f.contenu }; },
    async createWritable(){ const f = this; if (f.panne) throw new Error('disque indisponible (simulé)'); let tampon = '';
      return { async write(s){ tampon = s; }, async close(){ await new Promise(r => setTimeout(r, f.delai)); f.contenu = tampon; f.t++; } }; } };
  const d = { nom, fichiers, sous, kind:'directory',
    async getFileHandle(n){ return fichier(n); },
    async getDirectoryHandle(n){ return sous[n] ||= fauxDossier(n); },
    async isSameEntry(o){ return o === d; },
    async *entries(){ for (const [n, f] of Object.entries(fichiers)) yield [n, f]; } };
  return d;
};
window.brancher = function(){
  const prive = fauxDossier('prive'), pub = fauxDossier('public');
  const f = prive.fichiers['donnees.js'] = null; const fh = { };
  return {prive, pub};
};`;

const resultats = [];
const verif = (nom, ok, detail = '') => { resultats.push({nom, ok, detail}); console.log((ok ? '  OK   ' : '  ÉCHEC ') + nom + (detail ? ' — ' + detail : '')); };

(async () => {
  console.log('Préparation des versions livrables…');
  execSync('python _import/preparer_installation.py', {cwd: racine, stdio: 'inherit', env: {...process.env, PYTHONIOENCODING: 'utf-8'}});
  const nav = await chromium.launch({channel: 'msedge', headless: true});
  const ctx = await nav.newContext({viewport: {width: 1440, height: 1000}, timezoneId: 'Europe/Brussels'});
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
  try {
    await page.goto(url('app/index.html')); await page.addScriptTag({content: FAUX});
    const prepa = `(() => { const prive = fauxDossier('prive'), pub = fauxDossier('public');
      return prive.getFileHandle('donnees.js').then(async fh => { fh.contenu = 'window.DONNEES = ' + JSON.stringify(D) + ';';
        Object.assign(ENR, {dossier:prive, fichier:fh, derniere:fh.t, public:null, etat:'ok', erreur:'', bloque:false, version:0, ecrite:0, chaine:Promise.resolve(true), pubEtat:'aucune', sauvegardeA:0});
        etat.admin = true; etat.encodage = true; window.P = {prive, pub, fh}; rendre(); }); })()`;

    // 1. deux modifications rapprochées, la première écriture étant lente : la dernière doit gagner
    await page.evaluate(prepa);
    const r1 = await page.evaluate(async () => {
      P.fh.delai = 400;
      D.sections[0].nom = 'PREMIERE'; const a = enregistrer('test 1');
      await new Promise(r => setTimeout(r, 50));
      P.fh.delai = 0; D.sections[0].nom = 'SECONDE'; const b = enregistrer('test 2');
      await Promise.all([a, b]);
      const disque = JSON.parse(P.fh.contenu.replace('window.DONNEES = ', '').replace(/;\s*$/, ''));
      return {disque: disque.sections[0].nom, etat: ENR.etat, indicateur: document.querySelector('#etatEnreg').textContent};
    });
    verif('A02 — deux enregistrements rapprochés : la dernière modification est sur le disque', r1.disque === 'SECONDE', `disque = ${r1.disque}`);
    verif('A02 — état final « Enregistré »', r1.etat === 'ok' && r1.indicateur.startsWith('✓ Enregistré'), r1.indicateur);

    // 2. panne d'écriture : l'indicateur ne doit jamais dire « Enregistré », puis réessai réussi
    await page.evaluate(prepa);
    const r2 = await page.evaluate(async () => {
      ENR.heure = '10:00'; P.fh.panne = true;
      const ok = await enregistrer('test panne');
      const pendant = {ok, etat: ENR.etat, indicateur: document.querySelector('#etatEnreg').textContent, bandeau: document.querySelector('#bandeau').textContent, boutons: [...document.querySelectorAll('#bandeau button')].map(b => b.textContent)};
      P.fh.panne = false; const ok2 = await reessayer();
      return {pendant, apres: {ok: ok2, etat: ENR.etat, indicateur: document.querySelector('#etatEnreg').textContent}};
    });
    verif('A03 — panne : enregistrer() renvoie « non enregistré »', r2.pendant.ok === false);
    verif('A03 — panne : l’indicateur affiche « Non enregistré », pas l’ancienne heure', r2.pendant.indicateur.includes('Non enregistré') && !r2.pendant.indicateur.includes('10:00'), r2.pendant.indicateur);
    verif('A03 — panne : bandeau rouge avec Réessayer et copie de secours', r2.pendant.bandeau.includes('PAS enregistrées') && r2.pendant.boutons.some(b => b.includes('Réessayer')) && r2.pendant.boutons.some(b => b.includes('secours')));
    verif('A03 — réessai après panne : enregistré', r2.apres.ok === true && r2.apres.etat === 'ok', r2.apres.indicateur);

    // 3. modification du fichier par ailleurs : blocage, pas d'écrasement
    await page.evaluate(prepa);
    const r3 = await page.evaluate(async () => {
      P.fh.contenu = 'window.DONNEES = {"autre":true};'; P.fh.t += 5;
      const ok = await enregistrer('test externe');
      return {ok, bloque: ENR.bloque, disque: P.fh.contenu};
    });
    verif('A02 — fichier modifié ailleurs : écriture refusée, rien d’écrasé', r3.ok === false && r3.bloque && r3.disque.includes('"autre":true'));

    // 4. copie publique en panne : l'original est enregistré, l'échec public reste affiché, puis se rétablit
    await page.evaluate(prepa);
    const r4 = await page.evaluate(async () => {
      const pf = await P.pub.getFileHandle('donnees.js'); pf.panne = true; ENR.public = P.pub;
      const ok = await enregistrer('test public');
      const pendant = {ok, etat: ENR.etat, pub: ENR.pubEtat, bandeau: document.querySelector('#bandeau').textContent, relie: !!ENR.public};
      await enregistrer('test public 2');
      const toujours = ENR.pubEtat;
      pf.panne = false; await enregistrer('test public 3');
      const copie = JSON.parse(pf.contenu.replace('window.DONNEES = ', '').replace(/;\s*$/, ''));
      return {pendant, toujours, final: ENR.pubEtat, copie: {publique: copie.publique, journal: 'journal' in copie, parametres: 'parametres' in copie, suspens: 'suspens' in copie, dispo: copie.profs.some(p => 'dispo' in p)}};
    });
    verif('A14 — copie publique en panne : l’original est quand même enregistré', r4.pendant.ok === true && r4.pendant.etat === 'ok');
    verif('A14 — échec de publication visible et persistant', r4.pendant.pub === 'echec' && r4.pendant.bandeau.includes('copie publique') && r4.toujours === 'echec' && r4.pendant.relie);
    verif('A14 — publication rétablie au prochain enregistrement', r4.final === 'ok');
    verif('Copie publique allégée (ni journal, mot de passe, suspens, disponibilités)', r4.copie.publique && !r4.copie.journal && !r4.copie.parametres && !r4.copie.suspens && !r4.copie.dispo, JSON.stringify(r4.copie));

    // 5. sauvegardes : noms uniques, même dans la même seconde
    await page.evaluate(prepa);
    const r5 = await page.evaluate(async () => {
      await enregistrer('s1'); ENR.sauvegardeA = 0; await enregistrer('s2');
      return Object.keys((await P.prive.getDirectoryHandle('sauvegardes')).fichiers);
    });
    verif('A14 — deux sauvegardes rapprochées ont des noms différents', r5.length === 2 && r5[0] !== r5[1], r5.join(', '));

    // 6. versions livrables : plus d'accès de test
    await page.goto(url('_installation/Public/index.html', '#donnees@test-admin'));
    const r6 = await page.evaluate(() => ({admin: etat.admin, page: etat.page, public: PUBLIC}));
    verif('A05 — version publique : « @test-admin » n’ouvre pas le mode admin', r6.admin === false && r6.page !== 'donnees' && r6.public, JSON.stringify(r6));
    await page.goto(url('_installation/Public/index.html', '#test-ajout')); await page.waitForTimeout(200);
    const r7 = await page.evaluate(() => ({encodage: etat.encodage, fenetre: document.querySelector('#voile').classList.contains('vu')}));
    verif('A05 — version publique : « test-ajout » n’ouvre pas l’encodage', !r7.encodage && !r7.fenetre, JSON.stringify(r7));
    await page.goto(url('_installation/Prive/index.html', '#donnees@test-admin'));
    const r8 = await page.evaluate(() => ({admin: etat.admin}));
    verif('A05 — version privée livrable : pas de raccourci admin non plus', r8.admin === false);
    const livrable = fs.readFileSync(path.join(racine, '_installation/Public/index.html'), 'utf8');
    verif('A05 — aucun marqueur de test dans le fichier livré', !/test-admin|test-ajout|\/\*TEST\*\//.test(livrable));

    // 7. version publique : aucun point d'entrée de modification
    await page.goto(url('_installation/Public/index.html'));
    const r9 = await page.evaluate(() => { ouvrirAjout(null, null); ouvrirFiche('profs', ''); demanderMdp();
      return {fenetre: document.querySelector('#voile').classList.contains('vu'), admin: getComputedStyle(document.querySelector('#bAdmin')).display}; });
    verif('Version publique : ajout, fiche et mot de passe inaccessibles', !r9.fenetre && r9.admin === 'none', JSON.stringify(r9));

    verif('Aucune erreur JavaScript pendant les tests', erreurs.length === 0, erreurs.join(' | '));
  } catch (e) { verif('Exécution des tests', false, e.stack); }
  finally { await nav.close(); }
  const ko = resultats.filter(r => !r.ok).length;
  fs.writeFileSync(path.join(__dirname, 'resultats-lot1.json'), JSON.stringify({date: new Date().toISOString(), resultats}, null, 2));
  console.log(`\n${resultats.length - ko} / ${resultats.length} tests réussis`);
  process.exit(ko ? 1 : 0);
})();
