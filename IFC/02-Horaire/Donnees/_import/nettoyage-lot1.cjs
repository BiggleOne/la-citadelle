// Lot 1 du nettoyage : encodage sur 4 semaines (remplacé par la Grille), marquage « Prévenu » (retiré),
// accès à l'ancienne planification (retiré). Remplacements exacts : si un morceau manque, rien n'est écrit.
// node _import/nettoyage-lot1.cjs <fichier.html>
const fs = require('fs');
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8');
const avant = s.length;
const remplacer = (a, b, nom) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${nom} : trouvé ${n} fois au lieu d'une`); s = s.replace(a, b); };
const ligneQuiCommencePar = (debut, nom) => { const i = s.indexOf('\n' + debut); if (i < 0) throw new Error(nom + ' introuvable'); const j = s.indexOf('\n', i + 1); s = s.slice(0, i) + s.slice(j); };

// 1. fonctions de l'encodage sur 4 semaines
ligneQuiCommencePar('function v4Encoder(id){', 'v4Encoder');
ligneQuiCommencePar('async function v4Paint(j,k){', 'v4Paint');
// 2. raccourci Ctrl+Z de cet encodage (la Grille a le sien)
ligneQuiCommencePar("document.addEventListener('keydown',e=>{if(etat.vue==='encode'&&etat.admin", 'Ctrl+Z encode');
// 3. page d'une fiche : plus d'onglet Encoder, plus d'accès à l'ancienne planification
remplacer("if(etat.v4Legacy&&etat.admin)return '<div class=\"v4-help\"><button class=\"ix-pill\" data-v4-return>← Revenir aux nouveaux onglets</button></div>'+ixOriginalEntity();", '', 'branche planification');
remplacer("if(['grille','frise'].includes(etat.vue))etat.vue=etat.vue==='grille'&&etat.admin&&type==='section'?'encode':'semaine';if(etat.vue==='encode'&&(!etat.admin||PUBLIC||type!=='section'))etat.vue='semaine';", "if(!['semaine','annee','parcours'].includes(etat.vue))etat.vue='semaine';", 'conversion encode');
remplacer(",...(etat.admin&&!PUBLIC&&type==='section'?[['encode','Encoder ✎']]:[])", '', 'onglet Encoder');
remplacer("etat.vue==='encode'?'Choisir un pinceau, puis un créneau':", '', 'aide Encoder');
remplacer("etat.vue==='encode'?v4Encoder(id):", '', 'contenu Encoder');
// 4. gestionnaire de clics : seulement les actions qui existent encore
const i = s.indexOf("document.addEventListener('click',async e=>{const t=e.target,b=t.closest('[data-v4-tab],");
if (i < 0) throw new Error('gestionnaire v4 introuvable');
const j = s.indexOf('\n', i);
s = s.slice(0, i) + "document.addEventListener('click',e=>{const t=e.target,b=t.closest('[data-v4-tab],[data-v4-situation],[data-v4-section],[data-v4-path],[data-ix-parcours]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(b.hasAttribute('data-ix-parcours')){etat.page='ecole';ixToggleTools(false);rendre();window.scrollTo(0,0);return}if(b.hasAttribute('data-v4-tab')){etat.vue=b.dataset.v4Tab;etat.v4Legacy=false;etat.vueChoisie=true;rendre();return}if(b.hasAttribute('data-v4-situation')){V4.situation=b.dataset.v4Situation;rendre();return}if(b.hasAttribute('data-v4-section')){V4.section=b.dataset.v4Section;rendre();return}if(b.hasAttribute('data-v4-path')){etat.vue='parcours';ixOpen('section',b.dataset.v4Path);return}},true);" + s.slice(j);
fs.writeFileSync(f, s);
console.log(`lot 1 appliqué : ${Math.round((avant - s.length) / 1024)} Ko de moins`);
