# STAGES

Version courante : **2.5.1** - 8 novembre 2026.

La rubrique **Entreprises** propose aussi **Ajouter une entreprise** : fiche vierge, dénomination obligatoire, enregistrement dans le référentiel commun et disponibilité immédiate dans les conventions. Version locale à publier dans Elementor ; création réelle SharePoint à vérifier.

## Nouveautés 2.5.0

- Menu **Entreprises** : sélectionner une entreprise, consulter ses coordonnées, son représentant, ses assurances et son statut, puis enregistrer les modifications ou les annuler.
- Les informations mises à jour sont utilisées pour les prochaines conventions. Les PDF déjà archivés restent inchangés.
- La première page de la convention comporte une ligne manuscrite vierge sous les dates : `Prolongation : du ............. au ...............`.
- Test local : `node _qa_entreprises.cjs` avec Playwright accessible. Captures dans `_previews/entreprises-*-2.5.0.png`.
- La version 2.5.0 reste à publier dans Elementor ; l’écriture réelle des modifications d’entreprise dans SharePoint reste à vérifier.

## Présentation

Application interne du HUB EPEP destinée au suivi des stages.

La version actuelle permet de compléter un rapport de visite sur une page A4, de produire une évaluation sectorielle signée, de générer une convention de stage (modèle FWB forme 3, 6 pages) et de retrouver le parcours pluriannuel d’un élève. Tous les PDF sont archivés dans la même bibliothèque SharePoint.

## Fichier actif

`Stages-v1.html`

## URL WordPress

`https://epep.ixelles.be/connexion/le-hub-epep/epep-rapports-visites-de-stage/`

## Structure

```text
Stages/
|-- Stages-v1.html
|-- _qa_convention_periods.cjs         (contrôle navigateur des périodes)
|-- _previews/                       (PDF et captures fictifs)
|-- formulaire visite stage.pdf
|-- Grilles d'évaluation/
|-- Convention/
|   |-- Convention_stage_EPEP.docx      (modèle FWB de référence)
|   |-- Coordonnées lieux de stages.xlsx (données historiques, non utilisées par l'app)
|   |-- _convention_preview.html         (bac-à-sable de mise au point du PDF)
|   |-- _assets_convention.js
|   `-- Logo EPEP.png
|-- PRODUCT.md
|-- INSTRUCTIONS.md
|-- CONTEXTE.md
`-- README.md
```

## Référence papier

`formulaire visite stage.pdf` est l'ancien formulaire papier. Il sert de référence pour les champs, les critères, les compléments et les deux signatures.

## Fonctionnement

1. L'utilisateur ouvre l'application depuis le HUB EPEP.
2. Une popup de connexion s'affiche automatiquement si la session Microsoft n'est pas active.
3. Sur téléphone, un bouton `Menu` permet d'ouvrir la barre latérale violette seulement si nécessaire.
4. Le menu donne accès à quatre vues exclusives : `Nouvelle visite`, `Nouvelle évaluation`, `Nouvelle convention` et `Parcours élève`.
5. L'utilisateur se connecte avec son compte Microsoft professionnel.
6. L'application découvre la liste et la bibliothèque du site EPEP2.
7. L'utilisateur complète les informations de la visite.
8. Il choisit une appréciation pour chacun des six critères.
9. La personne rencontrée et l'enseignant référent signent sur l'écran.
10. Un récapitulatif complet est affiché.
11. La visite est enregistrée dans SharePoint.
12. Le PDF signé est généré sur une seule page A4 et classé par année scolaire.
13. Le lien du PDF est ajouté à l'élément de la liste.
14. La vue `Parcours élève` réunit les visites, les évaluations et les conventions liées à un stagiaire sur plusieurs années.

## Évaluation sectorielle

Le formulaire propose quatre profils sectoriels :

- Construction — `Monteur-placeur d’éléments menuisés` — 24 compétences ;
- Économie — `Auxiliaire de magasin` — 13 compétences ;
- Arts appliqués — `Ouvrier en sérigraphie` — 21 compétences ;
- Services aux personnes — `Aide logistique en collectivité` — 31 compétences.

Le tronc commun, l’appréciation générale et la signature du responsable restent identiques. Le PDF conserve la pagination de chaque grille Word, utilise les couleurs Prune et Corail et est archivé sous `ANNÉE SCOLAIRE/Evaluations`.

## Convention de stage

Le champ **Type de période** propose une période continue, plusieurs périodes (bouton `Ajouter une période`) ou des journées précises (bouton `Ajouter une date`). Les dates sont triées chronologiquement dans le PDF. Les dates manquantes, périodes inversées, chevauchements et doublons empêchent la génération.

Toutes les informations complétées sont imprimées en gras, dans le résumé et dans les articles. Les trois exemples contrôlés restent sur six pages A4. Une liste exceptionnellement longue peut entraîner des pages supplémentaires sans tronquer les dates.

Le secteur de l’élève sélectionné peut être corrigé avec `Enregistrer le secteur`. L’ajout d’un élève nécessite un choix explicite du métier. Les quatre secteurs sont proposés ; les élèves existants et les PDF antérieurs ne sont pas corrigés automatiquement.

Contrôle local : `_qa_convention_periods.cjs` (Node.js avec Playwright disponible). Exemples PDF de la version 2.4.0 dans `_previews/convention-*-2.4.0.pdf`. La version locale reste à publier dans WordPress.

1. La vue `Nouvelle convention` propose une liste déroulante des élèves et une des entreprises déjà encodés, avec un bouton `Ajouter` pour chacune.
2. Ajouter un élève ou une entreprise crée une ligne dans la liste SharePoint correspondante : l’application constitue elle-même ses référentiels.
3. On complète le stage (lieu, dates, enseignant référent, tuteur) et les mentions d’édition.
4. Le PDF reprend le modèle officiel FWB `Convention de stage en entreprise dans le cadre de la formation qualifiante` (forme 3), tous les articles, sans signature. L’article 4 précise les dates des stages discontinus ; les exemples testés font six pages.
5. Le PDF est classé sous `ANNÉE SCOLAIRE/Conventions` dans la bibliothèque commune.
6. Il est imprimé, signé par toutes les parties, puis la version signée scannée est reversée dans le même dossier sous le même nom.
7. La vue `Parcours élève` liste les conventions à côté des visites et évaluations.

L’année scolaire et la date du nom de fichier sont calculées depuis la première date chronologique du stage. La police Montserrat est chargée depuis le CDN au moment de la génération.

### Contrôle des périodes

Depuis le dossier Stages, avec Node.js et Playwright accessibles :

```powershell
node _qa_convention_periods.cjs
```

Le script lance son propre serveur local et utilise des données fictives, sans écriture SharePoint. Il vérifie les trois modes, le tri, les doublons, les chevauchements, six journées, le mobile et la remise à zéro. Les exemples sont `convention-continue-2.4.0.pdf`, `convention-periodes-2.4.0.pdf` et `convention-journees-2.4.0.pdf` dans `_previews`.

## Mode aperçu local

Ouvrir directement `Stages-v1.html` ou ajouter `?preview=1` à son URL locale.

Le mode aperçu :

- utilise des données fictives ;
- dessine les deux signatures de visite et la signature de l’évaluation ;
- permet de tester la relecture, les vues et le PDF ;
- n'effectue aucun appel SharePoint.

Pour lancer un petit serveur local depuis ce dossier :

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Puis ouvrir :

```text
http://127.0.0.1:8765/Stages-v1.html?preview=1
```

## SharePoint

- Site : `https://ixelleseducation.sharepoint.com/sites/EPEP2`.
- Liste des visites : `EPEP  Visite de stages`.
- Listes du module Convention : `EPEP  Elèves stage`, `EPEP  Entreprises Stages`.
- Bibliothèque commune : `EPEP  Rapports visites de stage`.
- Classement des PDF : un dossier par année scolaire, sous-dossiers `Evaluations` et `Conventions`.
- Nommage visite : `VISITE_STAGE_000123_NOM_PRENOM_AAAA-MM-JJ.pdf`.
- Nommage évaluation : `EVALUATION_NOM_PRENOM_AAAA-MM-JJ_ENTREPRISE.pdf`.
- Nommage convention : `CONVENTION_STAGE_NOM_PRENOM_AAAA-MM-JJ.pdf`.

## Connexion

L'application reprend le socle MSAL des autres applications EPEP :

- même client Azure ;
- même tenant ;
- scopes `User.Read` et `Sites.ReadWrite.All` ;
- redirection vers la page WordPress de l'application ;
- popup interne d'accueil avant la connexion.

Avant publication, ajouter l'URL WordPress aux URI de redirection SPA dans Azure.

## Identité graphique

Design system `La Copie - Arrondi`, avec l'identité Prune réservée à cette application.

Le rendu conserve la famille visuelle du Hub : sidebar flottante, logo corail, papier réglé, filet de marge, cartes arrondies et typographies communes.

## Vérifications déjà réalisées

- convention : génération PDF de bout en bout (6 pages, données mappées, Montserrat récupérée du CDN), chargement de la page et peuplement des listes en mode aperçu ;
- chargement dynamique vérifié des quatre profils : 24, 13, 21 et 31 compétences ;
- correspondance des intitulés avec les quatre grilles Word fournies ;
- syntaxe JavaScript ;
- rendu desktop ;
- rendu mobile à 390 x 844 px ;
- formulaire prérempli fictif ;
- six groupes de choix ;
- deux signatures ;
- récapitulatif avant validation ;
- popup de connexion intégrée dans l'interface ;
- menu mobile rétractable pour masquer la barre violette par défaut ;
- correction du mapping SharePoint pour éviter l'écriture dans `LinkTitleNoMenu` ;
- recherche des rapports par nom de stagiaire avec affichage des liens disponibles ;
- composition PDF compactée sur une seule page A4 ;
- connexion Microsoft réelle testée depuis la page WordPress.
- génération du PDF d’évaluation coloré sur trois pages A4 ;
- archivage de l’évaluation dans la bibliothèque commune ;
- recherche réelle d’un stagiaire avec affichage conjoint de sa visite et de son évaluation.

## Vérifications restantes

- publication de la version locale 2.4.0 dans Elementor et contrôle des périodes depuis WordPress ;
- correction du secteur d’un élève : test connecté, puis rechargement pour vérifier la persistance ;
- création réelle d'une visite complète dans SharePoint ;
- téléversement du PDF dans la bibliothèque ;
- écriture du lien hypertexte `Rapport PDF` ;
- validation visuelle du nouveau PDF une page avec un cas réel un peu chargé ;
- contrôle du PDF d’évaluation coloré par rapport au document Word imprimé ;
- recherche sur plusieurs stagiaires et plusieurs années scolaires ;
- convention : test réel connecté (ajout d'un élève et d'une entreprise, création du dossier `Conventions`, écriture des listes) ;
- convention : comparaison du PDF généré au modèle Word `Convention/Convention_stage_EPEP.docx` ;
- convention : rapprochement `Parcours élève` sur des noms réels ;
- rendu final dans Elementor sur téléphone.
