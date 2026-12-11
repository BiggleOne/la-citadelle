# Contexte - App IFC

Ce document sépare ce qui est décidé, ce qui est constaté, ce qui reste une hypothèse et ce qui reste à trancher.

## Réorientation du 07/12/2026

Décision du Directeur : App IFC ne sera plus un outil séparé. Toutes ses fonctions passent dans IFC Campus (`T:\Ecole_IFC\00. IFC Campus`) : un module « Rentrée » pour les organisations, la dotation (D, C, F, K calculés dès l'encodage), la répartition, les dates et l'encodage Gips. La partie Direction est derrière le code admin. L'horaire est encodé sur la Grille de l'Horaire, et non plus à partir de l'Excel. L'éducateur encode, le secrétariat consulte. L'horaire 2027-2028 n'est pas publié avant d'être fini, mais l'horaire de chaque prof peut être exporté pour un envoi par mail avant fin juin.

Constat du même jour : les données de l'Horaire gardent le même format, mais la copie d'App IFC est figée au 10/11 et sa grille est dépassée par celle de l'Horaire.

**En attente** : le chantier reprend une fois IFC Campus terminé et clôturé. Plan : `%USERPROFILE%\Citadelle\Travaux\ifc-campus\PLAN-Rentree.md`. App IFC reste en place jusque-là, puis il sera archivé.

## État au 16/11/2026

Tout passe par `Hub IFC.html` (racine de `04 - App IFC`), le reste est dans « Fichiers du hub ». Bac à sable : `04 - App IFC TEST`. Le Directeur suit le projet dans le menu « Suivi du projet », rédigé en son nom à la première personne.

Plan validé par le Directeur le 12/11/2026, à construire par étapes. Le Directeur a demandé de passer l'étape 3 avant l'étape 2, et de suivre le projet étape par étape (`Suivi du projet.html`, à tenir à jour à chaque étape) :

| Étape | Contenu | État |
|---|---|---|
| 1. Contrôle de l'année en cours | `App IFC.html` : horaire en service ou préparation, comparés à Gips par organisation, répartition proposée / retenue, dates, tableau d'encodage Gips | **Livrée le 12/11/2026**, à tester par le Directeur |
| 2. Offre de formation | Registre des organisations (UE, sections, n° org, financement interne et code Gips, encadrants) | **Livrée le 12/11/2026** dans `Préparation de l'année.html` |
| 3. Grille horaire annuelle | Grille à peindre, « prolonger », compteurs | **Livrée le 12/11/2026** dans `Préparation de l'année.html`, enregistrement `Preparation_AAAA-AAAA.xlsx`. Première maquette conservée |
| Dotation | Ventilation dotation / convention / FSE / cabinet par année civile | **Livrée le 15/11/2026** : vue « Dotation » de `App IFC.html`, enveloppes reprises de l'outil Dotation |
| Hub | Une seule page pour tout, menu et tableau de bord | **Livré le 16/11/2026** : `Hub IFC.html`, généré par `_scripts/construire_hub.py` à partir des pages de `_pages` |
| Encodage Gips | Tableau général pour la nouvelle base Gips (n° admin, UE, organisation, dates, périodes, cours) | **Livré le 16/11/2026** : onglet de la préparation, export Excel |
| Rangement et test | Racine réduite au hub + « Fichiers du hub » ; bac à sable `04 - App IFC TEST` | **16/11/2026** |
| Ergonomie | Meilleure disposition pour un usage le plus intuitif possible (Directeur et éducateur) | **4 dispositions à comparer** dans le hub de test (sélecteur du bandeau TEST) : actuelle, 1 menu du parcours, 2 par tâches, 3 deux années. Le vrai hub reste sur l'actuelle jusqu'au choix du Directeur |
| 4. Bascule vers l'outil horaires | Versement de l'horaire préparé | **Fichier produit** (`_exports\bascule_AAAA-AAAA\donnees.js`, format de l'outil horaires). Installation manuelle après validation |

Ajout du 12/11/2026 (soir) : à la demande du Directeur, le fonctionnement de la grille (année en lignes, pinceaux, Maj + clic pour prolonger) est aussi repris dans l'outil horaires, vue « Grille » de la version admin. Travail dans l'atelier `Documents\IFC\Application horaires`, pas encore installé sur T:. Cela rapproche de l'option A (section 6) pour les ajustements en cours d'année ; la préparation de l'année suivante reste ici (option B).

Parcours précisé par le Directeur le 16/11/2026 pour une nouvelle année : la base Gips actuelle sert seulement de catalogue (UE existantes) ; il crée lui-même les organisations en ajoutant une UE dans une section (même UE dans une deuxième section = organisation suivante) ; il fait ensuite l'horaire ; tout se calcule ; il obtient un tableau général (UE, n° admin, périodes, organisation) à encoder dans Gips de la nouvelle année. Construit le 16/11 : point de départ « mes sections, sans organisation » (par défaut), n° admin et niveau dans l'offre, onglet « Encodage Gips » avec export. Une organisation est « À compléter » si l'horaire manque ou est incomplet (planifié < officiel - 1, hors stages) ou si le financement Gips manque.

Choix de construction faits sans attendre les réponses (le Directeur a demandé le 12/11/2026 de tout construire d'un trait), à revoir si besoin :

- Option B retenue : la préparation vit dans `04 - App IFC` (classeur `Preparation_AAAA-AAAA.xlsx`), puis un fichier de bascule est produit. Rien n'est écrit dans l'outil horaires.
- Une seule personne à la fois écrit dans un classeur de préparation : si le fichier a changé entre-temps, la page refuse d'écrire (pas de fusion). Archive à chaque session, journal des actions.
- Nouvelle année par copie décalée de 52 semaines (même jour de la semaine), congés décalés marqués « à vérifier ». Encadrants repris de Gips quand le total encodé est un multiple du catalogue.
- Contrôle de volume : signalé s'il manque plus d'une période ou si le dépassement atteint une séance entière. Les stages ne sont pas comparés.
- Bascule : professeurs, locaux et paramètres de publication repris de l'horaire en service ; journal, absences et points en suspens remis à zéro ; séances de 2e session sans cours non reprises.

Vue Dotation (15/11/2026) :

- Règles : retenu × 1,25 (SS) ou × 1 (SI) ; D en dotation ; F : % Gips en FSE (50 % par défaut), reste en dotation ; C : % Gips en convention (100 % par défaut), reste en dotation ; K en heures cabinet. Hypothèses signalées sur la ligne : sens de D 50 / D 100, reste de C 50.
- Comparaison avec `03 - Dotation\Dotation_IFC.xlsx` (16 lignes ventilées pour 2026-2027) : 9 identiques ; 7 différentes, toutes expliquées. L'outil Dotation met F 50 % entièrement en dotation, ne compte pas le dédoublement de l'épreuve intégrée et répartit au prorata des jours. La vue Dotation applique les décisions du Directeur et la répartition retenue.
- État 2026-2027 avec l'enveloppe 2026 de l'outil Dotation (4 485) : 4 500 utilisées en 2026 (-15), 9 019,5 en 2027 en ajoutant le début de la préparation 2027-2028 (reste 1 045,5 sur 10 065). 11 organisations sans financement interne (1 320 périodes non ventilées).

Premiers constats de l'étape 1 sur toute l'école (156 organisations) : 79 conformes, 45 « Horaire ≠ Gips », 20 pas dans Gips (surtout Actiris janvier à mai), 11 sans séance, 1 à encoder (2FRB-2-A, convention sans périodes dans Gips). Points nouveaux :

- Encadrement de stage : 7 stages Educ et Auxi déclarent 30 périodes dans Gips et dans l'horaire, pour 20 au catalogue (4ESI-2-A, 4ESIN-1-A, 4AESI-1-A, 4AESD-1-A, 4AESV-1-A, et 4ESD-1-A à 40). Même logique que le dédoublement ? À demander.
- 4CALF (conseiller à la formation, convention) : 200 au catalogue, 60 et 100 encodés, aucune séance dans l'horaire. Enveloppe partielle voulue ?
- Codes à corriger dans l'horaire : `2-IFE-1-A` (Alpha et conv, 17 séances non reliées) ; `4AEDM 1-A` (lu comme 4AEDM-1-A) ; 3 « Aide à la réussite » sans code.

## Objectif

Préparer l'année de l'IFC dans un seul outil, puis faciliter l'encodage et le contrôle dans Gips. Une information encodée une fois sert partout : UE et cours, sections, numéros d'organisation, financement, horaire, périodes par année civile, dotation, encodage Gips.

Demande du Directeur (10/11/2026) : analyser d'abord l'existant, ne rien reconstruire sans raison, avancer étape par étape.

## 1. Décisions du Directeur (10/11/2026)

- **Ordre du travail** : on commence par l'horaire, Gips vient à la fin. En début d'année, la base Gips est vide (sauf le catalogue).
- **Outil horaires** : l'horaire 2026-2027 y est encodé. Il convient pour consulter et ajuster, pas pour construire toute une année section par section.
- **Semaine type** : écartée, chaque semaine est pratiquement différente.
- **Dates** : on ne peut pas les prévoir avant d'avoir construit l'horaire.
- **Périodes déclarées** = périodes officielles du catalogue. L'horaire sert à les répartir entre 2026 et 2027.
- **FSE (F 50 %)** : 50 % pris en charge par le FSE, 50 % sur la dotation de l'école.
- **K = heures cabinet** : petite enveloppe à part, reçue en plus. N'existe pas dans Gips.
- **2e session** : les séances sont organisées et restent dans l'horaire, mais ne comptent pas dans le total des périodes.
- **Épreuve intégrée dédoublée (12/11/2026)** : 4EITB vaut 20 périodes au catalogue. Elle est confiée à 2 professeurs parce qu'il y a trop d'étudiants, donc on déclare 40. C'est un ajustement volontaire, pas une erreur.

## 2. Constats vérifiés (10/11/2026, lecture seule)

### Outils existants

| Outil | Rôle actuel | Ce qu'il sait | Ce qu'il ne sait pas |
|---|---|---|---|
| Gips `W:\ec262027.mdb` | Référence officielle FWB, encodée en cours d'année | Catalogue, organisations (`No-Org`, dates, financement, %), groupes, cours organisés avec périodes SD / JJ, attributions | Les séances (jours, heures) |
| Excel de l'éducateur (`Prévision périodes  2027.xlsx`, `horaire 2026-2027 Aland SECTION 7 10 26.xlsx`) | Construction de l'horaire 2026-2027 et calcul des périodes | Grille par section, légende par cours (code, prof, adm, niveau, pér. officielles, pér. horaire, 2026, 2027, Dot, %) | 63 onglets dont beaucoup de versions, liens fragiles. Dernier enregistrement les 12 et 14/10/2026 |
| Outil horaires `T:\Ecole_IFC\02. Horaire` | Horaire en service depuis le 04/11/2026, publication staff et site | 29 sections, 248 lignes de cours, 5 429 séances datées avec heures, profs, locaux | Ni n° admin, ni financement, ni lien avec le catalogue |
| Dotation `03 - Dotation` | Ventilation Dotation / Convention / FSE par année civile | Groupes Gips, périodes à couvrir (× 1,25 en SS), prorata de jours | Lit les groupes Gips : vide en début d'année |
| Suivi IFC `T:\Ecole_IFC\03. Organisation de l'année` | Échéances DocA, Doc 1 & 2, Doc 1D | Clé `année + adm + code école`, dates Gips | |

### Fonctionnement de l'Excel

- Chaque onglet de section contient une grille : une case = un créneau, avec l'abréviation du cours.
- Légende : `Pér. Horaire = NB.SI(grille ; abréviation) × 2,2`. La valeur 2,2 est fixe, quelle que soit la durée réelle du créneau.
- 2026 / 2027 : même calcul sur deux plages de lignes écrites en dur (ex. lignes 9 à 80 = 2026, 81 à 188 = 2027).
- Les feuilles `Dot 2026 2027 ...` recopient les lignes de légende une par une (`='LDS 8 & 9 S'!A58`), répartissent les périodes officielles entre 2026 et 2027, puis entre cours et autonomie (`total / 5 × 4` et `total / 5`).
- Ces chiffres sont ceux encodés dans Gips (`VPSD`, `VPJJ`, `VPASD`, `VPAJJ`). Exemple : 4MA1-1-A, 60 p officielles, 40 en 2026 et 20 en 2027, soit Gips 32 + 8 (SD) et 16 + 4 (JJ).

### Gips

- Base 2025-2026 avant la rentrée (`W:\Copie_ec252026_28-05-2025.mdb`) : 162 UE au catalogue, 160 classes, 247 cours avec leurs périodes, 0 organisation, 0 groupe. Le catalogue est donc disponible dès le départ. Base actuelle : 170 UE, 259 cours, 148 organisations, 149 groupes.
- `T Groupes.OrgClasGrp-Grp` = n° d'organisation sur 2 chiffres + classe + lettre de groupe. Ex. `024EAC1A` = 4EAC1, organisation 2, groupe A. Tous les groupes de 2026-2027 sont en A.
- `T Organisations` : `No-Org`, dates, `Comment-Org` (libellé de section libre), `Financ-Org`, `Pourcent-Org` (0, 50, 100). Répartition : D 0 % (99), D 50 % (1), D 100 % (1), C 100 % (37), C 50 % (1), F 50 % (8), F 100 % (2).
- Codes de financement Gips : D Dotation, C Convention / intervention extérieure, F FSE, E Enseignement à horaire réduit.
- `T OrgClasGrp Cours` : par cours organisé, `NbPér`, `PartAuto`, puis `VPSD` / `VPJJ` (cours sept.-déc. / janv.-juin) et `VPASD` / `VPAJJ` (autonomie). 240 cours sur 272 renseignés.
- `T Dotation Résultats` : vide au 10/11/2026.

### Clé commune

Le code école de l'horaire porte le n° d'organisation : `4EAC1-2-A` correspond à l'identifiant Gips `024EAC1A`. Sur 2026-2027 : 137 codes de l'horaire sur 159 retrouvés dans Gips. Les 22 autres sont surtout des organisations pas encore créées dans Gips (Actiris janvier à mai, Suite Office 2), plus trois codes mal formés (`4AEDM 1-A`, `2frb-6-A`, un code vide). 13 groupes Gips sont absents de l'horaire (PDR, personnel administratif, épreuves intégrées Auxi, guidance, etc.).

### Écarts entre l'horaire et Gips (relèvent du contrôle final)

- Durée planifiée (durée / 50 min) proche du total officiel cours + autonomie : ex. 122,5 planifiées pour 120 officielles en Actiris.
- Stages : la durée planifiée compte les jours de stage de l'étudiant (4STB : 123,2), Gips ne retient que l'encadrement (20).
- Partage cours / autonomie : la règle 4/5 - 1/5 de l'Excel ne vaut pas partout (4AESC 100 + 20, 4BCAS 84 + 16, 4IUO et 4IIP 10 + 2, 2FCCF 20 + 0).
- Un cours de l'horaire peut couvrir deux cours Gips : 4EB1 = un cours dans l'horaire, laboratoire 64 + 16 et théorie 32 + 8 dans Gips.
- Dates : sur 82 organisations comparées, 6 ont plus de 7 jours d'écart entre la première ou la dernière séance et les dates Gips (ex. 014ICAA, 014EDCA, 014EITBA, 024CFASA).

### Construction de l'horaire

- L'outil horaires ajoute un cours une fois, ou « chaque lundi, N fois » (40 au plus), un jour et un cours à la fois. UE et cours se créent à la main, sans lien avec le catalogue.
- Les sections de jour ont environ 20 créneaux par semaine (5 jours, 4 créneaux). Sur chaque créneau, les cours se succèdent. Ex. Educ 1A, jeudi matin : M1 Com × 4, M1 Dida × 2, M1 Méthodo × 5, C2 Philo, M2 Méthodo × 5.
- Actiris alterne deux cours d'un jour à l'autre sur le même créneau (2FRA / 2FR1).
- Variation des semaines (2e session exclue) :

| Section | Semaines | Semaines toutes différentes | Créneau avec le même cours que la semaine d'avant |
|---|---:|---:|---:|
| Educ 1A | 32 | 24 | 81 % |
| AUXI BF | 29 | 21 | 75 % |
| CESS 1 & 2 | 27 | 19 | 88 % |
| TBJ1A | 31 | 25 | 94 % |
| Alpha et conv | 36 | 12 | 98 % |
| FR1 - FR2 | 35 | 4 | 97 % |

- Lecture : les semaines changent presque toujours, mais par petites touches (un cours se termine, un autre prend sa place, un créneau saute). Les sections du soir sont quasi fixes. L'Excel colle à ce geste (on remplit une colonne vers le bas), l'outil horaires non.

## 3. Hypothèses à confirmer

- **Autonomie en présentiel** : la proximité des totaux (122,5 planifiées pour 120 officielles) laisse penser que l'horaire planifie aussi la part d'autonomie en classe. Ce n'est qu'une hypothèse tirée des chiffres. Elle compte pour savoir jusqu'où « prolonger » un cours dans la grille.
- **Répartition des stages** : le volume officiel (encadrement) vient du catalogue, et l'horaire sert seulement à le répartir entre 2026 et 2027. On propose de répartir selon les dates des séances de stage, sans pondération par la durée. À confirmer.
- **Pourcent-Org** : F 50 correspond à la règle FSE confirmée. Le sens de D 50, D 100 et C 50 n'est pas confirmé.

## 4. Règles proposées (à valider)

- **Périodes 2026 / 2027** : volume officiel du catalogue × part des séances (hors 2e session) tombant dans chaque année civile. L'horaire ne fixe jamais le volume, seulement sa répartition. Vaut aussi pour les stages et les épreuves intégrées.
- **Deux compteurs distincts dans la grille** : « périodes officielles à déclarer » (catalogue) et « durée réellement planifiée » (somme des durées / 50 min). Ne jamais les confondre.
- **Cours / autonomie** : selon les proportions du catalogue pour chaque cours, pas 4/5 - 1/5 partout.
- **Dates** : deux champs. « Dates proposées » = première et dernière séance, calculées par l'horaire. « Dates retenues pour Gips » = reprises des dates proposées par défaut, modifiables (épreuves, stages, délibérations). Les échéances 1/10 et 5/10 partent des dates retenues.
- **Dédoublement** : un champ par organisation, « nombre d'encadrants » (1 par défaut). Périodes déclarées = périodes du catalogue × ce nombre. Cas connu : l'épreuve intégrée. Reste à savoir si d'autres UE sont concernées (stages, par exemple).
- **Financement** : deux champs. « Financement interne » (D, C, F, K) pour le suivi des enveloppes, dont les heures cabinet. « Code Gips » (D, C, F, E) pour l'encodage. Pas de correspondance inventée pour K.

## 5. Proposition d'organisation

Un espace de préparation de l'année en trois parties, sur les mêmes données :

| Partie | Travail |
|---|---|
| Offre de formation | Lire le catalogue, choisir les UE, constituer les sections, attribuer les n° d'organisation et le financement. Le registre des organisations est la base commune |
| Horaire annuel | Écran principal : grille de l'année par section (une ligne par jour, une colonne par créneau), remplie en « peignant » les cours, avec « prolonger jusqu'au volume officiel ». Compteurs, congés, conflits de prof et de local |
| Contrôles et exports | Répartition 2026 / 2027, préparation de la dotation, tableau pour l'encodage Gips, puis comparaison avec Gips après encodage |

## 6. Point structurant non tranché : lien avec l'outil horaires en service

Sans règle claire, deux horaires pourraient évoluer chacun de leur côté, à l'inverse de l'objectif.

- **A. Tout dans l'outil horaires** : la préparation devient un mode de l'outil en service. Une seule source, mais on modifie un outil utilisé chaque jour.
- **B. Préparation séparée puis bascule** : l'année se prépare dans `04 - App IFC`, puis elle est versée une fois dans l'outil horaires avant la rentrée. Ensuite, on corrige uniquement dans l'outil horaires, et l'App IFC relit ses données sans y écrire pour les périodes et les exports. Il faut prévoir les organisations ajoutées en cours d'année (sessions Actiris).
- Piste conseillée : B pour le pilote, sans risque pour l'outil en service ; décision définitive après le pilote.

## 7. Pilote TBJ1A et TBJ2 (12/11/2026)

Classeur et script archivés le 16/11/2026 dans `_archives\2026-11-16_remplaces` (`Pilote_TBJ_2026-2027_2026-11-12.xlsx`, `pilote_calcul.py`). Lecture seule de l'horaire en service (version du 10/11), de Gips (copie temporaire) et de l'Excel de l'éducateur (copie temporaire). 22 UE comparées, 2 lignes hors calcul (Aide à la réussite).

### Résultats

- **Gips = Excel, sur les 22 UE.** Les colonnes « Pér. 2026 » et « Pér. 2027 » de la feuille `Dot 2026 2027 par section Off` (T et U) sont **saisies à la main**, pas calculées, et c'est exactement ce qui est encodé dans Gips.
- **Règle proposée (proportion des périodes planifiées) contre Gips :**
  - identique pour 13 UE (dont le stage 4STB : 20 en 2026) ;
  - 1 période d'écart pour 5 UE (4MA1, 4EDC, 4ICA, 4CPDB, 4DAC2) ;
  - vrai choix différent pour 4 UE : 4BCAS (horaire 13, retenu 20), 2LN1 (77 / 88), 4EB1 (44 / 50), 4EITB (34 / 30).
  - Total 2026 : 843 proposées, 866 retenues. L'Excel place 23 périodes de plus en 2026.
- **Cours / autonomie** : Gips suit le plus souvent les proportions du catalogue, mais pas toujours. 4BCAS est partagé en 4/5 - 1/5 (16 + 4) malgré un catalogue 84 + 16. 4EB1 est partagé 30 / 20 entre laboratoire et théorie, contre 33 / 17 selon le catalogue. 4ICA a une autonomie atypique.
- **Épreuve intégrée 4EITB** : le catalogue Gips donne 16 + 4 = 20 périodes d'encadrement, alors que l'Excel et Gips en déclarent 40. Explication du Directeur : l'épreuve est dédoublée entre 2 professeurs (voir section 1). La répartition entre PEITB et EPITB suit le catalogue.
- **Dates** : identiques pour 17 UE. Écarts : 4EDC (Gips 12/10, première séance actuelle 09/11), 4ICA (29/09 contre 13/10), 4ICDA et 4NTB2 (1 jour), 4EITB (fin Gips 28/01, dernière séance 07/01). Pour 4EDC, l'Excel indique aussi le 12/10 : l'horaire a changé après l'encodage, ou la date a été choisie.
- **Qualité des données de l'horaire** : 2 séances de 2e session « 4CDA » (15/06/2027) sans lien avec un cours ; « Aide à la réussite » de TBJ2 sans code ; 4CALF-2-A dans TBJ1A sans séance. Dans Gips, la classe est écrite `4iDAC` (minuscule) : comparer les codes sans tenir compte de la casse.

### Ce que le pilote change dans la proposition

- La répartition 2026 / 2027 suit le même modèle que les dates : une **répartition proposée** (calculée depuis l'horaire) et une **répartition retenue** (modifiable, avec une raison). La proposition reste correcte dans 18 cas sur 22.
- Après l'encodage dans Gips, l'outil doit signaler quand l'horaire change (dates ou répartition).

## 8. Points à trancher

1. Lien avec l'outil horaires en service : A ou B (section 6).
2. Utilisateurs et enregistrement : qui saisit, qui peut enregistrer, comment éviter qu'une personne écrase les changements d'une autre, quelle copie fait référence. Les outils existants (horaires, dotation) acceptent un seul encodeur à la fois, avec archives à chaque session.
3. Heures cabinet (K) : liées à des UE ou cours précis, ou enveloppe globale ? Sous quel code apparaissent-elles dans Gips ?
4. Arrondi de la part 2026 / 2027 : à la période entière, par cours ou par UE ?
5. Cours de l'horaire couvrant deux cours Gips (4EB1) : répartir selon les proportions du catalogue ?
6. Août compté en 2026, juillet en 2027 (année civile stricte) ?
7. Format d'identifiant dans les exports : `4SOC-1-A`, `4SOC1` ou les deux ?
8. L'éducateur part-il de l'horaire de l'année précédente pour construire ?
9. Hypothèses de la section 3.
10. Pilote : pourquoi 4BCAS, 2LN1, 4EB1 et 4EITB ont-ils été répartis autrement que l'horaire ? Équilibre de la dotation par année civile, ou autre raison ? Le Directeur ne sait pas encore (12/11/2026) : à demander à l'éducateur.
11. Dédoublement : concerne-t-il d'autres UE que l'épreuve intégrée ? Les stages Educ et Auxi à 30 périodes d'encadrement (catalogue 20) relèvent-ils de la même règle ?
12. Quand l'éducateur commence-t-il l'horaire de l'année suivante ? (fixe l'échéance de l'étape 3)
13. Sens des pourcentages Gips D 50 %, D 100 % et C 50 %.
14. Garder l'outil `03 - Dotation` ou passer à la vue Dotation de l'App IFC ?
15. Ergonomie (16/11/2026) : quelle disposition du hub rend l'usage le plus intuitif possible, en particulier pour l'éducateur ? Pistes à étudier : ordre du menu selon le parcours réel de l'année, un point d'entrée « Que voulez-vous faire ? », moins d'onglets visibles à la fois, libellés sans jargon, aide contextuelle courte, essai avec l'éducateur dans le hub de test.
