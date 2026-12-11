// Passage en mode encodage (26/11/2026) : la personne qui encode les absences restait en « Consultation » sans message.
// Deux cas abandonnaient en silence : fenêtre Windows du dossier fermée sans choix, ou autorisation de modifier
// les fichiers refusée dans le navigateur (les deux renvoient AbortError). Désormais un message dit quoi faire.
// node _import/corrections-messages-encodage.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {remplacerUneFois: r1, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');

// 1. « Annuler » dans la fenêtre « Dossier des données » : petit rappel au lieu de rien
s = r1(s, "      if (!ok) return false;\n      h = await window.showDirectoryPicker",
  "      if (!ok){ toast('Mode encodage non activé'); return false; }\n      h = await window.showDirectoryPicker", 'annuler');

// 2. fenêtre du dossier fermée ou autorisation refusée : message clair
s = r1(s, "    if (e.name === 'AbortError') return false;",
  "    if (e.name === 'AbortError'){ alerte('Le mode encodage n’est pas activé : aucun dossier n’a été choisi, ou le navigateur n’a pas reçu l’autorisation de modifier les fichiers. Recommencez : dans la fenêtre Windows, choisissez le dossier ' + DOSSIER_PAGE + ', cliquez sur « Sélectionner un dossier », puis acceptez que le site modifie les fichiers.'); return false; }",
  'abandon');

const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`messages du mode encodage ajoutés (${nb} scripts valides)`);
