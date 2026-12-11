# Audit de la preview « Index + frise » (nouvelle DA)

Date : 19/11/2026
Version auditée : `T:\Ecole_IFC\02. Horaire\Prive|Public\_previews\Index-frise\preview-scroll.html` (18/11, 17h21), version profs reconstruite de la même façon.
Référence : la version en service, `Prive\index.html` et `Public\index.html` (16/11).
Données : copie des vraies données de T: du 19/11, dans un bac à sable. Rien n'a été écrit sur T:.

## Ce qui a été fait

- **Parcours automatique des deux versions** : un robot clique chaque type d'action visible, écran par écran, dans 7 rôles (ancienne et nouvelle, admin, encodage, secrétariat, profs). Environ 11 000 clics. Il liste ensuite ce qu'on pouvait faire avant et qu'on ne retrouve plus.
- **780 captures** sur 10 formats (360, 390, 430, 768, 1024, 1280, 1366, 1536, 1920, 2560 px), clair et sombre, 24 écrans, 4 rôles. Pour chaque capture, le robot contrôle le débordement, le texte coupé, les éléments hors écran, les chevauchements et la taille des zones à toucher.
- **Accessibilité WCAG 2.2 AA** avec axe-core (moteur de référence) sur téléphone et grand écran, plus des tests au clavier.
- **Tests existants** de la preview rejoués sur les vraies données.
- Contrôles ciblés : impression, liens copiés, fuite de données dans la version profs, vitesse d'affichage.

## Note globale (méthode impeccable)

| # | Domaine | Note | Constat principal |
|---|---|---|---|
| 1 | Accessibilité | 2/4 | Fiche cours pas déclarée comme fenêtre, contrastes blanc sur rouge à 4,27:1 |
| 2 | Performance | 4/4 | Chaque écran s'affiche en moins de 60 ms, comme l'ancienne version |
| 3 | Responsive | 2/4 | Aucun débordement de page sur 780 captures, mais fenêtres cachées sous la barre du haut |
| 4 | Thème | 3/4 | Tokens présents, sombre correct sauf le bloc « À prévenir » |
| 5 | Design | 3/4 | DA forte et cohérente, mais les écrans hérités gardent l'ancienne DA |
| **Total** | | **14/20** | **Bon, mais 2 bloquants avant toute installation** |

Pas d'aspect « généré par IA » : la DA est affirmée et propre au contexte. Le principal défaut visuel est le mélange entre les nouveaux écrans et les écrans hérités, encore en DA « Calme ».

## Bloquants (P0) : à corriger avant toute installation

### 1. Les fenêtres latérales passent sous la barre du haut

- **Où** : fiche cours, fenêtre « Encoder des cours » et fenêtre « Noter une absence » sur téléphone.
- **Constat** : le titre et le bouton × de la fenêtre sont cachés sous la barre du haut, sur tous les écrans (captures 01, 02, 03, 04). Sur téléphone, la fiche prend toute la largeur. Le × se trouve sous la flèche « semaine suivante » : taper × change de semaine au lieu de fermer. Comme il n'y a ni touche Échap ni voile visible, **un prof sur téléphone ne peut pas fermer la fiche d'un cours**. Sur ordinateur, Échap ou un clic à côté ferment la fiche, mais le nom du cours reste caché.
- **Cause** : le voile des fenêtres est au niveau 50 (`--z-voile:50`), la barre du haut au niveau 60 (`body>header{z-index:60}`), et les messages (toast) aussi au niveau 60.
- **Correction** : placer le voile au-dessus de la barre (par exemple 70) et les messages au-dessus du voile (80). Revérifier ensuite le menu (55) et les panneaux de planification (90, 95).

### 2. Les absences générales ne peuvent plus être notées, modifiées ni supprimées

- **Avant** : sur l'accueil, « + Noter une absence » (un ou plusieurs jours, toute la journée ou un moment), puis ✎ pour modifier et × pour supprimer chaque absence. Les 8 absences actuelles ont ces boutons.
- **Maintenant** : le bloc « Profs absents » affiche les absences, sans aucun bouton. On ne peut plus noter une absence que cours par cours, depuis la fiche d'un cours (« Absence / remplacement »). Vérifié à la main sur l'accueil, la page Suivi, la page Données, la fiche prof, la fiche cours et la séance.
- **Correction** : remettre « + Noter une absence » dans le bloc « Profs absents », ainsi que ✎ et × sur chaque ligne en mode encodage. Les fonctions existent toujours dans le moteur (`ouvrirAbsence`, `data-abs-ajout`, `data-abs-modif`, `data-abs-suppr`) : il suffit de les rebrancher dans le nouveau bloc.

## Importants (P1)

3. **« Prévenu ✓ » demande le mode encodage.** Or c'est le secrétariat qui prévient les étudiants, et il travaille dans la version de consultation (`Public`). De plus, `D.prevenus` est une nouvelle donnée à enregistrer dans `donnees.js`. À décider : qui marque « Prévenu », et depuis quelle version.
4. **Le vrai passage en mode encodage n'est pas testable dans la preview.** La preview simule l'enregistrement en mémoire, donc l'étape « Choisir le dossier » (Prive puis Public) n'y est jamais exercée. Avant la mise en service, faire un essai d'installation sur une copie de dossier (pas sur T:) pour vérifier l'enregistrement, le journal, les sauvegardes et la copie Public.
5. **Accessibilité (WCAG AA)** :
   - fiche cours sans `role="dialog"` : le focus clavier reste derrière le voile ;
   - texte blanc sur rouge `#E5372B` à 4,27:1 (badge ADMIN en 9 px, « Prof absent », date du jour), rouge sur fond clair à 3,74:1 (« aujourd'hui ») : le minimum est 4,5:1, foncer le rouge du texte vers `#C4291D` ;
   - champs sans libellé : choix « Votre nom… » (profs) et dates de la fenêtre d'absence ;
   - zones à toucher trop petites sur téléphone : carrés du chapelet (12 px), petites barres de « Toute l'école » (18 px), libellé « S47 » (13 px de haut) ;
   - journal et grilles qui défilent sans être atteignables au clavier.

## À corriger (P2)

6. **Téléphone, version profs** : l'en-tête d'un prof (nom en très grand, sections) occupe tout le premier écran, et l'horaire commence sous le pli (capture 06). C'est la version qui ira sur le site : réduire l'en-tête sous 700 px.
7. **Téléphone, admin** : avec le badge ADMIN, les flèches de semaine passent sur deux lignes (capture 05).
8. **Retour et liste déroulante** : le bouton « Retour à la vue précédente » (qui gardait la position et les filtres) n'existe plus que dans la planification. La liste déroulante pour passer directement d'une section ou d'un prof à un autre a été retirée, comme le demande le handoff, alors que `INSTRUCTIONS.md` demande « liste déroulante et flèches ‹ › ». La version de l'atelier du 18/11 à 18h09 remet un sélecteur, mais elle n'a pas été copiée sur T:. **À trancher.**
9. **Écrans hérités encore en DA « Calme »** : Locaux (avec une 2e navigation de semaine en plus de celle de la barre du haut), Attributions, Données, Planification (deux boutons retour et un fil d'Ariane), « Détail des cours et attributions », formulaires (sur téléphone, les champs Remplaçant et Remarque ne sont pas mis en forme). Captures 08 et 09.
10. **Deux pinceaux** : l'onglet « Encoder ✎ » (nouveau) et la « Grille » de la planification (ancienne) font le même travail. Choisir lequel garder.
11. **Mode sombre** : le bloc « À prévenir » reste clair, et son texte d'aide devient presque illisible (capture 07).
12. **Toute l'école** : les dates des barres sont coupées sans « … », sur tous les formats.
13. **Suivi du projet** :
    - deux tests sont périmés et échouent : `index-frise-menu.cjs` (cherche « Étudiants à prévenir ») et `index-frise-metier.cjs` (cherche l'ancienne vue frise) ;
    - `CONTEXTE.md` ne mentionne pas les changements du 18/11 (handoff 3, défilement de la fiche) ;
    - sur T:, `Prive\_previews\Index-frise\index.html` (16h45) et `Public\...\index.html` (16h54) sont deux versions différentes, et `profs.html` n'a pas la correction du défilement.

## Détails (P3)

14. Le bandeau de la preview sur T: dit « Maquette · données locales » alors qu'elle lit les données de T:.
15. « 1 groupe(s) à prévenir » : accorder le pluriel. Le local « INFOR2/107 » est coupé dans sa pastille.
16. Sur l'accueil, il faut une quarantaine de tabulations pour atteindre « À prévenir » : ajouter un lien d'accès direct.

## Ce qui fonctionne bien

- **Aucune erreur JavaScript** sur les 11 000 clics et les 780 captures.
- **Aucun débordement horizontal de page**, du téléphone 360 px à l'écran 2560 px, en clair comme en sombre.
- **Mêmes données** que la version en service : 29 sections, 40 profs, 5 429 séances.
- **Admin** : toutes les actions de l'ancienne version restent accessibles, sauf le passage réel en encodage (point 4).
- **Secrétariat** : Sections, Profs, Locaux, Étudiants, fiches de cours, impression (cette page, toutes les sections, tous les profs, tous les locaux), tout est là. La vue d'ensemble des sections est remplacée par « Toute l'école », avec les mêmes filtres (en cours, à venir, terminées, fin sous 30 jours, terminées depuis une date).
- **Version profs** : ni étudiants, ni absences, ni journal, ni notes, ni page Étudiants dans le menu.
- **Clavier** : focus visible partout (contour rouge de 3 px), raccourci « / » vers la recherche, menu qui se ferme avec Échap en rendant le focus au bouton.
- **« Copier le lien »** rouvre exactement la bonne fiche, la bonne vue et la bonne semaine.
- **Vitesse** : entre 10 et 50 ms par écran. « Toute l'année » d'une section est même plus léger qu'avant (970 éléments contre 5 500).
- Tests existants réussis : `index-frise-v4` (accueil, index, semaine, année, parcours, école, encoder, mobile, sombre, impression) et `index-frise-v4-roles` (menus, droits, anonymisation, publication bloquée).

## Ordre de travail proposé

1. P0-1 : niveaux d'empilement (voile au-dessus de la barre). Petite correction CSS, gros effet.
2. P0-2 : rebrancher l'ajout, la modification et la suppression des absences dans « Profs absents ».
3. Décisions à prendre : « Prévenu » (P1-3), liste déroulante (P2-8), pinceau à garder (P2-10).
4. Accessibilité (P1-5) puis téléphone profs (P2-6 et 7).
5. Écrans hérités dans la nouvelle DA (P2-9, 11, 12).
6. Mettre à jour les tests périmés, puis faire un essai d'installation sur une copie (P1-4) avant la mise en service.
7. Relancer cet audit (voir ci-dessous).

## Relancer l'audit

Les scripts sont dans `scripts/`, les résultats bruts dans `resultats/`. Ils travaillent sur un bac à sable qui reprend la structure de T: (`site/Prive`, `site/Public`, avec `_previews/Index-frise/`). Il faut d'abord y copier les fichiers de T:, puis lancer :

- `node crawl.cjs <page.html> <admin|encodage|public> <sortie.json>` pour le parcours de chaque version ;
- `node parite.cjs <ancienne> <nouvelle>` pour la liste de ce qui a disparu ;
- `node ecrans.cjs <page.html> <admin|encodage|public|profs> <dossier> axe` pour les captures et l'accessibilité ;
- `node synth.cjs <role>` pour la synthèse.

Outil manquant : le détecteur automatique du skill impeccable (`detect.mjs`) ne démarre pas, car un de ses fichiers manque dans l'installation du skill. Cette partie a été vérifiée à la main.
