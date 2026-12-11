// Alphabétisation
// Source : T:\Ecole_IFC\Dossiers pédagogiques\Alphabétisation. Relevé le 17/11/2026.
// Cours : [intitulé exact, classement, code U, périodes].
(function () {
  const D = 'Alphabétisation\\';
  const ue = (code, nom, cours, auto, total, pre, cap, tit, appro, src) => ({
    code, nom, niveau: 'ESIT', type: 'cours', cours, autonomie: auto, totalOfficiel: total, prerequis: pre, capacites: cap, titres: tit, approbation: appro, source: D + src
  });
  CARTO.ajouter({
    famille: 'Alphabétisation',
    ue: [
      ue('031001U11D1', 'Alphabétisation - niveau 1', [['Français : alphabétisation', 'CG', 'Q', 160]], 40, 200, [],
        "Être apte à la communication orale et à l'utilisation d'un outil d'écriture. Aucune connaissance du français ni de l'écrit n'est demandée (public non ou peu scolarisé).",
        'Néant', '14/08/2002', 'alphabétisation niveau 1.doc'),
      ue('031007U11D1', 'Alphabétisation - niveau 1A', [['Français : alphabétisation', 'CG', 'Q', 64]], 16, 80, [],
        "Néant. L'UE s'adresse à un public peu ou non scolarisé dans sa langue maternelle.",
        'Néant', '14/04/2015', 'Alphabétisation - niveau 1A - 031007U11D1.DOC'),
      ue('031008U11D1', 'Alphabétisation - niveau 1B', [['Français : alphabétisation', 'CG', 'Q', 96]], 24, 120, [['031007U11D1']],
        "Comprendre et produire des énoncés oraux simples et courts sur la vie quotidienne ; repérer des signes de la vie courante ; écrire lisiblement ses nom, prénom et adresse ; recopier un modèle en caractères d'imprimerie.",
        "Attestation de réussite de l'unité d'enseignement « Alphabétisation - Niveau 1A » (031007U11D1)", '14/04/2015', 'Alphabétisation - niveau 1B - 031008U11D1.DOC'),
      ue('031002U11D2', 'Alphabétisation - niveau 2', [['Français : alphabétisation', 'CG', 'Q', 160]], 40, 200, [['031001U11D1', '031008U11D1']],
        "Comprendre et exprimer des énoncés courts liés au quotidien ; se repérer dans l'espace graphique ; identifier des documents de la vie quotidienne ; écrire lisiblement ses nom, prénom et adresse dans un formulaire.",
        "Attestation de réussite de l'unité de formation « Alphabétisation - niveau 1 » (031001U11D1) ou de l'unité d'enseignement « Alphabétisation - niveau 1B » (031008U11D1)", '14/04/2015', '031002U11D2-Alphabétisation-Niveau-2.doc'),
      ue('031003U11D1', 'Alphabétisation - niveau 3', [['Français : alphabétisation', 'CG', 'Q', 160]], 40, 200, [['031002U11D2']],
        "Comprendre des énoncés oraux élémentaires mais denses en informations, liés au quotidien ; communiquer aisément en situation concrète et familière par des phrases simples et cohérentes.",
        "Attestation de réussite de l'unité de formation « Alphabétisation - niveau 2 » de l'enseignement secondaire inférieur de transition", '07/02/2003', 'UF alpha niveau3.doc'),
      ue('031004U11D1', 'Alphabétisation - niveau 4', [["Français : Alphabétisation - Atelier de lecture et d'écriture", 'CG', 'Q', 160]], 40, 200, [['031003U11D1']],
        "Comprendre des énoncés relativement complexes, liés aux pratiques sociales de l'étudiant ; communiquer aisément en situation concrète et familière par des phrases cohérentes.",
        "Attestation de réussite de l'unité de formation « Alphabétisation - niveau 3 » de l'enseignement secondaire inférieur de transition", '07/02/2003', 'UF alpha niveau4.doc'),
      ue('032006U11D1', 'Remise à niveau : Français - Communication : Correction phonétique', [['Français - Communication', 'CG', 'Q', 20]], 0, 20, [],
        "Comprendre et exprimer des énoncés simples et courts dont le vocabulaire usuel est lié à la vie quotidienne.",
        'Néant', '21/01/2016', 'Remise à niveau Français - Communication - correction phonétique - 032006U11D1.pdf'),
      Object.assign(ue('730678U11E1', 'Introduction à la langue française orale pour non francophone', [['Introduction à la langue française orale pour non francophone', 'CG', 'A', 32]], 8, 40, [],
        'Sans objet', '', '2011', 'Intro à la langue française pour non francophone - 730678U11E1.pdf'),
        { remarque: "Dossier « document 8 bis » scanné (2011), lu en image." })
    ],
    sections: [{
      id: 'ALPHA', sigle: 'AL', nom: 'Alphabétisation', code: '', niveau: 'Secondaire inférieur (UE isolées, hors section)', approbation: '',
      titre: 'Attestation de réussite de chaque UE (pas de certificat de section)', officiel: null, isolees: true, statut: 'ok',
      source: 'Alphabétisation',
      ue: [{ code: '031001U11D1' }, { code: '031007U11D1' }, { code: '031008U11D1' }, { code: '031002U11D2' }, { code: '031003U11D1' }, { code: '031004U11D1' },
           { code: '032006U11D1' }, { code: '730678U11E1' }],
      notes: [
        "Parcours par niveaux, sans dossier de section. Le niveau 2 s'ouvre avec le niveau 1 (2002) OU le niveau 1B (2015) : 1A + 1B (80 + 120 p.) est l'autre chemin vers le niveau 2.",
        "Les niveaux 3 et 4 (2003) citent encore le niveau 2 « unité de formation » ; le niveau 2 en vigueur est la version D2 de 2015 (031002U11D2).",
        "Remise à niveau (correction phonétique) et introduction au français oral pour non francophones : UE indépendantes. L'introduction au français oral est un dossier « document 8 bis » de 2011 (code en E)."
      ]
    }]
  });
})();
