# CONTEXTE - PIA Accès rapide

## Objectif

Créer une application simple permettant aux enseignants de rechercher un élève et d’ouvrir directement son fichier PIA dans Excel Online.

## Sources communes identifiées

- Liste des élèves : liste SharePoint `EPEP Liste élèves`, déjà utilisée par `Plateforme EPEP/Plateforme-v2.html`.
- Champs utiles : `Titre` ou `Nom`, `Prénom`, `Classe`, `Groupe PP`, `Religion`, `Type d’enseignement` et `Actif` lorsqu’il existe.
- Fichiers PIA : `/PIA - PIT/PIA - élèves` dans la bibliothèque `Documents partagés` du site `https://ixelleseducation.sharepoint.com/sites/EPEP2`.
- Nommage attendu : `Nom Prénom.xlsx`. Le mécanisme existant accepte aussi `Prénom Nom.xlsx` et normalise les accents et la casse.

## Fonctionnement actuel

1. L’utilisateur ouvre l’application depuis le Hub.
2. L’application obtient un jeton Microsoft pour SharePoint.
3. Elle charge tous les élèves actifs de `EPEP Liste élèves`, avec pagination.
4. Elle charge les fichiers Excel du dossier PIA, avec pagination.
5. Elle rapproche les deux sources sans recopier les données dans le HTML.
6. L’utilisateur recherche ou filtre les élèves, puis ouvre le fichier disponible dans Excel Online.

## Interface validée

- Recherche prioritaire par nom, prénom, classe ou groupe PP.
- Filtre rapide par classe.
- Les compteurs ont été retirés pour concentrer l’écran sur la recherche et la liste.
- Tous les élèves restent visibles, y compris sans fichier PIA, afin de repérer les anomalies de nommage ou les fichiers absents.
- Le filtre `Disponibilité` propose `Tous les élèves`, `PIA disponibles` et `PIA manquants`. La valeur par défaut est `Tous les élèves`.
- Les types numériques sont explicités, par exemple `Enseignement de type 1` et `Enseignement de type 8`.
- Données de démonstration entièrement fictives.

## Version courante

`1.1.0` - ajout du menu commun `Aller à…` dans le fichier final le 10 septembre 2026.

## État actuel

- La maquette `PIA-preview.html` est validée.
- `PIA.html` contient la connexion Microsoft et les lectures SharePoint réelles.
- La liste `EPEP Liste élèves` et le dossier PIA sont lus avec pagination Microsoft Graph.
- L’application est ajoutée dans la navigation et la grille de `Le Hub/Hub-v2.html`.
- URL WordPress validée : `https://epep.ixelles.be/connexion/le-hub-epep/pia/`.
- Cette URL est enregistrée comme URI de redirection dans Microsoft Entra ; la connexion Microsoft fonctionne sur la page publiée.
- Le fichier n’effectue que des lectures et n’envoie aucune modification à SharePoint.
- Les trois compteurs ont été retirés de l’affichage pour recentrer l’interface sur la recherche et la liste.
- Le texte secondaire de la sidebar a été retiré et les alignements desktop/mobile ont été harmonisés.
- Tous les élèves restent affichés par défaut ; un filtre facultatif permet d’isoler les PIA disponibles ou manquants.
- Les valeurs numériques du type d’enseignement sont affichées sous la forme `Enseignement de type 1` ou `Enseignement de type 8`.
- Le champ de recherche dispose d’un padding renforcé pour éviter le chevauchement de l’icône dans Elementor.
- Le bouton `Retour au Hub` est remplacé par un menu `Aller à…` donnant accès au Hub, à la Plateforme EPEP, au Conseil de classe et aux Stages ; PIA est identifié comme l’application actuelle.
- Le menu a été contrôlé dans le fichier final sur ordinateur et mobile : affichage dans la fenêtre, fermeture par clic extérieur et touche Échap, sans erreur JavaScript.
- La version locale `1.1.0` doit encore être recopiée dans le widget HTML WordPress pour apparaître sur la page publiée.

## Points d’attention

- Vérifier les élèves sans correspondance avec le nom réel de leur fichier Excel.
- Après chaque modification, tester la connexion Microsoft et le rendu réel dans WordPress/Elementor.
- Le dossier `Screen` contient les captures du rendu réel utilisées pour les contrôles visuels.
