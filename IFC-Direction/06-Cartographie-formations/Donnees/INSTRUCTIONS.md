# Instructions - Cartographie des formations

## Objet

Cartographier la grille **officielle** de chaque section de l'IFC, telle qu'elle figure dans les dossiers pédagogiques. On ne mélange pas avec ce que l'école organise réellement (Gips, horaires, App IFC). La comparaison avec l'organisation réelle se fera plus tard, à partir de cette base.

## Sources

- Dossiers pédagogiques : `T:\Ecole_IFC\Dossiers pédagogiques\<famille>`, en lecture seule.
- Toujours prendre la version la plus récente (D2 avant D1, date d'approbation, tableaux de concordance).
- Si une version récente manque dans le dossier, garder l'ancienne, mettre `statut: 'verifier'` et l'écrire dans les notes de la section. Ne rien inventer.
- L'organigramme officiel (« Modalités de capitalisation ») est souvent une image : le regarder en image et vérifier qu'il correspond aux « Titres pouvant en tenir lieu » de chaque UE.

## Numéro administratif

- Il ne figure pas dans les dossiers pédagogiques. C'est le numéro de l'UE dans le catalogue de l'IFC (Gips).
- Il est lu en lecture seule dans le catalogue extrait par l'App IFC (`04 - App IFC\Fichiers du hub\data\gips_*.json`, champ `adm`). Pour le régénérer : `python -I Donnees/scripts/numeros_admin.py`.
- C'est la seule donnée de l'école dans ce projet. Elle sert à identifier une UE, pas à décrire l'organisation réelle.

## Dossiers pédagogiques en ligne (CPEONS)

- La page renvoie vers la **fiche** du dossier sur le site du CPEONS (`https://www.cpeons.be/dossiers-pedagogiques/unite-enseignement/<n>` ou `.../section/<n>`), jamais vers le fichier Word ni vers le T ou le W : la fiche donne le fichier, les dates et les périodes, et marche depuis le site de l'école.
- Les numéros de fiche sont dans `Donnees/data/cpeons.js`, généré par `python -I Donnees/scripts/liens_cpeons.py [fichiers.js]`. Ne pas le modifier à la main.
- Le site coupe les connexions trop rapprochées : le script attend 4 secondes entre deux recherches. Ne pas le relancer en boucle.
- Une nouvelle version d'un dossier a une nouvelle fiche (ex. 750102U21D1 = 5228, D2 = 5229) et l'ancienne reste en ligne. Le script la signale (« nouvelles »), la page l'affiche, mais rien ne change seul : le Directeur valide, on met à jour la cartographie de l'UE, puis on relance le script.
- Seul le dernier chiffre du code est la version (D1, D2, D3). Les autres lettres finales (E, F, W, X, Y, Z…) sont d'autres dossiers (conventions, etc.).
- Dossiers de langue génériques (73XX…) : le script remplace XX par chaque langue enseignée (liste `LANGUES` en tête de `liens_cpeons.py` : 01 néerlandais, 06 français, décision du 20/11/2026 ; plus d'anglais) et la fiche affiche un bouton par langue. Pour reprendre l'anglais, ajouter '02' à `LANGUES` et relancer le script sur `langues.js`.
- Le script lit les codes comme la page les voit (`node Donnees/scripts/codes.cjs`) : seuls les codes affichés comptent, pas ceux cités dans les notes.
- `W:\Dossiers Pédagogiques` n'est pas une source : c'est le dossier où Gips enregistre chaque dossier ouvert depuis Gips.

## Fonctions des cours (en pause, voir CONTEXTE.md)

- Source repérée : Gips, `ec262027.mdb`, lu sur une copie en lecture seule (PowerShell 32 bits, ACE OLEDB). Chemin : `T Bibli Form` (`Code-BF` = code officiel de l'UE, `No-BF`) > `T Classes` (`Form-Cl` = `No-BF`, `No-Cl`) > `T Classes Cours` (`Clas-CC` = `No-Cl`, `Cours-CC`, `NbPér-CC`, `Fonctions-CC`) > `T Cours` (`No-Cours`, `Lib-Cours`). Attention : `RéfDosPéda-BF` n'est pas le code de l'UE.
- Les cours Gips ont des intitulés abrégés ou en majuscules : les rapprocher des cours de la cartographie par intitulé et périodes, et faire relire les cas douteux.
- L'Excel « Fonctions des cours IFC déidératas » contient des noms de professeurs : rien de nominatif sur la page.
- Rien n'est affiché tant que le Directeur n'a pas validé la source et le traitement des incohérences.

## Règles de calcul

- Cours : périodes du tableau « Horaire minimum », cours par cours.
- Autonomie : part d'autonomie (P), au niveau de l'UE.
- UE de cours : total étudiant = total professeur = somme des cours + autonomie.
- Stage et épreuve intégrée : total étudiant = périodes étudiant (code Z), total professeur = encadrement. Les deux sont affichés.
- Section : somme des UE. Pour des UE « au choix » (`alternative`), une seule est comptée.
- Comparer avec le dossier (`totalOfficiel` par UE, `officiel` par section). Un écart doit rester visible, jamais corrigé en silence.
- Pas de conversion en heures : tout en périodes.

## Prérequis

- `prerequis` = liste de groupes : tous les groupes sont exigés (ET), un code suffit dans un groupe (OU).
- Une UE sans prérequis UE : « Accès libre » si les capacités sont « Néant », sinon « Entrée : titre ou test ».
- Épreuve intégrée : il faut avoir réussi **toutes les autres UE de la section** (règlement général des études de l'enseignement pour adultes de niveau secondaire, AGCF du 2/09/2015, art. 11, vérifié le 16/11/2026 sur Gallilex, consolidation au 22/08/2025). Le plan relie donc toutes les UE finales (et les UE seules) à l'épreuve intégrée par une correspondance « ET ».
- Les UE déterminantes (`determinante: true`) ne conditionnent pas l'accès : elles comptent pour 2/3 du pourcentage final, l'épreuve intégrée pour 1/3 (art. 22). Elles servent aussi au délai maximal de 3 ans entre la dernière attestation déterminante et l'inscription à l'épreuve intégrée (art. 11).
- Une UE qui exige plusieurs UE à la fois (plusieurs groupes) apparaît sur le plan derrière une correspondance « ET ». C'est automatique.
- Les UE au choix (même `alternative`) forment une capsule. Pour des paires au choix (langue UE1 puis UE2), on fait deux groupes, et chaque UE2 a pour prérequis l'UE1 de la même langue.
- Les attestations d'UE hors section citées comme « titre pouvant en tenir lieu » (ex. « Informatique : introduction à l'informatique ») vont dans `titres`, pas dans `prerequis`, sauf si l'organigramme officiel les dessine.
- Toujours comparer avec l'organigramme officiel du dossier de section (souvent un dessin Word : l'exporter en PDF avec Word, puis le regarder en image).

## Plan

- Plan vertical si chaque niveau compte au plus 5 UE, horizontal (gauche à droite) au-delà. Les UE seules se placent à côté des UE finales.
- Tracé des voies (exigence du Directeur, 16/11/2026) : aucune voie sur un texte, aucune voie superposée à une autre. Les stations et étiquettes occupent des bandes ; les voies, orthogonales à angles arrondis, ne tournent que dans les couloirs entre bandes, chaque voie distincte sur sa propre file ; une voie qui saute une bande passe par un intervalle libre ou longe le bord. Vérifier chaque nouveau plan en image (capture du plan entier).
- Correspondance « OU » (pastille en pointillé) : une UE qui s'ouvre avec l'une OU l'autre de plusieurs UE distinctes (ex. Alphabétisation niveau 2). Les UE « au choix » d'une même section restent en capsule.
- `statut: 'absent'` : UE connue seulement par un tableau de concordance (dossier absent, périodes inconnues). `remarque` : précision affichée dans la fiche.
- Dossiers génériques de langue (code 73XX…) : la fiche liste les codes réels et les n° IFC des langues du catalogue (XX = 01 néerlandais, 02 anglais, 03 allemand, 06 français).
- `sertDeTitre` sur une section (ex. 'CESI') : la page liste automatiquement les UE de toutes les sections dont les « titres pouvant en tenir lieu » citent ce titre.
- `rang` sur une UE d'une section (0 = première bande) impose son niveau d'affichage sans changer ses prérequis. Exemple : Educateur, approche conceptuelle 3 affichée au niveau des UE « 3 ».

## Ajouter une section

0. Présenter d'abord un topo au Directeur (version, UE, totaux, schéma des prérequis, points douteux) et attendre sa validation avant d'encoder.
1. Extraire le texte : `python -I Donnees/scripts/extraire.py "<Dossiers pédagogiques>" "<dossier temporaire>" "<famille>"`.
2. Repérer les passages utiles : `python -I Donnees/scripts/cles.py <fichiers .txt>`.
3. Créer `Donnees/data/<famille>.js` sur le modèle des fichiers existants et l'ajouter à `FICHIERS` dans `Donnees/data/index.js`. Retirer la famille de `aFaire`.
4. Une UE déjà présente dans le catalogue n'est pas recréée : la section y renvoie par son code.
5. Tester : `node Donnees/tests/page.cjs "<dossier du projet>" "<dossier des captures>"`. Les totaux doivent être « Conforme ».

## Forme

- Pas de charte Ixelles ici (décision du 16/11/2026) : thème « plan de réseau », une couleur par ligne (section), polices Bricolage Grotesque et JetBrains Mono.
- Usage quotidien d'abord : mode clair par défaut, mode sombre par un bouton (choix retenu par le navigateur), animations seulement à la première ouverture, textes contrastés.
- Chaque section peut recevoir `sigle` (2 lettres, pastille de ligne) et `couleur`. Sinon la page les déduit.
- **Intitulés exacts partout** (UE et cours), copiés du dossier pédagogique, y compris l'orthographe d'origine (« Eléments », « Epreuve »). Aucune abréviation, même sur le plan. Seule normalisation : le tiret long devient un tiret simple. Si un dossier est commun à plusieurs langues, garder son intitulé tel quel.
- Pas de tiret long dans les textes.
- La page s'ouvre en double-clic, sans serveur ni installation.
- Quand la page est ouverte dans Edge, le fichier est verrouillé : faire fermer l'onglet avant de la remplacer.
