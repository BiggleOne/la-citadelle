// Fiche d'un cours, en mode encodage (retour d'essai du Directeur, 20/11/2026) :
// 1. le bouton « Modifier » de chaque séance passait sous la ligne et ressemblait à du texte : il devient un vrai
//    bouton, à droite de la ligne (sur ordinateur ; sur téléphone la ligne peut encore se replier) ;
// 2. « Modifier » ouvre la séance par-dessus la fiche : Fermer, ×, Échap, Enregistrer ou Supprimer ramènent à la fiche,
//    sur la même séance, au lieu de tout fermer.
// + écouteur clavier mort de la recherche (« if(true)return; » en première instruction) retiré.
// node _import/corrections-fiche-seances.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {remplacerUneFois: r1, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');

const css = `
.h3-course .fs-seance [data-modif]{flex:none;margin-left:auto;border:1.5px solid var(--encre);border-radius:999px;background:var(--surface);color:var(--encre);font-weight:600;font-size:12px;line-height:1.3;padding:3px 12px}
.h3-course .fs-seance [data-modif]:hover,.h3-course .fs-seance [data-modif]:focus-visible{background:var(--encre);color:var(--surface)}
@media (min-width:701px){.h3-course .fs-seance:has([data-modif]){grid-template-columns:70px 100px 42px minmax(0px,1fr) auto auto}}
`;
{ const i = s.lastIndexOf('</style>'); if (i < 0) throw new Error('feuille de style introuvable'); s = s.slice(0, i) + css + s.slice(i); }

const js = `
/* ---------- Modifier une séance depuis la fiche du cours ----------
   La séance s'ouvre par-dessus la fiche : la fermer (ou l'enregistrer, la supprimer) ramène à la fiche, sur cette séance. */
const ST_FICHE = {courante: null, retour: null};
const stFicheRetour = ouvrirFicheCours;
ouvrirFicheCours = function(uid, sid, surligne){ ST_FICHE.retour = null; ST_FICHE.courante = {uid, sid}; return stFicheRetour(uid, sid, surligne); };
document.addEventListener('click', e => {   // capture : avant que la fiche n'ouvre la séance
  const b = e.target.closest('#fenetre.fiche-cours [data-modif]');
  if (b && ST_FICHE.courante) ST_FICHE.retour = {...ST_FICHE.courante, surligne: b.dataset.modif};
}, true);
const stFermerFiche = fermer;
fermer = function(){
  const r = ST_FICHE.retour, depuisFiche = r && !$('#fenetre').classList.contains('fiche-cours');
  ST_FICHE.retour = null;
  stFermerFiche();
  if (depuisFiche) setTimeout(() => { if (!$('#voile').classList.contains('vu')) ouvrirFicheCours(r.uid, r.sid, r.surligne); }, 0);   // après l'enregistrement et le nouvel affichage
};
`;
s = r1(s, '\nrendre();\n</script>', js + '\nrendre();\n</script>', 'fin du script');

s = r1(s, "\n$('#q').addEventListener('keydown',e=>{if(true)return;if(e.key==='Escape'){e.stopImmediatePropagation();$('#q').value='';chercher()}if(e.key==='Enter'){e.stopImmediatePropagation();const x=trouves[sel];if(x){etat.vue='semaine';ouvrir(x.type,x.id);$('#q').blur()}}},true);", '', 'écouteur de recherche mort');

const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`fiche du cours corrigée (${nb} scripts valides)`);
