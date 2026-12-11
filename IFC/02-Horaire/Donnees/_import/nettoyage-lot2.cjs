// Lot 2 : ancienne page d'une fiche (moteur) et ancienne planification (vues Semaine/Année à déplacer, comparaison).
// Gardé : le moteur de déplacement utilisé par le glisser-déposer de la Grille
// (seancesPlan, candidatsPlan, verifierPlan, proposerPlan, appliquerPlan, annulerPlan, disponibleEcriturePlan, planningEditable),
// et le maintien du focus clavier dans la fenêtre de confirmation.
// node _import/nettoyage-lot2.cjs <fichier.html>
const fs = require('fs');
const {finBloc, retirerFonction, retirerEntre, remplacerUneFois, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n'); const avant = s.length;
// 1. ancienne page « entite » du moteur (plus appelée depuis le lot 1) et son alias
{ const i = s.indexOf('\n  entite(){'); if (i < 0) throw new Error('PAGES.entite du moteur introuvable');
  const fin = finBloc(s, s.indexOf('{', i + 9)); const apres = s[fin] === ',' ? fin + 1 : fin; s = s.slice(0, i) + s.slice(apres); }
{ const m = /const ixOriginalEntity=PAGES\.entite;?/.exec(s); if (!m) throw new Error('alias ixOriginalEntity introuvable'); s = s.slice(0, m.index) + s.slice(m.index + m[0].length); }
// 2. interface de l'ancienne planification
for (const nom of ['vuePlanning', 'choixPlan', 'creneauxPlan', 'coursPlan', 'zonePlan', 'resumeSelectionPlan', 'semaineVisiblePlan', 'allerSemainePlan', 'changerVuePlan', 'repererPlan']) s = retirerFonction(s, nom);
s = remplacerUneFois(s, "\n  if (etat.page === 'entite' && planningDisponible(etat.type)) repererPlan();", '', 'appel repererPlan dans rendre');
{ const m = /\nconst planningDisponible = [^\n]*\n/.exec(s); if (!m) throw new Error('planningDisponible introuvable'); s = s.slice(0, m.index) + '\n' + s.slice(m.index + m[0].length); }
// 3. rafraîchissement : plus de panneaux de planification à repositionner
{ const m = /\nfunction rafraichirPlan\(\)\{/.exec(s); if (!m) throw new Error('rafraichirPlan introuvable'); const fin = finBloc(s, m.index + m[0].length - 1);
  s = s.slice(0, m.index) + '\nfunction rafraichirPlan(){ rendre(); }' + s.slice(fin); }
// 4. gestionnaires de la planification : seul « Annuler le déplacement » reste
s = retirerEntre(s, "document.addEventListener('click',e=>{\n  const t=e.target, action=t.closest('[data-plan-double]", "\n},true);\n", 'gestionnaire clics planification');
s = retirerEntre(s, "document.addEventListener('change',e=>{\n  if(e.target.matches('[data-plan-choix]'))", "\n});\n", 'gestionnaire listes planification');
s = remplacerUneFois(s, "document.addEventListener('keydown',e=>{\n  if(e.key!=='Tab'", "document.addEventListener('click',e=>{ if(e.target.closest('[data-plan-annuler]')){ e.preventDefault(); e.stopImmediatePropagation(); annulerPlan(); } },true);\ndocument.addEventListener('keydown',e=>{\n  if(e.key!=='Tab'", 'gestionnaire annuler');
// 5. glisser au pointeur de l'ancienne planification (la Grille a le sien)
s = retirerEntre(s, '// Déplacement au pointeur : la roulette reste disponible', "window.addEventListener('blur',()=>terminerGestePlan(true));", 'glisser planification');
const n = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`lot 2 appliqué : ${Math.round((avant - s.length) / 1024)} Ko de moins, syntaxe JS valide (${n} scripts)`);
