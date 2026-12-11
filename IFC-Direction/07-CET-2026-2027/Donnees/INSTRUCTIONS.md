# Instructions - CET 2026-2027

## Règles des CET (décidées par le Directeur le 03/12/2026)

- Un CET d'UE se tient **après la 2e session** de l'UE, dans les 5 jours ouvrables qui suivent (week-ends et congés de l'Horaire exclus).
- 1re session = dernière séance de cours de l'UE (l'examen a lieu à la dernière séance). 2e session = dernière séance « 2e session » rattachée à l'UE dans l'Horaire.
- Pas de 2e session encodée : date provisoire après la 1re session (ou la fin du stage), à revoir quand la 2e session est fixée.
- Les UE d'une même section dont les fenêtres se recoupent partagent un seul CET.
- Les CET de suivi des élèves ne dépendent d'aucune UE. Pour chaque date du secrétariat, on cherche dans la même semaine le jour et l'heure où le plus de profs de la section sont là (profs qui y donnent cours dans les 21 jours autour), hors examen et à au moins 5 jours ouvrables d'un CET d'UE. Un CET de suivi est ajouté au milieu des périodes de 30 jours ouvrables ou plus sans CET.
- Jour et heure (demande du 03/12/2026) : on lit l'horaire de chaque prof concerné, absences comprises. On cherche un créneau de 30 minutes où il est sur place sans être en cours, de préférence fini pile au début de son cours (cours à 13h15, CET à 12h45-13h15), ou juste après un cours. Si moins de la moitié des profs sont là dans la fenêtre de 5 jours, un second choix est donné dans les 10 jours ouvrables suivants, signalé « hors fenêtre ».
- CET de suivi, règle du Directeur (03/12/2026, remplace les semaines du secrétariat puis la règle « avant carnaval / avant Pâques ») : aucun CET de suivi avant janvier. Sections : AUXI 4, AUXI BF, Educ 1A, Educ BF, Educ 2, TBJ1A. Le Directeur a précisé : « deux semaines entre deux CET, c'est pas utile » ; il faut calculer les semaines et voir si c'est équilibré, et « si on en fait qu'un, ben qu'un ». Règles appliquées :
  - remarque du Directeur (03/12/2026) : un CET de suivi concerne tous les profs de la section, un CET d'UE seulement les profs de l'UE. Équipe d'une section (`EQUIPE`) = profs qui y donnent cours de janvier à juin, sans les superviseurs de stage. Un CET d'UE ne compte comme réunion de l'équipe que s'il réunit au moins la moitié de l'équipe (`PART_EQUIPE`). Les autres CET d'UE sont affichés, mais pas comptés ;
  - un CET de suivi convoque toute l'équipe. Un jour où moins de la moitié de l'équipe est à l'IFC à midi n'est pas proposé ;
  - pour chaque section, on compte les semaines d'école (vacances non comptées) entre ses réunions d'équipe de janvier à juin. Les bornes sont : le dernier CET d'UE d'équipe avant janvier (ou début janvier), les CET d'UE d'équipe, puis fin juin ;
  - un CET de suivi n'est ajouté que dans un trou qui laisse au moins 3 semaines d'école (`ECART_MIN` = 15 jours ouvrables) de chaque côté. Il n'est jamais dans la même semaine qu'un autre CET d'UE de la section (`ECART_PETIT_UE`) ;
  - répartition équilibrée : chaque CET de suivi va dans le trou qui reste le plus long, au point d'équilibre (milieu du trou, ou tiers s'il y en a deux). On prend le jour où le plus de profs sont là près de ce point ; une semaine d'écart « coûte » 0,5 prof (`POIDS_EQUILIBRE`) ;
  - une section qui n'a plus cours 3 semaines après début janvier (Educ 2) n'a pas de CET de suivi ;
  - au plus 2 CET de suivi par section (`MAX_SUIVI`). S'il n'y a de la place que pour un, il n'y en a qu'un ; s'il n'y en a pour aucun, aucun (la raison est affichée) ;
  - un trou sans aucun jour possible est écarté, et le CET de suivi va dans un autre trou. Après les vacances de Pâques, il n'y a presque plus de cours à midi (stages, examens) ;
  - la page montre, par section, la frise des réunions avec les semaines entre elles.
- CESS (Directeur, 07 et 08/12/2026) : CESS 2 et CESS 1 Soir ont aussi des CET de suivi (`SECTIONS_SUIVI`). Pas CESS 1 (fini en janvier), ni TBJ2, ni CESI : c'est normal. Dans l'Horaire, CESS 1 et CESS 2 forment une seule section « CESS 1 & 2 » : l'équipe de CESS 2 est tirée des séances des groupes « -3-A » (et des 2e sessions à code court à partir du 08/02/2027). CESS 1 Soir n'a qu'un CET de suivi : le soir, il n'y a qu'un prof par soirée.
- Heure d'un CET de suivi fixée par le Directeur : clé `heure` ("HH:MM") dans la liste `suivi_eleves`, sinon 12h30. Durée toujours 45 minutes. Clé `retenu_le` : date de la décision, affichée sur la page.
- CET de suivi retenus par le Directeur (04/12/2026) : ils sont dans `decisions_directeur.json`, liste `suivi_eleves`. Le script ne les déplace plus : il vérifie seulement qui est là à 12h30. Si l'Horaire change et que le calcul proposerait un autre jour, la page le signale, mais la date retenue est gardée. On ne change une date retenue que sur demande du Directeur.
- Heure des CET d'UE (Directeur, 04/12/2026 : « 8h15, les cours n'ont même pas commencé ; un 12h45 c'est très bien ») :
  - jamais avant 8h45 (`DEBUT_COURS`) ;
  - à présence égale, 12h45 passe en premier (`HEURE_MIDI_CET`) ;
  - un CET d'UE ne chevauche jamais un CET de suivi retenu où l'un de ses profs est convoqué. Son heure est alors recalculée, souvent juste après, à 13h15. Le script affiche « CET d'UE déplacé… ».
  - si aucun prof du CET n'a cours ce jour-là (aucune heure trouvée), le CET se tient à 11h00 - 11h30 (`HEURE_SANS_COURS`, Directeur 04/12/2026). Plus de « à préciser » sur la feuille.
  - Les dates des CET d'UE ne changent pas.
  - Heure fixée par le Directeur : clé `heure` ("HH:MM") dans `decisions_directeur.json`. Le script la garde telle quelle, sans la recalculer ni la déplacer. Un CET le jour même de la 2e session est accepté si cette heure vient après l'épreuve.
- TBJ1A (Directeur, 04/12/2026) : IDAC a son CET le 17/02 à 12h30, avant le début de TTX (18/02). BCAS est traitée pendant le CET de suivi des élèves de TBJ1A du mercredi 12/05 (12h30 - 13h15), après sa 2e session du 10/05 : clé `avec_suivi`. Une seule ligne sur la feuille, « Suivi des élèves (toute la section) et Bases de communication… (BCAS) ». Le CET de BCAS ne compte pas comme une autre réunion pour M. Lloreda. Le CET du 30/06 reste pour toutes les autres UE (clé `sauf`). Sur la feuille, il devient « Toutes les autres UE de la section ».
- Feuille du personnel (demandes du Directeur, 04/12/2026) :
  - Colonne « UE concernées » : pour chaque CET d'UE, le vrai nom de chaque UE suivi de son code court, par exemple « Découverte du métier (EDDM) et approche méthodologique 1 (EAM1) ». Le préfixe « Educateur : » ou « Auxiliaire de l'enfance : » est retiré. Un CET commun garde la mention « commun avec … ».
  - Pour un CET unique de section : « Toutes les UE de la section ».
  - Les CET de suivi figurent à 12h30 : « Suivi des élèves (toute la section) ».
  - Pas de texte en bas de page (retiré à la demande du Directeur, 04/12/2026).
  - Pas d'épreuves intégrées sur cette feuille, ni dans son sous-titre (« Calendrier par section ») : le Directeur envoie à part la fiche des épreuves intégrées (04/12/2026). La feuille tient aujourd'hui sur une page A4. Deux pages sont acceptées, à condition qu'aucune section ne soit coupée. Vérifier en imprimant en PDF après chaque changement.
- Fiche des épreuves intégrées pour les professeurs (Directeur, 04/12/2026) : pas de sous-titre sous le titre, et pas de ligne « Délibération ».
  - L'intitulé de la ligne est « UE déterminantes », avec en dessous, en petit, « membres potentiels du jury ». Pas d'encadré explicatif : le Directeur ne veut que cette précision. Le fait que le jury délibère le jour de l'épreuve reste noté dans `decisions_directeur.json`, mais n'est plus affiché.
- Un CET de suivi est une réunion à part : ce n'est pas un CET d'UE, et on ne le rattache jamais à un CET d'UE. Une section sans cours dans la fenêtre (Educ 2) n'a pas de CET de suivi.
- Les CET d'UE sont réglés avec le Directeur (dates et heures, `decisions_directeur.json`). Quand on travaille sur les CET de suivi, on ne les revoit pas et on ne les signale pas. Ils servent seulement à éviter qu'un prof soit convoqué à deux réunions à la même heure.
- Profs d'un CET de suivi : ceux qui donnent cours à la section dans les 21 jours autour, plus les superviseurs de stage encodés dans l'Horaire. Les libellés « 2ème session » et « à désigner » ne comptent pas. Jours écartés : congé, examen ou 2e session, moins de 5 jours ouvrables d'un CET du Directeur. Un jour sans cours pour la section (stage) reste possible, avec une remarque. Un CET de suivi commun (AUXI 4 + AUXI BF, Educ 1A + Educ BF) n'est proposé que s'il réunit une part des profs au moins égale à la moins bonne des deux réunions séparées.
- Heure des CET de suivi (décision du Directeur, 03/12/2026) : toujours 12h30 - 13h15, pendant la pause de midi, pour ne pas perdre d'heures de cours (`HEURE_FIXE`, `DUREE_SUIVI` dans le script). Un prof compte comme présent s'il a cours le matin jusqu'à 12h30 ou l'après-midi dès 13h15 (à 75 minutes près), sans être en cours entre 12h30 et 13h15. Les CET d'UE gardent leur heure calculée.
- « Ce qui bloque », dans la partie CET de suivi, en tête de page. Bloque : prof en cours ou absent, prof déjà convoqué à une autre réunion à la même heure, moins de la moitié des profs à l'IFC à midi. Solutions testées : un CET de suivi commun avec la section sœur, un jour plus tôt (jusqu'à 5 semaines avant les vacances), un jour à moins de 5 jours ouvrables d'un CET d'UE (à décider par le Directeur). À prévenir : des profs doivent venir exprès.
- Les CET de suivi sont placés l'un après l'autre : un prof déjà convoqué à un CET d'UE ou à un autre CET de suivi à la même heure n'est pas compté libre.
- Page : colonne « Ma proposition » toujours à côté de la date du secrétariat. Sections dans l'ordre AUXI 4, AUXI BF, Educ 1A, Educ BF, Educ 2, puis les autres.

## Sources : lecture seule, toujours

- Ne jamais modifier GIPS (`\\rx17svapp02.ixelles.lan\Data_Gips\ec262027.mdb`, = W:), l'Horaire (`T:\Ecole_IFC\02. Horaire\Prive\donnees.js`) ni l'Excel du secrétariat (`T:\Ecole_IFC_Direction\Horaire CET 2026-2027.xlsx`).
- Ne pas modifier non plus le tableau des épreuves intégrées (`T:\Ecole_IFC_Direction\Horaires des épreuves intégrées 2026 - 2027.xlsx`). Pour les épreuves, ce tableau fait foi : le script signale les écarts avec l'Horaire sans corriger. Une date dont le jour ne correspond pas à sa colonne (lundi à vendredi) est affichée « à confirmer ». Une date corrigée par le Directeur mais pas encore dans le tableau va dans `corrections_ei` de `decisions_directeur.json`. La clé `en` peut être une date ou une liste de dates (un jour du tableau remplacé par plusieurs) ; une date du Directeur n'est pas contrôlée par rapport à la colonne du jour.
- GIPS est lu sur une copie temporaire, ouverte en `Mode=Read`, puis supprimée.
- Ne pas lancer `Actualiser GIPS.bat` d'IFC Campus pour ce projet : il réécrit les sorties des applis.
- L'Horaire fait foi pour les dates. Les Excel d'horaire d'Aland ne servent pas (pas à jour).

## Travail

- Le livrable est `CET 2026-2027.html` à la racine du dossier. Il est régénéré par le script : ne pas le corriger à la main.
- Toute règle nouvelle va dans `Donnees\scripts\analyser_cet.py` et dans ce fichier.
- Le dossier est sur le partage Direction : le secrétariat n'y a pas accès.
