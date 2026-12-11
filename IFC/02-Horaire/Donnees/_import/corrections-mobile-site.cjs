// Téléphone (moins de 700 px) : plus d'horaire à l'écran (demande du Directeur, 02/12/2026).
// Rien ne change sur ordinateur : toutes les règles sont dans @media (max-width:700px).
// 1. barre du haut sur deux lignes compactes, qui défile avec la page (seuls les onglets restent collés) ;
// 2. en-tête de la fiche resserré ; 3. Semaine : cartes compactes (toute la journée sur un écran) ;
// 4. Toute l'année dans la largeur de l'écran : un jour = trois cases empilées (matin, après-midi, soir) ;
//    légende sur une ligne en bas, dépliée au toucher ; 5. Parcours en pleine largeur (cours, puis sa barre).
// node _import/corrections-mobile-site.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');
if (s.includes('/* mobile-site 02/12/2026 */')) throw new Error('déjà appliqué');

const css = `
/* mobile-site 02/12/2026 */
@media (max-width:700px){
/* 1. barre du haut : deux lignes, défile avec la page */
body > header{position:relative !important;grid-template-columns:minmax(0,1fr) auto !important;grid-template-rows:auto auto !important;gap:8px 12px !important;padding:10px 16px !important;align-items:center}
body > header .ix-brand-group{grid-area:1 / 1}
body > header .ix-week{grid-area:1 / 2;justify-self:end}
body > header .ix-search{grid-area:2 / 1 / auto / -1;min-height:0}
body > header .ix-search input{font-size:18px !important;padding-top:4px !important;padding-bottom:4px !important;height:auto !important}
body > header:has(.site-retour) .ix-search{grid-area:2 / 1}
body > header .site-retour{grid-area:2 / 2;align-self:center;justify-self:end;white-space:nowrap}
.v4-tabs.st-onglets{top:0 !important}
/* 2. en-tête de la fiche */
.ix-entity-head{padding:12px 16px 14px !important}
.ix-entity-head .ix-type{display:none}
.ix-entity-head h1{font-size:40px !important;line-height:1 !important;margin:2px 0 0 !important}
.ix-entity-head .ix-entity-title p{font-size:15px !important;margin-top:4px !important}
.ix-head-actions{gap:8px !important}
.ix-head-actions .h3-neighbours button,.ix-head-actions .h3-selecteur select{min-height:38px !important;padding-top:4px !important;padding-bottom:4px !important;font-size:16px !important}
.ix-head-actions .ix-pill{padding:5px 12px !important;font-size:14px !important}
.ix-related{margin-top:10px !important}
.ix-related .ix-pill{padding:4px 12px !important;font-size:15px !important}
/* onglets : une seule ligne */
.v4-tabs.st-onglets{min-height:0 !important;padding-top:6px !important;padding-bottom:6px !important;flex-wrap:wrap;row-gap:4px}
.v4-tabs.st-onglets .ix-pill{padding:5px 13px !important;font-size:15px !important}
.v4-tabs.st-onglets > small{display:none}
.v4-tabs.st-onglets > span:not(.st-mini){font-size:12px;margin-left:auto}
.v4-tabs.st-onglets + *{padding-top:8px !important}
/* 3. Semaine : cartes compactes */
.ix-frise-wrap .mjours{margin-bottom:6px !important}
.ix-frise-wrap .mjours button{padding-top:6px !important;padding-bottom:6px !important}
.ix-day.mobile-selected .ix-day-heading{margin-bottom:8px !important;padding-top:4px !important}
.ix-day.mobile-selected .ix-day-heading b{font-size:26px !important}
.ix-day.mobile-selected .ix-track{gap:8px !important}
.ix-day.mobile-selected .ix-event{height:auto !important;min-height:0 !important}
.ix-day.mobile-selected .ix-event-inner{padding:9px 14px 10px !important;gap:3px !important;min-height:0 !important}
.ix-day.mobile-selected .ix-event strong{font-size:17px !important;line-height:1.2 !important}
.ix-day.mobile-selected .ix-event-foot{margin-top:2px !important;font-size:14px !important}
.ix-day.mobile-selected .ix-event-label{top:-9px !important}
/* 4. Toute l'année dans la largeur */
.v4-scroll:has(> .v4-year),.v4-scroll:has(> .v4-path){overflow:visible !important}
.v4-year{min-width:0 !important;width:100% !important}
.v4-year-head,.v4-year-row{grid-template-columns:46px repeat(5,minmax(0,1fr)) !important;column-gap:3px !important}
.v4-year-head > span{font-size:12px !important;padding:4px 2px !important;min-width:0}
.v4-year-head > span:first-child{visibility:hidden}
.v4-year-head > span{overflow:hidden;text-overflow:clip;white-space:nowrap}
.v4-year-head small{display:none !important}
.v4-year-head::after{content:"matin, après-midi, soir : de haut en bas";grid-column:2 / -1;font-size:11px;white-space:nowrap;overflow:hidden;color:var(--gris,#5B564C);padding:0 2px 4px}
.v4-year-row{padding:4px 0 !important;min-height:0 !important}
.v4-year-date{font-size:13px !important;line-height:1.15 !important;min-width:0;padding:0 !important}
.v4-year-date small{font-size:11px !important;white-space:normal !important}
.v4-year-date em{font-size:11px !important}
.v4-year-day{grid-template-columns:minmax(0,1fr) !important;grid-template-rows:repeat(3,19px) !important;gap:2px !important;padding:0 !important;min-width:0}
.v4-year-cell{height:19px !important;min-height:0 !important;max-height:19px !important;margin:0 !important;box-sizing:border-box;min-width:0;font-size:11px !important;line-height:19px !important;padding:0 2px !important;overflow:hidden !important;white-space:nowrap !important;text-overflow:clip !important;letter-spacing:-0.4px;border-radius:3px !important}
.v4-year-holiday{font-size:11px !important;padding:2px !important;min-width:0;overflow:hidden;writing-mode:horizontal-tb}
.v4-holiday-band{font-size:12px !important;padding:6px 8px !important}
/* légende : une ligne, dépliée au toucher sur « Cours » */
.st-legende{flex-wrap:nowrap !important;overflow-x:auto !important;overflow-y:hidden !important;max-height:none !important;padding:7px 16px !important;gap:12px !important;scrollbar-width:none}
.st-legende > b{font-size:12px !important;flex:0 0 auto;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.st-legende > b::after{content:" ▴"}
.st-leg{flex:0 0 auto;gap:4px !important;font-size:12px !important}
.st-leg code{font-size:11px !important}
.st-legende:not(.st-leg-ouverte) .st-leg-nom,.st-legende:not(.st-leg-ouverte) .st-leg small{display:none !important}
.st-legende.st-leg-ouverte{flex-wrap:wrap !important;max-height:55vh !important;overflow-y:auto !important;gap:6px 14px !important}
.st-legende.st-leg-ouverte > b::after{content:" ▾"}
.st-legende.st-leg-ouverte .st-leg{flex:1 1 100%}
/* 5. Parcours en pleine largeur */
.v4-path{min-width:0 !important;width:100% !important}
.v4-path-head{grid-template-columns:minmax(0,1fr) !important}
.v4-path-head > span{display:none !important}
.v4-path-head > div{height:18px !important;font-size:11px !important}
.v4-path-head > div > span:first-child{display:none}
.v4-path-row{grid-template-columns:minmax(0,1fr) !important;gap:4px !important;padding:10px 0 !important;min-height:0 !important}
.v4-path-row > div:first-child{display:flex !important;flex-wrap:wrap;gap:0 8px;align-items:baseline}
.v4-path-row > div:first-child > *{margin:0 !important}
.v4-path-row .v4-path-name{flex:1 1 100%;font-size:15px !important;line-height:1.25 !important}
.v4-path-row > div:first-child > strong,.v4-path-row > div:first-child > small{font-size:13px !important}
.v4-gantt-track{height:28px !important;min-height:28px !important;width:100% !important;margin:2px 0 0 !important}
.v4-path-row .v4-gantt-bar{height:24px !important;top:2px !important;padding:0 6px !important;min-width:0 !important}
.v4-path-row .v4-gantt-bar > span{display:none !important}
.v4-path-row .v4-gantt-bar small{font-size:11px !important;line-height:22px !important;white-space:nowrap;overflow:hidden}
.v4-progress{justify-self:end;font-size:12px !important;white-space:nowrap;margin-top:-2px}
}
`;
// règles prioritaires sur les feuilles existantes (souvent plus précises) : préfixe « html body »
const prefixer = bloc => bloc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\})([^{}@]+)\{/g, (m, avant, sel) => avant + sel.split(',').map(p => { const q = p.trim(); return q ? (q.startsWith('body') ? 'html ' + q : 'html body ' + q) : q; }).join(',') + '{');
{ const debut = css.indexOf('{', css.indexOf('@media')) + 1, fin = css.lastIndexOf('}');
  const bloc = css.slice(0, debut) + prefixer(css.slice(debut, fin)) + css.slice(fin);
  const i = s.lastIndexOf('</style>'); s = s.slice(0, i) + bloc + s.slice(i); }

// légende : le nom du cours dans sa propre balise, pour le masquer quand la légende est repliée (même rendu sur ordinateur)
{ const avant = '<code>${esc(i.code)}</code>${esc(i.nom)}${i.section', apres = '<code>${esc(i.code)}</code><span class="st-leg-nom">${esc(i.nom)}</span>${i.section';
  if (s.split(avant).length !== 2) throw new Error('légende : repère introuvable ou en double'); s = s.replace(avant, apres); }

const js = `
// mobile-site 02/12/2026 : sur téléphone, toucher « Cours » déplie ou replie la légende de Toute l'année
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.st-legende > b'); if (b && matchMedia('(max-width:700px)').matches) b.parentElement.classList.toggle('st-leg-ouverte'); });
`;
{ const i = s.lastIndexOf('</script>'); s = s.slice(0, i) + js + s.slice(i); }

const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`téléphone : barre, en-tête, Semaine, Toute l'année, légende, Parcours (${nb} scripts valides)`);
