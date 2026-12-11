// Technicien/Technicienne de bureau - section 715501S20D3 (approbation 10/12/2024)
// Source : T:\Ecole_IFC\Dossiers pédagogiques\Technicien de bureau\D3 (version en vigueur ; la racine du dossier contient la D2)
// Relevé le 16/11/2026. Cours : [intitulé exact, classement, code U, périodes]. Organigramme vérifié sur le dossier de section.
(function () {
  const D = 'Technicien de bureau\\D3\\';
  const CESI = "Certificat de l'enseignement secondaire inférieur (CESI) ou certificat du 2e degré (C2D)";
  const CAP_TEXTE = "Comprendre un texte écrit d'environ 30 lignes en langage usuel (synthèse ou questions sur le fond) et le commenter de façon cohérente et structurée.";
  const CAP_INFO = "En informatique : démarrer un système connu, utiliser ses périphériques, gérer répertoires et fichiers, créer et imprimer un fichier, clôturer une session.";
  const TIT_INFO = "Attestation « Informatique : introduction à l'informatique » et CESI ou C2D prouvant les capacités mathématiques";
  const CAP_DACTYLO = "Sur un système connu, utiliser les fonctions simples du traitement de textes pour présenter une lettre normalisée et dactylographier à l'aveugle à 15 mots/minute (1 % d'erreurs).";
  const CAP_RESUME = "À partir de situations du secteur tertiaire : résumer fidèlement un texte ou un message lu, puis exprimer une réflexion personnelle dans une langue claire et correcte.";
  const CAP_BUREAU = "Sur un système connu : présenter et sauvegarder un document adapté à un problème simple de gestion de données ; réaliser des opérations Internet/Intranet (site, recherche, récupération d'information, message).";
  const cours = (code, nom, _abrege, liste, auto, total, appro, fichier, pre, cap, tit) => ({
    code, nom, niveau: 'ESST', type: 'cours', cours: liste, autonomie: auto, totalOfficiel: total,
    prerequis: pre || [], capacites: cap, titres: tit, approbation: appro, source: D + fichier
  });
  const LANGUES = [['Néerlandais', '7301'], ['Anglais', '7302'], ['Allemand', '7303']];
  const langues = [];
  LANGUES.forEach(([lg, pref]) => {
    langues.push(cours(pref + '75U21D2', 'Langue : ' + lg + ' Technicien/Technicienne de bureau - UE1', lg + ' UE1',
      [['Langue : néerlandais (anglais/ allemand) Technicien de bureau- UE 1', 'CG', 'A', 80]], 20, 100, '15/03/2017',
      '73XX75U21D2 Langue XX Technicien de bureau - UE1.docx', [],
      "Niveau élémentaire UE1 dans la langue : comprendre des messages oraux et écrits très simples, interagir simplement, se présenter, écrire un message bref.",
      "Attestation de l'UE1 du niveau élémentaire de la langue (73XX11U11D2) ou niveau équivalent"));
    langues.push(cours(pref + '76U21D2', 'Langue : ' + lg + ' Technicien/Technicienne de bureau - UE2', lg + ' UE2',
      [['Langue : néerlandais (anglais/ allemand) Technicien de bureau- UE 2', 'CG', 'A', 80]], 20, 100, '15/03/2017',
      '73XX76U21D2 Langue XX Technicien de bureau - UE2.docx', [[pref + '75U21D2']],
      "Acquis de « Langue : " + lg.toLowerCase() + " Technicien de bureau - UE1 » : comprendre et produire des messages simples liés au travail de bureau.",
      "Attestation « Langue : " + lg.toLowerCase() + " Technicien de bureau - UE1 » (" + pref + "75U21D2) ou niveau équivalent"));
  });

  CARTO.ajouter({
    famille: 'Technicien de bureau',
    ue: [
      cours('035015U21D1', 'Bases de communication appliquée au secteur tertiaire', 'Bases de communication',
        [['Méthodologie spéciale de la communication : expression orale et écrite', 'CT', 'F', 84]], 16, 100, '15/03/2017',
        '035015U21D1 Bases de Communication appliquée au tertiaire.doc', [], CAP_TEXTE, CESI),
      cours('012301U21D1', 'Mathématiques appliquées', 'Mathématiques appliquées',
        [['Mathématiques appliquées', 'CT', 'B', 48]], 12, 60, '27/07/2001',
        '012301U21D1 Mathématiques appliquées.doc', [],
        "Calcul algébrique, racine carrée, proportions, équation du 1er degré, transformation de formule, système métrique. " + CAP_INFO, TIT_INFO),
      cours('725101U21D1', 'Eléments de bureautique', 'Éléments de bureautique',
        [['Logiciels de bureautique : théorie', 'CT', 'B', 32], ['Logiciels de bureautique : laboratoire', 'CT', 'S', 64]], 24, 120, '27/07/2001',
        '725101U21D1 Eléments de bureautique.doc', [],
        CAP_INFO + " En mathématique : priorités du calcul, repérage dans un plan, lecture d'un graphique, usage d'une calculatrice.", TIT_INFO),
      cours('723201U21D2', 'Initiation à la dactylographie et au traitement de textes', 'Initiation dactylo et traitement de textes',
        [['Dactylographie et traitement de textes : laboratoire', 'CT', 'S', 64]], 16, 80, '15/03/2017',
        '723201U21D2 Initiation à la dactylographie et au traitement de textes.doc', [], CAP_TEXTE, CESI),
      cours('725201U21D1', "Techniques d'accueil et organisation de bureau", "Techniques d'accueil",
        [["Techniques d'accueil et organisation de bureau", 'CT', 'B', 32]], 8, 40, '27/07/2001',
        "725201U21D1 Techniques d'accueil et organisation de bureau.doc", [], CAP_TEXTE, CESI),
      cours('711220U21D1', 'Initiation à la comptabilité appliquée', 'Initiation à la comptabilité',
        [['Bases de comptabilité et documents commerciaux', 'CT', 'B', 32], ['Logiciel comptable', 'CT', 'B', 16]], 12, 60, '15/03/2017',
        '711220U21D1 Initiation à la comptabilité appliquée.doc', [],
        "En mathématique : calcul algébrique, proportions, équation du 1er degré, système métrique. En français : " + CAP_TEXTE.charAt(0).toLowerCase() + CAP_TEXTE.slice(1), CESI),
      cours('713201U21D1', 'Eléments de droit civil', 'Droit civil',
        [['Droit civil', 'CT', 'B', 32]], 8, 40, '27/07/2001',
        '713201U21D1 Eléments de droit civil.doc', [], CAP_TEXTE, CESI),
      cours('718101U21D2', "Connaissance de l'entreprise", "Connaissance de l'entreprise",
        [["Connaissance de l'entreprise", 'CT', 'B', 32]], 8, 40, '15/03/2017',
        "718101U21D2 Connaissance de l'entreprise.doc", [], CAP_TEXTE, CESI),
      cours('713402U21D1', 'Eléments de législation sociale', 'Législation sociale',
        [['Législation sociale', 'CT', 'B', 32]], 8, 40, '27/07/2001',
        '713402U21D1 Eléments de législation sociale.doc', [['713201U21D1']],
        "Avec une documentation choisie, résoudre un problème simple de droit civil : l'identifier, l'analyser, trouver les ressources utiles et proposer une solution.",
        "Attestation « Éléments de droit civil » (713201U21D1)"),
      cours('725203U21D3', 'Techniques approfondies de secrétariat', 'Secrétariat approfondi',
        [['Techniques approfondies de secrétariat', 'CT', 'B', 80]], 20, 100, '10/12/2024',
        '725203U21D3 Techniques approfondies de secrétariat.doc', [['725201U21D1'], ['725101U21D1']],
        "En accueil et organisation de bureau : choisir matériel et méthodes, aménager son poste, gérer une situation d'accueil, exposer une méthode d'organisation. " + CAP_BUREAU,
        "Attestations « Techniques d'accueil et organisation de bureau » (725201U21D1) ET « Éléments de bureautique » (725101U21D1)"),
      cours('725102U21D3', 'Compléments de bureautique', 'Compléments de bureautique',
        [['Logiciels de bureautique : théorie', 'CT', 'B', 16], ['Logiciels de bureautique : laboratoire', 'CT', 'S', 48]], 16, 80, '10/12/2024',
        '725102U21D3 Compléments de bureautique.doc', [['725101U21D1']], CAP_BUREAU,
        "Attestation « Éléments de bureautique » (725101U21D1)"),
      cours('727101U21D3', "Courrier d'affaires", "Courrier d'affaires",
        [["Courrier d'affaires", 'CT', 'B', 32]], 8, 40, '10/12/2024',
        "727101U21D3 Courrier d'affaires.doc", [['035015U21D1']], CAP_RESUME,
        "Attestation « Bases de communication appliquée au secteur tertiaire » (035015U21D1)"),
      cours('726102U21D2', 'Prise de notes rapide et support technique', 'Prise de notes rapide',
        [['Techniques de prise de notes rapide', 'CT', 'B', 96]], 24, 120, '15/03/2017',
        '726102U21D2 Prise de notes rapide et support technique.doc', [['035015U21D1']], CAP_RESUME,
        "Attestation « Bases de communication appliquée au secteur tertiaire » (035015U21D1)"),
      cours('723202U21D3', 'Dactylographie', 'Dactylographie',
        [['Dactylographie : laboratoire', 'CT', 'S', 48]], 12, 60, '10/12/2024',
        '723202U21D3 Dactylographie.doc', [['723201U21D2']], CAP_DACTYLO,
        "Attestation « Initiation à la dactylographie et au traitement de textes » (723201U21D2)"),
      cours('724102U21D3', 'Traitement de textes', 'Traitement de textes',
        [['Traitement de textes : laboratoire', 'CT', 'S', 96]], 24, 120, '10/12/2024',
        '724102U21D3 Traitement de textes.doc', [['723201U21D2']], CAP_DACTYLO,
        "Attestation « Initiation à la dactylographie et au traitement de textes » (723201U21D2)"),
      ...langues,
      { code: '715501U21D1', nom: 'Stage : Technicien/Technicienne de bureau', niveau: 'ESST', type: 'stage',
        etudiant: 120, encadrement: [['Encadrement de stage du technicien de bureau', 'PP', 'O', 20]],
        prerequis: [['723201U21D2'], ['725101U21D1']], // intitulés exacts : voir dossiers D3
        capacites: "En initiation à la dactylographie : lettre normalisée et frappe à l'aveugle à 15 mots/minute. " + CAP_BUREAU,
        titres: "Attestations « Initiation à la dactylographie et au traitement de textes » (723201U21D2) ET « Éléments de bureautique » (725101U21D1)",
        approbation: '15/03/2017', source: D + '715501U21D1 Stage Technicien de bureau.doc' },
      { code: '715501U22D3', nom: 'Epreuve intégrée de la section : Technicien/Technicienne de bureau', niveau: 'ESSQ', type: 'ei',
        etudiant: 80, encadrement: [
          ["Préparation de l'épreuve intégrée de la section « Technicien de bureau »", 'CT', 'I', 16],
          ["Epreuve intégrée de la section « Technicien de bureau »", 'CT', 'I', 4]
        ],
        prerequis: [], capacites: 'Sans objet', titres: '',
        approbation: '10/12/2024', source: D + '715501U22D3 Epreuve intégrée de la section technicien de bureau .doc' }
    ],

    sections: [{
      id: 'TB', sigle: 'TB',
      nom: 'Technicien/Technicienne de bureau',
      code: '715501S20D3',
      niveau: 'Secondaire du 3e degré',
      approbation: '10/12/2024',
      titre: "Certificat de qualification « Technicien/Technicienne de bureau », correspondant à celui du secondaire supérieur de plein exercice",
      officiel: { etudiant: 1500, professeur: 1340 },
      source: D + '715501S20D3 Technicien de bureau.doc',
      statut: 'ok',
      ue: [
        { code: '035015U21D1' }, { code: '012301U21D1' }, { code: '725101U21D1' }, { code: '723201U21D2' },
        { code: '725201U21D1' }, { code: '711220U21D1' }, { code: '713201U21D1' }, { code: '718101U21D2' },
        { code: '713402U21D1' },
        { code: '725203U21D3', determinante: true }, { code: '725102U21D3', determinante: true },
        { code: '727101U21D3', determinante: true }, { code: '726102U21D2' },
        { code: '723202U21D3', determinante: true }, { code: '724102U21D3', determinante: true },
        { code: '730175U21D2', alternative: 'langue1' }, { code: '730275U21D2', alternative: 'langue1' }, { code: '730375U21D2', alternative: 'langue1' },
        { code: '730176U21D2', alternative: 'langue2', determinante: true }, { code: '730276U21D2', alternative: 'langue2', determinante: true }, { code: '730376U21D2', alternative: 'langue2', determinante: true },
        { code: '715501U21D1' },
        { code: '715501U22D3' }
      ],
      notes: [
        "Langue au choix : néerlandais, anglais ou allemand, UE1 puis UE2 dans la même langue. Le total de la section n'en compte qu'une. Le catalogue de l'IFC ne contient que le néerlandais (n° 521 et 522).",
        "Version D3 (2024) dans le sous-dossier « D3 ». Les fichiers à la racine du dossier sont la version D2, remplacée.",
        "Mathématiques appliquées et Éléments de bureautique peuvent aussi s'ouvrir avec l'attestation « Informatique : introduction à l'informatique » (UE hors section) et un CESI ou C2D."
      ]
    }]
  });
})();
