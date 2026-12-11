// Liste les codes (UE et sections) de la cartographie, en lisant les fichiers de donnees comme la page.
// Utilise par liens_cpeons.py. Usage : node Donnees/scripts/codes.cjs [fichier.js ...]  (sans argument : tous)
const fs = require('fs'), path = require('path'), vm = require('vm');
const data = path.join(__dirname, '..', 'data');
const ctx = {document: {write() {}}, console};
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(data, 'index.js'), 'utf8'), ctx);
const fichiers = process.argv.slice(2).length ? process.argv.slice(2) : ctx.CARTO_FICHIERS;
fichiers.forEach(f => vm.runInContext(fs.readFileSync(path.join(data, f), 'utf8'), ctx, {filename: f}));
const C = ctx.CARTO, codes = new Set(Object.keys(C.ue));
C.sections.forEach(s => { if (s.code) codes.add(s.code); s.ue.forEach(e => codes.add(e.code)); });
process.stdout.write(JSON.stringify([...codes].sort()));
