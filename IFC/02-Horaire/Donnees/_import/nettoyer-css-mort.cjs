// Retire les règles CSS impossibles : un sélecteur dont une classe ou un id requis n'apparaît nulle part
// dans le HTML ni dans le JavaScript ne peut jamais s'appliquer. Les classes dans :not(...) ne sont pas exigées.
// Les noms composés dynamiquement ('st-tag-' + x) sont protégés : si le préfixe apparaît suivi d'une concaténation, on garde.
// node _import/nettoyer-css-mort.cjs <entrée.html> <sortie.html>
const fs = require('fs');
const [entree, sortie] = process.argv.slice(2);
const html = fs.readFileSync(entree, 'utf8');
const corpus = html.replace(/<style[^>]*>[\s\S]*?<\/style>/g, ' ');
const present = new Map();
const existe = t => {
  if (present.has(t)) return present.get(t);
  const re = new RegExp('(^|[^\\w-])' + t.replace(/[-]/g, '\\-') + '(?![\\w-])');
  let ok = re.test(corpus);
  if (!ok && t.includes('-')) {   // préfixe concaténé : 'st-tag-' + x, `v4-${x}`, "gr-" + type
    for (let i = t.lastIndexOf('-'); i > 0 && !ok; i = t.lastIndexOf('-', i - 1)) {
      const pre = t.slice(0, i + 1);
      ok = [pre + "'", pre + '"', pre + '${', pre + '`'].some(x => corpus.includes(x));
    }
  }
  present.set(t, ok); return ok;
};
const sansNot = s => { let out = '', d = 0; for (let i = 0; i < s.length; i++) { if (s.startsWith(':not(', i) && d === 0) { let k = i + 5, n = 1; while (k < s.length && n) { if (s[k] === '(') n++; else if (s[k] === ')') n--; k++; } i = k - 1; continue; } out += s[i]; } return out; };
const possible = sel => { const s = sansNot(sel); const cls = [...s.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map(m => m[1]), ids = [...s.matchAll(/#(-?[_a-zA-Z][\w-]*)/g)].map(m => m[1]).filter(x => !/^[0-9a-f]{3,8}$/i.test(x)); return [...cls, ...ids].every(existe); };
const stats = {regles: 0, retirees: 0, selecteursRetires: 0, octets: 0, exemples: []};
function nettoyer(css){
  let out = '', i = 0;
  while (i < css.length) {
    if (/\s/.test(css[i])) { out += css[i]; i++; continue; }
    if (css.startsWith('/*', i)) { const k = css.indexOf('*/', i + 2); out += css.slice(i, k + 2); i = k + 2; continue; }
    const ouv = css.indexOf('{', i); if (ouv < 0) { out += css.slice(i); break; }
    const tete = css.slice(i, ouv);
    let k = ouv + 1, n = 1; while (k < css.length && n) { if (css.startsWith('/*', k)) { k = css.indexOf('*/', k + 2) + 2; continue; } if (css[k] === '{') n++; else if (css[k] === '}') n--; k++; }
    const corps = css.slice(ouv + 1, k - 1), t = tete.trim();
    if (/^@(media|supports|layer|container)/.test(t)) { const c = nettoyer(corps); out += c.trim() ? tete + '{' + c + '}' : ''; if (!c.trim()) stats.octets += k - i; }
    else if (t.startsWith('@')) out += css.slice(i, k);
    else {
      stats.regles++;
      const sels = t.split(/,(?![^(]*\))/).map(s => s.trim()).filter(Boolean), gardes = sels.filter(possible);
      if (!gardes.length) { stats.retirees++; stats.octets += k - i; if (stats.exemples.length < 25) stats.exemples.push(t.slice(0, 70)); }
      else if (gardes.length === sels.length) out += css.slice(i, k);
      else { stats.selecteursRetires += sels.length - gardes.length; out += gardes.join(',') + '{' + corps + '}'; }
    }
    i = k;
  }
  return out;
}
const res = html.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, css, c) => a + nettoyer(css) + c);
fs.writeFileSync(sortie, res);
console.log(`${stats.retirees} règles retirées sur ${stats.regles}, ${stats.selecteursRetires} sélecteurs retirés dans des listes, ${Math.round((html.length - res.length) / 1024)} Ko de moins`);
console.log('exemples :', stats.exemples.join(' | '));
