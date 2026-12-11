// Teste l’extension dans un WordPress jetable (WordPress Playground), sans toucher au site réel.
// Usage, depuis la racine du projet : node Donnees/tests/wordpress.cjs
// Playground est cherché dans le cache npx, ou indiqué par IFC_PLAYGROUND (chemin de wp-playground.js).
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const projet = path.resolve(__dirname, '..', '..');
function trouverPlayground() {
  if (process.env.IFC_PLAYGROUND) return process.env.IFC_PLAYGROUND;
  const cache = path.join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx');
  const candidats = (fs.existsSync(cache) ? fs.readdirSync(cache) : []).map(d => path.join(cache, d, 'node_modules', '@wp-playground', 'cli'))
    .filter(d => fs.existsSync(path.join(d, 'wp-playground.js')))
    .map(d => ({d, v: JSON.parse(fs.readFileSync(path.join(d, 'package.json'), 'utf8')).version.split('.').map(Number)}))
    .sort((a, b) => b.v[0] - a.v[0] || b.v[1] - a.v[1] || b.v[2] - a.v[2]);
  if (!candidats.length) throw new Error('WordPress Playground introuvable. Indiquez IFC_PLAYGROUND.');
  return path.join(candidats[0].d, 'wp-playground.js');
}

// Version de WordPress déjà téléchargée par Playground : sans elle, Playground cherche la dernière version en ligne
// et échoue (errno 28) quand ce téléchargement n’aboutit pas. IFC_WP permet d’en imposer une autre.
function versionWordPress() {
  if (process.env.IFC_WP) return process.env.IFC_WP;
  const cache = path.join(os.homedir(), '.wordpress-playground');
  const versions = (fs.existsSync(cache) ? fs.readdirSync(cache) : []).map(f => /^(\d+\.\d+(?:\.\d+)?)\.zip$/.exec(f)?.[1]).filter(Boolean)
    .sort((a, b) => b.localeCompare(a, 'en', {numeric: true}));
  return versions[0] || '';
}

const cli = trouverPlayground();
const wp = versionWordPress();
const travail = fs.mkdtempSync(path.join(os.tmpdir(), 'ifce-wordpress-'));
const extension = path.join(travail, 'extension');
const controle = path.join(travail, 'controle');
fs.mkdirSync(controle);
const construction = spawnSync('python', [path.join(projet, 'Donnees', 'scripts', 'construire_zip.py'),
  '--sortie', path.join(travail, 'zip'), '--deplier', extension], {encoding: 'utf8'});
if (construction.status !== 0) throw new Error('Construction du ZIP impossible : ' + construction.stderr);

const scenarios = [
  {nom: 'Pilote fictif', fichier: 'wordpress-ok.txt', blueprint: path.join(__dirname, 'wordpress.blueprint.json')},
  {nom: 'Année, Conseil et seconde session', fichier: 'conseil-ok.txt', php: path.join(__dirname, 'wordpress-conseil.php')},
];
let echecs = 0;
try {
  for (const s of scenarios) {
    // Playground lit le blueprint depuis un dossier local : T: (lecteur réseau, espaces) le fait échouer.
    const blueprint = path.join(travail, s.nom.replace(/\W+/g, '-') + '.blueprint.json');
    if (s.php) {
      fs.writeFileSync(blueprint, JSON.stringify({steps: [
        {step: 'activatePlugin', pluginPath: 'ifc-evaluations/ifc-evaluations.php'},
        {step: 'runPHP', code: fs.readFileSync(s.php, 'utf8')},
      ]}));
    } else {
      fs.copyFileSync(s.blueprint, blueprint);
    }
    const lancer = () => spawnSync(process.execPath, [cli, 'run-blueprint', '--blueprint=' + blueprint, '--php', '8.3', ...(wp ? ['--wp=' + wp] : []),
      '--mount-dir', path.join(extension, 'ifc-evaluations'), '/wordpress/wp-content/plugins/ifc-evaluations',
      '--mount-dir', controle, '/kontrole'], {
      // Entrée standard fermée : Playground attend sinon une console. Certificats Windows pour le proxy de l’école.
      cwd: travail, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 300000,
      env: {...process.env, NODE_OPTIONS: '--use-system-ca', MSYS_NO_PATHCONV: '1'},
    });
    const preuve = path.join(controle, s.fichier);
    let lancement = lancer();
    // Sur ce poste, le premier démarrage de Playground échoue parfois avant WordPress (consts.json, errno 28) : une seule reprise.
    if (!fs.existsSync(preuve) && /consts\.json|errno: 28/.test(lancement.stdout + lancement.stderr)) {
      console.log('Reprise · ' + s.nom + ' · démarrage de Playground refusé par le poste');
      lancement = lancer();
    }
    if (fs.existsSync(preuve)) {
      console.log('OK · ' + s.nom + ' · ' + fs.readFileSync(preuve, 'utf8'));
    } else {
      echecs++;
      const sortie = (lancement.stdout + lancement.stderr).split('\n').filter(l => l.trim()).slice(-12).join('\n');
      console.log('ÉCHEC · ' + s.nom + '\n' + sortie);
    }
  }
} finally {
  fs.rmSync(travail, {recursive: true, force: true});
}
process.exitCode = echecs ? 1 : 0;
