(() => {
  'use strict';
  const source = document.querySelector('#source');
  const sourceEtat = document.querySelector('#source-etat');
  const catalogue = document.querySelector('#catalogue');
  const resultats = document.querySelector('#resultats');
  const recherche = document.querySelector('#requete');
  const resultatEtat = document.querySelector('#resultat-etat');
  const nombre = new Intl.NumberFormat('fr-BE');
  const h = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  const trier = (a,b) => a.localeCompare(b,'fr',{numeric:true,sensitivity:'base'});
  const profilNom = x => [x.nom,x.prenom].filter(Boolean).join(' ') || 'Nom indisponible';
  const index = (rows,key) => {
    const map = new Map();
    for (const x of rows) {
      if (!map.has(x[key])) map.set(x[key],[]);
      map.get(x[key]).push(x);
    }
    return map;
  };
  const associer = rows => new Map(rows.map(x=>[x.id,x]));
  const en = (map,id) => map.get(id) || [];
  const formatDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d ?? '') ? d.split('-').reverse().join('/') : '—';
  const table = (titres,lignes) => '<div class="table-wrap"><table><thead><tr>'+titres.map(x=>'<th scope="col">'+h(x)+'</th>').join('')+
    '</tr></thead><tbody>'+lignes.map(cells=>'<tr>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  const ouvrir = (type,id,label) => '<button class="btn subtle catalogue-open" type="button" data-item="'+h(type)+'" data-id="'+h(id)+'">'+h(label)+'</button>';
  const panel = (titre,interieur) => '<section class="panel"><div class="panel-top"><h2>'+h(titre)+'</h2></div>'+interieur+'</section>';
  const vide = ' <p class="empty">Aucune ligne à afficher.</p>';
  const pageTaille = 50;
  const etat = {type:'groupes',page:0,detail:null};
  let registre;
  let lecture = 0;

  function charger(d) {
    if (d?.format !== 'ifc-gips/1' || !/^\d{4}-\d{4}$/.test(d.annee)) throw Error();
    const champs = {
      groupes:['id','classe','intitule','formation','codePedagogique'],
      cours:['id','groupe','code','intitule'],
      etudiants:['id','nom','prenom'],enseignants:['id','nom','prenom'],
      inscriptions:['etudiant','groupe','statut'],attributions:['id','cours','enseignant']
    };
    for (const [type,cles] of Object.entries(champs)) {
      if (!Array.isArray(d[type]) || d[type].some(r=>!r || cles.some(k=>typeof r[k]!=='string'))) throw Error();
    }
    const groupes=associer(d.groupes), matieres=associer(d.cours), etudiants=associer(d.etudiants), professeurs=associer(d.enseignants);
    if ([['groupes',groupes],['cours',matieres],['etudiants',etudiants],['enseignants',professeurs]].some(([k,m])=>m.size!==d[k].length || m.has(''))) throw Error();
    return {d,groupes,matieres,etudiants,professeurs,
      groupesCours:index(d.cours,'groupe'), inscrits:index(d.inscriptions,'groupe'), etudiantGroupes:index(d.inscriptions,'etudiant'),
      coursProfs:index(d.attributions,'cours'), profCours:index(d.attributions,'enseignant')};
  }

  function resume() {
    const {d} = registre;
    const comptes = [['Groupes',d.groupes.length],['Cours organisés',d.cours.length],['Étudiants',d.etudiants.length],
      ['Enseignants',d.enseignants.length],['Inscriptions',d.inscriptions.length],['Attributions',d.attributions.length]];
    const aVerifier = d.groupes.filter(g=>!g.intitule).length+
      d.cours.filter(c=>!registre.groupes.has(c.groupe) || !c.intitule).length+
      d.inscriptions.filter(i=>!registre.groupes.has(i.groupe)||!registre.etudiants.has(i.etudiant)).length+
      d.attributions.filter(a=>!registre.matieres.has(a.cours)||!registre.professeurs.has(a.enseignant)).length;
    document.querySelector('#synthese').innerHTML='<p class="catalogue-caption">Année '+h(d.annee)+' · Extrait du '+formatDate(String(d.extraitLe).slice(0,10))+'</p>'+
      '<div class="catalogue-stats">'+comptes.map(([label,n])=>'<div><strong>'+nombre.format(n)+'</strong><span>'+label+'</span></div>').join('')+'</div>'+
      (aVerifier ? '<p class="catalogue-issues">'+aVerifier+' ligne(s) à rapprocher. Les lignes restent dans le fichier annuel.</p>':'');
  }

  function lignesGroupes(g) {
    return [
      ouvrir('groupes',g.id,g.id),h(g.intitule || 'Classe à rapprocher'),
      h(g.codePedagogique || g.classe || '—'),
      nombre.format(en(registre.inscrits,g.id).length),nombre.format(en(registre.groupesCours,g.id).length)
    ];
  }

  function lignesPersonnes(p) {
    const nombreLignes = etat.type==='etudiants' ? en(registre.etudiantGroupes,p.id).length : en(registre.profCours,p.id).length;
    return [h(p.id),ouvrir(etat.type,p.id,profilNom(p)),nombre.format(nombreLignes)];
  }

  function liste() {
    const groupes = etat.type==='groupes';
    const termes = norm(recherche.value).trim().split(/\s+/).filter(Boolean);
    const lignes = registre.d[etat.type].filter(x=>{
      const cible = groupes ?
        [x.id,x.classe,x.formation,x.codePedagogique,x.intitule,...en(registre.groupesCours,x.id).map(c=>c.intitule)].join(' ') :
        [x.id,x.nom,x.prenom].join(' ');
      return termes.every(t=>norm(cible).includes(t));
    }).sort(groupes?(a,b)=>trier(a.id,b.id):(a,b)=>trier(profilNom(a),profilNom(b)));
    const total=lignes.length;
    const pages=Math.max(1,Math.ceil(total/pageTaille));
    etat.page=Math.min(etat.page,pages-1);
    const visibles=lignes.slice(etat.page*pageTaille,(etat.page+1)*pageTaille);
    const titre={groupes:'Groupes',etudiants:'Étudiants',enseignants:'Enseignants'}[etat.type];
    const titres=groupes?['Groupe','Unité d’enseignement','Code UE ou classe','Inscriptions','Cours']:
      ['Identifiant GIPS','Nom et prénom',etat.type==='etudiants'?'Inscriptions':'Attributions'];
    const pagination=pages>1 ? '<div class="catalogue-pages"><button class="btn" type="button" data-page="-1" '+(etat.page===0?'disabled':'')+
      '>Précédente</button><span>'+(etat.page+1)+' / '+pages+'</span><button class="btn" type="button" data-page="1" '+(etat.page+1===pages?'disabled':'')+
      '>Suivante</button></div>':'';
    resultatEtat.textContent=nombre.format(total)+' résultats';
    return panel(titre+' · '+nombre.format(total),visibles.length?table(titres,visibles.map(groupes?lignesGroupes:lignesPersonnes))+pagination:vide);
  }

  function ficheGroupe(g) {
    const etudiants=en(registre.inscrits,g.id).map(x=>{
      const p=registre.etudiants.get(x.etudiant);
      return [h(x.etudiant),p?ouvrir('etudiants',p.id,profilNom(p)):'Fiche à rapprocher',formatDate(x.inscrit),formatDate(x.sorti),h(x.statut || '—')];
    });
    const cours=en(registre.groupesCours,g.id).map(c=>{
      const profs=en(registre.coursProfs,c.id).map(a=>{
        const p=registre.professeurs.get(a.enseignant);
        return p?ouvrir('enseignants',p.id,profilNom(p)):'Attribution à rapprocher';
      });
      return [h(c.code),h(c.intitule || 'Intitulé à rapprocher'),profs.join(' · ') || '—'];
    });
    return panel(g.id+' · '+(g.intitule || 'Classe à rapprocher'),
      '<p class="catalogue-meta">'+h(g.codePedagogique || g.classe || 'Code à rapprocher')+' · '+formatDate(g.debut)+' au '+formatDate(g.fin)+'</p>')+
      panel('Cours et enseignants · '+cours.length,cours.length?table(['Code GIPS','Cours','Enseignants'],cours):vide)+
      panel('Inscriptions · '+etudiants.length,etudiants.length?table(['Identifiant GIPS','Étudiant','Inscription','Sortie','Statut GIPS'],etudiants):vide);
  }

  function fichePersonne(type,p) {
    let lignes;
    let titres;
    if (type==='etudiants') {
      titres=['Groupe','Unité d’enseignement','Inscription','Sortie','Statut GIPS'];
      lignes=en(registre.etudiantGroupes,p.id).map(i=>{
        const g=registre.groupes.get(i.groupe);
        return [g?ouvrir('groupes',g.id,g.id):h(i.groupe),h(g?.intitule || 'À rapprocher'),formatDate(i.inscrit),formatDate(i.sorti),h(i.statut || '—')];
      });
    } else {
      titres=['Groupe','Cours','Début','Fin','Remplacement'];
      lignes=en(registre.profCours,p.id).map(a=>{
        const c=registre.matieres.get(a.cours);
        const g=c&&registre.groupes.get(c.groupe);
        return [g?ouvrir('groupes',g.id,g.id):'—',h(c?.intitule || 'À rapprocher'),formatDate(a.debut),formatDate(a.fin),a.remplacement?'Oui':'—'];
      });
    }
    return panel(profilNom(p)+' · '+p.id,lignes.length?table(titres,lignes):vide);
  }

  function dessiner() {
    for (const b of catalogue.querySelectorAll('[data-mode]')) {
      const courant=b.dataset.mode===etat.type;
      b.classList.toggle('primary',courant);
      b.setAttribute('aria-pressed',String(courant));
    }
    const item=etat.detail;
    if (!item) {
      resultats.innerHTML=liste();
      return;
    }
    const [type,id] = item;
    const fiche=type==='groupes' ? ficheGroupe(registre.groupes.get(id)) :
      fichePersonne(type,(type==='enseignants'?registre.professeurs:registre.etudiants).get(id));
    resultats.innerHTML='<div class="catalogue-detail"><button type="button" class="btn" data-retour>← Retour à la liste</button>'+fiche+'</div>';
    resultatEtat.textContent='Fiche ouverte';
  }

  source.addEventListener('change',async ()=>{
    const version=++lecture;
    const fichier=source.files[0];
    registre=undefined;
    etat.detail=null;
    etat.page=0;
    etat.type='groupes';
    recherche.value='';
    catalogue.hidden=true;
    resultats.replaceChildren();
    document.querySelector('#synthese').replaceChildren();
    if (!fichier) {
      sourceEtat.textContent='Choisissez l’extrait annuel.';
      return;
    }
    try {
      if (fichier.size>16000000) throw Error();
      const prochain=charger(JSON.parse(await fichier.text()));
      if (version!==lecture) return;
      registre=prochain;
      sourceEtat.classList.remove('error');
      sourceEtat.textContent='Extrait chargé en mémoire.';
      catalogue.hidden=false;
      resume();
      dessiner();
    } catch {
      if (version!==lecture) return;
      sourceEtat.classList.add('error');
      sourceEtat.textContent='Impossible de lire ce fichier. Sélectionnez un extrait annuel IFC GIPS au format JSON.';
    }
  });
  recherche.addEventListener('input',()=>{etat.detail=null;etat.page=0;dessiner();});
  catalogue.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b) return;
    if(b.dataset.mode) {
      etat.type=b.dataset.mode;etat.detail=null;etat.page=0;recherche.value='';
      dessiner();return;
    }
    if(b.dataset.page) {
      etat.page+=Number(b.dataset.page);
    } else if(b.dataset.item) {
      etat.detail=[b.dataset.item,b.dataset.id];
    } else if(b.hasAttribute('data-retour')) {
      etat.detail=null;
    } else return;
    dessiner();
    const destination=resultats.querySelector('h2');
    if(destination) {
      destination.tabIndex=-1;destination.focus();
    }
  });
})();
