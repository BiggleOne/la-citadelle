# IFC Évaluations 1.6.20

## Installer la mise à jour

Dans WordPress, ouvrir **Extensions › Ajouter une extension › Téléverser une extension**.
Choisir [ifc-evaluations-1.6.20.zip](exports/ifc-evaluations-1.6.20.zip), puis remplacer l’extension en place.
Le site utilise HTTPS, WordPress 6.5 ou supérieur et PHP 8.1 ou supérieur. Garder une sauvegarde WordPress et le ZIP précédent ([1.6.6](exports/ifc-evaluations-1.6.6.zip), installée le 30 novembre 2026 ; la [1.4.1](exports/ifc-evaluations-1.4.1.zip) reste disponible) avant la mise à jour.

Juste après l’installation, ouvrir une fois **IFC Évaluations** dans l’administration : l’extension ajoute alors la table des décisions (schéma 4). Tant que ce n’est pas fait, l’espace enseignant reste fermé. Les fiches et grilles existantes sont conservées.

La 1.6.20 regroupe (les vingt et un derniers points sont la refonte ; ce qui précède est arrivé avec les versions 1.5) :

- l’encodage par tous les enseignants actifs d’un cours, titulaire ou remplaçant ;
- les polices de l’interface embarquées ;
- les titres de l’espace enseignant lus dans la grille de chaque UE ;
- le Conseil des études depuis T: : décision, seconde session, réouverture des fiches ;
- l’accueil enseignant (« Mes groupes »), précédent / suivant, « Valider et passer au suivant » et une copie de secours de la saisie ;
- la clé Direction acceptée pour publier les grilles, et l’avancement de tous les groupes pour l’onglet Suivi de la page sur T: ;
- la pondération des critères de maîtrise reprise de la grille (par exemple /20, /10, /20), contrôlée à la publication et à la saisie des points ;
- le poids de chaque cours dans la moyenne de maîtrise, proportionnel à ses périodes plus son autonomie (1.4.1). Sans réinstallation, le site garde la moyenne simple : la cote proposée sur T: et celle affichée en ligne diffèrent alors ;
- la feuille individuelle en A4 paysage, le bouton **Imprimer toutes les grilles** dans la vue direction, et la règle du NA : un critère non acquis retire la maîtrise de la fiche enseignant et toute note de la feuille, qui n’affiche que le résultat proposé (1.4.2) ;
- la saisie des fiches par la direction depuis T: (**Suivi et Conseil › Saisir les fiches**), pour tous les cours d’une UE, avec la clé Direction ; la fiche porte la mention « Encodée par la direction » (1.4.3) ;
- élèves et enseignants par ordre alphabétique (nom de famille, puis prénom), l’en-tête de la feuille avec le logo et les informations de l’école, et la décision du Conseil à la place de la proposition une fois prise (1.4.4) ;
- la grille d’un étudiant sur une seule page A4 paysage : tableau à gauche, bilan à droite, réduction automatique si la grille est encore trop longue (1.4.5) ;
- un cours sans critère dans la grille ne note pas et n’attend pas de fiche : le temps de stage ou de travail de l’étudiant (Stage étudiant, Etudiant), sans enseignant dans GIPS, ne bloque plus la cote des stages et épreuves intégrées (1.4.6) ;
- à l’impression, une feuille trop longue passe sur plusieurs pages lisibles au lieu d’être réduite jusqu’à 55 % (1.4.7) ;
- un espace enseignant simplifié : bouton « Continuer », fiches à faire en tête, deux boutons Acquis / Non acquis, justification seulement pour un non acquis, points en un clic, un seul bouton « Valider et suivant », brouillon enregistré tout seul, aide intégrée ; l’enseignant modifie lui-même une fiche validée tant que la direction n’a pas clôturé l’encodage du groupe (Suivi et Conseil sur T:) (1.5.0). Fiche pratique à envoyer aux enseignants : `docs/Guide enseignant - encoder les evaluations.html`.
- une connexion Microsoft plus robuste : un essai interrompu (fenêtre restée sur « Connexion en cours… ») ne bloque plus l’essai suivant, la fenêtre s’ouvre sans attendre le site, le message dit la vraie cause (fenêtre bloquée, fermée, détachée) et le bouton permet de recommencer après 20 secondes (1.5.1) ;
- le **compte d’essai de la direction** (Réglages sur T:) : une adresse Microsoft choisie par la direction ouvre, après la connexion Microsoft, l’espace d’un professeur de l’année publiée, en lecture seule, 7 jours au plus ; refusé pour l’adresse d’un professeur qui se connecte déjà ; « Arrêter l’essai » le coupe tout de suite (1.5.2) ;
- la connexion Microsoft à nouveau possible : le site refuse désormais (page 404) tout envoi anonyme vers `wp-admin` sans page d’origine ; la page de connexion indique maintenant son origine au site seulement, et affiche la vraie cause si le site refuse encore (1.5.3) ;
- « Mes groupes » toujours affiché pour l’enseignant, même quand le groupe ouvert n’a pas encore de grille ; chaque groupe dans sa propre carte, les groupes rangés par **promotion GIPS** (TB1, TB2, AUXIBF, AUXI4…, en colonnes sur ordinateur), une UE commune à deux promotions dans son propre bloc ; la promotion apparaît aussi dans le Répertoire sur T: (1.5.4). **Après l’installation, republier l’année** depuis Année et comptes : c’est la publication qui envoie les promotions au site.
- les **promotions de l’école réglées par la direction** sur T: (Année et comptes › Promotions de l’école : codes GIPS corrigés ou regroupés, ordre de l’école, promotion choisie pour un groupe) ; le site reçoit les promotions finales et leur ordre à la publication de l’année et range « Mes groupes » et la liste des groupes de la vue direction dans cet ordre. Sur T:, Suivi et Conseil se classe par promotion, avec un filtre et une ligne de bilan par promotion (1.5.5) ;
- la **refonte « système pragmatique »** (1.6.0) : nouveau style commun (`tokens.css` : bouton principal noir, couleurs réservées aux statuts, surfaces plates) ; page enseignant sur ordinateur en **grille du groupe avec panneau** (A / NA au clic ou au clavier, jusqu’à 25 critères et 7 degrés en 1366 px), fiche par acquis sur téléphone ; bandeau rouge « Non enregistré » avec Réessayer et reconnexion si la session a expiré ; **règle de décision du Conseil contrôlée par le site** (Réussite si tous les acquis sont atteints et la maîtrise connue, Ajournement s’il y a un acquis non atteint en première session, Refus quand toutes les fiches sont validées). Aucune republication de l’année n’est nécessaire. Envoyer aux enseignants la nouvelle fiche pratique `docs/Guide enseignant - encoder les evaluations.html`.
- en « Voir comme un professeur » et avec le compte d’essai, un bandeau explique que la vue est en lecture seule et où encoder ; la grille du groupe ne prend que sa largeur utile (la colonne des noms ne s’étire plus quand le cours a peu de critères) (1.6.1) ;
- grille du groupe : avec peu de critères, les colonnes se partagent la place et l’en-tête montre le texte du critère ; en lecture seule, une case vide garde un bord léger ; le matricule ne se coupe plus (1.6.2) ;
- « Mes groupes » repliable (le navigateur s’en souvient) ; sans promotion, les groupes se répartissent sur plusieurs colonnes au lieu d’une seule (1.6.3) ;
- **essai d’encodage** en « Voir comme un professeur » et avec le compte d’essai : la direction encode à l’écran comme le professeur (cases, justifications, points, validation) pour vérifier, avec un bandeau « Essai : rien n’est enregistré » ; rien ne part au site ni ne reste dans le navigateur, et le site continue de refuser toute écriture dans ces vues (1.6.4) ;
- écran d’encodage compact, qui tient sur un portable à 100 % sans faire défiler la page : « Mes groupes » et l’aide repliés par défaut (le choix de chacun est gardé), aide dans la barre d’outils, titre sur une ligne, liste des groupes masquée pour l’enseignant (doublon de « Mes groupes »), grille et panneau à la hauteur de la fenêtre avec leur propre défilement ; la page ne saute plus vers le bas à l’ouverture (1.6.5) ;
- un seul défilement, celui de la page (demande du directeur) : la barre d’outils et le libellé du critère restent collés en haut, avec un menu « Groupe » pour changer de groupe une fois « Mes groupes » dépassé (toujours visible et sans blocs depuis la 1.6.14) ; en-têtes des colonnes et panneau collés juste dessous ; « Mes groupes » de nouveau ouvert par défaut (1.6.6) ;
- barre collée fine (environ 90 px avec le libellé du critère) : l’aide « Comment ça marche » repasse au-dessus de la grille et défile avec le haut de la page (1.6.7) ;
- points de maîtrise : plus de valeurs proposées (0 · 3 · 6,5 · 9,5 · 12,5) ; sur ordinateur, un champ par degré et Entrée passe au suivant ; sur téléphone, une jauge au demi-point, « Pas encore noté » tant qu’elle n’a pas bougé (1.6.8) ;
- sur téléphone, barre d’icônes en bas comme une app : Groupes, Étudiants, Suivant (avec le nombre restant ; devenu Encoder, un écran par bouton, en 1.6.11), Aide ; « Valider et suivant » juste au-dessus ; rien ne change sur ordinateur (1.6.9) ;
- sur téléphone, la page ne se décale plus à gauche ou à droite, et la jauge des points capte seule le glissement du doigt (1.6.10) ;
- sur téléphone, un vrai écran par bouton du bas : Groupes (les groupes seuls), Étudiants (la liste du groupe), Encoder (la fiche en cours ou la prochaine à faire), Aide (« Comment ça marche ») (1.6.11) ;
- « Mes groupes » des enseignants rangé par section (famille de la Cartographie), puis par promotion ; la section de chaque promotion se règle sur T: (Année et comptes, Promotions) et part au site à la publication de l’année : **republier l’année après l’installation** (1.6.12) ;
- dans « Mes groupes », chaque groupe est un bloc séparé (bord fin, écart entre les blocs), le groupe ouvert encadré en noir (1.6.13) ;
- sur ordinateur, plus de blocs « Mes groupes » au-dessus de la grille : le menu « Groupe » de la barre suffit, toujours visible, rangé par section puis promotion ; choisir un groupe descend directement à l’encodage (1.6.14) ;
- plus de blocs « Mes groupes » non plus quand le groupe n’a pas de grille, ni sur la liste en largeur moyenne : le menu « UE et groupe » suffit ; seul l’onglet Groupes du téléphone garde les blocs (1.6.15) ;
- sur téléphone, l’UE ouverte reste affichée en haut de l’écran pendant le défilement (Étudiants et Encoder, avec l’étudiant en cours) ; la toucher ouvre Groupes (1.6.16) ;
- **Remettre à zéro** un groupe depuis Suivi et Conseil sur T: (confirmation en recopiant le code du groupe) : toutes ses fiches et décisions sont effacées sur le site, sans copie, l’encodage est rouvert et le groupe prend la dernière grille publiée (1.6.17) ;
- la feuille individuelle imprimée indique la bonne session (elle affichait toujours « Session 1 ») (1.6.18) ;
- seconde session : seuls les cours qui portent un critère d’un acquis à représenter se réévaluent ; les autres gardent toute leur fiche de première session, points de maîtrise compris ; saisie de la direction : « Valider et cours suivant » (même étudiant) ; « Tout en Acquis » et « Tout en Non acquis » ; « Imprimer toutes les grilles » imprime bien toutes les feuilles du premier coup ; une feuille par session, selon la session affichée sur T: (1.6.19) ;
- feuille de seconde session sur une page, comme en première (origine de chaque acquis indiquée une seule fois) ; décision du Conseil en gras (1.6.20).

Après l’installation, republier l’année depuis la page sur T: (**Année et comptes**) : la comparaison signalera tous les groupes comme modifiés, parce que chaque cours indique maintenant ses remplaçants.

Avant de construire un nouveau ZIP, lancer `node Donnees/tests/wordpress.cjs` depuis la racine : il rejoue les scénarios dans un WordPress jetable, avec des identités fictives.

## Premier réglage de la page sur T:

1. Dans WordPress, ouvrir **IFC Évaluations › Créer la clé Direction** et copier la clé.
2. Sur T:, double-cliquer sur **Ouvrir IFC Évaluations**. Dans **Réglages**, coller la clé puis **Enregistrer et tester**. Le navigateur la retient.
3. Toujours dans **Réglages**, **Choisir le dossier sur T:** et désigner `05. Evaluation IFC`. Aux ouvertures suivantes, un bouton **Autoriser l’accès à T:** suffit.

## Ouvrir une année

1. Ouvrir la page par le raccourci : l’extrait GIPS est relu à chaque fois.
2. Onglet **Année et comptes** : la page compare l’extrait au site. Vérifier l’année et les effectifs, puis **Publier l’année sur le site**.
3. Pour changer de base ou d’année, utiliser **Changer la base GIPS** dans `Donnees/GIPS`.

Le script lit la base Access en lecture seule. La lecture nécessite Java 8 et Python.
Les révisions d’évaluation restent liées au groupe et à l’année.

## Ouvrir l’accès des enseignants

La page [Évaluation IFC](https://ifc.ixelles.be/evaluation-ifc/) utilise la connexion Microsoft d’Horaire.
Quand un enseignant se connecte pour la première fois, Évaluations compare l’adresse présentée par Microsoft aux adresses professionnelles GIPS.
Sur T:, onglet **Année et comptes**, vérifier les demandes, les cocher, puis **Publier les validations**. L’accueil signale les demandes en attente.
À la connexion suivante, l’enseignant retrouve les groupes, cours et étudiants issus de ses attributions GIPS.

Le rapprochement exige une adresse unique. Si l’adresse est absente ou partagée, le secrétariat corrige la fiche GIPS ; la correction est reprise à la prochaine ouverture, puis l’année se republie. La liste des enseignants sans adresse école est dans **Année et comptes › À corriger dans GIPS**.

## Publier les grilles

Onglet **Grilles des UE** : choisir l’UE, vérifier les acquis et les critères, **Enregistrer sur T:**, puis **Publier pour les enseignants** dans **Relire et publier**. La publication utilise la clé Direction des Réglages ; l’ancienne clé des grilles reste acceptée par le site mais n’est plus nécessaire.
L’encodage s’ouvre pour un groupe quand sa grille contient les cours attendus. Seules les attributions qui couvrent la période du groupe sont retenues. Quand un cours a plusieurs enseignants actifs, titulaire ou remplaçant, chacun peut encoder la fiche du cours et chaque révision garde son auteur. Un cours sans enseignant reste en lecture seule ; la page le signale dans **À corriger dans GIPS**.
Les groupes ayant déjà des fiches conservent leur version de grille.

## Suivi et Conseil des études

1. Onglet **Suivi et Conseil** : le tableau donne, pour chaque groupe publié, les fiches validées, les brouillons, les décisions et l’état de la grille. Les filtres isolent les groupes terminés, ceux qui attendent une décision ou ceux sans grille.
2. **Ouvrir** un groupe affiche, pour chaque étudiant, les fiches validées, les acquis, le seuil et la cote proposée. **Ouvrir** un étudiant affiche le détail.
3. Choisir la décision. Une réussite demande la cote retenue (50 à 100). Un ajournement ou un refus demande une motivation. Un ajournement précise les acquis à représenter : ils sont cochés d’office quand ils ne sont pas maîtrisés.
4. **Enregistrer la décision**. Chaque modification ajoute une révision ; la précédente reste dans l’historique.
5. **Imprimer le procès-verbal** : une page A4 paysage avec, par étudiant, les acquis, le seuil, la cote proposée, la décision, la cote retenue, les acquis à représenter et la motivation, puis les totaux et la place des signatures. Pour un PDF, choisir « Enregistrer au format PDF » dans la fenêtre d’impression. Le procès-verbal suit la session affichée.

**Motivations** : dans le menu **Imprimer**, « Motivations d’ajournement » (première session) et « Motivations de refus » ouvrent une page A4 par étudiant concerné, d’après les modèles de l’IFC (`sources/motivations/`) : en-tête de l’école, UE (avec « partie » et les cours concernés), date du Conseil, acquis non atteints repris de la grille, texte du Conseil ; pour un refus, section et codes officiels, base légale et voies de recours. Elles s’impriment en A4 portrait. Les pages se corrigent à l’écran, puis **Imprimer / PDF** (un seul PDF pour tout le groupe). Rien n’est enregistré : les corrections faites à l’écran ne sont pas gardées.

Après la décision, les fiches de la session sont verrouillées pour les enseignants. Pour une correction, **Rouvrir** la fiche du cours concerné : l’enseignant la corrige et la valide de nouveau, puis elle se verrouille à nouveau.

Un ajournement ouvre la seconde session de l’étudiant. Les enseignants y voient un onglet **Session 2** : ils réévaluent seulement les critères des acquis à représenter et notent de nouveau la maîtrise. Les autres acquis gardent l’évaluation de première session. En seconde session, la décision est une réussite ou un refus.

Pour revenir en arrière, conserver l’export des données et faire vérifier la sauvegarde par l’administrateur du site avant de restaurer le ZIP précédent.
