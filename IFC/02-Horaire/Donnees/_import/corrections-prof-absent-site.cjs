// « Prof absent » sur les pages du site (demande du Directeur, 01/12/2026).
// Les absences ne quittent jamais T: (décision du 12/10/2026). À la publication, chaque séance où plus aucun prof
// n'est disponible (absent sans remplaçant) reçoit une simple marque absent:true, sans nom ni motif.
// Les pages du site (élèves et profs) l'affichent comme l'admin : « Prof absent », hachuré.
// Avec un remplaçant, rien n'est marqué (le cours a lieu).
// node _import/corrections-prof-absent-site.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {remplacerUneFois: r1, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');

// 1. publication : marque absent:true sur les séances sans aucun prof disponible
s = r1(s, `  P.absences = [];
  P.changements = [];   // ni « Derniers changements » pour les profs (14/10/2026)`,
`  // cours sans aucun prof disponible : simple marque, sans nom ni motif, lue par les pages du site (01/12/2026)
  const sansProf = new Set(D.seances.filter(s => s.statut !== 'annulee' && ixStatut(s)?.cancel).map(s => s.id));
  P.seances.forEach(s => { if (sansProf.has(s.id)) s.absent = true; else delete s.absent; });
  P.absences = [];
  P.changements = [];   // ni « Derniers changements » pour les profs (14/10/2026)`, 'publication');

// 2. affichage : sans absences dans les données (site), la marque suffit
s = r1(s, 'const aa=absSeance(s);if(!aa.length)return null;',
  "const aa=absSeance(s);if(!aa.length)return s.absent?{label:'Prof absent',cancel:true}:null;", 'ixStatut');

// 3. texte de la fenêtre de publication
s = r1(s, 'Sans absences, élèves, notes ni journal.</p>',
  'Les cours sans prof disponible y sont marqués « Prof absent », sans nom ni motif. Sans élèves, notes ni journal.</p>', 'fenêtre Publier');

const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`prof absent sur le site : publication et affichage (${nb} scripts valides)`);
