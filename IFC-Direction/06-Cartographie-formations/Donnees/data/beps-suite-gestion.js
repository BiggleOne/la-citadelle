// BEPS, Suite Office, Connaissance en gestion
// Sources : T:\Ecole_IFC\Dossiers pédagogiques\BEPS, \Suite Office, \Connaissance en gestion. Relevé le 17/11/2026.
// Cours : [intitulé exact, classement, code U, périodes]. Les dossiers « convention » (code en W) sont des documents 8 bis scannés, lus en image.
(function () {
  const ue = (code, nom, niveau, cours, auto, total, pre, cap, tit, appro, src, extra) => Object.assign({
    code, nom, niveau, type: 'cours', cours, autonomie: auto, totalOfficiel: total, prerequis: pre, capacites: cap, titres: tit, approbation: appro, source: src
  }, extra || {});

  CARTO.ajouter({
    famille: 'BEPS',
    ue: [
      ue('800002U21D1', 'Secourisme', 'ESST',
        [['Secourisme : contextes généraux d\'intervention', 'CT', 'B', 4], ['Secourisme et réanimation cardio-pulmonaire', 'PP', 'T', 16], ['Secourisme : contextes spécifiques', 'CT', 'B', 4]], 6, 30, [],
        "Face à des situations en rapport avec le secourisme : s'exprimer oralement de manière cohérente et structurée, répondre oralement de manière cohérente à des questions sur la situation.",
        "Certificat de l'enseignement secondaire inférieur ou certificat de l'enseignement secondaire du deuxième degré (CESI ou C2D)",
        '19/02/2018', 'BEPS\\Secourisme 800002U21D1.pdf'),
      ue('800005U21D1', "Formation continue : réanimation cardiopulmonaire et désobstruction chez le nourrisson et l'enfant jusqu'à 3 ans", 'ESST',
        [["Réanimation cardiopulmonaire et désobstruction chez le nourrisson et l'enfant jusqu'à 3 ans", 'PP', 'L', 8]], 2, 10, [],
        "Dans le cadre de l'accueil du nourrisson ou de l'enfant : rendre compte des activités de la vie journalière (préparatifs, soins d'hygiène et de confort).",
        "Attestation, brevet, certificat ou diplôme donnant accès à des fonctions d'encadrement de nourrissons ou d'enfants, ou attestation d'au moins un an d'expérience comme personnel de crèche, de garderie ou d'institution d'encadrement d'enfants",
        '13/07/2018', 'BEPS\\Reanimation Cardio Pulmonaire Enfants_ 800005U21D1.pdf')
    ],
    sections: [{
      id: 'BEPS', sigle: 'BP', nom: 'BEPS', code: '', niveau: 'UE isolées (hors section)', approbation: '2018',
      titre: 'Attestation de réussite de chaque UE (pas de certificat de section)', officiel: null, isolees: true, statut: 'ok',
      source: 'BEPS', ue: [{ code: '800002U21D1' }, { code: '800005U21D1' }],
      notes: ["Deux UE indépendantes, sans dossier de section dans le dossier BEPS."]
    }]
  });

  const INTRO = 'Attestation de réussite de l\'unité de formation « Informatique : introduction à l\'informatique » (750102U21D1)';
  CARTO.ajouter({
    famille: 'Suite Office',
    ue: [
      ue('750102U21D1', "Informatique : introduction à l'informatique", 'ESST',
        [["Logiciel graphique d'exploitation : laboratoire", 'CT', 'S', 16]], 4, 20, [],
        "Comprendre un texte écrit d'environ 30 lignes en langage usuel (synthèse ou questions) et le commenter de façon cohérente et structurée.",
        "Certificat de l'enseignement secondaire inférieur ou certificat de l'enseignement secondaire du deuxième degré",
        '27/07/2001', 'Suite Office\\750102U21D1-intro-info.pdf'),
      ue('754201U21D2', 'Informatique : édition assistée par ordinateur - niveau élémentaire', 'ESST',
        [["Laboratoire d'informatique", 'CT', 'S', 32]], 8, 40, [['750102U21D1']],
        "Sur un système connu : démarrer le système, utiliser ses périphériques, gérer répertoires et fichiers, créer et imprimer un fichier.",
        INTRO, '14/09/2006', 'Suite Office\\754201U21D2- Edition assistée par ordinateur - niv élémentaire.pdf'),
      ue('754501U21D2', 'Informatique : tableur - niveau élémentaire', 'ESST',
        [["Laboratoire d'informatique", 'CT', 'S', 32]], 8, 40, [['750102U21D1']],
        "En informatique, sur un système connu : démarrer le système, utiliser ses périphériques, gérer répertoires et fichiers, créer et imprimer un fichier ; bases de calcul.",
        INTRO + " et un certificat de l'enseignement secondaire inférieur",
        '14/09/2006', 'Suite Office\\754501U21D2- tableur - niveau élémentaire.pdf'),
      ue('754399U21W2', 'Informatique - Introduction à PowerPoint (convention)', 'ESST',
        [['Laboratoire de pratique de logiciels', 'CT', 'S', 10]], 2, 12, [],
        "Créer, mettre en page, sauvegarder et imprimer un document de type texte en exploitant les fonctionnalités de base du logiciel Word.",
        "Attestation de réussite de l'unité de formation « Informatique - Introduction à Word et à son système d'exploitation (convention) »",
        '05/02/2000', 'Suite Office\\754399U21W2 - OFFICE POWERPOINT.pdf',
        { statut: 'verifier', remarque: "Dossier « convention » (document 8 bis de 1999, scanné), avis favorable de l'inspection du 05/02/2000." }),
      ue('754798U21W1', "Informatique - Utilisation d'Outlook (Convention)", 'ESST',
        [['Laboratoire de pratique de logiciels', 'CT', 'S', 10]], 2, 12, [],
        "Résumer par écrit un message médiatique sur un sujet général et répondre à un questionnaire de compréhension ; sous Windows, copier, couper, coller, gérer les fenêtres, les dossiers et les fichiers.",
        "C2D ou CESI ET attestation de réussite de l'unité de formation « Informatique - Introduction au PC et au système d'exploitation (convention) »",
        '08/09/2004', 'Suite Office\\754798U21W1 - OFFICE OUTLOOK.pdf',
        { statut: 'verifier' })
    ],
    sections: [{
      id: 'OFFICE', sigle: 'SO', nom: 'Suite Office', code: '', niveau: 'UE isolées (hors section)', approbation: '',
      titre: 'Attestation de réussite de chaque UE (pas de certificat de section)', officiel: null, isolees: true, statut: 'ok',
      source: 'Suite Office',
      ue: [{ code: '750102U21D1' }, { code: '754201U21D2' }, { code: '754501U21D2' }, { code: '754399U21W2' }, { code: '754798U21W1' }],
      notes: [
        "UE indépendantes, sans dossier de section. L'introduction à l'informatique ouvre l'édition assistée par ordinateur et le tableur.",
        "PowerPoint et Outlook sont des dossiers « convention » (codes en W), scannés : ils s'ouvrent avec des UE « convention » d'introduction (Word, PC et système d'exploitation) qui ne sont pas dans le dossier.",
        "Le fichier debug.log du dossier Suite Office n'est pas un dossier pédagogique."
      ]
    }]
  });

  CARTO.ajouter({
    famille: 'Connaissance en gestion',
    ue: [
      { code: '715601U22D3', nom: 'Connaissances de gestion de base', niveau: 'ESSQ', type: 'cours',
        cours: [['Compétences entrepreneuriales', 'CT', 'B', 6], ["Création d'entreprise", 'CT', 'B', 18], ['Aspects comptables, financiers et fiscaux', 'CT', 'B', 64],
          ['Gestion commerciale', 'CT', 'B', 16], ['Législation', 'CT', 'B', 16], ["Plan d'entreprise", 'CT', 'B', 8]],
        autonomie: 32, totalOfficiel: 160, prerequis: [],
        capacites: "En français : comprendre des messages variés de langue courante, s'exprimer à l'oral avec un niveau de langue adapté, écrire un message correct ; en mathématique : résoudre des problèmes concrets de la vie courante.",
        titres: "Aucun titre n'est exigé dans le cadre de l'article 7 de l'arrêté royal du 21/10/98 (loi du 10/02/98 relative à la promotion de l'entreprise indépendante)",
        approbation: '27/05/2008', source: 'Connaissance en gestion\\Dosser pédagogique connaissances  de gestion de base - 27 mai 2008.doc' }
    ],
    sections: [{
      id: 'GEST', sigle: 'CG', nom: 'Connaissances de gestion de base', code: '715601S20D3', niveau: 'Secondaire supérieur', approbation: '27/05/2008',
      titre: 'Certificat relatif aux connaissances de gestion de base (rédigé dans la forme légale)',
      officiel: { etudiant: 160, professeur: 160 }, statut: 'ok',
      source: 'Connaissance en gestion\\8ter - version 27 mai 2008.doc',
      ue: [{ code: '715601U22D3', determinante: true }],
      notes: [
        "Section d'une seule UE (classée en qualification), qui répond à l'article 7 de l'arrêté royal du 21/10/98 sur l'accès à la profession d'indépendant.",
        "Les dossiers ne portent pas de date d'approbation : « 27 mai 2008 » est la date de version indiquée dans le nom des fichiers."
      ]
    }]
  });
})();
