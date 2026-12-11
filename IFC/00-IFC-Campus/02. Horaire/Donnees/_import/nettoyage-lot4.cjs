// Lot 4 : ancien formulaire « + Encoder des cours » (6 questions), remplacé par la Grille sur décision du Directeur.
// ouvrirAjout reste comme simple redirection vers la Grille (définie dans la couche de stabilisation).
// node _import/nettoyage-lot4.cjs <fichier.html>
const fs = require('fs');
const {retirerFonction, remplacerUneFois, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n'); const avant = s.length;
for (const nom of ['ouvrirAjout', 'afficherAjout', 'candidatF', 'serieF']) s = retirerFonction(s, nom);
s = remplacerUneFois(s, '\nlet F = null;', '', 'état du formulaire');
{ const m = /\n\/\*TEST\*\/ if \(!PUBLIC && h0 === 'test-ajout'\)\{[^\n]*\/\*FIN-TEST\*\//.exec(s); if (!m) throw new Error('raccourci test-ajout introuvable'); s = s.slice(0, m.index) + s.slice(m.index + m[0].length); }
// la redirection devient la seule définition
s = remplacerUneFois(s, '\nouvrirAjout = function(){', '\nfunction ouvrirAjout(){', 'redirection vers la Grille');
for (const motif of ['\\bafficherAjout\\(', '\\bcandidatF\\(', '\\bserieF\\(', '\\bF\\.(mode|date|debut|fin|section|prof1|prof2|ue|local|n|type)\\b']) {
  const n = (s.match(new RegExp(motif, 'g')) || []).length; if (n) throw new Error(`${motif} encore présent ${n} fois`);
}
const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`lot 4 appliqué : ${Math.round((avant - s.length) / 1024)} Ko de moins, aucune référence restante, syntaxe JS valide (${nb} scripts)`);
