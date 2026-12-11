// Menu (demande du Directeur, 20/11/2026) : « Sections » et « Profs » ouvraient la même page « Quel horaire ? ».
// - une seule entrée « Tous les horaires » (la page élèves garde « Sections », elle n'a que les sections) ;
// - sur téléphone (colonnes l'une sous l'autre), onglets Sections | Profs en haut de la page.
// node _import/corrections-menu-index.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {remplacerUneFois: r1, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');

// 1. menu : une seule entrée
s = r1(s, `row('Sections',D.sections.length,'data-ix-index="section"')}\${ixPublic()?'':row('Profs',D.profs.length,'data-ix-index="prof"')}`,
  `ixPublic()?row('Sections',D.sections.length,'data-ix-index'):row('Tous les horaires','→','data-ix-index','Sections et profs')}`, 'entrées du menu');
// le saut vers la colonne des profs n'a plus d'entrée qui le demande
s = r1(s, "etat.indexCible=t.closest('[data-ix-index]').dataset.ixIndex;", '', 'cible de la page');
s = r1(s, "if(etat.indexCible==='prof')document.querySelectorAll('.ix-index-col')[1]?.scrollIntoView({block:'start'});", '', 'saut vers les profs');

// 2. téléphone : onglets Sections | Profs
const css = `
.st-index-onglets{display:none}
@media (max-width:700px){
.st-index-onglets{display:flex;gap:8px;margin:0 0 4px}
.st-index-onglets button{flex:1;border:1.5px solid var(--encre);border-radius:999px;background:var(--surface);color:var(--encre);font:600 14px/1 inherit;padding:10px 12px;cursor:pointer}
.st-index-onglets button small{font-weight:400;margin-left:4px}
.st-index-onglets button[aria-selected="true"]{background:var(--encre);color:var(--surface)}
.ix-index-columns.st-voir-section>.ix-index-col:nth-child(2),.ix-index-columns.st-voir-prof>.ix-index-col:nth-child(1){display:none}
}
`;
{ const i = s.lastIndexOf('</style>'); if (i < 0) throw new Error('feuille de style introuvable'); s = s.slice(0, i) + css + s.slice(i); }
const js = `
/* ---------- Page « Quel horaire ? » sur téléphone : onglets Sections | Profs ----------
   Sur ordinateur les deux colonnes sont côte à côte ; sur téléphone elles sont l'une sous l'autre :
   les onglets évitent de faire défiler toutes les sections pour atteindre les profs. */
const ST_INDEX = {voir: 'section'};
const stIndex = PAGES.index;
PAGES.index = function(){
  const h = stIndex();
  if (ixPublic() || !h.includes('<div class="ix-index-columns">')) return h;
  const onglet = (v, nom, n) => \`<button type="button" role="tab" data-st-index="\${v}" aria-selected="\${ST_INDEX.voir === v}">\${nom}<small>\${n}</small></button>\`;
  return h.replace('<div class="ix-index-columns">', \`<div class="st-index-onglets" role="tablist" aria-label="Choisir la liste">\${onglet('section', 'Sections', D.sections.length)}\${onglet('prof', 'Profs', profsNoms().length)}</div><div class="ix-index-columns st-voir-\${ST_INDEX.voir}">\`);
};
window.addEventListener('click', e => {
  const b = e.target.closest('[data-st-index]'); if (!b) return;
  e.preventDefault(); e.stopImmediatePropagation(); ST_INDEX.voir = b.dataset.stIndex; rendre();
}, true);
window.addEventListener('click', e => { if (e.target.closest('[data-ix-index]')) ST_INDEX.voir = 'section'; }, true);   // le menu rouvre sur les sections
`;
s = r1(s, '\ndemarrer();\n</script>', js + '\ndemarrer();\n</script>', 'fin du script');
for (const re of [/data-ix-index="prof"/, /indexCible/]) if (re.test(s)) throw new Error(re + ' encore présent');
const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`menu et page « Quel horaire ? » corrigés (${nb} scripts valides)`);
