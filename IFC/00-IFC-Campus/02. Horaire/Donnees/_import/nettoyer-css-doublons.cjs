// Retire les déclarations CSS écrasées à coup sûr : même sélecteur (texte identique), même contexte @media,
// même propriété redéclarée plus loin avec une priorité au moins égale (!important ou non).
// La cascade garantit que seule la dernière s'applique : l'ancienne ne sert à rien. Les règles devenues vides sont retirées.
// Les feuilles sont prises dans l'ordre du document (l'ordre de la cascade). Rien n'est réordonné.
// node _import/nettoyer-css-doublons.cjs <entrée.html> <sortie.html>
const fs = require('fs');
const [entree, sortie] = process.argv.slice(2);
const html = fs.readFileSync(entree, 'utf8');
const blocs = [...html.matchAll(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g)];
// 1. analyse : liste ordonnée des règles { feuille, debut/fin du corps, contexte, selecteur, declarations }
const regles = [];
function parcourir(css, feuille, base, contexte){
  let i = 0;
  while (i < css.length) {
    if (/\s/.test(css[i])) { i++; continue; }
    if (css.startsWith('/*', i)) { i = css.indexOf('*/', i + 2) + 2; continue; }
    const ouv = css.indexOf('{', i); if (ouv < 0) break;
    let k = ouv + 1, n = 1; while (k < css.length && n) { if (css.startsWith('/*', k)) { k = css.indexOf('*/', k + 2) + 2; continue; } if (css[k] === '{') n++; else if (css[k] === '}') n--; k++; }
    const tete = css.slice(i, ouv).replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' ');
    if (/^@(media|supports)/.test(tete)) parcourir(css.slice(ouv + 1, k - 1), feuille, base + ouv + 1, contexte + '|' + tete);
    else if (!tete.startsWith('@')) regles.push({feuille, debut: base + ouv + 1, fin: base + k - 1, contexte, sel: tete, corps: css.slice(ouv + 1, k - 1)});
    i = k;
  }
}
blocs.forEach((m, f) => parcourir(m[2], f, 0, ''));
const decl = corps => { const out = []; let d = 0, cur = '', q = null; for (const c of corps) { if (q) { cur += c; if (c === q) q = null; continue; } if (c === '"' || c === "'") { q = c; cur += c; continue; } if (c === '(') d++; if (c === ')') d--; if (c === ';' && d === 0) { out.push(cur); cur = ''; continue; } cur += c; } if (cur.trim()) out.push(cur); return out; };
// 2. de la fin vers le début : une déclaration est morte si la même clé (contexte + sélecteur + propriété) a déjà été vue plus loin avec priorité >= à la sienne
const vu = new Map(); let mortes = 0;
for (let r = regles.length - 1; r >= 0; r--) {
  const R = regles[r]; const parts = decl(R.corps); const garder = [];
  for (let j = parts.length - 1; j >= 0; j--) {
    const p = parts[j], m = /^\s*([-\w]+)\s*:([\s\S]*)$/.exec(p);
    if (!m || m[1].startsWith('--')) { garder.unshift(p); continue; }   // variables : gardées (elles se lisent autrement)
    const imp = /!\s*important\s*$/i.test(m[2]), cle = R.contexte + '#' + R.sel + '#' + m[1].toLowerCase();
    const plusLoin = vu.get(cle);
    if (plusLoin !== undefined && (plusLoin || !imp)) { mortes++; continue; }
    vu.set(cle, plusLoin || imp); garder.unshift(p);
  }
  R.nouveau = garder.map(x => x.trim()).filter(Boolean).join(';');
}
// 3. réécriture : seulement les corps changés
const parFeuille = blocs.map(() => []);
regles.forEach(R => { if (R.nouveau !== decl(R.corps).map(x => x.trim()).filter(Boolean).join(';')) parFeuille[R.feuille].push(R); });
let k = 0;
const res = html.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, css, c) => {
  const l = parFeuille[k++].sort((x, y) => y.debut - x.debut);
  for (const R of l) css = css.slice(0, R.debut) + R.nouveau + css.slice(R.fin);
  return a + css + c;
});
fs.writeFileSync(sortie, res);
console.log(`${mortes} déclarations écrasées retirées, ${Math.round((html.length - res.length) / 1024)} Ko de moins`);
