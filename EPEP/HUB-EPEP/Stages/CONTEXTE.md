# CONTEXTE - STAGES

## Ajout depuis Entreprises — 8 novembre 2026

- Version locale 2.5.1 : bouton `Ajouter une entreprise`, fiche vierge avec statut actif par défaut, validation et annulation de l’ajout.
- Création dans la même liste SharePoint que les conventions ; utilisation de l’identifiant retourné et sélection de la nouvelle entreprise. Saisie conservée en cas d’échec.
- Vérification réelle SharePoint et publication Elementor restantes.
- Syntaxe et test navigateur réussis : création fictive sur mobile, dénomination obligatoire, annulation sans création, conservation des coordonnées et disponibilité dans la sélection des conventions.

## Entreprises et prolongation — 8 novembre 2026

- Version locale 2.5.0 : nouvelle vue `Entreprises` dans le menu, sélection et édition des 13 champs du référentiel et du statut actif.
- Enregistrement des seuls champs modifiés, validation de la dénomination et de l’e-mail, annulation, protection lors du changement d’entreprise et conservation des saisies en cas d’erreur.
- Correction de l’édition depuis les conventions : adresse, code postal, ville, téléphone et e-mail sont maintenant préremplis. Une modification ne réactive plus implicitement une entreprise inactive.
- Ajout sur la page de garde du PDF, sous les dates : `Prolongation : du ............. au ...............`, à compléter à la main.
- Contrôle navigateur `_qa_entreprises.cjs` réussi : sélection, édition, annulation, validation, sauvegarde fictive, synchronisation avec les conventions et mobile 390 px.
- Contrôle des conventions réussi : trois PDF 2.5.0 de six pages, ligne de prolongation présente sur la première page, tri des dates, doublons, chevauchements et remise à zéro. Aperçus fictifs dans `_previews`.
- Publication Elementor et vérification d’une modification réelle dans SharePoint restent à effectuer. Aucune donnée réelle modifiée pendant cette session.

## Périodes de convention — 15 septembre 2026

- Version locale 2.4.0 : choix entre période continue, plusieurs périodes et journées précises ; ajout/retrait de lignes, tri chronologique et remise à zéro.
- Dates incomplètes, périodes inversées, doublons et chevauchements bloqués. Seul le mode sélectionné est utilisé.
- Résumé et article 4 reprennent les dates exactes. La phrase d’origine de l’article 4 conserve les dates extrêmes. Le classement scolaire et le nom de fichier utilisent la première date chronologique.
- Valeurs saisies en gras dans tout le PDF, notamment article 5 (enseignant, tuteur, fonction) et mentions finales d’édition. Retours à la ligne du résumé adaptés aux dates multiples.
- Contrôle navigateur local : trois PDF de six pages (continu, deux périodes et six journées), tri, doublons, chevauchements, mobile à 390 px et remise à zéro. Contrôle visuel du résumé et des articles 4/5 : dates et noms en gras.
- Script : `_qa_convention_periods.cjs`. PDF et captures fictifs dans `_previews`. Pas d’écriture SharePoint pendant les tests ; publication et vérification WordPress réelles restantes.

## Correction des secteurs — 15 septembre 2026

- Version locale 2.3.1 : dans Nouvelle convention, le secteur de l’élève sélectionné peut être corrigé puis enregistré. Seule la colonne Métier/secteur de cet élève est mise à jour.
- Les quatre codes MPEM, MAG, SERI et LOG sont proposés. L’ajout d’un élève impose désormais un choix explicite, sans Construction par défaut.
- L’utilisateur confirme que P3OS2 correspond à Sérigraphie / Arts appliqués. Aucune correction collective ni déduction automatique depuis la classe.
- Syntaxe JavaScript et 16 scénarios simulés vérifiés : quatre secteurs, aperçu, succès, échec et choix vide. Test navigateur et enregistrement SharePoint réel restant à effectuer.
- Publication WordPress restante ; les fiches existantes et les PDF déjà générés n’ont pas été modifiés.

## Versions

| Version | Date | Description |
|---|---|---|
| 2.4.0 | 15 septembre 2026 | Trois types de période pour les conventions, tri et validation des dates, valeurs insérées en gras dans le PDF |
| 2.3.1 | 15 septembre 2026 | Correction individuelle du secteur et choix explicite du métier à l’ajout d’un élève |
| 2.3.0 | 10 septembre 2026 | Remplacement du retour simple au Hub par le menu commun `Aller à…`, avec accès direct aux autres applications et indication de Stages comme application actuelle |
| 2.2.1 | 8 septembre 2026 | Les conventions apparaissent dans `Parcours élève` (recherche des PDF `CONVENTION_STAGE_*`) |
| 2.2.0 | 7 septembre 2026 | Vue `Nouvelle convention` : génération du PDF de convention de stage (modèle FWB forme 3, 6 pages), référentiels élèves et entreprises, archivage dans `Conventions` |
| 2.1.0 | 7 septembre 2026 | Intégration des quatre secteurs et chargement dynamique des compétences et de la pagination PDF |
| 2.0.1 | 7 septembre 2026 | Mise en couleur du PDF d’évaluation et recherche robuste des évaluations par nom d’élève |
| 2.0.0 | 7 septembre 2026 | Navigation en vues exclusives, première grille d’évaluation sectorielle, PDF trois pages et parcours élève unifié |
| 1.3.1 | 31 août 2026 | Séparation des vues `Nouvelle visite` et `Rapports`, avec PDF compacté pour tenir sur une seule page A4 |
| 1.3.0 | 31 août 2026 | Ajout d'une section `Rapports` avec recherche par nom de stagiaire et affichage des rapports déjà enregistrés |
| 1.2.1 | 31 août 2026 | Correction du mapping des colonnes SharePoint pour forcer `Titre` vers `Title` et ignorer les champs système en lecture seule |
| 1.2.0 | 31 août 2026 | Barre latérale mobile rétractable : menu masqué par défaut pour laisser le formulaire en pleine largeur sur téléphone |
| 1.1.0 | 31 août 2026 | Ajout d'une popup de connexion à l'ouverture de l'application, avec authentification Microsoft conservée en redirection pour la compatibilité mobile |
| 1.0.1 | 31 août 2026 | Nom officiel simplifié en `Stages` dans l'application et pour la carte du Hub |
| 1.0.0 | 31 août 2026 | Première application complète : MSAL, formulaire de visite, signatures tactiles, liste SharePoint, génération PDF et archivage dans une bibliothèque dédiée |

Version courante : **2.5.1**.

## Objectif

Développer progressivement une application de gestion des stages intégrée au HUB EPEP.

L’application réunit les visites, les évaluations sectorielles, les conventions et le parcours élève.

## État actuel

- Le menu fonctionne désormais comme une navigation d’application : une seule vue métier est affichée à droite.
- La vue `Nouvelle évaluation` reprend les six critères communs, l’appréciation générale et les compétences propres au métier sélectionné.
- La vue `Nouvelle évaluation` permet maintenant de choisir parmi quatre profils : Construction (24 compétences), Économie (13), Arts appliqués (21) et Services aux personnes (31).
- Le changement de métier recharge uniquement les compétences sectorielles ; le tronc commun reste partagé.
- La pagination PDF suit les modèles Word : 3 pages pour Construction et Services aux personnes, 2 pages pour Économie et Arts appliqués.
- L’évaluation comporte une signature tactile unique du responsable ; une modification ultérieure annule cette signature.
- Le PDF d’évaluation est classé dans le sous-dossier `Evaluations` de l’année scolaire, avec la pagination propre au métier.
- La vue `Parcours élève` regroupe les visites de la liste, les évaluations PDF et les conventions PDF de la bibliothèque commune.
- La recherche réelle d’un même stagiaire affiche correctement ses visites et son évaluation ; ce fonctionnement a été confirmé par l’utilisateur. Le rapprochement des conventions reste à confirmer en réel.
- Le PDF d’évaluation utilise désormais les couleurs Prune et Corail, avec des en-têtes et choix sélectionnés colorés.
- Les aperçus desktop et mobile, la navigation exclusive et les PDF ont été contrôlés localement sans erreur JavaScript.
- Le PDF d’évaluation de test comporte trois pages A4 et le rapport de visite de test une page A4.

- `Stages-v1.html` est la version de travail active.
- Le formulaire reprend la structure de l'ancien document papier `formulaire visite stage.pdf`.
- Le mode aperçu local utilise uniquement des données fictives et n'écrit rien dans SharePoint.
- Le rendu desktop et mobile a été contrôlé dans un navigateur réel.
- Le parcours de relecture, la génération PDF, le téléchargement et les deux signatures ont été testés localement.
- La connexion Microsoft réelle depuis la page WordPress a été testée.
- Une tentative réelle de finalisation a révélé un conflit sur `LinkTitleNoMenu`, corrigé depuis par un mapping plus strict vers `Title`.
- Une popup interne de connexion s'ouvre désormais dès l'arrivée sur l'application tant que la session Microsoft n'est pas active.
- En mobile, la barre violette est cachée par défaut et s'ouvre via un bouton `Menu`, puis se referme après navigation ou clic extérieur.
- Une section `Rapports` permet de rechercher les visites par nom d'élève et d'ouvrir le PDF ou l'élément SharePoint quand les liens existent.
- L'interface affiche une seule des quatre vues métier à la fois.
- Le PDF a été recomposé en version dense sur une seule page A4 ; les remarques longues sont compactées si nécessaire.
- L’archivage d’une évaluation et sa remontée dans `Parcours élève` ont été constatés dans l’environnement réel.
- Le Hub a été mis à jour localement pour ajouter l'application `Stages`, mais la publication WordPress dépend encore du collage dans Elementor.

### Convention de stage

- Quatrième menu `Nouvelle convention`, vue exclusive comme les autres.
- Formulaire : liste déroulante des élèves encodés + `Ajouter un élève` ; liste déroulante des entreprises + `Ajouter` / `Modifier` ; stage (lieu, dates, enseignant référent, tuteur) ; édition (fait à, exemplaires, date).
- Ajouter un élève ou une entreprise écrit dans les listes SharePoint dédiées : l’application alimente elle-même ses référentiels (autonomie).
- Le PDF reprend le modèle FWB `Convention de stage en entreprise dans le cadre de la formation qualifiante` (forme 3), sans signature (circuit papier). Les trois cas testés en 2.4.0 font six pages ; l’article 4 précise les dates exactes des stages discontinus.
- Police Montserrat chargée à la volée depuis le CDN jsdelivr au moment de la génération ; repli Helvetica si indisponible.
- Le PDF est classé dans `ANNÉE SCOLAIRE / Conventions` de la bibliothèque commune. Nommage : `CONVENTION_STAGE_NOM_PRENOM_AAAA-MM-JJ.pdf`.
- `Parcours élève` liste les conventions à côté des visites et évaluations : recherche des fichiers `CONVENTION_STAGE_*` dans la bibliothèque, puis filtre sur le nom de l’élève (même mécanisme que les évaluations). Statut `Signé` si le nom du fichier contient `SIGNEE`, sinon `À signer`.
- L’année scolaire de la convention est calculée automatiquement à partir de la date de début du stage. Aucun suivi de statut : la version signée scannée remplace le PDF sous le même nom.
- Prototype de mise au point dans `Convention/_convention_preview.html` (+ `Convention/_assets_convention.js`, `Convention/Logo EPEP.png`) — bac-à-sable, non publié.
- Testé : syntaxe, génération PDF de bout en bout, chargement de la page et peuplement des listes en mode aperçu. Test SharePoint réel (écriture élève/entreprise, dossier `Conventions`) restant.

## Architecture

```text
WordPress protégé
`-- HUB EPEP
    `-- Stages
        |-- popup d'accueil de connexion
        |-- navigation latérale avec vues exclusives
        |-- connexion Microsoft avec MSAL
        |-- Nouvelle visite : liste SharePoint + PDF signé archivé
        |-- Nouvelle évaluation : PDF sectoriel signé, sous-dossier Evaluations
        |-- Nouvelle convention : référentiels élèves/entreprises + PDF FWB, sous-dossier Conventions
        `-- Parcours élève : recherche des documents existants
```

## URL WordPress

`https://epep.ixelles.be/connexion/le-hub-epep/epep-rapports-visites-de-stage/`

Cette URL est utilisée comme `redirectUri` MSAL dans `Stages-v1.html`.

## Ressources SharePoint

Site : `https://ixelleseducation.sharepoint.com/sites/EPEP2`.

Liste :

- `EPEP  Visite de stages` ;
- `https://ixelleseducation.sharepoint.com/sites/EPEP2/Lists/EPEP%20%20Visite%20de%20stages/AllItems.aspx`.

Bibliothèque :

- `EPEP  Rapports visites de stage` ;
- `https://ixelleseducation.sharepoint.com/sites/EPEP2/EPEP%20%20Rapports%20visites%20de%20stage/Forms/AllItems.aspx`.

Listes du module Convention :

- `EPEP  Elèves stage` : `https://ixelleseducation.sharepoint.com/sites/EPEP2/Lists/EPEP%20%20Elves%20stage/AllItems.aspx` ;
- `EPEP  Entreprises Stages` : `https://ixelleseducation.sharepoint.com/sites/EPEP2/Lists/EPEP%20%20Entreprises%20Stages/AllItems.aspx`.

Le double espace présent dans les noms et les URL est réel. L'application effectue une découverte tolérante, puis utilise les identifiants SharePoint.

### Colonnes `EPEP  Elèves stage`

`Titre` (nom), `Prénom`, `Classe`, `Adresse`, `Code postal`, `Ville`, `Téléphone`, `Date de naissance`, `Métier/secteur` (code `MPEM` / `MAG` / `SERI` / `LOG`), `Année scolaire d'entrée`, `Nom du parent`, `Prénom du parent`, `Téléphone du parent`, `Adresse du parent`, `Code postal parent`, `Ville parent`.

### Colonnes `EPEP  Entreprises Stages`

`Titre` (dénomination), `Adresse`, `Code postal`, `Ville`, `Email`, `Téléphone`, `Secteur d'activité`, `Forme juridique`, `N°ONSS/RC`, `Représentant`, `Fonction du représentant`, `Compagnie d'assurance`, `N° de police`, `Actif` (Oui/Non).

### Code métier → secteur / groupe / métier (forme 3)

- `MPEM` : Construction / Bois / Monteur·euse placeur·euse d'éléments menuisés
- `MAG` : Économie / Travaux de magasin / Auxiliaire de magasin
- `SERI` : Arts appliqués / Arts graphiques / Ouvrier·ère en sérigraphie
- `LOG` : Services aux personnes / Services sociaux et familiaux / Assistant·e logistique en milieux de soins et collectivités

### Constantes établissement (bloc « 2/ » et article 7 de la convention)

Chef d'établissement : David Pétermans · École Professionnelle Edmond Peeters, Rue du Viaduc 97, 1050 Bruxelles · 02/515.65.21 · epep@ixelles.brussels · Assurance scolaire : Ethias, police 45 330 961.

## Colonnes de la liste des visites

- `Titre` : nom et prénom du stagiaire ;
- `Classe` ;
- `Lieu de stage` ;
- `Nom de l'enseignant référent` ;
- `Date de la visite` ;
- `Personne rencontrée` ;
- six colonnes d'évaluation ;
- six colonnes de remarques associées ;
- `Absences justifiées` ;
- `Absences non justifiées` ;
- `Observations générales` ;
- `Statut` ;
- `Rapport PDF` ;
- `Date de signature`.

Valeurs des évaluations :

- `Très bien` ;
- `Bien` ;
- `Satisfaisant` ;
- `À améliorer`.

Valeurs prévues pour `Statut` :

- `Brouillon` ;
- `À signer` ;
- `Signé`.

## Déroulement de la finalisation (visite)

1. Validation de tous les champs obligatoires et des six évaluations.
2. Validation des deux signatures.
3. Affichage d'un récapitulatif complet.
4. Création de la visite avec le statut `À signer`.
5. Génération du PDF avec l'identifiant SharePoint.
6. Création ou réutilisation du dossier d'année scolaire.
7. Téléversement du PDF dans la bibliothèque.
8. Passage du statut à `Signé`, ajout de la date et du lien PDF.
9. Possibilité de télécharger une copie locale.

En cas d'échec après la création de la visite, l'application conserve l'identifiant dans la session courante et reprend le même élément lors d'une nouvelle tentative afin d'éviter les doublons.

## Déroulement de la convention

1. Sélection d'un élève et d'une entreprise dans les listes déroulantes (ou ajout à la volée, écrit dans les listes SharePoint).
2. Saisie du stage (lieu, dates, enseignant référent, tuteur) et des mentions d'édition.
3. Validation des champs obligatoires.
4. Génération du PDF (six pages dans les cas testés, pas d’élément de liste propre à la convention ni de numéro).
5. Création ou réutilisation du dossier d'année scolaire puis du sous-dossier `Conventions`.
6. Téléversement du PDF.
7. Fenêtre de confirmation avec lien SharePoint et téléchargement local.
8. Circuit papier hors application : impression, signatures, puis reversement de la version signée dans le même dossier.

## Identité visuelle

L'application utilise le design system `La Copie - Arrondi` avec une identité Prune :

- `--salle: #6A3F86` ;
- `--salle-deep: #4A2A60` ;
- `--salle-ink: #56336C` ;
- `--salle-tintbg: #F0E7F4` ;
- `--salle-tintbd: #CEB7D9` ;
- `--salle-text: #EFE7F4`.

## Points d'attention

- Vérifier en production que les permissions `Sites.ReadWrite.All` couvrent bien la liste et la bibliothèque.
- Contrôler le format réel de la colonne SharePoint `Rapport PDF`. L'application tente d'abord une valeur de lien enrichie, puis une URL simple en repli.
- Valider visuellement le nouveau PDF une page sur un cas réel chargé.
- Tester progressivement `Parcours élève` sur plusieurs noms et plusieurs années scolaires.
- Les signatures tactiles sont une validation interne ; elles ne constituent pas une signature électronique qualifiée.
- Convention : vérifier en test réel le mapping des colonnes des deux listes, la création du sous-dossier `Conventions` et l’écriture d’un élève / d’une entreprise.
- Convention : comparer le PDF généré au Word `Convention/Convention_stage_EPEP.docx`.
- Convention : le rapprochement `Parcours élève` se fait sur le nom de fichier `CONVENTION_STAGE_NOM_PRENOM_...` ; contrôler qu’il fonctionne sur des noms réels comme pour les évaluations.

## Prochaine action logique

1. Publier la version locale 2.4.0 dans Elementor, puis contrôler les trois types de période et le rendu mobile depuis WordPress.
2. Tester une correction de secteur sur un élève autorisé, puis recharger pour confirmer sa persistance dans SharePoint.
3. Tester l’archivage réel d’une convention dans `ANNÉE SCOLAIRE/Conventions` et sa remontée dans `Parcours élève`.
4. Terminer les vérifications des référentiels élèves/entreprises et comparer le PDF au modèle Word, en tenant compte du complément de dates autorisé.
5. Tester les évaluations des quatre métiers et le parcours sur plusieurs années ; respecter les deux ou trois pages prévues selon la grille.
