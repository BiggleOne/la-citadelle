// Lot 3 : ancien accueil du moteur (Maintenant, graphique, programme, absences, changements, à prévenir)
// et deux anciennes versions de la page d'une fiche (moteur, première « frise »), remplacées par la nouvelle DA.
// La carte « Bienvenue / Votre horaire » de la version profs est désormais fabriquée directement (moiCarteHTML).
// Gardés : l'écouteur des boutons d'absence (data-abs-*), changements() (journal de l'accueil), semaineNav (impression/locaux).
// node _import/nettoyage-lot3.cjs <fichier.html>
const fs = require('fs');
const {finBloc, retirerFonction, remplacerUneFois, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n'); const avant = s.length;
const unique = (debut, nom) => { const i = s.indexOf(debut); if (i < 0 || s.indexOf(debut, i + 1) >= 0) throw new Error(nom + ' : début introuvable ou multiple'); return i; };
const retirerBloc = (debut, decalageAccolade, nom) => {   // retire depuis « debut » jusqu'à la fin du bloc { } qui suit, plus « ; » éventuel
  const i = unique(debut, nom); const ouv = s.indexOf('{', i + decalageAccolade); let fin = finBloc(s, ouv);
  if (s[fin] === ';') fin++; if (s[fin] === '\n') fin++; s = s.slice(0, i) + s.slice(fin);
};
// 1. carte « Bienvenue » des profs : fonction directe au lieu d'un habillage de l'ancien accueil
s = remplacerUneFois(s, "  const _acc = PAGES.accueil;\n  PAGES.accueil = () => {\n    const n = moi.nom;", "  window.moiCarteHTML = () => {\n    const n = moi.nom;", 'début carte profs');
s = remplacerUneFois(s, "    return carte + _acc();\n  };", "    return carte;\n  };", 'fin carte profs');
s = remplacerUneFois(s, "const ixSuivi=PAGES.accueil;PAGES.suivi=ixSuivi;PAGES.accueil=()=>{if(!ENSEIGNANTS)return ixIndex();const box=document.createElement('div');box.innerHTML=ixSuivi();return '<div class=\"ix-mon-horaire\">'+(box.querySelector('.moi-carte')?.outerHTML||'')+'</div>'+ixIndex()};",
  "PAGES.accueil=()=>{if(!ENSEIGNANTS)return ixIndex();return '<div class=\"ix-mon-horaire\">'+(typeof moiCarteHTML==='function'?moiCarteHTML():'')+'</div>'+ixIndex()};", 'accueil profs');
// tableau de bord du deuxième handoff : remplacé par l'accueil de la nouvelle DA ; seule reste la branche profs / site public
{ const m = /\nPAGES\.accueil=\(\)=>\(ENSEIGNANTS\|\|ixPublic\(\)\)\?ixAccueilProf\(\):`<section class="ix-dashboard">[^\n]*\$\{ixSuivi\(\)\}<\/section>`;\n/.exec(s);
  if (!m) throw new Error('ancien tableau de bord introuvable'); s = s.slice(0, m.index) + '\nPAGES.accueil=()=>ixAccueilProf();\n' + s.slice(m.index + m[0].length); }
// 2. habillages de l'ancien accueil
s = remplacerUneFois(s, "{ const _acc = PAGES.accueil; PAGES.accueil = () => blocMaintenant() + _acc(); }\n", '', 'bloc Maintenant');
retirerBloc("{ const _acc = PAGES.accueil;\n", 0, 'graphique et programme');
retirerBloc("{ const _acc = PAGES.accueil; PAGES.accueil = () => { const h = _acc(), i = h.indexOf('</section>') + 10;", 0, 'absences et changements');
retirerBloc("if(!SITE&&!D.enseignants){const accueilAvant=PAGES.accueil;", 0, 'à prévenir');
// 3. anciennes pages d'une fiche (plus appelées : la nouvelle page ne les enveloppe pas)
retirerBloc("{ const _ent = PAGES.entite; PAGES.entite = () => { const h = _ent();", 0, 'habillage fiche moteur');
retirerBloc("PAGES.entite=()=>{if(etat.admin&&etat.vue!=='frise')", 0, 'fiche frise v1');
retirerBloc("const ixViewEntity=PAGES.entite;PAGES.entite=function(){", 0, 'habillage frise v1');
// 4. ancien accueil du moteur dans PAGES
// (une entrée vide reste : le moteur affiche l'accueil avant que la nouvelle DA ne le définisse)
{ const i = unique('\n  accueil(){', 'PAGES.accueil du moteur'); const fin = finBloc(s, s.indexOf('{', i + 10)); s = s.slice(0, i) + "\n  accueil(){ return ''; }," + s.slice(s[fin] === ',' ? fin + 1 : fin); }
// 5. fonctions qui n'avaient plus que ces appelants
const morts = ['blocMaintenant', 'grapheSemaine', 'blocProgramme', 'blocAbsences', 'blocChangements', 'blocAPrevenir', 'vueAnnee', 'grille', 'vueEnsembleHistorique'];
for (const nom of morts) s = retirerFonction(s, nom);
const restes = [...morts.map(m => '\\b' + m + '\\('), '\\bixSuivi\\b', '\\baccueilAvant\\b', '\\bixViewEntity\\b', '\\b_ent\\b'];
for (const motif of restes) { const n = (s.match(new RegExp(motif, 'g')) || []).length; if (n) throw new Error(`${motif} encore référencé ${n} fois`); }
const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`lot 3 appliqué : ${Math.round((avant - s.length) / 1024)} Ko de moins, aucune référence restante, syntaxe JS valide (${nb} scripts)`);
