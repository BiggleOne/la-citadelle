# IFC Évaluations

Deux portes d’entrée, pas plus :

- **Direction et secrétariat, sur T:** le raccourci **Ouvrir IFC Évaluations**, à la racine du dossier. Il relit la base GIPS (une dizaine de secondes), puis ouvre la page [IFC Évaluations](../IFC%20Evaluations.html) dans Chrome ou Edge. La page seule s’ouvre aussi directement, avec le dernier extrait.
- **Enseignants, sur le site :** [Évaluation IFC](https://ifc.ixelles.be/evaluation-ifc/). Ils se connectent avec Microsoft et encodent leurs A / NA, leurs justifications et leurs points.

## Projet Espace profs IFC

À terme, « Mes évaluations » sera accessible depuis l’accueil privé de l’Espace profs, à côté de « Mes horaires », dans une seule extension WordPress et avec une connexion Microsoft commune. Le troisième module reste réservé pour plus tard, sans affichage. Les enseignants continueront à ne voir que les groupes et cours qui leur sont attribués. En attendant, les deux accès ci-dessus restent valables.

## La page de la direction

| Onglet | Ce qu’on y fait |
|---|---|
| Accueil | État de l’extrait GIPS, des grilles et de l’encodage ; liste de ce qui reste à faire. |
| Grilles des UE | Préparer les grilles par section, enregistrer sur T:, publier pour les enseignants. **Grilles vierges (PDF)** : une page A4 paysage par grille, toutes ou celles de la section filtrée. |
| Suivi et Conseil | Avancement de tous les groupes publiés ; pour un groupe : bilans, décisions (enregistrées d’elles-mêmes d’après les fiches et la motivation des enseignants, modifiables ici), seconde session, réouverture d’une fiche, procès-verbal à imprimer, grilles individuelles de tout le groupe à imprimer (A4 paysage, par session), motivations d’ajournement et de refus (A4, modifiables avant impression), **Saisir les fiches** à la place des enseignants, pour tous les cours, **Clôturer l’encodage** du groupe. |
| Année et comptes | Publier l’année GIPS sur le site, valider les comptes enseignants, voir ce qui est à corriger dans GIPS. |
| Répertoire | Chercher un groupe, un étudiant ou un enseignant dans l’extrait GIPS. Sur la fiche d’un enseignant, **Voir comme ce professeur sur le site** ouvre sa vue en ligne, en lecture seule. |
| Réglages | Site, clé Direction et dossier sur T:, à faire une seule fois par poste. |

Une seule clé, la **clé Direction**, sert à tout ce qui part sur le site : année, grilles, adresses des enseignants, décisions. Elle se crée dans WordPress (**IFC Évaluations › Créer la clé Direction**) et le navigateur la retient, comme pour les horaires. Le dossier sur T: est retenu aussi : le navigateur redemande seulement l’autorisation d’écrire, par un bouton, au début d’une nouvelle session.

Les attributions se corrigent dans GIPS, qui reste la source. La page liste les cours sans enseignant et les adresses école manquantes pour que le secrétariat les corrige.

## Espace enseignant

- **Ordinateur** : la grille du groupe (une ligne par étudiant, A / NA au clic ou aux touches A et N) et, à droite, le panneau de l’étudiant ouvert (justifications, points tapés au clavier, Valider et suivant). Un seul défilement ; la barre du haut reste collée, avec le menu « Groupe » (rangé par section, puis promotion) : pas de blocs « Mes groupes » sur cet écran.
- **Téléphone** : une fiche par étudiant (critères par acquis, jauge des points) et une barre en bas avec quatre écrans : Groupes (les groupes en blocs, par section), Étudiants, Encoder, Aide. Dans Étudiants et Encoder, une ligne collée en haut rappelle l’UE ouverte (et l’étudiant en cours) ; la toucher ouvre Groupes.
- Choisir un groupe (menu ou bloc) recharge la page sur ce groupe et descend directement à l’encodage.
- Un Non acquis fait apparaître la case **Motivation de l’ajournement** (en seconde session : **du refus**), obligatoire pour valider. Quand toutes les fiches de l’étudiant sont validées, la décision s’enregistre seule ; l’enseignant peut encore corriger jusqu’à la clôture de l’encodage.
- **Date de l’examen** : au-dessus de la grille (sur téléphone, en haut de la liste et de la fiche), une par cours et par session, obligatoire pour valider. Elle date la grille individuelle : une date si tous les cours ont la même, sinon une par cours. La grille ne porte que les signatures des enseignants ; les motivations gardent la case « La direction ».

## Fichiers

- `IFC Evaluations.html` (racine) : la page. Ses scripts : `direction.js` (onglets, réglages, accueil, répertoire), `grilles.js`, `direction-t.js` (année et comptes), `conseil-t.js` (suivi et Conseil), `promotions.js` (promotions de l’école : réglage, classement), `evaluation.js` (calcul des bilans), `apercu-enseignant.html` et `.js` (page enseignant dans un cadre : aperçu d’une grille, impression des grilles d’un groupe, saisie de la direction), styles `tokens.css` (variables communes, à charger en premier), `interface.css`, `grilles.css`, `direction.css`.
- `GIPS/actif.js` : l’extrait actif, nominatif, régénéré à chaque ouverture par le raccourci. Seul l’extrait actif est gardé. **Changer la base GIPS** (dans `GIPS/`) mémorise un autre MDB et son année.
- `grilles-locales.json` : la bibliothèque des grilles sur T:. `grilles-etat.js` en garde un résumé pour l’accueil.
- `promotions-reglage.js` : le réglage des promotions de l’école (codes regroupés, ordre, section de chaque promotion, groupes classés à la main), écrit depuis Année et comptes ; aucune donnée nominative. Les versions remplacées vont dans `_archives/AAAA-MM-JJ_promotions/`.
- `scripts/ouvrir_ifc_evaluations.cmd` : le lanceur ; `scripts/actualiser_gips.ps1` : la lecture GIPS (Java 8 et Python), en une seule machine Java grâce à `scripts/lire-gips.js`.
- `sources/grilles-existantes/` : inventaire des grilles IFC des archives Teams (`RECAP.md`, `inventaire-teams.json`, structure seulement) ; scripts dans `scripts/grilles_teams/` (inventaire.py, recap.py, plan.py, encoder.cjs).
- `wordpress/` : les sources de l’extension. `Maquette.html` et `Repertoire GIPS.html` servent de modèles aux pages du ZIP (page enseignant, répertoire en ligne) et ne s’utilisent plus sur T:.

## Documents

La [fiche pratique des enseignants](docs/Guide%20enseignant%20-%20encoder%20les%20evaluations.html) (une page, à imprimer ou envoyer en PDF).
Le [guide WordPress](INSTALLATION-PILOTE.md) décrit l’installation de la version 1.6.20 et l’ouverture d’une année.
L’[audit du 24 novembre 2026](AUDIT-2026-11-24.md) donne l’état complet et le plan de travail.
Le [guide des comptes](COMPTES-ENSEIGNANTS.md) explique comment inscrire l’adresse Microsoft de chaque enseignant et attribuer une connexion refusée.
Le [guide des grilles](GRILLES-UE.md) décrit la préparation et l’ouverture de l’encodage.
Les intitulés officiels viennent de la Cartographie des formations : `node Donnees/scripts/importer_cartographie.cjs` régénère `data/referentiel-officiel.js` après une mise à jour de la Cartographie.

## Commandes

- `python Donnees/scripts/construire_zip.py` : construit le ZIP de l’extension dans `exports/` (si `python` ouvre le Microsoft Store : `%LOCALAPPDATA%\Python\bin\python.exe`).
- `node Donnees/tests/wordpress.cjs` : rejoue le pilote fictif et le scénario annuel complet dans un WordPress jetable (Playground, cache npx). Il utilise la version de WordPress déjà téléchargée (`%USERPROFILE%\.wordpress-playground`) ; `IFC_WP` en impose une autre. À lancer depuis PowerShell.
- `node Donnees/tests/direction.cjs` : parcours de la page de la direction dans Chrome, site imité et dossier T: simulé, procès-verbal compris. La page y est servie en lecture seule sur 127.0.0.1, car le stockage qui simule T: n’existe pas en `file://`.
- `node Donnees/tests/parcours.cjs` : parcours de la maquette enseignant (grille du groupe sur ordinateur, fiche par élève sur téléphone).
- `node Donnees/tests/accessibilite.cjs` : contrastes réels des couleurs (clair et sombre), noms accessibles, focus visible, cibles de 44 px sur téléphone et zoom 200 %, page enseignant et page T:.
- `node Donnees/tests/essai-encodage.cjs` : en « Voir comme un professeur », l’encodage se fait à l’écran sans aucun envoi au site.
- `node Donnees/tests/sessions.cjs` : seconde session (un cours sans acquis à représenter garde sa fiche de première session), impression par session, « Valider et cours suivant » en saisie de la direction.
- `node Donnees/tests/mes-groupes.cjs` : groupes d’un enseignant rangés par section, puis par promotion : menu sur ordinateur et tablette, blocs sur téléphone seulement ; choisir un groupe mène à l’encodage.
- `node Donnees/tests/barre-telephone.cjs` : sur téléphone, barre d’icônes en bas, un écran par bouton (Groupes, Étudiants, Encoder, Aide), « Valider et suivant » juste au-dessus ; la page ne se décale pas en largeur ; rien sur ordinateur.
- `node Donnees/tests/grille-longue.cjs` : la page enseignant au volume maximal (25 critères en 5 acquis, 7 degrés), en 1366 px, 1100 px et sur téléphone ; en 1366 × 640, la barre et les en-têtes restent collés en défilant.
- `node Donnees/tests/catalogue-gips.cjs` : répertoire en ligne.

Les polices Bricolage Grotesque et JetBrains Mono sont embarquées dans `assets/fonts` (licence OFL) : aucune page n’appelle Google Fonts.
Les versions remplacées sont conservées dans `_archives/`, sauf les extraits GIPS nominatifs.
