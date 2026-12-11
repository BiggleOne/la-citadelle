// « Changer le professeur » plus clair (demande du Directeur, 09/12/2026 : fenêtre peu logique).
// Remplace la fonction ouvrirProfCours par fragments/changer-prof-cours.js :
// - une phrase d'explication (et le renvoi vers « Absence / remplacement » pour une absence temporaire) ;
// - « Quelles séances ? » : à partir d'une date (par défaut, séances passées exclues), entre deux dates, toute l'année ; jour et heure ;
// - nouveau prof marqué « libre », « déjà en cours N fois » ou « absent N fois » ;
// - titulaire des Attributions en case à cocher (cochée sauf « Entre deux dates »), au lieu d'une règle cachée ;
// - résumé en clair et bouton « Changer N séances ».
// À lancer après corrections-changer-local-cours.cjs (choix communs lotChoixHTML, lotLire...).
// node _import/corrections-changer-prof-clair.cjs <index.html>
const fs = require('fs'), path = require('path');
const {verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');
if (s.includes('Refonte du 09/12/2026 (fenêtre jugée peu claire')) throw new Error('déjà appliqué');
if (!s.includes('function lotChoixHTML(')) throw new Error('lancer d’abord corrections-changer-local-cours.cjs');
const fragment = fs.readFileSync(path.join(__dirname, 'fragments/changer-prof-cours.js'), 'utf8').replace(/\r\n/g, '\n');
const debut = 'function ouvrirProfCours(ueId, sid){\n';
const n = s.split(debut).length - 1;
if (n !== 1) throw new Error(`ouvrirProfCours trouvée ${n} fois au lieu d'une`);
const i = s.indexOf(debut), fin = s.indexOf('\n}\n', i) + 3;
const ancien = s.slice(i, fin);
if (!ancien.includes('id="pcValider"') || !ancien.includes('Professeur modifié')) throw new Error('ouvrirProfCours inattendue');
s = s.slice(0, i) + fragment + s.slice(fin);
const nbScripts = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`« Changer le professeur » refait (${ancien.length} > ${fragment.length} caractères, ${nbScripts} scripts valides)`);
