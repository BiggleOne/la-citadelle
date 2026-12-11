# INSTRUCTIONS - Plateforme EPEP

## Regles de travail

- La source modifiable est `Plateforme-v2.html`, version `2.18.0`. Le fichier a coller dans Elementor est uniquement `_exports/Plateforme-v2-optimisee.html`, genere depuis cette source. La version actuellement en ligne n'a pas ete verifiee.
- Le mapping documentaire doit conserver les noms internes des champs SharePoint en plus des libellés affichés : un renommage de Tags ne doit pas masquer les documents du contrat.
- `Plateforme.html` est une ancienne reference, absente de la racine. Ne plus le presenter comme le fichier attendu pour la prochaine publication.
- Ne jamais publier un fichier du dossier `_previews` : il desactive la connexion Microsoft pour les essais locaux.
- Apres une modification de la source, executer `node scripts/construire.cjs`, verifier `_previews/Plateforme-v2-optimisee-preview.html`, puis tester le livrable dans le bac-a-sable Elementor avant publication definitive. Ne pas modifier les exports a la main.
- Le fichier `_previews/Plateforme-preview.html` est une copie generee pour visualiser sans connexion Microsoft; ne pas le modifier a la main.
- `Generer-preview.ps1` utilise `Plateforme-v2.html` et genere `_previews/Plateforme-v2-preview.html`. Ne pas modifier cette preview a la main.
- Ne pas modifier les fichiers archives sauf demande explicite.
- Les anciens fichiers HTML multi-pages sont conserves dans `_archives/`.
- Ne pas creer de fichiers `AGENTS.md`, `CLAUDE.md` ou `GEMINI.md` dans ce dossier.

## Architecture active

### Co-Planification — 2.18.0

- Dans Co-Enseignement, conserver Documents, PV, Tableau Miro et Co-Planification.
- Co-Planification présente les quatre périodes : 24/08–18/09, 23/09–11/12, 04/01–16/04, 21/04–25/06, pour 2026-2027.
- Les fichiers sont stockés dans de vrais dossiers de `EPEP - Ressources` : `Co-Planification/2026-2027/01 - Période du 24-08 au 18-09` et les trois dossiers analogues définis par `CO_PLANNING_PERIODS`. Les barres des dates deviennent des tirets dans les noms SharePoint.
- Créer les dossiers manquants uniquement lors d'un dépôt, sans doublon en cas de création concurrente. Aucun repli vers la racine si le dossier est inaccessible.
- Les quatre périodes doivent rester visibles même si leurs dossiers SharePoint ne sont pas encore créés. Leur ouverture ne doit déclencher aucune création ni écriture.
- Conserver l'année scolaire dans le chemin de stockage ; ne pas mélanger les fichiers de deux années ayant les mêmes dates de période.
- Le classement repose sur le chemin, pas sur les métadonnées : chaque période et année reste séparée, même pour les fichiers déposés directement dans SharePoint. Exclure ces fichiers de Documents du co-enseignement et des ressources pédagogiques ordinaires.
- Réutiliser les droits SharePoint et les autorisations de suppression existants. Aucun nouveau type de ressource ou colonne requis. Le formulaire sélectionne la destination automatiquement et conserve les fichiers homonymes par renommage.
- Si le fichier est enregistré mais que les métadonnées échouent, afficher un avertissement explicite et relire le fichier dans sa période ; ne pas inviter à un second dépôt.
- Test local : `node scripts/test-co-planification.cjs`. Microsoft simulé ; validation Elementor/Microsoft réelle nécessaire avant publication.

### Application

- Application React en un seul fichier HTML, integree dans WordPress via Elementor.
- URL cible : `https://epep.ixelles.be/connexion/le-hub-epep/plateforme-epep-2/`.
- La navigation entre onglets est interne a React, sans rechargement de page WordPress.
- Source de travail : React, ReactDOM, Babel et MSAL charges via CDN. Livrable optimise : React/ReactDOM et MSAL inchanges ; Babel utilise uniquement lors de la construction locale.
- La connexion Microsoft est geree dans la source `Plateforme-v2.html` et son livrable genere, sans modifier le PHP WordPress.
- La charte graphique conserve l'identite serigraphie validee le 1 juin 2026, avec l'harmonisation visuelle 2.13.1.
- `Plateforme-v2.html` integre une couche de raffinement visuel supplementaire : modales repensees, nouveau systeme de classes formulaire (`.lbl`, `.inp`, `.ta`, `.sel`, `.fgroup`, `.frow c2/c3`) conforme au modele de reference "La Copie".
- Les variantes et brouillons HTML sont ranges dans `Brouillon/` pour eviter toute confusion avec le fichier actif.

## Donnees

- Les projets et PV des pages Fonction sont stockes dans SharePoint.
- Listes SharePoint utilisees :
  - `EPEP - Projets`
  - `EPEP - PV`
  - `EPEP Agenda`
- Bibliotheque documentaire SharePoint utilisee :
  - `EPEP - Ressources`
- L'onglet `Syntheses` a ete supprime le 5 juin 2026; ne pas le retablir sans besoin valide.
- Pour les ressources pedagogiques, privilegier une bibliotheque documentaire SharePoint plutot qu'une liste classique.
- L'onglet `Ressources pedagogiques` peut uploader directement dans la bibliotheque documentaire `EPEP - Ressources` via Microsoft Graph.
- Pour les ressources de type `Video externe`, utiliser la colonne SharePoint `URL` pour stocker le lien externe.
- Dans `UploadResourceForm`, quand `TypeRessource = Video externe`, le champ `URL` (label simple) est obligatoire et le champ fichier est masque via CSS (`style={{display}}`). Ne jamais utiliser de rendu JSX conditionnel (`{condition && <jsx>}`) pour ce champ : ca fait planter Babel.
- Le visionnage direct est prevu pour les liens YouTube compatibles; les autres liens restent ouvrables dans un nouvel onglet.
- Ne jamais mettre d'URL `youtube.com` dans un placeholder JSX de `Plateforme-v2.html` : Complianz GDPR detecte le domaine et bloque le bloc Babel entier dans Elementor, rendant tous les composants indefinis.
- Les 3 blocs `<script type="text/babel">` ont `data-cookieconsent="ignore"` pour empecher Complianz de les intercepter.
- Depuis la demande utilisateur du 17 septembre 2026, les suppressions sont accessibles aux sept comptes de `EPEP_DELETE_EMAILS`, avec confirmation nominative et vérification dans les fonctions de suppression. Cette liste côté navigateur ne remplace pas les droits SharePoint.
- Le bouton d'ouverture directe de la bibliotheque SharePoint a ete retire de l'onglet `Ressources pedagogiques`; garder l'ouverture directe des documents depuis les listes.
- Dans `Ressources pedagogiques`, conserver trois espaces distincts : `Ressources de l'equipe`, `Programme CECP` et `Profils formation/certification`.
- Le dossier SharePoint racine des programmes doit porter le nom exact `Programme CECP` dans la bibliotheque `EPEP - Ressources`.
- L'explorateur CECP reconstruit l'arborescence a partir de `FileDirRef`, `FileRef`, `FSObjType` et des proprietes `driveItem`; ne pas demander de nouvelles colonnes SharePoint pour ce classement.
- Les dossiers CECP ne doivent pas apparaitre comme des cartes dans les ressources ordinaires.
- L'explorateur CECP affiche uniquement les PDF, avec navigation par dossier, fil d'Ariane et recherche globale dans les titres et chemins.
- `CECP_PREVIEW_RESOURCES` contient uniquement des donnees fictives de visualisation locale et ne doit jamais etre envoye vers SharePoint.
- L'onglet `Contrats d'Objectifs` est connecte a la liste SharePoint `EPEP Contrats Objectifs`; garder le mode preview local pour les tests sans Microsoft.
- Le suivi du contrat d'objectifs est centre sur les tâches : ajout de tâches, modification du statut et calcul automatique des avancements par groupe.
- Les tâches initiales de `Contrats d'Objectifs` viennent des PDF du dossier `Sources Contrats Objectifs`; ne pas inventer d'echeances si elles ne sont pas dans les fiches de mandat.
- Ne plus amorcer automatiquement les tâches du contrat si la liste SharePoint est vide. Les boutons Initialiser SharePoint et Corriger groupes, leurs traitements et leurs messages ont été retirés à la demande de l’utilisateur le 17 septembre 2026. Une liste vide reste vide.
- La colonne de sous-categorie de `EPEP Contrats Objectifs` s'appelle `SousCategorie` dans SharePoint; ne pas envoyer `Souscatégorie`.
- La lecture SharePoint doit rester tolerante aux noms internes de colonnes, notamment `Groupe`, `SousCategorie`, `Titre` et variantes normalisees.
- Dans `Par Fonction`, garder un seul onglet sidebar et des blocs de selection internes pour les fonctions; ne pas retablir les sous-onglets dans la sidebar.
- Les fonctions disponibles dans `Par Fonction` sont : `Cours Généraux`, `PP Bois`, `PP Vente`, `PP Sérigraphie`, `PP ALMSC`, `Paramédical`; la valeur SharePoint pour Paramédical est `Paramédical` (avec accent).
- Le bouton `Nouveautés` du Dashboard utilise la classe CSS `.btn-whats-new`; cette classe doit rester placee apres tous les autres blocs CSS (juste avant `</style>`) pour ne pas etre ecrasee par la charte serigraphie.
- Garder la modale `Nouveautes` du Dashboard a jour lors des changements visibles pour les utilisateurs.
- Les cartes PV doivent rester harmonisees entre `Co-Enseignement`, `Par Fonction` et `Contrats d'Objectifs`; utiliser la presentation commune basee sur `PVCard`.
- Dans `Par Fonction`, le formulaire PV affiche le champ `Matière` uniquement pour `Cours Généraux`; la valeur est envoyee dans la colonne texte SharePoint `Matiere`.
- Dans `Par Fonction`, un PV peut etre lie optionnellement a un projet. Ce lien est stocke uniquement dans `EPEP - PV` via les colonnes texte `ProjetId` et `ProjetTitre`; ne pas ajouter de colonne de liaison dans `EPEP - Projets`.
- Tous les PV de `Par Fonction` et `Co-Enseignement` utilisent les pieces jointes natives de la liste `EPEP - PV`; ne pas stocker leurs fichiers dans `EPEP - Ressources`.
- Plusieurs fichiers peuvent etre lies au meme PV. Les lister dans la carte resume et la modale de detail, avec ouverture directe.
- Dans les cartes resume des PV de `Par Fonction`, afficher chaque fichier lie sous forme de bouton ouvrable directement dans SharePoint. Le clic sur un fichier ne doit pas ouvrir la modale du PV.
- L acces aux pieces jointes de liste passe par l API REST SharePoint `AttachmentFiles` et un jeton SharePoint `AllSites.Write`, distinct du jeton Microsoft Graph.
- Une erreur d upload de fichier PV doit rester visible dans la modale avec le message complet retourne par Microsoft Graph; ne pas fermer silencieusement la modale.
- Dans `Par Fonction`, garder la vue interne `PV par projet` pour consulter rapidement les PV lies a un projet sans ouvrir chaque fiche projet.
- Dans `Par Fonction`, le formulaire Projet affiche le champ `Matière` uniquement pour `Cours Généraux`; colonne SharePoint `Matiere` (sans accent).
- `mapPVItem` doit inclure `matiere: f.Matiere || ""`; sans cette ligne, le filtre par matiere et l'affichage dans les cartes PV ne fonctionnent pas.
- Le composant `PVCard` est compact : titre, date, matiere en badge, apercu 2 lignes. Toute la carte est cliquable et ouvre une modale de detail. Ne pas retablir l'affichage complet inline.
- Les modales de detail PV doivent exister dans tous les composants qui affichent des PV : `FonctionScreen`, `CoEnseignementScreen`, `ContratsScreen`. Les composants `CoEnseignementScreen` et `ContratsScreen` n'ont pas de bouton d'impression (uniquement `FonctionScreen`).
- Dans `Calendrier`, les trois vues sont `mois`, `semaine` et `liste`. La legende des types est affichable et filtre par clic. Le panneau de jour vide propose un bouton `Ajouter ce jour-la` qui pre-remplit la date. La vue liste est groupee par mois.
- Dans `Calendrier`, le filtre de types est multi-selection : `typeFilters` est un `Set`; un `Set` vide signifie tous les types affiches; cliquer sur un pill ajoute ou retire ce type du `Set`; le pill `Tous` remet le `Set` a vide. Ne pas repasser a un filtre mono-valeur string.
- Dans `Qualification / Stage`, conserver le calendrier mensuel et la vue Liste ; l’ancienne grille annuelle à dix colonnes n’est plus la présentation de référence.
- Dans `Qualification / Stage`, l'annee scolaire affichee est fixee par `EPEP_SCHOOL_START_YEAR = 2026`, soit septembre 2026 a juin 2027.
- Dans `Qualification / Stage`, conserver un calendrier mensuel par défaut, une vue Liste et les filtres Tout / Qualifications / Stages communs aux deux vues. Le mois sélectionné filtre aussi la liste. Les barres des périodes traversent les jours et les semaines, sans superposition. Les boutons de métier filtrent les documents et restent placés sous le planning.
- Dans `Qualification / Stage`, les filtres de ressources doivent rester tolerants aux accents, pluriels et variantes SharePoint (`Stage`/`Stages`, `PP Serigraphie`/`PP Sérigraphie`).
- Ne pas traiter les constantes de demonstration restantes comme des donnees definitives.
- Dans `Legislatif et Organisationnel`, conserver les quatre categories `Legislatif`, `Organisationnel`, `Horaires` et `Listes classes`. La date visible doit utiliser la date de creation SharePoint (`Created`) avec le libelle `Ajoute le`.
- Dans `Legislatif et Organisationnel > Listes des classes`, le generateur lit la liste SharePoint `EPEP Liste élèves` et conserve les documents publies de type `Listes classes` sous le generateur.
- Mapping stable de `EPEP Liste élèves` : `Titre` = nom, `Prénom` = prenom, `Classe` = classe complete, `Groupe PP` = groupe de pratique professionnelle, `Religion` = cours philosophique, `Type d'enseignement` = type d'enseignement. Toutes ces colonnes sont du type SharePoint `Une seule ligne de texte`.
- Ne pas retablir l'ancienne colonne `AnFF` ou un champ `Annee` dans les tableaux d'eleves. La valeur de `Classe` est utilisee directement, sans transformation.
- La recherche du generateur filtre le nom, le prenom, la classe, le groupe PP, la religion et le type d'enseignement. Elle agit sur l'apercu et l'impression ponctuelle, jamais sur la publication complete.
- Le bouton `Imprimer / PDF` reste accessible aux utilisateurs connectes. Le bouton `Mettre a jour SharePoint` est reserve aux adresses presentes dans `STUDENT_PDF_PUBLISHERS`; l'unique compte autorise actuellement est `bilal.benissa@secondairexl.com`.
- La publication administrative genere toutes les classes, les familles PP et les cours philosophiques, puis remplace les PDF de meme nom dans `EPEP - Ressources` avec le type `Listes classes`. Garder des noms de fichiers stables et `_conflictBehavior: "replace"` pour eviter les doublons.
- La lecture des listes SharePoint suit `@odata.nextLink`; ne pas retirer cette pagination, car la liste des eleves peut depasser la premiere page Microsoft Graph.
- Dans `Co-Enseignement`, le tableau Miro est integre en consultation seule. L'affichage sans connexion depend du partage Miro `Toute personne disposant du lien` en lecture. Ne pas retablir l'ancienne Timeline sans besoin valide.
- Le composant `UploadResourceForm` inclut un champ optionnel `Nom du document` (`customName`). Si renseigne, il est passe comme `_customName` dans les `fields` de `uploadSharePointDocument`, qui l'extrait avant envoi a SharePoint et renomme le fichier (extension originale conservee). Si vide, le nom du fichier original est utilise. Ne pas envoyer `_customName` directement comme colonne SharePoint.
- Pour un lien partagé, le nom est obligatoire et aussi enregistré dans `Title`. À la lecture, préférer le nom du raccourci (`FileLeafRef`, puis `driveItem.name`) au titre générique SharePoint ; masquer l’extension `.url`.
- Dans la charte serigraphie v2, `--purple` est un alias de `--blue` et `--orange` est un alias de `--coral`. Ne pas introduire de vraies valeurs violet, rose ou orange dans le CSS : utiliser `--blue` ou `--coral` directement. Les pigments v2 sont mats : corail `#DD6242`, jaune `#E6B83D`, vert `#3A9A70`.

## Design system formulaires (v2)

Classes a utiliser dans tous les formulaires de `Plateforme-v2.html` :

| Element | Classe JSX | Description |
|---|---|---|
| Label | `lbl` | Public Sans 12px, graisse 650, casse normale, couleur `--ink` |
| Champ requis | `req` (dans span) | Astérisque corail via `<span className="req">*</span>` |
| Input texte/date/heure/nombre | `inp` | Fond papier `#FFFCF2`, bordure `#B7AA90`, coins 10px, hauteur minimale 44px |
| Textarea | `ta` + `spellCheck={false}` | Meme fond, resize vertical, spellcheck desactive obligatoire |
| Select | `sel` | Meme fond, chevron SVG bleu, fleche native masquee |
| Groupe label+champ | `fgroup` | Margin-bottom 16px |
| Rangee 2 colonnes | `frow c2` | Grid 1fr 1fr, gap 12px |
| Rangee 3 colonnes | `frow c3` | Grid 1.2fr 1.2fr 0.8fr, gap 12px |
| Bouton action principale | `btn btn-primary` | Corail plein |
| Bouton annuler/fermer | `btn btn-ghost` | Contour discret, jamais corail plein |

Règles non négociables :
- Le bouton qui enregistre/cree/valide = `btn btn-primary` (corail plein). Jamais inverser.
- Le bouton Annuler/Fermer = `btn-ghost`. Jamais en corail.
- Tous les `textarea` ont `spellCheck={false}` sans exception.
- Les champs courts (date, duree, matiere, heure) sont regroupes en `frow c2` ou `frow c3`.
- La couleur de focus des champs suit `--salle` (bleu `#3A4D9E` pour la Plateforme).

## Versionnage

La version de `Plateforme.html` et de `Plateforme-v2.html` suit le semantic versioning `MAJOR.MINOR.PATCH`.

Règle d'incrément à appliquer à chaque fin de session :

| Type de changement | Incrément | Exemples |
|---|---|---|
| Correction de bug, fix visuel, ajustement CSS | **PATCH** | Corriger une couleur, fixer un hover, ajuster un spacing |
| Nouvelle fonctionnalité ou animation sans casser l'existant | **MINOR** | Ajouter un onglet, un skeleton, un composant, une animation |
| Changement qui casse la compatibilité des données ou la structure | **MAJOR** | Renommer les colonnes SharePoint, refondre la navigation, changer l'architecture |

Quand on incrémente un chiffre, ceux à droite repassent à zéro.

La version courante est notée dans `CONTEXTE.md` en tête de fichier.  
L'agent doit proposer la version mise à jour à chaque `MAJ MD` ou `FIN SESSION`.

A chaque `MAJ MD`, mettre à jour les trois endroits en même temps :

1. `CONTEXTE.md` — table d'historique des versions (en tête de fichier)
2. `README.md` — ligne "Version courante" sous le titre
3. Le fichier HTML travaille (`Plateforme.html` ou `Plateforme-v2.html`) - constante `EPEP_VERSION` en haut du bloc `<script type="text/babel">`

Pendant la phase v2, mettre a jour `Plateforme-v2.html` sans reporter automatiquement la version dans `Plateforme.html`.

## Contraintes

- Ne pas toucher au PHP WordPress.
- Ne pas remplacer l'authentification WordPress par Microsoft 365.
- La connexion Microsoft doit rester limitee a la plateforme.
- Verifier dans WordPress/Elementor apres toute modification visuelle ou fonctionnelle.
- La plateforme doit rester en plein ecran dans Elementor : `#epep-app` occupe le viewport et `.main` gere le scroll vertical interne.
- Les popups doivent rester utilisables sur mobile : contenu scrollable dans la modale et boutons de bas de formulaire visibles sans zoom.
- Les popups de detail et de formulaire doivent conserver un fond papier coherent sur `.modal`, `.modal-head`, `.modal-body` et `.modal-foot`; ne pas retablir de bande blanche ou de footer plein separe.
- Si un HTML contient une chaine qui ecrit un script d'impression, echapper la fermeture `</script>` en `<\/script>` pour ne pas couper le script principal dans Elementor/Babel.
- Attention Elementor : ne pas retablir l'ancien bloc complet de generation de rapports/syntheses sans test progressif. Il a provoque une erreur serveur 404 a la publication Elementor le 28 mai 2026.

- Le dossier racine des profils porte le nom exact `Profils formation et certification` dans `EPEP - Ressources`. Afficher tous ses documents et sous-dossiers par secteur, sans nouvelles colonnes. Exclure son contenu des ressources de l'equipe. Les exemples `PROFILES_PREVIEW_RESOURCES` restent locaux.

## Harmonisation visuelle 2.13.1 — 15 septembre 2026

- Conserver **Dashboard** dans le menu et le titre, selon la decision utilisateur du 15 septembre 2026. Cette decision remplace les anciennes demandes de renommage en Tableau de bord.
- Boutons : `btn btn-primary` (ou alias existant `btn-green`) pour creer/enregistrer ; `btn` pour les actions secondaires ; `btn btn-ghost` pour annuler/fermer ; `btn btn-link` pour consulter. Ne pas appliquer le corail a toutes les classes `btn`.
- Le bloc CSS `Composants communs 2.13.1` dans le deuxieme style definit les composants harmonises. Modifier ce bloc pour leurs prochains ajustements ; ne pas empiler une nouvelle couche generale. Les anciennes declarations visuelles concurrentes des boutons ont ete retirees.
- Arrondi commun des controles : 10px. Onglets et filtres actifs en bleu `#3A4D9E`. Focus clavier visible. Labels Public Sans en casse normale.
- Les filtres du calendrier sont des boutons avec `aria-pressed` ; conserver le Set multi-selection et le bouton Tous.
- La presence d une modale releve le contenu au-dessus de l entete mobile ; conserver le titre, la fermeture et les actions accessibles.

## Performance 2.14.0 — 16 septembre 2026

- Modifier uniquement `Plateforme-v2.html`, puis executer `node scripts/construire.cjs` pour produire `_exports/Plateforme-v2-optimisee.html` et les deux previews. Ne pas modifier les fichiers generes a la main.
- Le livrable conserve les trois blocs et `data-cookieconsent="ignore"` mais utilise JavaScript precompile au lieu de `text/babel`. Verifier Elementor/Complianz avant publication.
- Cache de lecture en memoire, TTL 60 secondes, isolation par compte. Actualiser force le reseau ; ecritures et deconnexion invalident le cache. Aucune persistance des donnees scolaires dans localStorage.
- Garder la pagination, la deduplication des lectures simultanees et la protection contre les reponses tardives.
- Les fichiers PV sont lus a la consultation, quatre lectures simultanees maximum. Conserver les boutons d ouverture directe, le chargement et la possibilite de reessayer en cas d erreur.
- Dashboard : chargement et erreurs independants pour chaque rubrique.
- Les mesures locales sont simulees ; ne pas les presenter comme des temps SharePoint reels.

## Évolutions 2.15.0 — 17 septembre 2026

- Formulaire documentaire commun : fichier ou lien HTTPS, nom obligatoire pour un lien, bouton Tester le lien, aucune gestion du statut des documents. Les statuts des tâches, projets et événements sont conservés.
- Les liens sont représentés par un fichier `.url` dans `EPEP - Ressources`, avec la cible dans la colonne existante `URL`. Ne jamais recopier le document cible. Les autorisations de collaboration sont définies dans Microsoft 365.
- L’ouverture utilise le lien externe validé lorsqu’il existe. Le téléchargement d’une copie concerne uniquement les fichiers ; les liens ouvrent l’original.
- Une suppression de ressource résout toujours le driveItem depuis l’élément de la bibliothèque EPEP, jamais depuis l’adresse externe. Supprimer un lien conserve sa cible. Aucun bouton de suppression de dossier.
- Supprimer un projet conserve ses PV ; supprimer un PV supprime aussi ses pièces jointes natives, après confirmation explicite. L’interface conserve l’élément et affiche l’erreur si SharePoint refuse.
- Comptes autorisés : bilal.benissa@secondairexl.com, mohamed.mesfioui@secondairexl.com, sabrina.constant@secondairexl.com, moustafa.mjoti@secondairexl.com, david.petermans@secondairexl.com, anais.roland@secondairexl.com, jeanmarc.debeur@secondairexl.com. Correspondance exacte sans sensibilité à la casse.
- Par Fonction : Récents par défaut et après changement de fonction ; projets, PV sans doublons et documents de planification triés par date, dix éléments puis Voir les activités précédentes. La planification existante contient des documents sans dates d’événement ; ne pas inventer d’échéances.
- Conserver le retrait des compteurs Total / Supports / Validées des ressources et de la mention Chantier pédagogique en Co-Enseignement.
- Les PV du Contrat d’objectifs restent locaux à la session. Leur suppression locale ne doit jamais viser une liste SharePoint par identifiant. Les documents communs sont persistés dans EPEP - Ressources depuis la version 2.16.0.

## Correction 2.15.1 — retour utilisateur du 17 septembre 2026

- Calendrier Qualification / Stage : Mois par défaut, Liste, mois précédent/suivant, Ce mois-ci et filtres Tout / Qualifications / Stages. Cette décision remplace la liste chronologique et la tentative de retour annuel.
- Documents : seul un bouton ⋯ est visible pour les actions secondaires. Ouverture directe conservée par clic sur le document. Ne pas remettre une rangée de boutons sur chaque document.
- Menu d’actions dans un dialogue natif au-dessus du contenu pour éviter le rognage par les cartes. Téléchargement et suppression y sont accessibles ; les autorisations restent inchangées.
- Les pièces jointes affichent leur titre et leur menu sur la même ligne. Échap ferme le menu sans fermer le PV.

## Documents communs du contrat — 2.16.0, 18 septembre 2026

- Documents communs est le premier onglet et la vue par défaut ; Actions vient en deuxième. Les PV existants sont accessibles depuis Actions > PV de réunions.
- Les documents du contrat sont désormais persistés dans EPEP - Ressources. TypeRessource = Document, Fonction = Toutes, Tags contient le marqueur exact `epep-contrat-objectifs`. Aucune nouvelle colonne ou valeur de choix nécessaire.
- Documents globaux, sans GT associé. Formulaire commun fichier/lien, sans statut ni champ Fonction. Menus ⋯ conservés. Les documents marqués sont exclus des ressources pédagogiques ordinaires.
- Seuls les PV du contrat restent locaux à la session ; les anciennes mentions de documents locaux sont historiques.

## EVI — 2.17.0

- Conserver l’ordre Documents communs (par défaut), Actions, EVI. Les PV restent accessibles sous Actions.
- EVI utilise le formulaire commun fichier/lien, la recherche et les menus ⋯, sans GT ni statut documentaire.
- Stocker les documents EVI dans `EPEP - Ressources`, avec le marqueur `epep-contrat-objectifs-evi` dans `Tags`. Les documents communs utilisent `epep-contrat-objectifs`. EVI est prioritaire si les deux marqueurs sont présents.
- Exclure EVI des documents communs et des ressources pédagogiques ordinaires. Conserver les permissions existantes ; aucun nouveau schéma SharePoint requis.
