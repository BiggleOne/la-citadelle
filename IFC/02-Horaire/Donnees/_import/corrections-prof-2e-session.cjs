// « 2ème session » n'est pas un prof (demande du Directeur, 03/12/2026).
// L'import a mis « 2ème session » dans la colonne prof des séances de 2e session et de quelques UE : il apparaissait
// comme un prof dans les listes. Les données ne changent pas. Il est retiré des listes de consultation : liste et
// recherche des profs, liste déroulante et flèches d'une fiche prof, « Ses profs » d'une section, Attributions
// (page et export), impression « Tous les profs », « Votre nom » (site), choix du prof absent ou du remplaçant,
// « Changer le professeur ». Il reste écrit sur les cours (il dit que c'est une 2e session), dans Données et dans
// les formulaires d'encodage où une séance qui le porte doit le garder sélectionné (sinon l'enregistrement l'effacerait).
// node _import/corrections-prof-2e-session.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');
if (s.includes('estPseudoProf')) throw new Error('déjà appliqué');

const remplacer = (avant, apres, quoi) => {
  const n = s.split(avant).length - 1;
  if (n !== 1) throw new Error(`${quoi} : repère trouvé ${n} fois au lieu d'une`);
  s = s.replace(avant, () => apres);
};

remplacer('const profsNoms = () => D.profs.map(p => p.nom).sort((a,b) => a.localeCompare(b));',
  'const profsNoms = () => D.profs.map(p => p.nom).sort((a,b) => a.localeCompare(b));\n'
  + '// prof-2e-session 03/12/2026 : « 2ème session » (import) n\'est pas un prof ; profsListe = les profs à montrer\n'
  + 'const estPseudoProf = p => /^2\\s*(e|è|ème|eme)\\s+session$/i.test(String(p || \'\').trim());\n'
  + 'const profsListe = () => profsNoms().filter(p => !estPseudoProf(p));', 'définition');

remplacer("...(etat.public ? [] : profsNoms().map(p => ({type:'prof'", "...(etat.public ? [] : profsListe().map(p => ({type:'prof'", 'index et recherche');
remplacer("${onglet('prof', 'Profs', profsNoms().length)}", "${onglet('prof', 'Profs', profsListe().length)}", 'compte de la liste');
remplacer("type==='prof'?profsNoms().map(n=>[n,n])", "type==='prof'?profsListe().map(n=>[n,n])", 'flèches de la fiche');
remplacer(": type === 'prof' ? profsNoms().map(n => [n, n])", ": type === 'prof' ? profsListe().map(n => [n, n])", 'liste déroulante de la fiche');
remplacer('<b>Tous les profs</b><span>${profsNoms().length} pages</span>', '<b>Tous les profs</b><span>${profsListe().length} pages</span>', 'impression : compte');
remplacer(": type === 'prof' ? profsNoms().map(p => [p, p, ''])", ": type === 'prof' ? profsListe().map(p => [p, p, ''])", 'impression : pages');
remplacer('let rangs = profsNoms().map(nom =>', 'let rangs = profsListe().map(nom =>', 'Attributions');
remplacer('profsNoms().forEach(nom => attributionsDe(nom)', 'profsListe().forEach(nom => attributionsDe(nom)', 'export des attributions');
remplacer('Votre nom…</option>${profsNoms()', 'Votre nom…</option>${profsListe()', '« Votre nom »');
remplacer('<select id="pcNouveau"><option value="">Choisir…</option>${profsNoms()', '<select id="pcNouveau"><option value="">Choisir…</option>${profsListe()', 'Changer le professeur');
remplacer('<select id="aProf"><option value="">Choisir…</option>${profsNoms()', '<select id="aProf"><option value="">Choisir…</option>${profsListe()', 'prof absent');
remplacer('<datalist id="aRempListe">${profsNoms()', '<datalist id="aRempListe">${profsListe()', 'remplaçant');
remplacer('.filter(Boolean))))].sort((a,b)=>a.localeCompare(b));return `<aside class="ix-related"><span>Ses profs',
  '.filter(Boolean))))].filter(p=>!estPseudoProf(p)).sort((a,b)=>a.localeCompare(b));return `<aside class="ix-related"><span>Ses profs', '« Ses profs »');

const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`« 2ème session » retiré des listes de profs (${nb} scripts valides)`);
