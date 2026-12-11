# INSTRUCTIONS — Organisation de la journée

## Rôle du projet

Cette application interne sert à préparer, partager et imprimer l'organisation quotidienne de l'EPEP Ixelles lorsque des professeurs sont indisponibles ou participent à une activité.

## Règles fonctionnelles

- L'encodage part d'un professeur indisponible et ne nécessite pas l'enregistrement préalable des horaires des professeurs.
- Le formulaire d'un professeur présente les huit périodes de la journée.
- Les périodes laissées vides sont ignorées.
- Pour chaque période concernée, prévoir au minimum : classe, situation de la classe et précision éventuelle.
- Distinguer le motif d'indisponibilité du professeur de la décision prise pour la classe.
- Motifs prévus : absence, sortie, formation, réunion, mission, congé et autre.
- Situations prévues : salle d'étude, classe licenciée, remplacement, prise en charge, travail autonome, activité extérieure, co-enseignement, arrivée retardée et autre.
- Prévoir des vues globale, par professeur, par période et par classe.
- La vue globale est la vue d'accueil de référence.
- Le document destiné à la salle des professeurs doit être généré séparément de l'interface. Il ne doit pas être une impression de l'écran.

## Données

- Limiter le stockage opérationnel à une seule liste SharePoint.
- Ne pas créer une liste SharePoint distincte pour chaque type de donnée sans validation explicite.
- Une journée doit pouvoir regrouper les professeurs indisponibles, leurs périodes, les classes, les situations, les activités et les remarques.
- SharePoint reste la source de stockage prévue, conformément à l'architecture du HUB EPEP.
- Ne pas stocker de données sensibles en dur dans le fichier HTML de production.

## Intégration

- L'application doit rester séparée des autres applications du HUB EPEP.
- WordPress reste la barrière d'accès générale et `Le Hub` le point d'entrée.
- Ne pas modifier WordPress, Microsoft Graph, SharePoint ou les autres applications sans demande explicite.
- Prévoir un lien visible de retour au Hub dans la future version intégrée.

## Interface et tests

- Respecter le design system « La Copie », registre Arrondi, utilisé par les applications v2 du HUB EPEP.
- Les couleurs maîtres doivent être gérées par les variables `--salle*`.
- Conserver une lecture claire sur écran et sur mobile.
- Vérifier le document A4 indépendamment de l'interface.
- Tester l'ajout d'un professeur, les filtres, les quatre vues et la génération du document avant livraison.
- Utiliser uniquement des données fictives dans les prototypes.
- Ne rien supprimer sans confirmation explicite.

