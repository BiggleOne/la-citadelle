// Choix des dossiers en mode encodage (26/11/2026) : ancienne copie, mauvais dossier public retenu ou choisi, « Changer de dossier », absence après passage en encodage.
// node _tests/dossiers-encodage.cjs output/essai-reel   (fenêtre Windows remplacée par une liste de réponses ; dossiers du navigateur, rien n'est écrit sur disque)
const path = require('path'), fs = require('fs'), http = require('http');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const racine = path.resolve(process.argv[2]);
let ok = 0, ko = 0; const c = (v, t) => { console.log((v ? '  OK     ' : '  ÉCHEC  ') + t); v ? ok++ : ko++; };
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
    // réponses de la « fenêtre Windows » : localStorage.reponses = ["Prive","Public",...] ; vide = défaut selon l'id
    window.showDirectoryPicker = async o => { const r = await navigator.storage.getDirectory();
      const l = JSON.parse(localStorage.getItem('reponses') || '[]'); const n = l.shift(); localStorage.setItem('reponses', JSON.stringify(l));
      localStorage.setItem('choix', +(localStorage.getItem('choix') || 0) + 1);
      return r.getDirectoryHandle(n || (o && o.id === 'horaires-ifc-public' ? 'Public' : 'Prive'), {create: true}); };
  });
  const p = await ctx.newPage(); const erreurs = []; p.on('pageerror', e => erreurs.push(e.message));
  await p.goto(base + '/Prive/index.html'); await p.waitForTimeout(500);
  await p.evaluate(async () => { const r = await navigator.storage.getDirectory();
    for (const d of ['Prive', 'Public', 'Autre', 'Vieux']) { try { await r.removeEntry(d, {recursive: true}); } catch(e){} }
    const ecrire = async (d, t) => { const h = await r.getDirectoryHandle(d, {create: true}); const w = await (await h.getFileHandle('donnees.js', {create: true})).createWritable(); await w.write(t); await w.close(); };
    const priv = await (await fetch('/Prive/donnees.js')).text(), pub = await (await fetch('/Public/donnees.js')).text();
    await ecrire('Prive', priv); await ecrire('Public', pub); await r.getDirectoryHandle('Autre', {create: true});
    await ecrire('Vieux', priv.replace(/"maj":"[^"]+"/, '"maj":"2026-10-01T10:00"')); });
  const reponses = l => p.evaluate(l => { localStorage.setItem('reponses', JSON.stringify(l)); localStorage.setItem('choix', 0); }, l);
  const choix = () => p.evaluate(() => +localStorage.getItem('choix'));
  const valider = async () => { for (let i = 0; i < 5; i++) { const o = p.locator('#fenetre #cOui').filter({visible: true}); if (!await o.count()) return; await o.click(); await p.waitForTimeout(700); } };
  const fen = () => p.evaluate(() => document.querySelector('#voile.vu') ? document.querySelector('#fenetre').textContent.replace(/\s+/g, ' ') : '');
  const bandeau = () => p.evaluate(() => document.querySelector('#bandeau').textContent.replace(/\s+/g, ' '));
  const encoder = async () => { await p.evaluate(() => ixToggleTools(true)); await p.waitForTimeout(300);
    await p.locator('.ix-menu-panel').getByText('Passer en mode encodage').first().click(); await p.waitForTimeout(700); await valider(); };
  await p.reload(); await p.waitForTimeout(800);

  console.log('1. Dossier privé qui ne correspond pas à la page (ancienne copie)');
  await reponses(['Vieux']); await encoder();
  const m1 = await fen();
  c(!await p.evaluate(() => etat.encodage) && m1.includes('ne correspond pas') && m1.includes('« Vieux »'), 'refusé, message clair : ' + m1.slice(28, 140));
  await p.evaluate(() => fermer());
  await reponses([]); await encoder();
  c(await choix() >= 1 && await p.evaluate(() => etat.encodage), 'essai suivant : le dossier est redemandé (plus de boucle F5) et le mode encodage s’active');
  const b1 = await bandeau();
  c(b1.includes('« Prive »') && b1.includes('« Public »'), 'bandeau : dossiers nommés : ' + b1.slice(0, 120));

  console.log('2. Mauvais dossier public retenu');
  await p.evaluate(async () => { await quitterEncodage(); const r = await navigator.storage.getDirectory(); await idb(true, await r.getDirectoryHandle('Autre'), 'public'); });
  await reponses([]); await encoder();
  c(await p.evaluate(() => etat.encodage && ENR.public && ENR.public.name === 'Public'), 'dossier retenu « Autre » écarté, Public redemandé et relié');
  c(!await p.evaluate(async () => { const r = await navigator.storage.getDirectory(); try { await (await r.getDirectoryHandle('Autre')).getFileHandle('donnees.js'); return true; } catch(e){ return false; } }), 'rien écrit dans le mauvais dossier');

  console.log('3. Choix d’un mauvais dossier public');
  await p.evaluate(async () => { await quitterEncodage(); await idb(true, null, 'public'); });
  await reponses(['Autre']); await encoder();
  const m3 = await fen();
  c(await p.evaluate(() => etat.encodage && !ENR.public) && m3.includes('n’est pas le dossier public') && m3.includes('Changer de dossier'), 'refusé avec message, encodage actif sans copie : ' + m3.slice(28, 120));
  await p.evaluate(() => fermer());
  c((await bandeau()).includes('pas de copie publique'), 'bandeau : « pas de copie publique »');

  console.log('4. Bouton « Changer de dossier »');
  const bt = p.locator('#bandeau [data-changer-dossier]');
  c(await bt.isVisible(), 'bouton visible dans le bandeau');
  await reponses(['Prive', 'Public']); await bt.click(); await p.waitForTimeout(700); await valider();
  c(await choix() === 2 && await p.evaluate(() => etat.encodage && ENR.dossier.name === 'Prive' && ENR.public.name === 'Public'), 'les deux dossiers redemandés et reliés');

  console.log('5. « Noter une absence » hors encodage');
  await p.evaluate(() => quitterEncodage()); await p.waitForTimeout(300);
  await p.evaluate(() => ouvrirAbsence()); await p.waitForTimeout(300);
  await p.locator('#fenetre [data-encodage]').click(); await p.waitForTimeout(1200); await valider();
  const m5 = await fen();
  c(await p.evaluate(() => etat.encodage) && m5.includes('Noter une absence'), 'le formulaire « Noter une absence » s’ouvre après le passage en encodage');
  const prof = await p.evaluate(() => [...document.querySelectorAll('#aProf option')][3].value);
  await p.selectOption('#aProf', prof); await p.fill('#aDu', '2026-12-03'); await p.locator('#fenetre .pied button[form="fAbs"]').click(); await p.waitForTimeout(1500);
  const ecrit = await p.evaluate(async () => { const r = await navigator.storage.getDirectory(); return (await (await (await r.getDirectoryHandle('Prive')).getFileHandle('donnees.js')).getFile()).text(); });
  c(ecrit.includes('"du":"2026-12-03"'), 'absence enregistrée dans Prive');
  console.log('6. Dossier retenu, le navigateur attend l’autorisation sans répondre (poste de l’encodeuse, 26/11)');
  await p.evaluate(() => quitterEncodage()); await p.waitForTimeout(300);
  await p.evaluate(() => { const P = FileSystemHandle.prototype; P.queryPermission = async () => 'prompt'; P.requestPermission = () => new Promise(() => {}); });
  await p.evaluate(() => ixToggleTools(true)); await p.waitForTimeout(300);
  await p.locator('.ix-menu-panel').getByText('Passer en mode encodage').first().click(); await p.waitForTimeout(600);
  c((await p.evaluate(() => document.querySelector('#toast').textContent)).includes('Passage en mode encodage'), 'message « Passage en mode encodage… » dès le clic');
  await p.waitForTimeout(6500);
  const m6 = await fen();
  c(m6.includes('attend votre accord') && m6.includes('Autoriser à chaque visite') && m6.includes('« Prive »'), 'après 6 s : fenêtre qui explique l’attente : ' + m6.slice(0, 110));
  await p.screenshot({path: path.join(__dirname, '../output/dossiers-encodage-attente.png')});
  await reponses([]); await p.locator('#fenetre [data-oublier-recharger]').click(); await p.waitForLoadState('load'); await p.waitForTimeout(900);
  // la page rechargée doit avoir fini de démarrer avant d'interroger l'appli (échouait une fois sur deux, 02/12/2026)
  await p.waitForFunction(() => typeof idb === 'function', null, {timeout: 15000});
  c(await p.evaluate(async () => !(await idb()) && !(await idb(false, null, 'public'))), '« Oublier les dossiers et recharger » : plus aucun dossier retenu, page rechargée');
  // la page rechargée relit les données d'origine : le dossier d'essai (qui contient l'absence de l'étape 5) est remis à l'identique
  await p.evaluate(async () => { const r = await navigator.storage.getDirectory(); const w = await (await (await r.getDirectoryHandle('Prive')).getFileHandle('donnees.js')).createWritable();
    await w.write(await (await fetch('/Prive/donnees.js')).text()); await w.close(); });
  await reponses([]); await encoder();
  const m6b = await fen(); if (m6b) console.log('  fenêtre : ' + m6b.slice(0, 160));
  c(await choix() === 2 && await p.evaluate(() => etat.encodage && ENR.dossier.name === 'Prive'), 'essai suivant : dossiers redemandés et mode encodage actif');

  console.log('7. Erreur de la page visible en mode admin');
  await p.evaluate(() => fermer());
  await p.evaluate(() => setTimeout(() => { throw new Error('essai du robot'); }, 0)); await p.waitForTimeout(400);
  const m7 = await fen();
  c(m7.includes('Erreur dans la page : ') && m7.includes('essai du robot'), 'fenêtre « Erreur dans la page »');
  { const i = erreurs.findIndex(x => x.includes('essai du robot')); if (i >= 0) erreurs.splice(i, 1); }
  await p.evaluate(() => fermer());
  await p.screenshot({path: path.join(__dirname, '../output/dossiers-encodage.png')});
  c(!erreurs.length, 'aucune erreur JS' + (erreurs.length ? ' : ' + erreurs[0] : ''));
  console.log(`\n${ok} OK, ${ko} échec(s)`);
  await b.close(); serveur.close(); process.exit(ko ? 1 : 0);
})();
