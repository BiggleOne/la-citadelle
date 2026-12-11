# IFC Évaluations — proposition d’architecture

## Version 0.1.0 · pilote WordPress fictif

Le ZIP de test et la maquette utilisent la même interface. La direction désigne un responsable de l’UE pour le groupe pilote. WordPress fournit les comptes et conserve les révisions des fiches et des désignations. L’administration attribue les six cours à six comptes WordPress de test. Le pilote emploie 25 dossiers fictifs. Les choix ci-dessous décrivent aussi l’architecture visée pour la suite.

## Développement et livraison

Le projet possède encore son propre ZIP `ifc-evaluations/`. La procédure dans [Installation du pilote](INSTALLATION-PILOTE.md) reste valable jusqu’à la bascule.

**Cible du 28/11/2026 : Espace profs IFC.** Faire évoluer l’extension Horaires existante en préservant son identifiant, les deux accès actuels aux horaires et leur publication. Livrer un seul ZIP avec un accueil réservé, le module Horaires et le module Évaluations. L’accueil ne propose que les modules actifs ; le troisième reste sans contenu ni affichage.

La connexion Microsoft IFC devient commune. Le module Évaluations conserve ses tables privées et contrôle côté serveur les attributions GIPS et les droits de direction. Garder une seule source pour l’interface et adapter l’accès aux données selon l’environnement. Aucune évaluation ni impression ne doit être accessible depuis une page publique.

Sur un WordPress isolé, vérifier avec des dossiers fictifs les accès directs, la conservation des comptes et des données, la compatibilité de la page Direction sur T: et des routes de publication, ainsi que le retour arrière. Éviter de charger deux fois le même module. Ne pas désinstaller l’extension Évaluations actuelle avant d’avoir vérifié les effets sur ses données et validé la bascule.

API privée `ifc-evaluations/v1` par exemple pour les groupes, les dossiers par inscription et session, les fiches, les décisions et les documents. Authentification par session WordPress et nonce REST. Sur chaque requête, le serveur vérifie aussi la capacité, l’attribution et la ressource demandée. Réponses privées sans cache, données validées côté serveur, requêtes préparées, sortie échappée. Les exports officiels sont rendus côté serveur puis transmis sur une route autorisée. Un fichier officiel conservé doit vivre dans un stockage privé avec empreinte et droits contrôlés.

Références WordPress : [authentification REST](https://developer.wordpress.org/rest-api/using-the-rest-api/authentication/), [autorisations par route](https://developer.wordpress.org/rest-api/extending-the-rest-api/adding-custom-endpoints/), [dbDelta](https://developer.wordpress.org/reference/functions/dbdelta/).

## Modèle relationnel proposé

Chaque entité métier a un identifiant interne stable. Les clés d’import, identités WordPress et identités métier sont reliées explicitement.

| Tables et relations | Contraintes et usage |
|---|---|
| `annees`, `sections`, `ue`, `section_ue`, `cours` | Code pédagogique stable, cours rattachés à l’UE, association d’une UE à plusieurs sections possible. |
| `groupes` | Une occurrence d’UE pour une année et un groupe, rattachée à une version publiée du référentiel. Une désignation historisée du responsable de l’UE relie l’occurrence à un enseignant attribué. |
| `etudiants`, `enseignants`, `comptes_enseignants` | Identifiants distincts. La liaison vérifiée entre un enseignant GIPS et un utilisateur WordPress doit être approuvée. |
| `inscriptions`, `attributions` | Inscription unique par étudiant et groupe. Attribution groupe × cours × enseignant. Dates et statut pour les changements. |
| `referentiels`, `acquis`, `criteres`, `criteres_contributeurs` | Version du référentiel, texte officiel des acquis, critères opérationnels avec ordre, caractère requis, provenance et cours responsable. Un critère consolidé une seule fois. Appréciations contributrices distinctes de l’évaluation retenue. |
| `dimensions_maitrise`, `regles_maitrise` | Dimensions et méthode de calcul liées à la version du référentiel. Chaque critère reçoit une part égale des 50 points. |
| `sessions`, `dossiers_session`, `fiches_cours` | Première et seconde sessions séparées. Dossier unique par inscription et session. Une fiche par cours et dossier, avec responsable, état et numéro de révision. |
| `evaluations_criteres`, `appreciations_maitrise` | Valeur et observation par fiche × critère, points et observation facultative par fiche × dimension. Unicité de l’évaluation de référence par dossier et critère. |
| `conseils`, `conseil_membres`, `decisions`, `decisions_reprises` | Date, session, membres, auteur, décision et motivation. Une décision en vigueur par dossier, révisions historisées. Acquis à reprendre et modalités, date, lieu. Reprise d’un acquis de première session par référence à l’évaluation figée et à la décision qui l’autorise. |
| `journal`, `documents` | Événements horodatés et limités aux éléments utiles. Document produit depuis une version de décision et de modèle, servi par une route autorisée. |
| `sources_gips`, `imports_gips`, `correspondances_gips` | Source par établissement et année, version du mapping, lots d’import et correspondances des objets GIPS. Unicité source logique × type d’objet × identifiant externe. |

Les mises à jour conservent le contenu des tables. Version de schéma indépendante du numéro du ZIP, migrations rejouables et contrôlées, index et contraintes d’unicité, puis vérification du résultat. Sauvegarder et tester la restauration sur une instance isolée avant une migration. Prévoir le dernier ZIP compatible et une sauvegarde par l’hébergeur ou une procédure WordPress approuvée. Le seul retour au ZIP précédent ne restaure pas la base. Définir les règles d’archivage et de rectification avec la commune.

## GIPS d’une année à l’autre

Source déclarée pour 2026–2027 : `W:\ec262027.mdb`. Le lecteur W: est accessible depuis un poste autorisé. L’hébergement WordPress n’a pas besoin d’y accéder. Un outil local ouvrira la base en lecture seule, avec un chemin fourni à chaque import ou mémorisé dans la configuration locale par année. Aucun chemin ne sera intégré au JavaScript publié.

1. Lire le schéma et mapper les identifiants des étudiants, UE organisées, groupes, inscriptions, cours et enseignants. Vérifier le statut administratif qui ouvre l’accès au groupe. Confirmer si l’attribution identifie le cours et son groupe ou seulement l’UE. Proposer un rapprochement manuel si le détail du cours manque.
2. Préparer un aperçu limité à l’UE pilote : effectifs, inscriptions, changements d’attribution, lignes ambiguës ou non rattachées. Extraire uniquement les champs nécessaires. Importer depuis le poste autorisé par un canal authentifié après validation.
3. Sélectionner ou créer l’année cible dans l’administration, choisir la source et vérifier la correspondance de colonnes. Une nouvelle base annuelle crée un périmètre d’import séparé. Un déménagement ou une copie du même fichier annuel conserve son identifiant logique de source.
4. Réimporter sans créer de doublons. Les personnes sont rapprochées entre années par une clé stable seulement si GIPS en garantit la portée. Les cas ambigus sont validés manuellement. Un changement d’enseignant prépare une nouvelle attribution et conserve l’auteur des évaluations précédentes. Un changement d’inscription est signalé sans effacer son historique.
5. Garder les résultats dans IFC Évaluations, rattachés à l’inscription, à la session et au référentiel d’origine. Un changement de base annuelle n’entraîne aucune écriture sur ces résultats.

**État de la vérification.** Le schéma Access a été lu en lecture seule. L’UE correspond à la classe interne `4AESC`, sans valeur dans `CodeUF-Cl`. Le groupe pilote choisi est `024AESCA`. Voir [GIPS.md](GIPS.md) pour les jointures et les décomptes vérifiés.

## Écrans du pilote

| Écran | Usage |
|---|---|
| Vue d’ensemble | État du groupe, dossiers à compléter, six cours et avancement. |
| Étudiants | Recherche, filtres, critères, quatre acquis, synthèse et décision. |
| Mes évaluations | Groupe et cours attribués, fiches en attente, brouillons, fiches validées. |
| Fiche par étudiant | Statuts A/NA/non évalué, observation, points par critère de maîtrise, saisie et validation. |
| Grille individuelle | Textes d’acquis et critères regroupés, seuil, maîtrise, proposition, décision. Impression A4. |
| Délibération | Bilan, éléments à représenter, décision motivée et accès à la seconde session. Dans la maquette, cet écran consulte les exemples. |
| Administration | Référentiels, attributions, année et sources GIPS, aperçu d’import, versions et permissions. À développer lors de l’intégration. |

## Règles et validations

- Pour le pilote, un acquis est maîtrisé si tous ses critères requis sont A. Un NA requis suffit à le marquer non maîtrisé. Sinon, les critères en attente produisent un statut incomplet. Un brouillon ne produit pas de résultat direction dans la maquette.
- Si les quatre acquis sont maîtrisés, le seuil est atteint. Chaque enseignant encode une note pour chacun des critères de maîtrise. Chaque critère vaut 50 divisé par le nombre de critères (12,5 pour les quatre du pilote). Calculer sa moyenne seulement après réception des notes des six enseignants, puis additionner les moyennes aux 50 points du seuil. Le calcul conserve la précision jusqu’à l’affichage. Si un acquis manque, aucune cote n’est proposée, y compris 0/100.
- Le calcul alimente une proposition. Seul le Conseil décide. Une correction après validation nécessite une réouverture autorisée, un motif, une révision et une trace, sans écraser la fiche précédente. La décision officielle reste figée jusqu’à une nouvelle décision explicite.
- La seconde session conserve la première. Les acquis repris le sont selon la décision du Conseil et les règles locales applicables. Le cas « UA avec cours de méthodologie spéciale » mérite un contrôle du ROI : la circulaire 7658 évoque une dérogation possible au principe des deux sessions pour certaines UE.
- Les textes de travail sont le [règlement général du secondaire pour adultes](https://gallilex.cfwb.be/textes-normatifs/41801), le [décret organisant l’enseignement pour adultes](https://gallilex.cfwb.be/textes-normatifs/16184), la [circulaire 7658, partie sur les UE hors épreuve intégrée](https://gallilex.cfwb.be/document/pdf/47808_001.pdf) et les [instructions annuelles 2026–2027](https://gallilex.cfwb.be/circulaires/53297). Relever les textes applicables et le ROI IFC au moment de la validation officielle.

## Ce qui doit être tranché avant les étapes correspondantes

1. **Avant de développer l’import GIPS** : valider le statut des inscriptions à importer et le périmètre des attributions actives dans le groupe retenu. Faire approuver le lien entre l’identité GIPS d’un enseignant et son compte.
2. **Avant le calcul officiel et la seconde session** : valider les critères requis, l’évaluation transversale, l’application de la méthode de moyenne au référentiel officiel et le ROI applicable. Fournir un exemplaire vierge de la grille IFC, de la motivation et du PV pour vérifier la présentation et les mentions.
3. **Avant un essai en ligne et avant des données réelles** : disposer d’un WordPress de test, vérifier ses versions et ses capacités de téléchargement, confirmer la restauration après mise à jour. Faire valider l’hébergement, les accès, les sauvegardes, la conservation des dossiers et le processus de rectification par l’IFC et la commune. Toute publication requiert l’accord du directeur.
