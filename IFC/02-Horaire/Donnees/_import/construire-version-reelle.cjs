// Version réelle de la nouvelle DA : app-nouvelle/index.html sans la simulation de la preview.
// - l'encodage enregistre vraiment dans le dossier choisi (Prive) et publie dans Public, comme la version en service ;
// - les clés de mémoire du navigateur reprennent celles de la version en service (dossier retenu, session admin,
//   thème, « c'est moi ») : rien à refaire pour le secrétariat et l'admin au moment du remplacement.
// node _import/construire-version-reelle.cjs <app-nouvelle/index.html> <sortie.html>
const fs = require('fs'), path = require('path');
const {remplacerUneFois: r1, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const [entree, sortie] = process.argv.slice(2);
const brut = fs.readFileSync(entree, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');

// 1. simulation : dossier en mémoire, encodage simulé, accès aux dossiers coupé, bandeau « MAQUETTE »
{ const a = '// Maquette : mêmes moteurs admin/conflits/journal, écritures en mémoire uniquement.\n';
  const b = "window.showDirectoryPicker=async()=>{throw new Error('Maquette locale : accès aux dossiers désactivé')};\n";
  const i = s.indexOf(a), j = s.indexOf(b, i);
  if (i < 0 || j < 0 || s.indexOf(a, i + 1) >= 0 || j - i > 3000) throw new Error('bloc de simulation introuvable');
  const bloc = s.slice(i, j + b.length);
  if (!bloc.includes('function ixDossierMemoire(') || !bloc.includes('activerEncodage=async()=>')) throw new Error('bloc de simulation inattendu');
  s = s.slice(0, i) + s.slice(j + b.length); }
{ const a = "const ixEtat=majEtat;majEtat=function(){ixEtat();if(etat.encodage){$('#etatEnreg').textContent='Essai en mémoire uniquement';";
  const i = s.indexOf(a), j = s.indexOf('}};\n', i);
  if (i < 0 || j < 0 || j - i > 600) throw new Error('bandeau MAQUETTE introuvable');
  s = s.slice(0, i) + s.slice(j + 4); }
// publication vers le site : la preview la coupait (« Simulation uniquement ») ; la version réelle publie comme celle en service
s = r1(s, "const ixPublication=publierProfs;publierProfs=function(){ixPublication();const form=$('#fPub');if(!form)return;$('#pCle').value='';$('#pInfo').textContent='Prévisualisation : aucun envoi vers le site. Les deux diffusions existantes (publique et profs) restent inchangées.';form.onsubmit=e=>{e.preventDefault();$('#pInfo').textContent='Simulation uniquement. Aucune donnée envoyée et aucune page publiée.'}};\n", '', 'publication simulée');
// pied du menu : vrai état de l'enregistrement (la preview affichait « Essai en mémoire »)
s = r1(s, "${etat.encodage?'Essai en mémoire · aucune écriture sur T:':ENR.etat==='echec'?'Erreur pendant cet essai':'Prévisualisation · consultation'}",
  "${etat.encodage&&(ENR.etat==='echec'||ENR.pubEtat==='echec')?'Non enregistré : voir le bandeau rouge':etat.encodage?($('#etatEnreg').textContent||'Mode encodage'):'Consultation'}", 'pied du menu');
s = r1(s, '/* Index + frise : couche de présentation pour la maquette locale. */', '/* Index + frise : couche de présentation de la nouvelle DA. */', 'commentaire maquette');

// 2. clés de mémoire du navigateur = celles de la version en service
const cles = [["'horaires-ifc-preview-index'", "'horaires-ifc'", 2], ["'horaires-ifc-preview-moi-passe'", "'horaires-ifc-moi-passe'", 4],
  ["'horaires-ifc-preview-moi'", "'horaires-ifc-moi'", 3], ["'horaires-index-frise-admin'", "'horaires-admin'", 3],
  ['"horaires-index-frise-theme"', '"horaires-theme"', 1], ["'horaires-index-frise-theme'", "'horaires-theme'", 1]];
for (const [a, b, n] of cles) { const k = s.split(a).length - 1; if (k !== n) throw new Error(`${a} : ${k} fois au lieu de ${n}`); s = s.split(a).join(b); }

// contrôles : plus aucune trace de simulation
for (const re of [/\/\*TEST\*\//, /test-admin/, /ixDossierMemoire/, /Simulation uniquement/, /Prévisualisation/, /Essai en mémoire/, /MAQUETTE/, /Maquette locale/, /preview/i, /index-frise-/])
  if (re.test(s)) throw new Error(`reste de la preview : ${re} (${(s.match(new RegExp(re.source, 'gi')) || []).length} fois)`);
const nb = verifierSyntaxe(s);
fs.mkdirSync(path.dirname(sortie), {recursive: true});
fs.writeFileSync(sortie, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`version réelle écrite : ${sortie} (${Math.round(s.length / 1024)} Ko, ${nb} scripts valides, simulation retirée, clés de la version en service)`);
