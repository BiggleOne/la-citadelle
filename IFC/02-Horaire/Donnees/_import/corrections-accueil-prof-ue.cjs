// Accueil (demande du Directeur, 23/11/2026) : dans le récap Matin / Après-midi / Soir et dans « À prévenir »,
// ajouter le code UE et le prof (avec le remplaçant s'il y en a un). Page élèves (ixPublic) : jamais de nom de prof.
// node _import/corrections-accueil-prof-ue.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {remplacerUneFois: r1, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');

// aides, déclarées avant leur premier usage (fonctions : remontées en tête du script)
s = r1(s, '\nconst profsTexte = s => ', `
// code UE d'une séance, et ses profs avec le remplaçant éventuel (jamais de nom sur la page élèves)
function stCodeUE(s){ return codeUE(ue(s.ue)) || s.code || ''; }
function stQui(s){
  if (ixPublic()) return '';
  const r = [...new Set((typeof absSeance === 'function' ? absSeance(s) : []).map(a => a.remplacant).filter(Boolean))];
  return (profsTexte(s) || 'prof à désigner') + (r.length ? ' (remplacé par ' + r.join(', ') + ')' : '');
}
const profsTexte = s => `, 'aides');

// 1. récap de l'accueil : une ligne « code UE · prof » sous le nom du cours
s = r1(s, `<small title="\${esc(nomCours(s)+' · '+(s.plages||[plage(s)]).join(' / '))}">\${esc(nomCours(s))}</small>`,
  `<small title="\${esc(nomCours(s)+' · '+(s.plages||[plage(s)]).join(' / '))}">\${esc(nomCours(s))}</small><small class="st-qui">\${esc([stCodeUE(s),stQui(s)].filter(Boolean).join(' · '))}</small>`, 'récap de l’accueil');

// 2. À prévenir : code UE devant le cours, prof sur sa ligne
s = r1(s, "<p>${esc(nomCours(s))} · <strong>${esc(ixStatut(s).label)}</strong>${s.note ? ' · ' + esc(s.note) : ''}</p>",
  "<p>${stCodeUE(s) ? esc(stCodeUE(s)) + ' · ' : ''}${esc(nomCours(s))} · <strong>${esc(ixStatut(s).label)}</strong>${s.note ? ' · ' + esc(s.note) : ''}</p>${stQui(s) ? '<p class=\"st-qui\">Prof : ' + esc(stQui(s)) + '</p>' : ''}", 'À prévenir');

const css = `
.v4-live-course small.st-qui{font-size:12px;margin-top:2px}
.v4-live-course:hover small.st-qui{text-decoration:none}
.v4-notice p.st-qui{margin-top:2px}
`;
{ const i = s.lastIndexOf('</style>'); s = s.slice(0, i) + css + s.slice(i); }
const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`accueil : code UE et prof ajoutés (${nb} scripts valides)`);
