# App IFC

Relier l'offre de l'IFC de bout en bout : UE et cours, sections, numéros d'organisation, financement, horaire, périodes par année civile, dotation et encodage Gips.

État au 16/11/2026 : tout passe par **Hub IFC.html** (contrôle de l'année, dotation, préparation de l'année suivante, encodage Gips, suivi du projet). La bascule vers l'outil horaires reste manuelle, après validation. Le suivi étape par étape est dans le menu « Suivi du projet » du hub, le détail dans `CONTEXTE.md`.

## Organisation des dossiers

```text
04 - App IFC/
  Hub IFC.html          la seule page à ouvrir (Directeur et éducateur)
  Fichiers du hub/      tout le reste : ce README, données, saisies, archives, scripts, tests

04 - App IFC TEST/      bac à sable séparé pour essayer
  Hub IFC (TEST).html
  Fichiers du hub/      copie des données, essais, « Remettre le test à zéro.bat »
```

## Utilisation

1. Double-cliquer sur **Fichiers du hub\Mettre à jour les données.bat** : copie de l'horaire en service, des enveloppes de l'outil Dotation, puis extraction de la base Gips choisie (lecture seule). Le hub s'ouvre ensuite.
2. Dans **Hub IFC.html**, cliquer sur **Ouvrir le dossier** et choisir `04 - App IFC` (le hub trouve seul « Fichiers du hub »). Saisir son nom en bas du menu.
3. Le **tableau de bord** résume tout et liste ce qui est à faire.

Menu :

| Partie | Rubrique | Rôle |
|---|---|---|
| Année en cours | Contrôle horaire / Gips | Horaire (en service ou préparation) comparé à Gips par organisation : répartition proposée / retenue, dates, tableau d'encodage |
| | Dotation | Dotation, convention, FSE et heures cabinet par année civile, enveloppes reprises de l'outil Dotation |
| Préparer l'année suivante | Année et congés | Création de la préparation, rentrée, fin, congés, sections et créneaux |
| | Offre de formation | Organisations (UE du catalogue + section), financement, encadrants, cours et professeurs |
| | Grille horaire | Peindre les cours, Maj + clic pour prolonger jusqu'au volume officiel |
| | Contrôles et bascule | Contrôles de la préparation, fichier pour l'outil horaires |
| | Encodage Gips | Tableau général à encoder dans la nouvelle base Gips, export Excel |
| Projet | Suivi du projet | Ce qui a été fait, prochaines actions, questions ouvertes |

## Nouvelle année : le parcours

1. **Année et congés** : créer la préparation (ex. 2027-2028) avec « Mes sections, sans organisation » (sections, créneaux et congés repris, aucune UE). Remplacer les congés « à vérifier » par le vrai calendrier.
2. **Offre de formation** : « Ajouter une UE du catalogue » (base Gips actuelle) et choisir la section. Le n° d'organisation proposé est le premier libre : même UE dans une deuxième section = organisation 2. Compléter les professeurs.
3. **Grille horaire** : construire l'horaire section par section.
4. **Encodage Gips** : n° admin, UE, n° d'organisation, groupe Gips, dates, périodes par année civile, détail par cours Gips. « Exporter pour Gips » : `Encodage_Gips_AAAA-AAAA.xlsx`.
5. **Contrôles et bascule** : « Créer le fichier de bascule » : `_exports\bascule_AAAA-AAAA\donnees.js` et `LISEZ-MOI.txt`. Installation dans `T:\Ecole_IFC\02. Horaire\Prive` à la main, avec sauvegarde, après validation.

Autres points de départ possibles : copie de l'horaire en service décalée de 52 semaines, mêmes cours avec grille vide, ou tout vide.

## Bac à sable

`T:\Ecole_IFC_Direction\04 - App IFC TEST` : **Hub IFC (TEST).html**, même outil, menu brun et bandeau TEST. Il a sa propre mémoire du dossier et ne s'ouvre que sur un dossier qui contient `DOSSIER DE TEST.txt` ; le vrai hub refuse ce dossier. « Remettre le test à zéro.bat » efface les essais (avec confirmation). Le bandeau TEST permet de comparer quatre dispositions du hub (actuelle, menu du parcours, par tâches, deux années) ; le vrai hub reste sur l'actuelle. Pour adopter une disposition dans le vrai hub : changer la valeur par défaut de `DISP` dans `_scripts/hub_gabarit.html`, puis reconstruire. Mise à jour du code et des données du test, sans toucher aux essais : `python _scripts\creer_test.py`.

## Enregistrements

| Fichier (dans « Fichiers du hub ») | Contenu |
|---|---|
| `App_IFC.xlsx` | Saisies du contrôle : retenu N, dates retenues, encadrants, financement interne, écarts acceptés, notes ; enveloppes saisies |
| `Preparation_AAAA-AAAA.xlsx` | Une préparation d'année : Année, Congés, Sections, Organisations, Cours, Séances, Journal |
| `_archives/` | Copie des classeurs à chaque session d'enregistrement ; fichiers qui ne servent plus, par date, avec un LISEZ-MOI.md |
| `_exports/` | Fichiers de bascule `bascule_AAAA-AAAA` |

Une seule personne à la fois enregistre : si un classeur a été modifié ailleurs entre-temps, la page refuse d'écrire. Fermer les classeurs dans Excel pendant le travail dans le hub.

## Règles de calcul

- Clé : code école `4EAC1-2-A` = groupe Gips `024EAC1A`. Les lignes de l'horaire qui portent le même code forment une seule organisation. Comparaison sans tenir compte de la casse ni des espaces autour des tirets.
- **Officiel** = cours + autonomie du catalogue Gips, sans les périodes de l'étudiant (cours `ETUD`, `STET`, `PEET`), × nombre d'encadrants (1 par défaut ; multiple repris de Gips, ex. épreuve intégrée à 2 professeurs).
- **Proposé N** = officiel × part des périodes planifiées dans l'année civile N (durée ÷ 50 min, 2e session exclue ; stage : 1 par séance), arrondi. N+1 = officiel - N.
- **Retenu** : saisie, sinon Gips s'il est encodé, sinon la proposition.
- **Dates retenues** : saisie, sinon dates Gips, sinon première et dernière séance (2e session exclue).
- **Statuts du contrôle** : Conforme ; Horaire ≠ Gips ; À corriger dans Gips ; Pas dans Gips ; Sans séance ; Hors catalogue. « Accepter l'écart » est mémorisé avec une empreinte : si l'horaire ou Gips change, la ligne revient à revoir.
- **Encodage Gips** : organisation « À compléter » si l'horaire manque ou est incomplet (planifié < officiel - 1, hors stages) ou si le financement Gips manque. Partage par cours Gips selon les proportions du catalogue (cours et autonomie), arrondi pour que le total tombe juste ; si le retenu égale Gips, le partage déjà encodé est repris.
- **Dotation** : retenu × 1,25 en SS, × 1 en SI. D : dotation. F : % Gips en FSE (50 % par défaut), reste en dotation. C : % Gips en convention (100 % par défaut), reste en dotation. K : heures cabinet. Dotation d'une année civile = part de l'année scolaire affichée + part de l'autre année scolaire quand elle existe.

## Technique (dans « Fichiers du hub »)

| Élément | Rôle |
|---|---|
| `_pages/` | Pages sources des modules (contrôle et dotation, préparation, suivi), utilisables seules |
| `_scripts/construire_hub.py`, `_scripts/hub_gabarit.html` | Construction de `..\Hub IFC.html` à partir des pages |
| `_scripts/creer_test.py` | Crée ou met à jour le dossier de test |
| `_scripts/extraire_gips.ps1` | Extraction Gips (PowerShell 32 bits, copie temporaire supprimée ensuite). `base.txt` retient la dernière base |
| `data/` | Copies régénérées par le .bat : `horaire_donnees.js`, `gips_AAAA-AAAA.json` (catalogue, organisations, groupes, cours organisés, niveaux ; aucune table de personnes), `dotation_ifc_copie.xlsx` |
| `_tests/` | Tests automatiques (Node + Playwright, dossiers virtuels du navigateur, n'écrivent rien dans le dossier) |
| `assets/xlsx.full.min.js` | Librairie Excel locale |

**Ne pas modifier `Hub IFC.html` à la main.** Après une modification d'une page de `_pages` ou du gabarit :

```text
python _scripts\construire_hub.py
python _scripts\creer_test.py
node _tests\hub.cjs "<04 - App IFC>" "<captures>"
node _tests\encodage.cjs "<04 - App IFC>" "<captures>"
node _tests\protection.cjs "<04 - App IFC>" "<04 - App IFC TEST>"
```

(autres tests : `page.cjs`, `preparation.cjs`, `dotation.cjs`). Si `Hub IFC.html` est ouvert dans Edge, il est verrouillé : le fermer avant de reconstruire.

## Sources (lecture seule)

| Source | Emplacement | Contenu utile |
|---|---|---|
| Base Gips | `W:\ec262027.mdb` | Catalogue, organisations, financement, cours organisés, périodes SD / JJ |
| Outil horaires | `T:\Ecole_IFC\02. Horaire\Prive\donnees.js` | Sections, cours, séances datées |
| Dotation | `T:\Ecole_IFC_Direction\03 - Dotation` | Enveloppes, ventilation Dotation / Convention / FSE |
| Pilotage | `T:\Ecole_IFC_Direction\02 - Gips Dir` | Extraction Gips détaillée |
| Suivi IFC | `T:\Ecole_IFC\03. Organisation de l'année` | Échéances DocA, Doc 1 & 2, Doc 1D |
| Excel éducateur | `T:\Ecole_IFC_Direction\Prévision périodes  2027.xlsx` | Méthode actuelle, feuille `Dot 2026 2027 par section Off` |
