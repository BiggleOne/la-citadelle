// Cours en parallèle d'une même section (demande du Directeur, 07/12/2026).
// Exemple : BAPA Soir le jeudi, UF1 (2FR1-5-A) et UF2 (2FR2-1-A) à la même heure, chacun avec son groupe.
// La fenêtre « Modifier » d'une séance refaisait le contrôle des conflits sans le groupe de la séance :
// changer le local de l'UF1 était refusé (« BAPA Soir a déjà ... à cette heure-là »).
// Le candidat reprend maintenant le groupe de la séance. Prof et local restent contrôlés comme avant.
// La Grille n'est pas touchée (décision du 07/12 : à l'avenir, une section par groupe, ex. BAPA UF1 / BAPA UF2).
// node _import/corrections-groupe-fenetre-seance.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');
const avant = "local:E.type === 'stage' ? '' : E.local, sections:s.sections, type:E.type};";
const apres = "local:E.type === 'stage' ? '' : E.local, sections:s.sections, type:E.type, groupe:s.groupe || ''};";
if (s.includes(apres)) throw new Error('déjà appliqué');
const n = s.split(avant).length - 1;
if (n !== 1) throw new Error(`fenêtre de séance : repère trouvé ${n} fois au lieu d'une`);
s = s.replace(avant, () => apres);
const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`Groupe transmis au contrôle de la fenêtre de séance (${nb} scripts valides)`);
