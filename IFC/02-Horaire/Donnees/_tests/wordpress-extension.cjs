// Test de l'extension Horaires IFC sur un WordPress local jetable (WordPress Playground).
// Usage : node _tests/wordpress-extension.cjs <url> <fichier-cle> <dossier-uploads>
// Ne s'adresse jamais au vrai site : l'URL doit être locale.
const fs = require('fs');
const path = require('path');

const [URL_WP = 'http://127.0.0.1:9400', FICHIER_CLE, UPLOADS] = process.argv.slice(2);
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(URL_WP)) { console.error('URL non locale refusée.'); process.exit(1); }
const API = URL_WP + '/wp-json/horaires-ifc/v1';
const CLE = fs.readFileSync(FICHIER_CLE, 'utf8').trim();
const DONNEES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '_exports', 'wordpress', 'donnees-enseignants.json'), 'utf8'));

let ok = 0, ko = 0;
const verifier = (nom, cond, detail = '') => { cond ? ok++ : ko++; console.log(`${cond ? 'OK ' : 'ÉCHEC'}  ${nom}${!cond && detail ? '  -> ' + detail : ''}`); };
const publier = (corps) => fetch(API + '/publier', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: typeof corps === 'string' ? corps : JSON.stringify(corps) });
// jeton au bon format mais signé par personne
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const fauxJeton = b64({ alg: 'RS256', kid: 'inconnu' }) + '.' + b64({ aud: 'x', groups: ['33333333-3333-3333-3333-333333333333'] }) + '.c2lnbmF0dXJl';

(async () => {
  let r = await fetch(API + '/config');
  const conf = await r.json();
  verifier('config accessible, sans secret', r.status === 200 && conf.client && !('cle' in conf) && !('groupe' in conf), JSON.stringify(conf));

  r = await fetch(API + '/donnees');
  verifier('lecture sans jeton refusée (403)', r.status === 403, r.status);
  r = await fetch(API + '/donnees', { headers: { 'X-Horaires-Jeton': 'abc.def.ghi' } });
  verifier('lecture avec jeton illisible refusée', r.status === 403, r.status);
  r = await fetch(API + '/donnees', { headers: { 'X-Horaires-Jeton': fauxJeton } });
  const msg = (await r.json()).erreur;
  verifier('lecture avec faux jeton refusée', r.status === 403, `${r.status} ${msg}`);
  console.log('      motif :', msg);

  r = await publier({ cle: 'mauvaise', donnees: DONNEES });
  verifier('publication avec mauvaise clé refusée', r.status === 403, r.status);
  r = await publier('pas du json');
  verifier('publication mal formée refusée', r.status === 400, r.status);
  r = await publier({ cle: CLE, donnees: { bonjour: 1 } });
  verifier('publication sans horaire refusée', r.status === 400, r.status);

  // on envoie volontairement des champs sensibles : l'extension doit les retirer
  const piege = JSON.parse(JSON.stringify(DONNEES));
  piege.journal = [{ quoi: 'secret' }]; piege.parametres = { mdp: 'x' }; piege.etudiants = [{ nom: 'X' }];
  piege.absences = [{prof: 'X', du: '2026-10-01', au: '2026-10-02'}]; piege.changements = [{quoi: 'Absence : X'}, {quoi: 'Cours déplacé'}];
  piege.profs[0].dispo = 'lundi'; piege.seances[0].note = 'note privée';
  r = await publier({ cle: CLE, donnees: piege });
  const rep = await r.json();
  verifier('publication avec la bonne clé acceptée', r.status === 200 && rep.ok, JSON.stringify(rep));
  verifier('autorisation pour l’appli ouverte depuis T:', r.headers.get('access-control-allow-origin') === '*');
  verifier('réponse non mise en cache', /no-store/.test(r.headers.get('cache-control') || ''));
  verifier('nombre de séances reçu', rep.seances === DONNEES.seances.length, rep.seances);

  const f = path.join(UPLOADS, 'horaires-ifc', 'donnees.php');
  const brut = fs.readFileSync(f, 'utf8');
  verifier('fichier stocké commence par <?php exit', brut.startsWith('<?php exit; ?>\n'));
  const stocke = JSON.parse(brut.slice(brut.indexOf('\n') + 1));
  verifier('champs sensibles retirés', !stocke.journal && !stocke.parametres && !stocke.etudiants
    && !('dispo' in stocke.profs[0]) && !('note' in stocke.seances[0]), Object.keys(stocke).join(','));
  verifier('absences et derniers changements retirés', stocke.absences.length === 0 && stocke.changements.length === 0, JSON.stringify(stocke.changements));
  verifier('horaires intacts', stocke.seances.length === DONNEES.seances.length && stocke.sections.length === DONNEES.sections.length);

  // format réel de l'application : gzip + base64 en morceaux (pare-feu de l'hébergeur ~128 Ko)
  const zlib = require('zlib');
  const b64 = zlib.gzipSync(JSON.stringify(piege)).toString('base64');
  const parts = [b64.slice(0, 20000), b64.slice(20000)];
  r = await publier({cle: CLE, envoi: 'testmorceaux1', partie: 0, total: 2, gzip: parts[0]});
  const r1 = await r.json();
  verifier('morceau 1/2 accepté, en attente de la suite', r.status === 200 && r1.partiel === true, JSON.stringify(r1));
  r = await publier({cle: CLE, envoi: 'testmorceaux1', partie: 1, total: 2, gzip: parts[1]});
  const r2 = await r.json();
  verifier('morceau 2/2 : horaire reconstitué', r.status === 200 && r2.ok && r2.seances === DONNEES.seances.length, JSON.stringify(r2));
  const brut2 = fs.readFileSync(f, 'utf8'), stocke2 = JSON.parse(brut2.slice(brut2.indexOf('
') + 1));
  verifier('envoi en morceaux : champs sensibles retirés', !stocke2.journal && !stocke2.etudiants && stocke2.absences.length === 0);
  r = await publier({cle: CLE, envoi: 'mauvais', partie: 0, total: 1, gzip: 'abc'});
  verifier('morceau mal formé refusé', r.status === 400, r.status);
  r = await publier({cle: CLE, envoi: 'testcorrompu1', partie: 0, total: 1, gzip: 'pasdugzip'});
  verifier('données compressées illisibles refusées', r.status === 400, r.status);

  r = await fetch(URL_WP + '/wp-content/uploads/horaires-ifc/donnees.php');
  const t = await r.text();
  verifier('fichier non lisible par adresse directe', !t.includes('"seances"'), `${r.status}, ${t.length} caractères`);

  r = await fetch(URL_WP + '/wp-content/plugins/horaires-ifc/horaires-ifc.php');
  verifier('fichier de l’extension inerte en accès direct', !(await r.text()).includes('seances'));

  console.log(`\n${ok} OK, ${ko} échec(s)`);
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
