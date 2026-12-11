// Renomme un local dans les données en service (Prive + Public), avec archive préalable.
// Usage (depuis Donnees) : node _import/renommer-local.cjs <ancien> <nouveau> [--essai]
// --essai : affiche ce qui changerait, n'écrit rien.
'use strict';
const fs = require('fs');
const path = require('path');

const [ancien, nouveau] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const essai = process.argv.includes('--essai');
if (!ancien || !nouveau) { console.error('Usage : node _import/renommer-local.cjs <ancien> <nouveau> [--essai]'); process.exit(1); }

const racine = path.resolve(__dirname, '..', '..');           // 02. Horaire
const fichiers = ['Prive', 'Public'].map(d => path.join(racine, d, 'donnees.js'));
const PREFIXE = 'window.DONNEES = ';

function lire(f) {
  const t = fs.readFileSync(f, 'utf8');
  if (!t.startsWith(PREFIXE) || !t.endsWith('};\n')) throw new Error('Format inattendu : ' + f);
  const d = JSON.parse(t.slice(PREFIXE.length, -2));
  if (PREFIXE + JSON.stringify(d) + ';\n' !== t) throw new Error('Réécriture non identique : ' + f);
  return { t, d };
}
const ecrire = d => PREFIXE + JSON.stringify(d) + ';\n';

const maintenant = new Date();
const p2 = n => String(n).padStart(2, '0');
const quand = `${maintenant.getFullYear()}-${p2(maintenant.getMonth() + 1)}-${p2(maintenant.getDate())}T${p2(maintenant.getHours())}:${p2(maintenant.getMinutes())}`;

const lus = fichiers.map(f => ({ f, ...lire(f) }));
for (const { f, d } of lus) {
  if (!d.locaux.some(l => l.id === ancien)) throw new Error(`Local ${ancien} absent de ${f}`);
  if (d.locaux.some(l => l.id === nouveau)) throw new Error(`Le local ${nouveau} existe déjà dans ${f} : fusion refusée`);
}

const resultats = lus.map(({ f, t, d }) => {
  let nS = 0, nSec = 0;
  d.locaux.forEach(l => { if (l.id === ancien) l.id = nouveau; });
  d.locaux.sort((a, b) => a.id.localeCompare(b.id, 'fr', { numeric: true }));
  d.sections.forEach(s => { if (s.local === ancien) { s.local = nouveau; nSec++; } });
  d.seances.forEach(s => { if (s.local === ancien) { s.local = nouveau; nS++; } });
  const quoi = `Locaux : le local ${ancien} devient le ${nouveau} (${nS} séances, ${nSec} section${nSec > 1 ? 's' : ''})`;
  if (Array.isArray(d.journal)) d.journal.unshift({ quand, quoi });
  if (Array.isArray(d.changements)) d.changements.unshift({ quand, quoi });
  d.maj = quand;
  return { f, t, n: ecrire(d), nS, nSec, d };
});

for (const r of resultats) console.log(`${path.relative(racine, r.f)} : ${r.nS} séances, ${r.nSec} section(s)`);
if (essai) { console.log('Essai : rien écrit.'); process.exit(0); }

// Archive avant écriture
const archive = path.join(racine, '_archives', `${quand.slice(0, 10)}_local-${ancien}-${nouveau}`);
for (const r of resultats) {
  const dest = path.join(archive, path.basename(path.dirname(r.f)), 'donnees.js');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(r.f, dest);
  if (fs.readFileSync(dest, 'utf8') !== r.t) throw new Error('Archive non conforme : ' + dest);
}
fs.writeFileSync(path.join(archive, 'LISEZ-MOI.md'),
`# Local ${ancien} renommé ${nouveau} (${quand.slice(0, 10)})

- Quoi : \`Prive/donnees.js\` et \`Public/donnees.js\` tels qu'ils étaient avant le renommage.
- Pourquoi : demande du Directeur, le local ${ancien} devient le ${nouveau}.
- Remplacé par : les mêmes fichiers dans \`Prive\` et \`Public\`, local ${nouveau} partout (${resultats[0].nS} séances, ${resultats[0].nSec} section).
- Retour en arrière : recopier ces deux fichiers à leur place, appli fermée.
- Script : \`Donnees/_import/renommer-local.cjs\`.
`, 'utf8');

for (const r of resultats) {
  fs.writeFileSync(r.f, r.n, 'utf8');
  const relu = lire(r.f).d;
  const restes = relu.seances.filter(s => s.local === ancien).length + relu.sections.filter(s => s.local === ancien).length + relu.locaux.filter(l => l.id === ancien).length;
  if (restes) throw new Error(`Il reste ${restes} mentions du ${ancien} dans ${r.f}`);
  if (relu.seances.length !== r.d.seances.length) throw new Error('Nombre de séances changé : ' + r.f);
}
console.log('Écrit et vérifié. Archive : ' + path.relative(racine, archive));
