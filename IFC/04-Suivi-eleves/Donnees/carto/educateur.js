// Educateur - section 983015S20D1 (approbation 11/07/2005)
// Source : T:\Ecole_IFC\Dossiers pédagogiques\Educateur (dossiers Word + EDUCATEUR.pdf, même version)
// Relevé le 16/11/2026. Intitulés exacts du tableau de section et des horaires minimum.
// Cours : [intitulé exact, classement, code U, périodes]. Organigramme vérifié sur EDUCATEUR.pdf (p. 4).
(function () {
  const D = 'Educateur\\';
  const APPRO = '11/07/2005';
  const ENTREE_CAP = "À partir d'un texte écrit sur l'éducation au sens large : en dégager les idées principales, répondre à des questions sur le texte, poser une réflexion critique, respecter les règles élémentaires de la syntaxe du français.";
  const ENTREE_TIT = "Certificat du 2e degré de l'enseignement secondaire (C2D), certificat d'enseignement secondaire inférieur (CESI) ou certificat de l'enseignement technique secondaire inférieur (CTSI)";
  const N1 = [['983018U21D1'], ['983017U21D1'], ['983019U21D1'], ['983016U21D1']];
  const N1_CAP = "Acquis des quatre UE de départ : concepts de psychologie, sociologie, législation, philosophie et déontologie appliqués à une situation professionnelle (approche conceptuelle 1) ; relater et questionner une situation d'accompagnement vécue en stage (stage d'immersion) ; se situer face au métier et à son projet de formation (découverte du métier) ; acquis de l'approche méthodologique 1.";
  const N1_TIT = "Attestations « Educateur : approche méthodologique 1 », « Educateur : approche conceptuelle 1 », « Educateur : stage d'immersion » et « Educateur : découverte du métier »";
  const N2 = [['983021U21D1'], ['983022U21D1']];
  const N2_CAP = "Acquis de l'approche méthodologique 2 (exploiter les tâches quotidiennes et les activités d'animation, proposer des modes de communication adaptés, poser un questionnement éthique et déontologique) et du stage d'insertion (analyser une situation d'accompagnement, expliciter son insertion dans l'équipe, analyser ses relations).";
  const N2_TIT = "Attestations « Educateur : approche méthodologique 2 » et « Educateur : stage d'insertion »";
  const ue = (code, nom, cours, auto, total, pre, cap, tit, fichier) => ({
    code, nom, niveau: 'ESST', type: 'cours', cours, autonomie: auto, totalOfficiel: total,
    prerequis: pre, capacites: cap, titres: tit, approbation: APPRO, source: D + fichier
  });
  const stage = (code, nom, etu, enc, pre, cap, tit, fichier) => ({
    code, nom, niveau: 'ESST', type: 'stage', etudiant: etu, encadrement: [[enc, 'PP', 'O', 20]],
    prerequis: pre, capacites: cap, titres: tit, approbation: APPRO, source: D + fichier
  });

  CARTO.ajouter({
    famille: 'Educateur',
    ue: [
      ue('983016U21D1', 'Educateur : Découverte du métier',
        [['Educateur : Découverte du métier', 'CT', 'B', 48]], 12, 60, [], ENTREE_CAP, ENTREE_TIT,
        'EDUCATEUR  DECOUVERTE DU METIER  983016U21D1.DOC'),
      ue('983017U21D1', 'Educateur : Approche conceptuelle 1',
        [['Psychopédagogie', 'CG', 'A', 52], ['Sociologie', 'CT', 'B', 24], ['Philosophie', 'CT', 'B', 16],
         ['Déontologie', 'CT', 'B', 12], ['Français', 'CG', 'A', 24], ['Législation', 'CT', 'B', 16]], 36, 180, [], ENTREE_CAP, ENTREE_TIT,
        'EDUCATEUR approche conceptuelle 1  983017U21D1.DOC'),
      ue('983018U21D1', 'Educateur : Approche méthodologique 1',
        [['Communication appliquée', 'CT', 'B', 26], ["Méthodologie de l'action éducative", 'CT', 'F', 40],
         ["Didactique des activités d'animation et d'expression", 'CT', 'F', 30]], 24, 120, [], ENTREE_CAP, ENTREE_TIT,
        'EDUCATEUR approche méthodologique 1  983018U21D1.DOC'),
      stage('983019U21D1', "Educateur : Stage d'immersion", 200, 'Encadrement du stage', [], ENTREE_CAP, ENTREE_TIT,
        'EDUCATEUR  STAGE D’IMMERSION 983019U21D1.DOC'),
      ue('983020U21D1', 'Educateur : Approche conceptuelle 2',
        [['Sociologie', 'CT', 'B', 20], ['Psychopédagogie', 'CG', 'A', 40], ['Philosophie', 'CT', 'B', 16],
         ['Eléments de physiopathologie', 'CT', 'B', 16], ['Législation des secteurs', 'CT', 'B', 16], ['Français', 'CG', 'A', 20]], 32, 160, N1, N1_CAP, N1_TIT,
        'EDUCATEUR APPROCHE CONCEPTUELLE 2 983020U21D1.DOC'),
      ue('983021U21D1', 'Educateur : Approche méthodologique 2',
        [['Communication appliquée', 'CT', 'B', 24], ["Méthodologie de l'action éducative", 'CT', 'F', 36],
         ["Didactique des activités d'animation et d'expression", 'CT', 'F', 28], ['Connaissance de la profession', 'CT', 'B', 28], ['Ethique', 'CT', 'B', 20]], 34, 170, N1, N1_CAP, N1_TIT,
        'EDUCATEUR APPROCHE METHODOLOGIQUE 2 983021U21D1.DOC'),
      stage('983022U21D1', "Educateur : Stage d'insertion", 240, 'Encadrement de stage', N1, N1_CAP, N1_TIT,
        'EDUCATEUR  STAGE D’INSERTION 983022U21D1.DOC'),
      ue('983023U21D1', 'Educateur : Approche conceptuelle 3',
        [['Sciences économiques, sociales et politiques', 'CT', 'B', 20], ['Psychopédagogie', 'CG', 'A', 40], ["Séminaire d'éducation à la santé", 'CT', 'B', 16],
         ['Philosophie', 'CT', 'B', 16], ['Législation du travail', 'CT', 'B', 20], ['Français', 'CG', 'A', 24]], 34, 170, N1, N1_CAP, N1_TIT,
        'EDUCATEUR APPROCHE CONCEPTUELLE 3  983023U21D1.DOC'),
      ue('983024U21D1', 'Educateur : Approche méthodologique 3',
        [["Méthodologie spéciale : analyse institutionnelle et travail d'équipe", 'CT', 'B', 28], ["Méthodologie de l'action éducative", 'CT', 'F', 30],
         ["Didactique des activités d'animation et d'expression", 'CT', 'F', 30], ['Connaissance de la profession', 'CT', 'B', 28], ['Ethique', 'CT', 'B', 20]], 34, 170, N2, N2_CAP, N2_TIT,
        'EDUCATEUR APPROCHE METHODOLOGIQUE 3 983024U21D1.DOC'),
      stage('983025U21D1', "Educateur : Stage d'intégration", 240, 'Encadrement de stage', N2, N2_CAP, N2_TIT,
        'EDUCATEUR  STAGE D’INTEGRATION 983025U21D1.DOC'),
      { code: '983015U22D1', nom: 'Epreuve intégrée de la section : « Educateur »', niveau: 'ESSQ', type: 'ei',
        etudiant: 40, encadrement: [["Préparation de l'épreuve intégrée", 'CT', 'I', 20], ['Epreuve intégrée de la section : « Educateur »', 'CT', 'I', 4]],
        prerequis: [], capacites: 'Sans objet', titres: '', approbation: APPRO,
        source: D + 'EDUCATEUR EPREUVE INTEGREE DE LA SECTION  983015U22D1.DOC' }
    ],

    sections: [{
      id: 'ED', sigle: 'ED',
      nom: 'Educateur',
      code: '983015S20D1',
      niveau: 'Secondaire supérieur',
      approbation: APPRO,
      titre: "Certificat de qualification de « Educateur » correspondant au certificat de qualification « Agent d'éducation » de l'enseignement secondaire supérieur",
      officiel: { etudiant: 1750, professeur: 1114 },
      source: D + 'EDUCATEUR SECTION 983015S20D1.DOC',
      statut: 'ok',
      ue: [
        { code: '983016U21D1' }, { code: '983017U21D1' }, { code: '983018U21D1' }, { code: '983019U21D1' },
        { code: '983020U21D1', determinante: true }, { code: '983021U21D1', determinante: true },
        { code: '983022U21D1' }, { code: '983023U21D1', determinante: true, rang: 2 },  // affichée au niveau des UE « 3 » ; ses prérequis restent les 4 UE de départ
        { code: '983024U21D1', determinante: true }, { code: '983025U21D1', determinante: true },
        { code: '983015U22D1' }
      ],
      notes: [
        "L'approche conceptuelle 3 n'exige pas l'approche conceptuelle 2 : comme elle, elle demande les quatre UE de départ (dossier de l'UE et organigramme officiel).",
        "Seule version présente dans le dossier : 2005 (D1). Ce sont aussi les codes du catalogue de l'IFC (n° 570 à 580). Vérifier s'il existe une version plus récente.",
        "Le PDF « Educateur A2 dossier_pedagogique_983015S20D1.pdf », à la racine des dossiers pédagogiques, est une copie de la même version."
      ]
    }]
  });
})();
