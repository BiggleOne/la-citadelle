# Contexte - CET 2026-2027

## Origine (03/12/2026)

Le secrétariat a proposé des dates de CET dans `T:\Ecole_IFC_Direction\Horaire CET 2026-2027.xlsx` (onglet « Date CET », colonne S « Dispo CET UE », colonnes T et U « Dispo CET Suivi élèves »). Le Directeur a constaté des dates impossibles : Educ 1 BF, CET le 14 ou 15/12/2026 alors que la 2e session a lieu les 17 et 18/12/2026.

## Constat de l'analyse du 03/12/2026

- 60 dates du secrétariat sur 90 tombent trop tôt. Pour 51 d'entre elles, la date est entre le dernier cours et la 2e session : le CET a été calé sur la 1re session au lieu de la 2e.
- 9 dates conformes, 1 tardive (CESS 4SBC-1-A), 20 sans date ou illisibles (dont « 21/02/2027 », un dimanche).
- 58 CET proposés pour les sections qualifiantes, dont 26 provisoires (2e session pas encore encodée dans l'Horaire, surtout stages et épreuves intégrées).
- « Educ. 1 B » figure dans l'Excel mais n'existe ni dans l'Horaire ni dans GIPS (lignes vides).
- TBJ1A : une 2e session 4TAOB est encodée le 08/01/2027, avant le début des cours de l'UE (09/03/2027). À vérifier dans l'Horaire.

## Décisions du Directeur (03/12/2026)

- Pas de 2e session encodée : proposer une date provisoire.
- Regrouper par section les UE dont les fenêtres se recoupent.
- Fenêtre : 5 jours ouvrables après la 2e session.
- Livrable rangé sur le partage Direction, dossier `07 - CET 2026-2027`.
- Aucune modification de GIPS, de l'Horaire ni de l'Excel : seuls les fichiers de ce dossier sont créés.

- Le Directeur veut aussi mes propres propositions de CET de suivi (pas seulement le contrôle de celles du secrétariat) et un classement par section : AUXI 4, AUXI BF, Educ 1A, Educ BF, Educ 2, puis les autres. Fait le 03/12/2026. Première version archivée dans `_archives\2026-12-03_ajout-mes-propositions-suivi\`.

- Le Directeur a fixé ses propres dates de CET le 03/12/2026. Elles sont dans `Donnees\data\decisions_directeur.json` (AUXI 4 et AUXI BF ensemble les 15/04 et 25/06 ; un seul CET de fin d'année pour TBJ1A le 30/06, TBJ2 le 22/01, CESS 1 le 26/01, CESS 2 le 18/06, CESS Soir le 23/06).
- UE non citées par le Directeur : pas de CET. Le professeur (un seul cours, un seul prof) vient voir le Directeur une fois l'UE terminée, pour faire le point et transmettre les informations utiles au suivi des élèves. Récapitulatif à imprimer : `Récapitulatif CET par UE 2026-2027.html`.

- Feuille A4 pour le personnel (03/12/2026) : `Calendrier CET 2026-2027 - personnel.html`, seulement les sections, dates et heures des CET, plus une ligne sur l'entretien pour les UE sans CET. Générée par le même script.

- Épreuves intégrées (03/12/2026) : le script lit le tableau `Horaires des épreuves intégrées 2026 - 2027.xlsx` (onglet Feuil1 : 1re session en F-J, 2e session en L-P, matin et après-midi, colonne Q = profs des UE déterminantes, colonne R = jury extérieur, encore vide). Les épreuves sont ajoutées à la feuille du personnel, et une fiche pour les professeurs est générée : `Épreuves intégrées 2026-2027 - professeurs.html`.
- Points du tableau réglés par le Directeur le 03/12/2026 :
  - V.H. = Vahiné, M.L. = Miguel Lloreda (`initiales_ei` dans `decisions_directeur.json`, noms affichés en clair sur la fiche).
  - AUXI OLD 4 et AUXI OLD BF : épreuves prévues pour l'année prochaine, leur absence de l'Horaire est normale.
  - AUXI OLD 4 (4AEEI-1-A) : la 2e session est le mardi 26/10/2027. Le tableau Excel indique encore 26/10/2026 : la correction est appliquée par `corrections_ei` dans `decisions_directeur.json` (à retirer une fois le tableau corrigé).
  - CESS Soir : dates du 28 au 30/06/2027 corrigées par le Directeur dans l'Horaire.
  - Educ 2, vendredi 05/02 au matin : Miguel Lloreda commence avec Plateau N. et termine avec Paris N. C'est normal.
- L'Horaire n'encode en général que la préparation des épreuves, pas les jours de défense. Le script ne signale un écart que si l'Horaire a une séance après le dernier jour du tableau.

- CET de suivi (03/12/2026) :
  - Première demande : une date par semaine du secrétariat, à une semaine près (archive `_archives\2026-12-03_suivi-trois-semaines\`).
  - Le Directeur a ensuite changé de règle : aucun CET de suivi avant janvier, puis un avant les vacances de carnaval (22/02/2027) et un avant les vacances de Pâques (vacances de printemps, 26/04/2027), pour chaque section, TBJ1A comprise (« TB1 » dans sa demande). L'ancienne version est archivée dans `_archives\2026-12-03_suivi-avant-vacances\`.
  - Tableau « CET de suivi des élèves : avant carnaval et avant Pâques », sous le calendrier du Directeur. Ce sont des propositions tant que le Directeur ne les a pas retenues. Elles ne sont pas encore sur la feuille du personnel.
  - Educ 2 n'a plus cours après janvier : pas de CET de suivi. Les superviseurs de stage ne sont presque jamais encodés dans l'Horaire (seule exception : PARIS N. pour Educ BF).
- CET de suivi à 12h30 (Directeur, 03/12/2026), pour ne pas perdre d'heures de cours. Erreur corrigée le même jour : j'avais d'abord appliqué 12h30 à tous les CET et revu les CET d'UE. Le Directeur a précisé que les CET de suivi et les CET d'UE ne sont pas la même chose, et qu'il ne travaille que sur le suivi. Les CET d'UE et la feuille du personnel sont revenus à l'identique.
- Le Directeur a précisé l'idée le 03/12/2026 : se voir deux fois sur les six mois qui restent, à intervalles réguliers. Un CET d'UE compte déjà comme une réunion de l'équipe. Exemple qu'il a donné : Educ BF se voit déjà le 12/02, donc le CET de suivi passe quelques semaines après carnaval.
- Première proposition (un seul CET de suivi pour la plupart des sections) refusée par le Directeur : « j'aurais préféré au moins deux de suivi sur le reste du temps ». Les écarts sont donc réduits quand il le faut. Proposition du 03/12/2026, à valider :
  - AUXI 4 : 04/02 et 01/04 (2 semaines d'écart avec un CET d'UE) ;
  - AUXI BF : 08/02 et 23/03 (4 semaines entre les deux) ;
  - Educ 1A : 19/03 et 22/04 (2 semaines d'écart avec un CET d'UE) ;
  - Educ BF : 12/03 et 16/04 (2 semaines d'écart avec un CET d'UE) ;
  - TBJ1A : 10/03 et 12/05 (écarts normaux) ;
  - Educ 2 : aucun, la section est terminée.
  - Tous à 12h30. Aucun ne bloque : les 10 sont à prévenir, parce que 1 à 3 profs doivent venir exprès (GANDAR et PLATEAU le plus souvent).
  - Version archivée dans `_archives\2026-12-03_suivi-deux-paliers\`.
- Le Directeur a refusé les écarts de 2 semaines : « deux semaines entre deux CET, c'est pas utile ». Nouvelle règle : compter les semaines d'école entre les réunions de chaque section, ajouter un CET de suivi seulement là où il reste au moins 3 semaines de chaque côté, au point d'équilibre. « Si on en fait qu'un, ben qu'un. » Proposition du 03/12/2026, à valider :
  - AUXI 4 : aucun. L'équipe se voit déjà aux CET d'UE, jamais plus de 7 semaines d'école sans réunion. Le seul long trou, du 10/05 au 25/06, tombe pendant les stages : personne à midi ;
  - AUXI BF : 08/02 et 16/03 ;
  - Educ 1A : 30/03 et 22/04 ;
  - Educ BF : 24/03 et 21/04 ;
  - TBJ1A : 10/03 et 12/05 ;
  - Educ 2 : aucun, plus de cours après le 07/01.
  - Tous à 12h30, à 3 semaines au moins de toute autre réunion. Aucun ne bloque : les 8 sont à prévenir.
  - Avec 4 semaines minimum au lieu de 3 (essai `ECART_MIN=20`) : Educ 1A et Educ BF n'en auraient plus qu'un (15/04 et 12/04).
  - Version archivée dans `_archives\2026-12-03_suivi-equilibre-tous-cet-ue\`.
- Remarque du Directeur : un CET de suivi concerne tous les profs de la section, un CET d'UE seulement ceux de l'UE. Les données le confirment : la plupart des CET d'UE ne réunissent que 1 à 3 profs de la section.
  - Exemple : Educ BF le 12/02, 0 prof de cours sur 6 (seul Paris, superviseur de stage, est convoqué) ;
  - AUXI 4 : seul le 19/02 réunit l'équipe (5/7) ;
  - AUXI BF : seul le 29/06 la réunit (4/5) ;
  - Educ 1A : seul le 03/06 (6/7) ;
  - Educ BF : le 05/01 et le 03/06 ;
  - TBJ1A : le 30/06.
- Règle retenue : un CET d'UE ne compte comme réunion de l'équipe que s'il en réunit au moins la moitié, et le CET de suivi convoque toute l'équipe. **Validé par le Directeur le 04/12/2026** (« ok pour moi, vas-y ») :
  - AUXI 4 : 28/01 et 08/04 (4/7 aux deux) ;
  - AUXI BF : 08/03 et 22/04 (3/5) ;
  - Educ 1A : 12/03 (5/7) et 15/04 (6/7) ;
  - Educ BF : 10/03 (4/6) et 12/04 (5/6) ;
  - TBJ1A : 24/03 et 12/05 (4/7) ;
  - Educ 2 : aucun.
  - Tous à 12h30. Aucun ne bloque.
- 04/12/2026 :
  - Les 10 CET de suivi sont enregistrés dans `decisions_directeur.json` (liste `suivi_eleves`) et ajoutés à la feuille du personnel, avec la mention « suivi des élèves (toute la section) ».
  - La feuille a été resserrée pour tenir sur une page A4.
  - Les CET d'UE de la feuille sont inchangés.
  - Archive d'avant l'ajout : `_archives\2026-12-04_ajout-cet-suivi\`.
- 04/12/2026, feuille du personnel :
  - Le Directeur veut le nom des UE dans les remarques, par exemple « le 08/01 en Educ 1A, c'est pour EDDM et EAM1 ». C'est fait : nouvelle colonne « UE concernées ».
  - Il accepte que la feuille fasse deux pages A4. Page 1 : CET, en taille confortable. Page 2 : épreuves intégrées.
  - Archive d'avant ce changement : `_archives\2026-12-04_noms-ue-feuille\`.
- 04/12/2026, heures des CET d'UE : le Directeur ne veut plus de CET à 8h15.
  - Les 6 CET à 8h15 passent à 12h45, avec les mêmes profs présents : AUXI 4 le 19/01, AUXI BF le 11/01, Educ BF le 12/02, Educ 2 le 07/01, et le CET commun AUXI 4 + AUXI BF du 15/04.
  - Ce dernier, où seul Gandar Ch. est convoqué, chevauchait le CET de suivi Educ 1A (12h30 - 13h15, Gandar convoqué) : il passe à 13h15, juste après.
  - Archive : `_archives\2026-12-04_cet-pas-a-8h15\`.
- 04/12/2026 : quand aucun prof du CET n'a cours ce jour-là, le CET se tient à 11h (Directeur).
  - Cinq lignes de la feuille passent de « à préciser » à 11h00 : AUXI 4 et AUXI BF le 25/06 (CET commun), AUXI BF le 29/06, Educ 1A et Educ BF le 30/06.
  - Vérifié : aucun des profs convoqués n'a cours ces jours-là dans l'Horaire.
  - Archive : `_archives\2026-12-04_cet-11h-sans-cours\`.
- 04/12/2026, allègement des fiches à la demande du Directeur :
  - Fiche des épreuves intégrées : retrait du sous-titre « Par ordre chronologique · en vert, le professeur de l'épreuve » et des lignes « Délibération ».
  - Feuille des CET : retrait de « de janvier à juin 2027 · épreuves intégrées », du tableau des épreuves intégrées (le Directeur envoie la fiche à part) et du texte de bas de page (« Calendrier arrêté par la Direction… »). La feuille tient sur une page.
  - Archives : `_archives\2026-12-04_fiche-ei-allegee\` et `_archives\2026-12-04_feuille-cet-sans-ei\`.
  - Fiche des épreuves intégrées : l'intitulé « UE déterminantes » reçoit la précision « membres potentiels du jury », pour que les profs prévoient les dates. Un premier essai (« Membres du jury » plus un encadré) ne correspondait pas à la demande. Archives : `_archives\2026-12-04_fiche-ei-jury\` (avant) et `_archives\2026-12-04_fiche-ei-encadre-jury\` (essai).
  - TBJ1A : IDAC (M. Ndjomo) finit le 12/02 (2e session) et TTX commence le 18/02. BCAS (M. Lloreda) finit le 10/05 (2e session) et ICDA commence le 11/05. Le seul CET du 30/06 venait trop tard pour ces deux UE. Décision : CET d'IDAC le mer. 17/02 à 12h30 (M. Ndjomo a cours jusqu'à 12h30) et BCAS traitée pendant le CET de suivi de TBJ1A du mer. 12/05 (12h30 - 13h15), « plus simple » selon le Directeur. Essais écartés : 10/05 à 17h05, puis 13/05 à 12h45 (archives `_archives\2026-12-04_cet-bcas-13-mai\` et `_archives\2026-12-04_cet-bcas-avec-suivi\`). Le 30/06 reste pour toutes les autres UE. Archive : `_archives\2026-12-04_cet-idac-bcas\`.
  - À signaler : dans l'Horaire, les séances de 2e session d'IDAC et de BCAS sont encodées sous un code court (« 4BCAS »), sans le « -1-A ».
  - Le Directeur a aussi demandé de retirer « Expériences des adultes et professionnalités des formateurs ». Ce texte n'existe dans aucun fichier du dossier, ni dans l'Horaire, ni dans les Excel de `T:\Ecole_IFC_Direction`. Question posée : où le voit-il ?
  - Pourquoi le suivi TBJ1A reste le 12/05 et pas le 13/05 : 4 profs de l'équipe sur 7 sont sur place à midi le 12, contre 3 le 13. Le Directeur garde le 12/05.
  - Mails rédigés dans la conversation (pas de fichier), à envoyer par le Directeur : un au personnel, avec la feuille des CET et la fiche des épreuves intégrées en pièces jointes ; un à M. Ndjomo et M. Lloreda pour les CET d'IDAC et de BCAS.
- 07/12/2026 : le Directeur demande des CET de suivi pour CESS 2 et CESS 1 Soir (pas pour CESS 1, fini en janvier ; TBJ2 et CESI n'en ont pas, c'est normal). Proposition faite le jour même, avec les règles des autres sections.
- 08/12/2026, retenus par le Directeur et ajoutés à `decisions_directeur.json` et à la feuille du personnel :
  - CESS 2 : mardi 30/03 à 12h30 (4 profs sur 7 sur place) et jeudi 13/05 à **12h15** (heure choisie par le Directeur) ;
  - CESS 1 Soir : mardi 06/04 à 12h30 (4 sur 7). Un seul : le soir, un seul prof par soirée, et la moitié de l'équipe n'est là à midi que les mardis à partir de fin mars.
  - Point signalé au Directeur : le 13/05 à 12h15, Ouamar et Pirlot sont encore en cours (jusqu'à 12h30) ; il ne reste que 2 profs sur 7 libres, contre 4 sur 7 à 12h30. La page le marque « bloque ». Réponse attendue.
  - Pour garder la feuille sur une page A4 avec les 3 lignes en plus, l'espacement des lignes du tableau est passé de 2 à 1 px.
  - Archive d'avant ce changement : `_archives\2026-12-08_suivi-cess\`.
- 08/12/2026, épreuve AUXI OLD BF (4AEEI-2-A) : le tableau des épreuves, modifié le 07/12 à 14h58, ne donne plus que le jeudi 16/09/2027 pour la 1re session. Le Directeur garde les jeudi 23 et vendredi 24/09/2027, et le lundi 25/10/2027 pour la 2e session. Correction appliquée par `corrections_ei` (à retirer quand le tableau sera corrigé). Archive : `_archives\2026-12-08_ei-auxi-old-bf\`.
- 08/12/2026 : texte pour Outlook refait dans la conversation (34 CET avec les convoqués dans la description, 29 jours d'épreuves intégrées).
- 19/12/2026, tableau Excel `Points et CET par section 2026-2027.xlsx` (18 onglets : Accueil + 17 sections, 132 UE) :
  - Épreuves intégrées : les points sont remis le **jour même** de la dernière date d'épreuve (et non J+3 ouvrables). Les 8 lignes d'épreuves intégrées (`Educ 2`, `TBJ 2`, `CESS 1`, `CESS 2`, `CESS soir`) sont alignées sur les dernières dates de `Épreuves intégrées 2026-2027 - professeurs.html`, y compris `CESS soir` ligne 7 (`4EICL-1-A`) passée au 30/06/2027.
  - Onglet `Accueil` allégé : retrait des 3 lignes superflues (`CET = ...`, `Jury = ...`, `Les points peuvent être remis avant la date limite.`), conservation uniquement de `Entretien = pas de CET, le professeur voit le Directeur.` et `Dates au 19 décembre 2026.`.
  - Archives : `_archives\2026-12-19_points-ei-jour-meme\`, `_archives\2026-12-19_cess-soir-ei-30-juin\`, `_archives\2026-12-19_accueil-allege\`.
- 19/12/2026, page interactive `CET - Remise des notes - EI.html` (destinée à être diffusée sur Microsoft Teams) :
  - Part de la mise en page épurée fidèle à l'Excel (`#E6F2F1`, `#FAF5EA`, Expletus Sans / Montserrat).
  - Ajouts : affichage des CET de suivi des élèves (par section et par prof), vue et rappel des épreuves intégrées (avec mention `Titulaire` ou `Jury potentiel`), intitulés d'UE allégés (`u.title`, libellé GIPS en infobulle), fiches empilées sous 680 px pour smartphone.
  - Compatibilité Microsoft Teams / SharePoint : remplacement de tous les `<a href="#...">` par des `<button data-route="...">` pilotés en JavaScript (l'aperçu Teams neutralisant les liens `#hash`).
  - Détail des cours par professeur ajouté sur les **19 UE multi-cours** (croisement `donnees.js` de l'Horaire + `gips_cet.json`) : chaque prof voit exactement les cours qu'il doit coter dans l'UE, et chaque section affiche la répartition `Cours — Professeur`.
  - Note : `Donnees\scripts\generer_portail_points_cet.py` a été créé lors des essais précédents (V1/V2 archivées dans `_archives\2026-12-19_portail-v1-ixelles\`) ; à aligner sur `CET - Remise des notes - EI.html` ou à archiver si inutile.
  - Archives : `_archives\2026-12-19_cet-remise-notes-v1\`, `_archives\2026-12-19_cet-remise-notes-v2-hash\`, `_archives\2026-12-19_cet-remise-notes-v3-sans-cours\`.
- À faire :
  - re-déposer la dernière version de `CET - Remise des notes - EI.html` sur Teams et confirmer que les clics fonctionnent dans l'aperçu Teams ;
  - compléter le professeur manquant en `Actiris informatique` ligne 4 (`Tableur - niveau élémentaire`, 1re série) dans l'Excel et le HTML ;
  - décider si les dates de 2e session des épreuves intégrées (`09/03`, `10/03`, `11/03`, `07/09`) doivent figurer dans l'Excel ;
  - aligner `Donnees\scripts\generer_portail_points_cet.py` sur `CET - Remise des notes - EI.html` (ou l'archiver) ;
  - signaler au secrétariat l'erreur de date d'AUXI OLD BF dans le tableau des épreuves (16/09 au lieu des 23 et 24/09) ;
  - réponse du Directeur : garder 12h15 le 13/05 pour CESS 2, ou revenir à 12h30 ;
  - ajouter les 3 CET de suivi CESS dans Outlook (lignes données dans la conversation du 08/12) ;
  - prévenir les profs qui doivent venir exprès (liste « À prévenir » en tête de `CET 2026-2027.html`). Gandar Ch. est concerné 5 fois ;
  - réponse du Directeur attendue : où voit-il « Expériences des adultes et professionnalités des formateurs » ?
  - export PDF des deux fiches pour le mail au personnel : proposé, pas encore demandé ;
  - signaler au secrétariat le code court des 2e sessions d'IDAC et de BCAS dans l'Horaire.

## Points réglés avec le Directeur (03/12/2026)

1. Educ 1A, 4EAC1 : la 2e session de Déontologie du 21/06 était une erreur d'encodage (elle concerne les AUXI 4). Le Directeur l'a corrigée dans l'Horaire. Le CET du 19/02 est maintenu.
2. Épreuves intégrées après le CET de fin d'année (TBJ2 4EITB ; CESS 1, CESS 2 et CESS Soir 4EISS et 4EICL) : dates de CET maintenues. L'épreuve est délibérée à part par son jury, le jour de l'épreuve (`ei_a_part` dans le fichier des décisions).
3. Educ 1A 4EAC2 et 4EAM2 : CET commun avec Educ BF le jeudi 03/06/2027 à 12h45. Le CET Educ BF du 28/05 est déplacé au 03/06.
4. Educ 2 4EISE : délibération par le jury de l'épreuve intégrée, le jour de l'épreuve. AUXI BF 4AEDM-2 et 4AESO-2, Educ BF 4EDDM-2 : non organisées cette année, retirées du récapitulatif.

Reste une remarque mineure : TBJ1A 4III (terminée en octobre) n'a pas de 2e session encodée ; le CET du 30/06 reste valable.

- Horaire du 03/12 à 10h26 : une 2e session Educ 1A du 05/01 (après-midi) est encodée sous un cours sans code nommé « EAM1 ». Le script la rattache à 4EAM1 par son nom.

## Points d'attention

- Les CET en juillet et août (stages en centre de vacances) sont marqués « en été » : présence des profs à vérifier.
- Certaines UE ont des dates GIPS très différentes de l'Horaire (liste dans la page). L'Horaire a été retenu.
- Quand le secrétariat encode de nouvelles 2e sessions, relancer les deux scripts : les CET provisoires deviennent définitifs.
