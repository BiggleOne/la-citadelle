# PIA - Accès rapide

**Version courante : 1.1.0**

## Présentation

Application interne du Hub EPEP destinée à l’ouverture rapide des fichiers PIA des élèves dans Excel Online.

## État

Application publiée et fonctionnelle dans la page WordPress protégée :

`https://epep.ixelles.be/connexion/le-hub-epep/pia/`

## Fichiers

| Fichier | Rôle |
|---|---|
| `INSTRUCTIONS.md` | Règles durables du sous-projet |
| `CONTEXTE.md` | Sources identifiées, décisions et état actuel |
| `README.md` | Présentation et structure du projet |
| `PIA-preview.html` | Maquette interactive avec élèves fictifs |
| `PIA.html` | Application fonctionnelle connectée à Microsoft Graph et SharePoint |
| `PRODUCT.md` | Cadrage produit et principes d’interface |
| `Screen/` | Captures du rendu réel dans WordPress |

## Utilisation de la maquette

Ouvrir `PIA-preview.html` dans un navigateur. La recherche, les filtres et les états des boutons sont simulés localement.

## Fonctionnement

- lecture de `EPEP Liste élèves` via Microsoft Graph ;
- lecture du dossier SharePoint `/PIA - PIT/PIA - élèves` ;
- rapprochement des noms normalisés ;
- ouverture des liens `webUrl` dans Excel Online ;
- recherche par nom, prénom, classe, groupe PP ou type d’enseignement ;
- filtre automatique par classe ;
- filtre facultatif sur la disponibilité du PIA, avec `Tous les élèves` sélectionné par défaut ;
- menu `Aller à…` pour passer directement entre les applications du Hub, avec indication de l’application actuelle ;
- aucun ajout, aucune modification et aucune suppression dans SharePoint.

## Publication WordPress

La page protégée utilise l’adresse `https://epep.ixelles.be/connexion/le-hub-epep/pia/`.

Cette URL est autorisée comme URI de redirection dans Microsoft Entra. La connexion Microsoft, le chargement des élèves et l’ouverture des PIA ont été validés sur la page publiée.

Après une mise à jour du HTML :

1. remplacer le contenu du widget HTML de la page PIA ;
2. tester la connexion Microsoft ;
3. vérifier la liste complète, les filtres et plusieurs boutons PIA ;
4. contrôler le rendu sur ordinateur et mobile.

La tuile et l’entrée de navigation sont déjà préparées dans `Le Hub/Hub-v2.html`.
