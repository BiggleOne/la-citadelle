# Plan : module Présences dans IFC Campus

## Contexte

IFC Campus (copie de travail `T:\Ecole_IFC\00. IFC Campus`) a déjà une place réservée pour un 3e module, la liste de présence (`Donnees\extension\sources\modules\presences\`, vide et invisible). Le directeur veut maintenant le construire :

- chaque enseignant, connecté à IFC Campus sur le site, voit ses cours (passés, en cours, à venir) et encode les présents et les absents de chaque séance ;
- la liste se lit **par UE** : un tableau par date avec **tous les cours de l'UE** (ex. Approche conceptuelle 1 en Éduc 1A = Psychopédagogie, Sociologie, Philosophie, Déontologie, Français, Législation, chacun avec son prof) ;
- le secrétariat, depuis une page HTML sur T: (pas par le site), voit ce qui est encodé ou non, marque une séance « Prof absent » ou « Pas de cours », corrige toute case (présent, absent, CM), et imprime la liste en A4 paysage ;
- à l'impression : présent = barre verticale, absent = barre horizontale, absence justifiée = `CM`.

Choix du directeur (07/12/2026) : une colonne par séance, regroupée sous sa date ; le secrétariat utilise la **clé Direction actuelle** ; le prof peut modifier ses encodages **7 jours après la séance**, ensuite seul le secrétariat modifie.

## Ce qui existe déjà et sera réutilisé

| Besoin | Source existante |
|---|---|
| Séances datées par cours, avec prof, local, statut | Horaire publié sur le site, lu par `ifcc_horaire()` (`modules\campus\campus.php`). Dans l'horaire, chaque « ue » est en fait un **cours** (`Educ 1A#2` = Psychopédagogie, code `4EAC1-1-A`, libellé de l'UE). 5 429 séances. |
| UE organisée (groupe GIPS), dates début/fin, cours, attributions, inscrits (statut, date d'inscription, date de sortie) | Organisation publiée par IFC Évaluations : `ifce_organisation()`, `ifce_etudiants_actifs()` (`05. Evaluation IFC\Donnees\wordpress\includes\organisation.php`) |
| Lien code horaire ↔ groupe GIPS | Règle connue : `4EAC1-1-A` = `014EAC1A` (n° org sur 2 chiffres + code + groupe). Vérifié aujourd'hui sur les données : **127 codes sur 147** se relient tout seuls. Les 20 autres (surtout FLE et quelques Auxi) se règlent à la main. |
| Prof connecté ↔ nom dans l'horaire | `ifcc_correspondances()` (31 sur 40 automatiques, le reste dans Réglages > IFC Campus) |
| Connexion Microsoft du prof | Session du module Évaluations (`ifce_ms_session_valide()`, `ifce_gips_utilisateur()`) |
| Accès depuis T: avec la clé Direction | Route `ifc-evaluations/v1/direction-t` + `ifce_direction_lot()` (`includes\direction-t.php`) : on ajoute des actions `presences-*` au même `match` |
| Appli prof plein écran, menu sur le côté, onglets sur téléphone | `modules\campus\` (campus.php, campus.js, campus.css) + DA IFC (`Donnees\assets\design-systeme\design_system_ifc\`) |
| Portail secrétariat | `IFC Campus.html` (menu sur le côté) |
| Construction du ZIP et tests WordPress | `Donnees\extension\construire_extension.py`, `Donnees\extension\tests\wordpress-campus.cjs`, `Citadelle\Travaux\ifc-campus\playground-memoire.mjs` |

À noter : l'horaire avait des « listes de présence » imprimables, retirées le 02/10/2026 (pas utiles sous cette forme). Le nouveau module les remplace par un vrai encodage.

## Règles du module

**Séances concernées** : séances de l'horaire de type `cours` seulement (pas `stage`, `2e session`, `épreuve intégrée`, `remise TFE`). Les congés de l'horaire n'ont pas de séance, donc pas de colonne.

**Étudiants d'une UE** : les inscrits GIPS du groupe, triés nom puis prénom. Avant sa date d'inscription ou après sa date de sortie, la case est grisée et ne compte pas.

**Valeurs d'une case** (étudiant × séance) :

| Valeur | Qui la pose | Imprimé |
|---|---|---|
| Présent | prof ou secrétariat | barre verticale |
| Absent | prof ou secrétariat | barre horizontale |
| CM (absence justifiée) | secrétariat seulement | `CM` |
| vide | pas encore encodé | case vide |

**État d'une séance** (toute la colonne) : `normal`, `Prof absent`, `Pas de cours`. Posé par le secrétariat. À l'impression, le texte est écrit en vertical dans la colonne, sans cases d'étudiants.

**Délai du prof** : il encode à partir du jour de la séance (pas avant) et modifie jusqu'à 7 jours après. Ensuite la séance est en lecture seule pour lui. Le secrétariat modifie toujours.

**Qui peut encoder une séance** : le ou les profs écrits sur cette séance dans l'horaire (ce qui couvre les remplaçants notés dans l'horaire), reliés par `ifcc_correspondances()`. Contrôlé sur le serveur à chaque envoi.

**Trace** : chaque changement garde qui (prof ou secrétariat), quand, ancienne et nouvelle valeur. Une case modifiée par le secrétariat est marquée d'un petit point dans sa vue (pas à l'impression).

**Séance déplacée dans l'horaire** : la clé d'une séance est `groupe + cours (id horaire) + date + heure de début`. Si l'horaire change après encodage, la séance encodée qui n'existe plus apparaît dans « À vérifier » côté secrétariat, avec ses marques, pour la rattacher à la nouvelle date ou la laisser. Rien n'est effacé.

## Écrans

### 1. Prof : IFC Campus sur le site, nouvel espace « Présences »

```
+--------+-----------------------------------------------------+
| IFC    |  Présences                                           |
|        |  [En cours (4)]  [À venir (2)]  [Passés (3)]         |
| Accueil|                                                      |
| Horaire|  À encoder                                           |
| Évals  |  ! Lun 07/12  Psychopédagogie · Éduc 1A   [Encoder]  |
|>Présenc|                                                      |
|        |  Approche conceptuelle 1 · Éduc 1A   14 séances/22   |
|        |  Connaissance de l'entreprise · TBJ1A  8/30          |
+--------+-----------------------------------------------------+

Encodage d'une séance (lun. 07/12, 09:00-12:00, local 312)
  [Tous présents]                         18 présents · 2 absents
  DUPONT Aline        ( Présent )  ( Absent )
  MARTIN Sami         ( Présent )  ( Absent )
  ...
  [Enregistrer]      (modifiable jusqu'au 14/12)
```

- Onglets **En cours / À venir / Passés** par UE, calculés sur la première et la dernière séance du prof dans l'horaire.
- Accueil d'IFC Campus : le bloc « À traiter » ajoute « Présences à encoder » (séances passées non encodées, dans le délai de 7 jours).
- Téléphone : une ligne par étudiant, deux gros boutons, bouton Enregistrer collé en bas. Annulation 5 s (règle de la DA).
- Le prof ne voit que ses séances, mais il voit le tableau complet de l'UE en lecture (pour savoir ce que font ses collègues) : **à confirmer à la maquette**.

### 2. Secrétariat : page sur T:, `06. Présences\Présences.html`

```
UE : [Approche conceptuelle 1 · Éduc 1A  v]   [Imprimer]
Encodé : 12 séances sur 14 passées   ! 2 non encodées   ! 1 à vérifier

             | 06/11       | 13/11          | 20/11
             | Psy  | Soc  | Psy  | Philo   | Psy
-------------+------+------+------+---------+------
DUPONT A.    |  |   |  -   |  |   |   P     |  ?
MARTIN S.    |  |   |  |   | CM.  |   r     |  ?
             |      |      |      |   o     |
             | Plateau Pereda Plateau  f    | non encodé
```

- Un clic sur une case fait tourner : Présent, Absent, CM, vide. Un clic sur l'en-tête d'une colonne ouvre : état de la séance (normal / Prof absent / Pas de cours), qui a encodé et quand.
- Colonnes non encodées en surbrillance ; filtre « seulement les séances non encodées ».
- Écran « Correspondances » pour relier les 20 codes horaire sans groupe GIPS (même principe que Réglages > IFC Campus).
- Clé Direction : celle déjà mémorisée par IFC Évaluations dans le navigateur ; si absente, champ pour la coller.
- Ajoutée au portail `IFC Campus.html` (menu sur le côté) ; elle s'ouvre dans la page, car elle n'a pas besoin de choisir un dossier.

### Rappels et suivi des encodages (demande du 07/12)

**Pour le prof** :
- dès qu'une séance passée n'est pas encodée, un rappel apparaît en haut de l'accueil d'IFC Campus : « Ta liste de présence du jeudi 03/12 (Psychopédagogie, Éduc 1A) n'est pas encore encodée. » avec le bouton [Encoder] ;
- un compteur rouge sur « Présences » dans le menu (et sur l'onglet du téléphone) ;
- le rappel dit aussi combien de jours il reste avant le verrouillage (« encore 2 jours ») ; passé 7 jours, il devient « Séance verrouillée : préviens le secrétariat ».
- **Rappel par e-mail** (option, éteinte au départ) : un message par jour au plus, le lendemain matin, uniquement s'il reste des séances non encodées, envoyé à l'adresse de la fiche GIPS. Il s'allume dans Réglages > IFC Campus, seulement quand tu le décides (envoi vers l'extérieur). Tâche quotidienne WordPress (`wp_cron`), aucun envoi depuis la copie de travail ni pendant les tests.

**Pour le secrétariat** (page T:, onglet « Suivi des encodages », ouvert par défaut) :

```
Suivi des encodages                     au lundi 07/12
                                    encodées  manquantes  en retard (>7 j)
Approche conceptuelle 1 · Éduc 1A     12/14       2            0
Base méthodologique 1 · Auxi 4         9/12       3            1   !
Connaissance de l'entreprise · TBJ1A   8/8        0            0   ok

Par prof : PLATEAU N. 1 manquante · KARNAS D. 2 manquantes (dont 1 en retard)
[Voir les séances manquantes]
```

- Tri : en retard d'abord, puis manquantes, puis complètes. Filtre par section et par prof.
- Un clic ouvre le tableau de l'UE, colonnes manquantes en surbrillance.
- Le portail `IFC Campus.html` reprend le total dans son accueil « À traiter » (« 6 listes de présence non encodées, dont 1 en retard »).

### 3. Impression A4 paysage (depuis la page T:)

- En-tête : logo + école, UE (intitulé exact), code, section, année, cours et profs de l'UE.
- Lignes : étudiants (nom, prénom), totaux en fin de ligne : présences, absences, CM.
- Colonnes : une par séance, date au-dessus, cours abrégé en dessous. Une UE longue passe sur plusieurs pages, noms répétés, jamais réduite sous 80 % (règle déjà retenue pour les grilles d'évaluation).
- Légende en bas : barre verticale = présent, barre horizontale = absent, CM = certificat médical.

## Côté serveur (extension)

Dans `Donnees\extension\sources\modules\presences\` :

- `presences.php` : tables `{prefix}ifcp_seances` (année, groupe, clé de séance, état, auteur, date) et `{prefix}ifcp_marques` (année, groupe, clé de séance, étudiant, valeur, auteur, rôle, révision) + `{prefix}ifcp_journal`. Créées par `dbDelta`, version de schéma propre, jamais vidées à la mise à jour ni à la désinstallation.
- Fonctions : séances d'une UE (horaire publié + lien code ↔ groupe + correspondances manuelles), étudiants (organisation GIPS), droits du prof sur une séance, délai de 7 jours.
- Routes prof `ifc-campus/v1/presences/...` : session WordPress + nonce REST, contrôle de l'attribution sur chaque requête, réponses sans cache.
- Actions T: ajoutées à `ifce_direction_action()` : `presences-ue`, `presences-marquer`, `presences-seance`, `presences-correspondances`. Clé Direction vérifiée par `ifce_direction_lot()`.
- `campus.php` : entrée « Présences » au menu, bloc « À encoder » à l'accueil.
- `construire_extension.py` : ajouter le module ; nouvelle version **1.2.0** (elle reprend aussi les corrections de l'Horaire du 03/12).

## Étapes (une à la fois, point avec le directeur après chacune)

1. **Vérifier les données (lecture seule)** : script dans `Citadelle\Travaux\ifc-campus\` qui liste, pour chaque UE GIPS, ses séances dans l'horaire, ses cours et ses profs ; les 20 codes sans groupe ; la stabilité des identifiants de séance d'une publication à l'autre. Exemple sur Approche conceptuelle 1 (Éduc 1A) et Base méthodologique 1 (Auxi).
2. **Maquette** `06. Présences\Donnees\maquettes\Présences - maquette.html` avec données fictives : écran prof (bureau + téléphone), tableau secrétariat, aperçu d'impression. Validation avant tout code.
3. **Module serveur** (tables, fonctions, routes, actions T:) + tests WordPress.
4. **Espace prof** dans l'appli IFC Campus.
5. **Page secrétariat sur T:** + correspondances + entrée au portail.
6. **Impression paysage**.
7. **ZIP 1.2.0**, tests rejoués, mise à jour des `INSTRUCTIONS.md`, `CONTEXTE.md`, `README.md` (IFC Campus + nouveau module), archivage de ce qui est remplacé.

Installation sur le site : seulement avec ton accord, comme les autres modules.

## Fichiers touchés

- Nouveau : `Donnees\extension\sources\modules\presences\presences.php`, `presences.js`, `presences.css`
- Nouveau : `T:\Ecole_IFC\00. IFC Campus\06. Présences\` (`Présences.html`, `Donnees\` avec ses trois fichiers projet, scripts, tests)
- Modifiés : `modules\campus\campus.php` (menu, accueil), `05...\wordpress\includes\direction-t.php` (actions T:), `construire_extension.py`, `IFC Campus.html` (menu), `Donnees\CONTEXTE.md` et `README.md` d'IFC Campus
- `copie-travail.js` reste actif : depuis la copie, la page T: ne peut rien envoyer au site (tests en `http://` seulement)

## Vérification

- Tests WordPress (`playground-memoire.mjs`, données fictives), nouveau fichier `Donnees\extension\tests\wordpress-presences.cjs` :
  - un prof n'encode que ses séances, pas avant le jour, plus après 7 jours ;
  - un prof ne voit aucune autre UE que les siennes ;
  - la clé Direction modifie toute case, pose CM, Prof absent, Pas de cours ; clé fausse refusée ;
  - séance déplacée dans l'horaire : marques gardées et signalées « À vérifier » ;
  - rappels : une séance passée non encodée apparaît à l'accueil du bon prof (et pas d'un autre), le compteur est juste, le rappel disparaît après encodage ;
  - e-mail : éteint par défaut ; allumé en test, un seul message par jour, capturé par le test sans envoi réel ;
  - suivi secrétariat : totaux encodées / manquantes / en retard justes par UE et par prof ;
  - mise à jour de l'extension sans perte des présences ;
  - les 4 scénarios existants de `wordpress-campus.cjs` passent toujours.
- Page T: : test Playwright (Edge) en `http://` : chargement d'une UE à plusieurs cours, clic sur les cases, impression en PDF paysage contrôlée à l'écran (barres, CM, Prof absent vertical, plusieurs pages, totaux justes).
- Écran prof vérifié en 1366 × 640 et sur téléphone.

## Points ouverts

- Postes du secrétariat : la page T: doit joindre le site (comme IFC Évaluations aujourd'hui), à vérifier sur un poste.
- UE financées FSE : un ancien PDF FSE de listes de présence existe (`année 2023-2024\FSE\`). Faut-il un modèle d'impression particulier (signatures) pour ces UE ? À voir à l'étape 2.
- Lien avec l'Organisation de l'année (`Suivi IFC.html`, tâche « Listes présence ») : cocher automatiquement quand l'UE est complète, plus tard si utile.
