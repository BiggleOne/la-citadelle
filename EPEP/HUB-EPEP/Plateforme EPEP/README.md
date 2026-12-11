# Plateforme EPEP

Application web interne pour l'Ecole Edmond Peeters.  
Version courante v2 : **`2.18.0`** - 6 octobre 2026

Correction 2.16.2 : le titre des liens utilise le nom du raccourci (champs ou driveItem.name), avant le titre générique SharePoint. Le nom saisi est aussi enregistré dans Title pour les nouveaux liens. Tests Microsoft simulé réussis ; export régénéré, non publié.

Correction 2.16.1 : conservation des noms internes des colonnes lors de la lecture documentaire, pour reconnaître les documents communs même si Tags a un autre libellé. Test : `node scripts/test-documents-communs.cjs`. Microsoft simulé ; correction non publiée.

**Fichier à coller dans Elementor : `_exports/Plateforme-v2-optimisee.html`.**

La version 2.18.0 a passé les contrôles locaux avec Microsoft simulé. Au 6 octobre 2026, elle n'est pas publiée et la validation dans Elementor avec Microsoft réel reste à effectuer.

## Co-Planification

Dans **Co-Enseignement > Co-Planification**, ouvrir une période puis choisir **Ajouter un fichier**. La fenêtre indique la période de destination ; le fichier est automatiquement classé et partagé avec l'équipe selon les droits SharePoint existants.

- Période du 24/08 au 18/09
- Période du 23/09 au 11/12
- Période du 04/01 au 16/04
- Période du 21/04 au 25/06

Stockage : `EPEP - Ressources/Co-Planification/2026-2027/`, avec quatre sous-dossiers numérotés. Les dossiers sont créés au premier dépôt ; aucune préparation de colonne SharePoint nécessaire. Chaque période ne montre que ses fichiers. Deux fichiers de même nom sont conservés, avec renommage du second si nécessaire.

Validation : `node scripts/test-co-planification.cjs`. Résultats et captures : `_previews/co-planification-2.18.0/`. Les tests utilisent un compte enseignant et Microsoft simulés ; le bac-à-sable Elementor et un dépôt réel restent à vérifier.

## Fichiers actifs

| Usage | Fichier | Règle |
|---|---|---|
| Modifier le code | `Plateforme-v2.html` | Source CSS, React et logique Microsoft/SharePoint |
| Publier dans Elementor | `_exports/Plateforme-v2-optimisee.html` | Livrable précompilé ; ne pas modifier à la main |
| Tester le livrable localement | `_previews/Plateforme-v2-optimisee-preview.html` | Preview recommandée, sans connexion Microsoft |
| Tester la source localement | `_previews/Plateforme-v2-preview.html` | Preview de développement avec Babel |

`Plateforme.html` est une ancienne référence, absente de la racine. Aucun fichier de `_previews` ne doit être collé dans Elementor. Le libellé **Dashboard** est conservé.

## Visualisation locale

Depuis le dossier du projet, générer le livrable optimisé et les deux previews :

```powershell
node scripts/construire.cjs
```

Ouvrir ensuite `_previews/Plateforme-v2-optimisee-preview.html`.

Pour régénérer uniquement la preview de la source :

```powershell
.\Generer-preview.ps1
```

Fichier genere :

`_previews/Plateforme-v2-preview.html`

Cette copie active le mode visualisation, masque l'ecran de connexion Microsoft et bloque les appels SharePoint. Elle sert uniquement a verifier le rendu et la navigation locale.

État vérifié le 7 octobre 2026 : la source, le livrable optimisé et les deux previews sont en version `2.18.0`. Les fichiers générés datent du 6 octobre 2026. Ne pas modifier les previews à la main.

## Integration WordPress

Page cible :

`https://epep.ixelles.be/connexion/le-hub-epep/plateforme-epep-2/`

Dans Elementor :

1. Utiliser si possible le modele Elementor Canvas.
2. Ajouter un seul widget HTML.
3. Générer les fichiers avec `node scripts/construire.cjs` et vérifier la preview optimisée.
4. Dans le bac-à-sable Elementor, coller tout le contenu de `_exports/Plateforme-v2-optimisee.html` ; tester la connexion Microsoft, Actualiser, un ajout/modification et les fichiers PV. Vérifier que Complianz ne bloque pas les scripts.
5. Après validation, reporter ce même livrable sur la page cible et contrôler son fonctionnement.

## Structure du dossier

```text
Plateforme EPEP/
|-- Plateforme-v2.html
|-- Generer-preview.ps1
|-- INSTRUCTIONS.md
|-- CONTEXTE.md
|-- README.md
|-- scripts/                  # construction, dependances locales et tests
|-- _exports/                 # livrable optimise pour Elementor
|-- _previews/
|-- Backup/
|-- Brouillon/
`-- _archives/
```

Les anciens fichiers HTML multi-pages sont archives dans :

`_archives/2026-05-20-ancienne-version-multipages/`

L'ancienne version de `Plateforme.html`, avant application de la charte serigraphie, est archivee dans :

`_archives/2026-06-01-avant-charte-serigraphie/`

## Fonctionnement des donnees

Les donnees partagees des fonctions sont stockees dans SharePoint :

- `EPEP - Projets`
- `EPEP - PV`
- `EPEP - Ressources`
- `EPEP Agenda`
- `EPEP Liste élèves`

Les utilisateurs doivent se connecter avec leur compte Microsoft 365 pour acceder a la plateforme.

## Sections

| Section | Etat |
|---|---|
| Par Fonction | Connecte a SharePoint; filtre par matiere, recherche globale, liaison PV-projets, pieces jointes natives dans `EPEP - PV` et vue `PV par projet`; PVCard compact cliquable partout |
| Contrats d'Objectifs | Connecte a `EPEP Contrats Objectifs` : tâches SharePoint, suivi par groupe, sous-categories Optimisation, PVCard compact avec modale de detail |
| Co-Enseignement | Documents et PV SharePoint, pièces jointes natives des PV, tableau Miro et Co-Planification avec quatre dossiers de période pour 2026-2027 |
| Ressources | Connecte a la bibliotheque SharePoint `EPEP - Ressources`; upload direct depuis la plateforme |
| Calendrier | 3 vues : Mois, Semaine, Liste groupee par mois; filtre multi-selection par type (pills combinables); `Ajouter ce jour-la`; sans statistiques decoratives |
| Informations | Connecte a `EPEP - Ressources`; categories `Legislatif`, `Organisationnel`, `Horaires` et `Listes classes`; generateur d eleves connecte a `EPEP Liste élèves`, recherche, impression A4 et publication PDF administrative |
| Dashboard | Vue mobile d'abord; skeleton de chargement sur les 5 panneaux; chiffres animés (count-up); projets en cours, prochaines dates, derniers PV, documents recents et avancement du contrat d'objectifs |
| Qualification / Stage | Calendrier mensuel et vue Liste pour 2026-2027, alimentés par `EPEP Agenda` ; filtres Tout / Qualifications / Stages et documents par métier |

## Travail courant

Priorite actuelle :

1. Tester `_exports/Plateforme-v2-optimisee.html` version `2.18.0` dans le bac-à-sable Elementor avant publication. Dans Co-Planification, déposer un fichier avec un compte enseignant, vérifier son dossier SharePoint, recharger la page et contrôler qu'il reste limité à la bonne période. Vérifier aussi le consentement SharePoint `AllSites.Write` demandé pour les pièces jointes des PV.
2. Tester avec `bilal.benissa@secondairexl.com` la generation complete et le remplacement reel des PDF dans `EPEP - Ressources`.
3. Verifier que le tableau Miro s affiche sans connexion Miro avec le partage public en consultation.
4. Tester dans Elementor le filtre matiere et la recherche globale dans `Par Fonction`.
5. Tester les trois vues du `Calendrier` et la vue 2026-2027 de `Qualification / Stage`.
6. Tester les modales de detail PV et le champ `Nom du document` lors d'un upload.
7. Valider le Dashboard et sa modale Nouveautes avec les vraies donnees SharePoint.

## Decisions recentes

- Le 16 septembre 2026, le circuit est confirmé : modifier `Plateforme-v2.html`, générer avec `node scripts/construire.cjs`, tester la preview optimisée, puis utiliser `_exports/Plateforme-v2-optimisee.html` pour Elementor. Les décisions datées ci-dessous décrivent l'historique ; le nom courant reste **Dashboard**.

- Le 7 septembre 2026, `Plateforme-v2.html` passe en version `2.11.1` : correction de la portee de `getSharePointToken`, qui empechait l ajout des pieces jointes et produisait l erreur `getSharePointToken is not defined`.

- Le 7 septembre 2026, `Plateforme-v2.html` passe en version `2.11.0` : tous les PV de `Par Fonction` et `Co-Enseignement` utilisent les pieces jointes natives multiples de `EPEP - PV`. Les fichiers ne passent plus par `EPEP - Ressources` et sont ouvrables directement depuis les cartes et les fiches detaillees.

- Le 7 septembre 2026, `Plateforme-v2.html` passe en version `2.10.4` : lorsqu un fichier PV ne peut pas etre envoye, la modale reste ouverte et affiche le nom du fichier ainsi que l erreur Microsoft Graph complete.

- Le 7 septembre 2026, `Plateforme-v2.html` passe en version `2.10.3` : les fichiers PV sont stockes a la racine de `EPEP - Ressources` sous le nom `PV-{id} - {nom}`. Une erreur sur les metadonnees ne bloque plus le fichier, et le prefixe permet de le retrouver. Le mode visualisation indique explicitement qu aucun envoi SharePoint n est effectue.

- Le 7 septembre 2026, `Plateforme-v2.html` passe en version `2.10.2` : les fichiers lies sont visibles directement dans chaque carte resume du PV et leur nom ouvre le document SharePoint sans passer par la modale de detail.

- Le 7 septembre 2026, `Generer-preview.ps1` a ete corrige : il ne cherche plus le fichier absent `Plateforme.html` et regenere maintenant `_previews/Plateforme-v2-preview.html` depuis la source v2 courante.

- Le 7 septembre 2026, `Plateforme-v2.html` passe en version `2.10.1` : correction de l affichage des fichiers dans le detail du PV. Le filtrage des metadonnees SharePoint est maintenant tolerant et les documents envoyes sont affiches immediatement, sans attendre l indexation de la bibliotheque.

- Le 3 septembre 2026, `Plateforme-v2.html` passe en version `2.10.0` : premier essai de fichiers PV via `EPEP - Ressources`. Cette methode est remplacee par les pieces jointes natives de `EPEP - PV` depuis la version `2.11.0`.

- Le 1 septembre 2026, `Plateforme-v2.html` passe en version `2.9.0` : ajout d un explorateur du dossier SharePoint `Programme CECP` dans Ressources pedagogiques. Il conserve la hierarchie reelle, separe les programmes des ressources ordinaires, propose un fil d Ariane et recherche les PDF dans tous les sous-dossiers sans nouvelle colonne SharePoint.

- Le 1 septembre 2026, `Plateforme-v2.html` passe en version `2.8.3` : le generateur de listes d eleves est connecte a `EPEP Liste élèves`, avec les colonnes `Titre`, `Prénom`, `Classe`, `Groupe PP`, `Religion` et `Type d'enseignement`; l ancienne colonne `AnFF` est retiree. La recherche et l impression ponctuelle restent accessibles aux enseignants. La generation complete et le remplacement des PDF dans `EPEP - Ressources` sont reserves a `bilal.benissa@secondairexl.com`.

- Le 24 aout 2026, `Plateforme-v2.html` passe en version `2.5.0` : ajout des categories Horaires et Listes des classes et de la date d ajout dans Legislatif et Organisationnel; integration du tableau Miro en consultation dans Co-Enseignement avec retrait de la Timeline; calendrier Qualification / Stage fixe sur septembre 2026 a juin 2027; retrait de la suppression des fichiers depuis la plateforme; corrections de lisibilite et mise a jour des Nouveautes du Dashboard.

- Le 28 juin 2026, `Plateforme-v2.html` passe en version `2.4.2` : la connexion Microsoft reste sur l URL v2 `plateforme-epep-2/` apres authentification, sans retour vers l ancienne URL.

- Le 26 juin 2026, `Plateforme-v2.html` passe en version `2.4.1` : la modale `Nouveautes` du Dashboard reprend les dernieres nouveautes et ameliorations visibles.

- Le 26 juin 2026, `Plateforme-v2.html` passe en version `2.4.0` : ajout d une vue `PV par projet` dans `Par Fonction`, avec choix d un projet et affichage des PV lies.

- Le 26 juin 2026, `Plateforme-v2.html` passe en version `2.3.0` : dans `Par Fonction`, les PV peuvent etre lies a un projet via `ProjetId` et `ProjetTitre` dans la liste SharePoint `EPEP - PV`; les PV lies apparaissent dans la fiche projet.

- Le 26 juin 2026, `Plateforme-v2.html` passe en version `2.2.1` : la vue `Qualification / Stage` est compactee pour limiter le scroll avant les blocs suivants, tout en gardant `A venir` et les mois scolaires lisibles.

- Le 26 juin 2026, `Plateforme-v2.html` passe en version `2.2.0` : refonte de `Qualification / Stage`, avec remplacement du planning annuel par une section `A venir` et une lecture par mois scolaires.


- Le 26 juin 2026, `Plateforme-v2.html` passe en version `2.1.7` : les projets de `Par Fonction` peuvent maintenant etre modifies completement depuis leur modale de detail, pas seulement via l'avancement.


- Le 26 juin 2026, `Plateforme-v2.html` passe en version `2.1.6` : le libelle sidebar `Contrats d'Objectifs` devient `Contrat d'Objectifs`, sans changement SharePoint.


- Le 26 juin 2026, `Plateforme-v2.html` passe en version `2.1.5` : retrait de l'option `PP` du filtre matiere et des formulaires matiere de `Cours Generaux`.


- Le 26 juin 2026, Plateforme-v2.html passe en version 2.1.4 : l'onglet Informations est renomme Legislatif et Organisationnel, avec le meme libelle dans le titre global de la page.


- Le 26 juin 2026, `Plateforme-v2.html` passe en version `2.1.3` : la vue Mois affiche tous les evenements dans les cases, les lignes peuvent grandir verticalement, et les vignettes laterales reviennent correctement a la ligne.
- Le 26 juin 2026, `Plateforme-v2.html` passe en version `2.1.2` : calendrier mois responsive, occupation plus large de l'espace disponible, vignettes d'evenement sur deux lignes avec heure/type, et correction des titres longs qui debordaient des cases.


- Le 23 juin 2026, `Plateforme-v2.html` passe en version `2.1.0` : support des ressources `Video externe`, champ URL dans le formulaire (CSS show/hide, pas de JSX conditionnel), visionnage direct des liens, tuile rouge. Complianz GDPR resolu : `data-cookieconsent="ignore"` sur les 3 blocs Babel et aucune URL youtube.com dans les placeholders JSX.
- Le 23 juin 2026, calendrier : popup jour cliquable sur le "+X de plus" listant tous les evenements avec point couleur, titre complet et badge type; clic sur un evenement ouvre la fiche detail.
- Le 23 juin 2026, les couleurs de `Plateforme-v2.html` ont ete harmonisees sur une palette plus douce; le libelle visible `Dashboard` devient `Tableau de bord`.

- Le 18 juin 2026, refonte complete du design system des formulaires dans `Plateforme-v2.html` : nouveau jeu de classes `.lbl/.inp/.ta/.sel/.fgroup/.frow`, modales alignees sur le modele "La Copie" (Newsreader, fond creme, focus teal), boutons Annuler/Fermer en ghost, astérisques requis en corail. 218 elements convertis, code SharePoint non touche. Version passee a `1.2.0`.
- Le 18 juin 2026, `Plateforme-v2.html` introduit aussi un premier affinage des modales : titre Newsreader normal (plus d'uppercase), fond `var(--paper-card)`, bordure `#D6CAB2`, overlay teinté chaud avec blur.
- Le 16 juin 2026, audit design complet (impeccable + Emil Kowalski) : corrections visuelles timeline/btn-whats-new/empty states, elimination de tous les `transition:all`, guard hover mobile, et ajout de nouvelles animations (skeleton, toast exit, count-up, stagger grilles, focus ring). Version passee a `1.1.0`.
- Le 16 juin 2026, regle de versionnage semantic ajoutee dans `INSTRUCTIONS.md` : PATCH pour les corrections, MINOR pour les nouvelles fonctionnalites, MAJOR pour les changements de structure. Version courante tracee dans `CONTEXTE.md`.

- Le 1 juin 2026, la version `Plateforme-charte-serigraphie.html` a ete testee puis promue comme nouveau `Plateforme.html`; la copie de travail a ensuite ete rangee dans `Brouillon/`.
- La charte active utilise papier, noir d'encre, bleu d'encre, corail mat, jaune ocre et vert sauge, avec typographie Big Shoulders Display / Archivo.
- Le 2 juin 2026, le brief complet `Brief Claude Code - Charte Atelier Serigraphie.md` a ete relu et applique plus strictement : aplats, ombres pleines sans flou, coins francs, tampons, trames et jauges encrees.
- Le 1 juin 2026, ajout d'un onglet `Co-Enseignement` en version locale/demo avec documents, PV et timeline d'objectifs.
- Le 2 juin 2026, l'onglet `Calendrier` a ete connecte a la liste SharePoint `EPEP Agenda` avec la colonne de type `Type_1` et sans colonne `Public`.
- L'URL reelle de `EPEP Agenda` contient deux espaces entre `EPEP` et `Agenda` : `EPEP%20%20Agenda`.
- Le 3 juin 2026, la creation agenda a ete rendue plus robuste : dates au format ISO, creation minimale de secours si un champ optionnel SharePoint bloque, et message d'erreur plus explicite.
- Le 3 juin 2026, la recherche des listes SharePoint utilise aussi l'URL configuree comme secours, notamment pour `EPEP Agenda`.
- Le 2 juin 2026, ajout d'un mode visualisation genere dans `_previews/Plateforme-preview.html` pour tester le rendu sans connexion Microsoft ni Elementor.
- Le 3 juin 2026, l'onglet `Rapports` a ete transforme en `Syntheses`, sans nouvelle liste SharePoint.
- Le 5 juin 2026, l'onglet `Syntheses` a ete supprime temporairement car il n'apportait pas d'usage utile.
- Le 5 juin 2026, le `Dashboard` a ete reconstruit mobile d'abord : suppression des compteurs decoratifs et des raccourcis doublons de sidebar, priorite aux projets en cours, prochaines dates, derniers PV, documents recents et avancement du contrat d'objectifs.
- Le 5 juin 2026, le bloc de focus `Cette semaine` du `Dashboard` a ete retire car il doublonnait `Projets en cours` et `Prochaines dates`.
- Le 5 juin 2026, les titres principaux des onglets ont ete harmonises avec le style hero de `Co-Enseignement` : cartouche jaune, grand titre typographique, accent corail et actions sous le texte.
- Le 5 juin 2026, simplification des actions d'en-tete : retrait de `Ouvrir SharePoint` dans Ressources, retrait du bouton `Phase` dans Co-Enseignement et retrait des boutons d'ajout automatique de tâches Optimisation dans Contrats.
- Le 5 juin 2026, le formulaire `Nouvelle tâche` affiche une liste `Sous-categorie Optimisation` uniquement quand le groupe `Optimisation pedagogique` est choisi.
- Le 3 juin 2026, le `Dashboard` a ete retravaille comme vue d'accueil rapide alimentee par les listes existantes.
- Le 3 juin 2026, ajout d'un onglet `Cabanga` comme lien externe ouvert dans un nouvel onglet, sans iframe ni stockage de donnees.
- Le 6 juin 2026, `Cabanga` a ete retire de la plateforme pour etre accessible directement depuis `Le Hub`.
- Le 3 juin 2026, la sidebar mobile a ete transformee en menu lateral ouvrable par bouton `Menu`, au lieu d'un grand bloc fixe en haut de page.
- Le 3 juin 2026, les 9 fiches de mandat PDF du dossier `Sources Contrats Objectifs` ont ete lues et transformees en 54 tâches initiales dans l'onglet `Contrats d'Objectifs`.
- Le 3 juin 2026, la liste SharePoint `EPEP Contrats Objectifs` a ete ajoutee a la configuration avec l'URL fournie; le groupe `Stage` a ete aligne sur le choix SharePoint `GT Stage`.
- L'URL reelle de `EPEP Contrats Objectifs` contient deux espaces entre `EPEP` et `Contrats` : `EPEP%20%20Contrats%20Objectifs`.
- Le 3 juin 2026, les colonnes de `EPEP Contrats Objectifs` ont ete confirmees : `Titre`, `Groupe`, `Responsable`, `Echeance`, `Statut`, `Priorite`, `Commentaire`, `Ordre`, `AnneeScolaire`.
- Le 3 juin 2026, l'onglet `Contrats d'Objectifs` a ete connecte a SharePoint : lecture de la liste, amorcage automatique si elle est vide, creation de tâche, modification de tâche et sauvegarde rapide des statuts.
- Le 3 juin 2026, ajout d'un statut visible de synchronisation et d'un bouton `Initialiser SharePoint` dans `Contrats d'Objectifs` pour eviter de confondre donnees locales et donnees SharePoint.
- Le 3 juin 2026, ajout d'un onglet `Qualification / Stage`, avec planning annuel alimente par `EPEP Agenda`, repere de position dans l'annee scolaire, grille desktop et cartes mensuelles sur smartphone.
- Le 3 juin 2026, `Qualification / Stage` lit et uploade les documents dans `EPEP - Ressources` avec les types `Qualification` et `Stages`; ces types sont exclus de l'onglet `Ressources Pedagogiques`.
- Le 4 juin 2026, correction du contraste des boutons `Actions rapides` dans `Qualification / Stage`.
- Le 4 juin 2026, l'onglet `Informations` a ete connecte a `EPEP - Ressources` avec les types `Legislatif` et `Organisationnel`, exclus de `Ressources Pedagogiques`.
- Le 4 juin 2026, la suppression des documents dans les onglets connectes a `EPEP - Ressources` a ete corrigee pour supprimer le fichier SharePoint reel via `driveItem`, et non simplement masquer l'element de liste.
- Le 4 juin 2026, `Par Fonction` a ete simplifie : un seul onglet dans la sidebar, puis des blocs internes pour choisir `Cours Generaux`, `PP Bois`, `PP Vente`, `PP Serigraphie` et `PP ALMSC`.
- Le 4 juin 2026, les PV de `Par Fonction` peuvent etre imprimes depuis leur popup; la fermeture du script d'impression est echappee pour eviter un ecran blanc Elementor/Babel.
- Le 4 juin 2026, le formulaire PV de `Co-Enseignement` a ete aligne sur celui de `Par Fonction`.
- Le 4 juin 2026, la timeline `Qualification / Stage` est devenue cliquable avec popup de detail, boutons documents `Ouvrir`/`Supprimer`, et correction du bug `selectedEvent is not defined`.
- Le 5 juin 2026, les popups ont ete rendues responsive : contenu scrollable, pied de formulaire visible, boutons accessibles sans dezoom sur smartphone.
- Le 5 juin 2026, les PV de `Co-Enseignement`, `Par Fonction` et `Contrats d'Objectifs` utilisent une carte commune `PVCard`; `Par Fonction` garde le bouton d'impression.
- Le 5 juin 2026, la lecture SharePoint des contrats a ete renforcee pour lire correctement `Groupe`, `SousCategorie` et les variantes de noms internes.
- Le 5 juin 2026, le formulaire de nouveau projet dans `Par Fonction` ne propose plus l'avancement `Bien avancé`.
- Le 5 juin 2026, le panneau compteur du hero `Co-Enseignement` a ete supprime.
- Le 9 juin 2026, `mapPVItem` a ete corrige pour inclure `matiere`; le filtre matiere et les badges PV fonctionnent desormais.
- Le 9 juin 2026, `PVCard` est devenu compact et cliquable dans tous les onglets; modales de detail PV ajoutees dans `CoEnseignementScreen` et `ContratsScreen`.
- Le 9 juin 2026, filtre par matiere et recherche globale ajoutes dans `Par Fonction`; champ Matiere ajoute au formulaire Projet pour `Cours Généraux`.
- Le 10 juin 2026, `Calendrier` : suppression des statistiques, ajout vue Semaine, legende interactive, liste groupee par mois, bouton `Ajouter ce jour-la` avec pre-remplissage de date.
- Le 10 juin 2026, `Qualification / Stage` : correction grille CSS 12→10, ajout toggle Graphique/Liste avec vue liste lisible groupee par mois.
- Le 16 juin 2026, ajout d'un champ `Nom du document` optionnel dans `UploadResourceForm`; si renseigne, le fichier est stocke dans SharePoint sous ce nom (extension conservee); disponible dans Co-Enseignement, Ressources, Qualification/Stage et Informations.
- Le 16 juin 2026, le filtre de types du `Calendrier` passe en multi-selection : `typeFilters` est un `Set`; le pill `Tous` remet a zero; les types non selectionnes s'estompent; le dropdown type est retire au profit des pills.
- Les ressources pedagogiques sont stockees dans une bibliotheque documentaire SharePoint, pas dans une liste classique.
- Le 28 mai 2026, une erreur serveur 404 Elementor a ete isolee dans l'ancien bloc detaille de `RapportsScreen`.
- HTML simple, scripts inline, React, Babel, MSAL, chaines Microsoft, `window.open`, taille de fichier et CSS complet ont ete testes et publiaient correctement.
- L'ancien onglet `Syntheses` ne doit pas etre retabli sans besoin valide; garder une approche progressive pour eviter de recreer le bloc qui avait provoque l'erreur Elementor.
- Le 1 juin 2026, le bouton ressources a ete modifie : `Ajouter une ressource` permet un upload direct vers SharePoint. Le bouton `Ouvrir SharePoint` a ensuite ete retire de l'onglet le 5 juin 2026.
- L'URL de la bibliotheque ressources est resolue via Microsoft Graph pour eviter le 404 lie a une URL SharePoint codee en dur.
- Le 1 juin 2026, la logique cible de `Contrats d'Objectifs` a ete fixee puis implementee localement : groupes de travail de l'annee, tâches concretes, statuts modifiables et avancement global par groupe.

## Profils de formation et de certification

Dans `Ressources pédagogiques`, ouvrir `Profils formation/certification`. Dans la bibliothèque `EPEP - Ressources`, créer le dossier exact `Profils formation et certification`, puis les dossiers par secteur et y déposer les documents. Les sous-dossiers sont pris en charge. Cliquer sur `Actualiser` pour relire SharePoint. Aucun nouveau type ni colonne nécessaire. Le dépôt classé se fait directement dans SharePoint.

## Harmonisation visuelle 2.13.1

- Le libelle **Dashboard** est conserve.
- Comparaison et captures : `_previews/harmonisation-2.13.1/index.html`.
- Sauvegarde : `Backup/2026-09-15-harmonisation-225939/`.
- Controle reproductible : `node _qa_harmonisation.cjs` (utilise l installation Playwright locale dans `%USERPROFILE%/.codex/tools/playwright-audit`).
- Preview locale validee ; controle Elementor et connexion Microsoft restant a effectuer avant publication.

## Construction et performance 2.14.0

Source modifiable : `Plateforme-v2.html`. Livrable Elementor : `_exports/Plateforme-v2-optimisee.html`.

```powershell
node scripts/construire.cjs
node scripts/performance/test-cache.cjs
node scripts/performance/test-navigateur.cjs
```

La construction utilise Babel localement, aux versions deja utilisees, et genere les deux previews. Ouvrir `_previews/Plateforme-v2-optimisee-preview.html` pour tester le livrable sans Microsoft. `Generer-preview.ps1` reste disponible pour la seule preview source.

Rapport et mesures : `_previews/performance-2.14.0/index.html` et `RAPPORT.md`. Mesures repetees : `node scripts/performance/mesurer.cjs`. Les tests navigateur utilisent Playwright deja installe dans `%USERPROFILE%/.codex/tools/playwright-audit`.

Le cache dure 60 secondes ; Actualiser force une lecture, et toute ecriture invalide les lectures. La deconnexion vide le cache. Il reste uniquement en memoire.

Ne pas modifier les exports/previews a la main. Validation Elementor/Complianz et Microsoft reelle necessaire avant publication ; les mesures livrees utilisent Microsoft simule.

## Évolutions 2.15.0

Le formulaire documentaire propose Déposer un fichier / Ajouter un lien. Les liens partagés ouvrent l’original et conservent les droits Microsoft. Les documents n’affichent plus de statut. Par Fonction s’ouvre sur Récents. Le planning initial de Qualification / Stage a été remplacé en 2.15.1 par les vues Mois et Liste.

Les suppressions avec confirmation sont réservées aux sept comptes nommés dans `INSTRUCTIONS.md`. Un lien retiré conserve le document cible ; un projet supprimé conserve ses PV. Un PV supprimé emporte ses pièces jointes natives.

Les boutons d’initialisation/réparation du contrat et l’amorçage automatique ont été retirés. Depuis 2.16.0, les documents communs sont stockés dans SharePoint ; EVI utilise aussi cette bibliothèque depuis 2.17.0. Seuls les PV du contrat restent locaux à la session.

```powershell
node scripts/construire.cjs
node scripts/test-evolutions.cjs
node scripts/performance/test-cache.cjs
```

Captures et compte rendu : `_previews/evolutions-2.15.0/index.html`. Tests avec Microsoft simulé, sans modification de données réelles. Livrable à tester dans Elementor : `_exports/Plateforme-v2-optimisee.html`. Ne jamais publier une preview.

## Correction 2.15.1

Qualification / Stage propose désormais un calendrier mensuel et une vue Liste. Les filtres Tout / Qualifications / Stages et le mois choisi s’appliquent aux deux vues. Les actions des documents sont accessibles via ⋯, sans rangée de boutons encombrante.

Captures de la correction : `_previews/correction-2.15.1/index.html`. Contrôle reproductible : `node scripts/test-evolutions.cjs` (Microsoft simulé, données de `scripts/test-fixtures.cjs`).

## Documents communs du contrat — 2.16.0

Dans Contrat d’objectifs, Documents communs s’ouvre en premier. Ajoutez un fichier ou un lien partagé, recherchez par titre/description, utilisez ⋯ pour les actions secondaires. Les documents sont communs à toute l’équipe et conservés dans EPEP - Ressources. Actions regroupe le suivi existant et l’accès aux PV.

- Validation 2.16.0 : construction et tests navigateur réussis avec Microsoft simulé (ajout fichier/lien, rechargement, recherche, suppression, erreurs et affichage mobile). Commande : `node scripts/test-documents-communs.cjs`. Captures et résultats : `_previews/documents-communs-2.16.0/index.html`. Validation Elementor/Microsoft réelle encore nécessaire.

## EVI — 2.17.0

Documents communs reste le premier onglet par défaut, Actions le deuxième, EVI le troisième. EVI propose le même ajout de fichiers/liens, la recherche et les menus documentaires. Stockage dans EPEP - Ressources avec le marqueur exclusif `epep-contrat-objectifs-evi` dans Tags ; les documents EVI sont exclus des documents communs et des ressources pédagogiques ordinaires. Aucun changement des droits ni du schéma SharePoint. Version locale, validation Microsoft/Elementor réelle restant à faire.

Pour ajouter un document EVI : ouvrir Contrat d’objectifs > EVI > Ajouter un document, puis choisir un fichier ou un lien partagé. Pour un lien, renseigner le nom à afficher et l’adresse de partage.

Contrôle reproductible : `node scripts/test-documents-communs.cjs`. Le test utilise Microsoft simulé et génère les captures et résultats dans `_previews/contrat-evi-2.17.0/` : `evi-resultats.json`, `resultats.json`, `evi-desktop.png`, `evi-mobile.png`.

Documentation mise à jour le 7 octobre 2026. Version applicative conservée à `2.18.0` ; aucun export à régénérer pour cette mise à jour documentaire. Validation Elementor/Microsoft réelle et publication non confirmées.
