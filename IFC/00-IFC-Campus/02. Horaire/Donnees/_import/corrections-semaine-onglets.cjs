// Boutons de semaine dans la barre des onglets (demande du Directeur, 03/12/2026).
// Avant : ← S47 · 16 nov.-20 nov. → et le bouton rouge « Cette semaine » tout en haut à droite, loin des onglets
// Semaine · Toute l'année · Parcours ; beaucoup de personnes ne les trouvaient pas.
// Maintenant, sur une fiche en vue Semaine : les mêmes boutons juste après les onglets, dans la barre qui reste
// collée en haut pendant le défilement ; ceux du haut sont masqués sur toutes les vues d'une fiche (en Année et
// Parcours la semaine ne sert pas ; l'Année a son bouton « Aller à cette semaine »). Ailleurs (accueil, locaux...) rien ne change.
// Mêmes boutons data-sem que ceux du haut : le moteur de navigation n'est pas touché.
// Changer de semaine ne fait plus de blanc : pas de fondu d'entrée si la fiche et la vue restent les mêmes ;
// depuis la bande repliée, elle reste repliée.
// node _import/corrections-semaine-onglets.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');
if (s.includes('semaine-onglets 03/12/2026')) throw new Error('déjà appliqué');
for (const r of ['function ixWeekLabel(', "const sm = t.closest('[data-sem]')", 'class="v4-tabs"', 'data-v4-tab=']) if (!s.includes(r)) throw new Error('repère introuvable : ' + r);

function stNavInstaller() {
  const nav = () => {
    const t = document.querySelector('.v4-tabs');
    if (!t || etat.page !== 'entite' || etat.vue !== 'semaine' || t.querySelector('.st-nav-sem')) return;
    const onglets = [...t.children].find(x => x.tagName === 'DIV' && x.querySelector('[data-v4-tab]')); if (!onglets) return;
    onglets.insertAdjacentHTML('afterend', `<div class="st-nav-sem" role="group" aria-label="Changer de semaine">`
      + `<button type="button" class="st-nav-fl" data-sem="-7" aria-label="Semaine précédente" title="Semaine précédente">←</button>`
      + `<button type="button" class="st-nav-lab" data-sem="0" title="Revenir à cette semaine">${ixWeekLabel()}</button>`
      + `<button type="button" class="st-nav-fl" data-sem="7" aria-label="Semaine suivante" title="Semaine suivante">→</button>`
      + (etat.semaine !== lundi(AUJOURDHUI) ? `<button type="button" class="st-nav-now" data-sem="0">Cette semaine</button>` : '') + `</div>`);
  };
  // pas de fondu d'entrée (#app > * : animation « entree ») quand on reste sur la même fiche et la même vue :
  // changer de semaine faisait passer la page par un blanc (signalé par le Directeur le 03/12/2026)
  let cle0 = '';
  const avant = rendre;
  rendre = function () {
    const cle = [etat.page, etat.type, etat.id, etat.vue].join('|');
    document.documentElement.classList.toggle('st-sans-entree', cle === cle0); cle0 = cle;
    const r = avant.apply(this, arguments); nav(); return r;
  };
  // depuis la bande repliée, changer de semaine la garde repliée (même règle que ‹ › et les onglets)
  window.addEventListener('click', e => { if (e.target.closest && e.target.closest('.st-nav-sem [data-sem]') && typeof ST === 'object') ST.garder = true; }, true);
  nav();
}

const css = `
/* semaine-onglets 03/12/2026 : boutons de semaine à côté des onglets */
body:has(.v4-tabs [data-v4-tab]) > header .ix-week{display:none !important}
.st-nav-sem{display:inline-flex;align-items:center;gap:6px;margin-left:14px;padding-left:14px;border-left:1.5px solid color-mix(in srgb,currentColor 25%,transparent)}
.st-nav-sem .st-nav-fl{width:36px;height:36px;padding:0;border-radius:50%;border:1.5px solid currentColor;background:transparent;color:inherit;font-size:16px;line-height:1;cursor:pointer;flex-shrink:0}
.st-nav-sem .st-nav-fl:hover{background:var(--encre,#0E0E0E);color:var(--fond,#F2F0EA)}
[data-theme="sombre"] .st-nav-sem .st-nav-fl:hover{background:#F2F0EA;color:#0E0E0E}
.st-nav-sem .st-nav-lab{padding:4px 6px;border:0;background:transparent;color:inherit;font-family:"JetBrains Mono",monospace;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer}
.st-nav-sem .st-nav-lab:hover{text-decoration:underline;text-underline-offset:3px}
.st-nav-sem .st-nav-now{padding:7px 13px;border-radius:999px;border:1.5px solid #C4291D;background:#C4291D;color:#FFFFFF;font-size:14px;white-space:nowrap;cursor:pointer}
.v4-tabs:has(.st-nav-sem) > small{display:none}
html.st-sans-entree #app > *{animation:none !important}
@media print{.st-nav-sem{display:none !important}}
@media (max-width:700px){
.st-nav-sem{flex:1 1 100%;justify-content:center;margin-left:0;padding-left:0;border-left:0}
.st-nav-sem .st-nav-fl{width:34px;height:34px}
}
`;
{ const i = s.lastIndexOf('</style>'); s = s.slice(0, i) + css + s.slice(i); }
{ const i = s.lastIndexOf('</script>'); s = s.slice(0, i) + `\n// semaine-onglets 03/12/2026\n(${stNavInstaller.toString()})();\n` + s.slice(i); }

const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`semaine : boutons dans la barre des onglets (${nb} scripts valides)`);
