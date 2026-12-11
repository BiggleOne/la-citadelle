# Cartographie des formations - IFC Ixelles

Tableau de bord de la grille officielle des sections (dossiers pédagogiques de la promotion sociale) : UE, cours, périodes de cours et d'autonomie, stages, épreuves intégrées, prérequis.

## Ouvrir

Double-cliquer sur `Cartographie des formations.html` (Edge ou Chrome). Rien à installer.

## Ce que la page montre

La page se présente comme un plan de métro : chaque section est une ligne de couleur, chaque UE une station.

- **Choisir une ligne** : bouton « ☰ Lignes » (ou touche L). Toutes les lignes, rangées par famille, avec leurs UE, leurs périodes et un point de contrôle (vert : conforme au dossier ; orange : non vérifiable). En haut de chaque section, les autres lignes de la même famille sont accessibles en un clic.

- **Vue d'ensemble** : le « spectre » des volumes. La longueur de chaque ligne suit ses périodes (trait épais pour l'étudiant, trait fin pour le professeur). On y trouve aussi les lignes en projet.
- **Section > Plan du réseau** : les stations, dont la taille suit les périodes, avec les prérequis en voies, les UE au choix en capsule et l'épreuve intégrée en terminus. Un clic sur une station allume son itinéraire et ouvre sa fiche. On peut zoomer et faire glisser le plan.
- **Section > Composition** : une barre par UE, découpée cours par cours, avec l'autonomie hachurée et les stages rayés. Les totaux sont calculés à chaque niveau.
- **Section > Tableau des cours** : une ligne par cours, prête à imprimer.
- **Fiche UE** (tiroir à droite) : périodes étudiant et professeur, lien vers le dossier pédagogique sur le site du CPEONS, composition, itinéraire (avant et après), capacités, titre qui en tient lieu, source.
- **Dossier pédagogique** : en tête de section et dans la fiche UE, un lien ouvre la fiche officielle sur cpeons.be (fichier Word ou PDF, dates, périodes). Une alerte s'affiche si le CPEONS a une version plus récente, un dossier clôturé ou d'autres périodes. Pour les dossiers de langue génériques « XX », un bouton par langue enseignée (néerlandais, français).
- **Recherche** : Ctrl K ou `/`, par intitulé d'UE, de cours, par code ou par n° administratif.
- **N° administratif** : numéro IFC de l'UE (catalogue Gips), affiché à côté du code officiel.
- **Thème** : clair par défaut, bouton « Sombre » dans le bandeau.
- **Exports** : CSV pour Excel, pour la section affichée ou pour tout.
- L'adresse garde la vue en cours (par ex. `...html#AE/plan/985219U21D1`) : on peut la mettre en favori.

## Structure

```
Cartographie des formations.html   page principale
Fonctions des cours IFC déidératas.xlsx   fichier du Directeur (désidératas des professeurs, copie de T:\Ecole_IFC_Direction), pas utilisé par la page
Donnees/
  INSTRUCTIONS.md, CONTEXTE.md, README.md
  data/index.js                    liste des fichiers de données + familles restantes
  data/numeros-admin.js            code UE -> n° administratif IFC (généré depuis Gips, ne pas modifier)
  data/cpeons.js                   code -> n° de fiche du dossier sur cpeons.be (généré, ne pas modifier)
  data/auxiliaire-enfance.js       données par famille
  data/langue-des-signes.js
  data/technicien-bureau.js
  data/educateur.js
  data/cess-cesi.js
  data/beps-suite-gestion.js
  data/alphabetisation.js
  data/langues.js
  data/interpretation-lsfb.js
  scripts/extraire.py              extraction texte des .doc/.docx/.pdf (Word + PyMuPDF)
  scripts/cles.py                  repère en-tête, capacités préalables, horaire minimum
  scripts/numeros_admin.py         régénère numeros-admin.js depuis le catalogue Gips de l'App IFC
  scripts/liens_cpeons.py          relève les fiches CPEONS et signale les nouvelles versions (cpeons.js)
  scripts/codes.cjs                liste les codes UE et sections tels que la page les voit (utilisé par liens_cpeons.py)
  tests/page.cjs                   test automatique (Playwright + Edge)
_archives/
```

## Commandes utiles

```
python -I Donnees/scripts/extraire.py "T:\Ecole_IFC\Dossiers pédagogiques" "<dossier temporaire>" "<famille>"
python -I Donnees/scripts/cles.py "<dossier temporaire>\*.txt"
python -I Donnees/scripts/numeros_admin.py
python -I Donnees/scripts/liens_cpeons.py [educateur.js ...]   (sans argument : toutes les familles, une recherche toutes les 4 s)
node Donnees/tests/page.cjs "<dossier du projet>" "<dossier des captures>" ["<nom du fichier html>"]
```

Le test vérifie les totaux, le plan, la fiche UE, la recherche, l'export CSV et l'affichage mobile, puis prend des captures.

## Sections cartographiées

| Famille | Section | Statut |
|---|---|---|
| Auxiliaire de l'enfance | Auxiliaire de l'enfance (985210S20D1) | Conforme |
| Langue des signes | Niveau moyen | Composition à confirmer |
| Langue des signes | Niveau approfondi (843212S20D1) | Conforme, UF 1997 à vérifier |
| Langue des signes | Ateliers de conversation LSFB | UE isolées |
| Technicien de bureau | Technicien/Technicienne de bureau (715501S20D3) | Conforme |
| Educateur | Educateur (983015S20D1) | Conforme |
| CESS et CESI | Complément de formation générale, CESS (041700S20D3) | Conforme |
| CESS et CESI | Idem avec langue étrangère (041704S20D1) | Conforme |
| CESS et CESI | CESI : Formation générale (3 UE, sans dossier de section) | Groupe d'UE |
| Langue des signes | Interprétation en langue des signes belge (supérieur, 1999, scans) | Composition à confirmer |
| BEPS | Secourisme, réanimation pédiatrique | UE isolées |
| Suite Office | Introduction à l'informatique, EAO, tableur, PowerPoint et Outlook (convention) | UE isolées |
| Connaissance en gestion | Connaissances de gestion de base (715601S20D3) | Conforme |
| Alphabétisation | Niveaux 1, 1A, 1B, 2, 3, 4 + 2 UE de français | UE isolées |
| Langues | Niveau élémentaire, intermédiaire (+ UF7 épreuve), avancé, ateliers, langue en situation, initiation, FLE (UEDA/UEDB) | Dossiers génériques « XX » |
