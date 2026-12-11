// Toute l'année : un jour par ligne, les 5 créneaux de la Grille (demande du Directeur, 03/12/2026).
// Avant : une ligne par semaine, 3 cases par jour (matin, après-midi, soir) avec seulement le code du cours,
// les noms étant dans la légende en bas. Maintenant : chaque jour d'école sur sa ligne, colonnes 08h45, 10h40,
// 13h15, 15h10 et soir ; le nom du cours écrit dans la case, avec le prof (fiche section) ou la section
// (fiche prof) et le local. Un cours qui couvre deux créneaux s'étale sur les deux. Clic sur un cours = sa fiche ;
// clic sur la barre « Semaine » = l'horaire de la semaine. Semaines sans cours et congés regroupés en une bande.
// Page élèves : aucun nom de prof (stQui est vide quand ixPublic()). Téléphone : les cours du jour empilés.
// node _import/corrections-vue-annee-jours.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');
if (s.includes('/* vue-annee-jours 03/12/2026 */')) throw new Error('déjà appliqué');

/* ---------- nouvelle vue (source copiée telle quelle dans la page) ---------- */
function v4Year(type, id) {
  const all = D.seances.filter(filtreDe(type, id)), by = {};
  all.forEach(s => (by[s.date] ||= []).push(s));
  const bounds = v4Bounds(), C = CRENEAUX, semAuj = lundi(AUJOURDHUI);
  // créneaux couverts par une séance (au moins 15 min de recouvrement), sinon le plus proche de son début
  const creneaux = s => {
    const a = min(s.debut), b = min(s.fin), r = [];
    C.forEach((c, k) => { if (Math.min(b, min(c.fin)) - Math.max(a, min(c.debut)) >= 15) r.push(k); });
    if (!r.length) { let k0 = 0; C.forEach((c, k) => { if (Math.abs(min(c.debut) - a) < Math.abs(min(C[k0].debut) - a)) k0 = k; }); r.push(k0); }
    return [r[0], r.at(-1)];
  };
  // seules les colonnes des créneaux réellement utilisés (comme la Grille) : pas de colonne Soir vide pour une section de jour
  const pris = new Set();
  all.forEach(x => { const [a, b] = creneaux(x); for (let k = a; k <= b; k++) pris.add(k); });
  const cols = pris.size ? [...pris].sort((p, q) => p - q) : C.map((c, k) => k), pos = k => cols.indexOf(k);
  const fonds = `<span class="yd-fonds">${cols.map((k, i) => `<i style="grid-column:${i + 2}"></i>`).join('')}</span>`;
  // séances d'un jour regroupées par cours : deux créneaux qui se suivent (08h45 puis 10h40) font une seule case ;
  // deux cours au même moment vont sur deux lignes ; une ligne qui ne porte que des stages reste fine
  const blocs = ss => {
    const l = [];
    for (const x of ss.slice().sort((p, q) => p.debut.localeCompare(q.debut))) {
      const [a, b] = creneaux(x), st = ixStatut(x);
      const cle = [x.ue || nomCours(x), x.type, st ? st.label : '', x.local || '', x.profs.join('|'), x.sections.join('|')].join('~');
      const g = l.find(y => y.cle === cle && y.b + 1 >= a);
      if (g) { g.b = Math.max(g.b, b); g.ss.push(x); } else l.push({cle, a, b, st, ss: [x]});
    }
    l.sort((p, q) => p.a - q.a || p.b - q.b);
    const fins = [], stages = [];
    l.forEach(g => { let k = fins.findIndex(e => e < g.a); if (k < 0) k = fins.length; fins[k] = g.b; g.ligne = k;
      stages[k] = (stages[k] ?? true) && g.ss.every(y => y.type === 'stage'); });
    return {l, lignes: fins.length ? stages.map(t => t ? 'minmax(26px,auto)' : 'minmax(44px,auto)').join(' ') : 'minmax(44px,auto)'};
  };
  const bloc = g => {
    const x = g.ss[0], stage = g.ss.every(y => y.type === 'stage');
    const fond = stage ? '#FBFAF6' : type === 'section' ? v4Color(x.ue) : sec(x.sections[0]).bord;
    const profs = [...new Set(g.ss.map(stQui).filter(Boolean))];
    const secs = [...new Set(g.ss.flatMap(y => y.sections))].map(y => sec(y).court);
    const locs = [...new Set(g.ss.map(y => y.local).filter(Boolean))];
    const qui = type === 'section' ? profs : type === 'prof' ? secs : [...secs, ...profs];
    const parts = type === 'local' ? qui : [...qui, ...locs];
    const deb = g.ss.map(y => y.debut).sort()[0], fin = g.ss.map(y => y.fin).sort().at(-1);
    const hors = deb !== C[g.a].debut || fin !== C[g.b].fin, code = stCodeUE(x), nom = stage && !/stage/i.test(nomCours(x)) ? 'Stage · ' + nomCours(x) : nomCours(x);
    const titre = [nom, code, hh(deb) + ' - ' + hh(fin), ...parts, g.st ? g.st.label : ''].filter(Boolean).join(' · ');
    return `<button class="yd-cours${g.st && g.st.cancel ? ' cancelled' : ''}${stage ? ' stage' : ''}${hors ? ' yd-hors' : ''}" data-ix-seance="${x.id}" style="grid-column:${pos(g.a) + 2} / ${pos(g.b) + 3};grid-row:${g.ligne + 1};--yd:${fond}" title="${esc(titre)}">`
      // pointillé fin à chaque limite de créneau : une case de 2 ou 3 créneaux montre ses 2 ou 3 blocs (Directeur, 03/12/2026)
      + Array.from({length: pos(g.b) - pos(g.a)}, (_, k) => `<i class="yd-sep" aria-hidden="true" style="left:calc((100% + 4px) * ${k + 1} / ${pos(g.b) - pos(g.a) + 1} - 2px)"></i>`).join('')
      + `<span class="yd-h">${hh(deb)} - ${hh(fin)}</span><b>${esc(nom)}${g.st ? `<em>${esc(g.st.label)}</em>` : ''}</b>`
      + `<small>${esc(parts.join(' · '))}${code ? ` <code>${esc(code)}</code>` : ''}</small></button>`;
  };
  const jour = j => {
    const cg = conge(j), ss = by[j] || [], cls = (j < AUJOURDHUI ? ' passe' : '') + (j === AUJOURDHUI ? ' now' : '');
    const dt = `<span class="yd-date"><b>${Maj(JOURS[js(j)].slice(0, 3))}.</b> ${jj(j)}${j === AUJOURDHUI ? '<em><span class="yd-long">aujourd’hui</span><span class="yd-court">auj.</span></em>' : ''}${cg && ss.length ? `<small>${esc(cg.label)}</small>` : ''}</span>`;
    if (cg && !ss.length) return `<div class="yd-jour yd-ferie${cls}">${dt}<span class="yd-conge">${esc(cg.label)}</span></div>`;
    if (!ss.length) return `<div class="yd-jour yd-vide${cls}">${dt}${fonds}<span class="yd-rien">pas de cours</span></div>`;
    const {l, lignes} = blocs(ss);
    return `<div class="yd-jour${cls}" style="grid-template-rows:${lignes}">${dt}${fonds}<span class="yd-liste">${l.map(bloc).join('')}</span></div>`;
  };
  // semaines : une semaine sans séance (congé ou rien de prévu) est regroupée avec les suivantes du même genre
  const rows = [];
  for (let w = lundi(bounds.du); w <= bounds.au; w = plus(w, 7)) {
    const days = [0, 1, 2, 3, 4].map(k => plus(w, k)), n = days.reduce((t, j) => t + (by[j] || []).length, 0), cg = conge(days[0]);
    const ferie = cg && days.every(j => conge(j) === cg);
    const r = n ? {w, days, n} : ferie ? {bande: true, cg, du: w, au: days[4]} : {bande: true, vide: true, du: w, au: days[4]};
    const p = rows.at(-1);
    if (r.bande && p && p.bande && (r.vide ? p.vide : p.cg === r.cg)) { p.au = days[4]; continue; }
    rows.push(r);
  }
  let mois = '', h = '';
  for (const r of rows) {
    if (r.bande) {
      h += `<div class="v4-holiday-band yd-bande">${r.vide ? `Aucun cours du ${jj(r.du)} au ${jj(r.au)}` : `${esc(r.cg.label)} · ${jj(r.cg.du)} → ${jj(r.cg.au)}`}</div>`;
      continue;
    }
    const jeudi = d(plus(r.w, 3)), m = MOIS[jeudi.getMonth()] + ' ' + jeudi.getFullYear();
    if (m !== mois) { h += `<div class="yd-mois">${Maj(m)}</div>`; mois = m; }
    // barre de semaine fine, sur une ligne ; les heures des créneaux sont dans l'en-tête collé en haut
    h += `<button class="yd-semaine${r.w === semAuj ? ' now' : ''}${r.w === etat.semaine ? ' selected' : ''}" data-semaine-annee="${r.w}" title="Voir l’horaire de cette semaine">`
      + `<b>Semaine ${v4WeekNo(r.w)}</b><span>du ${jj(r.w)} au ${jj(r.days[4])} · ${r.n} séance${r.n > 1 ? 's' : ''}${r.w === semAuj ? ' · cette semaine' : ''}</span><span class="yd-voir">voir la semaine →</span></button>`
      + r.days.map(jour).join('');
  }
  const tete = AUJOURDHUI >= bounds.du && AUJOURDHUI <= bounds.au ? `<div class="yd-tete pas-imprime"><button class="ix-pill" data-yd-auj>Aller à cette semaine ↓</button></div>` : '';
  const entete = `<div class="yd-entete" aria-hidden="true"><span></span>${cols.map(k => `<span>${k === 4 ? 'Soir · ' : ''}${hh(C[k].debut)} - ${hh(C[k].fin)}</span>`).join('')}</div>`;
  return `<div class="v4-scroll"><div class="v4-year" style="--yd-n:${cols.length}">${tete}${entete}${h}</div></div>`;
}
function ydInstaller() {
  // en-tête des créneaux collé sous les onglets : sa hauteur dépend de la barre du haut (ordinateur, téléphone)
  const ydTop = () => {
    const y = document.querySelector('.v4-year'), t = document.querySelector('.v4-tabs'); if (!y) return;
    const cs = t && getComputedStyle(t), colle = cs && (cs.position === 'sticky' || cs.position === 'fixed');
    y.style.setProperty('--yd-top', (colle ? (parseFloat(cs.top) || 0) + t.offsetHeight : 0) + 'px');
  };
  // barre de la semaine visée, ou la première semaine de cours qui suit
  const ydAller = (semaine, lisse) => {
    ydTop();
    const barres = [...document.querySelectorAll('.yd-semaine')], cible = barres.find(x => x.dataset.semaineAnnee >= semaine) || barres.at(-1);
    if (!cible) return;
    cible.scrollIntoView({block: 'start', behavior: lisse ? 'smooth' : 'auto'});
    // l'en-tête de la fiche se replie pendant le défilement : on recale la barre juste sous l'en-tête des créneaux
    setTimeout(() => {
      ydTop(); const y = document.querySelector('.v4-year'), e = document.querySelector('.yd-entete'); if (!y || !cible.isConnected) return;
      const visee = (parseFloat(y.style.getPropertyValue('--yd-top')) || 0) + (e ? e.offsetHeight : 0) + 6, dx = cible.getBoundingClientRect().top - visee;
      if (Math.abs(dx) > 4) scrollBy({top: dx, behavior: 'auto'});
    }, lisse ? 700 : 350);
  };
  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('[data-yd-auj]')) ydAller(lundi(AUJOURDHUI), true);
  });
  // à l'ouverture de la vue (ou d'une autre fiche) : directement sur la semaine choisie, la semaine en cours par défaut ;
  // une seule fois par fiche, pour ne pas faire sauter la page quand on ferme la fiche d'un cours
  let vu = '';
  new MutationObserver(() => {
    if (etat.page !== 'entite' || etat.vue !== 'annee' || !document.querySelector('.yd-entete')) { vu = ''; return; }
    const cle = etat.type + '|' + etat.id; if (cle === vu) return; vu = cle;
    requestAnimationFrame(() => ydAller(etat.semaine || lundi(AUJOURDHUI), false));
  }).observe(document.body, {childList: true, subtree: true});
  addEventListener('resize', ydTop);
}

/* ---------- 1. remplacer la fonction v4Year ---------- */
{ const debut = s.indexOf('function v4Year(type,id){'), fin = s.indexOf('\nfunction v4TimelineBase(');
  if (debut < 0 || fin < debut || s.indexOf('function v4Year(type,id){', debut + 1) >= 0) throw new Error('v4Year : repère introuvable ou en double');
  s = s.slice(0, debut) + '/* vue-annee-jours 03/12/2026 */\n' + v4Year.toString() + s.slice(fin); }

/* ---------- 1 bis. plus de légende en bas : les noms sont dans les cases (Directeur, 03/12/2026) ---------- */
{ const debut = s.indexOf("/* ---------- Toute l'année : légende des cours, collée en bas de l'écran ---------- */"), fin = s.indexOf('/* ---------- Locaux : nouvelle présentation');
  if (debut < 0 || fin < debut) throw new Error('légende : repère introuvable');
  const bloc = s.slice(debut, fin);
  if (!bloc.includes('function stLegendeAnnee(') || !bloc.includes('PAGES.entite = function(){') || bloc.split('\n').length > 25) throw new Error('légende : bloc inattendu');
  s = s.slice(0, debut) + s.slice(fin);
  if (s.includes('stLegendeAnnee')) throw new Error('légende : encore appelée ailleurs'); }

/* ---------- 2. aide sous les onglets ---------- */
{ const avant = "'Cliquer une semaine pour voir son horaire'", apres = "'Clic sur un cours : sa fiche · sur « Semaine » : la semaine'";
  if (s.split(avant).length !== 2) throw new Error('aide des onglets : repère introuvable ou en double'); s = s.replace(avant, apres); }

/* ---------- 3. présentation ---------- */
const css = `
/* vue-annee-jours 03/12/2026 : Toute l'année, un jour par ligne */
.yd-tete{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin:0 0 6px}
.yd-tete small{font-size:12px;color:var(--gris,#5B564C)}
.yd-mois{font-size:19px;font-weight:700;padding:26px 0 8px;border-bottom:1.5px solid var(--encre,#0E0E0E)}
.v4-scroll:has(> .v4-year){overflow:visible}
.v4-year{min-width:0}
.yd-jour,.yd-entete{display:grid;grid-template-columns:104px repeat(var(--yd-n,5),minmax(0,1fr));column-gap:4px}
.yd-entete{position:sticky;top:var(--yd-top,0px);z-index:6;padding:7px 0 6px;background:var(--fond,#F2F0EA);border-bottom:1.5px solid var(--encre,#0E0E0E);font-family:"JetBrains Mono",monospace;font-size:11px;font-weight:600}
.yd-entete > span{min-width:0;padding:0 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.yd-semaine{display:flex;align-items:baseline;gap:14px;width:100%;margin:0;padding:4px 8px;border:0;border-top:1px solid #CFCABE;border-radius:0;background:color-mix(in srgb,currentColor 6%,transparent);color:inherit;font:inherit;text-align:left;cursor:pointer;scroll-margin-top:calc(var(--yd-top,0px) + 40px)}
.yd-semaine b{font-size:13px}
.yd-semaine > span{min-width:0;font-size:12px;color:var(--gris,#5B564C)}
.yd-semaine .yd-voir{margin-left:auto;font-size:11px;font-family:"JetBrains Mono",monospace;visibility:hidden}
.yd-semaine:hover .yd-voir,.yd-semaine:focus-visible .yd-voir{visibility:visible}
.yd-semaine:hover{outline:1.5px solid var(--encre,#0E0E0E);outline-offset:-1.5px}
.yd-semaine.selected{box-shadow:inset 3px 0 0 #E5372B}
.yd-semaine.now{box-shadow:inset 3px 0 0 #C4291D}
.yd-jour{row-gap:3px;padding:3px 0;border-top:1px solid color-mix(in srgb,currentColor 12%,transparent)}
.yd-jour.yd-vide,.yd-jour.yd-ferie{grid-template-rows:26px}
.yd-jour.now{background:var(--st-auj-fond,#FFFFFF)}
.yd-date{grid-column:1;grid-row:1 / -1;padding:5px 8px 0;font-size:13px;line-height:1.25;min-width:0}
.yd-date em{display:block;font-style:normal;font-family:"JetBrains Mono",monospace;font-size:11px;color:#C4291D}
[data-theme="sombre"] .yd-date em{color:#FF8F80}
.yd-date small{display:block;font-size:11px;color:var(--gris,#5B564C)}
.yd-date .yd-court{display:none}
.yd-jour.passe .yd-date{color:var(--gris,#5B564C)}
.yd-fonds,.yd-liste{display:contents}
.yd-fonds i{grid-row:1 / -1;border-left:1px dashed color-mix(in srgb,currentColor 15%,transparent)}
.yd-rien{display:none}
.yd-cours{position:relative;z-index:1;display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0;margin:0;padding:4px 9px;border:0;border-radius:4px;background:var(--yd);color:#0E0E0E;font:inherit;line-height:1.2;text-align:left;cursor:pointer}
.yd-cours b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13px;font-weight:600}
.yd-cours b em{margin-left:6px;padding:0 5px;border-radius:3px;background:#0E0E0E;color:#FFFFFF;font-style:normal;font-size:11px;font-weight:600;white-space:nowrap}
.yd-cours small{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:11.5px;color:#2C2A26}
.yd-cours code{font-family:"JetBrains Mono",monospace;font-size:11px;color:#3A372F}
.yd-sep{position:absolute;top:5px;bottom:5px;width:0;border-left:1px dotted rgba(14,14,14,.45);pointer-events:none}
.yd-cours .yd-h{display:none;font-family:"JetBrains Mono",monospace;font-size:11px}
.yd-cours.yd-hors .yd-h{display:block}
.yd-cours:hover{outline:2px solid #0E0E0E;outline-offset:-2px}
.yd-cours:focus-visible{outline:3px solid #E5372B;outline-offset:1px}
.yd-cours.stage{flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;padding:2px 9px;border:1.5px dashed #9A958A}
.yd-cours.stage b{-webkit-line-clamp:1;flex:0 1 auto;font-weight:500}
.yd-cours.stage small{flex:0 1 auto}
.yd-cours.cancelled{background:repeating-linear-gradient(135deg,#F2F0EA 0 7px,#E4E0D5 7px 14px) !important}
.yd-conge{grid-column:2 / -1;align-self:center;padding:4px 10px;border-radius:4px;background:#E4E0D5;color:#5B564C;font-size:12px;text-align:center}
.yd-bande{margin-top:0}
@media print{
.yd-tete{display:none !important}
.yd-entete{position:static}
.yd-semaine .yd-voir{display:none}
.yd-jour,.yd-entete{grid-template-columns:70px repeat(var(--yd-n,5),minmax(0,1fr))}
.yd-semaine,.yd-jour{break-inside:avoid}
.yd-semaine{break-after:avoid}
.yd-cours,.yd-semaine,.yd-conge{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.yd-sep{border-left-color:rgba(14,14,14,.6)}
.yd-cours b{font-size:10px}.yd-cours small{font-size:8.5px}.yd-date{font-size:10px}
}
@media (max-width:700px){
.yd-tete small{display:none}
.yd-mois{font-size:17px;padding:18px 0 6px}
.yd-entete{display:none}
.yd-jour{grid-template-columns:50px minmax(0,1fr) !important;grid-template-rows:none !important;column-gap:6px}
.yd-semaine{gap:10px;padding:5px 6px}
.yd-semaine .yd-voir{display:none}
.yd-date{grid-row:auto;padding:4px 0 0 2px;font-size:12px}
.yd-date .yd-long{display:none}
.yd-date .yd-court{display:inline}
.yd-fonds{display:none}
.yd-liste{display:flex;flex-direction:column;gap:3px;grid-column:2;min-width:0}
.yd-cours{grid-column:auto !important;grid-row:auto !important;width:100%;box-sizing:border-box;padding:3px 8px}
.yd-cours.stage{flex-wrap:wrap;gap:0 8px}
.yd-cours.stage .yd-h{flex:1 1 100%}
.yd-cours .yd-h{display:block}
.yd-sep{display:none}
.yd-cours b{-webkit-line-clamp:1}
.yd-rien{display:block;grid-column:2;padding-top:5px;font-size:11px;color:var(--gris,#5B564C)}
.yd-conge{grid-column:2}
}
`;
{ const i = s.lastIndexOf('</style>'); s = s.slice(0, i) + css + s.slice(i); }

/* ---------- 4. bouton « Aller à cette semaine » ---------- */
{ const i = s.lastIndexOf('</script>'); s = s.slice(0, i) + `\n// vue-annee-jours 03/12/2026\n(${ydInstaller.toString()})();\n` + s.slice(i); }

const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`Toute l'année : un jour par ligne, 5 créneaux, nom du cours dans la case (${nb} scripts valides)`);
