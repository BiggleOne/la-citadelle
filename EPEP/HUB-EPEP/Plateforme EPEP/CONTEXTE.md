# CONTEXTE - Plateforme EPEP

## Version courante

`2.18.0` — 6 octobre 2026. Ajout de Co-Planification dans Co-Enseignement : quatre périodes, consultation et dépôt dans des dossiers SharePoint distincts pour 2026-2027. Version locale ; validation Microsoft/Elementor réelle encore nécessaire.

Les périodes demandées sont conservées exactement : 24/08–18/09, 23/09–11/12, 04/01–16/04 et 21/04–25/06. Le chemin `EPEP - Ressources/Co-Planification/2026-2027/` contient les dossiers numérotés de période, créés au premier dépôt. Le classement est fondé sur le chemin, y compris sans métadonnées. Un fichier déposé dans une période n'apparaît pas dans les autres ni dans Documents du co-enseignement ou les ressources pédagogiques ordinaires.

Validation locale du 6 octobre : construction réussie ; tests Co-Planification, Documents communs/EVI et cache réussis. Contrôles avec un compte enseignant simulé : quatre dépôts homonymes, séparation après rechargement et par année, doublon renommé, création concurrente, erreurs 403/503 et reprise, fichier sans métadonnées, preview sans écriture. Captures ordinateur/mobile et résultats dans `_previews/co-planification-2.18.0/`. Aucun accès ni changement aux données Microsoft réelles, aucune publication effectuée.

Signalement complémentaire : les liens apparaissent sous « Document partagé ». Le mapping préfère maintenant le nom du fichier/raccourci, y compris driveItem.name si FileLeafRef manque ; les nouveaux liens enregistrent aussi le nom saisi dans Title. Test navigateur réussi avec titres génériques et noms uniquement dans driveItem. Les données réelles n’ont pas été modifiées.

Le signalement d’un document invisible a révélé un défaut reproductible : la lecture remplaçait les noms internes des champs par leurs libellés, puis recherchait Tags uniquement sous son nom interne. Le mapping documentaire conserve maintenant les deux. Test navigateur reproduit en échec avant correction, réussi après correction avec Tags renommé « Mots-clés ». La cause du fichier réel reste à confirmer : nom et point d’ajout demandés à l’utilisateur. Aucune donnée réelle modifiée, aucune publication effectuée.

## État actuel et décision de publication

MAJ MD du 7 octobre 2026 : source, export et deux previews vérifiés en version `2.18.0`. Rapport de tests Co-Planification relu (`ok: true`, Microsoft simulé). Documentation seule mise à jour ; aucun changement de code ni régénération d'export. Aucun retour confirmant une publication ou une validation Microsoft réelle depuis la livraison locale.

- **Source à modifier :** `Plateforme-v2.html`.
- **Fichier à coller dans Elementor :** `_exports/Plateforme-v2-optimisee.html`.
- **Génération :** `node scripts/construire.cjs` produit le livrable et les deux previews.
- **Preview recommandée :** `_previews/Plateforme-v2-optimisee-preview.html`, sans connexion Microsoft. Ne jamais publier une preview.
- **Validation restante :** bac-à-sable Elementor, Complianz, connexion Microsoft et opérations SharePoint réelles, notamment création du dossier et dépôt avec un compte enseignant. Au 6 octobre 2026, la 2.18.0 est générée localement et non publiée ; la version en ligne n'est pas vérifiée.
- **Nom conservé :** Dashboard. Les anciens renommages mentionnés dans l'historique ne s'appliquent plus.
- **MAJ MD du 17 septembre 2026 :** clarification des rôles source/export/preview et correction des anciennes consignes de publication. Version applicative maintenue à `2.14.0` ; aucun changement de code.

## Historique des versions

| Version | Date | Changement |
|---|---|---|
| `2.18.0` | 06/10/2026 | Co-Planification : quatre dossiers de période, dépôt SharePoint et séparation persistante par période/année |
| `2.17.0` | 18/09/2026 | Troisième onglet EVI, fichiers et liens séparés des documents communs |
| `2.16.2` | 18/09/2026 | Nom des liens conservé, lecture du nom driveItem et enregistrement de Title |
| `2.16.1` | 18/09/2026 | Lecture documentaire tolérante aux libellés de colonnes SharePoint renommés |
| `2.16.0` | 18/09/2026 | Documents communs du contrat persistants, premier onglet par défaut ; Actions en deuxième |
| `2.15.1` | 17/09/2026 | Calendrier Mois/Liste avec filtres ; menus ⋯ et correction des lignes documentaires |
| `2.15.0` | 17/09/2026 | Documents fichier/lien sans statut, Récents, planning, suppressions contrôlées et simplification des interfaces |
| `2.14.0` | 16/09/2026 | Cache, pieces jointes progressives, Dashboard independant par rubrique et compilation locale |
| `2.13.1` | 15/09/2026 | Harmonisation visuelle ; maintien de Dashboard ; correction de la superposition des modales sur mobile |
| `2.13.0` | 15/09/2026 | Espace Profils formation/certification ; même bibliothèque SharePoint ; dossiers par secteur |
| `2.12.0` | 10/09/2026 | Navigation commune `Aller à…` ; retrait du bouton Support de la sidebar ; contrôles desktop/mobile sans erreur JavaScript |
| `1.0.0` | 01/06/2026 | Charte serigraphie validee et appliquee |
| `1.0.1` | 16/06/2026 | Fixes impeccable : timeline, btn-whats-new, empty states, variables typo |
| `1.0.2` | 16/06/2026 | Audit Emil : transition:all, hover guards, printDrop filter, stagger, slideUp |
| `1.1.0` | 16/06/2026 | Nouvelles animations : skeleton dashboard, toast exit, count-up stats, stagger grilles, focus ring |
| `1.2.0` | 18/06/2026 | Refonte design system formulaires : classes `.lbl/.inp/.ta/.sel/.fgroup/.frow`, modales alignees sur le modele "La Copie", boutons Annuler en ghost, astérisques requis |
| `2.0.0` | 22/06/2026 | Version v2 de travail : bouton Retour au Hub, harmonisation visuelle La Copie et libelle Tableau de bord |
| `2.1.0` | 23/06/2026 | Ressources pedagogiques : type Video externe, champ URL video, visionnage direct YouTube et nouveautes utilisateur |
| `2.1.1` | 24/06/2026 | Corrections visuelles : palette mate, retrait des violets/roses hors charte, contrastes boutons et fonds de popups harmonises |
| `2.1.2` | 26/06/2026 | Calendrier v2 : grille mois responsive pleine largeur, vignettes evenements sur deux lignes, meta heure/type et correction overflow des titres longs |
| `2.1.3` | 26/06/2026 | Calendrier v2 : affichage de tous les evenements dans les cases du mois et retours a la ligne dans les panneaux lateraux |
| `2.1.4` | 26/06/2026 | Libelle onglet Informations remplace par Legislatif et Organisationnel dans la sidebar et le titre de page |
| `2.1.5` | 26/06/2026 | Par Fonction : retrait de l option PP du filtre et des formulaires matiere de Cours Generaux |
| `2.1.6` | 26/06/2026 | Sidebar : libelle Contrats d Objectifs renomme Contrat d Objectifs |
| `2.1.7` | 26/06/2026 | Par Fonction : ajout de la modification complete des projets existants depuis la modale de detail |
| `2.2.0` | 26/06/2026 | Qualification Stage : refonte du planning en vue A venir et mois scolaires lisibles |
| `2.2.1` | 26/06/2026 | Qualification Stage : vue annuelle compactee pour reduire le scroll avant les blocs suivants |
| `2.3.0` | 26/06/2026 | Par Fonction : liaison optionnelle des PV aux projets via les colonnes ProjetId et ProjetTitre de la liste PV |
| `2.4.0` | 26/06/2026 | Par Fonction : ajout d une vue PV par projet pour choisir un projet et voir les PV lies |
| `2.4.1` | 26/06/2026 | Dashboard : mise a jour de la modale Nouveautes avec les ameliorations recentes |
| `2.4.2` | 28/06/2026 | Connexion Microsoft : blocage du retour MSAL vers l ancienne URL et alignement sur l URL v2 |
| `2.5.0` | 24/08/2026 | Informations : categories Horaires et Listes classes, nouvelle liste lisible et date d ajout; Co-Enseignement : tableau Miro en consultation et retrait de la Timeline; Qualification Stage : annee 2026-2027; retrait de la suppression des fichiers et corrections d affichage |
| `2.7.0` | 31/08/2026 | Listes des classes : ajout du generateur connecte a une liste SharePoint, avec vues classes, groupes PP, cours philosophiques, apercu responsive et impression A4 |
| `2.8.0` | 31/08/2026 | Generation PDF complete et publication administrative dans `EPEP - Ressources` avec remplacement automatique des fichiers existants |
| `2.8.1` | 31/08/2026 | Ajout de la recherche d eleves par nom, prenom, classe, groupe PP, religion et type d enseignement |
| `2.8.2` | 31/08/2026 | Publication des PDF reservee au compte Microsoft `bilal.benissa@secondairexl.com` |
| `2.8.3` | 01/09/2026 | Alignement des tableaux sur les colonnes SharePoint reelles et suppression complete de l ancienne colonne `AnFF` |
| `2.9.0` | 01/09/2026 | Ressources pedagogiques : explorateur du dossier SharePoint `Programme CECP`, navigation par dossiers, fil d Ariane, recherche globale des PDF et separation des ressources de l equipe |
| `2.10.0` | 03/09/2026 | Par Fonction : ajout de plusieurs fichiers au formulaire PV, stockage dans `EPEP - Ressources` et acces aux fichiers depuis le detail du PV |
| `2.10.1` | 07/09/2026 | Correction des fichiers PV absents du detail : filtrage tolerant des metadonnees et mise a jour locale immediate apres upload |
| `2.10.2` | 07/09/2026 | Cartes resume des PV : affichage des fichiers lies et ouverture directe de chaque document SharePoint |
| `2.10.3` | 07/09/2026 | Stockage PV securise : nom prefixe par l identifiant, sauvegarde maintenue si les metadonnees echouent et message explicite en mode visualisation |
| `2.10.4` | 07/09/2026 | Diagnostic upload PV : la modale reste ouverte et affiche l erreur Microsoft Graph complete en cas d echec |
| `2.11.0` | 07/09/2026 | Tous les PV : migration vers les pieces jointes natives multiples de `EPEP - PV`, lecture et ajout via SharePoint REST, ouverture directe |
| `2.11.1` | 07/09/2026 | Correction de portee : `getSharePointToken` et les fonctions REST de pieces jointes sont replacees au niveau global |

---

## Correction de la preview au 7 septembre 2026

- La preview v2 etait restee en version `2.4.1`, car `Generer-preview.ps1` cherchait le fichier absent `Plateforme.html` et un ancien marqueur Babel.
- Le script utilise desormais `Plateforme-v2.html`, reconnait le marqueur `data-cookieconsent="ignore"` et genere `_previews/Plateforme-v2-preview.html`.
- La preview a ete regeneree et contient maintenant la version `2.10.2`, y compris l affichage et l ouverture directe des fichiers dans les cartes resume des PV.

---

## Etat au 1 septembre 2026

- `Plateforme-v2.html` est la version de travail `2.11.1`.
- L onglet `Legislatif et Organisationnel > Listes des classes` contient un generateur alimente par la liste SharePoint `EPEP Liste élèves`.
- URL de la liste : `https://ixelleseducation.sharepoint.com/sites/EPEP2/Lists/EPEP%20%20Liste%20lves/AllItems.aspx`.
- Colonnes confirmees, toutes en texte simple : `Titre`, `Prénom`, `Classe`, `Groupe PP`, `Religion`, `Type d'enseignement`.
- `Titre` correspond au nom de famille. La valeur `Classe` est utilisee telle quelle; `AnFF` n est plus utilise.
- Les utilisateurs peuvent filtrer, rechercher et imprimer une liste ponctuelle en A4.
- La publication complete genere les PDF des classes, familles PP et cours philosophiques puis remplace les fichiers de meme nom dans `EPEP - Ressources`, avec le type `Listes classes`.
- Le bouton de publication est visible uniquement pour `bilal.benissa@secondairexl.com`; les enseignants conservent uniquement l impression ponctuelle.
- La lecture SharePoint est paginee afin de recuperer tous les eleves.
- La lecture reelle de la liste a ete confirmee par l utilisateur. La generation puis le remplacement reel des PDF dans la bibliotheque restent a tester apres publication de la version `2.8.3` dans Elementor.
- La nouvelle version reste locale tant qu elle n a pas ete collee et publiee dans Elementor.

---

## Etat au 24 aout 2026

- `Plateforme-v2.html` est la version de travail `2.5.0`.
- La modale `Nouveautes` du Dashboard contient quatre entrees datees du 24/08/2026 couvrant les changements visibles de la version.
- `Legislatif et Organisationnel` comprend les categories Legislatif, Organisationnel, Horaires et Listes des classes, une recherche, une liste compacte et la date de creation SharePoint de chaque document.
- `Co-Enseignement` integre le tableau Miro en consultation seule; l'ancien onglet Timeline et son code inutilise ont ete retires.
- `Qualification / Stage` couvre septembre 2026 a juin 2027 et protege les titres longs contre les debordements.
- La suppression des fichiers n'est plus proposee dans les onglets documentaires de la plateforme.
- Le fond du logo est blanc et les symboles de statut du Contrat d'Objectifs ont ete corriges.
- Point bloquant pour la preview : `Generer-preview.ps1` cherche `Plateforme.html`, absent de la racine. `_previews/Plateforme-preview.html` ne valide donc pas les derniers changements de `Plateforme-v2.html`.

---

## Etat au 1 juin 2026

### Objectif

Plateforme interne de suivi pour l'equipe de l'Ecole Edmond Peeters.  
Elle sert a centraliser les projets, PV de reunions, ressources, informations et suivis par fonction.

### Architecture actuelle

L'ancienne architecture Elementor multi-pages a ete abandonnee pour reduire la latence.

Architecture active :

- `Plateforme.html` : fichier unique de la plateforme.
- Integration WordPress : une seule page Elementor.
- URL cible : `https://epep.ixelles.be/connexion/le-hub-epep/plateforme-epep-2/`.
- Navigation interne React avec `setRoute`, sans rechargement WordPress.
- Anciennes versions archivees dans `_archives/2026-05-20-ancienne-version-multipages/`.
- Depuis le 1 juin 2026, `Plateforme.html` utilise la charte graphique serigraphie validee apres test Elementor.
- L'ancienne version verte de `Plateforme.html` est archivee dans `_archives/2026-06-01-avant-charte-serigraphie/`.

Correction du 6 juin 2026 :

- `Plateforme.html` force maintenant `#epep-app` en plein ecran avec `position: fixed`, `100vw` et `100dvh` pour echapper aux largeurs limitees d'Elementor/WordPress.
- Les conteneurs Elementor recents (`.e-con`, `.e-con-inner`, `.elementor-element`) sont neutralises dans le CSS de la plateforme.
- Le scroll vertical reste interne a `.main`; la page WordPress ne doit pas ajouter de scroll horizontal.

### Connexion Microsoft

La plateforme utilise Microsoft MSAL cote navigateur.

- Client ID : `dae10cff-4214-41a3-bd98-6161086c8b7a`
- Tenant ID : `078bb307-c86e-4d8a-b012-e125dd53ed4e`
- Redirect URI : `https://epep.ixelles.be/connexion/le-hub-epep/plateforme-epep-2/`
- Permissions Graph configurees :
  - `User.Read`
  - `Sites.ReadWrite.All`

La connexion Microsoft est propre a la plateforme et ne doit pas remplacer la connexion WordPress.

### SharePoint

Site SharePoint :

`https://ixelleseducation.sharepoint.com/sites/EPEP2`

Listes utilisees :

- `EPEP - Projets`
- `EPEP - PV`

Colonnes principales `EPEP - Projets` :

- Titre
- Fonctions
- Description
- Responsable
- Priorite
- DateDebut
- DateFin
- Avancement
- Actions

Colonnes principales `EPEP - PV` :

- Titre
- Fonctions
- Description
- DateReunion
- Duree
- Participants
- CompteRendu
- Decisions
- Actions
- ProchaineReunion

Choix `Fonctions` attendus :

- Cours Generaux
- PP Bois
- PP Vente
- PP Serigraphie
- PP ALMSC
- Paramédical

### Pages Fonction

Les pages Fonction sont maintenant reliees a SharePoint.

Fonctionnalites en place :

- creation d'un projet dans `EPEP - Projets`;
- creation d'un PV dans `EPEP - PV`;
- lecture des projets et PV depuis SharePoint;
- filtrage par fonction;
- un seul onglet `Par Fonction` dans la sidebar, avec choix de la fonction par blocs en haut de page;
- mini-dashboard par fonction;
- ouverture d'un projet ou PV en popup de detail;
- modification de l'avancement d'un projet avec enregistrement SharePoint;
- impression possible d'un PV depuis sa popup de detail.

Les PV sont consultables en detail et imprimables, mais pas encore modifiables.

Mise a jour du 6 juin 2026 :

- ajout du champ `Matière` dans le formulaire de creation de PV uniquement pour `Cours Généraux`;
- valeurs proposees : `PP`, `Mathématiques`, `Français`, `Education physique`, `Education sociale`, `CPC`, `Education musicale`, `Education artistique`, `Religion`;
- la valeur est sauvegardee dans la colonne texte SharePoint `Matiere`;
- le champ est relu depuis SharePoint et affiche dans les cartes, le detail et l'impression du PV quand il existe.

Correction du 4 juin 2026 :

- le code d'impression des PV ouvre une fenetre imprimee separee pour ne pas imprimer toute la plateforme;
- la fermeture du script d'impression doit etre ecrite `<\/script>` dans la chaine HTML, sinon Elementor/Babel coupe le script principal et la plateforme devient blanche au rafraichissement;
- la navigation `Par Fonction` a ete simplifiee : suppression des sous-routes `fonction:*` et des sous-items de sidebar, remplacés par des cartes internes `Cours Generaux`, `PP Bois`, `PP Vente`, `PP Serigraphie`, `PP ALMSC`.

### Syntheses supprime

L'ancien onglet `Rapports` a ete transforme en `Syntheses` le 3 juin 2026, puis supprime le 5 juin 2026 car il ne servait pas pour le moment.

Ce qui a ete retire de l'interface active :

- lecture des listes existantes : projets, PV, ressources et agenda;
- indicateurs globaux : projets actifs, points a surveiller, PV recents, evenements a venir;
- bloc `Points a reprendre`;
- bloc `Derniers PV`;
- resume par fonction;
- bouton de copie d'une synthese courte.

Incident Elementor du 28 mai 2026 :

- Elementor renvoyait une erreur serveur 404 lors de la publication de `Plateforme.html`.
- Tests effectues : HTML simple, script inline, React, Babel, MSAL, chaines Microsoft, `window.open`, taille de fichier, CSS complet.
- Tous ces tests etaient OK.
- Le bloc fautif a ete isole dans `RapportsScreen`, plus precisement dans l'ancien bloc de generation detaillee de rapports.
- Le bloc `Ressources pedagogiques` n'etait pas responsable.
- Garder une approche progressive pour ne pas retablir l'ancien bloc de generation detaillee en une seule fois.

Decision a garder pour plus tard : ne relancer une vue de synthese que si un besoin concret apparait, par exemple une sauvegarde ou un export archive.

### Ressources pedagogiques

Bibliotheque documentaire SharePoint creee :

`EPEP - Ressources`

Colonnes configurees :

- `Description` : plusieurs lignes de texte
- `TypeRessource` : choix
- `Fonction` : choix
- `Tags` : une seule ligne de texte
- `Statut` : choix

Etat actuel :

- l'onglet `Ressources pedagogiques` lit la bibliotheque SharePoint;
- recherche et filtres en place;
- bouton `Ajouter une ressource` en place;
- upload direct depuis la plateforme vers la bibliotheque documentaire SharePoint `EPEP - Ressources`;
- formulaire d'upload avec fichier, type, fonction, description, tags et statut;
- les metadonnees sont enregistrees automatiquement sur l'element SharePoint apres l'upload;
- la liste des ressources est actualisee automatiquement apres ajout;
- les documents peuvent etre supprimes depuis les onglets qui utilisent `EPEP - Ressources`; la suppression cible le fichier reel via `driveItem` Microsoft Graph;
- le bouton `Ouvrir SharePoint` de l'onglet `Ressources Pedagogiques` a ete retire le 5 juin 2026; l'ouverture directe des documents reste possible depuis les listes;
- le lien SharePoint n'est plus code en dur : la plateforme recupere l'URL reelle de la bibliotheque via Microsoft Graph.

Decision du 1 juin 2026 :

- l'ancien bouton `Uploader via SharePoint`, qui ouvrait une URL codee en dur et pouvait produire une erreur 404, a ete remplace;
- l'upload direct utilise le drive SharePoint associe a la bibliotheque documentaire;
- si l'upload renvoie une erreur 403, verifier le consentement Microsoft Graph pour `Sites.ReadWrite.All`.

Correction du 4 juin 2026 :

- la lecture des documents de `EPEP - Ressources` recupere maintenant `fields,driveItem`;
- `mapResourceItem` conserve le `driveItemId`;
- `window.epepDeleteResource` supprime le fichier via `/drives/{driveId}/items/{driveItemId}`;
- si le `driveItemId` manque, la plateforme tente de le retrouver depuis l'element de liste avant suppression;
- il ne faut plus utiliser une suppression de l'element de liste comme fallback silencieux, car cela peut masquer le document dans l'interface sans supprimer correctement le fichier attendu;
- un document deja supprime de l'interface mais encore visible dans SharePoint doit etre nettoye directement dans SharePoint si la plateforme ne le relit plus.

### Contrats d'Objectifs

Objectif de travail valide le 1 juin 2026 :

- l'onglet doit suivre principalement des tâches concretes;
- l'utilisateur doit pouvoir ajouter des tâches;
- l'utilisateur doit pouvoir modifier le statut des tâches;
- chaque groupe doit afficher une ligne ou barre d'avancement globale calculee sur ses tâches;
- la version actuelle est connectee a SharePoint pour les tâches, avec fallback local en mode preview.

Groupes de travail a utiliser, alignes sur les choix SharePoint :

- GT Stage
- Appartenance a l'equipe et a l'ecole
- Cellule PIT
- Accueil des nouveaux enseignants
- Locaux et batiment
- Communication
- Regles et sanctions
- Optimisation pedagogique
- Activites extra-muros et voyages avec nuitees

Statuts de tâche prevus :

- A faire
- En cours
- Bloquee
- Terminee
- Reportee

Calcul d'avancement propose :

- A faire : 0 %
- En cours : 50 %
- Bloquee : 25 %
- Terminee : 100 %
- Reportee : 0 %, a ajuster si necessaire apres test.

Etat implemente le 1 juin 2026 :

- remplacement de l'ancienne maquette par un suivi local des tâches;
- affichage des 9 groupes de travail;
- ajout d'une tâche via popup;
- modification directe du statut d'une tâche dans le tableau du groupe;
- calcul automatique de l'avancement global et de l'avancement par groupe;
- filtre par statut dans le detail d'un groupe;
- bouton `Documents/PV` conserve comme emplacement futur, non connecte pour l'instant.

Etat implemente le 3 juin 2026 :

- creation du dossier source `Sources Contrats Objectifs`;
- lecture des 9 fiches de mandat PDF disponibles;
- extraction de 54 tâches initiales, soit 6 tâches pour chacun des 9 groupes;
- integration des tâches dans `CONTRACT_ACTIONS` de `Plateforme.html`;
- aucune echeance n'a ete inventee : les dates restent vides tant qu'elles ne sont pas validees;
- ajout d'une vraie modification de tâche via popup;
- ajout de sous-onglets locaux `Tâches`, `Documents` et `PV`;
- ajout local de documents et de PV possible dans l'interface, mais sans persistance SharePoint pour ces deux sous-onglets pour l'instant.

PDF traites dans `Sources Contrats Objectifs` :

- `1. Fiche de mandat - GT Stage.pdf`
- `2. Fiche de mandat - Cellule PIT.pdf`
- `3.  Fiche de mandat - Accueil des nouveaux enseignants.pdf`
- `4. Fiche de mandat - Locaux et batiment.pdf`
- `5. Fiche de mandat - Communication.pdf`
- `7. Fiche de mandat - Regles et sanctions.pdf`
- `8. Fiche de mandat - Optimisation pedagogique.pdf`
- `9. Fiche de mandat - Activites extra-muros et voyages avec nuitees.pdf`
- `10.  Fiche de mandat - Appartenance a l'equipe et a l'ecole.pdf`

Liste SharePoint creee pour rendre les statuts persistants :

- Nom : `EPEP Contrats Objectifs`
- URL reelle, avec deux espaces entre `EPEP` et `Contrats` : `https://ixelleseducation.sharepoint.com/sites/EPEP2/Lists/EPEP%20%20Contrats%20Objectifs/AllItems.aspx`
- Colonnes confirmees :
  - `Titre` : une seule ligne de texte
  - `Groupe` : choix
  - `Responsable` : une seule ligne de texte
  - `Echeance` : date et heure
  - `Statut` : choix
  - `Priorite` : choix
  - `Commentaire` : plusieurs lignes de texte
  - `Ordre` : nombre
  - `AnneeScolaire` : une seule ligne de texte
  - `SousCategorie` : choix, utilisee pour les sous-categories `Compétences clés`, `Continuité`, `Orientation`
- Choix confirmes pour la colonne `Groupe` : `GT Stage`, `Cellule PIT`, `Accueil des nouveaux enseignants`, `Locaux et batiment`, `Communication`, `Regles et sanctions`, `Optimisation pedagogique`, `Activites extra-muros et voyages avec nuitees`, `Appartenance a l'equipe et a l'ecole`
- Choix `Statut` : `A faire`, `En cours`, `Bloquee`, `Terminee`, `Reportee`
- Choix `Priorite` : `Basse`, `Moyenne`, `Haute`

Verification locale du 3 juin 2026 :

- preview regeneree avec `Generer-preview.ps1`;
- test Playwright OK sur `_previews/Plateforme-preview.html`;
- controle : 54 tâches, onglets Documents/PV visibles, popup de modification fonctionnelle, aucune erreur console.

Connexion SharePoint du 3 juin 2026 :

- `Plateforme.html` declare `contractsListName: "EPEP Contrats Objectifs"`;
- `Plateforme.html` utilise l'URL reelle `EPEP%20%20Contrats%20Objectifs`;
- lecture des tâches depuis la liste SharePoint quand l'utilisateur est connecte a Microsoft;
- si la liste est vide, amorcage automatique des 54 tâches initiales issues des PDF;
- l'interface affiche l'etat de synchronisation SharePoint pour distinguer les tâches locales des tâches réellement lues dans la liste;
- bouton `Initialiser SharePoint` ajoute pour forcer l'amorcage si l'automatisme n'a pas rempli la liste;
- creation d'une nouvelle tâche dans SharePoint depuis la plateforme;
- modification d'une tâche dans SharePoint depuis la popup;
- modification rapide du statut avec enregistrement SharePoint;
- en mode preview, les tâches restent locales et aucun appel SharePoint n'est effectue;
- test Playwright local OK apres connexion du code : 54 tâches, `GT Stage`, statut preview visible et aucune erreur console.

Etat mis a jour le 5 juin 2026 :

- la colonne SharePoint de sous-categorie a ete corrigee dans le code : `SousCategorie`, sans accent;
- la lecture des colonnes SharePoint a ete rendue plus robuste pour eviter que `Groupe` soit lu comme champ non classe;
- ajout d'une fonction de correction des groupes dans `Contrats d'Objectifs`, utile si des tâches ont ete creees dans SharePoint avec un groupe mal relu;
- apres test utilisateur, la liste SharePoint contient 102 tâches; les groupes sont classes correctement dans SharePoint et l'interface doit lire directement le champ `Groupe`;
- les tâches Optimisation pedagogique detaillees utilisent les sous-categories `Compétences clés`, `Continuité` et `Orientation`;
- l'affichage des PV de `Contrats d'Objectifs` utilise maintenant la meme carte que `Co-Enseignement`.

### Mise a jour du 16 juin 2026 - Audit design et animations

#### Audit impeccable (corrections visuelles)

- Ajout des variables `--font-display` et `--font-body` dans `:root`; elles etaient utilisees dans 30+ selecteurs sans etre declarees (fallback silencieux sur Archivo).
- Timeline : couleurs `#a855f7` et `#7c3aed` (violet dur) remplacees par `var(--blue)` et `var(--coral)` conformement a la charte.
- `.btn-whats-new` : gradient violet-rose remplace par `var(--yellow)` avec ombre encree sérigraphie.
- Empty states : textes reformules et boutons d'action ajoutes (`DashboardEmpty` etendu avec prop `action` et `onAction`).
- Entrées staggerées `printDrop` ajoutees sur les cartes du dashboard (5 items, delais 40-200ms).

#### Audit Emil Kowalski (qualite des animations)

- `transition: all` elimine partout (9 occurrences); remplace par les proprietes exactes ciblees.
- `transform` ajoute au bloc transition serigraphie : le hover des cartes (`translate(-1px,-1px)`) est maintenant fluide.
- `filter: saturate()` supprime de `@keyframes printDrop` : evite la creation de calque GPU inutile en Safari.
- `overprintPulse` : `ease-in-out` → `linear` pour une boucle infinie au rythme uniforme.
- Stagger dashboard : delai maximum ramene de 280ms a 200ms (50ms entre items).
- `slideUp` : `translateY(20px)` → `translateY(8px)` pour une entree moins theatrale.
- Hover cartes entoure de `@media (hover: hover) and (pointer: fine)` : plus de lift au tap sur mobile.

#### Nouvelles animations

- `@keyframes toastLife` : entree + maintien + sortie en une seule animation CSS (2,5s); le DOM est retire a 2,8s.
- Skeleton loaders : classe `.skeleton-pulse` avec shimmer `skeletonSwipe`; les 5 panneaux du dashboard affichent des barres de chargement pendant la lecture SharePoint.
- Stagger grilles : `.grid > *:nth-child()` donne un entree en cascade a toutes les cartes hors dashboard (Ressources, Par Fonction, Contrats, Co-Enseignement).
- `useCountUp` : hook React qui incremente les chiffres des `StatCard` de 0 a leur valeur reelle en 680ms (ease-out-cubic).
- Focus ring : transition `box-shadow` fluide sur les champs de formulaire au focus (18ms, courbe expo).

#### Versionnage

Regle de versionnage semantic ajoutee dans `INSTRUCTIONS.md`.  
Version mise a jour : `1.1.0`.

### Mise a jour du 26 juin 2026 - Dashboard v2.4.1

- La modale `Nouveautes` du Dashboard liste maintenant les ameliorations recentes : PV lies aux projets, vue `PV par projet`, modification complete des projets, refonte `Qualification / Stage` et ameliorations du calendrier.

### Mise a jour du 26 juin 2026 - Par Fonction v2.4.0

- Ajout d un troisieme onglet interne `PV par projet` dans `Par Fonction`.
- L utilisateur peut choisir un projet de la fonction active et voir uniquement les PV lies a ce projet.
- La vue respecte le filtre matiere de `Cours Generaux` et remet la selection projet a zero quand le filtre ou la fonction change.

### Mise a jour du 26 juin 2026 - Par Fonction v2.3.0

- Les PV de `Par Fonction` peuvent etre lies a un projet existant de la meme fonction depuis le formulaire `Nouveau PV`.
- Le lien est stocke uniquement dans la liste SharePoint `EPEP - PV`, via les colonnes `ProjetId` et `ProjetTitre`.
- Les cartes et la modale de detail d un PV affichent le projet lie quand il existe.
- La fiche detail d un projet affiche automatiquement les PV lies a ce projet.

### Mise a jour du 26 juin 2026 - Qualification Stage v2.2.1

- Le bloc `Planning annuel` de `Qualification / Stage` est remplace par une vue plus lisible : `A venir` puis mois scolaires de septembre a juin.
- Les evenements de type `Qualification` et `Stages` restent alimentes par le calendrier general.
- Chaque mois affiche ses evenements sous forme de cartes cliquables avec type, titre, periode et lieu si disponible.
- Les anciennes vues `Graphique` / `Liste` ne sont plus exposees dans cette zone.
- La vue a ete compactee en 2.2.1 : moins de hauteur pour `A venir`, mois en grille 5 colonnes sur desktop, 2 colonnes sur tablette et 1 colonne sur mobile afin de reduire le scroll avant les blocs suivants.
### Mise a jour du 26 juin 2026 - Modification projets v2.1.7

- Dans `Par Fonction`, la modale de detail d'un projet propose maintenant un bouton `Modifier`.
- Le formulaire projet existant est reutilise en mode edition avec les champs pre-remplis : titre, description, responsable, matiere, priorite, avancement, dates et actions.
- La sauvegarde utilise `window.epepUpdateProject` et met a jour les champs SharePoint existants sans changer la structure de liste.
### Mise a jour du 26 juin 2026 - Libelle Contrat v2.1.6

- Le libelle visible de l'onglet `Contrats d'Objectifs` devient `Contrat d'Objectifs` dans la sidebar.
- La route `contrats`, le composant `ContratsScreen` et la configuration SharePoint ne changent pas.
### Mise a jour du 26 juin 2026 - Matieres Cours Generaux v2.1.5

- L'option `PP` est retiree du filtre matiere de `Cours Generaux` dans `Par Fonction`.
- L'option `PP` est aussi retiree des listes matiere des formulaires Projet et PV pour eviter de creer de nouveaux elements incoherents.
- Les anciens projets ou PV deja etiquetes `PP` restent lisibles si SharePoint en contient.
### Mise a jour du 26 juin 2026 - Libelle Informations v2.1.4

- L'onglet Informations Ecole et Legislatives est renomme Legislatif et Organisationnel dans la sidebar.
- Le titre global de la page passe de Informations ecole a Legislatif Organisationnel.
- La logique SharePoint et les filtres Legislatif / Organisationnel ne changent pas.
### Mise a jour du 26 juin 2026 - Calendrier v2.1.3

- La vue Mois affiche maintenant tous les evenements d'une date dans la case, sans limite a trois elements.
- Les lignes du calendrier peuvent grandir verticalement selon le nombre d'evenements.
- Les vignettes laterales `Date selectionnee` et `A venir` acceptent les retours a la ligne sur les titres et metadonnees longues.
### Mise a jour du 26 juin 2026 - Calendrier v2.1.2

- La vue Mois du calendrier utilise maintenant une grille responsive avec colonnes `minmax(0, 1fr)` et layout dedie `agenda-month-layout` pour eviter les debordements horizontaux.
- Les vignettes d'evenement affichent le titre sur deux lignes maximum, puis une meta courte avec heure et type.
- Les titres longs restent contenus dans leur vignette grace a `-webkit-line-clamp`, `overflow-wrap` et `min-width: 0`.
- La preview v2 a ete regeneree dans `_previews/Plateforme-v2-preview.html` et controlee avec Chromium desktop/mobile.
### Mise a jour du 24 juin 2026 - Corrections visuelles v2.1.1

- Passage de la palette v2 vers des pigments plus mats : corail `#DD6242`, jaune `#E6B83D`, vert `#3A9A70`.
- Retrait des vrais violets et roses restants dans `Plateforme-v2.html`; `--purple` reste un alias de `--blue`.
- Correction des contrastes : boutons corail et badges mats utilisent du texte encre quand c'est necessaire.
- Harmonisation des popups : `modal`, `modal-head`, `modal-body` et `modal-foot` utilisent le meme fond papier `var(--paper)` pour eviter les bandes blanches en bas.
- Modale `Nouveautes` completee avec l'entree sur le popup calendrier qui liste tous les elements lorsqu'une date contient plusieurs evenements.
- Preview v2 regeneree dans `_previews/Plateforme-v2-preview.html`; controle Chromium local sans erreur console.
### Mise a jour du 23 juin 2026 - Ressources video externes (v2)

- `Plateforme-v2.html` prend en charge le type de ressource `Video externe` dans l'onglet Ressources pedagogiques.
- Le formulaire d'ajout affiche un champ `URL video` quand ce type est selectionne.
- Les liens YouTube compatibles peuvent etre visionnes directement dans une modale de la plateforme.
- Les liens non integrables restent ouvrables dans un nouvel onglet via `Ouvrir la source`.
- La modale `Nouveautes de la plateforme` a ete mise a jour avec des formulations utiles pour les utilisateurs, sans details techniques.
- Verification locale Playwright en mode preview : onglet Ressources et formulaire video OK, aucune erreur JavaScript bloquante.
### Mise a jour du 18 juin 2026 - Design system formulaires (v2)

#### Contexte

Les formulaires de `Plateforme-v2.html` utilisaient encore les anciennes classes CSS (`field-label`, `field-input`, `field-textarea`, `field-select`, `field-row`, `field`) heritees de la version initiale. Ces classes ne correspondaient plus au modele de reference visuel "La Copie".

#### Ce qui a ete fait dans `Plateforme-v2.html`

Refonte CSS des modales (couche ajoutee en fin de `<style>`) :
- Fond creme `var(--paper-card)` pour la modale, bordure douce, coins 20px.
- Titre modale en Newsreader 600 normal (plus de Big Shoulders uppercase 30px).
- Bouton fermer avec bordure `#CDBA9D`, coins 10px, hover propre.
- Focus des champs passe du bleu RSS au teal `#0F8C84`.
- Fond des champs en `#FFFCF2`, bordure `#CDBA9D`, coins `13px`.

Nouveau systeme de classes formulaire conforme au modele "La Copie" :
- `.lbl` : Big Shoulders 11px uppercase, couleur `--salle-ink` (#26336F).
- `.req` : astérisque corail dans un `<span>`.
- `.inp` : input texte/date/heure/nombre, fond creme `#FBF5E6`, coins 12px.
- `.ta` : textarea, min-height 74px, resize vertical, `spellCheck={false}` obligatoire.
- `.sel` : select avec chevron SVG bleu, fleche native masquee.
- `.fgroup` : conteneur label+champ, margin-bottom 16px.
- `.frow c2` : grille 2 colonnes, `.frow c3` : grille 3 colonnes.

Conversions dans le JSX (10 composants Form + panneaux de detail) :
- 218 elements convertis ; 0 ancienne classe restante dans le JSX.
- `spellCheck={false}` ajoute sur toutes les textareas.
- Astérisques requis encapsules dans `<span className="req">` sur 7 champs.
- Boutons Annuler/Fermer passes de `btn` a `btn-ghost` partout.
- `AgendaEventForm` : Type+Statut regroupes en `frow c2`, Debut+HeureDébut+HeureFin en `frow c3`.
- `NewPVForm` : Matière+Date+Durée regroupes en `frow c3` conditionnel.

Code SharePoint/MSAL, JSX fonctionnel et contenu non touches.

#### Points d'attention

- `Plateforme-v2.html` est la version de travail ; `Plateforme.html` reste la version deployee dans Elementor.
- Avant de deployer v2 dans Elementor, retablir ou adapter la source du generateur de preview, puis tester les formulaires en local.
- La constante `EPEP_VERSION` dans `Plateforme-v2.html` est `2.12.0`; ne pas la reporter dans `Plateforme.html` sans validation de mise en production.

### Programme CECP — ajout du 1er septembre 2026

- Le dossier `Programme CECP` a ete cree par l utilisateur dans la bibliotheque `EPEP - Ressources` et son arborescence de dossiers/PDF y a ete deposee.
- L onglet Ressources pedagogiques propose maintenant deux espaces : ressources de l equipe et Programme CECP.
- L explorateur CECP utilise les chemins et les dossiers reels de la bibliotheque, sans nouvelle liste ni nouvelle colonne SharePoint.
- Les dossiers sont navigables avec un fil d Ariane; la recherche parcourt tous les PDF du dossier CECP en utilisant leur titre et leur chemin.
- Les fichiers non PDF, notamment les index CSV, ne sont pas affiches aux enseignants.
- Les documents CECP sont exclus de l affichage plat des ressources ordinaires.
- Le mode preview contient un petit jeu de dossiers et PDF fictifs afin de tester l interface sans Microsoft 365.

### Fichiers joints aux PV — ajout du 3 septembre 2026

- Le formulaire `Nouveau PV` de `Par Fonction` accepte plusieurs fichiers PDF, Word, Excel, PowerPoint, OpenDocument ou texte.
- Depuis la version `2.11.0`, le PV est cree dans `EPEP - PV` et chaque fichier est ajoute comme piece jointe native de ce meme element. L ancien stockage dans `EPEP - Ressources` est abandonne.
- Aucun changement de structure SharePoint n est necessaire. Les fichiers de type `PV` sont exclus des ressources pedagogiques ordinaires.
- La fiche de detail d un PV liste ses documents et permet de les ouvrir dans SharePoint.
- En cas d echec partiel d upload, le PV reste enregistre et le message indique combien de fichiers n ont pas ete ajoutes.
- Verification locale Chromium reussie sur ordinateur et smartphone : selection multiple, noms des fichiers, bouton d enregistrement, absence de debordement horizontal et aucune erreur JavaScript.
- Correction du 7 septembre 2026 : le type et la fonction sont compares de maniere normalisee, les variantes de separateurs de `Tags` sont acceptees et les fichiers recemment envoyes sont injectes dans le resume du PV sans attendre le rafraichissement SharePoint.
- Controle Chromium reussi : 3 dossiers racine fictifs, navigation P1 vers Francais, 2 PDF affiches, 1 resultat de recherche pour `raconter`, aucune erreur JavaScript.
- Apercus produits dans `_previews/Programme-CECP-desktop.png` et `_previews/Programme-CECP-mobile.png`.
- La lecture des 265 PDF reels doit encore etre validee dans WordPress/Elementor avec un compte Microsoft autorise.

### Points d'attention

- Tester chaque nouvelle version dans WordPress Elementor, pas seulement en local.
- La version active est maintenant la charte serigraphie dans `Plateforme.html`.
- Les autres variantes HTML, dont `Plateforme-charte-serigraphie.html`, sont rangees dans `Brouillon/` pour garder un seul HTML actif au niveau principal.
- Le 2 juin 2026, le fichier `Brief Claude Code - Charte Atelier Serigraphie.md` a ete relu et une couche finale de conformite visuelle a ete appliquee : aplats d'encre, coins francs, ombres pleines, navigation noire active, jauges encrees, tampons et tags.
- Les noms internes SharePoint sont resolus automatiquement par le code, mais tout changement de colonne doit etre teste.
- Le Dashboard a ete retravaille le 3 juin 2026 comme vue d'accueil rapide.
- La sauvegarde des syntheses n'est pas prioritaire tant que le contenu n'est pas valide.
- Pour les prochains travaux, priorite : tester dans Elementor l'upload direct d'une ressource, la mise a jour automatique des metadonnees et l'apparition du fichier dans la bibliotheque SharePoint.
- Pour `Contrats d'Objectifs`, prochaine action : tester dans Elementor avec connexion Microsoft pour verifier l'amorcage SharePoint et la sauvegarde des statuts.

### Co-Enseignement

Etat implemente le 1 juin 2026 :

- ajout d'un nouvel onglet `Co-Enseignement` dans la navigation principale;
- premiere structure locale/demo, sans connexion SharePoint;
- trois sous-vues internes :
  - `Documents` : liste de documents fictifs avec ajout local via popup;
  - `PV` : liste de PV fictifs avec ajout local via popup;
  - `Timeline` : phases de travail de septembre a juin avec objectifs et avancement;
- l'objectif est de valider la structure avant de definir un stockage SharePoint dedie.

Etat mis a jour le 4 juin 2026 :

- le formulaire de creation de PV de `Co-Enseignement` reutilise maintenant le meme composant que les PV de `Par Fonction`;
- champs alignes : titre, description, date, duree, participants, compte-rendu, decisions, actions a suivre et prochaine reunion;
- l'affichage des PV de co-enseignement montre aussi le compte-rendu, les decisions, les actions et la prochaine reunion.

Etat mis a jour le 5 juin 2026 :

- la presentation des PV de `Co-Enseignement` sert de reference commune;
- les PV de `Par Fonction`, `Contrats d'Objectifs` et `Co-Enseignement` utilisent la carte commune `PVCard`;
- dans `Par Fonction`, la carte PV garde un bouton `Ouvrir / imprimer` pour conserver l'impression;
- le panneau hero de droite de `Co-Enseignement` a ete supprime : `Année de travail`, compteurs documents/PV/phases et avancement;
- le formulaire de nouveau projet dans `Par Fonction` ne propose plus l'avancement `Bien avancé`, mais l'interface continue a lire les anciens projets qui auraient deja cette valeur.

### Calendrier / Agenda

Decision du 2 juin 2026 :

- garder une logique de liste enrichie plutot qu'un simple calendrier, car les enseignants consulteront surtout la plateforme;
- conserver une vue mois pour se reperer rapidement;
- ajouter une vue liste pour afficher plus d'informations : type, statut, responsable, lieu, categorie et description;
- connecter l'onglet a la liste SharePoint `EPEP Agenda`.

Etat implemente le 2-3 juin 2026 :

- remplacement de l'ancien calendrier demo par un agenda structure;
- deux vues : `Mois` et `Liste`;
- filtres par type et statut;
- ajout d'un element d'agenda via popup avec enregistrement SharePoint;
- modification d'un element existant via popup avec enregistrement SharePoint;
- detail d'un evenement au clic;
- prise en charge des periodes longues, par exemple septembre a novembre pour le co-enseignement.

Correction du 3 juin 2026 :

- en creation d'evenement, les dates sont envoyees a SharePoint en format ISO complet;
- si SharePoint refuse la creation complete, la plateforme reessaie avec les champs essentiels seulement : `Title`, `Type_1`, `DateDebut`, `DateFin`;
- le toast d'erreur affiche maintenant un extrait de l'erreur SharePoint au lieu du seul message generique `creation impossible`;
- correction supplementaire : la resolution des listes SharePoint utilise aussi l'URL configuree comme secours, pour eviter l'erreur `Liste SharePoint introuvable: EPEP Agenda` quand le nom interne differe du nom visible;
- correction supplementaire bis : ajout d'alias et d'un message diagnostic listant les listes visibles par Graph si `EPEP Agenda` reste introuvable;
- test preview local OK apres correction.

Structure reelle de la liste SharePoint `EPEP Agenda` confirmee le 2 juin 2026 :

URL reelle de la liste, avec deux espaces entre `EPEP` et `Agenda` :

`https://ixelleseducation.sharepoint.com/sites/EPEP2/Lists/EPEP%20%20Agenda/AllItems.aspx`

- `Titre`
- `Type_1`
- `DateDebut`
- `DateFin`
- `Categorie`
- `Lieu`
- `Responsable`
- `Description`
- `Statut`

Choix de `Type_1` :

- `Réunion`
- `Formation`
- `Sortie`
- `Rappel`
- `Administratif`
- `Qualification`
- `Stages`

Colonnes non creees et donc non utilisees pour l'agenda :

- `Public`
- `LienDocument`
- `Actions`

### Visualisation locale

Decision du 2 juin 2026 :

- ne pas maintenir deux fichiers HTML a la main;
- `Plateforme.html` reste la seule source de travail et le seul fichier a coller dans Elementor;
- `_previews/Plateforme-preview.html` est une copie generee par `Generer-preview.ps1`;
- la copie preview active `window.EPEP_PREVIEW_MODE = true`, masque l'ecran de connexion Microsoft et bloque les appels SharePoint;
- apres chaque modification importante de `Plateforme.html`, regenerer la preview si l'utilisateur veut verifier le rendu localement.

### Dashboard et Syntheses supprime

Decision du 3 juin 2026 :

- transformer l'ancien onglet `Rapports` en `Syntheses`;
- ne pas creer de liste SharePoint dediee pour les syntheses dans un premier temps;
- lire les listes existantes : `EPEP - Projets`, `EPEP - PV`, `EPEP - Ressources` et `EPEP Agenda`;
- garder le `Dashboard` comme vue rapide d'accueil : compteurs, raccourcis, agenda a venir, projets actifs, derniers PV;
- utiliser `Syntheses` comme vue de preparation : points a reprendre, derniers PV, resume par fonction et bouton de copie.

Decision du 5 juin 2026 :

- supprimer l'onglet `Syntheses` de la sidebar et du routeur React;
- retirer les raccourcis du dashboard vers `Syntheses`;
- remplacer le raccourci rapide `Syntheses` du dashboard par `Calendrier`;
- garder le `Dashboard` comme seule vue de synthese rapide.

Mise a jour du 5 juin 2026 :

- reconstruire le `Dashboard` en mobile d'abord, avec une pile verticale lisible sur telephone;
- retirer les compteurs decoratifs qui n'apportaient pas d'information utile dans le contexte EPEP;
- afficher en priorite les projets en cours, les prochaines dates, les derniers PV, les documents recents et l'etat d'avancement du contrat d'objectifs;
- supprimer les raccourcis rapides du dashboard car ils doublonnaient la sidebar;
- supprimer le bloc de focus `Cette semaine`, qui doublonnait les blocs `Projets en cours` et `Prochaines dates`;
- sur desktop, elargir la meme logique en grille, sans changer la hierarchie mobile.

Mise a jour du 6 juin 2026 :

- le `Dashboard` utilise deux colonnes explicites sur grand ecran : projets/PV a gauche, agenda/documents/contrats a droite;
- sous 1180 px, le dashboard repasse en une seule colonne responsive;
- ne pas utiliser `grid-row: span` pour le dashboard, car cela a cree des trous visuels avec des hauteurs de cartes variables.
- le premier bloc `Aujourd'hui` affiche maintenant la meteo d'Ixelles via Open-Meteo cote navigateur : temperature, libelle, vent et precipitation si presente; aucun stockage SharePoint ni cle API n'est utilise.

Harmonisation visuelle du 5 juin 2026 :

- les en-tetes principaux des onglets utilisent maintenant le style hero inspire de `Co-Enseignement`;
- le composant commun `ScreenHero` reprend cartouche jaune, grand titre, accent corail, lead et actions;
- les boutons d'action du hero sont places sous le texte pour eviter le chevauchement avec la barre de connexion Microsoft/Preview.

Simplifications du 5 juin 2026 :

- retirer le bouton `Ouvrir SharePoint` de l'onglet `Ressources Pedagogiques`;
- retirer le bouton `Phase` de l'onglet `Co-Enseignement`;
- retirer les boutons d'ajout automatique des tâches `Optimisation pedagogique` dans `Contrats d'Objectifs`;
- dans le formulaire `Nouvelle tâche`, afficher une liste `Sous-categorie Optimisation` uniquement lorsque le groupe choisi est `Optimisation pedagogique`, avec les choix `Competences cles`, `Continuite` et `Orientation`;
- rendre le bloc de connexion Microsoft moins intrusif pour eviter qu'il recouvre les boutons d'action importants.

### Cabanga

Decision du 3 juin 2026 :

- ajouter un onglet `Cabanga` a la fin de la navigation;
- ne pas integrer Cabanga en iframe dans la plateforme;
- ouvrir `https://app.cabanga.be` dans un nouvel onglet;
- ne stocker aucun identifiant ni aucune donnee Cabanga dans `Plateforme.html`.

Decision du 6 juin 2026 :

- retirer `Cabanga` de la navigation interne de la plateforme;
- integrer `Cabanga` directement dans `Le Hub` comme troisieme application disponible;
- garder `Plateforme.html` centre sur les outils internes connectes a SharePoint.

### Qualification / Stage

Etat implemente le 3 juin 2026 :

- ajout d'un onglet `Qualification / Stage` dans la navigation;
- page alimentee par la liste SharePoint `EPEP Agenda`;
- filtrage automatique des lignes dont le type ou la categorie correspond a `Qualification` ou `Stages`;
- planning annuel sur l'annee scolaire de septembre a juin; juillet et aout sont retires de la timeline `Qualification / Stage`;
- repere de position dans l'annee selon la date du jour;
- UX responsive : grille annuelle lisible sur desktop, cartes mensuelles empilees sur smartphone;
- documents alimentes par la bibliotheque SharePoint `EPEP - Ressources`, filtres sur `TypeRessource = Qualification` ou `TypeRessource = Stages`;
- upload de documents directement depuis l'onglet, avec type verrouille sur `Qualification` ou `Stages`;
- l'onglet `Ressources Pedagogiques` exclut les documents `Qualification` et `Stages` de ses filtres, compteurs et listes pour eviter les doublons d'usage;
- le bloc explicatif `Source des donnees` a ete supprime pour alleger la page;
- correction de contraste : les boutons et le titre `Actions rapides` utilisent maintenant un texte noir d'encre sur fonds clairs, y compris quand un bouton est desactive;
- blocs de synthese : nombre d'epreuves de qualification, periodes de stage, annee scolaire et prochaines echeances;
- l'objectif est d'encoder les epreuves de qualification et periodes de stage dans l'agenda general, puis de les visualiser ici dans une vue annuelle dediee.

Etat mis a jour le 4 juin 2026 :

- les evenements de la timeline annuelle sont cliquables sur desktop et mobile;
- une popup de detail affiche type, statut, categorie, periode, lieu, responsable et description;
- correction d'un bug `selectedEvent is not defined` qui faisait disparaitre l'onglet au clic sur `Qualification / Stage`;
- les boutons d'actions rapides sont libelles `Ajouter document qualification` et `Ajouter document stage`, avec le suffixe du public selectionne;
- les documents affichent deux boutons explicites : `Ouvrir` et `Supprimer`, pour eviter que les utilisateurs confondent ouverture et suppression;
- les filtres de ressources sont rendus plus tolerants aux variantes SharePoint : accents, casse, espaces et `Stage`/`Stages`.

### Priorites onglets

Etat note le 3 juin 2026 :

- `Informations Ecole et Legislatives` reste l'onglet le plus demo et doit etre structure avec les vrais documents/procedures;
- `Par Fonction` est connecte a SharePoint, mais il faut tester en conditions reelles et ajouter la modification des PV si necessaire;
- `Ressources Pedagogiques` est connecte, mais l'upload direct et les metadonnees doivent etre testes dans Elementor;
- `Calendrier` est connecte a `EPEP Agenda`, mais lecture/ajout/modification doivent etre testes avec connexion Microsoft;
- `Dashboard` doit etre valide avec de vraies donnees; `Syntheses` a ete supprime pour le moment;
- `Co-Enseignement` reste local pour l'instant; `Contrats d'Objectifs` est connecte a SharePoint pour les tâches;
- `Qualification / Stage` vient d'etre ajoute en structure locale;
- `Cabanga` est sorti de la plateforme et doit etre accessible depuis `Le Hub`.

### Informations Ecole et Legislatives

Etat implemente le 4 juin 2026 :

- l'onglet lit la bibliotheque SharePoint `EPEP - Ressources`;
- seuls les documents `TypeRessource = Legislatif` et `TypeRessource = Organisationnel` sont affiches;
- upload direct depuis l'onglet avec type verrouille sur `Legislatif` ou `Organisationnel` selon le sous-onglet actif;
- suppression directe des documents depuis l'onglet, via la meme logique `driveItem` que les autres ressources;
- les types `Legislatif` et `Organisationnel` sont exclus de l'onglet `Ressources Pedagogiques`;
- les anciennes donnees demo de l'onglet Informations ont ete remplacees par la lecture SharePoint.

### Mise a jour du 9-10 juin 2026

#### Par Fonction

- Ajout du champ `Matière` dans `NewProjectForm` uniquement pour `Cours Généraux`; memes options que le formulaire PV; valeur envoyee dans la colonne SharePoint `Matiere` (sans accent).
- Ajout d'un filtre par matiere dans `FonctionScreen` pour `Cours Généraux` : boutons pills `Toutes` + chaque matiere; filtre les deux onglets Projets et PV simultanément; le compteur entre parentheses indique les resultats; le filtre se remet a zero en changeant de fonction.
- Ajout d'une recherche globale dans `FonctionScreen` : barre de recherche toujours visible, cherche dans titres, descriptions, responsables, fonctions et matieres de tous les projets et PV de toutes les fonctions; resultats groupes par type; etiquette fonction visible sur chaque resultat; le clic ouvre la modale de detail et efface la recherche.
- Correction critique : `mapPVItem` ne mappait pas `matiere: f.Matiere || ""`; le filtre par matiere et les badges matiere sur les cartes PV ne fonctionnaient donc pas. Corrige.

#### PVCard compact

- `PVCard` redesigne en carte compacte : titre, date, duree, badge matiere, apercu 2 lignes du compte-rendu.
- Toute la carte est cliquable et ouvre une modale de detail complete.
- Le bouton `Ouvrir / imprimer` a ete retire des cartes; il reste dans la modale de detail de `FonctionScreen`.
- Les composants `CoEnseignementScreen` et `ContratsScreen` ont recu un etat `selectedPV` et une modale de detail PV.
- Les resultats de recherche affichent aussi des PVCard compactes avec un badge de fonction.

#### Calendrier

- Les statistiques (Ce mois, Reunions, Sorties, Confirmes) ont ete supprimees : inutiles dans un contexte scolaire.
- Ajout d'une troisieme vue `Semaine` : 5 colonnes lun-ven avec navigation semaine par semaine; chaque colonne montre les evenements du jour avec heure et couleur; bouton `+ Ajouter` dans les colonnes vides.
- Ajout d'une legende interactive des types sous la barre de filtre : cliquer sur un type filtre la vue, recliquer annule le filtre.
- Vue liste groupee par mois avec compteur par mois; le tri chronologique est conserve.
- Panneau jour vide : ajout d'un bouton `Ajouter ce jour-la` qui ouvre le formulaire avec la date pre-remplie.
- Le formulaire `AgendaEventForm` accepte un prop `prefillDate` pour pre-remplir la date de debut.

#### Qualification / Stage

- Correction CSS : la grille des mois utilisait `repeat(12, ...)` et `calc(100%/12)` alors que seuls 10 mois scolaires (sept-juin) sont affiches; les colonnes fantomes de juillet et aout disparaissent.
- Ajout d'un toggle Graphique / Liste dans le planning annuel.
- Vue Liste : liste chronologique par mois des qualifications et stages; chaque evenement montre type, titre, dates et lieu; entierement lisible sans avoir a zoomer sur des barres; cliquable pour ouvrir le detail.
- La vue Graphique (barres visuelles) est conservee pour la vue d'ensemble annuelle.

### Mise a jour du 16 juin 2026

#### Upload - Nom personnalise

- Ajout d'un champ optionnel `Nom du document` dans `UploadResourceForm`; disponible dans tous les onglets avec upload : `Co-Enseignement`, `Ressources pedagogiques`, `Qualification / Stage` et `Informations`.
- Si renseigne, le fichier est stocke dans SharePoint sous ce nom personnalise (extension originale conservee automatiquement).
- Si laisse vide, le nom du fichier original est utilise comme avant.
- Techniquement : `customName` est passe comme `_customName` dans les `fields`; `uploadSharePointDocument` l'extrait avant la requete Graph et l'utilise pour nommer le fichier; `_customName` n'est jamais envoye comme colonne SharePoint.

#### Calendrier - Filtre multi-selection

- Le filtre de types du `Calendrier` passe de mono-selection (string) a multi-selection (`Set`).
- `typeFilter` (string) remplace par `typeFilters` (Set vide = tous types affiches).
- Le dropdown de type est remplace par les pills interactifs avec un pill `Tous` pour reinitialiser.
- Exemple d'usage : activer `Qualification` et `Stages` simultanement sans afficher les autres types.
- Les types non selectionnes s'estompent (opacite 35 %) pour indiquer qu'ils sont masques.

### Mise a jour du 11-12 juin 2026

#### Par Fonction - Paramédical

- Ajout de la fonction `Paramédical` dans `FonctionScreen` : accent violet (`#7c3aed`), meme logique que les autres PP (projets, PV, filtrage SharePoint sur `Fonctions = "Paramédical"`).
- Ajout dans `functionScopes` avec `color: var(--purple)`.
- La valeur envoyee a SharePoint est `Paramédical` (avec accent) pour la colonne `Fonctions` des listes `EPEP - Projets` et `EPEP - PV`.
- Ajout de `Paramédical` dans le filtre Ressources pedagogiques et dans les scopes de `Qualification / Stage`.
- Le choix `Paramédical` a ete ajoute par l'utilisateur directement dans les listes SharePoint `EPEP - Projets`, `EPEP - PV` et la bibliotheque `EPEP - Ressources`.

#### Dashboard - Bouton Nouveautés

- Ajout d'un bouton `Nouveautés` dans le hero du Dashboard, a cote du bouton `Actualiser`.
- Style : gradient violet→rose via la classe CSS `.btn-whats-new`; cette classe est placee en dernier dans le bloc `<style>` principal pour ne pas etre ecrasee par la charte serigraphie.
- Au clic, ouvre une modale avec le journal des mises a jour :
  - 11/06/2026 : Nouvelle catégorie Paramédical dans Par Fonction.
  - 10/06/2026 : Classement des PV et Projets par cours + Système de recherche.
- Le hover des lignes de liste du Dashboard (`.dashboard-list-row`, `.dashboard-contract-group`) affiche maintenant un fond bleu tres leger (`rgba(33,49,123,0.05)`) au lieu du rose parasite du navigateur.

### Responsive mobile

Decision du 3 juin 2026 :

- sur smartphone, ne pas afficher la sidebar comme un grand bloc en haut de page;
- utiliser une barre mobile compacte avec bouton `Menu`;
- ouvrir la navigation dans un panneau lateral;
- fermer le panneau apres selection d'un onglet ou en cliquant sur le fond;
- garder la navigation desktop classique sur grand ecran.

Etat mis a jour le 5 juin 2026 :

- les popups utilisent une structure responsive globale : tete fixe, corps scrollable, pied de formulaire visible;
- les boutons `Enregistrer`, `Ajouter`, `Fermer` ou `Imprimer` restent accessibles sur smartphone sans devoir dezoomer;
- test mobile local effectue sur une popup longue en 390 x 844 : pied de modale visible et pas de debordement horizontal;
- les rails de selection internes (`Par Fonction`, `Qualification / Stage`) ont ete compactes sur mobile, avec noms longs lisibles et indication visuelle de defilement; ce point peut encore etre ajuste visuellement plus tard.



## Livraison visuelle 2.13.1

- Sauvegarde avant intervention : `Backup/2026-09-15-harmonisation-225939/` (HTML et trois MD).
- 151 declarations visuelles concurrentes retirees des regles de boutons ; styles communs regroupes dans le HTML autonome.
- Nouveautes en jaune pale, creation/enregistrement en corail, actions secondaires sur papier, consultation en liens bleus.
- Champs texte/date/nombre/select coherents, labels lisibles, onglets bleus et filtres calendrier accessibles au clavier.
- Ombres de cartes allegees, Dashboard plus compact sans donnees ; libelle Dashboard conserve.
- Verification Chromium locale : huit ecrans, fenetres Projet et PV, largeurs 1440/768/390, fermeture mobile accessible, absence de debordement horizontal aux points controles, trois vues du calendrier, multi-selection Qualification + Stages puis remise a zero au clavier, navigation des profils. Aucune erreur JavaScript relevee.
- Captures et comparaison : `_previews/harmonisation-2.13.1/index.html`. Preview complete : `_previews/Plateforme-v2-preview.html`.
- Aucune publication Elementor ni ecriture Microsoft/SharePoint effectuee. Les essais avec donnees reelles restent necessaires avant publication definitive.

## Livraison performance 2.14.0

- Deux lots realises et controles : cache/PV/Dashboard, puis precompilation/nettoyage CSS conservateur.
- Source conservee ; livrable _exports/Plateforme-v2-optimisee.html. Preview recommandee _previews/Plateforme-v2-optimisee-preview.html.
- Sauvegarde : Backup/2026-09-16-performance-2026-09-15T22-18-24-133Z/.
- Rapport et conditions : _previews/performance-2.14.0/RAPPORT.md.
- Mesures locales medianes : interface 3038 ms → 551 ms ; retour Ressources/Dashboard 7 → 0 appels ; pieces jointes 48 demandes initiales → 0 avant consultation, 2 cartes visibles dans le scenario. Donnees Microsoft simulees.
- Styles calcules identiques apres compilation ; six regles CSS strictement dupliquees retirees. Textures et animations conservees.
- Aucun deploiement Elementor, aucune lecture/ecriture Microsoft reelle. Validation connectee encore necessaire.

## Session du 17 septembre 2026 — évolutions 2.15.0

- Les huit demandes utilisateur sont implémentées dans la source locale. Export et previews régénérés ; aucune opération réelle sur SharePoint et aucune publication WordPress.
- Le formulaire partagé par Ressources, Informations, Planification, Co-Enseignement et Qualification/Stage accepte un fichier ou un lien. Un lien reste dans la catégorie fonctionnelle choisie.
- Les anciens statuts documentaires ne filtrent plus aucun document ; la colonne SharePoint et les anciennes valeurs sont conservées.
- Récents présente les documents de planification, car cette rubrique ne contient pas d’événements datés. Pas de fausses dates ajoutées.
- Les sept comptes ont accès aux suppressions de fichiers, liens, pièces jointes, événements, projets, PV et tâches. Confirmation et erreurs visibles ; aucun changement des permissions SharePoint.
- L’initialisation manuelle ET automatique des tâches et la réparation des groupes sont retirées. Les tâches existantes restent lisibles et modifiables.
- Limite préexistante : documents et PV du Contrat d’objectifs restent locaux à la session. Seules les tâches sont persistées dans la liste du contrat.
- Contrôles et captures : `_previews/evolutions-2.15.0/`. Tests reproductibles : `node scripts/test-evolutions.cjs`. Les requêtes Microsoft de ces tests sont toutes interceptées et simulées.
- Restent à vérifier dans le bac-à-sable Elementor : Complianz, connexion avec comptes réels, colonne URL et ouvertures Excel/Word web, droits Microsoft réels, suppression d’un élément d’essai créé à cet effet.

## Correction après retour utilisateur — 2.15.1

- La longue liste du planning a été rejetée. Demande précisée : calendrier mensuel et vue Liste, tous deux filtrables. Implémenté pour les qualifications et stages, sur septembre 2026 à juin 2027.
- Les boutons ajoutés aux documents déformaient les grilles. Remplacés par un menu ⋯ compact ; colonnes corrigées dans Informations et Co-Enseignement, actions replacées en tête des cartes.
- Contrôle ciblé : `node scripts/test-evolutions.cjs`, données Microsoft simulées fournies par `scripts/test-fixtures.cjs`. Captures : `_previews/correction-2.15.1/index.html`.
- Export/prévisualisations régénérés. Test Elementor/Microsoft réels et publication restent à faire.

## Session du 18 septembre 2026

- Demande : documents globaux à toute l’équipe, sans GT, avant Actions. Implémentée dans ContratsScreen.
- Stockage dans la bibliothèque existante avec le marqueur Tags `epep-contrat-objectifs`. Les liens conservent leur cible dans URL et leur raccourci .url. Aucun changement de schéma SharePoint.
- Recherche par titre/description, date d’ajout, menu ⋯, erreurs visibles et formulaire conservé en cas d’échec. Les compteurs et groupes d’actions ne s’affichent pas dans Documents communs.
- Les PV préexistants restent locaux et accessibles sous Actions. Pas de publication ni modification de données SharePoint réelles pendant le développement.

- Validation 2.16.0 : construction et tests navigateur réussis avec Microsoft simulé (ajout fichier/lien, rechargement, recherche, suppression, erreurs et affichage mobile). Commande : `node scripts/test-documents-communs.cjs`. Captures et résultats : `_previews/documents-communs-2.16.0/index.html`. Validation Elementor/Microsoft réelle encore nécessaire.

## EVI — 2.17.0

Validation locale réussie : `node scripts/test-documents-communs.cjs`, Microsoft simulé. Ajout fichier et lien EVI, rechargement, séparation des espaces, recherche, suppression et captures ordinateur/mobile. Résultats et captures : `_previews/contrat-evi-2.17.0/`. Export régénéré, non publié.

Documents communs reste le premier onglet par défaut, Actions le deuxième, EVI le troisième. EVI propose le même ajout de fichiers/liens, la recherche et les menus documentaires. Stockage dans EPEP - Ressources avec le marqueur exclusif `epep-contrat-objectifs-evi` dans Tags ; les documents EVI sont exclus des documents communs et des ressources pédagogiques ordinaires. Aucun changement des droits ni du schéma SharePoint. Version locale, validation Microsoft/Elementor réelle restant à faire.

## Mise à jour documentaire — 21 septembre 2026

- Trois fichiers communs alignés sur la source `2.17.0` et les rapports de tests locaux existants. Aucun changement applicatif ; version conservée.
- Historique complété pour 2.16.1, 2.16.2 et 2.17.0 ; anciennes mentions du planning et du stockage documentaire clarifiées.
- Les tests du 18 septembre couvrent les fichiers/liens, le rechargement, la séparation EVI/documents communs, les erreurs et le rendu mobile. Ils utilisent Microsoft simulé ; aucun nouveau test connecté effectué lors de cette MAJ MD.
- À reprendre : confirmer la version réellement publiée et vérifier les ajouts avec Microsoft réel. Le fichier signalé invisible n’a pas été identifié ; le défaut des colonnes renommées est corrigé localement, mais son lien avec ce cas réel reste non confirmé.
- Limite conservée : seuls les PV du contrat restent locaux à la session ; les documents communs et EVI utilisent la bibliothèque SharePoint.
