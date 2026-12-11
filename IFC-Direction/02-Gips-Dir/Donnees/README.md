# Gestion IFC

Outil local de consultation de Gips : fiches enseignants et étudiants, UE organisées, sections, cours et attributions. Les fiches sont reliées entre elles. La base officielle n’est jamais modifiée.

## Ouvrir et actualiser

Double-cliquer sur **Ouvrir le pilotage IFC.bat** : copie de travail sur le réseau, extraction, vérifications puis ouverture automatique. Pour consulter sans nouvelle extraction, ouvrir **Pilotage_IFC.html**.

La date affichée est celle de la photographie. Recharger le navigateur recharge les fichiers produits, mais ne relit pas la base. Après une mise à jour de l’interface, utiliser Ctrl + F5.

## Trouver une information

- **Accueil** : recherche par nom, prénom, code ou intitulé dans toutes les fiches ; prochaines UE.
- **Enseignants** : coordonnées, naissance, diplômes et établissements, titre pédagogique, fonctions et attributions. Recherche par nom, téléphone, fonction ou diplôme. Accès rapides aux diplômes et attributions dans la fiche.
- **Étudiants** : coordonnées, naissance, état du dossier, toutes les inscriptions, dates, enseignants et liens vers les UE.
- **UE & calendrier** : une ligne par groupe organisé. Début, fin, durée, temps restant, cours et autonomie, enseignants. La fiche donne les cours, fonctions, étudiants et sections.
- **Sections** : toutes les UE du catalogue, leurs groupes, cours et enseignants. Les UE non organisées restent visibles et présentent leur composition au catalogue.
- **Cours & attributions** : liste transversale des cours organisés.
- **Requêtes** : neuf questions prêtes à lancer, avec filtres, tri et export.

Les noms et intitulés bleus ouvrent les fiches. **Fiche précédente** revient dans le parcours. Fermer une fiche ramène à la liste filtrée. **Exporter la fiche** produit un XLSX ; l’export de liste reprend toutes les lignes filtrées, pas seulement la page affichée.

## Définitions

- Les coordonnées et diplômes reprennent l’encodage. L’adresse détaillée est prioritaire ; l’ancien champ d’adresse sert de repli. Une donnée absente est signalée.
- Une UE du catalogue définit une composition ; un groupe organisé a ses propres dates, cours et enseignants.
- Cours, part d’autonomie et périodes supplémentaires restent séparés. Le total organisé additionne ces champs des cours du groupe. Si une composante manque, le total n’est pas inventé.
- Pour les enseignants, le total encodé additionne les attributions, remplacements inclus : ce n’est ni un horaire hebdomadaire ni un ETP. Aucune conversion automatique en heures de 60 minutes.
- Durée calendaire : début et fin inclus. Temps restant : différence entre fin et date de la photographie, hors jour de référence. Ce n’est pas un nombre de périodes restantes. Avant le début, le délai jusqu’au démarrage est affiché.
- L’effectif d’un groupe compte les personnes distinctes sans date de sortie ; cela n’atteste pas une présence. Les fiches conservent aussi les inscriptions avec sortie.
- Les rattachements aux sections peuvent être multiples ; leurs effectifs ne s’additionnent pas. Un cours sans attribution n’est pas automatiquement un poste vacant.

## Fichiers

Dossier rangé le 16/11/2026 : à la racine, seulement la page, le lanceur, `Donnees` et `_archives`.

```text
Pilotage_IFC.html                    interface (page principale)
Ouvrir le pilotage IFC.bat           lanceur : extraction puis ouverture
Donnees/INSTRUCTIONS.md, CONTEXTE.md, README.md
Donnees/assets/app.js                navigation, filtres et tableaux
Donnees/assets/gestion.js            fiches, liens, catalogue, dates et périodes
Donnees/assets/parcours.js           onglet Parcours des formations
Donnees/assets/parcours-formations.js  correspondance formations / groupes Gips
Donnees/assets/queries.js            neuf requêtes
Donnees/assets/export.js             export XLSX autonome
Donnees/assets/*.css                 présentation (style, gestion, queries, director, parcours)
Donnees/data/data.js                 photographie enrichie (personnel)
Donnees/data/status.js               état de l’actualisation
Donnees/data/actualisation.lock      verrou technique vide
Donnees/data/excel_*.json            données de l’export Excel des UE
Donnees/scripts/extract.ps1          extraction PowerShell 32 bits
Donnees/scripts/source.txt           emplacement de la source
Donnees/scripts/*excel*, export_ue.py  export Excel des UE
Donnees/exports/                     classeurs Excel horodatés
Donnees/tests/                       contrôles, exports et captures
_archives/                           versions précédentes, chacune avec son motif
```

## Source et fiabilité

Source : `W:\ec262027.mdb`, configurée dans `Donnees/scripts/source.txt`. Les autres chemins de production sont relatifs. Prérequis : Windows, accès à W:, ACE OLEDB 12.0 en 32 bits, Edge ou Chrome.

Coordonnées, naissance, diplômes et fonctions sont inclus à la demande du 06/11/2026. Les champs exclus (mots de passe, numéros nationaux, comptes bancaires, données sociales/médicales) ne sont pas extraits. Données et exports de contrôle restent sur le réseau de l’école. Aucun appel Internet ni bibliothèque distante.

La copie temporaire dans `data/` est ouverte en lecture seule. Taille et date sont vérifiées avant/après copie, avec trois tentatives maximum, puis identifiants et liens d’inscription sont contrôlés. Cela ne constitue pas une garantie transactionnelle de sauvegarde pendant des écritures concurrentes.

Une erreur conserve la photographie précédente. Un verrou empêche les exécutions simultanées. La copie est supprimée après fermeture du moteur. Une interruption brutale peut laisser un fichier `_travail_*.mdb`, à vérifier sur le réseau.

Structure compatible `schemaVersion=1` ; `meta.profileVersion=2` identifie les champs enrichis. Avec une ancienne extraction, l’interface demande de relancer le lanceur.

## Contrôles

Extraction seule :

```powershell
& "$env:windir\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File .\Donnees\scripts\extract.ps1
```

Tests de développement : `Donnees/tests/gestion.cjs` (ou `browser.cjs`) et `Donnees/tests/queries.cjs`, avec le dossier projet (racine, pas `Donnees`) en argument. `verification.ps1` prend aussi la racine en `-Root`. Ils nécessitent Node et Playwright, pas l’utilisation quotidienne. `model.cjs` vérifie dates, périodes et adresses fictives. `export_fiches.py` compare l’export à la photographie sans afficher les coordonnées. `verification.ps1` contrôle échec, verrou et nettoyage.

Finances, interprétation des résultats scolaires et suivi détaillé des absences restent hors de cette version.

## Export Excel des UE

Le classeur Donnees/exports/UE_IFC_2026-11-08_181739.xlsx contient les UE organisees, dates filtrables, cours, enseignants et periodes. Dans Debut ou Fin : Filtres chronologiques > Entre / Avant / Apres. Les filtres se cumulent. Les jours/heures ne sont pas encore relies de facon fiable et sont exclus.

Regeneration, depuis le dossier Donnees : lancer scripts/extract_excel.ps1 avec PowerShell 32 bits et -Root . ; puis python scripts/export_ue.py . ; recalculer avec scripts/valider_excel.ps1 -Root . ; verifier avec python scripts/check_excel.py . . Ici, la racine passee aux scripts est Donnees. Necessite Python/openpyxl et Excel. Le script de copie temporaire travaille uniquement sur le reseau. Chaque export porte un horodatage ; aucun ancien export n'est supprime.


## Parcours interne alimente par Gips
Le menu Parcours des formations affiche maintenant un onglet interne de Pilotage_IFC.html, sans autre page ni iframe. Dates, intitules et cours proviennent de window.DATA, donc de la photographie produite par le lanceur habituel. Aucune nouvelle extraction effectuee pendant cette integration.
Les 149 groupes Gips sont inclus : 135 relies aux formations du tableau utilisateur, 14 visibles dans Groupes Gips a rattacher. Table de correspondance : Donnees/assets/parcours-formations.js. 21 references du tableau sans correspondance figurent dans References a rapprocher. Ne pas leur attribuer de dates supposees. Les nouvelles organisations Gips non mappees restent visibles a rattacher.
Ancien HTML externe archive. Tests Edge : presence de tous les groupes, navigation interne, filtre terminees depuis, detail et retour valides. Cette integration remplace la description anterieure du parcours Excel independant.

