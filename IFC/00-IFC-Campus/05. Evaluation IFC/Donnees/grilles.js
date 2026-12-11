(() => {
  'use strict';
  const form = document.querySelector('#grille-form');
  const el = id => document.getElementById('grille-' + id);
  const lignes = texte => texte.split('\n').map(x=>x.trim()).filter(Boolean);
  const h = valeur => String(valeur ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const champs = (label,cle,valeur,attrs='required') =>
    '<label>'+label+'<input data-champ="'+cle+'" '+attrs+' value="'+h(valeur)+'"></label>';
  const aire = (label,cle,texte,attrs='required') =>
    '<label class="grille-large">'+label+'<textarea data-champ="'+cle+'" '+attrs+' rows="2">'+h(texte)+'</textarea></label>';
  const liste = (label,cle,valeur,multiple=false) =>
    '<label>'+label+'<select data-champ="'+cle+'" data-choix="'+h(JSON.stringify(valeur))+'" '+(multiple?'multiple size="3"':'required')+'></select></label>';

  const entrees = type => [...form.querySelectorAll('[data-ligne="'+type+'"]')];
  const champ = (ligne, cle) => ligne.querySelector(':scope > .grille-champs [data-champ="'+cle+'"]');
  const orphelins = document.querySelector('#criteres-orphelins');
  const filtreCours = document.querySelector('#filtre-cours');

  function codePropose(type) {
    const prefixe = {cours:'cours-',acquis:'A',criteres:'C'}[type];
    const existants = new Set(entrees(type).map(row=>champ(row,'id').value));
    let n = 1;
    while (existants.has(prefixe + n)) n++;
    return prefixe + n;
  }

  function ajouter(type, data = {id:codePropose(type)}) {
    const div = document.createElement('div');
    div.className = 'grille-ligne';
    div.dataset.ligne = type;
    div.dataset.identifiant = data.id;
    let contenu = champs('Code','id',data.id,'required maxlength="30"');
    if (type === 'cours') {
      contenu += champs('Libellé court','court',data.court,'required maxlength="100"')+
        champs('Intitulé','nom',data.nom,'required maxlength="250" list="cours-officiels"')+
        champs('Périodes','periodes',data.periodes ?? 0,'required type="number" min="0" max="2000" step="1"')+
        champs('Autonomie','autonomie',data.autonomie ?? autonomieGips(data.id, undefined, data.nom) ?? 0,'required type="number" min="0" max="2000" step="1"');
    } else if (type === 'acquis') {
      contenu += champs('Titre de l’acquis','titre',data.titre,'required maxlength="250"')+
        aire('Texte de référence','texte',data.texte,'required maxlength="5000"')+
        '<details class="grille-large critere-details"><summary>Points éventuels du dossier</summary>'+
        aire('Un point par ligne','points',data.points?.join('\n'),'maxlength="15000"')+'</details>';
    } else {
      contenu += liste('Cours responsable','cours',data.cours ?? '')+
        '<label class="grille-check"><input data-champ="requis" type="checkbox" '+(data.requis===false?'':'checked')+'> Critère requis</label>'+
        aire('Texte à évaluer','texte',data.texte,'required maxlength="5000"')+
        '<details class="grille-large critere-details"><summary>Rattachement et contributions</summary><div class="grille-champs">'+
        liste('Acquis','acquis',data.acquis ?? '')+
        liste('Cours contributeurs', 'contributeurs',data.contributeurs ?? [],true)+
        champs('Origine ou remarque','origine',data.origine,'maxlength="150"')+'</div></details>';
    }
    const libelle = {cours:'le cours',acquis:'l’acquis',criteres:'le critère'}[type];
    div.innerHTML = (type==='acquis'?'<h3 data-titre-acquis></h3>':'')+
      '<div class="grille-champs">'+contenu+'</div>'+
      (type==='acquis'?'<div class="criteres-acquis" data-criteres></div><div class="grille-actions">'+
        '<button class="btn" type="button" data-ajouter-critere>Ajouter un critère à cet acquis</button>'+
        '<button class="btn" type="button" data-coller-criteres>Coller plusieurs critères</button></div>'+
        '<div class="coller" data-zone-coller hidden><label>Un critère par ligne. Ils seront rattachés au cours choisi dans le filtre.'+
        '<textarea rows="4" data-texte-coller></textarea></label><div class="grille-actions">'+
        '<button class="btn" type="button" data-ajouter-colles>Ajouter ces critères</button>'+
        '<button class="btn subtle" type="button" data-fermer-coller>Annuler</button></div></div>':'')+
      '<button class="btn subtle" type="button" data-retirer>Retirer '+libelle+'</button>';
    (type==='criteres'?orphelins.lastElementChild:el(type)).append(div);
    return div;
  }
  const lireOptions = type => entrees(type).map(row=>{
    const id = champ(row,'id').value.trim();
    const txt = champ(row,type==='cours'?'court':'titre').value.trim();
    return [id, id + (txt ? ' · '+txt : '')];
  }).filter(([id])=>id);
  function rafraichir() {
    const cours = lireOptions('cours'), acquis = lireOptions('acquis');
    const unique = entrees('cours').length===1 ? cours[0] : null;
    form.toggleAttribute('data-cours-unique',Boolean(unique));
    const info = document.querySelector('#cours-unique-info');
    info.hidden = !unique;
    info.textContent = unique ? 'Tous les critères relèvent du cours '+unique[1]+'.' : '';
    for (const select of form.querySelectorAll('[data-ligne="criteres"] select[data-champ]')) {
      const choisies = select.dataset.choix ? JSON.parse(select.dataset.choix) :
        select.multiple ? [...select.selectedOptions].map(o=>o.value) : select.value;
      delete select.dataset.choix;
      const options = select.dataset.champ === 'acquis' ? acquis : cours;
      const valeurs = select.multiple ? choisies : choisies ? [choisies] : [];
      select.replaceChildren();
      if (!select.multiple) select.add(new Option('Sélectionner…',''));
      for (const [id,label] of options) select.add(new Option(label,id,false,valeurs.includes(id)));
      for (const id of valeurs.filter(v=>!options.some(([c])=>c===v))) {
        select.add(new Option(id + ' · À vérifier',id,false,true));
      }
    }
    const selection = filtreCours.value;
    filtreCours.replaceChildren(new Option('Tous les cours',''),...cours.map(([id,lib])=>new Option(lib,id)));
    if(!unique && cours.some(([id])=>id===selection)) filtreCours.value=selection;
    const groupes = new Map();
    for(const row of entrees('acquis')){
      const code=champ(row,'id').value.trim();
      const titre=champ(row,'titre').value.trim();
      row.querySelector('[data-titre-acquis]').textContent=[code,titre].filter(Boolean).join(' · ') || 'Nouvel acquis';
      if(code && !groupes.has(code)) groupes.set(code,row.querySelector('[data-criteres]'));
    }
    for(const row of entrees('criteres')){
      const destination=groupes.get(champ(row,'acquis').value) || orphelins.lastElementChild;
      if(row.parentElement!==destination) destination.append(row);
    }
    orphelins.hidden=!orphelins.lastElementChild.childElementCount;
    filtrerCriteres();
  }
  function filtrerCriteres(){
    const choix=filtreCours.value;
    document.querySelector('#acquis-vide').hidden=entrees('acquis').length>0;
    // Les acquis restent visibles : on doit pouvoir y ajouter les premiers critères du cours choisi.
    let visibles=0;
    for(const row of entrees('acquis')){
      for(const critere of row.querySelector('[data-criteres]').children){
        critere.hidden=Boolean(choix && champ(critere,'cours').value!==choix);
        if(!critere.hidden)visibles++;
      }
    }
    document.querySelector('#aucun-critere-filtre').hidden=!choix || visibles>0;
  }
  // Degré de maîtrise : un critère par ligne, avec sa pondération en fin de ligne (« /20 » ou « | 20 »).
  // Sans pondération, les 50 points se partagent à parts égales.
  const nombre = new Intl.NumberFormat('fr-BE',{maximumFractionDigits:4});
  function lireMaitrise(texte) {
    const dimensions=[], poids=[];
    for(const ligne of lignes(texte)){
      const m=ligne.match(/^(.*\S)\s*[|/]\s*(\d+(?:[.,]\d+)?)\s*(?:points?|pts?)?\s*$/i);
      dimensions.push(m?m[1].trim():ligne);
      poids.push(m?Number(m[2].replace(',','.')):null);
    }
    return poids.some(x=>x!==null)?{dimensions,ponderations:poids}:{dimensions};
  }
  const texteMaitrise = ref => (ref.dimensions||[]).map((d,i)=>
    Array.isArray(ref.ponderations)&&ref.ponderations.length===ref.dimensions.length?d+' /'+nombre.format(ref.ponderations[i]):d).join('\n');
  function erreurPonderation(m) {
    if(!m.ponderations)return '';
    if(m.ponderations.some(x=>x===null))return 'Donnez une pondération à chaque critère de maîtrise, ou à aucun.';
    if(m.ponderations.some(x=>!(x>0)))return 'Chaque pondération de la maîtrise doit être supérieure à zéro.';
    const total=m.ponderations.reduce((a,b)=>a+b,0);
    return Math.abs(total-50)>0.001?'Les pondérations de la maîtrise totalisent '+nombre.format(total)+' points au lieu de 50.':'';
  }
  function bareme() {
    const m = lireMaitrise(el('dimensions').value), n = m.dimensions.length;
    const erreur = erreurPonderation(m);
    el('barreme').textContent = !n ? '' : erreur ? erreur
      : m.ponderations ? 'Pondération de la grille : '+m.ponderations.map(x=>nombre.format(x)).join(' + ')+' = 50 points.'
      : 'Plafond par critère : '+nombre.format(50/n)+' points. Pour une autre ventilation, ajoutez « /20 » en fin de ligne.';
    el('barreme').classList.toggle('error',Boolean(erreur));
  }
  form.addEventListener('input',event=>{
    if(event.target===el('dimensions')) bareme();
  });
  form.addEventListener('change',e=>{
    if(e.target===filtreCours){filtrerCriteres();return;}
    const row=e.target.closest('[data-ligne]');
    if(!row)return;
    const type=row.dataset.ligne;
    if(e.target===champ(row,'id') && ['acquis','cours'].includes(type)){
      const ancien=row.dataset.identifiant;
      const nouveau=e.target.value.trim();
      if(nouveau && nouveau!==ancien){
        for(const critere of entrees('criteres')){
          const select=champ(critere,type);
          if(select.value===ancien)select.dataset.choix=JSON.stringify(nouveau);
          if(type==='cours'){
            const autres=champ(critere,'contributeurs');
            autres.dataset.choix=JSON.stringify([...autres.selectedOptions].map(o=>o.value===ancien?nouveau:o.value));
          }
        }
      }
      row.dataset.identifiant=nouveau;
    }
    rafraichir();
    actualiserEntete();
    if(type==='cours')detailsOfficiel();
  });
  form.addEventListener('click',e=>{
    const bouton=e.target.closest('button');
    if(!bouton) return;
    if(bouton.dataset.ajouter) {
      if(bouton.dataset.ajouter==='acquis')filtreCours.value='';
      const row=ajouter(bouton.dataset.ajouter);
      rafraichir();
      row.querySelector('input').focus();
    } else if(bouton.hasAttribute('data-ajouter-critere')){
      const acquis=champ(bouton.closest('[data-ligne="acquis"]'),'id').value.trim();
      if(!acquis){annonce('Renseignez le code de cet acquis avant d’ajouter un critère.',true);return;}
      const row=ajouter('criteres',{id:codePropose('criteres'),acquis,cours:filtreCours.value});
      rafraichir();
      champ(row,'texte').focus();
    } else if(bouton.dataset.coller==='acquis'){
      const zone=document.querySelector('#coller-acquis');
      zone.hidden=false;
      zone.querySelector('textarea').focus();
    } else if(bouton.id==='coller-acquis-ajouter'){
      const zone=document.querySelector('#coller-acquis');
      const textes=lignes(zone.querySelector('textarea').value);
      if(!textes.length){annonce('Collez au moins un acquis, un par ligne.',true);return;}
      filtreCours.value='';
      for(const ligne of textes){
        const [avant,...apres]=ligne.split(' | ');
        const texte=apres.length?apres.join(' | ').trim():ligne;
        const titre=apres.length?avant.trim():texte.length>80?texte.slice(0,77).trim()+'…':texte;
        ajouter('acquis',{id:codePropose('acquis'),titre,texte});
      }
      zone.querySelector('textarea').value='';
      zone.hidden=true;
      modifie=true;
      rafraichir();actualiserEntete();
      annonce(textes.length+' acquis ajouté(s). Vérifiez leurs titres.');
    } else if(bouton.hasAttribute('data-coller-criteres')){
      const zone=bouton.closest('[data-ligne="acquis"]').querySelector('[data-zone-coller]');
      zone.hidden=false;
      zone.querySelector('textarea').focus();
    } else if(bouton.hasAttribute('data-ajouter-colles')){
      const row=bouton.closest('[data-ligne="acquis"]');
      const acquis=champ(row,'id').value.trim();
      const zone=row.querySelector('[data-zone-coller]');
      const textes=lignes(zone.querySelector('textarea').value);
      if(!acquis){annonce('Renseignez le code de cet acquis avant d’ajouter des critères.',true);return;}
      if(!textes.length){annonce('Collez au moins un critère, un par ligne.',true);return;}
      for(const texte of textes)ajouter('criteres',{id:codePropose('criteres'),acquis,cours:filtreCours.value,texte});
      zone.querySelector('textarea').value='';
      zone.hidden=true;
      modifie=true;
      rafraichir();actualiserEntete();
      annonce(textes.length+' critère(s) ajouté(s) à '+acquis+(filtreCours.value||form.hasAttribute('data-cours-unique')?'.':'. Choisissez leur cours responsable.'));
    } else if(bouton.hasAttribute('data-fermer-coller')){
      const zone=bouton.closest('.coller');
      zone.querySelector('textarea').value='';
      zone.hidden=true;
    } else if(bouton.hasAttribute('data-retirer')) {
      const row=bouton.closest('[data-ligne]');
      const type=row.dataset.ligne;
      const criteres=row.querySelector('[data-criteres]');
      if(criteres?.childElementCount){
        if(!window.confirm('Retirer cet acquis ? Ses critères restent disponibles pour les rattacher.'))return;
        orphelins.lastElementChild.append(...criteres.children);
      }
      row.remove();
      rafraichir();
      form.querySelector('[data-ajouter="'+(type==='criteres'?'acquis':type)+'"]').focus();
    }
  });
  function collecter(type) {
    return entrees(type).map(row=>Object.fromEntries(
      [...row.querySelectorAll(':scope > .grille-champs [data-champ]')].map(x=>{
        const cle=x.dataset.champ;
        const valeur=x.type==='checkbox'?x.checked:x.multiple?[...x.selectedOptions].map(o=>o.value):
          x.type==='number'?Number(x.value):cle==='points'?lignes(x.value):x.value.trim();
        return [cle,valeur];
      })
    ));
  }

  const pilote = structuredClone(window.IFCReferentiel);
  const initiale = () => ({format:'ifce-grilles-t/1',site:'https://ifc.ixelles.be',ues:[{grille:pilote,versionPubliee:1}]});
  const fichier = 'grilles-locales.json';
  const editeurs = ['cours','acquis','criteres'];
  let cat=window.IFCGipsActif?.catalogue || window.IFCCatalogueGIPS;
  const bibliotheque=document.querySelector('#bibliotheque');
  const ficheUE=document.querySelector('#fiche-ue');
  const titreFiche=document.querySelector('#fiche-nom');
  const onglets=[...ficheUE.querySelectorAll('[role="tab"]')];
  let racine, donnees, dernierTexte=null, biblio=initiale(), actif='', occupe=false, modifie=false;
  const codeNormal = valeur => valeur.trim().toUpperCase().replace(/\s+/g,' ');
  function annonce(texte,erreur=false) {
    const status=ficheUE.hidden?document.querySelector('#etat-t'):el('message');
    status.textContent=texte;
    status.classList.toggle('error',erreur);
  }
  function verifier(d) {
    if(!d || typeof d.code!=='string' || !/^[A-Z0-9][A-Z0-9. /_-]{0,59}$/.test(codeNormal(d.code))
      || typeof d.titre!=='string' || typeof d.section!=='string'
      || ![...editeurs,'dimensions'].every(k=>Array.isArray(d[k])) || (d.ponderations!==undefined && !Array.isArray(d.ponderations))
      || !editeurs.every(k=>d[k].every(l=>l && typeof l.id==='string'))) {
      throw Error('La grille IFC est illisible ou son code est invalide.');
    }
  }
  function afficher() {
    const entree=biblio.ues.find(e=>e.grille.code===actif);
    const ue=choixCatalogue();
    const ref=entree?.grille || (ue ? baseGips(ue) : {});
    for(const [k,v] of Object.entries({
      code:actif,titre:ref.titre,section:ref.section,autonomie:ref.autonomie??0,
      dossier:ref.dossierPedagogique || (actif===pilote.code?pilote.code:''),gips:ref.codeGips || (actif===pilote.code?'4AESC':''),
      intro:ref.introduction,dimensions:texteMaitrise(ref)
    })) el(k).value=v??'';
    el('code').readOnly=Boolean(actif);
    el('cours').replaceChildren();
    el('acquis').replaceChildren();
    orphelins.lastElementChild.replaceChildren();
    filtreCours.value='';
    for(const k of editeurs) {
      for(const row of ref[k]??[]) ajouter(k,row);
    }
    rafraichir();bareme();
    modifie=false;
    document.querySelector('#coller-acquis').hidden=true;
    actualiserEntete();
    actualiserUes();
    actualiserGroupes();
    detailsOfficiel();
    sourcesCopie();
    if(!document.querySelector('#vue-publication').hidden) apercu();
  }
  function actualiserEntete() {
    const version=biblio.ues.find(e=>e.grille.code===actif);
    titreFiche.textContent=el('titre').value.trim() || 'Nouvelle grille';
    document.querySelector('#fiche-identite').textContent=[
      el('section').value,el('gips').value ? 'GIPS '+el('gips').value : '',
      el('dossier').value ? 'Dossier '+el('dossier').value : '',
    ].filter(Boolean).join(' · ');
    document.querySelector('#etat-version').textContent=modifie?'Modifications à enregistrer.'
      : version?.brouillon && version.versionPubliee?'Brouillon sur T: · Version '+version.versionPubliee+' publiée'
        : version?.versionPubliee?'Version '+version.versionPubliee+' publiée'
          : version?'Brouillon sur T:':'Grille à préparer';
  }
  function afficherOnglet(onglet) {
    for(const tab of onglets){
      const selection=tab===onglet;
      tab.setAttribute('aria-selected',String(selection));
      tab.tabIndex=selection?0:-1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden=!selection;
    }
    if(onglet.id==='onglet-publication')apercu();
  }
  function ouvrirFiche(code) {
    actif=code;
    bibliotheque.hidden=true;
    ficheUE.hidden=false;
    afficher();
    afficherOnglet(document.querySelector(code?'#onglet-acquis':'#onglet-identite'));
    annonce('');
    window.scrollTo(0,0);
    titreFiche.focus({preventScroll:true});
  }
  for(const onglet of onglets){
    onglet.addEventListener('click',()=>afficherOnglet(onglet));
    onglet.addEventListener('keydown',event=>{
      const i=onglets.indexOf(onglet);
      const prochain={ArrowRight:(i+1)%onglets.length,ArrowLeft:(i-1+onglets.length)%onglets.length,Home:0,End:onglets.length-1}[event.key];
      if(prochain===undefined)return;
      event.preventDefault();
      afficherOnglet(onglets[prochain]);
      onglets[prochain].focus();
    });
  }
  document.querySelector('#retour-ues').addEventListener('click',()=>{
    if(occupe || !quitter())return;
    bibliotheque.hidden=false;
    ficheUE.hidden=true;
    modifie=false;
    actualiserUes();
    document.querySelector('#gips-recherche').focus();
    window.scrollTo(0,0);
  });
  async function lire(repertoire) {
    try {return await (await (await repertoire.getFileHandle(fichier)).getFile()).text();}
    catch(e){if(e.name==='NotFoundError')return null;throw e;}
  }
  async function ecrire(dir,nom,texte,attendu) {
    const handle=await dir.getFileHandle(nom,{create:true});
    const stream=await handle.createWritable({mode:'exclusive'});
    try {
      if (attendu !== undefined) {
        const actuel = await (await handle.getFile()).text();
        if (actuel !== (attendu ?? '')) throw Error('Le fichier sur T: a changé. Rouvrez le dossier avant d’enregistrer.');
      }
      await stream.write(texte);
      await stream.close();
    }
    catch(e){await stream.abort().catch(()=>{});throw e;}
  }
  async function sauver(prochain) {
    if(!donnees) throw Error('Autorisez d’abord le dossier sur T: (bouton en haut de la page).');
    const avant=await lire(donnees);
    if(avant!==dernierTexte) throw Error('Le fichier sur T: a changé. Rouvrez le dossier avant d’enregistrer.');
    const suivant=JSON.stringify(prochain,null,2)+'\n';
    if(avant!==suivant){
      if(avant!==null){
        const a=await racine.getDirectoryHandle('_archives',{create:true});
        const date=new Date().toISOString().replace(/[:.]/g,'-');
        const d=await a.getDirectoryHandle(date.slice(0,10)+'_grilles-locales',{create:true});
        try {await d.getFileHandle('LISEZ-MOI.md');}
        catch(e){
          if(e.name!=='NotFoundError')throw e;
          await ecrire(d,'LISEZ-MOI.md','Versions précédentes des grilles. Fichier actif : Donnees/grilles-locales.json.\n');
        }
        await ecrire(d,'grilles-'+date+'-'+crypto.randomUUID().slice(0,8)+'.json',avant);
      }
      await ecrire(donnees,fichier,suivant,avant);
      dernierTexte=suivant;
    }
    biblio=prochain;
    await ecrireEtat();
  }
  // Résumé pour l’accueil de la page (aucune donnée nominative), gardé aussi sur T: pour une ouverture sans dossier autorisé.
  async function ecrireEtat() {
    if(!donnees)return;
    const ues=biblio.ues.map(e=>({code:e.grille.code,codeGips:e.grille.codeGips||'',titre:e.grille.titre,section:e.grille.section,
      etat:etatGrille(e),version:e.versionPubliee}));
    window.dispatchEvent(new CustomEvent('ifc-grilles',{detail:{ues}}));
    const texte='window.IFCGrillesEtat = '+JSON.stringify({date:new Date().toISOString(),ues})+';\n';
    try {await ecrire(donnees,'grilles-etat.js',texte);}
    catch {/* Le résumé est secondaire : la bibliothèque reste la référence. */}
  }
  function quitter(){return !modifie || window.confirm('Quitter cette grille sans enregistrer les modifications ?');}
  // Ouvre la bibliothèque du dossier choisi. Le dossier est mémorisé : il suffit ensuite d’autoriser l’accès une fois par session.
  async function chargerDossier(r){
    await r.getFileHandle('IFC Evaluations.html');
    const d=await r.getDirectoryHandle('Donnees');
    const texte=await lire(d);
    const prochain=texte===null?initiale():JSON.parse(texte);
    if(prochain?.format!=='ifce-grilles-t/1' || !Array.isArray(prochain.ues) || typeof prochain.site!=='string') throw Error('La bibliothèque locale est illisible.');
    for(const e of prochain.ues){
      verifier(e.grille);
      if(!Number.isInteger(e.versionPubliee)||e.versionPubliee<0) throw Error('Le numéro de version locale est invalide.');
    }
    if(new Set(prochain.ues.map(e=>e.grille.code)).size!==prochain.ues.length)throw Error('La bibliothèque contient des codes UE en double.');
    const selection=cat?.ues.find(u=>cleUe(u)===actif);
    const enCours=biblio.ues.find(e=>e.grille.code===actif);
    const surDisque=prochain.ues.find(e=>e.grille.code===actif || (selection && e.grille.codeGips===selection.code));
    const conflit=modifie && surDisque && JSON.stringify(enCours)!==JSON.stringify(surDisque);
    if(conflit && !window.confirm('Une autre grille est enregistrée sur T: pour cette UE. Ouvrir cette grille enregistrée ?'))return false;
    racine=r;donnees=d;dernierTexte=texte;biblio=prochain;
    if(selection)actif=cleUe(selection);
    else if(actif && !biblio.ues.some(e=>e.grille.code===actif))actif=biblio.ues[0]?.grille.code??'';
    await IFCDirection.memoriserDossier(r);
    await ecrireEtat();
    window.dispatchEvent(new CustomEvent('ifc-dossier-t',{detail:{connecte:true}}));
    document.querySelector('#dossier-options').open=false;
    annonce('Dossier T: connecté : les grilles s’enregistrent dans Donnees.');
    if(ficheUE.hidden)actualiserUes();
    else if(!modifie || conflit)afficher();
    else {actualiserUes();actualiserEntete();}
    return true;
  }
  // choisir : ouvrir le sélecteur de dossier ; sinon, réutiliser le dossier mémorisé.
  async function connecter(choisir=false){
    if(occupe)return;
    if(!window.showDirectoryPicker)return annonce('Ouvrez la page dans Chrome ou Edge pour enregistrer sur T:.',true);
    try {
      let r=choisir?null:await IFCDirection.lireDossier();
      if(r && await r.requestPermission({mode:'readwrite'})!=='granted')r=null;
      if(!r)r=await window.showDirectoryPicker({id:'ifc-grilles-t',mode:'readwrite'});
      await chargerDossier(r);
    } catch(e){
      if(e.name!=='AbortError')annonce(e.name==='NotFoundError'?'Choisissez le dossier 05. Evaluation IFC, celui qui contient IFC Evaluations.html.':e.message,true);
    }
  }
  window.IFCGrillesConnecter=connecter;
  document.querySelector('#ouvrir-t').addEventListener('click',()=>connecter(true));
  // Au démarrage : reconnexion silencieuse si le navigateur a gardé l’autorisation.
  (async()=>{
    const r=await IFCDirection.lireDossier();
    if(r && await r.queryPermission({mode:'readwrite'}).catch(()=>'denied')==='granted'){
      try{await chargerDossier(r);return;}catch(e){annonce(e.message,true);}
    }
    window.dispatchEvent(new CustomEvent('ifc-dossier-t',{detail:{connecte:false}}));
  })();
  document.querySelector('#nouvelle-ue').addEventListener('click',()=>{
    if(occupe || !quitter())return;
    ouvrirFiche('');
    el('code').focus();
  });
  form.addEventListener('input',e=>{
    if(['appliquer-groupe','filtre-cours','gips-groupe','copie-source','coller-acquis-texte'].includes(e.target.id)
      || e.target.hasAttribute('data-texte-coller'))return;
    modifie=true;actualiserEntete();
  });
  form.addEventListener('click',e=>{
    if(e.target.closest('[data-ajouter],[data-retirer],[data-ajouter-critere]')){
      modifie=true;actualiserEntete();
    }
  });
  window.addEventListener('beforeunload',e=>{if(modifie||occupe){e.preventDefault();e.returnValue='';}});
  function remplacer(prochain,entree) {
    const i=prochain.ues.findIndex(e=>e.grille.code===entree.grille.code);
    if(i<0)prochain.ues.push(entree);else prochain.ues[i]=entree;
  }
  document.querySelector('#reprendre-grille').addEventListener('change',async event=>{
    const input=event.target;
    const f=input.files[0];input.value='';
    if(!f || occupe || !quitter())return;
    occupe=true;
    try{
      if(!donnees)throw Error('Autorisez d’abord le dossier sur T: (bouton en haut de la page).');
      if(f.size>1000000)throw Error('Cette grille est trop volumineuse.');
      const lot=JSON.parse(await f.text()),v=lot.grille?.version;
      if(lot.format!=='ifce-grille-publiee/1'||!Number.isInteger(v)||v<1)throw Error('Choisissez une grille téléchargée depuis WordPress.');
      verifier(lot.grille);
      if(biblio.ues.some(e=>e.grille.code===lot.grille.code)&&!window.confirm('Reprendre cette version sur T: ? Le brouillon en place sera archivé.'))return;
      const next=structuredClone(biblio);
      remplacer(next,{grille:lot.grille,versionPubliee:v,brouillon:false});
      await sauver(next);ouvrirFiche(lot.grille.code);annonce('Grille reprise sur T:.');
    }catch(e){annonce(e.message,true);}
    finally{occupe=false;}
  });
  function lireGrille(){
    const cours=collecter('cours');
    const criteres=collecter('criteres');
    if(cours.length===1 && cours[0].id){
      for(const critere of criteres){
        critere.cours=cours[0].id;
        critere.contributeurs=[];
      }
    }
    return {code:codeNormal(el('code').value),titre:el('titre').value,section:el('section').value,
      autonomie:Number(el('autonomie').value),introduction:el('intro').value,...lireMaitrise(el('dimensions').value),
      dossierPedagogique:el('dossier').value.trim(),codeGips:el('gips').value.trim(),
      cours,acquis:collecter('acquis'),criteres};
  }
  function elementsManquants(grille){
    const erreurs=[];
    try {verifier(grille);} catch {erreurs.push('Renseignez un code de grille valide.');}
    if(!grille.titre.trim() || !grille.section.trim())erreurs.push('Renseignez le titre et la section de l’UE.');
    const valideCode=id=>/^[A-Za-z0-9][A-Za-z0-9_.-]{0,29}$/.test(id);
    const codesUniques=liste=>new Set(liste.map(e=>e.id)).size===liste.length && liste.every(e=>valideCode(e.id));
    if(!Number.isInteger(grille.autonomie) || grille.autonomie<0 || grille.autonomie>2000)
      erreurs.push('Vérifiez les périodes d’autonomie.');
    if(!grille.cours.length || grille.cours.length>35 || !codesUniques(grille.cours) ||
        grille.cours.some(c=>!c.nom || !c.court || !Number.isInteger(c.periodes) || c.periodes<0 || c.periodes>2000
          || !Number.isInteger(c.autonomie) || c.autonomie<0 || c.autonomie>2000))
      erreurs.push('Vérifiez les codes, les intitulés et les périodes des cours.');
    if(!grille.acquis.length || grille.acquis.length>35 || !codesUniques(grille.acquis) || grille.acquis.some(a=>!a.titre || !a.texte))
      erreurs.push('Complétez le texte officiel et le titre des acquis.');
    const cours=new Set(grille.cours.map(c=>c.id));
    const acquis=new Set(grille.acquis.map(a=>a.id));
    if(!grille.criteres.length || grille.criteres.length>180 || !codesUniques(grille.criteres)
        || grille.criteres.some(c=>!c.texte || !acquis.has(c.acquis) || !cours.has(c.cours)
          || c.contributeurs.some(a=>a===c.cours || !cours.has(a))))
      erreurs.push('Vérifiez le texte des critères, leurs acquis et leurs cours.');
    for(const a of grille.acquis){
      if(!grille.criteres.some(c=>c.acquis===a.id && c.requis))
        erreurs.push((a.id || a.titre || 'Un acquis')+' doit avoir au moins un critère requis.');
    }
    if(!grille.dimensions.length || grille.dimensions.length>30 ||
        new Set(grille.dimensions).size!==grille.dimensions.length || grille.dimensions.some(d=>d.length>400))
      erreurs.push('Renseignez des critères de maîtrise distincts.');
    const ponderation=erreurPonderation(grille);
    if(ponderation)erreurs.push(ponderation);
    return erreurs;
  }
  function apercu() {
    const grille=lireGrille();
    const erreurs=elementsManquants(grille);
    document.querySelector('#etat-grille').textContent=erreurs.length?'Éléments à compléter':'Grille prête à relire';
    el('manquants').innerHTML=erreurs.map(e=>'<li>'+h(e)+'</li>').join('');
    document.querySelector('#publier-grille').disabled=occupe || Boolean(erreurs.length);
    const cours=new Map(grille.cours.map(c=>[c.id,c.court]));
    const lignesGrille=grille.acquis.map(a=>{
      const criteres=grille.criteres.filter(c=>c.acquis===a.id);
      const cellule='<th scope="rowgroup" rowspan="'+Math.max(criteres.length,1)+'"><strong>'+h([a.id,a.titre].filter(Boolean).join(' · '))+
        '</strong><p>'+h(a.texte)+'</p>'+(a.points?.length?'<ul>'+a.points.map(p=>'<li>'+h(p)+'</li>').join('')+'</ul>':'')+'</th>';
      return '<tbody>'+(criteres.length?criteres.map((c,i)=>'<tr>'+(i===0?cellule:'')+'<td><strong>'+h(c.id)+
        '</strong> '+h(c.texte)+'</td><td>'+h(cours.get(c.cours)||'À préciser')+'</td><td>'+(c.requis?'Requis':'Complémentaire')+'</td></tr>').join('')
        : '<tr>'+cellule+'<td colspan="3">Critères à ajouter</td></tr>')+'</tbody>';
    }).join('');
    el('apercu').innerHTML=(grille.introduction?'<p class="grille-intro">'+h(grille.introduction)+'</p>':'')+
      (lignesGrille?'<div class="table-wrap"><table class="rubric"><thead><tr><th scope="col">Acquis d’apprentissage</th>'+
      '<th scope="col">Critère d’évaluation</th><th scope="col">Cours responsable</th><th scope="col">Seuil</th></tr></thead>'+
      lignesGrille+'</table></div>':'')+
      (grille.cours.length>1?'<h3>Poids des cours dans la maîtrise</h3><p>Périodes et autonomie de chaque cours, rapportées au total ('+
        nombre.format(window.IFCEvaluation.coursEvaluateurs(grille).reduce((n,c)=>n+(c.periodes||0)+(c.autonomie||0),0))+' périodes). Un cours sans critère ne note pas.</p><ul>'+
        grille.cours.map(c=>{const p=window.IFCEvaluation.poidsCours(grille).get(c.id);
          return '<li>'+h(c.court||c.nom)+' · '+nombre.format(c.periodes||0)+' + '+nombre.format(c.autonomie||0)+' · <b>'
            +(p===undefined?'aucun critère : ne note pas':nombre.format(Math.round(p*1000)/10)+' %')+'</b></li>';}).join('')+'</ul>':'')+
      (grille.dimensions.length?'<h3>Degré de maîtrise</h3><p>Sur 50 points'+(grille.ponderations?'':' · '+
        nombre.format(50/grille.dimensions.length)+' points par critère')+'</p><ul>'+
        grille.dimensions.map((d,i)=>'<li>'+h(d)+(grille.ponderations?' · <b>'+h(nombre.format(grille.ponderations[i]??0))+' points</b>':'')+'</li>').join('')+'</ul>':'');
    const groupes=choixCatalogue()?.groupes??[];
    el('groupes').textContent=groupes.length ? 'Groupes GIPS · '+groupes.map(g=>g.code).join(', ')+
      '. Les groupes ayant commencé les évaluations gardent leur grille.' : 'Aucun groupe GIPS organisé cette année pour cette grille.';
  }
  // Aperçu enseignant : la page enseignant du site, chargée avec la grille en cours (même non enregistrée) et des étudiants fictifs.
  const fenetreApercu=document.querySelector('#apercu-enseignant');
  const cadreApercu=document.querySelector('#apercu-cadre');
  let refApercu=null;
  document.querySelector('#apercu-ouvrir').addEventListener('click',()=>{
    const grille=lireGrille();
    if(!grille.criteres.length)return annonce('Ajoutez au moins un acquis et un critère pour voir l’aperçu.',true);
    refApercu={...grille,annee:window.IFCGipsActif?.organisation?.annee||'',version:0};
    document.querySelector('#apercu-titre').textContent='Aperçu enseignant · '+(grille.titre||grille.code);
    cadreApercu.src='Donnees/apercu-enseignant.html';
    fenetreApercu.showModal();
  });
  window.addEventListener('message',event=>{
    if(event.source!==cadreApercu.contentWindow || event.data?.type!=='ifc-apercu-attente' || !refApercu)return;
    cadreApercu.contentWindow.postMessage({type:'ifc-apercu',referentiel:refApercu,
      theme:document.documentElement.dataset.theme,vue:'grille'},'*');
  });
  document.querySelector('#apercu-fermer').addEventListener('click',()=>fenetreApercu.close());
  fenetreApercu.addEventListener('close',()=>{cadreApercu.src='about:blank';refApercu=null;});

  // Grilles vierges : une page A4 paysage par grille de la bibliothèque (ou de la section choisie), à remplir à la main.
  // Imprimer, ou « Enregistrer au format PDF » pour un seul fichier. Le bouton et la zone sont ajoutés ici, sans toucher à la page.
  const zoneVierges=document.querySelector('#vierges') || Object.assign(document.createElement('div'),{id:'vierges',className:'vierges'});
  zoneVierges.setAttribute('aria-hidden','true');
  if(!zoneVierges.isConnected)document.querySelector('[data-vue="grilles"]').append(zoneVierges);
  let boutonVierges=document.querySelector('#vierges-imprimer');
  if(!boutonVierges){
    boutonVierges=Object.assign(document.createElement('button'),{type:'button',className:'btn',id:'vierges-imprimer',textContent:'Grilles vierges (PDF)',
      title:'Une page A4 paysage par grille : toutes, ou celles de la section choisie dans le filtre'});
    document.querySelector('#nouvelle-ue').before(boutonVierges);
  }
  const LOGO='https://ifc.ixelles.be/wp-content/uploads/2021/09/cropped-LOGO-IFC-202-150h-1.png';
  const caseVide='<span class="vierge-case" aria-hidden="true">☐</span>';
  function feuilleVierge(e){
    const g=e.grille, plusieurs=g.cours.length>1;
    const court=new Map(g.cours.map(c=>[c.id,c.court||c.nom]));
    const plafonds=window.IFCEvaluation.plafondsMaitrise(g);
    const annee=window.IFCGipsActif?.organisation?.annee||'……………';
    const version=e.versionPubliee&&!e.brouillon?'Grille v'+e.versionPubliee:e.versionPubliee?'Grille v'+e.versionPubliee+' (modifiée)':'Brouillon';
    const lignes=g.acquis.map(a=>{
      const criteres=g.criteres.filter(c=>c.acquis===a.id);
      const tete='<th scope="rowgroup" rowspan="'+Math.max(criteres.length,1)+'"><b>'+h(a.id)+' · '+h(a.titre)+'</b><p>'+h(a.texte).replace(/\n/g,'<br>')+'</p>'
        +(a.points?.length?'<ul>'+a.points.map(p=>'<li>'+h(p)+'</li>').join('')+'</ul>':'')+'</th>';
      const rangs=(criteres.length?criteres:[null]).map((c,i)=>'<tr>'+(i===0?tete:'')
        +'<td>'+(c?'<b>'+h(c.id)+'</b> '+(c.texte?h(c.texte):'<span class="vierge-ligne"></span>'):'<span class="vierge-ligne"></span>')+'</td>'
        +(plusieurs?'<td>'+h(c?court.get(c.cours)||'':'')+'</td>':'')
        +'<td class="vierge-cases">'+caseVide+' A '+caseVide+' NA</td></tr>');
      return '<tbody>'+rangs.join('')+'</tbody>';
    }).join('');
    return '<article class="sheet feuille-vierge">'
      +'<header class="sheet-top"><img class="sheet-logo" src="'+LOGO+'" alt="Logo de l’Institut Fernand Cocq">'
      +'<div class="sheet-ecole"><b>Institut Fernand Cocq</b><dl>'
      +'<div><dt>Année scolaire</dt><dd>'+h(annee)+' · Session '+caseVide+' 1 '+caseVide+' 2</dd></div>'
      +'<div><dt>Section</dt><dd>'+h(g.section)+'</dd></div><div><dt>UE</dt><dd>'+h(g.titre)+'</dd></div>'
      +'<div><dt>Code DP</dt><dd>'+h(g.dossierPedagogique||g.code)+'</dd></div></dl></div>'
      +'<span class="demo-stamp">'+h(version)+'</span></header>'
      +'<div class="student-line vierge-etudiant"><span>Étudiant : <span class="vierge-ligne"></span></span><span>Matricule : <span class="vierge-ligne"></span></span></div>'
      +'<p class="teachers"><strong>Enseignant(s)</strong> · <span class="vierge-ligne"></span></p>'
      +(g.introduction?'<p class="intro">'+h(g.introduction).replace(/\n/g,'<br>')+'</p>':'')
      +'<div class="table-wrap"><table class="rubric"><thead><tr><th>Acquis d’apprentissage</th><th>Critère d’évaluation</th>'
      +(plusieurs?'<th>Cours</th>':'')+'<th>Validation</th></tr></thead>'+lignes+'</table></div>'
      +'<section class="sheet-summary"><h3>Seuil de réussite</h3><p>'+caseVide+' Atteint (tous les acquis A) · '+caseVide+' Non atteint</p>'
      +'<h3>Degré de maîtrise</h3><ul>'+g.dimensions.map((d,i)=>'<li>'+h(d)+' · <b>…… / '+h(new Intl.NumberFormat('fr-BE',{maximumFractionDigits:2}).format(plafonds[i]))+'</b></li>').join('')+'</ul>'
      +'<p><b>Points de maîtrise</b> · …… / 50</p><p><b>Cote</b> · …… / 100</p>'
      +'<p><b>Résultat</b> · '+caseVide+' Réussite '+caseVide+' Ajournement '+caseVide+' Refus</p>'
      +'<div class="vierge-signatures"><div>Date et signature de l’enseignant</div><div>Date et signature de la direction</div></div></section>'
      +'</article>';
  }
  // Mise en page imprimée de la feuille (interface.css) ; une grille longue passe sur plusieurs pages (evaluation.js).
  function finVierges(){
    document.body.classList.remove('impression-vierges');
    document.documentElement.classList.remove('impression');
    zoneVierges.replaceChildren();
  }
  boutonVierges.addEventListener('click',()=>{
    const section=catSection.value;
    const entrees=biblio.ues.filter(e=>!section || (e.grille.section||'').split(' / ').includes(section) || e.grille.section===section)
      .sort((a,b)=>(a.grille.section||'').localeCompare(b.grille.section||'','fr') || a.grille.titre.localeCompare(b.grille.titre,'fr'));
    if(!entrees.length)return annonce('Aucune grille dans la bibliothèque'+(section?' pour cette section.':'. Ouvrez le dossier sur T: d’abord.'),true);
    zoneVierges.innerHTML=entrees.map(feuilleVierge).join('');
    document.body.classList.add('impression-vierges');
    document.documentElement.classList.add('impression');
    window.IFCEvaluation.ajusterFeuillesImpression(zoneVierges);
    annonce(entrees.length+' grille(s) vierge(s) envoyée(s) à l’impression'+(section?' pour '+section:'')+'. Choisissez « Enregistrer au format PDF » pour un fichier.');
    window.print();
  });
  window.addEventListener('afterprint',()=>{ if(document.body.classList.contains('impression-vierges'))finVierges(); });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(occupe)return;
    const publication=event.submitter?.value==='publier';
    if(publication && document.querySelector('#vue-publication').hidden)return;
    occupe=true;
    const boutons=[...form.querySelectorAll('button')];
    boutons.forEach(b=>b.disabled=true);
    try{
      const grille=lireGrille();
      verifier(grille);
      if(!grille.titre.trim() || !grille.section.trim()) throw Error('Indiquez l’intitulé et la section de l’UE.');
      if(publication && elementsManquants(grille).length)throw Error('Complétez les éléments signalés avant de publier.');
      const entry=biblio.ues.find(e=>e.grille.code===grille.code);
      if(!actif&&entry)throw Error('Cette UE existe déjà. Ouvrez-la dans la liste.');
      const attendue=entry?.versionPubliee??0;
      const next=structuredClone(biblio);
      next.site=IFCDirection.site();
      remplacer(next,{grille,versionPubliee:attendue,brouillon:entry?.brouillon || !attendue || JSON.stringify(entry.grille)!==JSON.stringify(grille)});
      await sauver(next);actif=grille.code;afficher();
      if(!publication)return annonce('Brouillon enregistré sur T:.');
      if(!IFCDirection.aCle())throw Error('Brouillon enregistré. Renseignez la clé Direction dans Réglages pour publier.');
      const appliquer=document.querySelector('#appliquer-groupe').checked;
      annonce('Publication en cours…');
      let retour;
      try{retour=await IFCDirection.poster('publier-grille',{grille,attendue,appliquer},25000);}
      catch(e){throw Error(e.status===409
        ? 'Le site utilise une autre version. Le brouillon reste sur T:. Consultez la dernière version publiée avant de reprendre.'
        : 'Brouillon enregistré sur T:, publication non confirmée : '+e.message+' Vérifiez les versions publiées avant de réessayer.');}
      if(retour.code!==actif||retour.version!==attendue+1)throw Error('Réponse inattendue du site. Vérifiez les versions publiées.');
      const confirme=structuredClone(biblio);
      remplacer(confirme,{grille,versionPubliee:retour.version,brouillon:false});
      try{await sauver(confirme);}
      catch{throw Error('Version '+retour.version+' publiée. Sa confirmation n’a pas pu être écrite sur T:. Téléchargez la version publiée pour la récupérer.');}
      afficher();
      const detail=retour.appliquee?' Appliquée aux groupes disponibles.':'';
      annonce('Version '+retour.version+' publiée.'+detail);
    }catch(e){
      if(!donnees)document.querySelector('#dossier-options').open=true;
      annonce(e.message || 'Enregistrement impossible.',true);
    }
    finally{
      boutons.forEach(b=>b.disabled=false);
      occupe=false;
      if(!document.querySelector('#vue-publication').hidden)apercu();
    }
  });
  const catSearch=document.querySelector('#gips-recherche');
  const catGroupe=document.querySelector('#gips-groupe');
  const catDetail=document.querySelector('#gips-detail');
  const catAutres=document.querySelector('#gips-organisees');
  const catEtat=document.querySelector('#gips-etat');
  const catSection=document.querySelector('#gips-section');
  const tableUe=document.querySelector('.catalogue-ue');
  const normaliser = txt => String(txt??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  const periode = p => typeof p==='number' ? new Intl.NumberFormat('fr-BE',{maximumFractionDigits:3}).format(p) : '—';
  const choixCatalogue=()=>cat?.ues.find(u=>cleUe(u)===actif);
  // Référentiel officiel tiré de la Cartographie des formations : intitulés exacts, sections et cours.
  const officiel=window.IFCReferentielOfficiel || {familles:[],sections:[],ues:{}};
  const nomCompare = txt => normaliser(txt).replace(/[^a-z0-9]+/g,' ').trim();
  function ueOfficielle(u) {
    const code=(u.codeOfficiel||'').toUpperCase();
    if(officiel.ues[code])return {code,ue:officiel.ues[code],exact:true};
    // Même UE dans une autre version du dossier : seule la section est reprise.
    const autre=code.length>=9 && Object.keys(officiel.ues).find(k=>k.slice(0,9)===code.slice(0,9));
    return autre?{code:autre,ue:officiel.ues[autre],exact:false}:null;
  }
  function sectionsUe(u) {
    const o=ueOfficielle(u);
    if(o)return o.ue.sections.map(s=>s.nom);
    return u.sections.length?u.sections:['Hors cartographie'];
  }
  function sectionGips(u) {return sectionsUe(u).join(' / ');}
  const doublonsOfficiels=()=>{
    const vus=new Map();
    for(const u of cat?.ues??[])if(u.codeOfficiel)vus.set(u.codeOfficiel,(vus.get(u.codeOfficiel)||0)+1);
    return vus;
  };
  function cleUe(u) {
    const unique=u.codeOfficiel && doublonsOfficiels().get(u.codeOfficiel)===1;
    const code=u.code.toUpperCase()==='4AESC'?pilote.code:unique?u.codeOfficiel:'GIPS-'+u.code.toUpperCase();
    return biblio.ues.find(e=>e.grille.codeGips?.toUpperCase()===u.code.toUpperCase() || e.grille.code===code)?.grille.code || code;
  }
  function coursOfficiel(o,titre) {
    return o?.exact ? o.ue.cours.find(x=>nomCompare(x.nom)===nomCompare(titre)) : null;
  }
  // Autonomie d’un cours dans les attributions GIPS : celle du premier groupe de l’UE qui l’indique.
  // Le cours est reconnu par son code GIPS, sinon par son intitulé (grille pilote, codes propres).
  function autonomieGips(code, u=choixCatalogue(), nom='') {
    for(const g of u?.groupes??[]){
      const c=g.cours.find(x=>x.code.toUpperCase()===String(code||'').toUpperCase())
        || (nom ? g.cours.find(x=>nomCompare(x.titre)===nomCompare(nom)) : null);
      if(typeof c?.autonomieAttribuee==='number')return c.autonomieAttribuee;
    }
    return null;
  }
  function baseGips(u) {
    const o=ueOfficielle(u);
    return {code:cleUe(u),titre:o?.exact?o.ue.nom:u.titre,section:sectionGips(u),
      autonomie:(o?.exact && typeof o.ue.autonomie==='number'?o.ue.autonomie:u.autonomie)??0,
      dossierPedagogique:u.codeOfficiel||u.pedagogique,codeGips:u.code,
      cours:u.cours.map(c=>{
        const off=coursOfficiel(o,c.titre);
        const nom=off?off.nom:c.titre;
        return {id:c.code.toUpperCase(),court:nom.slice(0,100),nom,periodes:c.periodes,autonomie:autonomieGips(c.code,u)??0};
      }),
      acquis:[],criteres:[],dimensions:[]};
  }
  function detailsOfficiel() {
    const bloc=document.querySelector('#officiel');
    const liste=document.querySelector('#cours-officiels');
    const ue=choixCatalogue();
    const o=ue?ueOfficielle(ue):null;
    liste.replaceChildren(...(o?.exact?o.ue.cours.map(c=>new Option(c.nom)):[]));
    bloc.hidden=!ue;
    if(!ue)return;
    const zone=document.querySelector('#officiel-detail');
    document.querySelector('#reprendre-officiel').hidden=!o?.exact;
    if(!o){
      zone.innerHTML='<p class="note">Cette UE n’est pas encore dans la Cartographie des formations (code '+h(ue.codeOfficiel||'absent')+
        '). Reprenez l’intitulé et les cours mot pour mot depuis le dossier pédagogique.</p>';
      return;
    }
    if(!o.exact){
      zone.innerHTML='<p class="note">La Cartographie décrit une autre version de ce dossier ('+h(o.code)+', GIPS indique '+h(ue.codeOfficiel)+
        '). Seule la section est reprise. Vérifiez l’intitulé et les cours dans le dossier pédagogique.</p>';
      return;
    }
    const reconnus=new Set(collecter('cours').map(c=>nomCompare(c.nom)));
    zone.innerHTML='<p><strong>'+h(o.ue.nom)+'</strong> · '+h(o.code)+(o.ue.adm?' · n° administratif '+h(o.ue.adm):'')+'</p>'+
      '<p>'+h(o.ue.sections.map(s=>s.nom).join(' / '))+' · autonomie '+periode(o.ue.autonomie)+' · total '+periode(o.ue.total)+'</p>'+
      '<div class="table-wrap"><table><thead><tr><th scope="col">Cours du dossier</th><th scope="col">Périodes</th><th scope="col">Dans la grille</th></tr></thead><tbody>'+
      o.ue.cours.map(c=>'<tr><th scope="row">'+h(c.nom)+'</th><td>'+periode(c.periodes)+'</td><td>'+
        (reconnus.has(nomCompare(c.nom))?'<span class="badge A">Repris</span>':'<span class="badge incomplet">À rapprocher</span>')+'</td></tr>').join('')+
      '</tbody></table></div><p class="note">Source : Cartographie des formations, '+h(officiel.date)+'. Les codes des cours restent ceux de GIPS.</p>';
  }
  document.querySelector('#reprendre-officiel').addEventListener('click',()=>{
    const ue=choixCatalogue();
    const o=ue?ueOfficielle(ue):null;
    if(!o?.exact)return;
    let n=0;
    el('titre').value=o.ue.nom;
    for(const row of entrees('cours')){
      const off=coursOfficiel(o,champ(row,'nom').value);
      if(!off)continue;
      if(champ(row,'nom').value!==off.nom){champ(row,'nom').value=off.nom;n++;}
      if(!champ(row,'court').value.trim())champ(row,'court').value=off.nom.slice(0,100);
    }
    modifie=true;
    rafraichir();actualiserEntete();detailsOfficiel();
    annonce('Intitulé de l’UE repris du dossier'+(n?', '+n+' intitulé(s) de cours corrigé(s).':'.')+' Pour un cours à rapprocher, choisissez son intitulé dans la liste du champ Intitulé.');
  });
  function sourcesCopie() {
    const select=document.querySelector('#copie-source');
    const autres=biblio.ues.filter(e=>e.grille.code!==actif && e.grille.acquis?.length);
    select.replaceChildren(...autres.map(e=>new Option(e.grille.code+' · '+e.grille.titre,e.grille.code)));
    document.querySelector('#copie-grille').hidden=!autres.length;
  }
  document.querySelector('#copie-appliquer').addEventListener('click',()=>{
    const source=biblio.ues.find(e=>e.grille.code===document.querySelector('#copie-source').value)?.grille;
    if(!source)return;
    if(entrees('acquis').length && !window.confirm('Remplacer les acquis et critères actuels par ceux de '+source.code+' ?'))return;
    const cours=new Set(collecter('cours').map(c=>c.id));
    el('acquis').replaceChildren();
    orphelins.lastElementChild.replaceChildren();
    filtreCours.value='';
    for(const a of source.acquis)ajouter('acquis',structuredClone(a));
    for(const c of source.criteres){
      ajouter('criteres',{...structuredClone(c),cours:cours.has(c.cours)?c.cours:'',
        contributeurs:(c.contributeurs||[]).filter(x=>cours.has(x))});
    }
    el('intro').value=source.introduction||'';
    el('dimensions').value=texteMaitrise(source);
    modifie=true;
    rafraichir();bareme();actualiserEntete();
    document.querySelector('#copie-grille').open=false;
    annonce('Acquis, critères et maîtrise copiés depuis '+source.code+'. Adaptez les textes à cette UE et vérifiez les cours responsables.');
  });

  function detailsGips() {
    const ue=choixCatalogue();
    document.querySelector('#gips-volume').hidden=!ue;
    if(!ue){catDetail.textContent='';return;}
    const groupe=ue.groupes.find(g=>g.code===catGroupe.value);
    const org=new Map((groupe?.cours||[]).map(c=>[c.code.toUpperCase(),c]));
    const base=new Map(ue.cours.map(c=>[c.code.toUpperCase(),c]));
    const tous=new Set([...base.keys(),...org.keys()]);
    const sommeCatalogue=ue.cours.length && ue.cours.every(c=>typeof c.periodes==='number')?
      ue.cours.reduce((n,c)=>n+c.periodes,0):null;
    const total=typeof ue.periodesGips==='number' && typeof ue.autonomie==='number'?ue.periodesGips+ue.autonomie:null;
    const autoGroupe=groupe && groupe.cours.length && groupe.cours.every(c=>typeof c.autonomieAttribuee==='number')?
      groupe.cours.reduce((n,c)=>n+c.autonomieAttribuee,0):null;
    let contenu='<p><strong>'+h(ue.titre)+'</strong> · '+h(sectionGips(ue))+'</p>';
    contenu+='<p>Code GIPS <strong>'+h(ue.code)+'</strong> · Dossier pédagogique <strong>'+h(ue.pedagogique||'à renseigner')+'</strong></p>';
    contenu+='<p>Périodes des cours GIPS : <strong>'+periode(ue.periodesGips)+'</strong> · Somme des lignes de cours : <strong>'+periode(sommeCatalogue)+
      '</strong> · Autonomie prévue : <strong>'+periode(ue.autonomie)+'</strong> · Total avec autonomie : <strong>'+periode(total)+'</strong></p>';
    if(sommeCatalogue!==null && typeof ue.periodesGips==='number' && sommeCatalogue!==ue.periodesGips){
      contenu+='<p class="note">Le total des périodes GIPS diffère de la somme des cours. Vérifiez les deux valeurs dans le dossier pédagogique.</p>';
    }
    if(!tous.size){catDetail.innerHTML=contenu+'<p>GIPS ne fournit aucun cours détaillé pour cette fiche.</p>';return;}
    contenu+='<div class="table-wrap"><table><thead><tr><th scope="col">Cours</th><th scope="col">Périodes au catalogue GIPS</th><th scope="col">Périodes organisées</th><th scope="col">Autonomie attribuée</th></tr></thead><tbody>';
    for(const k of tous) {
      const c=base.get(k),o=org.get(k);
      contenu+='<tr><th scope="row">'+h((c||o).titre)+' <small>'+h(k)+'</small></th><td>'+periode(c?.periodes)+'</td><td>'+periode(o?.periodes)+'</td><td>'+periode(o?.autonomieAttribuee)+'</td></tr>';
    }
    contenu+='</tbody></table></div>';
    if(groupe)contenu+='<p>Autonomie enregistrée dans les attributions de '+h(groupe.code)+' : <strong>'+periode(autoGroupe)+'</strong>.</p>';
    catDetail.innerHTML=contenu+'<p class="note">Les périodes du catalogue sont celles de GIPS. Vérifiez les minima dans le dossier pédagogique. L’autonomie attribuée provient des lignes GIPS du groupe.</p>';
  }
  function actualiserGroupes() {
    const ue=choixCatalogue();
    const groupes=ue?.groupes??[];
    const precedent=catGroupe.value;
    catGroupe.replaceChildren(new Option('Catalogue, sans groupe',''));
    for(const g of groupes)catGroupe.add(new Option(g.code,g.code));
    if(groupes.some(g=>g.code===precedent))catGroupe.value=precedent;
    else if(groupes.length===1)catGroupe.value=groupes[0].code;
    catGroupe.disabled=!groupes.length;
    detailsGips();
  }
  function actualiserUes() {
    const termes=normaliser(catSearch.value).trim().split(/\s+/).filter(Boolean);
    const catalogue=cat?.ues??[];
    const sauvegardees=new Map(biblio.ues.map(e=>[e.grille.code,e]));
    const liste=new Map(catalogue.map(u=>{
      const o=ueOfficielle(u);
      return [cleUe(u),{
        titre:o?.exact?o.ue.nom:u.titre,code:u.code,officiel:u.codeOfficiel||'',sections:sectionsUe(u),groupes:u.groupes.length,
        cherche:[u.code,u.codeOfficiel,u.titre,o?.ue.nom,sectionGips(u),...u.cours.flatMap(c=>[c.code,c.titre])].join(' '),
      }];
    }));
    for(const e of biblio.ues){
      const g=e.grille;
      if(!liste.has(g.code))liste.set(g.code,{titre:g.titre,code:g.code,officiel:g.dossierPedagogique||'',sections:[g.section||'Hors cartographie'],
        groupes:0,cherche:[g.titre,g.code,g.section].join(' ')});
    }
    // Ordre des sections : celui de la Cartographie, puis les autres par ordre alphabétique.
    const rang=new Map(officiel.sections.map((s,i)=>[s.nom,i]));
    const trier=(a,b)=>(rang.get(a)??999)-(rang.get(b)??999) || a.localeCompare(b,'fr');
    const section=catSection.value;
    const sections=Array.from(new Set(Array.from(liste.values()).flatMap(u=>u.sections))).sort(trier);
    catSection.replaceChildren(new Option('Toutes les sections',''),...sections.map(s=>new Option(s,s)));
    if(sections.includes(section))catSection.value=section;
    afficherAvancement(liste,sauvegardees,sections);
    const vues=Array.from(liste).filter(([code,u])=>{
      return (!catAutres.checked || u.groupes>0) && (!catSection.value || u.sections.includes(catSection.value))
        && (!catEtat.value || catEtat.value===etatGrille(sauvegardees.get(code)))
        && termes.every(t=>normaliser(u.cherche).includes(t));
    });
    const ligne=([code,u])=>{
      const etat=etatGrille(sauvegardees.get(code));
      const [classe,libelle]={vide:['vide','À préparer'],brouillon:['incomplet','Brouillon'],publiee:['A','Publiée']}[etat];
      return '<tr><th scope="row"><span class="ue-code">'+h([u.officiel,u.code].filter(Boolean).join(' · '))+'</span><span>'+h(u.titre)+'</span></th>'+
        '<td>'+(u.sections.length>1?h(u.sections.join(' / ')):'')+'</td><td>'+u.groupes+'</td><td><span class="badge '+classe+'">'+libelle+'</span></td>'+
        '<td><button type="button" class="btn subtle" data-ouvrir-ue="'+h(code)+'" aria-label="Ouvrir '+h(u.titre)+'">Ouvrir →</button></td></tr>';
    };
    // Une UE commune à plusieurs sections apparaît dans chacune.
    const blocs=sections.filter(s=>!catSection.value || s===catSection.value).map(s=>{
      const lignesSection=vues.filter(([,u])=>u.sections.includes(s));
      return lignesSection.length?'<tbody><tr class="section-ligne"><th scope="rowgroup" colspan="5">'+h(s)+
        ' <small>'+lignesSection.length+' UE</small></th></tr>'+lignesSection.map(ligne).join('')+'</tbody>':'';
    }).join('');
    tableUe.querySelectorAll('tbody').forEach(t=>t.remove());
    tableUe.insertAdjacentHTML('beforeend',blocs);
    document.querySelector('#gips-vide').hidden=Boolean(vues.length);
    document.querySelector('#gips-compte').textContent=vues.length+' / '+liste.size+' UE'+(cat?.annee?' · '+cat.annee:'');
  }
  function afficherAvancement(liste,sauvegardees,sections) {
    const organisees=Array.from(liste).filter(([,u])=>u.groupes>0);
    const compter=entrees=>{
      const n={total:entrees.length,publiee:0,brouillon:0,vide:0};
      for(const [code] of entrees)n[etatGrille(sauvegardees.get(code))]++;
      return n;
    };
    const total=compter(organisees);
    document.querySelector('#avancement-total').textContent=total.publiee+' / '+total.total+' grilles publiées · '+total.brouillon+' en brouillon';
    document.querySelector('#avancement-sections').innerHTML=sections.map(s=>{
      const n=compter(organisees.filter(([,u])=>u.sections.includes(s)));
      if(!n.total)return '';
      const actif=catSection.value===s;
      return '<button type="button" class="avancement-ligne" data-section="'+h(s)+'"'+(actif?' aria-pressed="true"':' aria-pressed="false"')+'>'+
        '<span class="avancement-nom">'+h(s)+'</span><span class="avancement-chiffres">'+n.publiee+' / '+n.total+
        (n.brouillon?' · '+n.brouillon+' brouillon'+(n.brouillon>1?'s':''):'')+'</span>'+
        '<span class="avancement-barre" aria-hidden="true"><span style="width:'+(100*n.publiee/n.total)+'%"></span>'+
        '<span class="brouillon" style="width:'+(100*n.brouillon/n.total)+'%"></span></span></button>';
    }).join('');
  }
  document.querySelector('#avancement-sections').addEventListener('click',event=>{
    const bouton=event.target.closest('[data-section]');
    if(!bouton)return;
    catSection.value=catSection.value===bouton.dataset.section?'':bouton.dataset.section;
    actualiserUes();
  });
  function etatGrille(entree){
    return !entree?'vide':entree.versionPubliee && !entree.brouillon?'publiee':'brouillon';
  }
  catSearch.addEventListener('input',actualiserUes);
  for(const champ of [catAutres,catEtat,catSection])champ.addEventListener('change',actualiserUes);
  tableUe.addEventListener('click',event=>{
    const bouton=event.target.closest('[data-ouvrir-ue]');
    if(bouton && !occupe)ouvrirFiche(bouton.dataset.ouvrirUe);
  });
  catGroupe.addEventListener('change',detailsGips);
  window.addEventListener('ifc-gips-actualise',event=>{
    if(!Array.isArray(event.detail.catalogue?.ues))return;
    cat=event.detail.catalogue;
    if(ficheUE.hidden || modifie || occupe){actualiserUes();actualiserGroupes();}
    else afficher();
  });
  actualiserUes();
})();
