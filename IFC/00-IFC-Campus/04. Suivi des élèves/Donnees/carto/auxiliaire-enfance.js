// Auxiliaire de l'enfance - section 985210S20D1 (approbation 05/06/2008)
// Source : T:\Ecole_IFC\Dossiers pédagogiques\Auxiliaire de l'enfance\Auxiliaire de l'enfance - 985210S20D1.pdf
// Releve le 16/11/2026. Cours : [intitule exact, classement, code U, periodes].
(function () {
  const SRC = "Auxiliaire de l'enfance\\Auxiliaire de l'enfance - 985210S20D1.pdf";
  const APPRO = '05/06/2008';
  const BASES = "Attestation « Auxiliaire de l'enfance : stage d'observation » (985212U21D1) ET attestation « Accueil des enfants dans une structure collective : bases méthodologiques » (985213U21D1) OU « Accueil des enfants dans un lieu adapté à un accueil à caractère familial : bases méthodologiques » (985214U21D1)";
  const CAP_BASES = "Observer des situations d'accueil et en faire rapport, s'autoévaluer ; à partir d'un projet d'accueil : préciser le cadre réglementaire et déontologique, proposer une organisation du lieu d'accueil et des interventions (communication, partenariat avec les familles, développement de l'enfant, hygiène et sécurité, activités d'éveil) et les justifier.";
  const CAP_DECOUVERTE = "Présenter ses raisons de choisir le métier, décrire les secteurs d'accueil et les règles déontologiques principales, situer ses atouts et ses limites, se situer face à son projet de formation.";
  const PRE_BASES = [['985212U21D1'], ['985213U21D1', '985214U21D1']];

  CARTO.ajouter({
    famille: "Auxiliaire de l'enfance",
    ue: [
      { code: '985211U21D1', nom: "Auxiliaire de l'enfance : découverte du métier", niveau: 'ESST', type: 'cours',
        cours: [
          ["Méthodologie spéciale : découverte du métier de l'auxiliaire de l'enfance", 'CT', 'F', 32],
          ['Déontologie', 'CT', 'B', 16]
        ],
        autonomie: 12, totalOfficiel: 60, prerequis: [],
        capacites: "À partir d'un texte sur l'accueil de l'enfance : en dégager les idées principales, répondre à des questions, porter une réflexion critique, respecter la syntaxe de base du français.",
        titres: "CESI, certificat du 2e degré (C2D) ou CTSI",
        approbation: APPRO, source: SRC },

      { code: '985212U21D1', nom: "Auxiliaire de l'enfance : stage d'observation", niveau: 'ESST', type: 'stage',
        etudiant: 24, encadrement: [["Encadrement du stage d'observation", 'PP', 'O', 10]],
        prerequis: [['985211U21D1']], capacites: CAP_DECOUVERTE,
        titres: "Attestation « Auxiliaire de l'enfance : découverte du métier » (985211U21D1)",
        approbation: APPRO, source: SRC },

      { code: '985213U21D1', nom: 'Accueil des enfants dans une structure collective : bases méthodologiques', niveau: 'ESST', type: 'cours',
        cours: [
          ['Communication', 'CT', 'B', 20],
          ["Psychologie du développement de l'enfant", 'CT', 'B', 20],
          ['Méthodologie spéciale : santé, soins et hygiène appliqués aux enfants', 'CT', 'F', 20],
          ['Méthodologie spéciale : organisation et gestion éducatives', 'CT', 'F', 20],
          ["Activités créatives et d'éveil culturel", 'PP', 'L', 8],
          ['Déontologie, législation et organisation socioprofessionnelle', 'CT', 'B', 12]
        ],
        autonomie: 20, totalOfficiel: 120, prerequis: [['985211U21D1']], capacites: CAP_DECOUVERTE,
        titres: "Attestation « Auxiliaire de l'enfance : découverte du métier » (985211U21D1)",
        approbation: APPRO, source: SRC },

      { code: '985214U21D1', nom: 'Accueil des enfants dans un lieu adapté à un accueil à caractère familial : bases méthodologiques', niveau: 'ESST', type: 'cours',
        cours: [
          ['Communication', 'CT', 'B', 16],
          ["Psychologie du développement de l'enfant", 'CT', 'B', 20],
          ['Méthodologie spéciale : santé, soins et hygiène appliqués aux enfants', 'CT', 'F', 20],
          ['Méthodologie spéciale : organisation et gestion éducatives', 'CT', 'F', 20],
          ["Activités créatives et d'éveil culturel", 'PP', 'L', 8],
          ['Déontologie, législation et organisation socioprofessionnelle', 'CT', 'B', 16]
        ],
        autonomie: 20, totalOfficiel: 120, prerequis: [['985211U21D1']], capacites: CAP_DECOUVERTE,
        titres: "Attestation « Auxiliaire de l'enfance : découverte du métier » (985211U21D1)",
        approbation: APPRO, source: SRC },

      { code: '985215U21D1', nom: "Auxiliaire de l'enfance : déontologie professionnelle", niveau: 'ESST', type: 'cours',
        cours: [["Déontologie et identité professionnelle de l'auxiliaire de l'enfance", 'CT', 'B', 32]],
        autonomie: 8, totalOfficiel: 40, prerequis: PRE_BASES, capacites: CAP_BASES, titres: BASES,
        approbation: APPRO, source: SRC },

      { code: '985216U21D1', nom: "Auxiliaire de l'enfance : approfondissement théorique", niveau: 'ESST', type: 'cours',
        cours: [
          ['Communication', 'CT', 'B', 32],
          ["Psychologie du développement de l'enfant", 'CG', 'A', 32],
          ['Psychopédagogie appliquée', 'CT', 'B', 32],
          ['Méthodologie spéciale : éducation à la santé', 'CT', 'F', 32],
          ['Législation et organisation socioprofessionnelle', 'CT', 'B', 32]
        ],
        autonomie: 40, totalOfficiel: 200, prerequis: PRE_BASES, capacites: CAP_BASES, titres: BASES,
        approbation: APPRO, source: SRC },

      { code: '985217U21D1', nom: "Auxiliaire de l'enfance : accueil de l'enfant à domicile et en collectivité - approfondissement méthodologique", niveau: 'ESST', type: 'cours',
        cours: [
          ['Méthodologie spéciale : organisation et gestion éducatives', 'CT', 'F', 28],
          ["Activités créatives et d'éveil culturel", 'PP', 'L', 24],
          ['Méthodologie du travail en équipe', 'CT', 'F', 20],
          ["Méthodologie spéciale : garde d'enfant malade", 'CT', 'F', 8]
        ],
        autonomie: 20, totalOfficiel: 100, prerequis: PRE_BASES, capacites: CAP_BASES, titres: BASES,
        approbation: APPRO, source: SRC },

      { code: '985218U21D1', nom: "Auxiliaire de l'enfance : accueil des enfants durant leur temps libre - approfondissement méthodologique", niveau: 'ESST', type: 'cours',
        cours: [
          ['Méthodologie spéciale : organisation et gestion éducatives', 'CT', 'F', 24],
          ['Pratiques d\'animation et accompagnement du temps libre', 'PP', 'L', 28],
          ['Méthodologie du travail en équipe', 'CT', 'F', 28]
        ],
        autonomie: 20, totalOfficiel: 100, prerequis: PRE_BASES, capacites: CAP_BASES, titres: BASES,
        approbation: APPRO, source: SRC },

      { code: '985219U21D1', nom: "Auxiliaire de l'enfance : stage d'insertion", niveau: 'ESST', type: 'stage',
        etudiant: 200, encadrement: [['Encadrement de stage', 'PP', 'O', 20]],
        prerequis: PRE_BASES, capacites: CAP_BASES, titres: BASES,
        approbation: APPRO, source: SRC },

      { code: '985220U21D1', nom: "Auxiliaire de l'enfance : stage d'intégration", niveau: 'ESST', type: 'stage',
        etudiant: 200, encadrement: [['Encadrement de stage', 'PP', 'O', 20]],
        prerequis: [['985219U21D1']],
        capacites: "À travers des rapports d'activités oraux et écrits : analyser une situation d'accueil vécue (structure, développement de l'enfant, autonomie, socialisation, déontologie) et ses relations avec l'équipe et les bénéficiaires.",
        titres: "Attestation « Auxiliaire de l'enfance : stage d'insertion » (985219U21D1)",
        approbation: APPRO, source: SRC },

      { code: '985221U21D1', nom: "Auxiliaire de l'enfance : stage en centre de vacances", niveau: 'ESST', type: 'stage',
        etudiant: 180, encadrement: [['Encadrement du stage', 'PP', 'O', 20]],
        prerequis: [['985218U21D1']],
        capacites: "À partir de situations d'accueil durant le temps libre : en relever les caractéristiques, organiser l'espace-temps, proposer une activité d'éveil culturel adaptée, savoir quoi transmettre à l'équipe et aux parents.",
        titres: "Attestation « Auxiliaire de l'enfance : accueil des enfants durant leur temps libre - approfondissement méthodologique » (985218U21D1)",
        approbation: APPRO, source: SRC },

      { code: '985210U22D1', nom: "Epreuve intégrée de la section : auxiliaire de l'enfance", niveau: 'ESSQ', type: 'ei',
        etudiant: 40, encadrement: [
          ["Préparation de l'épreuve intégrée de la section : « Auxiliaire de l'enfance »", 'CT', 'I', 16],
          ["Epreuve intégrée de la section : « Auxiliaire de l'enfance »", 'CT', 'I', 4]
        ],
        prerequis: [], capacites: 'Sans objet', titres: '',
        approbation: APPRO, source: SRC }
    ],

    sections: [{
      id: 'AE', sigle: 'AE',
      nom: "Auxiliaire de l'enfance",
      code: '985210S20D1',
      niveau: 'Secondaire supérieur',
      domaine: '903',
      approbation: APPRO,
      titre: "Certificat de qualification « Auxiliaire de l'enfance » spécifique à l'enseignement secondaire supérieur de promotion sociale",
      officiel: { etudiant: 1264, professeur: 710 },
      source: SRC,
      statut: 'ok',
      ue: [
        { code: '985211U21D1' },
        { code: '985212U21D1' },
        { code: '985213U21D1', alternative: 'bases' },
        { code: '985214U21D1', alternative: 'bases' },
        { code: '985215U21D1', determinante: true },
        { code: '985216U21D1', determinante: true },
        { code: '985217U21D1', determinante: true },
        { code: '985218U21D1', determinante: true },
        { code: '985219U21D1' },
        { code: '985220U21D1', determinante: true },
        { code: '985221U21D1' },
        { code: '985210U22D1' }
      ],
      notes: [
        "« Bases méthodologiques » : l'étudiant suit une des deux UE, structure collective OU accueil à caractère familial. Le total de la section n'en compte qu'une.",
        "Les fichiers .doc « OK CC - 080509 » du même dossier reprennent la même version (2008)."
      ]
    }]
  });
})();
