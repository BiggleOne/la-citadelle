// Démarrage (retour du Directeur sur la page profs du site, 20/11/2026) :
// le bloc de démarrage du moteur ouvrait la page tout de suite (« Mon horaire » retenu, lien direct #section|…),
// avant que la nouvelle DA ait défini ses pages : « PAGES[etat.page] is not a function », page vide.
// Il ne fait plus que lire l'adresse ; l'ouverture se fait à la toute fin du script, couches comprises.
// + raccourci de test « @test-admin » (accès admin sans mot de passe) retiré : il n'avait plus rien à faire là.
// node _import/corrections-demarrage.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {remplacerUneFois: r1, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');

s = r1(s, "\n/*TEST*/ if (!PUBLIC && h0.endsWith('@test-admin')){ etat.admin = true; h0 = h0.slice(0, -11); } /*FIN-TEST*/", '', 'raccourci test-admin');
s = r1(s, `if (h0.includes('|')){ const [ty, ...id] = h0.split('|'); ouvrir(ty, id.join('|')); }
else if (h0 === 'locaux' || h0 === 'donnees'){ etat.page = h0; rendre(); }
else if (h0.startsWith('liste-')){ etat.page = 'liste'; etat.liste = h0.slice(6); rendre(); }
else rendre();
if (ENSEIGNANTS && !h0 && moi.nom) ouvrir('prof', moi.nom);   // le prof retrouve directement son horaire
`, `// ouverture de la première page : appelée à la fin du script, quand toutes les pages et présentations sont définies
function demarrer(){
  if (h0.includes('|')){   // lien direct ; la vue demandée (@annee) est gardée, même si l'ouverture depuis l'accueil remet « Semaine »
    const [ty, ...id] = h0.split('|'), vue = etat.vue; ouvrir(ty, id.join('|'));
    if (vue === 'annee' && etat.page === 'entite' && etat.vue !== vue){ etat.vue = vue; rendre(); }
    return;
  }
  if (h0 === 'locaux' || h0 === 'donnees') etat.page = h0;
  else if (h0.startsWith('liste-')){ etat.page = 'liste'; etat.liste = h0.slice(6); }
  else if (ENSEIGNANTS && !h0 && moi.nom) return ouvrir('prof', moi.nom);   // le prof retrouve directement son horaire
  rendre();
}
`, 'bloc de démarrage');
s = r1(s, '\nrendre();\n</script>', '\ndemarrer();\n</script>', 'fin du script');
if (/\/\*TEST\*\/|test-admin/.test(s)) throw new Error('raccourci de test encore présent');
const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`démarrage corrigé, raccourci de test retiré (${nb} scripts valides)`);
