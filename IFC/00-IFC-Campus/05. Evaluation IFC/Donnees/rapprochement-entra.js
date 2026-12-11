(() => {
  'use strict';
  const field=document.querySelector('#ifce-rapprochement');
  if(!field)return;
  const status=document.querySelector('#ifce-rapprochement-etat');
  const form=field.form;
  const confirmation=form.elements.ifce_confirmation_comptes;
  const liaison=form.elements.ifce_liaisons;
  const valider=form.querySelector('#ifce-valider-liaisons');
  const lignes=new Map(Array.from(form.querySelectorAll('[data-ifce-gips]'), ligne=>[ligne.dataset.ifceGips,ligne]));
  let lecture=0;
  field.addEventListener('change',async()=>{
    const fichier=field.files[0];
    field.value='';
    if(!fichier)return;
    const courante=++lecture;
    liaison.value='';
    confirmation.checked=false;
    valider.disabled=true;
    status.textContent='';
    for(const ligne of lignes.values()){
      ligne.cells[1].textContent=ligne.dataset.lie==='1'?'Associé':'À associer';
    }
    try {
      if(fichier.size>1000000)throw Error();
      const lot=JSON.parse(await fichier.text());
      if(courante!==lecture)return;
      if(lot?.format!=='ifce-rapprochement-entra/1' || !Array.isArray(lot.propositions))throw Error();
      const ids=new Set(),oids=new Set(),propositions=[];
      for(const p of lot.propositions){
        if(typeof p?.id!=='string' || typeof p.oid!=='string'
          || typeof p.adresse!=='string' || p.adresse.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.adresse)
          || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(p.oid) || ids.has(p.id) || oids.has(p.oid.toLowerCase()))throw Error();
        ids.add(p.id);
        oids.add(p.oid.toLowerCase());
        const ligne=lignes.get(p.id);
        if(ligne && ligne.dataset.lie!=='1')propositions.push(p);
      }
      for(const proposition of propositions){
        lignes.get(proposition.id).cells[1].textContent=proposition.adresse;
      }
      liaison.value=JSON.stringify(propositions.map(({id,oid})=>({id,oid})));
      valider.disabled=propositions.length===0;
      status.textContent=propositions.length
        ? propositions.length+' correspondance(s) à vérifier pour ce groupe.'
        : 'Ce fichier ne contient aucune nouvelle correspondance pour ce groupe.';
    } catch {
      if(courante===lecture)status.textContent='Fichier de rapprochement invalide. Vérifiez le format et les doublons.';
    }
  });
  field.disabled=false;
})();
