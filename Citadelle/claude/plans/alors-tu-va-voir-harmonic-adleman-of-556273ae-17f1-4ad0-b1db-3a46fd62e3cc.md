# Plan de travail : IFC Campus

Rien n'a été modifié. Ce plan sert de base de réflexion : chaque étape démarre seulement avec ton accord.

## Contexte

Aujourd'hui, chaque outil IFC vit dans son propre dossier sur T:, avec sa propre page, et deux d'entre eux ont leur propre extension WordPress :

| Dossier actuel | Page | Extension site | Lecture GIPS |
|---|---|---|---|
| `T:\Ecole_IFC\02. Horaire` | `horaire.html` -> `Public\index.html`, `Prive\index.html` | `horaires-ifc` 0.7.6 (MSAL, `[horaires_ifc]`, `[horaires_ifc_public]`) | aucune (Excel + export `Etudiants_*.xls`) |
| `T:\Ecole_IFC\03. Organisation de l'année` | `Suivi IFC.html` | aucune | aucune (Ephemerides.xlsx) |
| `T:\Ecole_IFC\04. Suivi des élèves` | `Suivi des élèves.html` | aucune | `extraire_gips.ps1` (PS 32 bits + ACE, 5 bases `W:\ecAAAAAA.mdb`) |
| `T:\Ecole_IFC\05. Evaluation IFC` | `IFC Evaluations.html` | `ifc-evaluations` 1.6.20 | `actualiser_gips.ps1` + `lire-gips.js` (Java 8 + Jackcess) |
| `T:\Ecole_IFC_Direction\02 - Gips Dir` | `Pilotage_IFC.html` | aucune | `extract.ps1` (PS 32 bits + ACE) |
| `T:\Ecole_IFC_Direction\04 - App IFC` | `Hub IFC.html` | aucune | `_scripts\extraire_gips.ps1` (PS 32 bits + ACE) |

Une décision existe déjà (28/11/2026, notée dans les CONTEXTE de l'Horaire et de l'Évaluation) : « Espace profs IFC », une seule extension, un seul ZIP, accueil enseignant + « Mes horaires » + « Mes évaluations », connexion Microsoft commune, 3e module réservé et invisible. IFC Campus est ce projet, sous son nom définitif. Le 3e module sera la liste de présence.

Objectif en deux volets :
1. **IFC Campus** : un dossier unique sur T: avec un portail HTML pour le secrétariat, et une seule extension WordPress pour les enseignants.
2. **GIPS** : un seul script d'extraction qui alimente toutes les applis, Direction comprise.

Décisions prises dans cette session : le portail ouvre les 4 modules seulement (les outils Direction restent à part) ; le script GIPS sert toutes les applis, Direction comprise. Le déplacement physique des dossiers reste **à décider** (voir étape 3).

---

## Volet 1 : IFC Campus

### Étape 1 : cadrer (sans toucher aux applis)
- Créer le projet `IFC Campus` avec ses `Donnees\INSTRUCTIONS.md`, `CONTEXTE.md`, `README.md` : nom, modules, règles communes (palette, polices, archivage, droits).
- Reporter la décision « IFC Campus = Espace profs IFC » dans les CONTEXTE de l'Horaire et de l'Évaluation.
- Lister les points à valider par le Directeur : nom affiché sur le site, adresse de la page d'accueil enseignant, sort de l'ancienne page « Évaluation IFC ».

### Étape 2 : le portail sur T: (`IFC Campus.html`)
- Une page simple : 4 grandes cartes (Horaire, Organisation de l'année, Suivi des élèves, Évaluation) + une carte grisée « Liste de présence, bientôt ».
- Chaque carte ouvre la page existante par un lien relatif (`02. Horaire/horaire.html`, etc.). Aucune appli n'est réécrite : le portail ne fait qu'ouvrir.
- Pour l'Évaluation, ouvrir via le lanceur qui relit GIPS (voir volet 2), avec la page seule en secours.
- Sous chaque carte, une ligne d'état lue sur place si possible (date du dernier extrait GIPS, date de dernière sauvegarde horaire). À vérifier : en `file://`, certaines lectures sont bloquées par le navigateur ; si c'est le cas, rester sur des liens simples.
- Style commun à définir une fois (palette Ixelles ou DA « Calme » de l'horaire : à trancher), réutilisé ensuite par le site.

### Étape 3 : regrouper les dossiers dans `T:\Ecole_IFC\IFC Campus\` (décision à prendre)
Ce que le déplacement casse, relevé dans les fichiers :
- **Dossiers mémorisés par le navigateur** sur chaque poste : `Prive` / `Public` (horaire, encodeuse), `suivi.json` (organisation), dossier T: (évaluations). Il faudra les re-choisir.
- **Nom de dossier vérifié dans le code** : `Suivi IFC.html` refuse tout dossier qui ne s'appelle pas `03. Organisation de l'année` (`NOM_SUIVI`, ligne 305) et affiche le chemin complet dans ses messages.
- **Chemins en dur** : `Mettre à jour les données.bat` du Hub (copie `T:\Ecole_IFC\02. Horaire\Prive\donnees.js`), raccourcis `.lnk` de l'Évaluation (chemin absolu), commandes d'installation de l'horaire (`installer_nouvelle_da.py "T:\Ecole_IFC\02. Horaire"`), documentation des 4 projets.
- **Droits réseau** : à vérifier si des droits particuliers sont posés sur certains sous-dossiers.

Approche recommandée, en deux temps :
1. Sur une copie de test : corriger les chemins (relatifs partout où c'est possible, nom de dossier vérifié remplacé par la présence de `suivi.json`), raccourcis recréés, tests de chaque projet rejoués.
2. Un jour calme, sans encodage en cours : déplacement réel, sans renommer les sous-dossiers (`02. Horaire`… gardent leur nom), puis liste de contrôle poste par poste (re-choix des dossiers, ouverture de chaque appli, un enregistrement test). Archive et `LISEZ-MOI.md` dans `IFC Campus\_archives\AAAA-MM-JJ_regroupement\`.

Alternative sans risque : `IFC Campus` contient seulement le portail, avec des liens vers les dossiers actuels. Le regroupement se fait plus tard.

`01. Mail étudiants` : à confirmer (hors IFC Campus a priori).

**Créneau d'exécution** : le déplacement réel se fait quand les postes sont éteints et que personne n'est connecté à T: (soir, week-end ou congé). Juste avant, vérifier qu'aucun fichier n'est ouvert (tentative de renommage de contrôle sur `Prive\donnees.js`, `suivi.json`, `grilles-locales.json`, `Ephemerides.xlsx` ; échec = quelqu'un travaille encore). Faire une copie complète des quatre dossiers avant de commencer.

### Étape 4 : une seule extension WordPress
Base déjà posée (ARCHITECTURE.md de l'Évaluation) : faire évoluer `horaires-ifc` en gardant son identifiant, ses deux codes courts et sa route `/horaires-ifc/v1/publier`. Nom affiché : « IFC Campus ».
- **Socle commun** : réglages Microsoft (tenant, client, groupe), `msal-browser.min.js`, `redirection.html` (l'adresse déclarée chez Microsoft ne change pas). `connexion-ms.php` de l'Évaluation lit déjà ces réglages dans le dossier de l'extension Horaires : c'est le point de jonction.
- **Accueil enseignant** (nouveau code court, par exemple `[ifc_campus]`) : connexion une fois, puis les modules actifs seulement.
- **Module Horaires** : le code actuel, déplacé dans `modules/horaires/`, sans changement de comportement.
- **Module Évaluations** : les `includes/*.php` repris dans `modules/evaluations/`, tables et clé Direction conservées. Éviter le double chargement si l'ancienne extension est encore active.
- **Module Présences** : emplacement réservé, invisible.
- Construction : un seul script de ZIP (fusion de `_wordpress\construire_app_nouvelle.py` et `scripts\construire_zip.py`).
- Bascule : WordPress de test, données fictives, vérification des deux pages horaires, de la publication, des tables évaluations et du retour arrière. L'ancienne extension Évaluations reste installée jusqu'à validation. Mise en ligne seulement avec l'accord du Directeur.

---

## Volet 2 : un seul script GIPS

### Constat
Quatre lecteurs pour la même base `W:\ec262027.mdb`, deux moteurs (Java 8 + Jackcess ; PowerShell 32 bits + ACE OLEDB), quatre copies temporaires, quatre jeux de règles. L'horaire, lui, dépend d'un export manuel `Etudiants_*.xls`.

### Cible : `Actualiser GIPS`
- **Un lecteur** : PowerShell 32 bits + ACE OLEDB, déjà utilisé par 3 lecteurs sur 4. Plus besoin de Java 8. À vérifier en premier : ACE 32 bits est-il installé sur tous les postes qui lanceront le script (secrétariat compris) ?
- **Une configuration** : la base annuelle et l'année dans un seul fichier, plus le dossier `W:\` pour les années précédentes (Suivi). Une nouvelle année se change à un seul endroit.
- **Une lecture prudente**, reprise du meilleur existant : copie temporaire avec contrôle taille et date (3 essais), ouverture en lecture seule, verrou contre deux lancements simultanés, copie supprimée, ancien extrait gardé en cas d'erreur.
- **Plusieurs sorties, une par appli**, chacune limitée aux champs dont l'appli a besoin. On ne crée pas un gros extrait nominatif commun :

| Sortie | Pour | Contenu (repris des extracteurs actuels) | Emplacement |
|---|---|---|---|
| `GIPS/actif.js` | Évaluation | organisation, contacts enseignants, catalogue ; ni résultats ni adresses | dossier Évaluation |
| `data/bases/ecAAAAAA.js` | Suivi des élèves | 5 années, inscriptions, résultats, coordonnées | dossier Suivi |
| `etudiants.js` | Horaire | liste des étudiants (remplace l'export `.xls`) | à décider avec le Directeur |
| `data/data.js` | Pilotage | photographie enrichie du personnel | partage Direction |
| `gips_AAAA-AAAA.json` | Hub | catalogue, organisations, cours ; aucune personne | partage Direction |

- **Lancement** : un bouton ou raccourci « Actualiser GIPS » dans IFC Campus (sorties IFC Campus), et un lanceur Direction qui produit en plus les sorties Pilotage et Hub. Le secrétariat ne peut pas écrire sur le partage Direction : les sorties Direction ne se lancent que depuis un poste Direction.
- **Option recherche d'archives** du Suivi (`-Archive -Nom`) conservée.

### Méthode : remplacer sans rien casser
1. Inventaire précis des champs lus par chaque extracteur et du format exact de chaque fichier produit.
2. Écrire le lecteur commun dans `IFC Campus\Donnees\gips\`.
3. Pour chaque appli, générer la sortie en parallèle de l'ancien script et **comparer les deux fichiers** (mêmes enregistrements, mêmes valeurs). L'appli ne doit voir aucune différence.
4. Basculer une appli à la fois (ordre proposé : Hub, Pilotage, Suivi, Évaluation, puis Horaire). Archiver l'ancien extracteur à chaque bascule.

---

## Ordre proposé

1. Étape 1, cadrage (rapide, documentaire).
2. Étape 2, portail sur T: (gain immédiat pour le secrétariat, aucun risque).
3. Volet 2, script GIPS (indépendant du site, se fait appli par appli).
4. Étape 3, regroupement des dossiers, si tu le valides.
5. Étape 4, extension unique (la plus lourde, sur WordPress de test).
6. Plus tard : module Liste de présence.

## Points à trancher
- Déplacer les dossiers dans `IFC Campus`, ou seulement y mettre le portail ?
- Style du portail : palette Ixelles ou DA « Calme » de l'horaire ?
- L'horaire doit-il prendre ses étudiants dans GIPS au lieu de l'export `.xls` ?
- Moteur Access 32 bits présent sur les postes du secrétariat ?
- Nom et adresse de la page enseignant sur le site.

## Vérification (à chaque étape)
- Portail : ouverture de chaque module depuis T: dans Edge et Chrome, sur un poste secrétariat.
- Regroupement : tests existants de chaque projet rejoués sur la copie (`_tests\*.cjs` de l'horaire, `tests\*.cjs` de l'Évaluation et du Suivi, `scripts\test-ouverture.cjs` de l'Organisation, tests du Hub), puis liste de contrôle par poste.
- GIPS : comparaison fichier par fichier ancien et nouveau extrait, puis ouverture de l'appli concernée.
- Extension : WordPress de test, deux pages horaires, publication, connexion Microsoft, accès évaluations, retour arrière.
