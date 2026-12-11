// CESS et CESI
// Sources : T:\Ecole_IFC\Dossiers pédagogiques\Complément CESS (CESS : 041700S20D3 ; CESS L : 041704S20D1), \CESI,
//           et \Français\Langue 120 périodes (dossier générique des langues, niveau élémentaire UF1/UF2).
// Relevé le 17/11/2026. Intitulés exacts des tableaux de section et des horaires minimum.
// Cours : [intitulé exact, classement, code U, périodes]. Prérequis selon les « titres pouvant en tenir lieu » des dossiers d'UE.
(function () {
  const D = 'Complément CESS\\CESS\\', DL = 'Complément CESS\\CESS L\\', DLG = 'Français\\Langue 120 périodes\\';
  const CEB = "Certificat d'études de base (CEB)";
  const CAP_TEXTE = "Comprendre un texte écrit d'environ 30 lignes en langage usuel (synthèse ou questions sur le fond) et le commenter de façon cohérente et structurée.";
  const CAP_APPROCHE = CAP_TEXTE + " Restituer le sujet traité par rapport à l'évolution du bien-être humain, à la nécessité économique, à la découverte scientifique et à l'évolution des techniques.";
  const TIT_APPROCHE = "C2D ou CESI, ou attestations « Formation générale : Expression orale et écrite en français » (041701U11D1) et « Formation générale : Sciences humaines » (041703U11D1)";
  const FG = [['041701U11D1'], ['041703U11D1']];
  const ue = (code, nom, niveau, cours, auto, total, pre, cap, tit, appro, src) => ({
    code, nom, niveau, type: 'cours', cours, autonomie: auto, totalOfficiel: total, prerequis: pre, capacites: cap, titres: tit, approbation: appro, source: src
  });
  const LG = [['Néerlandais', '7301'], ['Anglais', '7302'], ['Allemand', '7303']];
  const langues = [];
  LG.forEach(([lg, p]) => {
    langues.push(ue(p + '11U11D2', 'Langue : ' + lg + ' : UE1 - Niveau élémentaire', 'ESIT',
      [['Langue : ... UF 1 - Niveau élémentaire', 'CG', 'A', 96]], 24, 120, [],
      "Maîtriser la lecture et l'écriture de fin d'enseignement fondamental, quelle que soit la langue de cet enseignement ; connaître l'alphabet latin.",
      "Certificat d'études de base (CEB) ou un titre équivalent ou supérieur", '26/10/2012', DLG + 'LANGUE . - UF1 - NIVEAU ELEMENTAIRE.doc'));
    langues.push(ue(p + '12U11D2', 'Langue : ' + lg + ' : UE2 - Niveau élémentaire', 'ESIT',
      [['Langue : ... UF 2 - Niveau élémentaire', 'CG', 'A', 96]], 24, 120, [[p + '11U11D2']],
      "Capacités terminales de l'UF1 du niveau élémentaire de la langue : comprendre et utiliser les éléments de base d'une langue de communication orale et écrite simple (« survie sociale »).",
      "Attestation « Langue : … UF 1 - niveau élémentaire » de la langue (73XX11U11D2), ou « Initiation à la langue en situation - UF 3 » (73XX08U11D1), ou niveau équivalent", '26/10/2012', DLG + 'LANGUE . - UF2 - NIVEAU ELEMENTAIRE.doc'));
  });

  CARTO.ajouter({
    famille: 'CESS et CESI',
    ue: [
      ue('041701U11D1', 'Formation générale : Expression orale et écrite en français', 'ESIT',
        [['Français : Expression orale et écrite', 'CG', 'A', 48], ["Français : Atelier d'expression orale et écrite", 'CT', 'F', 16]], 16, 80, [],
        "Lire et comprendre un message simple lié à la vie quotidienne : lire couramment un texte simple, répondre à des questions de compréhension, consulter des ouvrages de référence.",
        CEB, '19/05/2008', D + 'Formation générale - expression orale et écrite en français.docx'),
      ue('011106U11D1', 'Formation générale : Mathématiques appliquées', 'ESIT',
        [['Mathématiques appliquées', 'CT', 'B', 64]], 16, 80, [],
        "Établir des liens logiques entre nombres, grandeurs, solides et figures ; classer ; lire et écrire des nombres décimaux ; calculer avec des naturels et des décimaux.",
        CEB, '19/05/2008', D + 'Formation générale - mathématiques appliquées.docx'),
      ue('041703U11D1', 'Formation générale : Sciences humaines', 'ESIT',
        [['Sciences humaines', 'CG', 'A', 32]], 8, 40, [],
        "Réaliser un projet visant à promouvoir par exemple la justice, la solidarité ou la responsabilité envers les autres, l'environnement et le patrimoine ; en présenter oralement les étapes.",
        CEB, '19/05/2008', D + 'Formation générale - sciences humaines.docx'),
      ue('033203U21D1', 'Complément de formation générale : Français et communication', 'ESST',
        [['Français', 'CG', 'A', 80]], 20, 100, [['041701U11D1']], CAP_TEXTE,
        "C2D ou CESI, ou attestation « Formation générale : Expression orale et écrite en français » (041701U11D1)",
        '22/03/2016', D + 'Complément de formation générale - français et communication.docx'),
      ue('011203U21D1', 'Complément de formation générale : Mathématiques appliquées', 'ESST',
        [['Mathématiques', 'CG', 'A', 32]], 8, 40, [['011106U11D1']],
        "Calcul algébrique, racine carrée et puissance d'un réel positif, proportions, équation du premier degré, transformation de formule, système métrique.",
        "C2D ou CESI, ou attestation « Formation générale : Mathématiques appliquées » (011106U11D1)",
        '22/03/2016', D + 'Complément de formation générale - mathématiques appliquées.docx'),
      ue('020103U21D1', 'Complément de formation générale : Approche scientifique', 'ESST',
        [['Sciences', 'CG', 'A', 64]], 16, 80, FG, CAP_APPROCHE, TIT_APPROCHE,
        '22/03/2016', D + 'Complément de formation générale - approche scientifique.docx'),
      ue('050203U21D1', 'Complément de formation générale : Approche historique et géographique', 'ESST',
        [['Histoire', 'CG', 'A', 40], ['Géographie', 'CG', 'A', 40]], 20, 100, FG, CAP_APPROCHE, TIT_APPROCHE,
        '22/03/2016', D + 'Complément de formation générale - approche historique et géographique.docx'),
      ue('715001U21D1', 'Complément de formation générale : Approche économique et sociale', 'ESST',
        [['Approche économique et sociale', 'CT', 'B', 80]], 20, 100, FG, CAP_APPROCHE, TIT_APPROCHE,
        '22/03/2016', D + 'Complément de formation générale - approche économique et sociale.docx'),
      ue('754121U21D1', 'Support bureautique à la communication', 'ESST',
        [["Laboratoire d'informatique", 'CT', 'S', 16]], 4, 20, [],
        "Démarrer le système informatique et une session ; utiliser les fonctions de base du système d'exploitation (dossiers, logiciels et leur aide, création et gestion de fichiers).",
        "Attestation « Informatique : introduction à l'informatique » (750102U21D1)",
        '22/03/2016', D + 'Support bureautique à la communication.docx'),
      ...langues,
      { code: '041700U22D3', nom: "Epreuve intégrée de la section : Complément de formation générale en vue de l'obtention du certificat correspondant au certificat d'enseignement secondaire supérieur",
        niveau: 'ESSQ', type: 'ei', etudiant: 80, encadrement: [
          ["Préparation de l'épreuve intégrée de la section \"Complément de formation générale\"", 'CG', 'X', 32],
          ["Epreuve intégrée de la section \"Complément de formation générale\"", 'CG', 'X', 8]],
        prerequis: [], capacites: 'Sans objet', titres: '', approbation: '22/03/2016', source: D + 'Complément de formation générale - Epreuve intégrée.docx' },
      { code: '041704U22D1', nom: "Epreuve intégrée de la section : Complément de formation générale avec apprentissage d'une langue étrangère en vue de l'obtention du certificat correspondant au certificat d'enseignement secondaire supérieur",
        niveau: 'ESSQ', type: 'ei', etudiant: 80, encadrement: [
          ["Préparation de l'épreuve intégrée de la section \"Complément de formation générale avec apprentissage d'une langue étrangère\"", 'CG', 'X', 32],
          ["Epreuve intégrée de la section \"Complément de formation générale avec apprentissage d'une langue étrangère\"", 'CG', 'X', 8]],
        prerequis: [], capacites: 'Sans objet', titres: '', approbation: '17/06/2021', source: DL + '041704U22D1 Epreuve intégrée de la section complément de formation générale avec apprentissage d\'une langue étrangère en vue de l\'obtention du CESS.docx' }
    ],

    sections: [
      {
        id: 'CESS', sigle: 'CS',
        nom: "Complément de formation générale en vue de l'obtention du certificat correspondant au CESS",
        code: '041700S20D3', niveau: 'Secondaire supérieur', approbation: '22/03/2016',
        titre: "Certificat de « Complément de formation générale en vue de l'obtention du certificat correspondant au certificat d'enseignement secondaire supérieur », spécifique à l'enseignement secondaire supérieur de promotion sociale",
        officiel: { etudiant: 720, professeur: 680 }, source: D + 'CESS-1 - 041700S20D3.pdf', statut: 'ok',
        ue: [
          { code: '041701U11D1' }, { code: '011106U11D1' }, { code: '041703U11D1' },
          { code: '033203U21D1', determinante: true }, { code: '011203U21D1' },
          { code: '020103U21D1', determinante: true }, { code: '050203U21D1' }, { code: '715001U21D1' },
          { code: '754121U21D1' }, { code: '041700U22D3' }
        ],
        notes: [
          "Le CESS s'obtient en capitalisant ce certificat avec un certificat de qualification (plein exercice, ou promotion sociale déclaré correspondant).",
          "Les trois UE de départ (Formation générale) correspondent au CESI : voir la ligne CESI.",
          "Le schéma officiel ne relie que l'Expression orale et écrite aux trois « Approches » ; les dossiers de ces UE exigent l'Expression ET les Sciences humaines. Le plan suit les dossiers d'UE.",
          "Chaque « Complément » est aussi accessible directement avec un C2D ou un CESI (titre pouvant en tenir lieu)."
        ]
      },
      {
        id: 'CESSL', sigle: 'CL',
        nom: "Complément de formation générale avec apprentissage d'une langue étrangère en vue de l'obtention du certificat correspondant au CESS",
        code: '041704S20D1', niveau: 'Secondaire supérieur', approbation: '17/06/2021',
        titre: "Certificat de « Complément de formation générale avec apprentissage d'une langue étrangère en vue de l'obtention du certificat correspondant au certificat d'enseignement secondaire supérieur », spécifique à l'enseignement secondaire supérieur de promotion sociale",
        officiel: { etudiant: 960, professeur: 920 }, source: DL + '041704S20D1.pdf', statut: 'ok',
        ue: [
          { code: '041701U11D1' }, { code: '011106U11D1' }, { code: '041703U11D1' },
          { code: '033203U21D1', determinante: true }, { code: '011203U21D1' },
          { code: '020103U21D1', determinante: true }, { code: '050203U21D1' }, { code: '715001U21D1' },
          { code: '754121U21D1' },
          { code: '730111U11D2', alternative: 'langue1' }, { code: '730211U11D2', alternative: 'langue1' }, { code: '730311U11D2', alternative: 'langue1' },
          { code: '730112U11D2', alternative: 'langue2', determinante: true }, { code: '730212U11D2', alternative: 'langue2', determinante: true }, { code: '730312U11D2', alternative: 'langue2', determinante: true },
          { code: '041704U22D1' }
        ],
        notes: [
          "Mêmes UE que le CESS, plus une langue au choix (néerlandais, anglais ou allemand), UE1 puis UE2 dans la même langue. Le catalogue de l'IFC contient le néerlandais (463, 464) et l'anglais (466, 467), pas l'allemand.",
          "Le schéma officiel de cette section ne dessine aucune flèche ; le plan suit les dossiers d'UE, comme pour le CESS.",
          "Dossiers des langues : dossier générique « LANGUE - UF1/UF2 - NIVEAU ELEMENTAIRE » (2012), dans Français\\Langue 120 périodes.",
          "Le dossier de l'épreuve intégrée porte une date d'approbation « XXX » (version projet) : date de la section reprise."
        ]
      },
      {
        id: 'CESI', sigle: 'CI',
        nom: 'CESI : Formation générale (début du CESS)',
        code: '', niveau: 'Secondaire inférieur', approbation: '19/05/2008',
        titre: '',
        officiel: null, source: 'CESI (mêmes dossiers que Complément CESS\\CESS)', statut: 'ok', sertDeTitre: 'CESI',
        ue: [{ code: '041701U11D1' }, { code: '011106U11D1' }, { code: '041703U11D1' }],
        notes: [
          "Le CESI correspond au début du CESS : ces trois UE de Formation générale sont les UE de départ du CESS et du CESS avec langue. Il reste une ligne à part, car le CESI sert aussi de titre d'accès à d'autres sections (voir l'encadré ci-dessous).",
          "Pas de dossier de section CESI dans les dossiers pédagogiques : pas de total officiel ni d'épreuve intégrée propre."
        ]
      }
    ]
  });
})();
