# Instructions - Suivi des élèves

## Objet

Montrer en un clic l'état des lieux d'un étudiant à l'IFC : ce qu'il a réussi, raté, ce qu'il suit et ce qu'il lui reste à faire, sous forme de plan de métro par section (même univers que la cartographie des formations).

## Sources (lecture seule)

- **Gips** : toutes les bases annuelles `W:\ecAAAAAA.mdb` (dossier dans `Donnees/scripts/source.txt`). Jamais d'écriture, jamais de requête d'action. Chaque base est copiée dans un dossier temporaire, lue en `Mode=Read`, puis la copie est supprimée.
- Ne pas toucher aux fichiers `Copie_*`, `Sauvegarde*`, `*_Backup_*` ni à `W:\Backup\`.
- **Grille officielle** : cartographie des formations (`Ecole_IFC_Direction\06 - Cartographie formations`), copiée dans `Donnees/carto` par `synchro_carto.py`. Ne pas modifier ces copies à la main.

## Règles de données

- Une base par année. `Id_Etud` est du texte (`'26-00116'`, guillemets en SQL) et change chaque année. `NoInit` (n° de première inscription) relie les années. Si `NoInit` manque, on rapproche par nom + date de naissance et on le signale.
- Résultats : `T Inscription` (1re et 2e session, délibéré), `T Points Acquis` (acquis / non acquis), `T Etudes antérieures` (historique repris d'année en année, valorisations, autres établissements).
- Codes Gips : F, S, D, GD, LPGD = réussite avec mention ; Aj = ajournée ; R = refus ; Ab = abandon. Ne pas inventer le sens exact des mentions.
- Règles de résultat (révision du 18/11/2026, ne rien affirmer que Gips ne dit pas) :
  - la session qui décide est la 2e si elle porte un code, sinon la 1re ; une session non délibérée ne compte pas ;
  - l'inscription de l'année fait foi ; l'historique (`T Etudes antérieures`) ne sert que si l'inscription n'a aucun code ; la case « Réussite » de l'historique ne sert que s'il n'y a aucun code (elle est parfois cochée sur un Ab) ;
  - inscription et historique contradictoires : ni réussite ni échec, état « à vérifier » + point À vérifier. Exception : un « Aj » dans l'historique est une copie faite avant la 2e session, pas une contradiction ;
  - inscrit(e) sans aucun résultat encodé (année passée) : état « résultat non encodé » (ambre, ?), jamais « en échec » ;
  - date de sortie passée ou motif d'abandon sans code : abandon, signalé « sans code Ab » ;
  - code inconnu (ex. « 66 » tapé dans la case) : ignoré et signalé, la case « Réussite » décide ;
  - « inscrit(e) cette année » = au moins une inscription à une UE dans la base de l'année ; une fiche Gips seule n'est pas une inscription.
- Entrée dans une section : date de début du groupe de la première UE de la section suivie (sinon date d'inscription, sinon l'année seule pour l'historique d'avant les 5 bases). Une inscription quittée avant le début du cours ne compte pas. Gips n'a pas de date d'inscription en section (`T Inscription Section` est vide).
- Lien Gips vers grille : `T Classes.Form-Cl` > `T Bibli Form.Code-BF` = code officiel de l'UE. Même code = exact ; même racine (9 premiers caractères) dans une autre version du dossier = « version », toujours signalée « équivalence à confirmer » ; dossiers de langue génériques `73XX` = « langue ».
- Une nouvelle année : rien à changer, le script prend tous les fichiers `ec` + 6 chiffres.
- Données personnelles : rien ne sort du réseau de l'école. Pas de publication en ligne. Extraction limitée à : nom, prénom, date de naissance, n° de fiche, inscriptions et résultats. Jamais de numéro national, de compte bancaire, de mot de passe ni de donnée sociale ou médicale.

## Affichage

- Référence visuelle : design v2 (`Donnees/docs/design-v2/README.md`, maquette Claude Design du 18/11/2026). Couleurs, typographies et règles d'état en viennent.
- États d'une UE : réussie (vert `#0B8A6B`, ✓), en échec (orange-rouge `#D9480F`, ✕), inscrite cette année (bleu `#1F6FB2`, ●), réinscrite après échec (rouge cerclé de bleu, ↻), résultat non encodé ou contradictoire (blanc cerclé d'ambre `#C27A00`, ?), jamais inscrite (blanc, pointillé gris ; « accessible » ou « bloquée » en texte seulement), au choix non retenue (estompée). Toujours un glyphe et un texte, jamais la couleur seule.
- Une section est un parcours principal si l'étudiant y a suivi au moins 3 UE, ou au moins 2 UE et la moitié de la section, ou toute la section. Les autres lignes touchées : carte avec mini-ligne.
- Le plan garde le moteur de tracé de la cartographie (aucune voie sur un texte, aucune voie superposée), pas la grille fixe colonnes/lignes de la maquette, trop petite pour 23 UE. Voie verte si le prérequis est réussi, grise sinon. En dessous de 1040 px de large : ligne verticale.
- Intitulés exacts partout, y compris dans « Prochaines étapes » et le récap (la maquette abrégeait : refusé). Pour un dossier de langue générique, l'intitulé Gips de la langue suivie.
- Pas de tiret long dans les textes (la maquette utilisait « — » pour une session vide : remplacé par « - »).

## Périmètre (décision du 18/11/2026)

- Utilisateurs : le **secrétariat** (et la direction). D'où l'emplacement dans `T:\Ecole_IFC`.
- Dans l'appli directement : tous les étudiants des **5 dernières bases annuelles** (fenêtre glissante, `-Annees 5`). Statuts : « actuel » (inscrit dans la base de l'année en cours), « ancien » (5 ans), « archives ».
- Plus ancien que 5 ans : seulement sur demande, avec `Rechercher un ancien étudiant.bat`. La personne trouvée est ajoutée dans `Donnees/data/archives` et classée « Archives ». Ne pas charger les anciennes bases en masse.
- Tester la recherche d'archives sur une copie du projet (dossier temporaire), pas dans l'appli réelle, pour ne pas y ajouter quelqu'un sans demande.

## Travail

- Tester après chaque modification : `node Donnees/tests/page.cjs "<dossier du projet>" "<dossier des captures>"` (captures hors du dossier projet).
- Fermer la page dans Edge avant de remplacer le HTML (fichier verrouillé).

## Extension demandee le 19/11/2026
Coordonnees autorisees : GSM, telephone, courriel prive et scolaire, adresse postale ; diplome ou titre declare a l entree, indicateur de diplome et code de titre dans les inscriptions. Ne pas extraire les mots de passe ni les autres donnees sensibles exclues. Afficher la provenance ; ne pas certifier un diplome sur la seule base du code TitreDelivre.

## Relecture des parcours du 19/11/2026
Les noms courts demandes remplacent la consigne precedente des intitules complets partout. Les voies sont directes, sans jonction ET ; les croisements sont visuellement separes. Le lien unique de l epreuve integree est un repere, accompagne de Toutes les UE requises et du nombre manquant. Les options non suivies et sections secondaires sont repliables.

## Retour aux schemas precedents, 19/11/2026
A la demande explicite de l utilisateur, le moteur de trace et les plans anterieurs a la relecture sont retablis : voies orthogonales, jonctions et groupes au choix visibles comme auparavant. Cette decision remplace les consignes de refonte du trace de la relecture. Les autres ameliorations restent conservees. Tests : 19 cas metier et 30 dossiers navigateur sans erreur.

## Affichage des plans : regles en vigueur

- Utiliser un cadre commun dans le conteneur de 1280 px maximum pour toutes les sections.
- Garder la meme taille de texte et de stations, sans zoom automatique ni cadre elargi selon la section.
- Compacter les espacements internes en conservant les traces orthogonaux, jonctions et groupes au choix du moteur historique.
- Sur grand ecran, Educateur et Auxiliaire de l'enfance se lisent de gauche a droite. Sous 1040 px, conserver la presentation verticale adaptee.
- Le bouton Agrandir le plan ouvre une vue dediee, fermable avec Echap.
