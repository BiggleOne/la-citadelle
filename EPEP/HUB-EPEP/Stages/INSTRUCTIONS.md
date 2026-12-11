# INSTRUCTIONS - STAGES

## Rôle du projet

Application interne du HUB EPEP consacrée au suivi des stages.

La première fonction développée est la création d'un rapport de visite de stage, signé puis archivé au format PDF dans SharePoint.

## Fichier actif

- Version de travail : `Stages-v1.html`.
- Version courante : `2.5.1`.
- Aucun fichier de production distinct n'existe encore.
- Ne pas modifier le formulaire papier `formulaire visite stage.pdf` : il reste la référence métier d'origine.

## Intégration WordPress

- URL cible : `https://epep.ixelles.be/connexion/le-hub-epep/epep-rapports-visites-de-stage/`.
- WordPress reste la barrière d'accès initiale.
- L'application possède ensuite sa propre connexion Microsoft pour SharePoint.
- Conserver le menu commun `Aller à…`, avec accès au Hub et aux autres applications, et indication de Stages comme application actuelle.
- Ne pas modifier le Hub ni ajouter sa carte sans demande ou validation explicite.

## Connexion Microsoft

- Reprendre le même enregistrement Azure et le même tenant que les autres applications EPEP.
- Utiliser MSAL en redirection et `sessionStorage`.
- Afficher une popup interne de connexion à l'ouverture de l'application tant que l'utilisateur n'est pas authentifié.
- En mobile, masquer par défaut la barre latérale violette derrière un menu rétractable pour privilégier le formulaire.
- Le menu latéral propose `Nouvelle visite`, `Nouvelle évaluation`, `Nouvelle convention` et `Parcours élève`.
- Une seule vue métier doit être affichée à droite à la fois.
- `Parcours élève` recherche par nom dans la liste des visites et dans la bibliothèque des PDF d’évaluation et de convention.
- Scopes Graph : `User.Read` et `Sites.ReadWrite.All`.
- L'URL WordPress cible doit être enregistrée comme URI de redirection SPA dans Azure avant le test réel.
- Ne pas placer de secret applicatif dans le fichier HTML.

## Données SharePoint

Site : `https://ixelleseducation.sharepoint.com/sites/EPEP2`.

Liste des visites :

- nom visible : `EPEP  Visite de stages` ;
- URL : `https://ixelleseducation.sharepoint.com/sites/EPEP2/Lists/EPEP%20%20Visite%20de%20stages/AllItems.aspx`.

Bibliothèque des PDF :

- nom visible : `EPEP  Rapports visites de stage` ;
- URL : `https://ixelleseducation.sharepoint.com/sites/EPEP2/EPEP%20%20Rapports%20visites%20de%20stage/Forms/AllItems.aspx`.

Règles :

- rechercher la liste et la bibliothèque par URL, alias et nom normalisé ;
- utiliser ensuite leurs identifiants SharePoint ;
- récupérer les noms internes des colonnes avant tout enregistrement ;
- ne jamais deviner les noms internes des colonnes comportant des espaces, accents, `/` ou `|` ;
- préférer les colonnes modifiables et exclure les champs système en lecture seule comme `LinkTitleNoMenu` ;
- classer les PDF dans un dossier par année scolaire ;
- ne pas enregistrer les signatures dans le navigateur ou comme images séparées.

## Formulaire et signatures

- `Titre` correspond au nom et prénom du stagiaire.
- Les six évaluations proposent exactement : `Très bien`, `Bien`, `Satisfaisant`, `À améliorer`.
- Les deux signatures sont requises dans la version actuelle : personne rencontrée et enseignant référent.
- Chaque signataire confirme avoir relu le rapport.
- Toute modification après signature doit entraîner une nouvelle validation.
- Le PDF doit reprendre toutes les réponses, les deux signatures, l'auteur, la date et l'identifiant SharePoint.
- Le PDF est maintenant conçu pour tenir sur une seule page A4 ; les remarques longues peuvent être compactées si nécessaire.

## Évaluations de stage

- Quatre secteurs sont pris en charge : Construction, Économie, Arts appliqués et Services aux personnes.
- Les métiers associés sont respectivement : `Monteur-placeur d’éléments menuisés`, `Auxiliaire de magasin`, `Ouvrier en sérigraphie` et `Aide logistique en collectivité`.
- Le tronc commun et les compétences propres à chaque métier doivent reprendre fidèlement les quatre grilles Word de référence.
- L’évaluation est complétée par l’enseignant et signée uniquement par le responsable du stage.
- Toute modification après signature efface la signature et impose une nouvelle validation.
- Le PDF conserve le nombre de pages du modèle métier : trois pages pour Construction et Services aux personnes ; deux pages pour Économie et Arts appliqués.
- Le PDF d’évaluation utilise l’identité Prune et Corail de l’application tout en conservant la structure du modèle.
- Les PDF sont archivés dans la bibliothèque existante, sous `ANNÉE SCOLAIRE/Evaluations`.
- La recherche `Parcours élève` réunit visites et évaluations sans écraser les documents antérieurs.

## Conventions de stage

- Sous la période de stage de la page de garde, imprimer `Prolongation : du ............. au ...............`, toujours vierge pour une saisie manuscrite.

## Référentiel entreprises

- Le bouton `Ajouter une entreprise` ouvre une fiche vierge dans cette même vue. La création utilise le référentiel commun aux conventions et sélectionne la nouvelle entreprise après enregistrement.

- La vue `Entreprises` permet de sélectionner une entreprise et de modifier ses informations et son statut actif dans la liste existante.
- Conserver les coordonnées dans des propriétés distinctes ; ne pas tenter de décomposer l’adresse composée du PDF.
- Enregistrer uniquement les champs modifiés et vérifier leur mapping SharePoint avant l’écriture. Conserver les saisies en cas d’échec.
- Les modifications alimentent les prochaines conventions ; les PDF existants restent inchangés.

## Règles des conventions

- Type de période au choix : période continue, plusieurs périodes ou journées précises. Trier les dates, refuser les champs incomplets, fins antérieures aux débuts, doublons et chevauchements. Aucun nombre maximal de dates imposé.
- Toutes les valeurs insérées dans le PDF doivent être en gras, y compris les dates, l’enseignant, le tuteur, sa fonction et les mentions d’édition. Le texte fixe conserve sa mise en forme.
- L’article 4 garde sa phrase d’origine avec les dates extrêmes ; pour un stage discontinu, ajouter immédiatement la liste exacte des périodes ou journées. La page de garde reprend cette même liste.
- Le classement et le nom de fichier reposent sur la première date chronologique du stage.

- Le PDF doit rester fidèle au modèle officiel FWB `Convention de stage en entreprise dans le cadre de la formation qualifiante` (enseignement spécialisé de forme 3), référence `Convention/Convention_stage_EPEP.docx`. Ne pas modifier ce fichier de référence.
- Conserver le texte des 13 articles, avec le complément de dates prévu à l’article 4. Pagination de référence : six pages A4, page de garde comprise ; autoriser des pages supplémentaires pour les contenus longs sans tronquer les informations.
- La convention est générée **sans signature** (circuit papier) : impression, signature manuscrite des parties, puis la version signée scannée remplace le PDF sous le même nom dans le même dossier.
- Deux référentiels SharePoint sur `EPEP2` : `EPEP  Elèves stage` et `EPEP  Entreprises Stages`. L’application les alimente elle-même quand l’utilisateur ajoute un élève ou une entreprise (autonomie, pas de dépendance à un export annuel).
- `Titre` = nom de l’élève (le prénom est une colonne distincte) ; `Titre` = dénomination pour l’entreprise.
- Ne jamais deviner les noms internes des colonnes : découverte tolérante puis lecture des noms internes, comme pour les autres listes.
- Le champ `Métier/secteur` de la liste élèves contient un code court (`MPEM`, `MAG`, `SERI`, `LOG`) traduit en secteur / groupe / métier officiels.
- Imposer un choix explicite du métier à l’ajout, sans valeur Construction par défaut. La correction du secteur met à jour uniquement `Métier/secteur` de l’élève sélectionné ; elle ne corrige ni les autres élèves ni les PDF antérieurs.
- Ne pas confondre les codes métier de Stages avec les codes des groupes PP. Stages ne déduit pas actuellement le secteur depuis le groupe PP.
- L’année scolaire imprimée et le dossier d’archivage sont calculés depuis la date de début du stage (août→décembre : N/N+1 ; janvier→juillet : N-1/N).
- Classement : `ANNÉE SCOLAIRE/Conventions` dans la bibliothèque commune. Nommage : `CONVENTION_STAGE_NOM_PRENOM_AAAA-MM-JJ.pdf`.
- `Parcours élève` réunit visites, évaluations et conventions. Les conventions sont retrouvées par recherche des fichiers `CONVENTION_STAGE_*` puis filtre sur le nom de l’élève (même mécanisme que les évaluations) ; garder ce rapprochement si on modifie le nommage des fichiers.
- Vocabulaire du modèle : le champ « maître de stage » de l’article 5 reçoit l’enseignant référent (personne de l’école) ; le champ « tuteur » reçoit la personne de l’entreprise.
- Constantes établissement (chef d’établissement, coordonnées, assurance scolaire Ethias / police 45 330 961) : bloc de configuration en tête du script, pas de liste dédiée.
- Police du PDF : Montserrat chargée depuis le CDN au moment de la génération, repli Helvetica.
- Le prototype `Convention/_convention_preview.html` reste une référence historique. Tester les fonctions actuelles avec `Stages-v1.html?preview=1` et `_qa_convention_periods.cjs` ; aperçus dans `_previews`. Ne pas publier les scripts de test ni les fichiers `Convention/_*`.

## Identité visuelle

- Design system : `La Copie`, registre Arrondi.
- Identité de l'application : salle Prune.
- Variables principales : `--salle: #6A3F86`, `--salle-deep: #4A2A60`, `--salle-text: #EFE7F4`.
- Conserver la sidebar flottante, le papier chaud réglé, le filet de marge corail, le grain discret et le logo-tampon corail.
- Polices : Newsreader, Public Sans et Big Shoulders Display.
- Tester systématiquement sur téléphone, car le formulaire est destiné à être rempli en visite.

## Tests avant livraison

- Vérifier la connexion Microsoft depuis l'URL WordPress cible.
- Vérifier la découverte de la liste et de la bibliothèque.
- Créer une visite de test avec un compte autorisé.
- Contrôler les noms internes de toutes les colonnes.
- Vérifier le statut, la date de signature et le lien `Rapport PDF` dans la liste.
- Vérifier le dossier d'année scolaire et le PDF dans la bibliothèque.
- Ouvrir le PDF et contrôler les accents, les remarques longues compactées si nécessaire, les deux signatures et le maintien sur une seule page.
- Tester les quatre vues, le menu commun `Aller à…` et le rendu mobile dans Elementor.
- Pour les conventions, contrôler les trois types de période, le gras des valeurs, les dates invalides, les doublons, les chevauchements et la remise à zéro. Vérifier l’enregistrement réel d’une correction de secteur avec un compte autorisé.
- Vérifier qu’un même nom affiche à la fois les visites et les évaluations disponibles.

## Sécurité

- Les données concernent des élèves et doivent rester dans l'environnement autorisé EPEP.
- Ne pas conserver de brouillon sensible dans `localStorage`.
- Ne pas publier d'exemples contenant de vraies données d'élèves.
- Ne rien supprimer sans confirmation explicite.
- Ne pas créer de fichiers `AGENTS.md`, `CLAUDE.md` ou `GEMINI.md`.
