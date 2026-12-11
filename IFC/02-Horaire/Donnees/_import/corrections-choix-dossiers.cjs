// Choix des dossiers en mode encodage (26/11/2026, la personne qui encode les absences restait bloquée) :
// 1. dossier public vérifié (il doit contenir la copie publique), retenu ou choisi, sinon on redemande ;
// 2. dossier privé dont les données ne correspondent pas à la page : on l'oublie et on dit lequel ouvrir (plus de boucle F5) ;
// 3. bouton « Changer de dossier » dans le bandeau d'encodage : oublie les deux dossiers et les redemande ;
// 4. le bandeau nomme les dossiers reliés ;
// 5. « Noter une absence » hors encodage : après le passage en encodage, le formulaire s'ouvre.
// node _import/corrections-choix-dossiers.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {remplacerUneFois: r1, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');

// 2. données du dossier choisi différentes de celles de la page
s = r1(s, "    if (m && m[1] !== D.maj){ alerte(`Les données ont été modifiées depuis l'ouverture de cette page (${m[1].replace('T',' à ')}). Rechargez la page (F5) avant d'encoder.`); return false; }",
  "    if (m && m[1] !== D.maj){ await idb(true, null);\n" +
  "      alerte('Le dossier choisi (« ' + h.name + ' ») ne correspond pas à la page ouverte : ses données sont du ' + m[1].replace('T',' à ') + ', celles de la page du ' + D.maj.replace('T',' à ') + '. Rechargez la page (F5) puis repassez en mode encodage : le navigateur redemandera le dossier. Choisissez celui de la page : ' + DOSSIER_PAGE + '. Si le message revient, la page n’est pas ouverte depuis le bon endroit : ouvrez T:\\\\Ecole_IFC\\\\02. Horaire\\\\Prive\\\\index.html.'); return false; }",
  'maj');

// 1. dossier public : vérifié qu'il s'agit bien de la copie publique
const a = s.indexOf('async function choisirPublic(){'), b = s.indexOf('async function publier(){');
if (a < 0 || b < a) throw new Error('choisirPublic introuvable');
s = s.slice(0, a) + `const DOSSIER_PUBLIC = DOSSIER_PAGE.replace(/[^\\\\]+$/, 'Public');
async function estPublic(p){
  try { const t = await (await (await p.getFileHandle('donnees.js')).getFile()).text(); return /"publique":true/.test(t); } catch(e){ return false; }
}
async function choisirPublic(){
  ENR.public = null; ENR.pubEtat = 'aucune';   // rien de relié tant que le dossier n'est pas vérifié
  let p = await idb(false, null, 'public');
  if (p){ try { if ((await p.requestPermission({mode:'readwrite'})) !== 'granted') p = null; } catch(e){ p = null; } }
  if (p && ((await p.isSameEntry(ENR.dossier)) || !(await estPublic(p)))){ await idb(true, null, 'public'); p = null; }   // dossier retenu qui n'est pas le bon : on redemande
  if (!p){
    const oui = await confirmer2('Copie publique', 'Choisissez maintenant le dossier <b>public</b> (celui que tout le staff consulte) :<br><br><code style="font-size:13px;word-break:break-all">' + esc(DOSSIER_PUBLIC) + '</code><br><br>À chaque enregistrement, les horaires y seront recopiés, sans journal, notes, mot de passe ni disponibilités.', 'Choisir le dossier public', 'Pas de copie publique');
    if (!oui){ ENR.pubEtat = 'aucune'; return; }
    try { p = await window.showDirectoryPicker({id:'horaires-ifc-public', mode:'readwrite'}); } catch(e){ return; }
    if (await p.isSameEntry(ENR.dossier)){ alerte('Le dossier public doit être différent du dossier privé. Pas de copie publique pour l’instant : cliquez sur « Changer de dossier » dans le bandeau et choisissez ' + DOSSIER_PUBLIC + '.'); return; }
    if (!(await estPublic(p))){ alerte('Le dossier « ' + p.name + ' » n’est pas le dossier public (il ne contient pas la copie publique). Pas de copie publique pour l’instant : cliquez sur « Changer de dossier » dans le bandeau et choisissez ' + DOSSIER_PUBLIC + '.'); return; }
    await idb(true, p, 'public');
  }
  ENR.public = p;
  await publier();
}
/* oublie les dossiers retenus et les redemande */
async function changerDossier(){
  if (etat.encodage){
    if (['attente','encours'].includes(ENR.etat)){ toast('Enregistrement en cours…'); await ENR.chaine; }
    if (ENR.etat === 'echec'){ alerte('Des modifications ne sont pas enregistrées. Réessayez ou téléchargez une copie de secours avant de changer de dossier.'); return false; }
  }
  await idb(true, null); await idb(true, null, 'public');
  Object.assign(ENR, {dossier:null, fichier:null, public:null, etat:'aucun', pubEtat:'aucune', erreur:'', pubErreur:''});
  etat.encodage = false; rendre();
  return activerEncodage();
}
` + s.slice(b);

// 3 et 4. bandeau d'encodage : dossiers nommés, bouton « Changer de dossier »
s = r1(s, "        ? `✎ Mode encodage : chaque modification est enregistrée dans donnees.js${ENR.public ? ' et recopiée dans le dossier public' : ''}. <button class=\"btn clair\" data-sauvegardes>Sauvegardes</button>",
  "        ? `✎ Mode encodage : chaque modification est enregistrée dans « ${esc(ENR.dossier ? ENR.dossier.name : '')} »${ENR.public ? ' et recopiée dans « ' + esc(ENR.public.name) + ' »' : ' (pas de copie publique)'}. <button class=\"btn clair\" data-sauvegardes>Sauvegardes</button> <button class=\"btn clair\" data-changer-dossier>Changer de dossier</button>",
  'bandeau');
s = r1(s, "  if (t.closest('[data-quitter]')) return quitterEncodage();",
  "  if (t.closest('[data-changer-dossier]')) return changerDossier();\n  if (t.closest('[data-quitter]')) return quitterEncodage();", 'clic changer');

// 5. après le passage en encodage demandé par « Noter une absence », ouvrir le formulaire
s = r1(s, "function demanderEncodage(){\n  if (!etat.admin) return demanderMdp();",
  "function demanderEncodage(suite){\n  demanderEncodage.suite = typeof suite === 'function' ? suite : null;\n  if (!etat.admin) return demanderMdp();", 'demander');
s = r1(s, "  if (t.closest('[data-encodage]')){ fermer(); return activerEncodage(); }",
  "  if (t.closest('[data-encodage]')){ const suite = t.closest('#fenetre') ? demanderEncodage.suite : null; demanderEncodage.suite = null; fermer();\n    const ok = await activerEncodage(); if (ok && etat.encodage && suite) suite(); return ok; }", 'clic encodage');
s = r1(s, "function ouvrirAbsence(id, initial = {}){\n  if (!etat.encodage) return demanderEncodage();",
  "function ouvrirAbsence(id, initial = {}){\n  if (!etat.encodage) return demanderEncodage(() => ouvrirAbsence(id, initial));", 'absence');

const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`choix des dossiers corrigé (${nb} scripts valides)`);
