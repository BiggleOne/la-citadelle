# IFC Campus : travailler sur une copie dans `T:\Ecole_IFC\00. IFC Campus`

## Contexte

Plan de base : `%USERPROFILE%\Citadelle\Travaux\ifc-campus\PLAN-IFC-Campus.md` (02/12/2026).
Nouvelle approche proposée par l'utilisateur : créer un dossier `00 - IFC Campus` et y copier les dossiers 02 à 05. Les originaux restent intacts, le secrétariat continue à travailler dessus, et on avance sur la copie. Quand tout est prêt, la copie remplace les originaux (bascule).

Décisions déjà prises : les dossiers vont dans IFC Campus ; le style vient de la DA « Design système pragmatique » (zip dans Téléchargements, à ranger dans `Donnees\assets\` plus tard).

## Avis : bonne approche, avec 5 précautions

Constats relevés sur T: (lecture seule) :
- Taille : environ 210 Mo, 1 760 fichiers (Horaire 167 Mo, Évaluation 26 Mo, Suivi 17 Mo, Organisation 2 Mo). La copie prend quelques minutes.
- Droits : aucun droit particulier sur les sous-dossiers 02 à 05. La copie hérite des mêmes droits que `T:\Ecole_IFC`. Pas de risque d'exposition.

Précautions :
1. **La copie travaille encore sur les originaux à certains endroits.**
   - `05. Evaluation IFC\Ouvrir IFC Evaluations.lnk` et `Donnees\GIPS\Changer la base GIPS.lnk` : chemins absolus vers `T:\Ecole_IFC\05. Evaluation IFC\...`. Dans la copie, ils lancent les scripts originaux. À recréer en premier.
   - `Suivi IFC.html` : le nom de dossier vérifié reste bon (on garde `03. Organisation de l'année`), mais les messages affichent l'ancien chemin. À corriger dans la copie.
   - Les fichiers `Horaire\Prive\index.html`, `Public\index.html` et `donnees.js` citent T: seulement dans des messages ou dans l'origine des données. Pas de risque.
2. **Les liens relatifs vers la Cartographie cassent.** `04\Donnees\scripts\synchro_carto.py` et `05\Donnees\scripts\importer_cartographie.cjs` remontent de deux niveaux pour trouver `Ecole_IFC_Direction\06 - Cartographie formations`. Dans `00. IFC Campus\...`, il faut remonter d'un niveau de plus. À régler avec la question Cartographie (plus bas).
3. **Les données vont diverger.** Le secrétariat encode tous les jours (`Prive\donnees.js` modifié ce matin à 06:40). Les données de la copie vieillissent. Règle : dans la copie on modifie le **code**, jamais les **données**. Le jour de la bascule, on recopie les fichiers de données à jour (`Prive\donnees.js`, `suivi.json`, `grilles-locales.json`, `Ephemerides.xlsx`, sauvegardes…) depuis les originaux.
4. **Personne ne doit encoder dans la copie.** Un `LISEZ-MOI.md` à la racine et un bandeau « Copie de travail, ne pas encoder » dans chaque page de la copie, jusqu'à la bascule.
5. **Pas de publication depuis la copie.** L'horaire publie sur le site (`/horaires-ifc/v1/publier`). Couper ou détourner cette publication dans la copie tant qu'on travaille.


## La Cartographie des formations

`T:\Ecole_IFC_Direction\06 - Cartographie formations` (36 fichiers, 1,3 Mo, `Cartographie des formations.html` + `Fonctions des cours IFC déidératas.xlsx`).
Le Suivi et l'Évaluation lisent déjà ses données. Elle est sur le partage Direction (groupe `FS_03_IP_Ecole_IFC_Direction` seul).
**Décision (02/12/2026) : elle reste sur le partage Direction.** IFC Campus la lit grâce à un réglage commun (`Donnees\config` d'IFC Campus : chemin `T:\Ecole_IFC_Direction\06 - Cartographie formations`), qui remplace les chemins relatifs de `synchro_carto.py` et `importer_cartographie.cjs`. Son déplacement éventuel se décidera plus tard.

Nom retenu : `00. IFC Campus`.

## Étapes

1. Vérifier qu'aucun fichier n'est en cours d'écriture, puis créer `T:\Ecole_IFC\00. IFC Campus\` avec `Donnees\` (INSTRUCTIONS, CONTEXTE, README) et `_archives\`.
2. Copier les 4 dossiers (pas la Cartographie) avec `robocopy /E /COPY:DAT /DCOPY:T`, sans `/MIR`, sans `/MOV`, en lecture seule côté source. Comparer ensuite le nombre de fichiers et la taille.
3. Ajouter `LISEZ-MOI.md` et le bandeau « Copie de travail ».
4. Corriger dans la copie : raccourcis `.lnk`, messages de `Suivi IFC.html`, chemin Cartographie, publication coupée.
5. Rejouer les tests de chaque projet sur la copie (`_tests\*.cjs`, `tests\*.cjs`, `scripts\test-ouverture.cjs`).
6. Ensuite, sur la copie : portail `IFC Campus.html` (DA pragmatique), script GIPS unique, extension unique (plan de base).
7. Bascule (plus tard, postes éteints) : recopier les données à jour, archiver les anciens dossiers dans `_archives\AAAA-MM-JJ_bascule\`, mettre à jour le `.bat` du Hub et les dossiers mémorisés sur chaque poste.

## Vérification

- Après copie : même nombre de fichiers et même taille par dossier, originaux inchangés (date de modification).
- Dans la copie, chaque appli s'ouvre et lit ses données ; aucun raccourci ni script ne pointe vers `T:\Ecole_IFC\0X. ...` d'origine (recherche `Ecole_IFC\0` dans la copie).
- Tests existants verts sur la copie.
