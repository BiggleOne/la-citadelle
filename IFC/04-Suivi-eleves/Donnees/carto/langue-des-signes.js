// Langue des signes (LSFB)
// Sources : T:\Ecole_IFC\Dossiers pédagogiques\LDS (releve le 16/11/2026)
//  - LSFB UE1 a UE6 : dossiers 2020 (D2), fichiers « LSFB ... D2 - UEx.pdf » + tableaux de concordance d200618
//  - UF7 a UF12 et section « niveau approfondi » : dossiers 1997 (D1), fichiers LDS_UFx.doc et LDS_ Section Niveau Approfondi.doc
//  - Ateliers de conversation : dossiers 2024, sous-dossier « Atelier de conversation LDS »
// Cours : [intitule exact, classement, code U, periodes].
(function () {
  const D2 = '18/06/2020', D1 = '23/07/1997';
  const COURS_LSFB = { 1: 'Langue des signes francophone belge - UE1', 2: 'Langue des signes francophone belge - UE2',
    3: 'Langue des signes francophone belge - LSFB - UE3', 4: 'Langue des signes francophone belge - UE4',
    5: 'Langue des signes francophone belge -LSFB - UE5', 6: 'Langue des signes francophone belge - LSFB - UE6' };
  const FICHIER_LSFB = { 1: 'LSFB D2 - UE1.pdf', 2: 'LSFB- D2 - UE2.pdf', 3: 'LSFB -D2 - UE3.pdf',
    4: 'LSFB - D2 - UE4.pdf', 5: 'LSFB -D2 - UE5.pdf', 6: 'LSFB - D2 - UE6.pdf' };
  const lsfb = (n, code, niveau, prev) => ({
    code, nom: 'Langue des signes francophone belge - LSFB - UE' + n, niveau, type: 'cours',
    cours: [[COURS_LSFB[n], 'CG', 'A', 96]],
    autonomie: 24, totalOfficiel: 120,
    prerequis: prev ? [[prev]] : [],
    capacites: prev ? "Maîtriser les acquis d'apprentissage de LSFB UE" + (n - 1) : 'Néant',
    titres: prev ? 'Attestation de réussite LSFB UE' + (n - 1) + ' (' + prev + ')' : 'Sans objet',
    remplace: 'Langue des signes - UF' + n + ' (' + code.replace('D2', 'D1') + ')',
    approbation: D2, source: 'LDS\\' + FICHIER_LSFB[n]
  });
  const CAP_UF = "Entretien d'environ 10 minutes avec un signeur natif et épreuve de perception après un exposé d'environ 3 minutes.";
  const uf = (n, code, prev, cap, tit) => ({
    code, nom: 'Langue des signes - UF ' + n + ' - niveau approfondi', niveau: 'ESST', type: 'cours',
    cours: [['Langue des signes - méthodologie spéciale', 'CG', 'U', 96]],
    autonomie: 24, totalOfficiel: 120, prerequis: [[prev]], capacites: cap, titres: tit,
    statut: 'verifier', approbation: D1, source: 'LDS\\LDS_UF' + n + '.doc'
  });
  const ei = (code, niveauSection, n) => ({
    code, nom: 'Épreuve intégrée de la section «Langue des signes - niveau ' + niveauSection + '»', niveau: 'ESST', type: 'ei',
    etudiant: 2, encadrement: [
      ["Préparation de l'épreuve intégrée de la section «Langue des signes - niveau " + niveauSection + '»', 'CG', 'X', 8],
      ['Epreuve intégrée de la section «Langue des signes - niveau ' + niveauSection + '»', 'CG', 'X', 2]
    ],
    prerequis: [], capacites: 'Sans objet', titres: '',
    statut: 'verifier', approbation: D1, source: 'LDS\\LDS_UF' + n + '.doc'
  });

  CARTO.ajouter({
    famille: 'Langue des signes',
    ue: [
      lsfb(1, '843201U11D2', 'ESIT', null),
      lsfb(2, '843202U11D2', 'ESIT', '843201U11D2'),
      lsfb(3, '843203U21D2', 'ESST', '843202U11D2'),
      lsfb(4, '843204U21D2', 'ESST', '843203U21D2'),
      lsfb(5, '843205U21D2', 'ESST', '843204U21D2'),
      lsfb(6, '843206U21D2', 'ESST', '843205U21D2'),
      ei('843207U21D1', 'moyen', 7),
      uf(8, '843208U21D1', '843206U21D2',
        "Communiquer efficacement en langue des signes dans des situations variées de la vie quotidienne et socioculturelle ; comprendre des échanges signés en groupe et y participer ; signer avec un enchaînement souple et un rythme correct.",
        "Attestation « Langue des signes - UF 6 - niveau moyen » (aujourd'hui LSFB UE6) ou certificat de la section « Langue des signes - niveau moyen »"),
      uf(9, '843209U21D1', '843208U21D1', CAP_UF, 'Attestation « Langue des signes - UF 8 - niveau approfondi » (843208U21D1)'),
      uf(10, '843210U21D1', '843209U21D1', CAP_UF, 'Attestation « Langue des signes - UF 9 - niveau approfondi » (843209U21D1)'),
      uf(11, '843211U21D1', '843210U21D1', CAP_UF, 'Attestation « Langue des signes - UF 10 - niveau approfondi » (843210U21D1)'),
      ei('843212U21D1', 'approfondi', 12),

      { code: '843207U11D1', nom: 'Langue des signes francophone belge - LSFB - atelier de conversation de niveau élémentaire', niveau: 'ESIT', type: 'cours',
        cours: [['Langue des signes francophone belge -LSFB - Atelier de conversation : niveau élémentaire', 'CG', 'A', 32]],
        autonomie: 8, totalOfficiel: 40, prerequis: [['843202U11D2']],
        capacites: "Maîtriser les acquis d'apprentissage de LSFB UE2",
        titres: 'Attestation de réussite LSFB UE2 (843202U11D2)',
        approbation: '19/02/2024', source: 'LDS\\Atelier de conversation LDS\\843207U11D1 ... niveau élémentaire.docx' },
      { code: '843214U21D1', nom: 'Langue des signes francophone belge - LSFB - atelier de conversation de niveau intermédiaire', niveau: 'ESST', type: 'cours',
        cours: [['Langue des signes francophone belge -LSFB - Atelier de conversation : niveau intermédiaire', 'CG', 'A', 32]],
        autonomie: 8, totalOfficiel: 40, prerequis: [['843204U21D2']],
        capacites: "Maîtriser les acquis d'apprentissage de LSFB UE4",
        titres: 'Attestation de réussite LSFB UE4 (843204U21D2)',
        approbation: '22/10/2024', source: 'LDS\\Atelier de conversation LDS\\843214U21D1 ... niveau intermediaire.docx' }
    ],

    sections: [
      {
        id: 'LDS-M', sigle: 'LM',
        nom: 'Langue des signes - niveau moyen',
        code: '',
        niveau: 'Secondaire supérieur',
        approbation: D1,
        titre: 'Certificat « Langue des signes - niveau moyen » (cité comme titre d\'accès dans l\'UF 8)',
        officiel: null,
        source: 'Dossier de section absent du dossier LDS',
        statut: 'confirmer',
        ue: [
          { code: '843201U11D2' }, { code: '843202U11D2' }, { code: '843203U21D2' },
          { code: '843204U21D2' }, { code: '843205U21D2' }, { code: '843206U21D2' },
          { code: '843207U21D1' }
        ],
        notes: [
          "Composition déduite, à confirmer : l'UF 7 est l'épreuve intégrée de la section « niveau moyen » et l'UF 8 accepte « UF 6 ou certificat niveau moyen ». Le dossier de cette section n'est pas dans le dossier LDS.",
          "Unités déterminantes inconnues sans le dossier de section.",
          "Depuis 2020, les UF 1 à 6 (1997) sont remplacées par LSFB UE1 à UE6 (D2), même volume : 96 p. de cours + 24 p. d'autonomie."
        ]
      },
      {
        id: 'LDS-A', sigle: 'LA',
        nom: 'Langue des signes - niveau approfondi',
        code: '843212S20D1',
        niveau: 'Secondaire supérieur',
        approbation: D1,
        titre: 'Certificat de « Langue des signes - niveau approfondi » spécifique à l\'enseignement secondaire supérieur de promotion sociale',
        officiel: { etudiant: 962, professeur: 970 },
        source: 'LDS\\LDS_  Section Niveau Approfondi.doc',
        statut: 'verifier',
        ue: [
          { code: '843203U21D2' }, { code: '843204U21D2' }, { code: '843205U21D2' }, { code: '843206U21D2' },
          { code: '843208U21D1' }, { code: '843209U21D1' }, { code: '843210U21D1' },
          { code: '843211U21D1', determinante: true },
          { code: '843212U21D1' }
        ],
        notes: [
          "Le dossier de section (1997) cite les UF 3 à 6 (codes D1). Elles sont remplacées depuis 2020 par LSFB UE3 à UE6 (D2), même volume.",
          "UF 8 à 11 et épreuve intégrée : seule la version 1997 est dans le dossier. Vérifier s'il existe une version plus récente.",
          "L'épreuve intégrée compte 2 périodes pour l'étudiant et 10 pour le professeur (8 de préparation + 2 d'épreuve)."
        ]
      },
      {
        id: 'LDS-AT', sigle: 'AT',
        nom: 'Ateliers de conversation LSFB',
        code: '',
        niveau: 'UE isolées (hors section)',
        approbation: '2024',
        titre: 'Attestation de réussite de chaque UE (pas de certificat de section)',
        officiel: null,
        isolees: true,
        source: 'LDS\\Atelier de conversation LDS',
        statut: 'ok',
        ue: [{ code: '843207U11D1' }, { code: '843214U21D1' }],
        notes: [
          'UE complémentaires, hors section. Elles ne mènent à aucune autre UE.',
          "Les fichiers d240219 et d241022 du même dossier sont les tableaux de concordance : nouvelles UE, elles ne remplacent rien."
        ]
      }
    ]
  });
})();
