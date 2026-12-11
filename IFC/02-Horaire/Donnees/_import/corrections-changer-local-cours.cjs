// « Changer le local » pour plusieurs séances d'un cours (demande du Directeur, 09/12/2026).
// Jusqu'ici, le local ne se changeait que séance par séance (bouton « Modifier »).
// Fiche du cours, mode encodage : bouton « Changer le local », à côté de « Changer le professeur ».
// Choix : local actuel (ou tous), jour, heure, « Quelles séances ? » (à partir d'une date, entre deux dates, toute l'année).
// La liste des locaux indique pour chacun s'il est libre sur les séances retenues ou combien de fois il est pris.
// Un local pris refuse tout le lot (comme les déplacements) et liste les dates en cause.
// Le fragment ajoute aussi les choix communs (lotChoixHTML, lotLire...) repris par corrections-changer-prof-clair.cjs.
// Ordre : ce script, puis corrections-changer-prof-clair.cjs.
// node _import/corrections-changer-local-cours.cjs <index.html>
const fs = require('fs'), path = require('path');
const {verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');
if (s.includes('function ouvrirLocalCours(')) throw new Error('déjà appliqué');
const fragment = fs.readFileSync(path.join(__dirname, 'fragments/changer-local-cours.js'), 'utf8').replace(/\r\n/g, '\n');

const remplacer = (avant, apres, quoi) => {
  const n = s.split(avant).length - 1;
  if (n !== 1) throw new Error(`${quoi} : repère trouvé ${n} fois au lieu d'une`);
  s = s.replace(avant, () => apres);
};
remplacer('<button class="btn clair" data-prof-cours>Changer le professeur</button>',
  '<button class="btn clair" data-prof-cours>Changer le professeur</button><button class="btn clair" data-local-cours>Changer le local</button>', 'bouton');
remplacer("if (e.target.closest('[data-prof-cours]')) return ouvrirProfCours(ueId, sid);",
  "if (e.target.closest('[data-prof-cours]')) return ouvrirProfCours(ueId, sid);\n    if (e.target.closest('[data-local-cours]')) return ouvrirLocalCours(ueId, sid);", 'clic');
remplacer('function ouvrirSeance(id){', fragment + 'function ouvrirSeance(id){', 'fenêtre');

const nbScripts = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`« Changer le local » ajouté à la fiche du cours (${nbScripts} scripts valides)`);
