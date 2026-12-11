# CONTEXTE — Organisation de la journée

## Objectif

Créer une application interne permettant d'organiser la journée de l'école en fonction des absences, sorties, formations, réunions et autres indisponibilités des professeurs.

L'application doit indiquer, pour chaque période concernée, la classe et la décision prise : salle d'étude, licenciement, remplacement, prise en charge, travail autonome, activité extérieure, co-enseignement ou autre situation.

## Décisions validées

- Aucun encodage préalable des horaires complets des plus de 60 professeurs.
- Encodage manuel uniquement lorsqu'un professeur est concerné.
- Une fenêtre de formulaire contient le nom du professeur, le motif et les huit périodes de la journée.
- Chaque période permet d'indiquer une classe, une situation et une précision.
- Les périodes vides ne sont pas ajoutées au tableau.
- Le motif du professeur et la situation de la classe sont deux informations distinctes.
- Le co-enseignement fait partie des situations possibles pour une classe.
- L'application doit proposer plusieurs lectures des mêmes données : globale, par professeur, par période et par classe.
- La vue globale par période est la vue principale.
- Le stockage futur doit être limité à une seule liste SharePoint.
- Le document destiné à la salle des professeurs est un document A4 structuré généré séparément de l'écran.

## État actuel au 1er septembre 2026

Une maquette HTML autonome a été créée avec des données fictives :

- fichier principal : `Organisation-journee-test.html` ;
- vue globale avec filtres par période et recherche ;
- vues par professeur, par période et par classe ;
- formulaire d'ajout d'un professeur avec huit périodes ;
- motifs d'indisponibilité et situations de classe ;
- présence du choix `Co-enseignement` ;
- calcul des compteurs de synthèse ;
- génération d'un document distinct en A4 paysage ;
- aperçu PNG produit lors du contrôle local.

Le contrôle automatisé local a confirmé :

- 11 lignes fictives au chargement ;
- ajout d'un professeur et d'une douzième ligne ;
- affichage de la nouvelle fiche dans la vue par professeur ;
- génération d'un document contenant les 12 lignes ;
- aucune erreur JavaScript détectée pendant ce scénario.

## Limites du prototype

- Aucune connexion SharePoint ou Microsoft Graph n'est encore implémentée.
- Les données sont fictives et conservées uniquement en mémoire dans le navigateur.
- Un rechargement de la page rétablit les données de démonstration.
- La date du prototype est fixe.
- La modification et la suppression des fiches ne sont pas encore fonctionnelles.
- Les activités générales ne disposent pas encore de leur propre formulaire.
- Le document ouvre une version A4 dédiée ; l'enregistrement en PDF passe actuellement par la fonction PDF du navigateur.
- Les règles métier relatives au licenciement des classes restent à préciser avant la production.

## Prochaines décisions à prendre

- Définir la structure exacte de l'unique liste SharePoint.
- Décider qui peut créer, modifier, publier ou seulement consulter une journée.
- Définir les heures correspondant aux périodes P1 à P8.
- Préciser la gestion des activités impliquant plusieurs classes et plusieurs accompagnateurs.
- Définir les informations obligatoires avant publication.
- Valider la présentation du document A4 avec les utilisateurs de la salle des professeurs.

## Prochaine action logique

Faire tester la maquette par l'utilisateur, relever les corrections d'ergonomie, puis stabiliser le formulaire et le document avant toute connexion à SharePoint.

