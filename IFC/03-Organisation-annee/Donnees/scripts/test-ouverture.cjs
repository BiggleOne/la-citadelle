// Essai de l'ouverture du dossier, sur une copie (dossiers du navigateur, rien n'est écrit sur T:).
// node test-ouverture.cjs <dossier contenant une copie de « 03. Organisation de l'année » (Suivi IFC.html, assets, Ephemerides.xlsx, suivi.json)>
const path = require('path'), fs = require('fs'), http = require('http');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const racine = path.resolve(process.argv[2]), NOM = "03. Organisation de l'année";
let ok = 0, ko = 0; const c = (v, t) => { console.log((v ? '  OK     ' : '  ÉCHEC  ') + t); v ? ok++ : ko++; };
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8'};
const serveur = http.createServer((q, r) => {
  const f = path.join(racine, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store'}); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(ok => serveur.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${serveur.address().port}`, page = base + '/' + encodeURIComponent(NOM) + '/' + encodeURIComponent('Suivi IFC.html');
  const b = await chromium.launch({channel: 'chrome', headless: true});
  const ctx = await b.newContext({viewport: {width: 1366, height: 800}});
  await ctx.route(u => !u.href.startsWith(base), r => r.abort());
  await ctx.addInitScript(() => {
    window.showDirectoryPicker = async () => { const r = await navigator.storage.getDirectory();
      const l = JSON.parse(localStorage.getItem('reponses') || '[]'); const n = l.shift(); localStorage.setItem('reponses', JSON.stringify(l));
      localStorage.setItem('choix', +(localStorage.getItem('choix') || 0) + 1);
      if (n === '__annuler') throw new DOMException('The user aborted a request.', 'AbortError');
      let h = r; for (const x of (n || "03. Organisation de l'année").split('/')) h = await h.getDirectoryHandle(x, {create: true}); return h; };
    if (localStorage.getItem('bloquer') === '1') { const P = FileSystemHandle.prototype; P.queryPermission = async () => 'prompt'; P.requestPermission = () => new Promise(() => {}); }
  });
  const p = await ctx.newPage(); const erreurs = []; p.on('pageerror', e => erreurs.push(e.message));
  await p.goto(page); await p.waitForTimeout(500);
  await p.evaluate(async NOM => { const r = await navigator.storage.getDirectory();
    for (const d of [NOM, 'Copie Bureau', 'Autre']) { try { await r.removeEntry(d, {recursive: true}); } catch(e){} }
    const ecrire = async (d, n, buf) => { const h = await r.getDirectoryHandle(d, {create: true}); const w = await (await h.getFileHandle(n, {create: true})).createWritable(); await w.write(buf); await w.close(); };
    const x = await (await fetch('/' + encodeURIComponent(NOM) + '/Ephemerides.xlsx')).arrayBuffer(), j = await (await fetch('/' + encodeURIComponent(NOM) + '/suivi.json')).text();
    await ecrire(NOM, 'Ephemerides.xlsx', x); await ecrire(NOM, 'suivi.json', j);
    await ecrire('Copie Bureau', 'Ephemerides.xlsx', x); await ecrire('Copie Bureau', 'suivi.json', j);
    await ecrire('Autre', 'Ephemerides.xlsx', x);
    const sous = await (await r.getDirectoryHandle('Autre')).getDirectoryHandle(NOM, {create: true});
    const w = await (await sous.getFileHandle('Ephemerides.xlsx', {create: true})).createWritable(); await w.write(x); await w.close(); }, NOM);
  const reg = (l, bloquer) => p.evaluate(([l, bl]) => { localStorage.setItem('reponses', JSON.stringify(l)); localStorage.setItem('choix', 0); localStorage.setItem('bloquer', bl ? '1' : ''); }, [l, bloquer]);
  const etat = () => p.evaluate(() => ({ouvert: !document.getElementById('shell').hidden, err: document.getElementById('err').textContent, bouton: document.getElementById('btnOpen').textContent,
    autre: !document.getElementById('btnAutre').hidden, choix: +localStorage.getItem('choix')}));
  const ouvrir = async (attente = 2500) => { await p.click('#btnOpen'); await p.waitForTimeout(attente); return etat(); };
  await p.reload(); await p.waitForTimeout(600);

  console.log('1. Première ouverture, bon dossier');
  await reg([]); let e = await ouvrir();
  c(e.ouvert && !e.err && !erreurs.length, 'suivi ouvert' + (e.err ? ' : ' + e.err : '') + (erreurs.length ? ' / JS : ' + erreurs[0] : ''));
  const lu = await p.evaluate(() => ({sub: document.getElementById('sub').textContent, sync: document.getElementById('sync').textContent, toast: (document.querySelector('.toast')||{}).textContent || ''}));
  c(lu.sub.includes('UE'), 'données lues : ' + JSON.stringify(lu));

  console.log('2. Dossier retenu, autorisation déjà acquise');
  await reg([]); await p.reload(); await p.waitForTimeout(600);
  e = await etat(); c(e.bouton.includes('Reprendre') && e.autre, `accueil : « ${e.bouton} » + « Choisir un autre dossier »`);
  e = await ouvrir(); c(e.ouvert && e.choix === 0, 'reprise directe, sans redemander le dossier');

  console.log('3. Dossier retenu, le navigateur attend l’autorisation sans répondre');
  await reg([], true); await p.reload(); await p.waitForTimeout(600);
  await p.click('#btnOpen'); await p.waitForTimeout(300);
  c((await etat()).bouton === 'Ouverture…', 'bouton « Ouverture… » dès le clic');
  await p.waitForTimeout(6500); e = await etat();
  c(!e.ouvert && e.err.includes('attend votre accord') && e.err.includes('Autoriser à chaque visite'), 'après 6 s, explication : ' + e.err.slice(0, 90));
  await p.screenshot({path: path.join(racine, 'suivi-attente.png')});
  await reg([], false); await p.click('#btnOubli'); await p.waitForLoadState('load'); await p.waitForTimeout(700);
  e = await etat(); c(e.bouton === 'Ouvrir le dossier' && !e.autre, '« Oublier le dossier et recommencer » : dossier oublié, page rechargée');
  e = await ouvrir(); c(e.ouvert && e.choix === 1, 'essai suivant : dossier redemandé, suivi ouvert');

  console.log('4. Mauvais dossiers');
  await p.evaluate(async () => { await saveHandle(null); }); await reg(['Copie Bureau']); await p.reload(); await p.waitForTimeout(600);
  e = await ouvrir(); c(!e.ouvert && e.err.includes('« Copie Bureau »') && e.err.includes("n'est pas celui du suivi"), 'copie ailleurs refusée : ' + e.err.slice(0, 80));
  c(!(await p.evaluate(() => loadHandle())), 'mauvais dossier non retenu');
  await reg(['Autre/' + NOM]); e = await ouvrir();
  c(!e.ouvert && e.err.includes('ne contient pas suivi.json'), 'bon nom mais sans suivi.json : refusé : ' + e.err.slice(0, 80));
  const cree = await p.evaluate(async NOM => { const r = await navigator.storage.getDirectory(); const h = await (await r.getDirectoryHandle('Autre')).getDirectoryHandle(NOM);
    try { await h.getFileHandle('suivi.json'); return true; } catch(e){ return false; } }, NOM);
  c(!cree, 'aucun suivi.json créé dans ce dossier');

  console.log('5. Fenêtre du dossier fermée, puis « Choisir un autre dossier »');
  await reg(['__annuler']); e = await ouvrir();
  c(!e.ouvert && e.err.includes("n'est pas ouvert") && e.err.includes('accès en modification'), 'message clair : ' + e.err.slice(0, 80));
  await reg([]); e = await ouvrir(); c(e.ouvert, 'nouvel essai : suivi ouvert');
  await reg(['Copie Bureau', NOM]); await p.reload(); await p.waitForTimeout(600);
  await p.click('#btnAutre'); await p.waitForTimeout(2500); e = await etat();
  c(!e.ouvert && e.choix === 1 && e.err.includes('Copie Bureau'), '« Choisir un autre dossier » redemande le dossier (mauvais choix refusé)');
  e = await ouvrir(); c(e.ouvert && e.choix === 2, 'puis bon dossier : suivi ouvert');
  await p.screenshot({path: path.join(racine, 'suivi-ouvert.png')});
  c(!erreurs.length, 'aucune erreur JS' + (erreurs.length ? ' : ' + erreurs[0] : ''));
  console.log(`\n${ok} OK, ${ko} échec(s)`);
  await b.close(); serveur.close(); process.exit(ko ? 1 : 0);
})();
