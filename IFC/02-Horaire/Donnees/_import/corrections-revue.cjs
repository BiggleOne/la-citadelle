// Corrections après la revue de code du 20/11/2026 (app-nouvelle/index.html).
// 1 BOM de l'export CSV ; 2 réglages Safari et white-space perdus à la réécriture des styles par Chrome ;
// 3 appel à changerVuePlan (supprimée) ; 4 message de la grille seulement si elle s'ouvre ;
// 5 tirets longs à l'écran ; 6-8 code mort (première version de fonctions remplacées, boutons fabriqués puis effacés,
// étiquette sans style, affichages intermédiaires au chargement).
// node _import/corrections-revue.cjs <fichier.html>
const fs = require('fs');
const {retirerFonction, remplacerUneFois: r1, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n'); const avant = s.length;   // fins de ligne Windows, remises à l'écriture
const compter = (motif) => (s.match(motif) || []).length;

// 1. export CSV : BOM écrit en échappement, pour qu'aucun nettoyage ne puisse plus l'effacer
s = r1(s, "new Blob(['' + lignes.join('\\r\\n')]", "new Blob(['\\ufeff' + lignes.join('\\r\\n')]", 'BOM export CSV');

// 2. styles : préfixes Safari et écriture classique de white-space (comprise partout)
s = s.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, css, c) => a + css
  .replace(/(^|[{;])text-size-adjust:/g, '$1-webkit-text-size-adjust:100%;text-size-adjust:')
  .replace(/(^|[{;])user-select:none/g, '$1-webkit-user-select:none;user-select:none')
  .replace(/(^|[{;])print-color-adjust:exact/g, '$1-webkit-print-color-adjust:exact;print-color-adjust:exact')
  .replace(/text-wrap-mode:nowrap/g, 'white-space:nowrap')
  .replace(/text-wrap-mode:wrap/g, 'white-space:normal') + c);
if (compter(/text-wrap-mode/g)) throw new Error('text-wrap-mode restant');

// 3. clic [data-vue] : la fonction appelée n'existe plus, aucun bouton ne l'émet
s = r1(s, "\n  const vc = t.closest('[data-vue]'); if (vc) return changerVuePlan(vc.dataset.vue);", '', 'changerVuePlan');
// [data-add] n'est plus émis nulle part (« + Ajouter des cours » retiré, pas de « + » sur les cases libres)
s = r1(s, "\n  const ad = t.closest('[data-add]'); if (ad){ const [dt, pl] = ad.dataset.add.split('|'); return ouvrirAjout(dt || null, pl || null); }", '', 'clic data-add');

// 4. message seulement si la grille s'ouvre vraiment
s = r1(s, "  if (!etat.admin || PUBLIC) return;\n  const ici", "  if (!etat.admin || PUBLIC) return false;\n  const ici", 'stOuvrirGrille admin');
s = r1(s, "  if (!id) return;\n  try { ixToggleTools(false); }", "  if (!id) return false;\n  try { ixToggleTools(false); }", 'stOuvrirGrille id');
s = r1(s, "  if (!etat.encodage) activerEncodage();   // « Encoder dans la grille » : on passe directement en mode encodage\n}",
  "  if (!etat.encodage) activerEncodage();   // « Encoder dans la grille » : on passe directement en mode encodage\n  return true;\n}", 'stOuvrirGrille fin');
s = r1(s, "function ouvrirAjout(){\n  stOuvrirGrille();\n  toast(", "function ouvrirAjout(){\n  if (stOuvrirGrille()) toast(", 'ouvrirAjout');

// 5. tirets longs affichés
s = r1(s, '${hh(s.debut)}–${hh(s.fin)}', '${hh(s.debut)}-${hh(s.fin)}', 'tiret frise');
s = r1(s, '${ixDate(etat.semaine)}–${ixDate(', '${ixDate(etat.semaine)}-${ixDate(', 'tiret semaine');
s = r1(s, "esc(s.local||'—')", "esc(s.local||'-')", 'tiret local vide');

// 6. premières versions jamais utilisées : on garde la dernière, écrite comme seule définition
for (const nom of ['ixMatrix', 'ixToggleTools', 'v4Pending', 'v4Notify', 'v4Absences']) {
  s = retirerFonction(s, nom);
  const re = new RegExp('\\n' + nom + ' ?= ?function ?\\(');
  const m = re.exec(s); if (!m) throw new Error('nouvelle version de ' + nom + ' introuvable');
  s = s.slice(0, m.index) + '\nfunction ' + nom + '(' + s.slice(m.index + m[0].length);
}
// affichages intermédiaires au chargement : seul le dernier rendre() (fin du script) compte
{ const l = s.split('\nrendre();\n').length - 1; if (l !== 4) throw new Error('rendre() au chargement : ' + l);
  let k = 0; s = s.replace(/\nrendre\(\);\n/g, m => (++k < 4 ? '\n' : m)); }
for (const fin of ["etat.vue='semaine';rendre();\n", "{passive:true});rendre();\n", "e.target.click();}});rendre();\n"])
  s = r1(s, fin, fin.replace('rendre();', ''), 'rendre() intermédiaire');

// 7. boutons « Planifier / déplacer / comparer », « + Ajouter des cours » et navigation fabriqués puis effacés
s = r1(s, `\${etat.admin?'<div class="v4-help"><button class="ix-pill" data-v4-legacy>Planification détaillée / comparaison section et prof</button></div>':''}`, '', 'v4-help');
s = r1(s, `h=h.replace(/<div class="v4-help"><button class="ix-pill" data-v4-legacy>Planification détaillée[\\s\\S]*?<\\/div>/,'');if(etat.v4Legacy)return h;`, '', 'metierEntity début');
{ const a = "const t=etat.type,id=etat.id,choix=", b = `h=h.replace('<div class="v4-tabs">',nav+'<div class="v4-tabs">')`;
  const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0 || s.indexOf(a, i + 1) >= 0 || j - i > 3000) throw new Error('navigation metierEntity');
  s = s.slice(0, i) + 'h=h' + s.slice(j + b.length); }
s = r1(s, 'let h=h3Entity();if(etat.v4Legacy)return h;', 'let h=h3Entity();', 'h3Entity legacy');
s = r1(s, `h=h.replace(/<div class="v4-actions"><button class="ix-pill" data-basc=[\\s\\S]*?<\\/div>/,'');`, '', 'h3Entity retrait navigation');
s = r1(s, `if(etat.admin)h=h.replace('<div class="v4-tabs">','<div class="h3-business"><button class="ix-pill" data-v4-legacy>Planifier / déplacer / comparer</button>'+(etat.encodage?'<button class="ix-pill" data-add="|">+ Ajouter des cours</button>':'')+'</div><div class="v4-tabs">');`, '', 'h3-business');
s = r1(s, `\n  // plus de planification, de comparaison ni d'ajout depuis la fiche\n  h = h.replace(/<div class="h3-business">[\\s\\S]*?<\\/div>(?=<div class="v4-tabs">)/, '');\n`, '\n', 'retrait h3-business');
s = r1(s, "etat.v4Legacy=false;if(type==='prof'", "if(type==='prof'", 'v4Legacy ouvrir');
s = r1(s, "etat.vue=b.dataset.v4Tab;etat.v4Legacy=false;", "etat.vue=b.dataset.v4Tab;", 'v4Legacy onglet');
s = r1(s, "\n  etat.v4Legacy = false;", '', 'v4Legacy stabilisation');
s = r1(s, "etat.page==='entite'&&!etat.v4Legacy)", "etat.page==='entite')", 'v4Legacy classe');
s = r1(s, "\n  if (e.target.closest('[data-v4-legacy]')) { e.preventDefault(); e.stopImmediatePropagation(); }   // planification retirée", '', 'clic data-v4-legacy');
// styles des éléments disparus
s = r1(s, '.h3-business{display:flex;gap:12px;padding:18px 40px 0px;flex-wrap:wrap}', '', 'css h3-business');
s = r1(s, '.h3-business,.v4-tabs{', '.v4-tabs{', 'css h3-business liste');

// 8. étiquette ajoutée au menu à chaque affichage, sans aucun style
s = r1(s, "ixRenderMenu();ixTools.classList.add('ix-obsolete-tools');ixMenuRefresh()", 'ixRenderMenu();ixMenuRefresh()', 'ix-obsolete-tools');

for (const motif of [/changerVuePlan/g, /v4Legacy/g, /data-v4-legacy/g, /h3-business/g, /ix-obsolete/g, /data-add/g, /data-prevenu|data-v4-prevenu/g])
  if (compter(motif)) throw new Error(`${motif} encore présent ${compter(motif)} fois`);
const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`corrections appliquées : ${Math.round(avant / 1024)} Ko → ${Math.round(s.length / 1024)} Ko, syntaxe JS valide (${nb} scripts)`);
console.log(`préfixes : text-size ${compter(/-webkit-text-size-adjust/g)}, user-select ${compter(/-webkit-user-select/g)}, print ${compter(/-webkit-print-color-adjust/g)} ; white-space ${compter(/white-space:/g)}`);
