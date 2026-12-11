// Passage en mode encodage visible (26/11/2026) : sur le poste de la personne qui encode les absences,
// « Passer en mode encodage » ne faisait rien (Chrome et Edge). Avec un dossier retenu, l'application attendait
// l'autorisation du navigateur (petite bulle sous la barre d'adresse) sans rien afficher.
// 1. message « Passage en mode encodage… » dès le clic ; un seul passage à la fois ;
// 2. autorisation demandée seulement si elle n'est pas déjà acquise (queryPermission d'abord) ;
// 3. veille : si une étape sans fenêtre dure plus de 6 s, une fenêtre dit laquelle et propose d'oublier les dossiers retenus ;
// 4. copie publique : rien d'affiché ici avant (la page publique ne peut pas encoder) : message clair ;
// 5. mode admin : les erreurs de la page s'affichent au lieu de passer inaperçues.
// node _import/corrections-encodage-visible.cjs <app-nouvelle/index.html>
const fs = require('fs');
const {remplacerUneFois: r1, verifierSyntaxe} = require('./outils-nettoyage.cjs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');

// 1, 3, 4. enveloppe du passage en encodage
s = r1(s, "async function activerEncodage(){\n  if (PUBLIC) return false;\n  if (!etat.admin) return demanderMdp();",
`let etape = '', encEnCours = false;
async function activerEncodage(){
  if (PUBLIC){ alerte('Cette page est la copie de consultation : on ne peut pas y encoder. Ouvrez la page du dossier Prive : ' + DOSSIER_PAGE.replace(/[^\\\\]+$/, 'Prive') + '\\\\index.html'); return false; }
  if (encEnCours){ veilleEncodage(true); return false; }
  encEnCours = true; etape = 'démarrage'; veilleEncodage.vu = false;
  if (etat.admin) toast('Passage en mode encodage…');
  const veille = setInterval(() => veilleEncodage(false), 6000);
  try { return await activerEncodage0(); }
  finally { encEnCours = false; clearInterval(veille); }
}
/* étape qui n'avance pas sans qu'aucune fenêtre ne soit ouverte : on le dit, une fois */
function veilleEncodage(force){
  if (!encEnCours || (!force && (veilleEncodage.vu || $('#voile').classList.contains('vu') || /^choix/.test(etape)))) return;
  veilleEncodage.vu = true;
  const attente = /^autorisation/.test(etape);
  $('#fenetre').onclick = $('#fenetre').oninput = $('#fenetre').onchange = null;
  $('#fenetre').className = 'fenetre petite';
  $('#fenetre').innerHTML = '<header><div><span class="type">Encodage</span><h2>Le passage en mode encodage attend</h2></div><button class="fermer" data-fermer>×</button></header><div class="corps">'
    + (attente
      ? '<p style="margin-top:0">Le navigateur attend votre accord pour modifier les fichiers (' + esc(etape) + ').</p><p>Regardez en haut de la fenêtre, sous la barre d’adresse : une petite question « Modifier les fichiers ? » doit être ouverte. Choisissez <b>« Autoriser à chaque visite »</b> (ou « Autoriser »).</p><p class="aide">Vous ne la voyez pas ? Cliquez ci-dessous : le navigateur oubliera les dossiers retenus, la page se rechargera et le dossier vous sera redemandé.</p>'
      : '<p style="margin-top:0">Le passage en mode encodage n’avance plus (étape : ' + esc(etape) + ').</p><p class="aide">Cliquez ci-dessous : le navigateur oubliera les dossiers retenus et la page se rechargera. Si cela recommence, notez l’étape ci-dessus et transmettez-la.</p>')
    + '</div><div class="pied"><button class="btn discret" data-fermer>Fermer</button><button class="btn" data-oublier-recharger>Oublier les dossiers et recharger</button></div>';
  $('#voile').classList.add('vu');
}
async function activerEncodage0(){
  if (!etat.admin) return demanderMdp();`, 'enveloppe');
s = r1(s, "  let etape = 'vérification des autres onglets';", "  etape = 'vérification des autres onglets';", 'etape');

// 2. autorisation : seulement si elle n'est pas déjà acquise
s = r1(s, "    if (h){ try { if ((await h.requestPermission({mode:'readwrite'})) !== 'granted') h = null; } catch(e){ h = null; } }",
  "    if (h){ etape = 'autorisation du dossier retenu « ' + h.name + ' »';\n" +
  "      try { if ((await h.queryPermission({mode:'readwrite'})) !== 'granted' && (await h.requestPermission({mode:'readwrite'})) !== 'granted') h = null; } catch(e){ h = null; } }",
  'autorisation privé');
s = r1(s, "  if (p){ try { if ((await p.requestPermission({mode:'readwrite'})) !== 'granted') p = null; } catch(e){ p = null; } }",
  "  if (p){ etape = 'autorisation du dossier public retenu « ' + p.name + ' »';\n" +
  "    try { if ((await p.queryPermission({mode:'readwrite'})) !== 'granted' && (await p.requestPermission({mode:'readwrite'})) !== 'granted') p = null; } catch(e){ p = null; } }",
  'autorisation public');
s = r1(s, "    try { p = await window.showDirectoryPicker({id:'horaires-ifc-public', mode:'readwrite'}); } catch(e){ return; }",
  "    etape = 'choix du dossier public';\n    try { p = await window.showDirectoryPicker({id:'horaires-ifc-public', mode:'readwrite'}); } catch(e){ return; }",
  'choix public');
s = r1(s, "    const oui = await confirmer2('Copie publique',", "    etape = 'choix du dossier public';\n    const oui = await confirmer2('Copie publique',", 'confirmer public');

// bouton « Oublier les dossiers et recharger »
s = r1(s, "  if (t.closest('[data-changer-dossier]')) return changerDossier();",
  "  if (t.closest('[data-changer-dossier]')) return changerDossier();\n" +
  "  if (t.closest('[data-oublier-recharger]')){ await idb(true, null); await idb(true, null, 'public'); location.reload(); return; }",
  'clic oublier');

// 5. erreurs de la page visibles en mode admin
s = r1(s, "const CANAL = 'BroadcastChannel' in window",
`window.addEventListener('error', e => { try { if (etat.admin && !PUBLIC && !/ResizeObserver/.test(e.message || '')) alerte('Erreur dans la page : ' + (e.message || 'inconnue') + (e.lineno ? ' [ligne ' + e.lineno + ']' : '') + '. Notez ce message et transmettez-le.'); } catch(x){} });
window.addEventListener('unhandledrejection', e => { try { if (etat.admin && !PUBLIC) alerte('Erreur dans la page : ' + ((e.reason && e.reason.message) || e.reason || 'inconnue') + '. Notez ce message et transmettez-le.'); } catch(x){} });
const CANAL = 'BroadcastChannel' in window`, 'erreurs');

const nb = verifierSyntaxe(s);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`passage en encodage visible (${nb} scripts valides)`);
