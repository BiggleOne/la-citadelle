# Dotation IFC

Outil de ventilation des périodes des UE entre la dotation, les conventions et le FSE, par année civile. Il calcule ce qui reste sur l'enveloppe de dotation.

## Utilisation

1. Double-cliquer sur **Mettre à jour depuis Gips.bat**, choisir la base Gips de l'année (ex. `W:\ec262027.mdb`). La page s'ouvre ensuite dans Edge.
2. Cliquer sur **Ouvrir le dossier**, choisir ce dossier, accepter la modification des fichiers.
3. Saisir votre nom en haut, l'enveloppe de chaque année civile, puis ventiler les UE.

Pour consulter ou saisir sans nouvelle extraction : ouvrir directement **Dotation IFC.html** dans Edge ou Chrome.

## Fichiers

| Fichier | Rôle |
|---|---|
| `Dotation IFC.html` | La page de travail |
| `Mettre à jour depuis Gips.bat` | Choix de la base et extraction des UE |
| `Dotation_IFC.xlsx` | **Les saisies** : ventilation (onglet Ventilation) et enveloppes (onglet Enveloppes). Écrit par la page, lisible dans Excel 2013 |
| `data/gips_AAAA-AAAA.json` | Photographie des UE extraites de Gips, une par année scolaire. Se régénère avec le .bat |
| `_archives/` | Copie de Dotation_IFC.xlsx à chaque session d'enregistrement |
| `_scripts/extract.ps1` | Extraction (PowerShell 32 bits, lecture seule). `base.txt` retient la dernière base choisie |
| `assets/xlsx.full.min.js` | Librairie Excel locale |
| `_tests/page.cjs` | Test automatique de la page (Node + Playwright, développement uniquement) |
| `Dumeunier/` | Dossier personnel, hors outil |

## Règles de calcul

- Périodes à couvrir = (cours + autonomie + encadrement de stage) × 1 en SI, × 1,25 en SS. Le stage étudiant (et les périodes étudiant des épreuves intégrées) n'est pas compté.
- N = première année civile de l'année scolaire (2026 pour 2026-2027).
- UE qui commence et finit la même année civile : tout sur cette année, l'autre case est grisée.
- UE à cheval : proposition au prorata des jours (début au 31/12, puis 01/01 à la fin), arrondie à la période, modifiable.
- Convention et FSE ne consomment pas la dotation.
- Dotation utilisée d'une année civile = Dotation N des UE de l'année scolaire N + Dotation N+1 de l'année scolaire N-1.
- Reste d'une UE = à couvrir - (dotation + convention + FSE). Doit valoir 0.
- Une UE exclue (⊘) reste visible, grisée, mais n'entre dans aucun total. Même bouton pour la réintégrer.
- Tri par colonne (clic sur l'en-tête, dont N° admin). Filtre Section et option « Grouper par section » avec sous-totaux. Une UE rattachée à deux sections apparaît dans les deux groupes, mais n'est comptée qu'une fois dans le total général.

## Tables Gips utiles (lecture seule)

| Table | Usage |
|---|---|
| `T Groupes`, `T Classes`, `T Bibli Form`, `TA Niveaux` | UE, n° admin, niveau, périodes, dates (extraites) |
| `T Unités`, `T Sections` | Sections (extraites) |
| `T Organisations.Financ-Org`, `TA Financement` | Type de financement par UE : D, C, F, E (pas encore utilisé) |
| `T Dotation Résultats` | Totaux SD / JJ calculés par Gips (vide au 10/11/2026) |

## Nouvelle année scolaire

Lancer le .bat et choisir la nouvelle base (ex. `ec272028.mdb`). L'année est déduite du nom du fichier. Les années précédentes restent dans le sélecteur et dans Dotation_IFC.xlsx.
