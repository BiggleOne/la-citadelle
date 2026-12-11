// Interprétation en langue des signes belge (enseignement supérieur économique de type court, 1999)
// Source : T:\Ecole_IFC\Dossiers pédagogiques\LDS\LDS_*_interprétation.pdf (dossiers scannés, lus en image le 17/11/2026).
// Cours : [intitulé exact, classement, code U, périodes].
(function () {
  const D = 'LDS\\';
  const CAP_BASE = "Assurer l'interprétation consécutive en langue des signes et en français dans les contextes requis, traduire les messages en respectant les réactions des interlocuteurs et les niveaux de langue, maîtriser les processus de communication.";
  CARTO.ajouter({
    famille: 'Langue des signes',
    ue: [
      { code: '843231U32D1', nom: 'Interprétation en langue des signes belge : compétences de base', niveau: 'SCTE', type: 'cours',
        cours: [['Linguistique', 'CG', 'A', 32], ['Sociologie', 'CG', 'A', 32], ['Structures politiques, économiques, sociales et culturelles', 'CG', 'A', 16],
          ['Langue des signes : grammaire - lexicologie', 'CG', 'A', 64], ['Langue des signes : exercices', 'CG', 'A', 24],
          ['Langue française : grammaire - lexicologie', 'CG', 'A', 64], ['Langue française : exercices', 'CG', 'A', 24], ["Exercices d'interprétation consécutive", 'CG', 'A', 32]],
        autonomie: 72, totalOfficiel: 360, prerequis: [['843209U21D1']],
        capacites: "En langue des signes (épreuves de compréhension, d'expression, d'explication, de traduction et entretien) : comprendre et utiliser la langue des signes de manière nuancée, en maîtriser les registres, exploiter la culture sourde. En français (entretien et épreuve écrite) : rendre l'essentiel d'un message, s'exprimer correctement à l'oral et à l'écrit.",
        titres: "Certificat d'enseignement secondaire supérieur (CESS) ET attestation de réussite de l'unité de formation « Langue des signes, UF9 - niveau approfondi »",
        approbation: '11/06/1999', source: D + 'LDS_Base_interprétation.pdf' },
      { code: '843232U32D1', nom: "Interprétation en langue des signes belge : techniques d'interprétation", niveau: 'SCTE', type: 'cours',
        cours: [['Psychologie', 'CPPM', 'K', 32], ['Déontologie', 'CG', 'A', 16], ['Langue des signes : travail sur le corps et la communication', 'CG', 'A', 16],
          ['Langue des signes : exercices', 'CG', 'A', 8], ['Langue française : travail sur la parole', 'CG', 'A', 16], ['Langue française : exercices', 'CG', 'A', 8],
          ["Exercices d'interprétation", 'CG', 'A', 168]],
        autonomie: 66, totalOfficiel: 330, prerequis: [['843231U32D1']], capacites: CAP_BASE,
        titres: "Attestation de réussite de l'unité de formation « Interprétation en langue des signes belge : compétences de base »",
        approbation: '11/06/1999', source: D + 'LDS_Tec_interprétation.pdf' },
      { code: '843233U32D1', nom: 'Stage : interprétation en langue des signes belge', niveau: 'SCTE', type: 'stage',
        etudiant: 60, encadrement: [['Stage : interprétation en langue des signes belge', 'CT', 'I', 30]],
        prerequis: [['843231U32D1']], capacites: CAP_BASE + " L'étudiant est en outre inscrit à l'UF « Techniques d'interprétation ».",
        titres: "Attestation de réussite de l'unité de formation « Interprétation en langue des signes belge : compétences de base », et inscription à l'UF « Techniques d'interprétation »",
        approbation: '1999', source: D + 'LDS_Stage_interprétation.pdf' },
      { code: '843230U32D1', nom: 'Epreuve intégrée de la section : interprétation en langue des signes belge', niveau: 'SCTE', type: 'ei',
        etudiant: 40, encadrement: [["Préparation de l'épreuve intégrée", 'CG', 'X', 38], ['Epreuve intégrée', 'CG', 'X', 2]],
        prerequis: [], capacites: 'Sans objet', titres: '', approbation: '11/06/1999', source: D + 'LDS_EI_interprétation.pdf' }
    ],
    sections: [{
      id: 'LDS-INT', sigle: 'IN', nom: 'Interprétation en langue des signes belge', code: '', niveau: 'Supérieur économique de type court', approbation: '11/06/1999',
      titre: '', officiel: null, statut: 'confirmer', source: D + 'LDS_*_interprétation.pdf (4 dossiers d\'UE scannés)',
      ue: [{ code: '843231U32D1' }, { code: '843232U32D1' }, { code: '843233U32D1' }, { code: '843230U32D1' }],
      notes: [
        "Section d'enseignement supérieur (1999), connue par ses 4 dossiers d'UE scannés ; le dossier de section n'est pas dans le dossier : pas de total officiel, unités déterminantes inconnues.",
        "Accès : CESS ET attestation « Langue des signes, UF9 - niveau approfondi » (voir la ligne Langue des signes - niveau approfondi).",
        "Le stage demande les compétences de base et une inscription en même temps aux techniques d'interprétation.",
        "Ces UE ne sont pas au catalogue de l'IFC."
      ]
    }]
  });
})();
