# Handoff : IFC Évaluations (vue enseignant + vue direction)

> **Lire aussi `REGLES.md`** : règles de finition validées. Elles priment sur ce README en cas de conflit.

## Vue d’ensemble
Outil interne de l’IFC pour l’évaluation des UE.
- **Enseignant** : encode en série les fiches d’évaluation de son groupe. Il marque chaque critère Acquis ou Non acquis (avec justification si non acquis), note les degrés de maîtrise, puis valide.
- **Direction** : mène le Conseil des études. Elle vérifie les fiches, décide Réussite, Ajournement ou Refus, fixe la cote retenue, la motivation et les acquis à représenter, puis imprime le PV.

Usage quotidien et répété, sous contrainte de temps : vitesse, lisibilité et zéro ambiguïté passent avant l’effet.

## À propos des fichiers
Les fichiers `.dc.html` sont des **références de design en HTML** : des prototypes qui montrent l’apparence et le comportement voulus, **pas du code de production à copier**. La tâche est de **recréer ces écrans dans l’application existante** (`Maquette.html`, `interface.js`, `interface.css`, `evaluation.js`, `window.IFCServeur`), avec ses conventions. On reste en JS vanilla, sans framework, sauf décision contraire.

Ils s’ouvrent directement dans un navigateur (`support.js` doit rester à côté). Toutes les données y sont **fictives** et codées en dur.

## Fidélité
**Haute fidélité** pour les couleurs, la typographie, les espacements, les états et les interactions. Seules les données et les règles métier sont à brancher sur le réel.

## Principes à respecter (anti « template IA »)
- Pas de cartes ni de tuiles de chiffres. Surfaces plates séparées par des filets de 1 px ; un cadre seulement pour ce qui flotte (menu, panneau, toast).
- **Un seul bouton primaire par écran**, en encre `#0E0E0E`. Les autres actions sont secondaires, ou dans un menu.
- **La couleur porte un sens, jamais du décor** : vert = acquis / réussite / validé, rouge = non acquis / refus / erreur, ambre = à compléter / en cours. Chaque statut a toujours un libellé texte en plus de la couleur.
- Titres de 22 à 28 px maximum : les grands titres « affiche » restent aux Horaires.
- Pas d’animation décorative. Seule transition : la barre de progression (`width .3s`).
- Pas de glyphes Unicode comme icônes. Chevrons en SVG trait de 1,75 px (voir les fichiers), sinon du texte.
- Les textes d’aide longs vont dans une aide repliable, pas en paragraphe permanent.

## Design tokens
Les prototypes ont les valeurs en dur, c’est une contrainte du format. **Dans l’app, centraliser dans `tokens.css`** :

```css
:root{
  /* surfaces */
  --papier:#F2F0EA;      /* fond d'app (identique aux Horaires) */
  --surface:#FBFAF7;     /* zones de travail, champs, boutons secondaires */
  --surface-2:#F6F4EF;   /* ligne en lecture seule */
  --sel:#ECE9E1;         /* ligne sélectionnée / segment actif neutre */
  /* encre */
  --encre:#0E0E0E;       /* texte, bouton primaire, filets de titre de section */
  --encre-2:#3A3832;     /* texte secondaire fort */
  --encre-3:#5E5A52;     /* texte secondaire, métadonnées (≥ 4.5:1 sur papier) */
  --filet:#E6E2D8;       /* séparateurs de lignes */
  --filet-2:#D9D5CB;     /* séparateurs de zones */
  --bord:#BEB9AD;        /* bordures de champs et boutons */
  /* statuts */
  --ok:#1E6B3A;  --ok-bg:#E4F1E8;  --ok-dot:#2E8B4E;
  --ko:#C42A1F;  --ko-bg:#FBE3DF;  --ko-fort:#9E2218;
  --warn:#7A5000; --warn-bg:#FBEFD6; --warn-dot:#C98A0B;
  --neutre-dot:#ADA89C;  --verrou-dot:#8C877C;
  --marque:#E5372B;      /* rouge IFC : pastille de marque uniquement, jamais en bouton */
  /* typo */
  --f-texte:'Bricolage Grotesque',system-ui,sans-serif;
  --f-mono:'JetBrains Mono',ui-monospace,monospace; /* codes, matricules, heures, raccourcis */
  --t-12:12px; --t-13:13px; --t-14:14px; --t-15:15px; --t-16:16px; --t-22:22px; --t-24:24px; --t-28:28px;
  /* forme */
  --r:4px;               /* rayon unique (boutons, champs, badges, bandeaux) */
  --h-ctrl:36px;         /* contrôles desktop */
  --h-touch:44px;        /* contrôles mobile (cible tactile minimale) */
  --h-touch-l:48px;      /* actions principales mobile */
  /* espacements : 4 · 6 · 8 · 10 · 12 · 16 · 20 · 24 · 32 */
}
```
Chiffres toujours en `font-variant-numeric: tabular-nums`. Badges de statut : point de 6 px, texte 12,5 px / 500, fond teinté, rayon 4 px. Pas d’ombres, sauf pour le toast et le menu : `0 6px 20px rgba(14,14,14,.18)`.

## Volumes à supporter (décision validée)
- **Jusqu’à 25 critères** par grille, regroupés par AA.
- **Jusqu’à 7 degrés de maîtrise**, chacun avec **son propre maximum** (total 50).
- Les prototypes `ProfIFC.dc.html` (5 critères, 4 degrés) restent la référence visuelle. **`ProfIFC Grille longue.dc.html` est la référence de comportement** : c’est elle qu’il faut implémenter.
- `Test grille longue.dc.html` montre le même composant en 1366 × 768 et en 390 × 844.

## Écrans

### 1bis. Enseignant, grilles longues (`ProfIFC Grille longue.dc.html`) : PRIORITAIRE
- **Desktop : deux passes** via un onglet « 1 · Critères » et « 2 · Maîtrise », chacun avec un compteur d’élèves complets (ex. 9/14). Les deux ne tiennent jamais côte à côte sans défilement latéral.
- **Cellule critère compacte** (bouton de 30 × 30 dans une colonne de 36 px) : vide / A / NA.
  - Clic : vide → A → NA → vide.
  - Clavier : `A`, `N`, `Suppr`, flèches. Après le dernier critère, focus sur C1 de l’élève suivant.
- **En-têtes** :
  - ligne 1 : groupe AA, avec un filet plus marqué entre les AA ;
  - ligne 2 : codes C1… ; la colonne active est en noir.
  - Au-dessus de la grille, une barre affiche le **libellé complet du critère, ou du degré, qui a le focus**.
- Colonne étudiant figée, avec un bouton « Tout A » (cases vides de l’élève).
- Maîtrise : une saisie par degré avec **son max** (`/10`, `/5`). Entrée descend d’une ligne.
- **Mobile** :
  - critères en sections par AA (compteur « 3/5 ») ;
  - **un AA entièrement acquis se replie** (« 5/5 · tout A », boutons Afficher / Replier) ;
  - « Aller à la case vide » rouvre l’AA et fait défiler jusqu’à la case ;
  - valeurs rapides calculées par degré : 0, ¼, ½, ¾ et max, arrondis à 0,5.
- Seuil mobile : largeur du **conteneur** < 720 px, mesurée au montage puis via ResizeObserver.

### 1. Enseignant, desktop (≥ 720 px) : `ProfIFC.dc.html`, « Encodage en grille »
- **Barre d’outils** sur fond blanc cassé :
  - titre ;
  - progression « n / 12 fiches validées » avec une barre de 4 px en `--ok` ;
  - recherche par nom ou matricule (insensible aux accents) ;
  - indicateur « Enregistré à HH:MM », aligné à droite, en `aria-live`.
- **Grille** :
  - une ligne par étudiant (nom + matricule en mono) ;
  - colonnes C1 à C5, chacune avec deux boutons A / NA ; en-tête de colonne avec l’action « Vides en A » ;
  - 4 colonnes de degrés de maîtrise, avec une saisie /12,5 ; Entrée descend d’une ligne ;
  - total /50, puis le bouton Valider (ou le badge de statut).
- **Une ligne avec un NA** : les cases de maîtrise se désactivent (« — ») et une zone de justification s’ouvre sous la ligne.
- **Erreurs** : en tentant de valider, les manques sont entourés de rouge et résumés sous la ligne.

### 2. Enseignant, mobile (< 720 px) : même fichier, une fiche par élève
- **Liste** :
  - en haut, le bouton « Continuer : n à évaluer », qui ouvre le prochain élève non validé ;
  - en dessous, les élèves avec leur badge de statut et un chevron.
- **Fiche d’un élève** :
  - en-tête : « Liste », la position « 4 sur 12 » et les flèches précédent / suivant (44 × 44) ;
  - les 5 critères, chacun avec deux boutons pleine largeur Acquis / Non acquis (48 px) ; la justification s’ouvre si Non acquis ;
  - les 4 degrés de maîtrise, chacun avec une saisie et 5 valeurs rapides (0, 3, 6,5, 9,5, 12,5) ;
  - un pied fixe : état d’enregistrement et « Valider et suivant ».
- La bascule se fait sur la **largeur du conteneur** (ResizeObserver), pas du viewport.

### 3. Direction, desktop : `DirectionIFC.dc.html`, « Conseil des études »
- **En-tête unique** :
  - navigation ;
  - état « Site OK · T: OK · GIPS 26/11 », écrit en texte, avec le détail au survol ;
  - fil d’Ariane « Suivi et Conseil / AS-2 », titre de 24 px, actions « Imprimer » (menu) et clôture.
- **Filtres** par statut avec compteurs : Fiches en attente, À décider, À compléter, Décidée.
- **Grille** :
  - étudiant ;
  - AA1, AA2, AA3 (A / NA) ;
  - état des fiches par cours ;
  - maîtrise /50 et cote proposée ;
  - décision en 3 boutons Réussite / Ajourn. / Refus (les choix impossibles sont estompés à 40 %, avec la raison en `title`) ;
  - statut.
- **Panneau de détail** à droite pour l’étudiant sélectionné :
  - fiches des cours (professeur, état) ;
  - points non acquis avec leur justification ;
  - décision : cote retenue (50 à 100) si réussite, motivation et acquis à représenter si ajournement ou refus.
- **Clavier** : ↑↓ (ou J/K) pour changer d’étudiant ; R, A, F pour décider ; Échap ferme le menu. Ces raccourcis sont inactifs pendant la saisie dans un champ.
- **Après une décision** : toast « … Annuler » (5 s) et bouton « Suivant à décider : Prénom ».
- **Clôture** : toute la page passe en lecture seule.

`Audit Direction.dc.html` est l’audit de l’interface direction actuelle : il donne le pourquoi de ces choix. À lire avant de commencer.

## Règles métier (prototypes, à confirmer avec `evaluation.js`)
- **Fiche enseignant valide** si :
  - tous les critères de la grille (1 à 25) sont renseignés ;
  - chaque NA a une justification non vide ;
  - sans NA, tous les degrés (1 à 7) sont remplis, entre 0 et **le max du degré**, par pas de 0,5.
- **Un NA** désactive la maîtrise : « Non noté », résultat proposé ajournement.
- **Statuts de fiche** : À faire → Commencée → Validée. Ensuite, soit En modification (après réouverture), soit Conseil passé (verrouillée).
- **Cote proposée** = 50 + maîtrise, uniquement si toutes les fiches sont validées et tous les acquis sont A.
- **Possibilités de décision** :
  - Réussite : seulement si tous les acquis sont A et la maîtrise connue ;
  - Ajournement : seulement s’il y a au moins un NA ;
  - Refus : toujours possible quand les fiches sont validées.
- **Ce qui est exigé selon la décision** :
  - Réussite : une cote de 50 à 100 ;
  - Ajournement : une motivation et au moins un acquis à représenter ;
  - Refus : une motivation.

## États à implémenter partout
- Chargement : squelette de lignes, pas d’écran blanc.
- Enregistrement : automatique, avec un retard de 600 à 700 ms (debounce). Les états sont « Enregistrement… » puis « Enregistré à HH:MM ».
- Erreur réseau : bandeau `role="alert"` avec « Réessayer ». La saisie reste à l’écran, en mémoire uniquement. **Aucune donnée nominative ni évaluation en localStorage** (PC partagés).
- Lecture seule (Conseil passé, encodage clôturé) : bandeau d’explication qui dit à qui s’adresser.
- Liste vide ou recherche sans résultat : une phrase qui dit quoi faire.
- Toute action irréversible propose « Annuler » pendant 5 à 6 s, plutôt qu’une modale de confirmation.

## Accessibilité
- Boutons A / NA : `role="radiogroup"` et `role="radio"` avec `aria-checked`.
- Filtres : `aria-pressed`.
- Boutons-icônes : `aria-label`.
- Focus visible : `outline 2px`.
- Contraste AA. Le statut n’est jamais porté par la couleur seule.
- Tout est faisable au clavier.

## Architecture proposée
```
tokens.css             variables ci-dessus + reset
composants.css         .btn, .seg (A/NA), .badge, .bandeau, .toast, .grille, .panneau
domaine/regles.js      erreurs(fiche), statut(fiche), coteProposee(e), decisionsPossibles(e), manque(e) — fonctions pures, testables
etat/store.js          état + abonnements, debounce d'enregistrement, file de réessai
vues/prof-grille.js    rendu desktop
vues/prof-fiche.js     rendu mobile
vues/conseil.js        grille + panneau direction
serveur                window.IFCServeur existant (ne pas réécrire)
```
Les vues ne calculent rien : elles lisent l’état et appellent le domaine.

## Fichiers
- `Evaluations IFC.dc.html` : page d’entrée qui montre les deux vues.
- `ProfIFC Grille longue.dc.html` : **référence de comportement** enseignant (25 critères, 7 degrés).
- `Test grille longue.dc.html` : démonstration desktop + téléphone.
- `ProfIFC.dc.html` : vue enseignant, desktop et mobile.
- `DirectionIFC.dc.html` : Conseil des études.
- `Audit Direction.dc.html` : audit et justification.
- `REGLES.md` : règles de finition (priorités P1, P2, P3).
- `support.js` : moteur nécessaire à l’ouverture des prototypes ; **ne pas intégrer à l’app**.
