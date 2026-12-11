# Suivi des élèves - IFC Ixelles

Parcours de chaque étudiant dans l'école, dessiné comme un plan de métro : une ligne par section, une station par UE, colorée selon le résultat.

## Ouvrir

Double-cliquer sur `Suivi des élèves.html` (Edge ou Chrome). Rien à installer.

## Ce que la page montre

Design v2 (référence : `Donnees/docs/design-v2/README.md`).

- **Identité** : n° de première inscription, naissance, année d'arrivée, ligne principale.
- **Trois cartes** : Progression dans la ligne principale (barre par état), En ce moment (inscriptions de l'année), Prochaines étapes (UE à reprendre, accessibles, bloquées, et ce qu'il reste avant l'épreuve intégrée).
- **Points à vérifier dans Gips** : À corriger, À vérifier, Info (réinscription à une UE réussie, autre version du dossier, résultat manquant, valorisation probable, autre établissement).
- **Plan de ligne** : vert réussie ✓, rouge en échec ✕, bleu inscrite cette année ●, rouge cerclé de bleu réinscrite après échec ↻, blanc cerclé d'ambre résultat non encodé ou contradictoire dans Gips ?, blanc pointillé jamais inscrite. Voie verte = prérequis réussi. Écran étroit : ligne verticale. Sous le nom de la section : depuis quand l'étudiant y est (date de début de sa première UE), la première UE, et s'il y est inscrit cette année.
- **Fiche UE** : pour chaque inscription, dates du groupe, date d'inscription, date de sortie, les deux sessions, la base Gips d'où vient le résultat et, s'il existe, l'historique repris.
- **Autres lignes touchées** : sections avec une ou deux UE suivies, en mini-ligne.
- **Récap par année scolaire** : UE de l'année, compteurs, cumul dans la section, périodes réussies.
- Clic sur une station, une étape, une pastille : fiche de l'UE (accès, inscriptions et résultats). Échap pour fermer. Recherche d'un étudiant : Ctrl K.

La page s'ouvre sur la liste des étudiants : recherche par nom, prénom ou n°, et filtres « Inscrits cette année », « Anciens (5 ans) », « Archives », « Tous ».

## Mettre à jour

1. **Actualiser** : double-cliquer sur `Donnees/scripts/Actualiser.bat`. Il lit les 5 dernières bases Gips (lecture seule), seulement celles qui ont changé. Environ 1 minute pour les 5 bases, quelques secondes si rien n'a bougé. Puis recharger la page (F5).
2. **Retrouver un ancien étudiant (plus de 5 ans)** : double-cliquer sur `Donnees/scripts/Rechercher un ancien étudiant.bat`, taper le nom (ou le n° de première inscription). Il fouille les anciennes bases (environ 1 minute) et ajoute la personne à l'appli, classée « Archives ». Recharger la page (F5).
3. Grille officielle, après un changement dans la cartographie : `python -I "Donnees/scripts/synchro_carto.py"`.

## Structure

```
Suivi des élèves.html          page principale
Donnees/
  INSTRUCTIONS.md, CONTEXTE.md, README.md
  data/eleves.js               chargeur des données (généré, ne pas modifier)
  data/bases/ecAAAAAA.js       une base annuelle extraite (5 dernières années) + etat.json (bases déjà lues)
  data/archives/               anciens étudiants ajoutés à la demande (archive_<n°>.js) + liste.js
  carto/                       copie de la grille officielle (chargeur.js + fichiers de la cartographie)
  scripts/extraire_gips.ps1    actualisation (5 ans) et recherche d'archives (-Archive)
  scripts/Actualiser.bat       lanceur 32 bits de l'actualisation
  scripts/Rechercher un ancien étudiant.bat   lanceur de la recherche d'archives
  scripts/source.txt           dossier des bases Gips (W:\)
  scripts/synchro_carto.py     copie de la cartographie
  docs/design-v2/              maquette de référence (README, prototype HTML + support.js)
  tests/page.cjs               test automatique (Playwright + Edge)
_archives/
```

## Commandes utiles

```
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File Donnees\scripts\extraire_gips.ps1 [-Tout] [-Annees 5]
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File Donnees\scripts\extraire_gips.ps1 -Archive [-Nom "..."] [-NoInit 12-00345]
python -I Donnees/scripts/synchro_carto.py
node Donnees/tests/page.cjs "<dossier du projet>" "<dossier des captures>"
```

## Contrôler la fraîcheur des données
Le bas de page affiche le bilan du dernier traitement et les dates d'extraction par année. En cas de lecture partielle, le détail est ouvert et indique les données conservées ou indisponibles. Avant la première actualisation avec le nouveau script, le bilan est indiqué comme non disponible : les dates d'extraction existantes restent consultables. Si le dossier source est inaccessible, recharger la page pour afficher l'échec daté. Les données restent disponibles. Le signalement est effacé après une actualisation terminée ; son bilan peut encore être partiel. Le fichier Donnees/data/actualisation.js est généré par le script.

## Vérifier les règles métier
Exécuter : node Donnees/tests/metier.cjs. Les 19 cas fictifs vérifient les sessions, délibérations, abandons, contradictions, résultats absents et correspondances de codes. Le test retourne un échec si une règle contrôlée ne correspond plus au résultat attendu. Les résultats absents ou contradictoires sont affichés avec un point d'interrogation et ne comptent pas comme échecs.

## Retrouver les anomalies
Choisir Dossiers à vérifier dans la liste, puis saisir un nom ou un numéro pour affiner. Le filtre couvre toutes les années chargées et exclut les simples informations. Chaque carte indique le nombre de points à examiner. Ouvrir la carte affiche les alertes ; le retour à la liste conserve la recherche et le filtre.

## Coordonnées et diplômes
Dans un dossier, ouvrir Coordonnées administratives et diplômes, après les cartes de synthèse et les points à vérifier. Les champs proviennent de la fiche Gips la plus récente, dont l'année et la base sont affichées. Non renseigné signifie que ce champ est vide, pas qu'une ancienne coordonnée est encore valable.
Le titre déclaré à l'entrée peut contenir un diplôme, une équivalence ou un test d'admission. La rubrique IFC ne présente que les inscriptions dont la case Diplôme est cochée ; son absence ne prouve pas l'absence de diplôme obtenu. Ces rubriques sont consultatives : corriger les informations dans Gips puis lancer Actualiser et recharger la page.

## Lecture compacte des parcours
Les noms courts facilitent la consultation. Survoler un libelle ou ouvrir la fiche UE pour lire le nom officiel. Deplier les autres options avec leur bouton ; ouvrir une section secondaire par son en-tete. Le recap affiche le cumul par section, les annees sans inscription et un bouton de depliage au-dela de dix pastilles. Les dates d extraction restent disponibles en bas de page.

## Consulter les plans

Les plans partagent le meme cadre et la meme taille de texte, sans zoom automatique. Educateur et Auxiliaire de l'enfance se lisent de gauche a droite sur grand ecran. Sur ecran etroit, la presentation devient verticale.

Cliquer sur Agrandir le plan pour ouvrir la vue dediee ; utiliser Fermer ou Echap pour revenir au dossier. Les stations permettent d'ouvrir les fiches UE.

La version validee est dans le HTML principal a la racine. Donnees/tests/essai-cadres-coherents.html reste une previsualisation de travail, pas le fichier a utiliser au quotidien.
