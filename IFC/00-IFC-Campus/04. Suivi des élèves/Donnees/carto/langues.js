// Langues (dossiers génériques « Langue XX », valables pour chaque langue : XX = 01 néerlandais, 02 anglais, 03 allemand, 06 français…)
// Sources : T:\Ecole_IFC\Dossiers pédagogiques\Français (Langue 120 périodes, Ateliers de conversation, Langues en situation,
//           Initiation à la langue en situation, UEDA_UEDB) et \Anglais (mêmes dossiers UF1 à UF6). Relevé le 17/11/2026.
// Les codes 73XX… sont génériques : la page retrouve les codes réels et les n° IFC des langues au catalogue.
// Cours : [intitulé exact, classement, code U, périodes].
(function () {
  const L = 'Français\\Langue 120 périodes\\', A = 'Français\\Ateliers de conversation\\', S = 'Français\\Langues en situation\\', I = 'Français\\Initiation à la langue en situation\\';
  const ue = (code, nom, niveau, cours, auto, total, pre, cap, tit, appro, src, extra) => Object.assign({
    code, nom, niveau, type: 'cours', cours, autonomie: auto, totalOfficiel: total, prerequis: pre, capacites: cap, titres: tit, approbation: appro, source: src
  }, extra || {});
  const NIV = (n, niv) => "Maîtriser les capacités terminales de l'" + n + ' de la langue cible (' + niv + ').';
  const ATELIER_TIT = "Attestation « Langue … - UE 4 - niveau intermédiaire » (73XX22U21D2), ou « Langue en situation - UE 6 » (73XX16U21D2), ou niveau équivalent";
  const ATELIER_CAP = "Comprendre et utiliser de manière active et spontanée une langue de communication standard claire, orale et écrite, dans des situations diversifiées de la vie courante ou professionnelle.";
  const ateliers = [1, 2, 3, 4, 5, 6].map(n => ue('73XX4' + n + 'U21D' + (n === 1 ? 2 : 1), 'Langue : XX - atelier de conversation - UE ' + n, 'ESST',
    [['Langue : XX - atelier de conversation - UE ' + n, 'CG', 'A', 32]], 8, 40, [['73XX22U21D2']], ATELIER_CAP, ATELIER_TIT,
    n <= 3 ? '28/03/2018' : '18/11/2020', A + '73XX4' + n + 'U21D' + (n === 1 ? 2 : 1) + ' Langue XX - atelier de conversation - UE' + n + (n <= 3 ? '.doc' : '.docx')));
  const avances = [1, 2].map(n => ue('73XX4' + (6 + n) + 'U21D1', 'Langue : XX - atelier de conversation de niveau avancé - UE ' + n, 'ESST',
    [['Langue : XX - atelier de conversation de niveau avancé - UE ' + n, 'CG', 'A', 48]], 12, 60, [['73XX24U21D2']],
    "Comprendre et utiliser de manière active et spontanée une langue de communication standard, orale et écrite, dans des situations diversifiées de la vie courante, culturelle, sociale et socioprofessionnelle.",
    "Attestation « Langue … - UE 6 - niveau intermédiaire » (73XX24U21D2) ou niveau correspondant ou supérieur", '17/06/2021',
    A + 'D1 niveau approfondi UE1 et UE2 post UE 06FR\\73XX4' + (6 + n) + 'U21D1 Langue XX - Atelier de conversation de niveau avancé - UE' + n + '.docx'));
  const situation = [1, 2, 3, 4].map(n => ue('73XX1' + n + 'U21D1', '"Langue" en situation - UF' + n, 'ESST',
    [['"Langue" en situation - UF' + n, 'CG', 'A', 32]], 8, 40, [[n === 1 ? '73XX12U11D2' : '73XX1' + (n - 1) + 'U21D1']],
    n === 1 ? NIV("UF2 du niveau élémentaire", "compréhension et utilisation active d'éléments de base d'une langue orale et écrite simple") :
      NIV('UF « "Langue" en situation - UF' + (n - 1) + ' »', "langue orale et écrite liée à des situations de la vie courante et professionnelle d'un domaine considéré"),
    n === 1 ? "Attestation de réussite de l'UF2 du niveau élémentaire de la langue cible, ou niveau correspondant" : 'Attestation de réussite dans la langue cible de « "Langue" en situation - UF' + (n - 1) + ' », ou niveau correspondant',
    '20/08/2003', S + ['LGSITUF1VD90503.rtf', 'LGSITUF2VD090503.rtf', 'LGSITUF3VD090503.rtf', 'LGSITUF4.VD090503.rtf'][n - 1]));
  const initiation = [1, 2, 3, 4].map(n => ue('73XX0' + (5 + n) + 'U11D1', 'Initiation à la langue XX en situation - UF' + n, 'ESIT',
    [['Initiation à la langue XX en situation - UF' + n, 'CG', 'A', 32]], 8, 40, n === 1 ? [] : [['73XX0' + (4 + n) + 'U11D1']],
    n === 1 ? "Maîtriser la lecture et l'écriture de fin d'enseignement fondamental, quelle que soit la langue de cet enseignement." :
      "Compétences de l'UF « Initiation à la langue XX en situation - UF" + (n - 1) + " » : comprendre et utiliser des éléments de base de la langue de communication simple, en situations courantes.",
    n === 1 ? 'Le CEB ou un titre équivalent ou supérieur' : "L'attestation de réussite de l'unité de formation « Initiation à la langue XX en situation - UF" + (n - 1) + ' »',
    '14/08/2002', I + 'INITLGSITUF' + n + '.doc'));

  CARTO.ajouter({
    famille: 'Langues',
    ue: [
      ue('73XX11U11D2', 'Langue : … UF1 - niveau élémentaire', 'ESIT', [['Langue : ... UF 1 - Niveau élémentaire', 'CG', 'A', 96]], 24, 120, [],
        "Maîtriser la lecture et l'écriture de fin d'enseignement fondamental, quelle que soit la langue de cet enseignement ; connaître l'alphabet latin.",
        "Le Certificat d'Etudes de base (CEB) ou un titre équivalent ou supérieur", '26/10/2012', L + 'LANGUE . - UF1 - NIVEAU ELEMENTAIRE.doc'),
      ue('73XX12U11D2', 'Langue : … UF2 - niveau élémentaire', 'ESIT', [['Langue : ... UF 2 - Niveau élémentaire', 'CG', 'A', 96]], 24, 120, [['73XX11U11D2']],
        NIV('UF1 du niveau élémentaire', '« survie sociale »'),
        "Attestation « Langue : … UF 1 - niveau élémentaire » (73XX11U11D2), ou « Initiation à la langue en situation - UF 3 » (73XX08U11D1), ou niveau correspondant", '26/10/2012', L + 'LANGUE . - UF2 - NIVEAU ELEMENTAIRE.doc'),
      ue('73XX21U21D2', 'Langue … - UF3 - niveau intermédiaire', 'ESST', [['Langue ... - UF3 - Niveau intermédiaire', 'CG', 'A', 96]], 24, 120, [['73XX12U11D2']],
        NIV('UF2 du niveau élémentaire', 'domaines de priorité immédiate'),
        "Attestation « Langue … - UF 2 - niveau élémentaire » (73XX12U11D2), ou « Initiation à la langue en situation - UF6 » (73XX18U11D1), ou niveau correspondant", '26/10/2012', L + 'LANGUE . - UF3 - NIVEAU INTERMEDIAIRE.doc'),
      ue('73XX22U21D2', 'Langue … - UF4 - niveau intermédiaire', 'ESST', [['Langue ... - UF4 - Niveau intermédiaire', 'CG', 'A', 96]], 24, 120, [['73XX21U21D2']],
        NIV('UF3 du niveau intermédiaire', 'langue standard claire, situations diversifiées de la vie courante'),
        "Attestation « Langue … - UF 3 - niveau intermédiaire » (73XX21U21D2), ou « Langue en situation - UF 3 » (73XX08U11D1), ou niveau correspondant", '26/10/2012', L + 'LANGUE . - UF4 - NIVEAU INTERMEDIAIRE.doc'),
      ue('73XX23U21D2', 'Langue … - UF5 - niveau intermédiaire', 'ESST', [['Langue ... - UF5 - Niveau intermédiaire', 'CG', 'A', 96]], 24, 120, [['73XX22U21D2']],
        NIV('UF4 du niveau intermédiaire', 'langue standard claire, situations diversifiées de la vie courante'),
        "Attestation « Langue … - UF 4 - niveau intermédiaire » (73XX22U21D2), ou « Langue en situation - UF6 » (73XX16U21D1), ou niveau correspondant", '26/10/2012', L + 'LANGUE . - UF5 - NIVEAU INTERMEDIAIRE.doc'),
      ue('73XX24U21D2', 'Langue … - UF6 - niveau intermédiaire', 'ESST', [['Langue ... - UF6 - Niveau intermédiaire', 'CG', 'A', 96]], 24, 120, [['73XX23U21D2']],
        NIV('UF5 du niveau intermédiaire', 'vie courante, culturelle, sociale et socioprofessionnelle'),
        "Attestation « Langue … - UF 5 - niveau intermédiaire » (73XX23U21D2), ou « Perfectionnement de l'oral - UF 3 » (73XX08U21D1), ou niveau correspondant", '26/10/2012', L + 'LANGUE . - UF6 - NIVEAU INTERMEDIAIRE.doc'),
      { code: '73XX20U21D2', nom: 'Langue XX - UF 7 - niveau intermédiaire - épreuve intégrée', niveau: 'ESSQ', type: 'ei', etudiant: 0, encadrement: [],
        prerequis: [], capacites: 'Sans objet', titres: '', statut: 'absent', approbation: '26/02/2015',
        source: L + 'd150226 Langue néerlandais - niveau intermédiaire.doc (tableau de concordance seulement)' },
      ue('73XX31U21D2', 'Langue XX - UE8 - niveau avancé', 'ESST', [['Langue XX - UE8 - Niveau avancé', 'CG', 'A', 96]], 24, 120, [['73XX24U21D2']],
        NIV('UF 6 du niveau intermédiaire', 'vie courante, culturelle, sociale et socioprofessionnelle'),
        "Attestation « Langue … - UF 6 - niveau intermédiaire » (73XX24U21D2), ou « Perfectionnement de l'oral - UF 6 » (73XX18U21D1), ou niveau correspondant", '14/04/2015', L + 'Langue-UE8-niveau-avancé.pdf'),
      ue('73XX32U21D2', 'Langue XX - UE9 - niveau avancé', 'ESST', [['Langue XX - UE9 - Niveau avancé', 'CG', 'A', 96]], 24, 120, [['73XX31U21D2']],
        "Maîtriser les acquis d'apprentissage de l'UE 8 du niveau avancé de la langue cible.",
        "Attestation « Langue XX - UE 8 - niveau avancé » (73XX31U21D2) ou niveau correspondant", '14/04/2015', L + 'Langue-UE9-niveau-avancé.pdf'),
      ...ateliers, ...avances, ...situation, ...initiation,
      ue('730601U11D2', "Préparation à l'apprentissage du français langue étrangère - Niveau A (UEDA)", 'ESIT',
        [["Préparation à l'apprentissage du Français langue étrangère Niveau A (UEDA)", 'CG', 'A', 96]], 24, 120, [], 'Néant', 'Sans objet', '24/05/2019',
        'Français\\UEDA_UEDB\\730601U11D2-Preparation-a-lapprentissage-du-francais-langue-etrangere-Niveau-A-UEDA.docx'),
      ue('730602U11D2', "Préparation à l'apprentissage du français langue étrangère - Niveau B (UEDB)", 'ESIT',
        [["Préparation à l'apprentissage du Français langue étrangère Niveau B (UEDB)", 'CG', 'A', 96]], 24, 120, [['730601U11D2']],
        "À l'oral : reconnaître des mots familiers et des instructions courtes et simples, reproduire des formules de survie sociale ; à l'écrit : reconnaître les caractères et des mots familiers.",
        "Attestation de réussite de l'UE « Préparation à l'apprentissage du français langue étrangère - Niveau A (UEDA) » (730601U11D2)", '24/05/2019',
        'Français\\UEDA_UEDB\\730602U11D2-Preparation-a-lapprentissage-du-francais-langue-etrangere-Niveau-B-UEDB.docx'),
      ue('73XX-ACTIVATION', "Langue - XX : activation de l'oral en situation professionnelle - convention (C.P.N.A.E.)", 'ESST',
        [["Langue - XX : activation de l'oral en situation professionnelle", 'CG', 'A', 16]], 4, 20, [],
        "Maîtriser les capacités terminales de l'UF4 du niveau moyen de la langue cible : langue standard claire, orale et écrite, situations diversifiées de la vie courante.",
        "Attestation de l'UF 4 du niveau moyen, ou de l'UF 6 « Langue en situation », de la langue cible, ou niveau correspondant", '26/03/2012',
        "Français\\Langue - XX - activation de l'oral en situation professionnelle (2).doc", { statut: 'verifier', remarque: "Dossier « convention » (C.P.N.A.E.) : le document ne porte pas de code d'UE. « 73XX-ACTIVATION » est un identifiant interne à la cartographie." })
    ],
    sections: [
      { id: 'LG-ELEM', sigle: 'LE', nom: 'Langue XX - niveau élémentaire', code: '73XX10S10D2', niveau: 'Secondaire inférieur', approbation: '26/10/2012',
        titre: '', officiel: null, statut: 'confirmer', source: L + 'd121026 Langue … - niveau élémentaire.doc (tableaux de concordance)',
        ue: [{ code: '73XX11U11D2' }, { code: '73XX12U11D2' }],
        notes: ["Section « Langue : XX - niveau élémentaire » (73XX10S10D2), connue par les tableaux de concordance (une par langue) ; le dossier de section n'est pas dans le dossier. Composition déduite : UF1 et UF2.",
          "Les dossiers d'UE sont génériques : la fiche de chaque UE donne les codes réels et les n° IFC des langues au catalogue."] },
      { id: 'LG-INTER', sigle: 'LI', nom: 'Langue XX - niveau intermédiaire', code: '73XX20S20D2', niveau: 'Secondaire supérieur', approbation: '26/02/2015',
        titre: '', officiel: null, statut: 'confirmer', source: L + 'd150226 Langue … - niveau intermédiaire.doc (tableaux d\'obsolescence)',
        ue: [{ code: '73XX21U21D2' }, { code: '73XX22U21D2' }, { code: '73XX23U21D2' }, { code: '73XX24U21D2' }, { code: '73XX20U21D2' }],
        notes: ["Section « Langue : XX - niveau intermédiaire » (73XX20S20D2), connue par les tableaux d'obsolescence : UF3 à UF6 et « UF 7 - épreuve intégrée » (73XX20U21D2).",
          "Le dossier de l'épreuve intégrée (UF7) n'est pas dans le dossier : ses périodes ne sont pas connues, le total de la section ne peut pas être calculé. L'IFC a cette UE au catalogue (néerlandais 479, anglais 485, français 473)."] },
      { id: 'LG-AVANCE', sigle: 'LA', nom: 'Langue XX - niveau avancé', code: '', niveau: 'Secondaire supérieur', approbation: '14/04/2015',
        titre: '', officiel: null, isolees: true, statut: 'ok', source: L + 'Langue-UE8/UE9-niveau-avancé.pdf',
        ue: [{ code: '73XX31U21D2' }, { code: '73XX32U21D2' }],
        notes: ["UE8 et UE9 (2015) ; pas de dossier de section ni d'UE7 dans le dossier."] },
      { id: 'LG-ATELIERS', sigle: 'AC', nom: 'Langue XX - ateliers de conversation', code: '', niveau: 'UE isolées (hors section)', approbation: '2018-2021',
        titre: 'Attestation de réussite de chaque UE', officiel: null, isolees: true, statut: 'ok', source: A,
        ue: [...ateliers.map(u => ({ code: u.code })), ...avances.map(u => ({ code: u.code })), { code: '73XX-ACTIVATION' }],
        notes: ["Chaque atelier UE1 à UE6 s'ouvre avec le niveau de l'UF4 intermédiaire (pas avec l'atelier précédent) ; les ateliers de niveau avancé s'ouvrent avec l'UF6.",
          "L'activation de l'oral en situation professionnelle est un dossier « convention » sans code."] },
      { id: 'LG-SITUATION', sigle: 'LS', nom: '"Langue" en situation', code: '', niveau: 'UE isolées (hors section)', approbation: '20/08/2003',
        titre: 'Attestation de réussite de chaque UE', officiel: null, isolees: true, statut: 'ok', source: S,
        ue: situation.map(u => ({ code: u.code })),
        notes: ["UF1 à UF4 (2003), après l'UF2 du niveau élémentaire. D'autres dossiers citent des UF5 et UF6 « Langue en situation » qui ne sont pas dans le dossier."] },
      { id: 'LG-INITIATION', sigle: 'IS', nom: 'Initiation à la langue XX en situation', code: '', niveau: 'UE isolées (hors section)', approbation: '14/08/2002',
        titre: 'Attestation de réussite de chaque UE', officiel: null, isolees: true, statut: 'ok', source: I,
        ue: initiation.map(u => ({ code: u.code })),
        notes: ["UF1 à UF4 (2002), codes 73XX06 à 73XX09 d'après le tableau de concordance (ex. néerlandais 730106U11D1)."] },
      { id: 'LG-FLE', sigle: 'FL', nom: 'Français langue étrangère : préparation (UEDA, UEDB)', code: '', niveau: 'UE isolées (hors section)', approbation: '24/05/2019',
        titre: 'Attestation de réussite de chaque UE', officiel: null, isolees: true, statut: 'ok', source: 'Français\\UEDA_UEDB',
        ue: [{ code: '730601U11D2' }, { code: '730602U11D2' }],
        notes: ["Préparation à l'apprentissage du français langue étrangère, niveau A puis niveau B."] }
    ]
  });
})();
