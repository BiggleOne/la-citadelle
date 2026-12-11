(() => {
  const {cours,criteres,dimensions,ponderations} = window.IFCReferentiel;
  // Les points fictifs restent sous le plafond de chaque critère de maîtrise.
  const plafond = d => Array.isArray(ponderations) && ponderations.length === dimensions.length ? ponderations[d] : 50 / dimensions.length;
  const noms = ['Alma Aubépine','Nora Aveline','Ilyas Averse','Sofia Badiane','Lina Bellis',
    'Yanis Brindille','Éline Bruyère','Nassim Canelle','Aïcha Capucine','Léon Cardamine',
    'Imane Céladon','Mila Églantine','Samir Fougère','Nina Garance','Amir Glycine',
    'Emma Liseron','Inès Mélisse','Noé Myrtille','Aya Nacrelle','Jade Noisetier',
    'Adam Orpin','Léa Pervenche','Naël Pistache','Yara Romarin','Sarah Verveine'];
  const profs = ['Éloïse Sureau','Amine Santal','Maya Iris','Nils Aulne','Lou Sauge','Nadia Marjolaine'];
  const etudiants = noms.map((nom,i) => ({id:String(i+1).padStart(3,'0'),nom}));
  const comptes = cours.map(({id},i) => ({id,nom:profs[i]}));
  const dossiers = {};
  for (const [i,etudiant] of etudiants.entries()) {
    const fiches = {};
    for (const [j,matiere] of cours.entries()) {
      const complet = i < 10 || i % 3 === 0;
      const valide = complet || (i+j)%4 > 1;
      const notes = {};
      for (const [k,critere] of criteres.filter(c => c.cours === matiere.id).entries()) {
        const na = complet && i%3 === 0 && j === i%cours.length && k === 0;
        if (valide || (i+k)%2 === 0) notes[critere.id] = {
          etat:na ? 'NA' : 'A',
          observation:na ? 'Dans la situation proposée, le choix reste à justifier à partir d’un exemple concret.' : ''
        };
      }
      const points = valide && i !== 2
        ? Object.fromEntries(window.IFCReferentiel.dimensions.map((_,d) => [d, Math.min(6.5 + ((i + j + d) % 6), plafond(d))]))
        : {};
      fiches[matiere.id] = {valide,notes,maitrise:{},points};
    }
    const decisions = {0:'ajourne',1:'reussite',3:'refus'};
    dossiers[etudiant.id] = {fiches,decision:decisions[i] || null};
  }
  // Dates fictives des examens, par session puis par cours (sur le site, chaque enseignant indique la sienne).
  const datesExamen = {1:Object.fromEntries(cours.map(c => [c.id, '2026-12-15'])), 2:Object.fromEntries(cours.map(c => [c.id, '2027-01-20']))};
  window.IFCDemonstration = {etudiants,comptes,dossiers,datesExamen};
})();
