# INSTRUCTIONS - PIA Accès rapide

## Rôle du projet

Cette application permet aux membres du personnel autorisés de retrouver rapidement un élève et d’ouvrir son fichier PIA dans Excel Online.

## Règles de travail

- L’application est ouverte depuis `Le Hub` et reste protégée par la connexion WordPress.
- La liste des élèves doit provenir de la liste SharePoint commune `EPEP Liste élèves` utilisée par la Plateforme.
- Ne pas maintenir une seconde liste locale d’élèves et ne pas intégrer de noms réels dans le HTML.
- Les fichiers PIA restent stockés dans `/PIA - PIT/PIA - élèves` dans la bibliothèque `Documents partagés` du site SharePoint EPEP2.
- Associer un fichier à un élève à partir de `Nom Prénom.xlsx` ou `Prénom Nom.xlsx`, sans tenir compte de la casse ni des accents.
- Suivre `@odata.nextLink` pour toutes les lectures Microsoft Graph paginées.
- L’application est en lecture seule : elle n’ajoute, ne modifie et ne supprime ni élève ni fichier PIA.
- Ne rien supprimer sans confirmation explicite.
- Ne pas modifier le Hub ou les autres applications sans demande explicite.
- Tous les élèves restent affichés par défaut.
- Le filtre `Disponibilité` peut isoler les PIA disponibles ou manquants, mais sa valeur initiale reste `Tous les élèves`.
- Les valeurs numériques du type d’enseignement doivent être affichées sous la forme `Enseignement de type 1`, `Enseignement de type 8`, etc.

## Design

- Appliquer le design system « La Copie », registre Arrondi.
- Conserver une sidebar flottante avec le menu commun `Aller à…`, qui permet de changer directement d’application et indique l’application courante.
- Utiliser les variables `--salle*` comme couleur maître de l’application.
- Garder le bouton `Ouvrir le PIA` comme action principale de chaque ligne.
- Prévoir un rendu utilisable sur ordinateur, tablette et mobile.

## Phase actuelle

- `PIA-preview.html` est une maquette locale avec des données fictives.
- `PIA.html` est le fichier fonctionnel à intégrer dans la page WordPress protégée.
- Version courante : `1.1.0`.
- La maquette a été validée le 9 septembre 2026.
- L’application est publiée à l’adresse `https://epep.ixelles.be/connexion/le-hub-epep/pia/`.
- Conserver `PIA-preview.html` comme référence visuelle locale ; ne pas y connecter SharePoint.
