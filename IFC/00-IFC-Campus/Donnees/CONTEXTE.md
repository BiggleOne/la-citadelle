# IFC Campus : contexte

## Origine

IFC Campus est le nom définitif du projet « Espace profs IFC » (décision du 28/11/2026, notée dans les CONTEXTE de l'Horaire et de l'Évaluation).

Deux objectifs :

1. **IFC Campus** : un dossier unique sur T:, avec un portail pour le secrétariat, et une seule extension WordPress pour les enseignants (accueil, « Mes horaires », « Mes évaluations », connexion Microsoft commune).
2. **GIPS** : un seul script d'extraction pour toutes les applis, Direction comprise (Hub, Pilotage).

Modules : Horaire, Organisation de l'année, Suivi des élèves, Évaluation, Présences (depuis le 07/12/2026 : 3e module du site et `06. Présences` sur T:, voir `06. Présences\Donnees\CONTEXTE.md`).

## Décisions

- 02/12/2026 : le portail sur T: ouvre les 4 modules. Le Hub et le Pilotage Direction restent à part.
- 02/12/2026 : le script GIPS unique sert toutes les applis, Direction comprise.
- 02/12/2026 : on travaille sur une **copie** dans `T:\Ecole_IFC\00. IFC Campus`. Les originaux restent en service jusqu'à la bascule.
- 02/12/2026 : la Cartographie des formations reste sur le partage Direction. IFC Campus la lit par un réglage commun.
- 02/12/2026 : style du portail : DA « Design système pragmatique ».
- 02/12/2026 : l'accueil « deux liens » de l'extension 1.0.0 ne convient pas. IFC Campus devient une appli plein écran : connexion Microsoft unique, accueil (À traiter, prochains cours, congés), Mes horaires et Mes évaluations ouverts dans l'appli. Disposition retenue : **B, menu sur le côté** (onglets en bas sur téléphone), une seule barre en haut dans chaque espace. Maquette : `Donnees\extension\maquette\IFC Campus - maquette 3 dispositions.html` (`?d=cote`).
- 02/12/2026 : adresse de l'accueil des profs sur le site : `https://ifc.ixelles.be/ifc-campus/` (page avec le code court `[ifc_campus]`, à créer à l'installation). Pages existantes gardées : `/acces-reserve-horaires/` (Mes horaires, en brouillon), `/evaluation-ifc/` (Mes évaluations), `?page_id=3487` (Horaires des sections, en brouillon). L'accueil ne propose « Mes horaires » qu'une fois la page horaires publiée.

## État au 02/12/2026

- Dossier créé. Copie des dossiers 02 à 05 faite le 02/12/2026 entre 11:12 et 11:24, sans aucune modification des originaux pendant la copie. Contrôle : même nombre de fichiers et même taille pour les 4 dossiers (Horaire 845, Organisation 34, Suivi 144, Évaluation 738 fichiers).
- Les données de la copie datent de ce moment-là. Elles vieillissent : à recopier le jour de la bascule.

## Report des corrections de l'original (règle du 03/12/2026)

- Un défaut signalé dans un outil en service se corrige d'abord dans l'original (par son atelier et ses règles), puis les mêmes scripts sont rejoués dans la copie, jamais par écrasement de fichier.
- 03/12/2026, Horaire : trois corrections reportées (vue Toute l'année, boutons de semaine, « 2ème session »). Détail dans `02. Horaire\Donnees\CONTEXTE.md`. Les pages du site de la copie ont changé : elles sont reprises dans `ifc-campus-1.2.0.zip` (07/12/2026) ; la 1.1.0 contient encore les anciennes pages.

## Corrections faites dans la copie (02/12/2026)

Fichiers d'avant : `_archives\2026-12-02_corrections-copie\`.

- Raccourcis `05. Evaluation IFC\Ouvrir IFC Evaluations.lnk` et `Donnees\GIPS\Changer la base GIPS.lnk` recréés vers la copie.
- **Garde `Donnees\copie-travail.js`**, chargée en premier par les 5 pages (Horaire Prive et Public, Suivi IFC, Suivi des élèves, IFC Evaluations) et par le portail. En `file://` : aucune écriture de fichier (même dans un dossier d'origine retenu par le navigateur), aucun envoi au site (seuls GET et HEAD passent), bandeau « Copie de travail ». Inactive en `http://` (tests). Raison : la mémoire des dossiers du navigateur est commune à tous les fichiers de T: ; sans garde, la copie de `Suivi IFC.html` ou des grilles aurait pu écrire dans les originaux.
- Messages avec chemin : `T:\Ecole_IFC\00. IFC Campus\02. Horaire\Prive\index.html` et `T:\Ecole_IFC\00. IFC Campus\03. Organisation de l'année` (chemins d'après la bascule). Script : `%USERPROFILE%\Citadelle\Travaux\ifc-campus\corriger_copie.py`.
- Cartographie : `Donnees\config\ifc-campus.json` (clé `cartographie`), lu par `synchro_carto.py` et `importer_cartographie.cjs` ; repli sur l'ancien chemin relatif hors IFC Campus.
- Si une page de l'Horaire est réinstallée dans la copie (`installer_nouvelle_da.py`), remettre la ligne `<script src="../../Donnees/copie-travail.js"></script>` (relancer `corriger_copie.py`).

## Vérifications (02/12/2026)

- Garde : `Citadelle\Travaux\ifc-campus\verifier_garde.cjs`, 5 pages sur 5 (écriture bloquée, POST bloqué, bandeau visible, aucune nouvelle erreur JS par rapport aux originaux).
- Tests des projets rejoués sur la copie, 17 sur 17 : Horaire (controles-fichier, index-frise-stabilisation, version-reelle, dossiers-encodage, site-nouvelle-da), Organisation (test-ouverture), Suivi (metier, page), Évaluation (direction, parcours, accessibilite, essai-encodage, sessions, mes-groupes, barre-telephone, grille-longue, catalogue-gips).
- Le Chromium de Playwright n'est pas installé : 6 tests de l'Évaluation ont été lancés avec Edge par `node -r %USERPROFILE%\Citadelle\Travaux\ifc-campus\playwright-edge\precharger.js` (tests non modifiés).
- `test-ouverture.cjs` attend le dossier **parent** de `03. Organisation de l'année`.

## Lecteur GIPS commun (02/12/2026)

- `Donnees\gips\Actualiser-GIPS.ps1` (PowerShell 32 bits + ACE OLEDB, lecture seule) remplace les 4 extracteurs : Hub, Pilotage, Suivi (`extraire_gips.ps1`), Évaluation (Java 8 + Jackcess + Python). Réglages : `Donnees\gips\config.json` (base, année, dossier des anciennes bases, sorties).
- Comparaison sur un instantané des 5 bases (supprimé ensuite), scripts `Citadelle\Travaux\ifc-campus\comparer_gips.ps1` et `comparer_sorties.cjs` : Hub identique au caractère près ; Pilotage `data.js` et `status.js` identiques ; Suivi 9/9 (5 bases, `etat.json`, `eleves.js`, `actualisation.js`, `archives/liste.js`), recherche d'archives identique (154 fichiers) ; Évaluation `actif.js` identique au caractère près (361 703 caractères).
- Lanceurs dans `Donnees\gips\` : `Actualiser GIPS.bat` (Évaluation + Suivi), `Actualiser GIPS (Direction).bat` (les 4), `Rechercher un ancien etudiant.bat`, `Changer la base GIPS.bat` (archive l'ancienne config dans `_archives\AAAA-MM-JJ_config-gips-HHmmss`, année proposée d'après le nom de la base). Testés dans un bac à sable.
- Bascule dans la copie : Suivi (`Actualiser.bat`, `Rechercher un ancien étudiant.bat`) et Évaluation (`ouvrir_ifc_evaluations.cmd`, `actualiser_gips.cmd`) appellent le lecteur commun. Anciens extracteurs et lanceurs dans `_archives\2026-12-02_gips-commun\` de chaque module. Tests rejoués après : Suivi 2/2, Évaluation 9/9.
- **Hub et Pilotage basculés le 02/12/2026** (accord de l'utilisateur) : `Mettre à jour les données.bat` du Hub (plus de fenêtre de choix de la base : réglage commun) et `Ouvrir le pilotage IFC.bat` appellent le lecteur commun. Avant : lanceurs, anciens extracteurs et données dans `_archives\2026-12-02_gips-commun\` de chaque outil. Vérifié sur la vraie base : sorties en service identiques à celles des anciens extracteurs (4/4), pages Hub et Pilotage ouvertes sans erreur. Les anciens extracteurs restent en place (`extract_excel.ps1`, tests et `creer_test.py` les appellent encore).
- Le lecteur commun vit dans `T:\Ecole_IFC\00. IFC Campus\Donnees\gips\` : ne pas déplacer ce dossier sans corriger les deux `.bat` Direction.
- Le lecteur ne tourne qu'en 32 bits (garde au démarrage). Le moteur ACE 32 bits doit être présent sur les postes du secrétariat (point ouvert).

## Extension WordPress unique (02/12/2026)

- **IFC Campus 1.0.0** : `Donnees\exports\ifc-campus-1.0.0.zip`, construit par `Donnees\extension\construire_extension.py`. Dossier `horaires-ifc` conservé (identifiant, codes courts `[horaires_ifc]` et `[horaires_ifc_public]`, route `/horaires-ifc/v1/publier`, adresse de redirection Microsoft `…/horaires-ifc/app/redirection.html` inchangés).
- Contenu : module Horaires = code de Horaires IFC 0.7.6 (seul `__FILE__` remplacé par le fichier principal) ; module Évaluations = contenu du ZIP IFC Évaluations 1.6.20 (mêmes tables `ifce_*`, même clé Direction) ; accueil `[ifc_campus]` (modules prêts seulement, Présences invisible, page non indexée) ; `modules\presences\` réservé.
- Double chargement évité : tant que l'ancienne extension IFC Évaluations est active, IFC Campus ne charge pas son module Évaluations et affiche un avis ; une fois l'ancienne désactivée (sans la supprimer), IFC Campus reprend ses données. Le lien « Activer » de l'ancienne est retiré.
- `construire_zip.py` de l'Évaluation : contenu sorti dans `contenu()` (ancien fichier dans `_archives\2026-12-02_extension-unique\`) ; ZIP 1.6.20 reconstruit identique à l'export (32 fichiers).
- Tests (WordPress 7.1.5, PHP 8.3, données fictives) : `Donnees\extension\tests\wordpress-campus.cjs` 4/4 (installation, routes, publication filtrée, version publique sans nom, connexion commune, accueil, désinstallation sans perte des évaluations ; pilote fictif ; année complète, Conseil et seconde session ; passage des deux anciennes extensions et retour arrière). Test WordPress de l'Évaluation (ancienne extension) 2/2. Syntaxe PHP 22/22 fichiers (`Citadelle\Travaux\ifc-campus\verifier_php.mjs`). Accueil vérifié à l'écran (bureau, téléphone).
- L'outil Playground plante sur ce poste (ErrnoError 28 au montage de ses dossiers, même sans blueprint). Les tests passent par `Citadelle\Travaux\ifc-campus\playground-memoire.mjs` (WordPress en mémoire, mêmes arguments ; aussi utilisable pour l'Évaluation avec `IFC_PLAYGROUND`). WordPress en cache : `Citadelle\Travaux\outils-tests\wp-playground\home\.wordpress-playground\7.1.5.zip`.
- Pas vérifiable ici : la vraie connexion Microsoft (Entra), le comportement sur l'hébergeur, le remplacement de l'extension sur le site. L'accueil ne contient que des liens ; chaque module garde son contrôle d'accès, et l'enseignant se connecte dans chaque espace (Microsoft peut le reconnaître sans redemander le mot de passe).
- Mise en ligne : seulement avec l'accord du Directeur, sur un WordPress de test d'abord. Ordre : sauvegarde, téléverser le ZIP (remplace Horaires IFC), désactiver IFC Évaluations, vérifier les deux pages horaires, une publication, les évaluations. Retour arrière : réinstaller `horaires-ifc` 0.7.6 et réactiver IFC Évaluations (données gardées).

## Appli IFC Campus 1.1.0 (02/12/2026)

- `Donnees\exports\ifc-campus-1.1.0.zip`. La page `[ifc_campus]` devient une appli plein écran (`modules\campus\`) avec le menu sur le côté (disposition B). Une seule connexion Microsoft, celle des Évaluations. Le compte reste mémorisé pour que Mes horaires le reconnaisse.
- L'accueil est calculé sur le serveur avec les seules données du prof connecté : prochains cours (horaire publié), « À traiter » (fiches à valider), congés.
- Lien prof ↔ horaire : décision du Directeur, par la fiche GIPS. Correspondance automatique (nom + initiale du prénom). Sur les vraies données : 31 sur 40, aucun cas douteux. Les autres se règlent dans « Réglages > IFC Campus ».
- Un prof sans liaison GIPS peut ouvrir seulement l'horaire.
- Tests : 4/4 scénarios WordPress, écrans vérifiés sur bureau et téléphone. Ancien accueil archivé dans `_archives\2026-12-02_appli-campus\`.
- À vérifier sur le site : la vraie connexion Microsoft, et le fait que Mes horaires reconnaisse le compte sans redemander.

## Portail du secrétariat (02/12/2026)

- `IFC Campus.html` a été refait sur le modèle de l'appli des profs, avec le menu sur le côté. Validé par le Directeur à partir de la maquette `Donnees\maquettes\Portail secretariat - maquette.html`. L'ancien portail est dans `_archives\2026-12-02_portail-appli\`.
- L'accueil « À traiter » est calculé à partir des dates des fichiers, en lecture seule. Il signale :
  - GIPS lu il y a plus de 7 jours, avec le bouton « Copier le lanceur » (puis Windows + R) ;
  - l'horaire modifié après sa dernière publication sur le site (`parametres.publication.le` de `Prive\donnees.js`).
- L'horaire (Public) et le Suivi des élèves s'ouvrent dans la page.
- L'encodage de l'horaire, l'Organisation et l'Évaluation restent dans un onglet à part. Raison, testée dans Edge : à l'intérieur d'une autre page, le navigateur refuse le choix du dossier (« Cross origin sub frames aren't allowed to show a file picker »).
- Vérifié : 14 liens sur 14 trouvés, aucune erreur.

## Présences et IFC Campus 1.2.0 (07/12/2026)

- Module Présences construit sur le plan validé le 07/12 (une colonne par séance, clé Direction actuelle, 7 jours pour le prof, récap à l'accueil, suivi des encodages). Après la maquette : le prof ne voit que ses séances, pas d'e-mail, pas de modèle FSE à part. Détail : `06. Présences\Donnees\CONTEXTE.md`.
- `Donnees\copie-travail.js` : pour un module né dans la copie (06 et suivants), le bandeau dit « pas encore en service » au lieu de renvoyer vers un dossier qui n'existe pas.
- `Donnees\exports\ifc-campus-1.2.0.zip` : Présences + corrections de l'Horaire du 03/12. **Installé sur le site** (indiqué par le Directeur le 07/12/2026, pas encore vérifié en ligne).
- Portail : « Présences » s'ouvre dans la page (plus de « bientôt ») ; « À traiter » reprend les chiffres laissés par la page Présences (listes en retard, séances à vérifier, codes sans UE). Aucun nom.
- Tests : 5 scénarios WordPress, 68 contrôles d'écrans (`06. Présences\Donnees\tests\presences-ecrans.cjs`), au vert.
- Version téléphone de l'appel (même jour) : cours du jour avec « Faire l'appel » à l'accueil, appel plein écran, bouton du bas qui guide, brouillon de l'onglet sans nom, message clair sans réseau. ZIP 1.2.0 reconstruit (51 fichiers), l'ancien dans `_archives\2026-12-07_zip-1.2.0-avant-mobile\`. Détail : `06. Présences\Donnees\CONTEXTE.md`.

## Vitrine et IFC Campus 1.3.0 (07/12/2026)

- Demande du Directeur : le prof qui clique sur IFC Campus arrive d'abord sur une page « comme un site web », colorée, avec son nom, son adresse, la date, une courte explication, puis un bouton pour entrer. Maquette validée (« exactement ce que je voulais ») : `Donnees\extension\maquette\IFC Campus - vitrine (maquette).html`.
- Exception à la DA IFC, limitée à cette page (et à l'écran de passage) : rouge IFC en grand, jaune, bleu, rose, formes animées. L'appli derrière « Entrer » ne change pas. Noté dans `DA_IFC.md`.
- Connexion d'abord (le nom ne s'affiche qu'après Microsoft) : session déjà ouverte → vitrine tout de suite ; sinon reconnaissance silencieuse (`ssoSilent`, compte Microsoft déjà ouvert dans le navigateur) ; sinon page Microsoft en plein écran (`loginRedirect`) qui revient sur `/ifc-campus/`. Plus de fenêtre surgissante. Contrôle du site inchangé (challenge, jeton, fiche GIPS).
- Adresse de retour : `https://ifc.ixelles.be/ifc-campus/` ajoutée dans Microsoft Entra (plateforme Application monopage) par le Directeur le 07/12/2026. `…/horaires-ifc/app/redirection.html` reste déclarée (Mes horaires, Mes évaluations, reconnaissance silencieuse). L'écran Réglages > IFC Campus rappelle l'adresse exacte.
- Après « Sortir » (`?sortie`), pas de reconnexion automatique : vitrine avec le bouton « Se connecter avec Microsoft » (choix du compte). Retour arrière depuis la page Microsoft : pas de boucle (essai noté 2 minutes dans l'onglet).
- État de chaque espace dans Réglages > IFC Campus : En service, En développement (badge sur la vitrine, « en dév. » dans le menu, bandeau en haut de l'espace, masquable pour la session), Masqué. Par défaut : Horaires et Évaluations en service, Présences en développement.
- Adresse affichée sous le nom : l'adresse Microsoft autorisée par la direction pour la fiche GIPS (`ifce_autorisations`). Sans adresse autorisée, rien n'est affiché.
- Polices de la vitrine servies par l'extension (`modules/campus/fonts/`, copiées du module Évaluations).
- `ifc-campus-1.3.0.zip` (55 fichiers) : contient aussi l'état actuel des modules de la copie, Horaires 0.7.7 et **Évaluations 1.7.3** (la 1.2.0 contenait Évaluations 1.7.1). Pas installé. Avant : fichiers dans `_archives\2026-12-07_vitrine\`.
- Tests : `wordpress-campus.cjs` 5/5 (vitrine, adresse, états, connexion automatique et après « Sortir » ajoutés), `presences-ecrans.cjs` 68/68, pages rendues par WordPress contrôlées dans Edge (1440, 390, 320 px : entrer, revenir à la vitrine, retour du navigateur, tuiles, bandeau, écran de passage, retour à la vitrine si le site refuse ; aucune erreur JavaScript, rien ne déborde).
- Pas vérifiable ici : la vraie connexion Microsoft (reconnaissance silencieuse et page Microsoft), à tester sur le site après installation.

## Version bêta (07/12/2026, toujours 1.3.0)

- Décision du Directeur : pas encore d'annonce aux profs. La majorité ne voit que les **Horaires** ; Évaluations et Présences sont réservées à quelques testeurs choisis.
- Nouvel état « Bêta (testeurs seulement) » dans Réglages > IFC Campus, et liste des testeurs à cocher (fiches GIPS de l'année, option `ifcc_testeurs`). La direction voit toujours tout.
- **Par défaut** : Horaires en service, Évaluations et Présences en bêta. Le jour de l'annonce : passer ces espaces sur « En service » (ou « En développement »), sans nouvelle version.
- Prof non testeur : vitrine et accueil sur l'horaire seulement (prochain cours, congés), ni « À faire », ni « À traiter », ni badge, aucun mot sur les évaluations ou les présences dans la page. Testeur : badge « Bêta », « bêta » dans le menu, bandeau « Tu fais partie des testeurs ».
- Fermé aussi côté serveur : les routes des Présences refusent un prof non testeur (`ifcc_acces`). Les routes des Évaluations restent ouvertes, parce que la page `/evaluation-ifc/` (Mes évaluations) existe déjà et reste utilisable comme avant.
- Correction : le chiffre « choses à faire » compte maintenant les fiches et les listes (avant : les groupes, d'où « 1 chose à faire / 2 fiches »).
- Le premier ZIP 1.3.0 (sans bêta, jamais installé) est dans `_archives\2026-12-07_beta\`. Le nouveau garde le même numéro.
- Tests : `wordpress-campus.cjs` 5/5 (section 5 ter : non testeur, testeuse, visiteur, accès serveur, écran des testeurs ; Paul testeur ou non dans Présences), `presences-ecrans.cjs` 68/68, captures Edge des vitrines « Horaires seuls » et « testeuse ».
- Attention : la **1.2.0 installée** montre aujourd'hui tous les espaces à tout prof qui ouvre `/ifc-campus/`. La 1.3.1 corrige cela dès son installation.

## Correctifs, sécurité et fiabilité 1.3.1 (12/12/2026)

- Archive avant modification : `_archives\2026-12-12_correctifs-1.3.1\` (23 fichiers + `LISEZ-MOI.md`). Les originaux `02` à `05` en service sur T: n'ont pas été touchés.
- **Présences** (`presences.php`, `presences.js`) :
  - compte d'essai Direction (`ifce_essai`) bloqué en écriture (`403`) côté serveur et affiché en lecture seule dans l'interface ;
  - `ifcp_installer()` vérifie l'existence réelle des 3 tables avant de poser `ifcp_schema` ; chaque écriture `$wpdb` contrôle les erreurs et renvoie `500` si échec ;
  - séances simultanées du même cours : clés distinctes (`cle_base|id` en cas de collision seulement, 100 % rétrocompatible avec les clés existantes) ;
  - brouillon `sessionStorage` (`ifcp-brouillon`) conservé par séance (aucun nom), requêtes protégées par tickets monotones contre les clics rapides, `aria-live="polite"` retiré de `.p-encodage` (placé sur `#p-etat`, `tabindex="-1"` ajouté sur `.p-encodage`), calcul des jours rendu robuste au changement d'heure (UTC).
- **Campus & Vitrine** (`campus.php`, `campus.js`, maquettes) :
  - nom officiel corrigé en **« Institut Fernand Cocq »** sur la vitrine et les maquettes (à la place de « Institut de Formation Continue d'Ixelles ») ;
  - déconnexion (`oublierMicrosoft`) purge aussi `sessionStorage` (brouillons Présences, Évaluations, MSAL) sur poste partagé ; `data-sortir` ajouté en `mode === 'autre'` ; `setActiveAccount()` appelé après validation serveur ;
  - en-têtes HTTP de sécurité ajoutés sur `/ifc-campus/` et `ifce_workspace()` (`X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy: frame-ancestors 'self'`, `X-Content-Type-Options: nosniff`) ;
  - doublons de nom d'horaire refusés dans `ifcc_enregistrer_correspondances()` avec avis dans Réglages ; `mb_strtolower()` supprimé ; compteur « Présences à encoder » inclut les cours du jour non encore encodés (jamais `0`) ; calcul des congés robuste au changement d'heure.
- **Horaires** (`02. Horaire\Donnees\_wordpress\`) :
  - commentaire `IFC2026` et `EMPREINTE_DEFAUT` retirés des pages web (`construire_app_nouvelle.py`, `construire_app.py`, pages reconstruites `nouvelle.html`, `nouvelle-public.html`, `index.html`, `public.html`) ;
  - `horaires-ifc.php` : sauts de ligne bruts remplacés par `"\n"`, garde HTTPS `hifc_secure()` (localhost autorisé), cooldown 5 min sur le rafraîchissement JWKS, `gzdecode` borné à `HIFC_MAX_OCTETS`, fichiers `.tmp` uniques.
- **Évaluations** (`05. Evaluation IFC\Donnees\`) :
  - garde `if (defined('IFCE_VERSION')) return;` dans `ifc-evaluations.php` contre toute erreur fatale de réactivation ;
  - CORS étendu à `/ifc-evaluations/v1/publier-grille` (`direction-t.php`) ;
  - grille vide (`version === 0` / `acquis` vide) jamais comptée « Acquis » (`conseil.php`, `evaluation.js`) et bloquée en `409` dans `ifce_conseil_decider()` ;
  - téléphone dans l'iframe IFC Campus (`interface.js`, `interface.css`) : `body.dans-campus` place la barre des 4 écrans (`Groupes`, `Étudiants`, `Encoder`, `Aide`) en haut collée (52 px) pour supprimer la double barre basse tout en gardant les 4 commandes accessibles (page autonome `/evaluation-ifc/` inchangée).
- **Fichiers web `02`/`05` modifiés uniquement dans la copie** (à garder en tête lors de la bascule) : `02. Horaire\Donnees\_wordpress\{horaires-ifc\horaires-ifc.php, construire_app_nouvelle.py, construire_app.py, horaires-ifc\app\*.html}` et `05. Evaluation IFC\Donnees\{wordpress\ifc-evaluations.php, wordpress\includes\{application.php, direction-t.php, conseil.php}, evaluation.js, interface.js, interface.css}`.
- **Export** : `Donnees\exports\ifc-campus-1.3.1.zip` (55 fichiers, Horaires `0.7.7`, **Évaluations `1.7.4`** + Horaire `09/12`, `testzip()` OK, `ifc-campus-1.3.0.zip` conservé intact). Non installé.
- **Tests rejoués au vert (12/12/2026)** : syntaxe PHP `21/21` (PHP 8.3), `wordpress-campus.cjs` `5/5` (dont nouveaux tests REST compte d'essai `403`, séances simultanées, nom Institut Fernand Cocq, doublons, grille vide, absence `IFC2026`, double inclusion), `presences-ecrans.cjs` `68/68`, `barre-telephone.cjs` OK, `sessions.cjs` OK, `site-nouvelle-da.cjs` `96/96`, vérifications Edge mobile `390 px` et `320 px` de l'iframe Évaluations + purge déconnexion `16/16`.
- Décision confirmée : pour la bascule `T:`, on conserve le nom `00. IFC Campus`.

## Passe DA, accessibilité et vouvoiement 1.3.2 (12/12/2026)

- Archive avant modification : `_archives\2026-12-12_passe-da-vouvoiement-1.3.2\` (20 fichiers + `LISEZ-MOI.md`). Originaux `02` à `05` non touchés.
- **Polices 100 % locales** : les 4 fichiers `.woff2` (+ licences OFL) sont copiés dans `Donnees\assets\design-systeme\fonts\` ; `design_system_ifc\composants.css` charge `../fonts/*.woff2` (plus aucun `@import` Google Fonts, fonctionne hors-ligne sur `T:` et sur WordPress) ; `construire_extension.py` inclut aussi `jetbrains-mono-latin-ext.woff2`.
- **Contrastes WCAG AA** : `--bord` renforcé à `#8F8A7E` (`≥ 3:1`) dans `design_system_ifc\tokens.css` et `05. Evaluation IFC\Donnees\tokens.css` ; vitrine (`vitrine.css`) passée sur `--v-rouge-fond:#C92B20` (`5.14:1`) et `--v-rouge-texte:#9E2218` (`6.36:1`) ; couleurs illisibles corrigées dans `03. Organisation\Suivi IFC.html` (`--ambre:#8A5300`) et `04. Suivi des élèves\Suivi des élèves.html` (`#5C6275`).
- **Finitions portail, iframes et impression** : double pastille rouge `IFC` masquée dans les iframes (`body.dans-portail` pour Présences T:, `body.dans-campus` pour Évaluations) ; barre basse de navigation ajoutée à `IFC Campus.html` sous `720 px` + échappement HTML des données `localStorage` + `.catch()` presse-papiers + icône Présences alignée sur Campus + `aria-hidden="true"` sur les SVG ; `@media print` ajouté sur `campus.css` et `vitrine.css` ; `print-color-adjust:exact` sur `presences-t.css` ; libellé « Se déconnecter » unifié ; « jusqu'au » au lieu de « avant le » dans le message copié aux profs (`presences-t.js`).
- **Vouvoiement partout** (décision utilisateur 12/12/2026) : harmonisé sur `IFC Campus.html`, `campus.php`, `campus.js`, `presences.php`, `presences.js` et `presences-t.js`.
- **Export** : `Donnees\exports\ifc-campus-1.3.2.zip` (`56 fichiers`, 4 polices locales, zéro Google Fonts, `1.3.0.zip` et `1.3.1.zip` conservés intacts). Non installé.
- **Tests rejoués au vert (12/12/2026)** : syntaxe PHP, `wordpress-campus.cjs` `5/5`, `presences-ecrans.cjs` `68/68`, `barre-telephone.cjs` OK, vérifications Edge mobile iframe + déconnexion `16/16`, captures `10-portail.png` et `1-suivi.png` vérifiées.

## Points ouverts

- **EN ATTENTE (validation mise en ligne par le Directeur)** : la **1.3.2** (vitrine + bêta + Évaluations 1.7.4 + Horaire 09/12 + correctifs sécurité/mobile + passe DA & vouvoiement) est prête dans `Donnees\exports\ifc-campus-1.3.2.zip` (retour arrière : `1.2.0`). Ne pas installer la `1.3.0` ni la `1.3.1` (remplacées par la `1.3.2`). Au feu vert : installer `ifc-campus-1.3.2.zip`, cocher les testeurs dans Réglages > IFC Campus, puis faire les essais Microsoft en ligne.

Décision du 02/12/2026 (Directeur) : tout est préparé sur la copie. L'installation (extension sur le site, bascule de T:) se fera plus tard, à une date qu'il choisira.

- Horaire : prendre les étudiants dans GIPS au lieu de l'export `Etudiants_*.xls` ? (avec le Directeur)
- Moteur Access 32 bits (ACE OLEDB) présent sur les postes du secrétariat ?
- Page d'accueil des profs : adresse décidée (`/ifc-campus/`). Reste à décider : publier `/acces-reserve-horaires/` et garder ou non `/evaluation-ifc/` comme page séparée.
- `01. Mail étudiants` : hors IFC Campus a priori, à confirmer.
- Après la clôture d'IFC Campus (décision du 07/12/2026) : intégrer App IFC sous la forme d'un module « Rentrée », avec la Grille de l'Horaire comme seul outil d'encodage. Plan : `%USERPROFILE%\Citadelle\Travaux\ifc-campus\PLAN-Rentree.md`.
- Vitrine construite dans la 1.3.0 (voir plus haut). À installer avec l'accord du Directeur, puis essayer sur le site : arrivée sans session, avec Outlook ouvert (aucun écran Microsoft attendu), sur téléphone, « Sortir » puis reconnexion. La maquette de l'accueil intérieur en « une » (`IFC Campus - accueil (maquette).html`) n'a pas été retenue pour l'instant : l'accueil intérieur reste celui de la 1.2.0.
- 1.2.0 installée sur le site : vérifier que l'ancienne extension IFC Évaluations est désactivée, la connexion Microsoft, que chaque prof ne voit que ses données, l'appel des Présences sur téléphone, et une publication de l'horaire.

## Plan détaillé

`%USERPROFILE%\Citadelle\Travaux\ifc-campus\PLAN-IFC-Campus.md`
