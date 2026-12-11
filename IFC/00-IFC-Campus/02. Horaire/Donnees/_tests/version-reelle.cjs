// Test de la version réelle (sans simulation) : le vrai code d'enregistrement du moteur écrit dans de vrais dossiers.
// Seule la fenêtre « choisir un dossier » est remplacée : elle rend un dossier privé du navigateur (OPFS) rempli avec
// les données du dossier d'essai. Tout le reste (écriture, copie publique, sauvegardes, conflit, mémoire du dossier)
// est le code qui tournera sur T:.
// node _tests/version-reelle.cjs <dossier d'essai contenant Prive/ et Public/>
const path = require('path'), fs = require('fs'), http = require('http');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const racine = path.resolve(process.argv[2]);
let ok = 0, ko = 0;
const c = (vrai, texte) => { console.log((vrai ? '  OK     ' : '  ÉCHEC  ') + texte); vrai ? ok++ : ko++; };
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8'};
const serveur = http.createServer((q, r) => {
  const f = path.join(racine, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store'}); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(ok => serveur.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const b = await chromium.launch({channel: 'chrome', headless: true});
  const ctx = await b.newContext({viewport: {width: 1366, height: 800}});
  await ctx.route(u => !u.href.startsWith(base), r => r.abort());
  await ctx.addInitScript(() => {
    try { sessionStorage.setItem('horaires-admin', '1'); } catch(e){}
    window.__choix = 0;
    window.showDirectoryPicker = async o => { window.__choix++; const r = await navigator.storage.getDirectory(); return r.getDirectoryHandle(o && o.id === 'horaires-ifc-public' ? 'Public' : 'Prive', {create: true}); };
    // les fenêtres « Dossier des données » / « Copie publique » : on clique « Continuer » comme l'utilisateur
    new MutationObserver(() => { const b = document.getElementById('cOui'); if (b) b.click(); }).observe(document, {childList: true, subtree: true});
  });
  const p = await ctx.newPage(); const erreurs = []; p.on('pageerror', e => erreurs.push(e.message));
  const lire = (dossier, nom) => p.evaluate(async ([d, n]) => { const r = await navigator.storage.getDirectory(); const h = await (await r.getDirectoryHandle(d)).getFileHandle(n); return (await h.getFile()).text(); }, [dossier, nom]);

  // dossiers d'essai : copie exacte des données Prive et Public
  await p.goto(base + '/Prive/index.html'); await p.waitForTimeout(500);
  await p.evaluate(async () => { const r = await navigator.storage.getDirectory();
    for (const d of ['Prive', 'Public']) { try { await r.removeEntry(d, {recursive: true}); } catch(e){}
      const h = await r.getDirectoryHandle(d, {create: true}); const t = await (await fetch('/' + d + '/donnees.js')).text();
      const w = await (await h.getFileHandle('donnees.js', {create: true})).createWritable(); await w.write(t); await w.close(); } });
  await p.reload(); await p.waitForTimeout(800);
  console.log('1. Ouverture (dossier privé, admin)');
  c(!erreurs.length, 'aucune erreur JS au chargement' + (erreurs.length ? ' : ' + erreurs[0] : ''));
  c(await p.evaluate(() => etat.admin && !PUBLIC), 'session admin reprise avec la clé de la version en service (horaires-admin)');
  c(await p.evaluate(() => !document.body.textContent.includes('MAQUETTE') && !document.body.textContent.includes('Essai en mémoire')), 'aucune mention de maquette ou d’essai en mémoire');

  console.log('2. Passage en mode encodage');
  const act = await p.evaluate(() => activerEncodage()); await p.waitForTimeout(600);
  c(act === true && await p.evaluate(() => etat.encodage), 'mode encodage activé');
  c(await p.evaluate(() => window.__choix) === 2, 'deux dossiers demandés : privé puis public');
  c(await p.evaluate(() => ENR.public && ENR.pubEtat === 'ok'), 'copie publique reliée et écrite');
  const pub0 = await lire('Public', 'donnees.js');
  c(pub0.includes('"publique":true') && !pub0.includes('"journal"'), 'copie publique sans journal, marquée publique');
  const bandeau = await p.evaluate(() => { const el = document.querySelector('#bandeau'); return {vu: getComputedStyle(el).display !== 'none', t: el.textContent}; });
  c(bandeau.vu && bandeau.t.includes('Mode encodage'), 'bandeau « Mode encodage » visible');

  console.log('3. Une modification est vraiment enregistrée');
  const res = await p.evaluate(async () => { const s = D.seances.find(x => x.ue); s.note = '__essai_robot__'; const r = await enregistrer('Essai du robot'); return r; });
  const priv = await lire('Prive', 'donnees.js'), pub = await lire('Public', 'donnees.js');
  c(res === true && priv.includes('__essai_robot__') && priv.includes('Essai du robot'), 'donnees.js (privé) contient la modification et la ligne du journal');
  c(!pub.includes('__essai_robot__') && pub !== pub0, 'copie publique mise à jour, sans la note');
  const sauv = await p.evaluate(async () => { const r = await navigator.storage.getDirectory(); const s = await (await r.getDirectoryHandle('Prive')).getDirectoryHandle('sauvegardes'); let n = 0; for await (const x of s.keys()) n++; return n; });
  c(sauv === 1, `copie de sécurité créée dans sauvegardes (${sauv})`);
  await p.evaluate(() => ixToggleTools(true));
  const pied = await p.evaluate(() => document.querySelector('.ix-menu-status')?.textContent || '');
  c(/Enregistré à/.test(pied) && pied.includes('copie publique à jour'), `pied du menu : « ${pied} »`);
  await p.evaluate(() => ixToggleTools(false));

  console.log('4. Conflit : donnees.js modifié ailleurs pendant l’encodage');
  await p.evaluate(async () => { const r = await navigator.storage.getDirectory(); const h = await (await r.getDirectoryHandle('Prive')).getFileHandle('donnees.js');
    const t = await (await h.getFile()).text(); await new Promise(ok => setTimeout(ok, 50)); const w = await h.createWritable(); await w.write(t); await w.close(); });
  const res2 = await p.evaluate(() => { D.seances.find(x => x.ue).note = '__second__'; return enregistrer('Second essai'); });
  const priv2 = await lire('Prive', 'donnees.js');
  c(res2 === false && !priv2.includes('__second__'), 'l’écriture est refusée : rien n’est écrasé');
  const rouge = await p.evaluate(() => { const el = document.querySelector('#bandeau'); return {vu: getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0, cl: el.className, t: el.textContent, fond: getComputedStyle(el).backgroundColor}; });
  c(rouge.vu && rouge.cl.includes('erreur') && rouge.t.includes('PAS enregistrées'), 'bandeau rouge visible : « modifications PAS enregistrées »');
  c(rouge.t.includes('copie de secours'), 'bouton « Télécharger une copie de secours » proposé');
  await p.evaluate(() => ixToggleTools(true));
  c((await p.evaluate(() => document.querySelector('.ix-menu-status')?.textContent || '')).includes('Non enregistré'), 'pied du menu : « Non enregistré »');

  console.log('5. Le lendemain : le dossier est retenu');
  await p.reload(); await p.waitForTimeout(800);
  // la page relit le donnees.js du serveur : on remet le même contenu dans le dossier (comme sur T:, où c'est le même fichier)
  await p.evaluate(async () => { window.__choix = 0; const r = await navigator.storage.getDirectory(); const t = await (await fetch('/Prive/donnees.js')).text();
    const w = await (await (await r.getDirectoryHandle('Prive')).getFileHandle('donnees.js')).createWritable(); await w.write(t); await w.close(); });
  const act2 = await p.evaluate(() => activerEncodage()); await p.waitForTimeout(600);
  c(act2 === true && await p.evaluate(() => window.__choix) === 0, 'mode encodage sans redemander les dossiers');

  console.log('6. Dossier public (staff)');
  const p2 = await ctx.newPage(); const err2 = []; p2.on('pageerror', e => err2.push(e.message));
  await p2.goto(base + '/Public/index.html'); await p2.waitForTimeout(800);
  c(!err2.length && await p2.evaluate(() => PUBLIC), 'page publique ouverte sans erreur, en lecture seule');
  c(await p2.evaluate(async () => (await activerEncodage()) === false && !etat.encodage), 'encodage impossible depuis le dossier public');

  await b.close(); serveur.close();
  console.log(`\n${ok} OK, ${ko} échec(s)`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); serveur.close(); process.exit(1); });
