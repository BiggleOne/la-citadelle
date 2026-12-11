// Outils communs du nettoyage : retirer une fonction ou un bloc en suivant les accolades
// (les chaînes, gabarits `${}` et commentaires sont ignorés), vérifier la syntaxe du JavaScript de la page.
const vm = require('vm');
function finBloc(s, ouv){   // ouv = index de « { » ; renvoie l'index juste après la « } » correspondante
  let i = ouv, n = 0, pile = [];
  for (; i < s.length; i++) {
    const c = s[i], mode = pile.at(-1);
    if (mode === "'" || mode === '"') { if (c === '\\') i++; else if (c === mode) pile.pop(); continue; }
    if (mode === '`') { if (c === '\\') i++; else if (c === '`') pile.pop(); else if (c === '$' && s[i + 1] === '{') { pile.push('${'); i++; n++; } continue; }
    if (s.startsWith('//', i) && mode !== '`') { const k = s.indexOf('\n', i); i = k < 0 ? s.length : k; continue; }
    if (s.startsWith('/*', i)) { i = s.indexOf('*/', i + 2) + 1; continue; }
    if (c === "'" || c === '"' || c === '`') { pile.push(c); continue; }
    if (c === '/') {   // expression régulière : « / » après un opérateur, une ponctuation ou return
      let k = i - 1; while (k >= 0 && /\s/.test(s[k])) k--;
      const avant = s[k] || '', mot = s.slice(Math.max(0, k - 5), k + 1);
      if (/[(,=:[!&|?{};+\-*%<>~^]/.test(avant) || /\breturn$/.test(mot) || k < 0) {
        let j = i + 1, classe = false;
        for (; j < s.length; j++) { const d = s[j]; if (d === '\\') { j++; continue; } if (d === '[') classe = true; else if (d === ']') classe = false; else if (d === '/' && !classe) break; else if (d === '\n') { j = -1; break; } }
        if (j > 0) { i = j; while (/[a-z]/i.test(s[i + 1] || '')) i++; continue; }
      }
    }
    if (c === '{') { n++; if (mode === '${') pile.push('{'); continue; }
    if (c === '}') { n--; if (pile.at(-1) === '{') pile.pop(); else if (pile.at(-1) === '${') pile.pop(); if (n === 0) return i + 1; }
  }
  throw new Error('accolade fermante introuvable');
}
function retirerFonction(s, nom){
  const re = new RegExp('(\\n|[};])[ \\t]*(async )?function ' + nom + '\\(');   // en début de ligne ou collée après « } » / « ; »
  const m = re.exec(s); if (!m) throw new Error('fonction ' + nom + ' introuvable');
  const debut = m.index + (m[1] === '\n' ? 0 : 1);   // on garde la « } » ou le « ; » qui précède
  const ouv = s.indexOf('{', m.index + m[0].length); const fin = finBloc(s, ouv);
  if (re.exec(s.slice(fin))) throw new Error('fonction ' + nom + ' définie plusieurs fois');
  return s.slice(0, debut) + (m[1] === '\n' ? '' : '\n') + s.slice(fin);
}
function retirerEntre(s, debut, finTexte, nom){   // retire de « debut » jusqu'à la fin de « finTexte » (inclus), une seule occurrence
  const i = s.indexOf(debut); if (i < 0 || s.indexOf(debut, i + 1) >= 0) throw new Error(nom + ' : début introuvable ou multiple');
  const j = s.indexOf(finTexte, i); if (j < 0) throw new Error(nom + ' : fin introuvable');
  return s.slice(0, i) + s.slice(j + finTexte.length);
}
function remplacerUneFois(s, a, b, nom){ const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${nom} : trouvé ${n} fois`); return s.replace(a, b); }
function verifierSyntaxe(html){
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  scripts.forEach((js, k) => { try { new vm.Script(js, {filename: 'script' + k}); } catch(e) { throw new Error('syntaxe JS invalide (script ' + k + ') : ' + e.message); } });
  return scripts.length;
}
module.exports = {finBloc, retirerFonction, retirerEntre, remplacerUneFois, verifierSyntaxe};
