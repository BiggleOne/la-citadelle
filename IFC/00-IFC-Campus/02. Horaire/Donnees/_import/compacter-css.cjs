// Compacte les feuilles de style internes : retire les espaces superflus après « : », « ; », « , » et autour
// des accolades, hors texte entre guillemets. Aucune règle n'est modifiée (sélecteurs et valeurs identiques).
// node _import/compacter-css.cjs <entrée.html> <sortie.html>
const fs = require('fs');
const [entree, sortie] = process.argv.slice(2);
const html = fs.readFileSync(entree, 'utf8');
function compacter(css){
  let out = '', q = null;
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (q) { out += c; if (c === '\\') { out += css[++i]; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; out += c; continue; }
    if (/\s/.test(c)) {
      const prec = out[out.length - 1] || '', suiv = css.slice(i).match(/^\s*(.)/)?.[1] || '';
      while (i + 1 < css.length && /\s/.test(css[i + 1])) i++;
      if ('{};,:\n'.includes(prec) || '{};'.includes(suiv) || prec === '') continue;   // espace inutile
      out += ' '; continue;
    }
    out += c;
  }
  return out.replace(/;}/g, '}');
}
// Règles précédées d'un caractère invisible BOM (début des fichiers _import/*.css concaténés) : en CSS, ce caractère
// fait partie du sélecteur, la règle ne s'est donc jamais appliquée. On la supprime (le rendu validé est sans elle).
let bom = 0;
const sansBom = css => css.replace(/﻿[^{}]*\{[^{}]*\}/g, () => { bom++; return ''; });
const res = html.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, css, c) => a + compacter(sansBom(css)) + c)
  .replace(/(<script>)([\s\S]*?)(<\/script>)/g, (m, a, js, c) => a + js.replace(/﻿/g, '') + c);   // en JS, simple espace
if (bom) console.log(`${bom} règles mortes (BOM) supprimées`);
fs.writeFileSync(sortie, res);
console.log(`${Math.round(html.length / 1024)} Ko → ${Math.round(res.length / 1024)} Ko`);
