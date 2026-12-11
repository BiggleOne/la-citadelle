# Contexte - Suivi des élèves

## Demande (17/11/2026)

Le Directeur veut, pour chaque étudiant, un parcours sur le modèle de la cartographie des formations (plan de métro) : une ligne par section suivie, les UE réussies en vert, les UE ratées en rouge, les UE jamais présentées mais encore à faire dans une autre couleur. Il faut tout l'historique (toutes les bases annuelles de Gips) et pouvoir intégrer la base de chaque nouvelle année. Première étape : une seule étudiante, EDIJA DJEYE NGONDO (n° de première inscription 25-00571). Extension à tous les étudiants après validation.

## Décisions

- 17/11/2026 : dossier `T:\Ecole_IFC\04. Suivi des élèves` (numérotation du dossier Ecole_IFC). Grille officielle copiée depuis la cartographie pour que la page fonctionne aussi sans accès au dossier Direction.
- 17/11/2026 : en plus des trois couleurs demandées, le bleu (en cours ou à venir) et le gris (UE au choix non retenue), sinon l'année en cours serait illisible.
- 17/11/2026 : une UE suivie dans une autre version du dossier pédagogique (même racine de code) compte pour la section, avec un point d'attention « équivalence à confirmer ».

- 18/11/2026 : passage au design v2 fourni par le Directeur (maquette Claude Design). Repris : en-tête, identité avec ligne principale, cartes Progression / En ce moment / Prochaines étapes, points à vérifier par niveau (À corriger, À vérifier, Info), état « réinscrite après échec », UE jamais inscrite en gris pointillé, badge « CETTE ANNÉE », autres lignes en mini-ligne, récap par année scolaire, fiche UE, vue verticale sur écran étroit. Abandonnés par rapport à la v1 : onglet Chronologie (remplacé par le récap), mode sombre, couleur ambre « à faire ». Non repris de la maquette : intitulés abrégés, grille fixe du plan. « En ce moment » liste toutes les inscriptions de l'année, pas seulement la ligne principale. v1 archivée dans `_archives/2026-11-18_design-v2`.
- 18/11/2026, contrôle de la v2 : Technicien de bureau 8 / 19 (8 réussies, 4 réinscrites après échec, 2 inscrites cette année, 5 jamais inscrites). Récap : 7 / 19 UE de section fin 2025-26 (400 périodes réussies), 8 / 19 en 2026-27. Test Edge : aucune erreur JavaScript, aucun appel externe hors polices, pas de débordement sur mobile, Échap et Ctrl K fonctionnels.

- 18/11/2026 : passage à tous les étudiants. Décision du Directeur : l'outil sert au secrétariat ; 5 dernières années dans l'appli ; plus ancien sur demande, classé « Archives ». Données découpées par base (`Donnees/data/bases`), relues seulement si la base a changé (taille et date mémorisées dans `etat.json`).
- 18/11/2026, première extraction : 5 bases (2022-2023 à 2026-2027) en 58 s, environ 6,4 Mo. 2 815 personnes : 491 inscrites en 2026-2027, 2 324 anciennes. Liste chargée en environ 2 s depuis T:. Fiche de l'étudiante test identique au prototype (8 / 19). 30 fiches ouvertes au hasard sans erreur.
- 18/11/2026, test de la recherche d'archives sur une copie du projet (pas dans l'appli réelle) : 18 anciennes bases fouillées en 65 s, une personne de 2010-2012 retrouvée par son n°, affichée « Archives » avec son plan de ligne. Les 4 bases de 2000 à 2004 restent illisibles.

- 18/11/2026, demande du Directeur : statuts exacts (inscrit ou pas, réussi ou raté) et date d'entrée dans chaque section. Contrôle sur les 2 815 étudiants, puis révision des règles (voir INSTRUCTIONS.md). Effet mesuré par rapport à la version précédente :
  - 52 personnes ont une fiche dans la base 2026-2027 sans aucune inscription à une UE : avant « Ancien · dernière inscription en 2026-27 », maintenant « fiche 2026-27 sans inscription à une UE » ;
  - 13 inscrits de 2026-2027 ont quitté toutes leurs UE : étiquette « a quitté toutes ses UE » ;
  - 24 inscriptions sans aucun résultat : « résultat non encodé » au lieu de « en échec » ;
  - 16 inscriptions contredites par l'historique (ex. Ab dans l'inscription, S 65 % dans l'historique, même groupe) : « à vérifier » au lieu de « réussie » ;
  - 2 UE passent de réussie à abandon : code Ab avec la case « Réussite » cochée dans l'historique ;
  - 28 sorties sans code Ab signalées. Étudiante test inchangée (8 / 19).
  - Champs Gips vérifiés et non utiles ici : `T Inscription.Statut` vaut « DE » partout, `T Inscription Section` est vide, `StatutFinFormation_ID` vide.

## État au 17/11/2026 (prototype)

- Extraction testée sur les 27 bases `ec*.mdb` de W:. 23 lues (2004-2005 à 2026-2027). Les 4 plus anciennes (ec002001 à ec032004) ne s'ouvrent pas : ancien format ou tables liées à des fichiers `C:\GIPS2\...` absents. L'historique de ces années reste visible s'il a été repris dans `T Etudes antérieures` des bases suivantes.
- Étudiante test : présente seulement en 2025-2026 et 2026-2027. Page vérifiée : 12 UE réussies, 6 en cours ou à venir, 0 non réussie pas encore rattrapée, 5 à faire ; Technicien/Technicienne de bureau 8 / 19. Concordant avec la lecture manuelle des bases faite le même jour.
- Points d'attention détectés : réinscription à « Techniques d'accueil et organisation de bureau » déjà réussie (88 %) ; Courrier d'affaires et Dactylographie en version D2 alors que la section est en D3 ; deux UE réussies avec code de valorisation 94 sans inscription au cours.
- Test Edge : aucune erreur JavaScript, aucun appel externe hors polices, pas de défilement horizontal sur mobile.

## Points ouverts

- Sens exact des mentions F et S et du code de valorisation 94 : à confirmer avec le secrétariat.
- Équivalences D2 / D3 : à confirmer (tableaux de concordance des dossiers pédagogiques).
- Fréquence d'actualisation à fixer avec le secrétariat (par exemple chaque matin). Une base inchangée n'est pas relue.
- Les anciens ajoutés depuis les archives ne sont jamais retirés automatiquement : à revoir si leur nombre grossit.

## Contrôles du 19/11/2026
- Navigation clavier corrigée : Tab et Maj+Tab restent dans le panneau ouvert ; fermeture de la recherche avec retour du focus. Tests Edge réussis.
- Actualisation : le script enregistre les échecs de lecture par base. Le pied de page distingue bilan complet, partiel ou ancien bilan indisponible, et affiche la date réelle d'extraction par année. Les anciennes données restent conservées en cas d'échec.
- Affichage vérifié sur cinq scénarios fictifs ; syntaxe PowerShell contrôlée. Aucune extraction Gips réelle lancée pendant cette correction. Une indisponibilité globale est maintenant enregistrée dans data/actualisation.js et signalée après rechargement. Test sur copie avec source absente : bilan produit et données conservées.

## Tests métier du 19/11/2026
- Test reproductible : node Donnees/tests/metier.cjs. Fonctions extraites du HTML, données entièrement fictives, aucun accès Gips.
- 13 cas conformes sur 19 ; 6 écarts confirmés par rapport aux consignes : refus en seconde session ignoré après réussite en première ; refus non délibéré pris en compte ; Ab historique avec case réussite validé ; contradiction inscription/historique validée ; résultat absent classé en échec ; sortie future classée abandon.
- Les contrôles navigateur précédents ne validaient pas ces règles métier. Les affirmations historiques de conformité ne décrivent donc pas entièrement le code actuel.
- Calculs non modifiés à cette étape. Corriger ces écarts et mesurer leur incidence avant utilisation pour une décision individuelle.

## Correction des règles métier du 19/11/2026
- Les six écarts relevés précédemment sont corrigés dans le HTML. Les 19 tests fictifs de Donnees/tests/metier.cjs passent.
- État incertain intégré aux compteurs, stations et récapitulatifs ; contradictions, codes inconnus et abandons sans code signalés dans les points à vérifier.
- Comparaison avec l'archive 2026-11-19_regles_metier_134731 : 50 tentatives changent de résultat dans 43 dossiers. Refus vers vérification : 8 ; abandon vers vérification : 17 ; réussite vers vérification : 16 ; réussite vers abandon : 3 ; abandon vers refus : 6. Cette mesure ne compte pas les simples changements de représentation des résultats absents.
- Dossier de référence inchangé à 8/19. Tests Edge : 30 dossiers ouverts sans erreur JavaScript ; dossier incertain sans NaN ni débordement mobile. Aucune modification des bases Gips ni des extractions.

## Filtre des anomalies du 19/11/2026
- Filtre Dossiers à vérifier installé : 309 dossiers sur les données actuelles, toutes années confondues. Les simples informations sont exclues ; seuls les niveaux à corriger et à vérifier comptent.
- Chaque carte affiche le nombre de points. Ouvrir un dossier depuis ce filtre déplie les alertes ; revenir conserve le filtre et la recherche.
- Tests Edge ciblés réussis : compteur, contenu, recherche vide, ouverture, retour et mobile. 19 tests métier réussis.

## Coordonnées et diplômes, 19/11/2026
- Demande explicite : nom, prénom, téléphone, courriels privé et école, adresse postale, diplômes. Extraction élargie uniquement à ces champs ; aucun mot de passe ou renseignement social ajouté.
- Sources confirmées : GSMEtud, TélEtud, Internet (courriel privé), EmailEcole, AdrRue/AdrNum/AdrBoite/AdrN°Bte/CP/Loc, Diplôme de T Etudiants. La fiche de l'année la plus récente fait foi, champs vides non complétés silencieusement par d'anciennes coordonnées.
- Le champ Diplôme contient aussi des tests d'admission : affiché comme diplôme ou titre déclaré à l'entrée, sans certification. La case Diplôme de T Inscription est vide sur les cinq bases : aucun diplôme IFC confirmé par ce champ. Le code TitreDelivre seul n'est pas une preuve d'obtention.
- Cinq bases actualisées en lecture seule. Sur 2815 personnes : 2599 GSM, 2560 courriels privés, 461 scolaires, 2796 rues, 647 titres d'entrée renseignés. Le compteur de dossiers à vérifier vaut désormais 293 après relecture des sources.
- Tests : 19 cas métier conformes ; fiche administrative responsive sans erreur JavaScript. Sources et versions précédentes sauvegardées dans _archives/2026-11-19_administration_162411.

## Corrections visuelles du handoff, 19/11/2026
- En-tete centre sur 1280 px ; recherche et impression visibles. Identite alignee en bas, gap 16 px, badge sans retour a la ligne.
- Carte administrative apres syntheses et alertes, avant le plan : bouton Afficher/Masquer, fermee par defaut, grille responsive.
- Chrome : controles de 320 a 1440 px sans debordement. Edge : 30 dossiers sans erreur JavaScript. Donnees et regles metier inchangees.

## Relecture des parcours livree le 19/11/2026
- Reference : Srifi Ilham, TB 13/19. Les donnees reconnaissent cinq parcours principaux selon les regles existantes, et non trois ; aucune section masquee arbitrairement.
- Noms courts, plans sans bulles ET ni troncs communs, options compactes, epreuve integree avec libelle dessous, legende unique, sections secondaires repliees. Les voies peuvent se croiser ; une separation visuelle distingue ces croisements des jonctions.
- Recap par section, tri par etat, dix pastilles puis depliage ; interruptions 2023-24 et 2024-25 visibles. Pied de page avec bouton des dates et bilan simplifie, erreurs conservees.
- Controle Chrome 1280/1440 et mobile, 30 dossiers de preview sans erreur ; 19 tests metier reussis. Donnees Gips inchangees. Archive : 2026-11-19_relecture_parcours_203836.

## Retour aux schemas precedents, 19/11/2026
A la demande explicite de l utilisateur, le moteur de trace et les plans anterieurs a la relecture sont retablis : voies orthogonales, jonctions et groupes au choix visibles comme auparavant. Cette decision remplace les consignes de refonte du trace de la relecture. Les autres ameliorations restent conservees. Tests : 19 cas metier et 30 dossiers navigateur sans erreur.

## Etat valide au 20/11/2026

L'utilisateur a valide les plans harmonises. La version est installee dans Suivi des eleves.html : cadres communs, taille de texte et de stations uniforme, espacements internes compactes et aucun zoom automatique. Educateur et Auxiliaire sont horizontaux sur grand ecran. Les traces historiques restent conserves. Agrandir le plan ouvre une vue dediee.

Verification de l'essai : les trois plans controles (Technicien de bureau, Educateur et Auxiliaire) tiennent en largeur a 1280 px, avec des textes de 13 px. Ouverture et fermeture de la vue dediee controlees. Apres installation : 30 dossiers ouverts sans erreur JavaScript ; aucun debordement horizontal de la liste mobile. Ces controles ne constituent pas une verification exhaustive de tous les parcours.

Version precedente et documents conserves dans _archives/2026-11-20_plans_harmonises_130214. Captures du controle final dans le dossier voisin _audit_suivi_2026-11-20_harmonisation. Les donnees Gips et les regles metier n'ont pas ete modifiees par cette livraison.
