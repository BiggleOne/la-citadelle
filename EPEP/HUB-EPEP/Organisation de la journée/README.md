# Organisation de la journée

## Présentation

Prototype d'une application interne du HUB EPEP destinée à préparer l'organisation quotidienne de l'école.

Elle centralise les indisponibilités des professeurs et les décisions prises pour les classes pendant les huit périodes de la journée. Les mêmes informations peuvent être consultées sous plusieurs angles et transformées en document destiné à la salle des professeurs.

## Fichiers

| Fichier | Rôle |
|---|---|
| `Organisation-journee-test.html` | Maquette fonctionnelle autonome avec données fictives |
| `Organisation-journee-apercu.png` | Aperçu généré pendant le contrôle local |
| `_qa_organisation.js` | Scénario local de contrôle de la maquette |
| `INSTRUCTIONS.md` | Règles durables du projet |
| `CONTEXTE.md` | Décisions, état actuel, limites et points à reprendre |
| `README.md` | Présentation et usage du prototype |

## Utilisation du prototype

1. Ouvrir `Organisation-journee-test.html` dans un navigateur récent.
2. Consulter la vue globale ou choisir une autre vue dans la barre latérale.
3. Utiliser les filtres P1 à P8 ou la recherche par professeur et par classe.
4. Cliquer sur `Ajouter un professeur` pour tester l'encodage.
5. Compléter au moins une classe et une situation parmi les huit périodes.
6. Cliquer sur `Générer le document` pour ouvrir la version A4 dédiée.
7. Utiliser `Enregistrer en PDF / Imprimer` dans cette version pour produire le document final.

## Fonctionnement actuel

Le prototype fonctionne entièrement dans le navigateur. Les données sont intégrées au fichier uniquement à des fins de démonstration et les ajouts ne sont pas conservés après rechargement.

Le futur fonctionnement prévu est :

```text
Connexion WordPress
        ↓
Le Hub
        ↓
Organisation de la journée
        ↓
Une liste SharePoint
        ↓
Consultation partagée + document A4
```

## Données principales d'une journée

- date et statut de publication ;
- professeurs indisponibles ;
- motif de chaque indisponibilité ;
- périodes P1 à P8 ;
- classes concernées ;
- situations décidées pour les classes ;
- précisions et consignes ;
- activités générales éventuelles ;
- date et auteur de la dernière mise à jour.

## Statut

Maquette exploratoire fonctionnelle. Elle n'est pas connectée à SharePoint et ne doit pas être mise en production dans son état actuel.

