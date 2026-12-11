// Suivi IFC : ouverture du dossier (26/11/2026). node corriger-ouverture.cjs "<Suivi IFC.html>"
const fs = require('fs');
const f = process.argv[2];
const brut = fs.readFileSync(f, 'utf8'), crlf = brut.includes('\r\n');
let s = brut.replace(/\r\n/g, '\n');
const r1 = (a, b, nom) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${nom} : trouvé ${n} fois`); s = s.replace(a, () => b); };

// lien « Choisir un autre dossier » sous le bouton d'ouverture
r1(`    <button class="big" id="btnOpen">Ouvrir le dossier</button>\n    <div class="err" id="err"></div>`,
   `    <button class="big" id="btnOpen">Ouvrir le dossier</button>\n    <button type="button" class="autre-dossier" id="btnAutre" hidden>Choisir un autre dossier</button>\n    <div class="err" id="err" role="alert"></div>`, 'bouton autre');
r1(`.err{color:var(--rouge);font-weight:600;margin-top:14px}`,
   `.err{color:var(--rouge);font-weight:600;margin-top:14px}\n.autre-dossier{display:block;margin-top:12px;background:none;border:0;padding:0;color:var(--doux);text-decoration:underline;cursor:pointer;font:inherit;font-size:14px}\n#err button{margin-top:10px;background:var(--encre);color:var(--papier);border:0;border-radius:999px;padding:9px 18px;font-weight:600;cursor:pointer}`, 'css');

// mémoire du dossier : l'oubli est vraiment écrit avant un rechargement
r1(`async function saveHandle(h){try{const db=await idb();db.transaction('h','readwrite').objectStore('h').put(h,'dir');}catch(e){}}`,
   `async function saveHandle(h){try{const db=await idb();await new Promise(r=>{const t=db.transaction('h','readwrite');t.objectStore('h').put(h,'dir');t.oncomplete=t.onerror=t.onabort=r;});}catch(e){}}`, 'saveHandle');

r1(`(async()=>{const h=await loadHandle(); if(h){$('btnOpen').textContent='Reprendre « '+h.name+' »';$('btnOpen').dataset.saved='1';}})();`,
   `(async()=>{const h=await loadHandle(); if(h){$('btnOpen').textContent='Reprendre « '+h.name+' »';$('btnOpen').dataset.saved='1';$('btnAutre').hidden=false;}})();`, 'reprendre');

// ouverture : retour visible, autorisation seulement si nécessaire, veille, dossier vérifié, messages clairs
const debut = s.indexOf(`$('btnOpen').onclick=async()=>{`), fin = s.indexOf(`$('btnRefresh').onclick=()=>reload();`);
if (debut < 0 || fin < debut) throw new Error('bloc d’ouverture introuvable');
s = s.slice(0, debut) + `/* dossier attendu : celui de cette page (nom vérifié avant d'accepter) */
const NOM_SUIVI="03. Organisation de l'année";
const NOM_PAGE=decodeURIComponent(location.pathname).replace(/\\/[^\\/]*$/,'').split('/').pop();
const memeNom=(a,b)=>String(a).normalize('NFC').toLowerCase()===String(b).normalize('NFC').toLowerCase();
let etapeOuv='', ouvEnCours=false;
async function oublierDossier(){await saveHandle(null);delete $('btnOpen').dataset.saved;$('btnAutre').hidden=true;}
async function verifierDossier(h){
  const refus=async m=>{await oublierDossier();throw new Error(m);};
  const ici="Choisissez le dossier T:\\\\Ecole_IFC\\\\03. Organisation de l'année.";
  if(!memeNom(h.name,NOM_SUIVI)&&!memeNom(h.name,NOM_PAGE)) await refus("Le dossier choisi (« "+h.name+" ») n'est pas celui du suivi. "+ici);
  try{await h.getFileHandle(XLSX_NAME);}catch(e){await refus("Le fichier "+XLSX_NAME+" n'est pas dans le dossier « "+h.name+" ». "+ici);}
  try{await h.getFileHandle(SUIVI_NAME);}catch(e){await refus("Le dossier « "+h.name+" » ne contient pas "+SUIVI_NAME+", le fichier des coches de l'équipe : ce n'est pas le bon dossier. "+ici);}
}
/* une étape qui n'avance pas : on dit laquelle et comment s'en sortir */
function veilleOuverture(){
  if(!ouvEnCours||etapeOuv==='choix') return;
  if(etapeOuv==='lecture'){$('err').textContent='Lecture des données en cours…';return;}
  const attente=/^autorisation/.test(etapeOuv);
  $('err').innerHTML=(attente
    ?"Le navigateur attend votre accord pour modifier les fichiers ("+esc(etapeOuv)+"). Regardez en haut de la fenêtre, sous la barre d'adresse : une petite question « Modifier les fichiers ? » doit être ouverte. Choisissez <b>« Autoriser à chaque visite »</b>.<br>Vous ne la voyez pas ? Cliquez ci-dessous : le dossier sera oublié et la page se rechargera."
    :"L'ouverture n'avance plus (étape : "+esc(etapeOuv)+"). Cliquez ci-dessous : le dossier sera oublié et la page se rechargera.")
    +"<br><button type='button' id='btnOubli'>Oublier le dossier et recommencer</button>";
  $('btnOubli').onclick=async()=>{await oublierDossier();location.reload();};
}
$('btnOpen').onclick=async()=>{
  if(ouvEnCours){veilleOuverture();return;}
  ouvEnCours=true; $('err').textContent='';
  const lib=$('btnOpen').textContent; $('btnOpen').textContent='Ouverture…';
  const veille=setInterval(veilleOuverture,6000);
  try{
    etapeOuv='dossier retenu';
    let h=$('btnOpen').dataset.saved?await loadHandle():null;
    if(h){ etapeOuv='autorisation du dossier « '+h.name+' »';
      try{ if(await h.queryPermission({mode:'readwrite'})!=='granted'&&await h.requestPermission({mode:'readwrite'})!=='granted') h=null; }catch(e){ h=null; } }
    if(!h){ etapeOuv='choix'; h=await window.showDirectoryPicker({id:'suivi-ifc',mode:'readwrite'}); }
    etapeOuv='vérification du dossier';
    await verifierDossier(h);
    dir=h; await saveHandle(h);
    etapeOuv='lecture';
    await reload();
    $('start').hidden=true; $('shell').hidden=false;
    setInterval(()=>reload(true),60000);
  }catch(e){
    $('err').textContent=e.name==='AbortError'
      ?"Le dossier n'est pas ouvert : aucun dossier n'a été choisi, ou l'accès en modification a été refusé. Cliquez à nouveau, choisissez T:\\\\Ecole_IFC\\\\03. Organisation de l'année et acceptez l'accès en modification."
      :(e.message||String(e));
  }finally{
    clearInterval(veille); ouvEnCours=false;
    $('btnOpen').textContent=$('btnOpen').dataset.saved?lib:'Ouvrir le dossier';
  }
};
$('btnAutre').onclick=async()=>{await oublierDossier();$('btnOpen').textContent='Ouvrir le dossier';$('btnOpen').click();};
` + s.slice(fin);

// syntaxe des scripts en ligne
const vm = require('vm'); let n = 0;
for (const m of s.matchAll(/<script>([\s\S]*?)<\/script>/g)) { new vm.Script(m[1]); n++; }
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log(`ouverture corrigée (${n} script(s) valide(s))`);
