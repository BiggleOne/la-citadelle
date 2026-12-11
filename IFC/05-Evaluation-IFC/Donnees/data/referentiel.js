window.IFCReferentiel = {
  section: 'Auxiliaire de l’enfance',
  titre: 'Accueil des enfants dans une structure collective : bases méthodologiques',
  code: '98 52 13 U 21 D1', annee: '2026–2027', autonomie: 20,
  introduction: 'En tenant compte d’un projet d’accueil amené par le ou les chargés de cours ou par l’étudiant, l’étudiant sera capable :',
  cours: [
    ['com','Communication','Communication',20,0],
    ['psy','Psychologie','Psychologie du développement de l’enfant',20,4],
    ['san','Santé et hygiène','Méthodologie spéciale : santé, soins et hygiène appliqués aux enfants',20,4],
    ['org','Organisation éducative','Méthodologie spéciale : organisation et gestion éducatives',20,4],
    ['art','Activités créatives','Activités créatives et d’éveil culturel',8,8],
    ['deo','Déontologie','Déontologie, législation et organisation socioprofessionnelle',12,0]
  ].map(([id,court,nom,periodes,autonomie]) => ({id,court,nom,periodes,autonomie})),
  acquis: [
    {id:'A1', titre:'Cadre réglementaire et déontologique', texte:'De préciser le cadre réglementaire et déontologique dans lequel il s’inscrit.'},
    {id:'A2', titre:'Organisation du lieu d’accueil', texte:'De proposer et de justifier une organisation concrète du lieu d’accueil.'},
    {id:'A3', titre:'Interventions éducatives', texte:'De proposer des interventions qui :', points:[
      'Facilitent la communication avec les enfants, les parents, les autres professionnels et la structure dont il dépend.',
      'Favorisent le développement d’un partenariat avec les familles.',
      'Participent au développement global de l’enfant.',
      'Assurent le respect des règles d’hygiène, de sécurité et de santé.',
      'Envisagent la mise en place d’activités créatives et d’éveil culturel.'
    ]},
    {id:'A4', titre:'Justification professionnelle', texte:'De justifier ces interventions au regard des spécificités des rôles et de la fonction de l’accueillant(e).'}
  ],
  criteres: [
    ['C1.1','A1','deo','Identifie le cadre réglementaire applicable au projet d’accueil.',true],
    ['C1.2','A1','deo','Explique les obligations déontologiques liées à la fonction d’accueillant(e).',true],
    ['C2.1','A2','org','Mobilise les concepts vus au cours et fait des liens explicites avec le développement global de l’enfant, la sécurité affective, la gestion différenciée et les valeurs familiales et professionnelles.'],
    ['C2.2','A2','org','Propose une organisation concrète des espaces, des activités et des moments de vie adaptée aux besoins des enfants.',true],
    ['C3.1','A3','san','Intègre les règles d’hygiène, de santé et de sécurité dans sa pratique quotidienne.'],
    ['C3.2','A3','san','Identifie les sources de danger et prend les mesures nécessaires pour les éviter.'],
    ['C3.3','A3','san','Repère les signes de malaise ou de maladie et applique les gestes professionnels conformes aux recommandations de l’ONE.'],
    ['C3.4','A3','psy','Décrit les principales étapes du développement.'],
    ['C3.5','A3','psy','Décrit les influences de la relation adulte-enfant et de la relation entre pairs.'],
    ['C3.6','A3','psy','Propose des interventions en tenant compte de la qualité et de la quantité de la médiation.'],
    ['C3.7','A3','psy','Justifie ses choix d’intervention sur la base du développement de l’enfant.'],
    ['C3.8','A3','com','Propose des modes de communication adaptés aux enfants, aux parents et aux professionnels.',true],
    ['C3.9','A3','com','Propose des interventions favorisant le partenariat avec les familles.',true],
    ['C3.10','A3','art','Propose des activités créatives et d’éveil culturel adaptées à l’âge, aux besoins et aux intérêts des enfants.',true],
    ['C4.1','A4','org','Prend en compte la diversité culturelle et socio-économique sans jugement ni discrimination.'],
    ['C4.2','A4','org','Propose des réponses réalistes, applicables dans un lieu d’accueil collectif, et structure ses réponses de manière claire, logique et compréhensible.'],
    ['C4.3','A4','deo','Justifie ses interventions en tenant compte des responsabilités et des limites de la fonction d’accueillant(e).',true]
  ].map(([id,acquis,cours,texte,ajout]) => ({id,acquis,cours,texte,origine:ajout?'Complément proposé':'Ancienne grille',requis:true,contributeurs:[]})),
  dimensions: [
    'La précision et la clarté de la présentation',
    'La pertinence des propositions et de leur justification',
    'La capacité à nuancer son propos',
    'La capacité d’autoévaluation'
  ]
};
