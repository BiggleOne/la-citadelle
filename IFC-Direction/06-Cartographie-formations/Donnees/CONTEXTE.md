# Contexte - Cartographie des formations

## Demande (16/11/2026)

Le Directeur veut un outil de référence qui montre, section par section, l'architecture officielle des formations : Section > UE > Cours, périodes de cours et d'autonomie, totaux calculés à chaque niveau, prérequis en organigramme fléché. Travail progressif : une ou quelques sections à la fois.

## Décisions

- 16/11/2026 : grille officielle uniquement, pas l'organisation réelle de l'IFC. La comparaison viendra après.
- 16/11/2026 : stages et épreuves intégrées affichent les deux chiffres (périodes étudiant et encadrement professeur).
- 16/11/2026 : pas de conversion en heures.
- 16/11/2026 : dossier numéroté 06, car « 05. Organisation année scolaire suivante » existe déjà.
- 16/11/2026 : export en CSV (séparateur `;`, s'ouvre dans Excel). Un vrai .xlsx est possible plus tard si besoin.
- 16/11/2026 : refonte visuelle demandée (« plus visuel, innovant, pas forcément la DA Ixelles »). Concept retenu : plan de métro. Une section = une ligne colorée, une UE = une station dont la taille suit les périodes, les prérequis = les voies, l'épreuve intégrée = le terminus. L'accueil montre un « spectre » des volumes, la composition affiche des barres cours par cours, la fiche UE s'ouvre dans un tiroir avec l'itinéraire et la recherche se lance par Ctrl K. Première version archivée dans `_archives/2026-11-16_refonte-visuelle`.
- 16/11/2026 : après discussion sur l'usage quotidien, mode clair par défaut avec un bouton pour le sombre, animations seulement à la première ouverture, contraste renforcé, en-tête de section plus compact. Version sombre seule archivée dans `_archives/2026-11-16_theme-sombre-seul`.
- 16/11/2026 : ajout du numéro administratif IFC (ex. 446 pour Découverte du métier, 447 pour le stage d'observation). Il vient du catalogue Gips (161 UE) et non des dossiers. Il est affiché sur les stations, dans la fiche, la composition, le tableau et le CSV, et on peut chercher par numéro.
- 16/11/2026 : correction du plan demandée par le Directeur. Quand une UE exige plusieurs UE à la fois (Auxiliaire de l'enfance : stage d'observation ET une des bases méthodologiques), les voies se rejoignent en une correspondance « ET », d'où repart une ligne vers chaque UE concernée. Avant, 5 voies partaient de chaque prérequis, ce qui laissait croire qu'un seul suffisait.
- Constat : les UF 8 à 11 et les épreuves intégrées LDS de 1997 ont encore un n° admin dans le catalogue Gips 2026-2027 (173 à 177, 182). Elles semblent donc toujours en vigueur pour l'administration. L'atelier LSFB élémentaire (843207U11D1) n'est pas au catalogue de l'école.

## État au 16/11/2026 (pilote)

- **Auxiliaire de l'enfance** (985210S20D1, 2008) : complet. 12 UE dont 2 au choix, 21 cours. 1264 p. étudiant et 710 p. professeur, conformes au dossier. Organigramme vérifié sur l'image officielle.
- **Langue des signes** : trois générations de documents dans le dossier LDS.
  - LSFB UE1 à UE6 (2020, D2) : 96 p. + 24 p. d'autonomie chacune, enchaînement linéaire. Elles remplacent les UF1 à UF6 de 1997 (tableaux de concordance d200618).
  - Section « niveau approfondi » (843212S20D1, 1997) : UE3 à UE6 + UF8 à UF11 + EI = 962 / 970, conforme. UF8 à UF11 et les EI n'existent qu'en version 1997 dans le dossier : à vérifier.
  - Section « niveau moyen » : dossier de section absent. Composition déduite (UE1 à UE6 + EI UF7), à confirmer. Unités déterminantes inconnues.
  - Ateliers de conversation élémentaire (après UE2) et intermédiaire (après UE4), 2024, 32 + 8 p., hors section.

- **Technicien/Technicienne de bureau** (715501S20D3, 10/12/2024) : ajouté le 16/11/2026. 23 UE, dont la langue au choix (néerlandais, anglais ou allemand, UE1 puis UE2), et 24 cours. 1500 p. étudiant et 1340 p. professeur, conformes au dossier. Deux correspondances « ET » : techniques approfondies de secrétariat (accueil ET éléments de bureautique) et stage (initiation dactylo ET éléments de bureautique). Organigramme vérifié sur l'image officielle. Le catalogue de l'IFC n'a que le néerlandais. Source : sous-dossier `D3` (la racine du dossier contient la D2, remplacée).
- 16/11/2026 : le plan passe automatiquement à l'horizontal pour les sections larges (plus de 5 UE par niveau), à cause de Technicien de bureau (9 UE d'entrée).

- 16/11/2026 : correction de règle signalée par le Directeur. L'accès à l'épreuve intégrée demande toutes les autres UE de la section (RGE secondaire, art. 11), pas seulement les déterminantes. Le plan relie maintenant les UE finales et les UE seules à l'épreuve intégrée par une correspondance « ET ». Les déterminantes restent une mention : 2/3 du pourcentage final (art. 22).

- 16/11/2026 : le Directeur a relevé des intitulés inexacts. Corrigé : plus de noms abrégés sur le plan ni dans la composition (champ `court` supprimé), orthographe des dossiers rétablie (Eléments, Epreuve), intitulés des cours LSFB repris UE par UE, ateliers LSFB avec leur intitulé complet, cours de langue de Technicien de bureau avec l'intitulé commun du dossier.

- **Educateur** (983015S20D1, 11/07/2005) : ajouté le 16/11/2026 après validation du topo par le Directeur. 10 UE + épreuve intégrée, 32 cours. 1750 p. étudiant et 1114 p. professeur, conformes. Les 4 UE de départ (découverte du métier, approche conceptuelle 1, approche méthodologique 1, stage d'immersion), ensemble, ouvrent l'approche conceptuelle 2, l'approche méthodologique 2, l'approche conceptuelle 3 et le stage d'insertion. L'approche méthodologique 2 et le stage d'insertion ouvrent l'approche méthodologique 3 et le stage d'intégration. L'approche conceptuelle 3 n'exige pas l'approche conceptuelle 2, conformément au dossier. N° admin 570 à 580.
- 16/11/2026 : demande du Directeur : aucune voie sur du texte, aucune voie superposée. Moteur de plan réécrit (bandes, couloirs, voies orthogonales à angles arrondis, une file par voie distincte, passage libre pour les voies qui sautent un niveau). Vérifié en image sur les 6 lignes. Educateur : approche conceptuelle 3 affichée au niveau des UE « 3 » (champ `rang`), sans changer ses prérequis.

- **CESS et CESI** : ajoutés le 17/11/2026. CESS (041700S20D3, 22/03/2016) : 9 UE + EI, 720/680, conforme. CESS avec langue (041704S20D1, 17/06/2021) : mêmes UE + langue UE1/UE2 au choix (néerlandais, anglais, allemand ; dossier générique 2012 des langues) + EI propre, 960/920, conforme. Prérequis selon les dossiers d'UE : FG Expression ET FG Sciences humaines ouvrent les trois « Approches » (le schéma officiel ne dessine que l'Expression). Décision du Directeur : le CESI (les 3 UE de Formation générale) reste une ligne à part, car il sert aussi de titre d'accès à d'autres sections ; encadré automatique « Le CESI donne aussi accès à » (champ `sertDeTitre`).

- 17/11/2026 : à la demande du Directeur (« tout faire, on revérifie un par un à la fin »), cartographie des familles restantes sans topo préalable : BEPS, Suite Office, Connaissance en gestion, Alphabétisation, Langues (dossiers Anglais et Français), Interprétation en langue des signes. Dossiers scannés lus en image (PowerPoint, Outlook, introduction au français oral, 4 dossiers d'interprétation). Ajouts à la page : correspondance « OU », codes de langue génériques avec n° IFC par langue, mention « Dossier absent ».

- 17/11/2026 : avec 21 lignes, la barre latérale devenait illisible (remarque du Directeur). Remplacée par un panneau « ☰ Lignes » (touche L) qui range les lignes par famille en mosaïque, une rangée de « lignes sœurs » en tête de section, et un spectre regroupé par famille sur l'accueil. Les plans prennent toute la largeur.

- 19/11/2026 : objectif annoncé par le Directeur : mettre la cartographie sur le site de l'école pour les enseignants, avec accès aux dossiers pédagogiques. Recherche faite : Gips ne stocke aucun dossier ni lien ; à chaque ouverture il dépose le Word ou le PDF dans `W:\Dossiers Pédagogiques` (dossier incomplet, 48 fichiers le 19/11). Le site du CPEONS (cpeons.be/dossiers-pedagogiques, environ 13 000 fiches) donne une fiche par version de dossier, avec le fichier, les dates et les périodes. Décision du Directeur : la page renvoie vers la fiche CPEONS, et seul le numéro de fiche change quand le dossier change. Une vérification signale les nouvelles versions, à valider avant mise à jour.
- 19/11/2026 : test sur Educateur : 12 fiches sur 12 trouvées (section 513, UE 7364 à 7377), dates et périodes identiques à la cartographie. Lien affiché en tête de section et dans la fiche UE. Les autres familles affichent « lien pas encore relevé ». Ancienne page archivée dans `_archives/2026-11-19_liens-cpeons`.
- 19/11/2026 : Gips (table « TA Titres Fonctions UE ») connaît une version plus récente pour 4 UE de la cartographie : 750102U21D1 → D2 (18/08/2015), 730106U11D1 → D2 (08/01/2018), 754201U21D2 → D3, 754501U21D2 → D3. À vérifier, probablement des dossiers absents du T.
- 19/11/2026 : relevé CPEONS de toutes les familles : 98 fiches trouvées sur 107 codes. Absents du CPEONS : Technicien de bureau D3 (section et 6 UE ; le CPEONS n'a que la D2 du 15/03/2017, fiche 264) et les deux ateliers LSFB de 2024 (843207U11D1, 843214U21D1). Nouvelles versions au CPEONS : Introduction à l'informatique 750102U21D2 (18/08/2015) et Initiation à la langue en situation UF1 730106U11D2 (08/01/2018). Les D3 de 754201 et 754501 connues de Gips ne sont pas au CPEONS. Dates d'approbation différentes : Connaissances de gestion (27/05/2008 dans la carto, 27/08/2008 au CPEONS), PowerPoint convention (05/02/2000 contre 25/08/2003), stage d'interprétation (1999 contre 11/06/1999). Aucun écart de périodes. Les 31 UE et 2 sections de langue à code générique « 73XX » n'ont pas de lien : le CPEONS ne connaît que les codes par langue.
- 19/11/2026 : Gips contient aussi les acquis d'apprentissage (table « TA Acquis Apprentissages UE ») pour 61 des 100 UE de la cartographie. Piste pour la fiche UE, pas encore utilisée.

## À revérifier avec le Directeur (familles faites sans topo)

1. **BEPS** : 2 UE isolées (secourisme 30 p., réanimation nourrisson/enfant 10 p.). Pas de section.
2. **Suite Office** : introduction à l'informatique → EAO et tableur ; PowerPoint et Outlook sont des dossiers « convention » (W), avec des UE d'introduction « convention » absentes du dossier.
3. **Connaissances de gestion de base** : section d'une seule UE (160 p.), conforme ; pas de date d'approbation dans les dossiers (version « 27 mai 2008 »).
4. **Alphabétisation** : niveau 1 (2002) OU 1A puis 1B (2015) → niveau 2 → 3 → 4 ; remise à niveau phonétique et introduction au français oral à part. Groupe sans section.
5. **Langues** : dossiers génériques « XX ». Sections élémentaire (UF1-UF2) et intermédiaire (UF3-UF6 + UF7 épreuve, dossier absent) déduites des tableaux de concordance ; avancé UE8-UE9 ; ateliers UE1-6 (après l'UF4) et avancés (après l'UF6) ; « Langue en situation » UF1-4 ; « Initiation à la langue en situation » UF1-4 ; FLE UEDA → UEDB ; activation de l'oral (convention, sans code). L'IFC a au catalogue le néerlandais, l'anglais et le français.
6. **Interprétation en langue des signes belge** (supérieur, 1999) : compétences de base 360 p. (après CESS ET LSFB UF9) → techniques 330 p. ET stage 60 p. → épreuve intégrée 40 p. Pas de dossier de section, pas au catalogue IFC.

## Points ouverts

### À faire : liens CPEONS (décidé le 19/11/2026)

1. **Langues : fait le 20/11/2026.** Les 25 UE et 2 sections à code générique « 73XX » ont un bouton néerlandais et un bouton français (anglais écarté : plus enseigné). Page archivée avant changement dans `_archives/2026-11-20_liens-langues`. Le relevé a trouvé des versions plus récentes au CPEONS, à traiter comme le point 3 : Initiation à la langue en situation UF1 à UF4 (D2, 2018-2019), « Langue » en situation UF1 à UF4 (D2, 21/06/2018), atelier de conversation UE2 (D2, date non indiquée). Le CPEONS indique aussi la section « Langue - niveau élémentaire » (730110S10D2 et 730610S10D2) clôturée le 31/12/2019, ainsi que l'Initiation UF1 en français : à vérifier (section remplacée ?).
2. **Technicien de bureau D3** : la cartographie suit volontairement la D3, même si l'IFC organise encore des UE en D2 en 2026-2027 (ex. épreuve intégrée 715501U22D2, n° 528) : décision confirmée par le Directeur le 20/11/2026. Le CPEONS n'a que la D2 (fiche 264). Décider avec le Directeur : pas de lien, ou lien vers la D2 avec la mention « version précédente ». Même question pour les ateliers LSFB 2024.
3. **Nouvelles versions** : Introduction à l'informatique D2 (2015) et Initiation à la langue en situation UF1 D2 (2018). Topo puis mise à jour de ces UE.
4. **Dates d'approbation** à revérifier dans les dossiers : Connaissances de gestion, PowerPoint convention, stage d'interprétation.

5. **UE organisées en 2026-2027** (liste du Directeur, 87 UE, comparées par n° administratif le 20/11/2026) : 77 présentes avec le même code, 8 via un dossier générique « XX » (français UF1 à UF6, ateliers de conversation avancés UE1 et UE2), 2 avec une autre version : épreuve intégrée Technicien de bureau (D2 organisée, D3 cartographiée, voulu) et Initiation à la langue néerlandaise en situation UF3 (730108U11D2 organisée, la cartographie a la D1 générique 73XX08U11D1 : à mettre à jour, le PDF D2 est à la racine des Dossiers pédagogiques). Le n° 568 (4LSAC, « LSFB UE1 » dans la liste) est en fait l'atelier de conversation LSFB de niveau intermédiaire (843214U21D1). Langues enseignées : néerlandais et français ; plus d'anglais en pratique.

### En pause : fonctions des cours (étude du 20/11/2026)

Demande du Directeur : noter pour chaque cours la ou les fonctions correspondantes. Étude faite, rien n'a été modifié, mis en pause par le Directeur le 20/11/2026.

- **Gips** (ec262027.mdb, table « T Classes Cours », colonne « Fonctions-CC ») note une fonction par cours et par UE. Croisé avec la cartographie : 168 cours sur 202 retrouvés sans hésitation (même intitulé, mêmes périodes).
- **Excel « Fonctions des cours IFC déidératas.xlsx »** (racine du projet, copie identique dans `T:\Ecole_IFC_Direction`) : seul l'onglet Auxiliaire / Educateur a une colonne « Fonction », parfois avec plusieurs fonctions par cours. Il contient les noms des professeurs : ne rien en reprendre sur la page.
- **Langues « XX »** : la fonction dépend de la langue (néerlandais : CG Néerlandais DI en élémentaire, DS ensuite ; français : CG Français langue étrangère (FLE) ou CG Français). À afficher par langue, comme les boutons de dossier.
- **Sans fonction (34 cours, 20 UE)** : Initiation à la langue en situation et « Langue » en situation (Gips a la D2, la carto la D1), interprétation LSFB (4 UE), atelier LSFB élémentaire, activation de l'oral (hors catalogue Gips), anglais et allemand Technicien de bureau (non organisés).
- **Incohérences de Gips à trancher** : même cours, fonction différente selon l'UE (« Communication » 985213 / 985214, « Ethique » 983021 / 983024, « Méthodologie de l'action éducative » 983021 / 983018 et 983024) ; FLE : UF1, UF3, UF4 en « Français langue étrangère (FLE) » mais UF2, UF5, UF6 et ateliers avancés en « Français » ; « ACCROCHES EPT » sur de vrais cours (Auxiliaire de l'enfance : découverte du métier, atelier LSFB intermédiaire) ; CFG Français (033203) en CT Communication DS ; UF7 langue sans fonction.
- **Proposition faite** : fonction par cours dans la fiche UE (composition), colonne dans le tableau des cours et le CSV, source indiquée (« fonction encodée dans Gips »), incohérences visibles.
- **Questions en attente du Directeur** : (1) Gips, une fonction par cours, ou plusieurs comme dans l'Excel ? (2) incohérences tranchées cours par cours, ou affichées telles quelles avec une alerte ? (3) accepter une deuxième donnée de l'école après le n° administratif ? (4) ranger l'Excel dans `Donnees/sources` ?

### Autres points ouverts

- LSFB UE7 à UE12 : le Directeur parle des « UE 1 à 12 ». Le dossier ne contient que les UE1 à UE6 récentes et les UF7 à UF12 de 1997 (UF7 et UF12 sont des épreuves intégrées). Vérifier s'il existe des dossiers récents (D2) pour la suite.
- Interprétation en langue des signes belge (supérieur de type court, 1999) : 4 PDF scannés (compétences de base, compétences techniques, stage, EI). Pas encore traité, et il n'y a pas de dossier de section.
- Fichier verrouillé `~$S_  Section Niveau Approfondi.doc` dans LDS le 16/11 : quelqu'un avait le fichier ouvert. Lecture seule, sans impact.

## Familles restantes

Aucune : toutes les familles du dossier « Dossiers pédagogiques » sont cartographiées (le sous-dossier « Archives » n'est pas cartographié). Le dossier `Archives` des dossiers pédagogiques n'est pas à cartographier, sauf demande.
