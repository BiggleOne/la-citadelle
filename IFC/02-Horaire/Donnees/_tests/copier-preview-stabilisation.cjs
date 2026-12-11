// Copie la preview de l'atelier dans le bac à sable (chemins des données ../../), + version profs.
const fs = require('fs'), path = require('path');
const [src, root] = process.argv.slice(2);
let h = fs.readFileSync(src, 'utf8').replace('src="donnees.js"', 'src="../../donnees.js"').replace('src="etudiants.js"', 'src="../../etudiants.js"');
for (const r of ['Prive', 'Public']) fs.writeFileSync(path.join(root, r, '_previews/Index-frise/stab.html'), h);
const prof = h.replace('<script src="../../etudiants.js"></script>', '<script>window.DONNEES.enseignants=true;window.DONNEES.absences=[];window.DONNEES.changements=[];window.DONNEES.journal=[];delete window.DONNEES.parametres;delete window.DONNEES.suspens;delete window.DONNEES.prevenus;window.DONNEES.seances.forEach(s=>delete s.note);</script>');
if (prof === h) throw new Error('remplacement profs non appliqué');
fs.writeFileSync(path.join(root, 'Public/_previews/Index-frise/profs-stab.html'), prof);
console.log('copies stab.html et profs-stab.html prêtes');
