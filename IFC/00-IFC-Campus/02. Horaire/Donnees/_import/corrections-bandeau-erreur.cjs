// Le bandeau d'erreur d'enregistrement (« Vos dernières modifications ne sont PAS enregistrées », copie publique
// en échec) était caché dans la nouvelle DA : seul le bandeau « encodage » était réaffiché. Découvert en préparant
// la version réelle (la preview enregistre en mémoire et n'échoue jamais). Rouge #C4291D : texte blanc lisible (AA).
// node _import/corrections-bandeau-erreur.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {remplacerUneFois: r1} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8');
const enc = '.ix-admin .bandeau.encode{background:rgb(242,240,234);color:rgb(14,14,14);padding:10px 40px;gap:12px;align-items:center;flex-wrap:wrap;border-bottom:1.5px solid rgb(14,14,14);display:flex !important}';
s = r1(s, enc, enc + '\n.ix-admin .bandeau.erreur{background:#C4291D;color:#FFFFFF;padding:10px 40px;gap:12px;align-items:center;flex-wrap:wrap;border-bottom:1.5px solid #C4291D;font-weight:600;display:flex !important}', 'bandeau erreur');
s = r1(s, '.ix-admin .bandeau.encode{display:none !important}', '.ix-admin .bandeau.encode,.ix-admin .bandeau.erreur{display:none !important}', 'bandeau erreur impression');
fs.writeFileSync(f, s);
console.log('bandeau d\'erreur réaffiché');
