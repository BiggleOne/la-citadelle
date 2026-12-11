// Teste l’extension IFC Campus dans un WordPress jetable (WordPress Playground), sans toucher au site réel.
// Usage : node "Donnees/extension/tests/wordpress-campus.cjs"   (depuis le dossier IFC Campus)
// Playground : variable IFC_PLAYGROUND, sinon Citadelle\Travaux\ifc-campus\playground-memoire.mjs (WordPress en mémoire),
// sinon l'outil Playground de la Citadelle, sinon le cache npx.
// Données fictives uniquement. Les scénarios Évaluations sont ceux du projet 05 (pilote fictif, année complète),
// rejoués avec le module Évaluations chargé par IFC Campus au lieu de l’ancienne extension.
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const ici = __dirname;
const campus = path.resolve(ici, '..', '..', '..');
const testsEvaluation = path.join(campus, '05. Evaluation IFC', 'Donnees', 'tests');

function trouverPlayground() {
  if (process.env.IFC_PLAYGROUND) return process.env.IFC_PLAYGROUND;
  // WordPress en mémoire : l'outil Playground plante sur ce poste (ErrnoError 28) dès qu'il monte ses dossiers.
  const memoire = path.join(process.env.USERPROFILE || '', 'Citadelle', 'Travaux', 'ifc-campus', 'playground-memoire.mjs');
  if (fs.existsSync(memoire)) return memoire;
  const citadelle = path.join(process.env.USERPROFILE || '', 'Citadelle', 'Travaux', 'outils-tests', 'wp-playground', 'node_modules', '@wp-playground', 'cli', 'wp-playground.js');
  if (fs.existsSync(citadelle)) return citadelle;
  const cache = path.join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx');
  const trouve = (fs.existsSync(cache) ? fs.readdirSync(cache) : []).map(d => path.join(cache, d, 'node_modules', '@wp-playground', 'cli', 'wp-playground.js')).find(f => fs.existsSync(f));
  if (!trouve) throw new Error('WordPress Playground introuvable. Indiquez IFC_PLAYGROUND.');
  return trouve;
}
function versionWordPress() {
  if (process.env.IFC_WP) return process.env.IFC_WP;
  const cache = path.join(os.homedir(), '.wordpress-playground');
  const versions = (fs.existsSync(cache) ? fs.readdirSync(cache) : []).map(f => /^(\d+\.\d+(?:\.\d+)?)\.zip$/.exec(f)?.[1]).filter(Boolean)
    .sort((a, b) => b.localeCompare(a, 'en', {numeric: true}));
  return versions[0] || '';
}

const cli = trouverPlayground();
const wp = versionWordPress();
const travail = fs.mkdtempSync(path.join(os.tmpdir(), 'ifc-campus-wordpress-'));
const controle = path.join(travail, 'controle');
fs.mkdirSync(controle);
const env = {...process.env, PATH: path.dirname(process.execPath) + path.delimiter + process.env.PATH, PYTHONIOENCODING: 'utf-8'};

function construire(script, dossier) {
  const r = spawnSync('python', [script, '--sortie', path.join(travail, 'zip-' + path.basename(dossier)), '--deplier', dossier], {encoding: 'utf8', env});
  if (r.status !== 0) throw new Error('Construction impossible (' + script + ') : ' + r.stderr);
}
const extCampus = path.join(travail, 'campus');
const extAncienne = path.join(travail, 'ancienne');
construire(path.join(campus, 'Donnees', 'extension', 'construire_extension.py'), extCampus);
construire(path.join(campus, '05. Evaluation IFC', 'Donnees', 'scripts', 'construire_zip.py'), extAncienne);

// Scénarios repris de l’Évaluation
const pilote = JSON.parse(fs.readFileSync(path.join(testsEvaluation, 'wordpress.blueprint.json'), 'utf8')).steps.find(s => s.step === 'runPHP');
let conseil = fs.readFileSync(path.join(testsEvaluation, 'wordpress-conseil.php'), 'utf8');
// L’extension Horaire factice du scénario est remplacée par le vrai module Horaires d’IFC Campus, réglé avec les mêmes identifiants fictifs.
const factice = /\/\/ Remplace l’extension Horaire[\s\S]*?function hifc_verifier_jeton\(\$jeton\) \{ return false; \}'\);\r?\n/;
if (!factice.test(conseil)) throw new Error('wordpress-conseil.php a changé : adapter wordpress-campus.cjs.');
conseil = conseil.replace(factice, '').replace("require '/wordpress/wp-load.php';", "require '/wordpress/wp-load.php';\n"
  + "update_option('horaires_ifc_reglages', ['tenant'=>'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','client'=>'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','groupe'=>'cccccccc-cccc-cccc-cccc-cccccccccccc'] + hifc_reglages(), false);");

const activer = {step: 'activatePlugin', pluginPath: 'horaires-ifc/horaires-ifc.php'};
const monterCampus = [extCampus + path.sep + 'horaires-ifc', '/wordpress/wp-content/plugins/horaires-ifc'];
const monterAncienne = [extAncienne + path.sep + 'ifc-evaluations', '/wordpress/wp-content/plugins/ifc-evaluations'];
const passage = JSON.parse(fs.readFileSync(path.join(ici, 'campus-passage.json'), 'utf8')).etapes.map(e => e.pilote ? pilote : e);

const scenarios = [
  {nom: 'Installation, horaires et accueil', preuve: 'campus-ok.txt', montages: [monterCampus],
    etapes: [activer, {step: 'runPHP', code: fs.readFileSync(path.join(ici, 'campus-horaires.php'), 'utf8')}]},
  {nom: 'Présences', preuve: 'presences-ok.txt', montages: [monterCampus],
    etapes: [activer, {step: 'runPHP', code: fs.readFileSync(path.join(ici, 'campus-presences.php'), 'utf8')}]},
  {nom: 'Pilote fictif dans IFC Campus', preuve: 'wordpress-ok.txt', montages: [monterCampus], etapes: [activer, pilote]},
  {nom: 'Année, Conseil et seconde session dans IFC Campus', preuve: 'conseil-ok.txt', montages: [monterCampus],
    etapes: [activer, {step: 'runPHP', code: conseil}]},
  {nom: 'Passage des anciennes extensions et retour arrière', preuve: 'passage-ok.txt', montages: [monterCampus, monterAncienne], etapes: passage},
];

let echecs = 0;
try {
  for (const s of scenarios) {
    for (const f of fs.readdirSync(controle)) fs.rmSync(path.join(controle, f));
    const blueprint = path.join(travail, s.nom.replace(/\W+/g, '-') + '.blueprint.json');
    fs.writeFileSync(blueprint, JSON.stringify({steps: s.etapes}));
    const args = [cli, 'run-blueprint', '--blueprint=' + blueprint, '--php', '8.3', ...(wp ? ['--wp=' + wp] : [])];
    for (const [de, vers] of s.montages) args.push('--mount-dir', de, vers);
    args.push('--mount-dir', controle, '/kontrole');
    const lancer = () => spawnSync(process.execPath, args, {
      cwd: travail, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 600000,
      env: {...env, NODE_OPTIONS: '--use-system-ca', MSYS_NO_PATHCONV: '1'},
    });
    const preuve = path.join(controle, s.preuve);
    let lancement = lancer();
    if (!fs.existsSync(preuve) && /consts\.json|errno: 28/.test(lancement.stdout + lancement.stderr)) {
      console.log('Reprise · ' + s.nom + ' · démarrage de Playground refusé par le poste');
      lancement = lancer();
    }
    // IFC_CAPTURES : garde les pages rendues (vitrine-*.html) pour les contrôler à l’écran.
    if (process.env.IFC_CAPTURES) {
      fs.mkdirSync(process.env.IFC_CAPTURES, {recursive: true});
      for (const f of fs.readdirSync(controle).filter(f => f.endsWith('.html'))) fs.copyFileSync(path.join(controle, f), path.join(process.env.IFC_CAPTURES, f));
    }
    if (fs.existsSync(preuve)) {
      console.log('OK · ' + s.nom + ' · ' + fs.readFileSync(preuve, 'utf8'));
    } else {
      echecs++;
      const sortie = (lancement.stdout + lancement.stderr).split('\n').filter(l => l.trim()).slice(-15).join('\n');
      console.log('ÉCHEC · ' + s.nom + (lancement.error ? ' (' + lancement.error.message + ')' : '') + '\n' + sortie);
    }
  }
} finally {
  fs.rmSync(travail, {recursive: true, force: true});
}
console.log(`\n${scenarios.length - echecs}/${scenarios.length} scénarios réussis.`);
process.exitCode = echecs ? 1 : 0;
