# Consignes : Application des horaires IFC

## Mise en service du 04/11/2026

- Installation effective : `T:\Ecole_IFC\02. Horaire\Prive` et `T:\Ecole_IFC\02. Horaire\Public`.
- Droits Windows existants conservés sur décision explicite de l'utilisateur ; ne pas les modifier automatiquement. Le code admin contrôle l'interface, pas l'accès direct aux fichiers.
- Les données de référence sont désormais dans `Prive` sur T:. Lors des mises à jour, remplacer seulement `index.html` dans les deux dossiers, jamais les données par celles de l'atelier.
- Entrée du staff : `horaire.html` à la racine de `02. Horaire`, redirection vers `Public/index.html`. Conserver cette organisation et les chemins relatifs.
- Encodage : ouvrir `Prive/index.html`, saisir le code admin, puis sélectionner les dossiers `Prive` et `Public` lorsque le navigateur les demande.

## Cible

- Application HTML seule, sans serveur, ouverte dans Edge ou Chrome.
- Emplacement en service : `T:\Ecole_IFC\02. Horaire` (accès réservé au staff).
- Un seul encodeur (l'éducateur). Tout le staff consulte en lecture seule.
- Validation : l'utilisateur seul.

## Organisation décidée (01/10/2026)

- Depuis le 20/11/2026, tout est dans `T:\Ecole_IFC\02. Horaire` : l'atelier (développement, tests) est dans `Donnees\`, les archives dans `_archives\`, à côté de `Prive`, `Public` et `horaire.html` (en service). Avant : `Documents\IFC\Application horaires`.
- Installation sur T: réalisée le 04/11/2026, avec deux dossiers :
  - dossier privé (utilisateur + encodeur) : version admin + données originales + sauvegardes ;
  - dossier public : version consultation + copie des données, mise à jour automatiquement à chaque enregistrement (copie allégée : sans journal, empreinte du mot de passe ni disponibilités des profs).
- Les noms `Prive` et `Public` désignent les usages ; les droits Windows existants sont conservés conformément à la décision du 04/11/2026.
- Après la mise en service : ne jamais recopier `donnees.js` de l'atelier vers T: ; les mises à jour ne remplacent que `index.html`.
- Avant chaque déploiement autorisé : sauvegarder les deux pages en service dans `_archives`, vérifier les copies et contrôler que les fichiers des horaires, des étudiants et le raccourci `horaire.html` sont inchangés. `_import/installer_nouvelle_da.py` réalise ces contrôles (archives dans `T:\Ecole_IFC\02. Horaire\_archives`).

## Règles de travail

- Construire et tester dans l'atelier (`Donnees\`), puis remplacer les pages de `Prive` et `Public` seulement après validation. Ne jamais travailler directement dans `Prive` ou `Public`.
- Ne jamais modifier les fichiers Excel sources : l'import les lit, sans les changer.
- Tester chaque écran dans Edge (captures) et l'impression (PDF) avant de livrer.
- Direction artistique « Calme » validée le 01/10 (remplace la palette Ixelles pour cette application) : barre latérale charbon, accent orange brique #C9572F, Inter + Instrument Serif (titres), mode sombre.
- Aucun tiret long (— –) dans l'interface ni dans les documents.
- Noms des profs jamais visibles sur la page publique du site ni sur les sorties destinées au public extérieur. Le dossier `Public` sur T: est réservé au staff et conserve les noms des profs.
- Rien n'est copié sur T: ni publié sans accord explicite de l'utilisateur.
- Après chaque changement de `app-nouvelle\index.html` (source unique depuis le 20/11/2026) : `controles-fichier`, `index-frise-stabilisation`, `version-reelle`, `dossiers-encodage`, `site-nouvelle-da` et la comparaison pixel (commandes dans `README.md`). Si une comparaison pixel diffère, capturer aussi la version d'avant avec les mêmes outils avant de conclure (un changement de navigateur décale quelques pixels).
- Chaque changement passe par un script rejouable dans `_import\` (`corrections-*.cjs`), après archivage des fichiers touchés.
- Avant d'installer sur T: : faire fermer la page Prive sur tous les postes (fichier verrouillé, l'installation échoue sinon) et demander l'accord du Directeur.
- Les anciens tests `lot1`, `lot2`, `repro-admin`, `grille`, `publier-profs`, `mobile`, `page-publique` visent l'ancienne application `app\` (ancienne DA).
- Grille de l'année (12/11/2026) : on reprend le fonctionnement de la maquette App IFC, pas ses couleurs. Elle reste réservée à l'admin et passe toujours par le moteur des conflits et l'enregistrement existants.
- Libellés clairs pour l'utilisateur : noms de cours plutôt que codes ; codes UE en petit.
- « 2ème session » n'est pas un prof (décision du 03/12/2026) : `profsListe()` pour toute liste de consultation, `profsNoms()` seulement pour les formulaires d'encodage (une séance qui le porte doit le garder sélectionné).
- Étudiants (`etudiants.js`) : consultables par tout le staff (décision du 02/10), dans les dossiers Prive et Public sur T: (réservés au staff) ; jamais sur le site internet. N° national visible en admin seulement. Pas de compte bancaire.

## Site internet IFC (règles du 12-14/10/2026)

- Pour le futur « Espace profs IFC », livrer un seul ZIP WordPress avec la page d'accueil et les modules Horaires et Évaluations. Garder leurs données et droits distincts. Prévoir l'ajout de modules sans modifier les deux premiers ; le troisième reste sans contenu et invisible.
- Partir de l'extension Horaires existante et préserver son identifiant WordPress, ses codes courts, ses adresses et la publication actuelle. Vérifier aussi que la page publique reste accessible sans connexion et sans noms d'enseignants. Tester sur un WordPress isolé avec des identités fictives avant toute demande de mise en service.
- Après chaque changement de l'application : `python _wordpress\construire_app_nouvelle.py` puis `node _tests/site-nouvelle-da.cjs`. Toute modification de `horaires-ifc.php` : augmenter `Version:` et refaire le .zip (chemins avec `/`, dossier `horaires-ifc/` à la racine). PHP non testable sur le PC : vérifier la page après téléversement.
- Page publique : aucun nom de prof, ni à l'écran ni dans les données. Toute donnée ajoutée passe par la liste blanche (`hifc_version_publique` dans l'extension, `version_publique` dans `preparer_enseignants.py`, à garder identiques) et par le contrôle des noms.
- Page des profs : ni absences ni élèves.
- Exception (décision du 01/12/2026) : sur les deux pages du site, un cours sans aucun prof disponible (absent sans remplaçant) est marqué « Prof absent », hachuré, comme en admin. Seule une marque `absent: true` par séance quitte T:, calculée à la publication, sans nom, motif ni dates d'absence. Un cours remplacé n'est pas marqué. Mise à jour du site par la publication manuelle habituelle.
- Page publique aux couleurs d'Ixelles ; l'appli et la page des profs gardent la direction « Calme ».
- Sur ordinateur, rien ne change pour l'encodeur ni le secrétariat : les adaptations téléphone restent sous 700 px.
- Rien n'est installé ni publié sur le site sans accord de l'utilisateur ; tester d'abord sur une page en brouillon.
- La clé de publication ne passe pas par la conversation : l'utilisateur la colle directement dans l'appli.
- Garder chaque envoi au site sous 100 Ko (pare-feu de l'hébergeur).
- Avant toute modification de `app-nouvelle\index.html`, de l'extension ou des scripts : copie dans `_archives\AAAA-MM-JJ_motif\` avec un `LISEZ-MOI.md`.

## Principes d'interface validés

- Planification : proposer le déplacement en Semaine et Toute l'année, avec une destination horaire explicite matin/après-midi/soir. Comparaison section/professeur côte à côte, avec défilement et choix du mois indépendants (correction demandée le 05/11/2026). L'année doit permettre de distinguer clairement les jours sans grandes cases occupant tout l'écran.
- Choix d'affichage : conserver les deux boutons « Une seule vue » et « Section + professeur » visibles ensemble. Indiquer la vue active par un fond foncé et une coche ; un clic sur cette vue ne doit pas la désactiver.
- Déplacement : mode encodage obligatoire, durée et affectations conservées, confirmation avant mutation et contrôle des conflits. Un lot doit être validé en entier, sans déplacer seulement les séances sans conflit.
- Pour les essais de déplacement, utiliser l'aperçu local en mémoire dans `output/preview-deplacements`. Déplacements installés sur T: le 05/11/2026 ; panneaux indépendants, année compacte et défilement pendant le déplacement installés le 06/11/2026 après validation.

- Menu permanent : Accueil · Sections · Profs · Locaux · Étudiants (pour tous), plus Attributions et Données en mode admin.
- Fiche d'un prof, d'une section, d'un local ou d'un étudiant : liste déroulante et flèches ‹ › pour passer au suivant sans revenir en arrière.
- Accueil : « Profs absents aujourd'hui » (noté par l'encodeur, avec remplaçant) et « Derniers changements » (pour que le secrétariat voie ce qui a changé).
- Bouton « + Encoder des cours » toujours visible ; ajout possible aussi en cliquant dans une case de grille.
- Barre de recherche unique (sections, profs, locaux, UE, étudiants).
- Un clic sur un cours, partout, ouvre la fiche du cours à droite.
- Tout est cliquable : prof, local, section, cours.
- Encodage guidé en 6 questions, conflits signalés en clair pendant la saisie.
- « Locaux » ouvre la vue de toute la semaine pour tous les locaux, imprimable sur une page A4 paysage.
- Impression : « Pour l'équipe » (avec profs) ou « Pour le public » (sans profs).
