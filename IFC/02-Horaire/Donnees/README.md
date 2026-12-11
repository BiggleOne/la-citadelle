# Application des horaires IFC

Application HTML pour consulter et encoder les horaires de l'IFC : sections, cours, profs, locaux, congés, absences. Une seule page, sans serveur, ouverte dans Edge ou Chrome. Nouvelle présentation (nouvelle DA) en service depuis le 20/11/2026, sur T: et sur le site.

## En service

| Qui | Où | Ce qu'on y fait |
|---|---|---|
| Directeur (admin) | `T:\Ecole_IFC\02. Horaire\Prive\index.html` | « Accès admin », puis mode encodage. La Grille est le seul outil d'encodage. |
| Secrétariat et staff | `T:\Ecole_IFC\02. Horaire\horaire.html` (redirige vers `Public\index.html`) | Consultation, profs absents aujourd'hui et à prévenir, sans encodage. |
| Profs | https://ifc.ixelles.be/acces-reserve-horaires/ | Connexion Microsoft, horaires sans absences ni étudiants. Cours sans prof disponible marqués « Prof absent » (hachuré). |
| Élèves et public | page « Horaires des sections » du site | Sans connexion, sections seulement, aucun nom de prof. Cours sans prof disponible marqués « Prof absent » (hachuré). |

- Premier passage en mode encodage : choisir le **dossier** `Prive`, puis le **dossier** `Public` pour la copie automatique. Ne sélectionner ni `index.html` ni `donnees.js`. Le navigateur retient ensuite les dossiers.
- Chaque modification est enregistrée aussitôt dans `Prive\donnees.js`, notée dans le journal et recopiée dans `Public` (sans journal, notes ni mot de passe). Copie de sécurité dans `Prive\sauvegardes\` au début de chaque session puis toutes les 30 minutes.
- Si un enregistrement échoue, un bandeau rouge s'affiche en haut de la page (avec « Télécharger une copie de secours »).
- Droits réseau existants conservés. Le mot de passe admin filtre l'affichage, il ne protège pas les fichiers.
- Jamais remplacer `donnees.js` ni `etudiants.js` sur T: par une copie de l'atelier : les données vivantes sont sur T:.

## Encoder (mode encodage)

- **Grille** (fiche d'une section ou d'un prof) : une ligne par jour de l'année, une colonne par créneau. Prendre un cours à droite et cliquer ou glisser sur les cases ; Maj + clic prolonge le cours chaque semaine ; gomme pour retirer ; Ctrl + Z annule. Glisser-déposer un cours d'une case à l'autre : vert si possible, rouge en cas de conflit ; « ↶ Annuler le déplacement ».
- **Fiche d'un cours** (clic sur un cours) : elle s'ouvre sur la séance cliquée. Bouton « Modifier » sur chaque séance ; fermer la séance ramène à la fiche.
- **Changer le professeur** : toutes les séances ou une période (remplaçant), avec le nombre de séances avant d'appliquer.
- **Absence / remplacement** : titulaire absent, remplaçant, dates. Les profs absents s'affichent sur l'accueil : aujourd'hui, avec un repère « Demain » pour le jour d'école suivant.

## Atelier : modifier l'application

L'atelier est dans `T:\Ecole_IFC\02. Horaire\Donnees` (depuis le 20/11/2026 ; avant : `Documents\IFC\Application horaires`). Les commandes ci-dessous se lancent depuis ce dossier. Les archives sont dans `T:\Ecole_IFC\02. Horaire\_archives`.


La source unique est `app-nouvelle\index.html`. Chaîne complète :

```
1. modifier app-nouvelle\index.html (scripts de correction dans _import\, archive avant chaque changement)
2. tests (voir plus bas)
3. node _import/construire-version-reelle.cjs app-nouvelle/index.html _installation/nouvelle-da/index.html
4. python _import/installer_nouvelle_da.py "T:\Ecole_IFC\02. Horaire"        (avec l'accord du Directeur)
5. python _wordpress/construire_app_nouvelle.py, puis nouveau .zip de l'extension (voir « Site internet »)
```

- `construire-version-reelle.cjs` retire la simulation de l'aperçu (encodage en mémoire, publication simulée) et reprend les clés du navigateur de la version en service. Il refuse tout raccourci de test.
- `installer_nouvelle_da.py` reconstruit la version réelle et exige qu'elle soit identique au livrable, archive les deux pages en service dans `_archives\AAAA-MM-JJ_installation-nouvelle-DA\` (avec la commande de retour), copie, vérifie les empreintes et contrôle que les données, les étudiants, les sauvegardes et `horaire.html` n'ont pas changé.
- Retour en arrière : `python _import/installer_nouvelle_da.py "T:\Ecole_IFC\02. Horaire" --retour <dossier d'archive>`.

### Essayer sans risque

`node _tests/copier-preview-stabilisation.cjs app-nouvelle/index.html output/essai-T` crée l'aperçu `output\essai-T\Prive\_previews\Index-frise\stab.html` (admin), `Public\...\stab.html` (staff) et `Public\...\profs-stab.html` (profs), sur une copie des données de T:. En encodage, tout reste en mémoire : F5 annule. `output\essai-T` contient des données personnelles d'étudiants : ne pas diffuser.

### Tests

```
node _tests/controles-fichier.cjs app-nouvelle/index.html   # BOM CSV, réglages Safari, tirets, code retiré, raccourcis de test (16)
node _tests/index-frise-stabilisation.cjs output/essai-T     # aperçu : fenêtres, absences, Grille, en-tête repliable, fiche, glisser-déposer, contraste AA (114), heure figée au 19/11/2026 10h30
node _tests/version-reelle.cjs output/essai-reel             # vrai enregistrement dans de vrais dossiers, copie publique, conflit, bandeau rouge (19)
node _tests/dossiers-encodage.cjs output/essai-reel          # passage en encodage, choix et vérification des dossiers Prive / Public (17)
node _tests/site-nouvelle-da.cjs                             # pages du site, données publiées par la version réelle puis triées comme l'extension, aucun nom côté élèves, « Prof absent », téléphone 360 / 390 / 430 px (96)
node _tests/captures-pixel.cjs <page> <dossier>, puis python _tests/comparer-pixel.py output/pixel/reference <dossier>   # 100 captures
node _tests/parcours-actions.cjs ... puis parite-actions.cjs # robot : toutes les actions de chaque écran (≈45 min, gourmand en mémoire)
```

`output\essai-reel\` : dossier Prive + Public avec la version réelle et une copie des données de T:, pour `version-reelle.cjs`.

Outils (réinstallés le 01/12/2026) : Node portable dans `%USERPROFILE%\Citadelle\Travaux\outils-tests\node-v26.14.0-win-x64` (pas dans le PATH : l'ajouter dans la session), Playwright dans `Citadelle\Travaux\outils-tests\playwright-audit`, relié à `%USERPROFILE%\.codex\tools\playwright-audit` (chemin attendu par les tests), Python 3.12 + Pillow + PyMuPDF. Réseau de la commune : `npm` a besoin de `NODE_OPTIONS=--use-system-ca`.

## Données

### Refaire l'import (écrase les modifications faites dans l'application)

Le découpage Actiris confirmé le 12/10/2026 est conservé lors de la construction des données. Pour l'appliquer seul aux données actuelles, avec sauvegarde préalable : `python _import/repartir_actiris.py`. Correspondances : `_import/repartition-actiris.md`.

```
cd _import
python import_horaire.py
python construire_donnees.py
```

### Étudiants (consultables par tout le staff)

1. Déposer l'export dans `_sources\etudiants\` sous le nom `Etudiants_AAAA-MM-JJ.xls` (ne pas écraser les anciens).
2. `python _import\import_etudiants.py` -> `app\etudiants.js` (le fichier le plus récent est pris).
3. `etudiants.js` contient des données personnelles : il va dans `Prive` et `Public` sur T:, jamais sur le site. Le n° national ne s'affiche qu'en mode admin.

## Site internet IFC (WordPress)

**Projet Espace profs IFC (à développer).** Un seul ZIP réunira la page d'accueil privée et les modules « Mes horaires » et « Mes évaluations », avec une connexion Microsoft commune. Le troisième module est prévu mais ne sera pas affiché. La page publique « Horaires des sections » restera inchangée.

Deux pages sur https://ifc.ixelles.be, alimentées par une seule publication depuis la version admin (Données › « Publier pour les profs », avec la clé de Réglages › Horaires IFC) :

| Page | Code court | Accès | Contenu |
|---|---|---|---|
| Accès réservé - Horaires | `[horaires_ifc]` | Connexion Microsoft, groupe « Institut Fernand Cocq » | Sections, profs, locaux, Mon horaire ; sans absences ni élèves |
| Horaires des sections | `[horaires_ifc_public]` | Libre | Sections seulement, aucun nom de prof |

- Depuis la 0.7.1, les deux codes courts affichent la nouvelle DA. En secours : `da="ancienne"` (pages de l'ancienne DA, dernière version du 16/11). `cadre="oui"` affiche la page dans le contenu au lieu du plein écran.
- `_wordpress\horaires-ifc\` : l'extension (`horaires-ifc.php`, `uninstall.php`, `app\` : `nouvelle.html` profs, `nouvelle-public.html` élèves, `redirection.html` retour de la connexion Microsoft, `msal-browser.min.js` 3.27.0, et `index.html` / `public.html` de l'ancienne DA).
- `_wordpress\construire_app_nouvelle.py` fabrique `nouvelle.html` et `nouvelle-public.html` à partir de `_installation\nouvelle-da\index.html`. Les pages sont dans le même dossier que `redirection.html` : l'adresse déclarée chez Microsoft ne change pas.

### Mettre à jour l'extension

```
python _wordpress\construire_app_nouvelle.py
```

Puis augmenter `Version:` dans `horaires-ifc.php`, archiver l'ancien .zip, refaire `_exports\wordpress\horaires-ifc.zip` (dossier `horaires-ifc/` à la racine du .zip) et, dans WordPress : Extensions › Ajouter › Téléverser › « Remplacer la version actuelle ». Les réglages et la clé sont conservés. Ouvrir ensuite la page avec Ctrl + F5.

### Fonctionnement

- Publication : l'appli compresse les données et les envoie en morceaux de moins de 100 Ko (pare-feu de l'hébergeur). L'extension recolle, trie (liste blanche : ni absences, ni journal, ni notes, ni élèves) et fabrique aussi la version publique, sans aucun nom.
- « Prof absent » (depuis la 0.7.5) : à la publication, l'appli ajoute `absent: true` aux séances où plus aucun prof n'est disponible (même calcul que l'admin, `ixStatut`). Rien d'autre sur l'absence ne part. L'extension ne garde que la valeur `true`, sur les deux pages. Le site ne se met à jour qu'à la publication : publier après avoir noté une absence.
- Stockage : `wp-content/uploads/horaires-ifc/donnees.php` et `donnees-public.php` (fichiers commençant par `<?php exit;`, illisibles en accès direct).
- Adresses : `POST ?rest_route=/horaires-ifc/v1/publier` (clé), `GET .../donnees` (en-tête `X-Horaires-Jeton`, jeton Microsoft), `GET .../public` (libre), `GET .../config`.
- Ne touche à aucun fichier racine du site, au thème ni aux autres extensions. La suppression de l'extension retire ses réglages et son dossier.
- WordPress Playground (test local de l'extension) est bloqué par le réseau de l'école : essayer une nouvelle page sur un brouillon WordPress avant de l'activer.

## Structure

```
T:\Ecole_IFC\02. Horaire\
  horaire.html, Prive\, Public\     en service (ne jamais y travailler directement)
  Donnees\                          l'atelier (ci-dessous) + INSTRUCTIONS.md, CONTEXTE.md, README.md
  _archives\                        chaque version remplacée, datée, avec un LISEZ-MOI.md
```

Dans `Donnees\` :

- `app-nouvelle\` : `index.html` (source de l'application), `donnees.js` et `etudiants.js` de travail, `LISEZ-MOI.txt`.
- `_installation\nouvelle-da\index.html` : le livrable installé sur T: (version réelle).
- `_import\` : import Excel, construction de la version réelle, installation, scripts de nettoyage et de correction (un par changement, rejouables).
- `_tests\` : tests automatiques (voir plus haut) ; `_tests\vendor\axe.min.js` pour l'accessibilité.
- `_wordpress\`, `_exports\wordpress\` : extension du site et son .zip.
- `PRODUCT.md`, `audit-2026-11-19\AUDIT.md` : produit et audit du 19/11/2026.
- `app\` : ancienne application (ancienne DA), gardée en secours ; ne sert plus pour T: ni pour le site par défaut.
- `output\` : `essai-T` (jeu d'essai figé du 19/11, pour les 114 contrôles et les captures), `essai-reel` (pour version-reelle.cjs), `pixel\reference` (captures de référence). Contient des données d'étudiants : ne pas diffuser.
- `INSTRUCTIONS.md`, `CONTEXTE.md` : règles, décisions, historique.
