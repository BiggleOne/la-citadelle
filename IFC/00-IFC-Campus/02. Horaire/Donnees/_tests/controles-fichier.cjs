// Contrôles du fichier lui-même, que les tests dans Chrome ne peuvent pas voir (revue de code du 20/11/2026).
// node _tests/controles-fichier.cjs <index.html>
const fs = require('fs');
const s = fs.readFileSync(process.argv[2] || 'app-nouvelle/index.html', 'utf8');
const css = [...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
const js = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
const n = re => (css.match(re) || []).length;
let ok = 0, ko = 0;
const c = (vrai, texte) => { console.log((vrai ? '  OK     ' : '  ÉCHEC  ') + texte); vrai ? ok++ : ko++; };

// Export CSV : Excel ne lit les accents que si le fichier commence par le BOM (écrit en échappement ﻿)
c(/new Blob\(\['\\ufeff' \+ lignes\.join/.test(js), 'export CSV des séances : BOM présent (accents lisibles dans Excel)');
c(/new Blob\(\['\\ufeff' \+ L\.join/.test(js), 'export CSV des attributions : BOM présent');
c(!s.includes('﻿'), 'aucun caractère BOM brut dans le fichier (seulement en échappement)');

// Safari (iPhone) : chaque réglage sans préfixe a son équivalent -webkit-
for (const p of ['text-size-adjust', 'user-select', 'print-color-adjust']) {
  const sans = n(new RegExp('(^|[{;\\s])' + p + ':', 'g')), avec = n(new RegExp('-webkit-' + p + ':', 'g'));
  c(sans > 0 && avec === sans, `${p} : ${sans} réglage(s), ${avec} avec préfixe -webkit-`);
}
// white-space : écriture comprise par tous les navigateurs (pas text-wrap-mode, trop récent)
c(n(/text-wrap-mode/g) === 0, 'aucun text-wrap-mode (white-space:nowrap compris partout)');

// Tirets longs : interdits à l'écran (seule exception : l'expression qui les remplace dans esc())
const tirets = (js.replace(/\/\[–—\]\/g/g, '').match(/[–—]/g) || []).length + (css.match(/[–—]/g) || []).length;
c(tirets === 0, `aucun tiret long dans le code affiché (${tirets})`);

// Code retiré : ne doit pas revenir
for (const [re, quoi] of [[/changerVuePlan/, 'changerVuePlan'], [/v4Legacy|data-v4-legacy/, 'planification détaillée'], [/h3-business/, 'boutons de fiche retirés'],
  [/data-v4-prevenu|D\.prevenus/, 'Prévenu'], [/ix-obsolete-tools/, 'étiquette ix-obsolete-tools'], [/\/\*TEST\*\/|test-admin/,'raccourci de test (admin sans mot de passe)'], [/data-add\b/, '+ Ajouter des cours']])
  c(!re.test(s), `${quoi} absent`);
// Une seule définition par fonction
const defs = {}; for (const m of js.matchAll(/(?:^|[\s;}])function ([A-Za-z_$][\w$]*)\s*\(/g)) defs[m[1]] = (defs[m[1]] || 0) + 1;
const doubles = Object.entries(defs).filter(([, k]) => k > 1).map(([f]) => f);
c(!doubles.length, 'aucune fonction écrite deux fois' + (doubles.length ? ' : ' + doubles.join(', ') : ''));

console.log(`\n${ok} OK, ${ko} échec(s)`); process.exit(ko ? 1 : 0);
