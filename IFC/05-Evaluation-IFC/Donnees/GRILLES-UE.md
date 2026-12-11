# Grilles d’évaluation par UE

Le répertoire GIPS indique qui est inscrit et quels cours sont attribués à chaque enseignant. Pour ouvrir l’encodage d’une UE, la direction doit aussi disposer de sa grille validée.

Pour chaque UE, réunir :

1. Le numéro du dossier pédagogique, l’intitulé officiel et le code interne GIPS si disponible.
2. Les acquis d’apprentissage officiels, repris dans leur ordre.
3. Les critères opérationnels de chaque acquis et le cours qui évalue chaque critère. Identifier les éventuels cours contributeurs.
4. Les critères du degré de maîtrise et leur barème. Si la méthode varie par rapport à l’UE pilote, l’indiquer explicitement.
5. Un exemplaire vierge de la grille à remettre ou à imprimer, s’il existe.

La grille de l’UE 98 52 13 U 21 D1 fournie dans le cahier des charges est déjà structurée dans `data/referentiel.js`. Pour les autres UE, reprendre leurs propres critères. Avant l’ouverture, vérifier le rattachement des cours GIPS et conserver la version du référentiel utilisée pour les évaluations. Les fiches de travail et les décisions officielles suivent leurs circuits distincts.

## Modifier et publier depuis T:

1. Ouvrir la page [IFC Évaluations](../IFC%20Evaluations.html) par le raccourci **Ouvrir IFC Évaluations**, onglet **Grilles des UE**, dans Chrome ou Edge. Le tableau **Avancement par section** montre, pour les UE organisées cette année, les grilles publiées et les brouillons. Cliquer sur une section pour n’afficher qu’elle. La liste est regroupée par section, dans l’ordre de la Cartographie des formations. Une UE commune à plusieurs sections apparaît dans chacune. Rechercher l’UE par titre, code officiel, code GIPS ou cours.
2. Pour charger ou enregistrer les brouillons du projet, ouvrir **Dossier sur T: › Ouvrir les brouillons sur T:** et choisir **05. Evaluation IFC**. Les états affichés reflètent la bibliothèque locale chargée.
3. Ouvrir une UE. L’onglet **Cours et identité** reprend ses cours et les périodes par groupe. L’encadré **Dossier pédagogique** compare les cours GIPS aux cours du dossier. **Reprendre les intitulés officiels** recopie mot pour mot l’intitulé de l’UE et des cours reconnus. Pour un cours marqué **À rapprocher**, choisir son intitulé dans la liste du champ **Intitulé**. Les codes des cours restent ceux de GIPS, car ils relient la grille aux attributions. Chaque cours a ses **Périodes** et son **Autonomie**, reprise des attributions GIPS du groupe : leur somme fixe le poids du cours dans la moyenne de maîtrise. **Relire et publier** affiche ce poids pour chaque cours. Un cours qui ne porte aucun critère (par exemple *Stage étudiant* ou *Etudiant*, le temps de travail de l’étudiant sans enseignant) ne note pas et n’attend pas de fiche ; ses critères vont au cours d’encadrement ou de préparation.
   Dans **Acquis et critères**, ajouter chaque critère sous son acquis. Si l’UE comprend plusieurs cours, choisir le cours responsable de chaque critère. Un même acquis peut réunir des critères de plusieurs cours. Dans une UE à cours unique, l’attribution est automatique.
   Pour aller plus vite : **Coller plusieurs acquis** crée un acquis par ligne (*Titre | Texte officiel*). **Coller plusieurs critères**, sous un acquis, crée un critère par ligne rattaché au cours choisi dans le filtre. **Partir d’une autre grille** copie les acquis, critères et la maîtrise d’une grille déjà préparée, en gardant les cours de l’UE ouverte.
4. Dans **Degré de maîtrise**, indiquer les critères un par ligne. Si la grille les pondère, ajouter les points en fin de ligne, par exemple « du niveau de correction de l’expression /20 » (« | 20 » convient aussi). Le total doit faire 50 : l’écran l’affiche et bloque la publication sinon. Sans pondération, les 50 points se partagent à parts égales.
5. **Enregistrer sur T:** garde le brouillon dans `Donnees/grilles-locales.json`. Les versions remplacées sont archivées. L’éditeur met aussi à jour `Donnees/grilles-etat.js`, le résumé affiché sur la page d’accueil du dossier.
6. À tout moment, **Aperçu enseignant**, sous le titre de l’UE, montre la grille telle que l’enseignant la verra sur le site, même avant d’enregistrer. La feuille individuelle imprimable s’affiche d’abord. En choisissant un cours dans **Vue simulée**, on voit la liste des étudiants et la fiche de saisie (A / NA, observations, points). Les étudiants sont fictifs et la saisie d’essai n’est pas gardée.
7. Dans **Relire et publier**, vérifier la grille, les éléments signalés et les groupes GIPS. Cliquer sur **Publier pour les enseignants** : la publication utilise la clé Direction des **Réglages**. WordPress vérifie les groupes qui peuvent utiliser cette version. Un groupe qui a commencé les évaluations conserve sa grille.

## Changer une grille déjà utilisée

Un groupe qui a commencé les évaluations garde la version de grille avec laquelle il a commencé. Pour qu’il passe à une nouvelle version :

1. Modifier la grille, l’enregistrer sur T:, puis la publier (nouvelle version).
2. Dans **Suivi et Conseil**, ouvrir le groupe et cliquer sur **Remettre à zéro**, puis recopier le code du groupe pour confirmer. Toutes les fiches du groupe (tous les cours, brouillons compris) et les décisions du Conseil sont effacées sur le site, **sans copie**. L’encodage est rouvert et le groupe prend la dernière version publiée.
3. Prévenir les enseignants du groupe : ils encodent de nouveau sur la nouvelle grille.

## Imprimer les grilles vierges

Dans **Grilles des UE**, le bouton **Grilles vierges (PDF)** prépare une page A4 paysage par grille de la bibliothèque : en-tête de l’école, lignes pour l’étudiant, la session et les enseignants, cases A / NA par critère, maîtrise avec le maximum de chaque critère, résultat et signatures. Choisir d’abord une section dans le filtre pour n’imprimer qu’elle. Dans la fenêtre d’impression, « Enregistrer au format PDF » donne un seul fichier. Une grille qui dépasse un peu la page est réduite, au plus à 80 % ; une grille plus longue passe sur plusieurs pages, avec les titres du tableau répétés, sans ligne coupée, et le bilan à la fin. Le tampon indique la version : « Grille v1 » ou « Brouillon ».

## Régler la publication une première fois

La clé Direction, créée dans WordPress (**IFC Évaluations › Créer la clé Direction**) et collée une fois dans **Réglages**, publie aussi les grilles. L’ancienne clé de publication des grilles reste acceptée par le site, mais n’est plus nécessaire.

WordPress présente les versions reçues et permet de télécharger une grille. Pour reprendre une grille déjà publiée ou résoudre un conflit de version, télécharger la version voulue, puis utiliser **Reprendre une grille téléchargée depuis le site** dans l’éditeur sur T:. Le brouillon local précédent est archivé. La publication est limitée à 90 Ko par grille, selon le circuit de l’hébergement.

Créer ou publier une grille d’une autre UE ne crée pas ses groupes d’évaluation. Leur rattachement aux attributions GIPS reste nécessaire.

## Amorcer la grille depuis GIPS

Le catalogue charge les dernières données GIPS, relues à chaque ouverture par le raccourci. GIPS relie chaque fiche à son code officiel (table `T Bibli Form`). Ouvrir une UE **À préparer** préremplit alors l’intitulé officiel, la section, le numéro du dossier, l’autonomie et les cours, avec les intitulés du dossier quand ils sont reconnus. Le code de la grille devient le code officiel. Les acquis et critères sont à reprendre du dossier pédagogique.

Ces données viennent de la Cartographie des formations, copiée dans `data/referentiel-officiel.js`. Après une mise à jour de la Cartographie, exécuter `node Donnees/scripts/importer_cartographie.cjs` depuis la racine. Le 24 novembre 2026, 74 des 91 UE organisées y figurent dans la bonne version. Pour les autres, l’encadré l’indique et seules les données GIPS sont reprises.

L’écran sépare le volume enregistré dans le catalogue, les périodes organisées par groupe et l’autonomie relevée dans les attributions. Contrôler les minima avec le dossier pédagogique. Si GIPS ne contient pas le numéro du dossier, le renseigner dans le champ prévu.
