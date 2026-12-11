"""Prépare un essai local de la grille de l'année : les données copiées de T: ne sont jamais réécrites."""
from pathlib import Path
from preparer_installation import html_livrable

racine = Path(__file__).resolve().parent.parent
destination = racine / 'output' / 'preview-grille'
for nom in ('donnees.js', 'etudiants.js'):
    if not (destination / nom).is_file():
        raise SystemExit(f'Copie locale nécessaire : {destination / nom}')

apercu = r'''
<script>
// Essai isolé : chaque écriture reste dans cette fenêtre, aucun accès fichier.
const MEMOIRE_PREVIEW = {texte:'window.DONNEES = '+JSON.stringify(D)+';', date:1};
const fichierPreview = {
  async getFile(){return {lastModified:MEMOIRE_PREVIEW.date,text:async()=>MEMOIRE_PREVIEW.texte};},
  async createWritable(){let texte='';return {async write(t){texte=t;},async close(){MEMOIRE_PREVIEW.texte=texte;MEMOIRE_PREVIEW.date++;}};}
};
const dossierPreview = {async getDirectoryHandle(){return this;},async getFileHandle(){return {async createWritable(){return {async write(){},async close(){}};}};}};
activerEncodage = async function(){
  etat.admin=true;etat.encodage=true;
  Object.assign(ENR,{dossier:dossierPreview,fichier:fichierPreview,derniere:MEMOIRE_PREVIEW.date,public:null,etat:'ok',erreur:'',bloque:false,sauvegardeA:Date.now()});
  rendre();return true;
};
publierProfs = function(){alerte('La publication sur le site est désactivée dans cet essai.');};
ouvrirSauvegardes = function(){alerte('Cet essai garde les modifications en mémoire uniquement. Rechargez la page pour revenir aux données initiales.');};
const bandeauPreview=document.createElement('div');
bandeauPreview.className='preview-note';
bandeauPreview.style.cssText='padding:10px;border-radius:6px;background:#FFF1D8;color:#543B0A;font:12px/1.5 Inter,system-ui;';
bandeauPreview.textContent='ESSAI LOCAL · Aucun changement sur T: ni sur le site. Rechargez la page pour recommencer.';
document.querySelector('body>header').insertBefore(bandeauPreview,document.querySelector('body>header .actions'));
const stylePreview=document.createElement('style');stylePreview.textContent='@media(max-width:700px){.preview-note{display:none}}';document.head.append(stylePreview);
activerEncodage();
etat.vue='grille';
ouvrir('section',D.sections.some(s=>s.id==='Educ 1A')?'Educ 1A':D.sections[0].id);
</script>
'''
html = html_livrable().replace('</body>', apercu + '\n</body>')
(destination / 'index.html').write_text(html, encoding='utf-8')
print('Aperçu prêt :', destination / 'index.html')
