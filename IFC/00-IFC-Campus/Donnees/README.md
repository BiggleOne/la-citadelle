# IFC Campus

Regroupement des outils IFC du secrétariat dans un seul dossier, avec un portail commun, un lecteur GIPS unique et une seule extension WordPress pour les enseignants.

## Structure

```
00. IFC Campus\
  IFC Campus.html                   portail du secrétariat (DA IFC)
  LISEZ-MOI.md                      copie de travail, ne pas encoder
  02. Horaire\                      horaire.html (Public, Prive)
  03. Organisation de l'année\      Suivi IFC.html
  04. Suivi des élèves\             Suivi des élèves.html
  05. Evaluation IFC\               IFC Evaluations.html
  06. Présences\                    Présences.html (listes de présence du secrétariat, voir son Donnees\README.md)
  Donnees\
    INSTRUCTIONS.md, CONTEXTE.md, README.md
    copie-travail.js                garde de la copie (bandeau, aucune écriture) : ACTIF = false à la bascule
    config\ifc-campus.json          réglages communs (chemin de la Cartographie)
    assets\design-systeme\          DA IFC (« Design système pragmatique »)
    gips\                           lecteur GIPS unique et ses lanceurs
    extension\                      extension WordPress IFC Campus (sources, constructeur, tests)
    exports\                        ZIP de l'extension
  _archives\
```

## Lecteur GIPS (`Donnees\gips\`)

| Fichier | Rôle |
|---|---|
| `Actualiser-GIPS.ps1` | Lecture seule de la base GIPS (PowerShell 32 bits + ACE OLEDB), une sortie par appli |
| `config.json` | Base de l'année, année scolaire, dossier des anciennes bases, emplacement de chaque sortie |
| `Actualiser GIPS.bat` | Sorties Évaluation et Suivi (secrétariat) |
| `Actualiser GIPS (Direction).bat` | Les 4 sorties, dont Pilotage et Hub (poste Direction) |
| `Rechercher un ancien etudiant.bat` | Suivi : ancien étudiant dans les bases de plus de 5 ans |
| `Changer la base GIPS.bat` | Nouvelle année : met à jour `config.json` (ancienne version archivée) puis relit GIPS |

Sorties : `evaluation` (`05...\Donnees\GIPS\actif.js`), `suivi` (`04...\Donnees\data\`), `pilotage` (`T:\Ecole_IFC_Direction\02 - Gips Dir\Donnees\data\`), `hub` (`T:\Ecole_IFC_Direction\04 - App IFC\Fichiers du hub\data\`).

Ligne de commande (32 bits obligatoire) :

```
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "Donnees\gips\Actualiser-GIPS.ps1" -Sorties evaluation,suivi
```

Options : `-Base`, `-Annee`, `-DossierBases`, `-Cible<Sortie>` (autre dossier de sortie), `-Tout` (Suivi : relire toutes les bases), `-Archive -Nom` (Suivi), `-Configurer`.

## Extension WordPress (`Donnees\extension\`)

- `sources\` :
  - `horaires-ifc.php` : fichier principal d'IFC Campus.
  - `modules\campus\` : l'appli des enseignants (`campus.php`, `campus.css`, `campus.js`), en plein écran sur la page `[ifc_campus]`, avec l'écran « Réglages > IFC Campus » (état des espaces, adresse de retour Microsoft, fiche GIPS ↔ nom de l'horaire). `vitrine.css` : la page d'arrivée colorée (classes `v-`) et l'écran de passage pendant la connexion.
  - `modules\presences\` : listes de présence (`presences.php` : tables `ifcp_*`, routes `ifc-campus/v1/presences…` pour les profs et `presences-t` pour la page T: avec la clé Direction ; `presences.js` et `presences.css` : l'espace « Présences » des profs). Détail dans `06. Présences\Donnees\README.md`.
- `maquette\IFC Campus - maquette 3 dispositions.html` : maquette avec des données fictives. La disposition retenue est `?d=cote`.
- `construire_extension.py` : assemble le ZIP `Donnees\exports\ifc-campus-<version>.zip` (dossier `horaires-ifc/`). Il reprend :
  - le module Horaires (`02. Horaire\Donnees\_wordpress\horaires-ifc\`) ;
  - le module Évaluations (`contenu()` de `05...\Donnees\scripts\construire_zip.py`) ;
  - la DA IFC (`assets\design-systeme\design_system_ifc\tokens.css` et `composants.css`, copiés dans `modules/campus/da/`) ;
  - les polices de la vitrine (`05. Evaluation IFC\Donnees\assets\fonts\`, copiées dans `modules/campus/fonts/`).

  Il n'y a aucune copie de code à entretenir. Le script a besoin de `node` dans le PATH (Node portable, voir plus bas).
- `tests\wordpress-campus.cjs` : 5 scénarios dans WordPress Playground :
  - installation et appli (accueil personnel, correspondance des noms, chaque prof ne voit que ses données) ;
  - présences (`campus-presences.php` : encodage du prof, seulement ses séances, délai, clé Direction, suivi par UE et par prof, récap à l'accueil, aucun e-mail) ;
  - pilote fictif ;
  - année complète ;
  - passage des anciennes extensions et retour arrière.

Versions : `ifc-campus-1.0.0.zip` (accueil en liens, remplacé), `ifc-campus-1.1.0.zip` (appli plein écran, remplacé), `ifc-campus-1.2.0.zip` (Présences et corrections de l'Horaire du 03/12, installé le 07/12), `ifc-campus-1.3.0.zip` (vitrine + bêta, remplacé), `ifc-campus-1.3.1.zip` (correctifs sécurité/fiabilité/mobile + Évaluations 1.7.4 + Horaire 09/12, remplacé), `ifc-campus-1.3.2.zip` (passe DA, polices locales, contrastes AA, finitions portail/iframes et vouvoiement partout ; prête à installer).

Variable `IFC_CAPTURES=<dossier>` : `wordpress-campus.cjs` y garde les pages rendues (`vitrine-*.html`) pour les contrôler à l'écran.

Maquettes : `maquette\IFC Campus - vitrine (maquette).html` (validée, `?e=prof` ou `?e=invite`), `maquette\IFC Campus - accueil (maquette).html` (accueil intérieur en « une », pas retenu pour l'instant).

```
python "Donnees\extension\construire_extension.py"
node "Donnees\extension\tests\wordpress-campus.cjs"
```

WordPress de test : `%USERPROFILE%\Citadelle\Travaux\ifc-campus\playground-memoire.mjs` (WordPress en mémoire, choisi par défaut ; l'outil Playground plante sur ce poste) ou variable `IFC_PLAYGROUND`. Paquets Playground et WordPress en cache : `%USERPROFILE%\Citadelle\Travaux\outils-tests\wp-playground`. Node portable : `%USERPROFILE%\Citadelle\Travaux\outils-tests\node-v26.14.0-win-x64`. Le réseau de l'école impose `NODE_OPTIONS=--use-system-ca`.

## Sources externes

- Cartographie des formations : `T:\Ecole_IFC_Direction\06 - Cartographie formations` (partage Direction, lecture seule).
- GIPS : `W:\ec262027.mdb` (année en cours), `W:\ecAAAAAA.mdb` (années précédentes).

## Tests à rejouer sur la copie

- Horaire : `02. Horaire\Donnees\_tests\*.cjs`
- Organisation : `03. Organisation de l'année\Donnees\scripts\test-ouverture.cjs` (attend le dossier parent)
- Suivi et Évaluation : `Donnees\tests\*.cjs` de chaque module (`page.cjs` du Suivi : `node page.cjs "<dossier du module>" "<dossier des captures>"`)
- Extension : `Donnees\extension\tests\wordpress-campus.cjs`
- GIPS : `%USERPROFILE%\Citadelle\Travaux\ifc-campus\comparer_gips.ps1` puis `comparer_sorties.cjs` (instantané des bases à supprimer après usage)
