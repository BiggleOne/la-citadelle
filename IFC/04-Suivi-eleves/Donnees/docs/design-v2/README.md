# Handoff : Suivi des élèves (parcours « plan de métro »)

## Vue d'ensemble
Page de suivi individuel d'un étudiant en enseignement de promotion sociale (IFC Ixelles, données issues de Gips). À partir de la base de données, on affiche le parcours de l'étudiant dans sa section (ex. « Technicien en comptabilité ») sous forme de **plan de ligne de métro** : chaque UE est une station, les prérequis sont les voies. On voit d'un coup d'œil ce qui est réussi, en échec, en cours cette année, réinscrit après échec, et jamais suivi — puis un **récap par année scolaire**.

Usage : consultation par le personnel administratif / pédagogique. Lecture seule.

## À propos des fichiers
`Suivi des élèves v3.dc.html` est une **référence de design en HTML** (prototype montrant le rendu et le comportement attendus), **pas du code de production à copier**. La tâche est de **recréer cette page dans l'environnement du codebase cible** (React, Vue, Blade, etc.) avec ses conventions et bibliothèques. S'il n'existe pas encore d'environnement, choisir le framework le plus adapté (React + TypeScript recommandé).
Le fichier s'ouvre directement dans un navigateur (avec `support.js` à côté). Toute la logique métier est dans la classe `Component` (méthode `renderVals()`) en bas du fichier : c'est la meilleure source pour les règles de calcul.

Les données du prototype (2 élèves : `amina`, `lucas`) sont **fictives et codées en dur** dans `data()`. Elles doivent être remplacées par des requêtes sur la vraie base.

## Fidélité
**Haute fidélité (hifi).** Couleurs, typographies, espacements et interactions sont finaux. Reproduire fidèlement, en utilisant le système de composants du codebase s'il existe.

---

## Modèle de données attendu

### UE de la section (référentiel / dossier pédagogique)
```ts
type UE = {
  code: string;          // identifiant interne (ex. 'CG1') — en prod : code Gips / n° de dossier
  nom: string;           // 'Comptabilité générale : niveau élémentaire'
  periodes: number;      // 120
  col: number;           // colonne dans le plan (0..4) = « étape » / profondeur dans les prérequis
  row: number;           // ligne dans le plan (0..3)
  req: string[][];       // prérequis : ET entre groupes, OU à l'intérieur d'un groupe
                         // ex. [['CG2'],['DRT']] = CG2 ET DRT ; [['ANA','CAN']] = ANA OU CAN
  alt?: string;          // identifiant de groupe « au choix » (1 UE sur N suffit)
  ei?: boolean;          // true pour l'Épreuve intégrée
  stage?: boolean;       // affichée en carré arrondi (STG dans le proto)
};
```
`col`/`row` : en prod, soit stockés dans une table de mise en page par section, soit calculés (col = profondeur max dans le graphe de prérequis ; row = ordre stable par filière). Le proto les fixe à la main.

Section du prototype (12 UE) :
| code | nom | p. | col,row | prérequis |
|---|---|---|---|---|
| CG1 | Comptabilité générale : niveau élémentaire | 120 | 0,1 | — |
| TAB | Tableur : niveau élémentaire | 40 | 0,2 | — |
| DRT | Éléments de droit civil et commercial | 60 | 0,3 | — |
| CG2 | Comptabilité générale : niveau moyen | 120 | 1,1 | CG1 |
| TAB2 | Tableur : niveau avancé | 40 | 1,2 | TAB |
| CG3 | Comptabilité générale : niveau supérieur | 120 | 2,1 | CG2 |
| LOG | Logiciel de comptabilité | 60 | 2,2 | CG2 ET TAB2 |
| FISC | Fiscalité des personnes physiques | 80 | 2,3 | CG2 ET DRT |
| CAN | Comptabilité analytique | 60 | 3,0 | CG3 — groupe au choix A |
| ANA | Analyse financière | 60 | 3,1 | CG3 — groupe au choix A |
| STG | Stage : technicien en comptabilité | 120 | 3,3 | CG3 ET FISC |
| EI | Épreuve intégrée | 80 | 4,1 | (ANA OU CAN) ET LOG ET STG — et en pratique toutes les UE |

### Inscriptions / tentatives de l'étudiant
```ts
type Tentative = {
  an: string;      // année scolaire '2024-25'
  grp: string;     // groupe/organisation 'CG2-A' ('—' si valorisation)
  dates: string;   // '16/09/2024 → 31/01/2025'
  s1: string;      // résultat 1re session : 'S · 74 %', 'Aj', 'Ab', '—'
  s2: string;      // résultat 2e session
  etat: 'valide' | 'echec' | 'encours';   // état NORMALISÉ de cette tentative
  res: string;     // libellé court affiché : '74 %', 'refus en 2e session', 'en cours · jusqu'au 18/06/27'
};
// étudiant : { nom, ini, no, naissance, depuis, t: Record<codeUE, Tentative[]> (ordre chronologique),
//              sec: autres lignes touchées, hors: UE hors section par année, notes: points à vérifier }
```
Normalisation des codes Gips (rappelée en pied de page) : **F, S, D, GD, LPGD = réussite** → `valide` ; **Aj** (ajournée) → reste en attente de 2e session ; **R** (refus), **Ab** (abandon) → `echec` ; inscription de l'année en cours sans résultat → `encours`. Une réussite par valorisation (ex. code VA2) sans inscription → `valide` avec `grp:'—'`.

---

## Règles métier (à reproduire exactement)

### 1. État d'une UE (5 états visuels + 1 technique)
Pour une UE `c`, à partir de ses tentatives `ts` :
1. aucune tentative → **`jamais`** (jamais inscrite)
2. une tentative `valide` → **`valide`** (réussie)
3. une tentative `encours` **et** au moins une `echec` avant → **`reinscrit`** (réinscrite cette année après échec)
4. une tentative `encours` → **`encours`** (inscrite cette année)
5. sinon → **`echec`** (en échec, à reprendre)
6. technique : UE d'un groupe « au choix » jamais inscrite alors qu'une autre UE du même groupe a été suivie → **`nonrequis`** (affichée estompée, « non choisie »).

### 2. Accessibilité (UE jamais inscrite)
- `ok(c)` = état `valide`.
- `manque(c)` = groupes de prérequis dont **aucune** UE n'est réussie. Pour l'EI : toutes les UE « unités » non réussies (hors EI).
- Accessible si `manque(c)` est vide → texte « jamais inscrite · accessible », sinon « jamais inscrite · bloquée ». **La couleur ne change pas** (toujours gris pointillé) : l'accessibilité est uniquement textuelle.

### 3. Unités comptées
Le total (« / 12 ») compte chaque UE une fois, **sauf les groupes au choix qui comptent pour 1** (on retient la meilleure : valide > encours/reinscrit > echec > jamais > nonrequis). L'EI est incluse dans le total.

### 4. Année en cours
Codée en dur `'2026-27'` dans le proto (`const AN`). **En prod : calculer** — année scolaire = si mois ≥ septembre → `YYYY-(YY+1)`, sinon `(YYYY-1)-YY`. (Ou prendre l'année active dans Gips.)

---

## Écran unique — structure (de haut en bas)

Fond de page `#F4F2EC` + motif de points : `radial-gradient(circle at 1px 1px, #1B1F2E12 1px, transparent 1.4px) 0 0 / 24px 24px`.
Police : **Bricolage Grotesque** (400/600/700/800) pour tout ; **JetBrains Mono** (400/600) pour codes, sur-titres, métadonnées. Corps 15px / 1.5, couleur `#191C28`.
Contenu : `max-width:1280px; margin:0 auto; padding:28px 28px 80px`.

### A. En-tête (sticky)
- `position:sticky; top:0; z-index:20; padding:12px 28px; background:#F4F2ECEE; backdrop-filter:blur(10px); border-bottom:1px solid #DAD5CA`, flex, gap 14px.
- Logo 34×34 : 3 cercles concentriques (anneau 3px vert `#17804F`, anneau 3px bleu `#1F6FB2` inset 7px, disque `#C27A00` inset 13px).
- Titre « Suivi des élèves » 800 17px, letter-spacing -0.01em ; sous-titre « IFC Ixelles · données Gips » 12px `#4B5266`.
- À droite : bouton recherche (pill, `min-width:260px`, bordure `#DAD5CA`, fond blanc, padding 7px 8px 7px 16px, 13px `#4B5266`, texte « Rechercher un étudiant » + badge « Ctrl K » JetBrains 600 11px fond `#EFECE5` radius 6px, nowrap). Hover : bordure `#191C28`. Bouton « Imprimer » pill 13px 600.
- **Ctrl K / clic** ouvre la palette de recherche (voir F).

### B. Identité
- Ligne flex wrap, `justify-content:space-between; align-items:flex-end`.
- Sur-titre JetBrains 600 11px uppercase letter-spacing .14em `#4B5266` : « N° 2023-0457 · né(e) le 03/02/1994 · à l'IFC depuis 2023-24 ».
- Nom H1 : 800 `clamp(32px,4vw,48px)/1.02`, letter-spacing -0.035em, margin-top 8px.
- Pastille « Ligne principale » : pill blanche bordure `#DAD5CA`, rond 30px violet `#6D5CE8` avec sigle « TC » (JetBrains 800 11px blanc) + texte 13px « Ligne principale **Technicien en comptabilité** ».

### C. Trois cartes de synthèse
Grid `repeat(auto-fit,minmax(280px,1fr))`, gap 12px, margin-top 24px. Cartes : fond blanc, bordure 1px `#DAD5CA`, radius 20px, padding 18px 20px. Sur-titres en JetBrains 600 11px uppercase .14em.

1. **Progression** — gros chiffre réussies (800 52px/1, -0.04em, vert) + « / 12 » (700 22px `#6E7489`) + « UE réussies » 13px. Barre segmentée 12px de haut, radius 999, gap 3px, fond `#EFECE5` : un segment par état **non nul** dans l'ordre réussies → en échec → réinscrites après échec → inscrites cette année → jamais inscrites, largeur = n/total. Segment « réinscrite » = rayures `repeating-linear-gradient(135deg,#1F6FB2 0 4px,#D9480F 4px 8px)` ; « jamais » = `#D9D5CB`. Légende dessous (pastilles 9px + **n** + libellé, 12.5px).
2. **En ce moment** (bordure haute 4px bleue, sur-titre bleu) — liste des UE en état `encours` ou `reinscrit` : nom 700 15px (hover souligné) + détail JetBrains 11.5px `#4B5266` : « [↻ réinscrite après échec · ]2026-27 · CG3-A · jusqu'au 18/06/27 ». Clic → ouvre la fiche UE. Si vide : « Aucune inscription en cours. »
3. **Prochaines étapes** (bordure haute 4px `#C27A00`, sur-titre `#9A6200`) — liste triée : d'abord UE en échec (« à reprendre » / « à reprendre · accessible maintenant », puce bord rouge fond `#FCEBE3`), puis jamais inscrites accessibles (« jamais inscrite · accessible maintenant », puce bord `#191C28`), puis bloquées (« jamais inscrite · après Compta. gén. supérieur + … », puce bord `#C9C3B6`). Pour un groupe au choix : nom « Analyse financière ou Comptabilité analytique ». Puces 10px, bord 2.5px. Pied : « Épreuve intégrée : **encore N UE à réussir** » (ou « réussie » / « accessible »).
   - Noms courts : « Comptabilité générale : niveau » → « Compta. gén. », « Tableur : niveau » → « Tableur ».

### D. Points à vérifier dans Gips (repliable)
Carte blanche radius 16px. Bouton plein largeur : badge compteur (fond `#9A6200`, blanc, JetBrains 600 11px), « Points à vérifier dans Gips », à droite « Masquer/Afficher ». Ouvert par défaut. Chaque note : étiquette de niveau (JetBrains 600 10px uppercase) + **titre** · texte 13.5px.
- `fort` → « À corriger », fond `#D9480F1A` texte `#D9480F`
- `moyen` → « À vérifier », fond `#C27A001F` texte `#9A6200`
- `info` → « Info », fond `#1F6FB21A` texte `#1F6FB2`
Ces notes viennent de contrôles de cohérence côté serveur (ex. réinscription à une UE déjà réussie, réussite dans une autre version du dossier, résultat d'un autre établissement, valorisation sans inscription).

### E. Plan de ligne (élément central)
H2 « Plan de ligne » 700 18px, margin 32px 0 10px. Carte blanche radius 24px, overflow hidden.

**En-tête de carte** (padding 18px 22px, bordure basse `#EFECE5`) : rond 44px violet « TC » avec double anneau (`box-shadow:0 0 0 4px #fff,0 0 0 6px #6D5CE8`), sur-titre « Économie · 724100S20D1 », titre « Technicien en comptabilité » 800 22px. **Légende** (12.5px `#4B5266`, pastilles 14px) :
- réussie : disque plein `#0B8A6B`
- en échec : disque plein `#D9480F`
- inscrite cette année : disque plein `#1F6FB2` + halo `0 0 0 3px #1F6FB22E`
- réinscrite après échec : disque `#D9480F` + bordure 3px `#1F6FB2` + halo
- jamais inscrite : blanc, bordure 2.5px **dashed** `#A3A7B4`
- prérequis réussi : barre 22×6 `#0B8A6B` ; prérequis à faire : barre 22×6 `#D9D5CB`

**Vue large (canevas)** — fond `#FAF9F5` + points 22px. Canevas positionné en absolu, `width:1040px`, `height = Y(3)+110`, centré, `overflow-x:auto`.
- Coordonnées : `X(col) = 60 + col*205`, `Y(row) = 56 + row*130`.
- **Voies** (SVG, `stroke-width:8`, `linecap/linejoin:round`, pas de remplissage) : pour chaque prérequis s → UE u (pour l'EI : ANA, CAN, LOG, STG). Même ligne : `M x1,y1 H x2`. Sinon : `k = min(|y2-y1|, 80)` puis `M x1,y1 H (x2-25-k) L (x2-25),y2 H x2` (horizontale, diagonale 45° max, horizontale). Couleur **`#0B8A6B` si le prérequis est réussi**, sinon `#D9D5CB` ; opacité 0.4 si la source est `nonrequis`. Dessiner les voies grises d'abord, vertes par-dessus.
- **Cadre « au choix »** autour de CAN+ANA : `left:X(3)-34; top:Y(0)-32; width:200; height:Y(1)-Y(0)+140`, bordure 2px dashed `#6D5CE8`, radius 22px, fond `#6D5CE80A` ; étiquette « AU CHOIX · 1 SUR 2 » (JetBrains 700 10px, .1em, violet, fond `#FAF9F5`) à `X(3)+46, Y(0)-39`.
- **Stations** (boutons) : 30px (EI : 40px), centrées sur (X,Y), radius 50% (Stage : 8px). Glyphe Bricolage 800 14px. Hover `transform:scale(1.15)`.
  | état | fond | bordure | glyphe (couleur) | ombre |
  |---|---|---|---|---|
  | valide | `#0B8A6B` | 3px solid `#0B8A6B` | ✓ (blanc) | — |
  | echec | `#D9480F` | 3px solid `#D9480F` | ✕ (blanc) | — |
  | encours | `#1F6FB2` | 4px solid `#1F6FB2` | ● (blanc) | `0 0 0 6px #1F6FB22E` |
  | reinscrit | `#D9480F` | 4px solid `#1F6FB2` | ↻ (blanc) | `0 0 0 6px #1F6FB22E` |
  | jamais | `#fff` | 3px dashed `#A3A7B4` | — | — |
  | nonrequis | `#F4F2EC` | 3px dashed `#C9C3B6` | — | — ; opacité .55 |
  EI : double anneau `0 0 0 4px #FAF9F5, 0 0 0 7px #191C28` (vert si réussie).
- **Étiquette « CETTE ANNÉE »** au-dessus des stations dont la dernière tentative est de l'année en cours : `left:x-38; top:y-size/2-22`, pill bleue `#1F6FB2`, texte blanc JetBrains 700 9.5px .1em, padding 1px 7px.
- **Libellé** sous chaque station (`left:x-14; top:y+size/2+8; width:145px`, aligné à gauche) :
  - nom : Bricolage 700 13px/16px `#191C28` (hover souligné ; contour 2px `#191C28` si sélectionnée)
  - statut : JetBrains 600 11px/14px, couleur de l'état (gris → `#6E7489`) :
    - valide « ✓ 74 % » ; echec « ✕ refus en 2e session » ; encours « ● en cours · jusqu'au 18/06/27 » ; reinscrit « ↻ réinscrite · jusqu'au 29/01/27 » ; nonrequis « non choisie » ; jamais « jamais inscrite · accessible | bloquée » ; EI jamais « jamais inscrite · N UE manquantes »
  - méta (si option `details`) : JetBrains 11px `#6E7489` : « 2023-24 · 120 p. » (année si valide/echec ; « échec en 2024-25 · 40 p. » si réinscrite ; sinon « 120 p. »)

**Vue étroite (ligne verticale)** — affichée quand la largeur disponible `< 1040px` (proto : `min(innerWidth,1280) - 58 < 1040` ; **en prod, mieux : ResizeObserver sur le conteneur**, `clientWidth < 1040`). Fond `#FAF9F5`, padding 18px 18px 4px. Trait vertical gris `#D9D5CB` 6px (left 34px, top/bottom 30px). Stations triées par `col` puis `row`, chacune : grid `34px | 1fr`, gap 12px, padding-bottom 18px ; pastille 26px (mêmes styles, glyphe 12px) ; badge « CETTE ANNÉE » ; nom 700 14px ; statut JetBrains 600 11.5px. Clic → fiche UE.

### F. Autres lignes touchées (si présentes)
H2 « Autres lignes touchées » + phrase 13.5px « Trop peu d'UE suivies pour parler d'un parcours de section. » Une carte par ligne (radius 18px, grid `auto | 1fr | auto`) : rond 30px coloré au sigle (NL `#0E9F95`, EN `#D63F8C`), nom 14.5px + résumé 12px, mini-ligne : trait 4px couleur ligne à 30 % + pastilles 14px (valide plein vert, echec plein rouge, encours plein bleu, à faire blanc dashed `#A3A7B4`).

### G. Récap par année scolaire
H2 « Récap par année scolaire » (margin-top 36px). Conteneur : bordure `#DAD5CA`, radius 20px, `display:grid; gap:1px; background:#EFECE5` (les 1px font les séparateurs). Une ligne par année **chronologique croissante**, fond blanc, padding 14px 20px, flex-wrap gap 12px 24px :
1. (flex 0 0 120px) année 800 20px + « année en cours » ou « N inscription(s) » JetBrains 11px `#6E7489`
2. (flex 1 1 320px) pastilles UE de l'année : boutons pill `#FAF9F5` bordure `#DAD5CA`, padding 3px 11px 3px 5px, 12.5px 600, **nowrap**, rond 12px (fond/bordure 2.5px selon état : valide vert/vert, echec rouge/rouge, encours bleu/bleu, reinscrit rouge/bleu) + nom court. Tooltip « nom · résultat ». Clic → fiche UE (UE hors section : pas de fiche).
3. (flex 0 1 240px, min 200px) compteurs non nuls colorés 700 12.5px : « 3 réussie(s) », « 1 en échec », « 1 réinscrite(s) », « 1 en cours » ; barre cumul 6px (fond `#EFECE5`, remplissage vert) + « 5/12 UE section » JetBrains 11px ; « 220 périodes réussies » / « aucune période réussie ».
- Une tentative `encours` précédée d'un `echec` sur la même UE compte comme **réinscrite**.
- Cumul = nb d'unités de la section dont la 1re réussite est ≤ cette année (groupe au choix = 1).
- Les UE hors section (`hors`) apparaissent dans les pastilles et compteurs, pas dans le cumul ni les périodes.

### H. Pied
« Données Gips extraites le 17/11/2026, en lecture seule. Codes : F, S, D, GD, LPGD = réussite ; Aj = ajournée ; R = refus ; Ab = abandon. » 12.5px `#6E7489`, bordure haute, margin-top 46px. Date = date réelle d'extraction.

---

## Panneaux superposés

### Fiche UE (tiroir à droite)
Ouverte par clic sur une station, un libellé, une étape, une pastille du récap. Voile `#05070D55` plein écran (clic = fermer) + `aside` fixe à droite, `width:min(480px,100vw)`, fond blanc, ombre `-30px 0 60px #1B1F2E26`, scroll interne. Ajouter **Échap** pour fermer.
- Barre sticky : « CG3 · 120 PÉRIODES » (JetBrains 600 11px .1em) + bouton × rond 34px.
- Titre 800 26px. Pill statut (fond = couleur état + `1F`, texte couleur état) : « Réussie · 74 % », « Inscrite cette année · … », « Réinscrite cette année après échec · … », « En échec · à reprendre · … », « Jamais inscrite · accessible/bloquée », « Au choix · non retenue ».
- **Accès** : une puce par prérequis (bord gauche 4px couleur de l'état, état en JetBrains 10.5px : réussie / en échec / en cours / réinscrite / jamais inscrite / non choisie) + texte « → prérequis réussis » / « → prérequis pas encore réussis » / « Accès libre ou sur titre » (préfixe « une seule suffit » si groupe OU).
- **Inscriptions et résultats (N)** : cartes antéchronologiques, bord gauche 5px couleur état, « 2024-25 · CG2-A » + résultat coloré, puis grille `110px | 1fr` : Organisation / 1re session / 2e session. Si aucune : « Jamais inscrit(e) à cette UE dans les bases Gips lues. »

### Palette de recherche
Voile `#05070DA0`, boîte `min(560px,92vw)` radius 20px à 12vh du haut. Champ « Nom, prénom ou n° de première inscription… », résultats : rond initiales 30px noir, **nom**, « n° 2023-0457 · depuis 2023-24 ». Clic → charge l'étudiant, ferme palette et fiche. **En prod** : vrai champ texte autofocus, recherche serveur (nom/prénom/n°), navigation clavier ↑↓ Entrée, Échap pour fermer, raccourci Ctrl/Cmd+K global. L'étudiant affiché doit être dans l'URL (ex. `/eleves/2023-0457`).

---

## État (front)
- `eleve` : identifiant de l'étudiant affiché (idéalement dans l'URL)
- `sel` : code de l'UE dont la fiche est ouverte (null = fermée)
- `pal` : palette ouverte
- `notes` : panneau « Points à vérifier » ouvert (défaut true)
- `etroit` : bascule plan large / ligne verticale (dérivé de la largeur)
- Option d'affichage `details` (bool, défaut true) : montre la ligne méta sous les stations.
Tout le reste (états, compteurs, voies, récap) est **dérivé** des données → à calculer dans un sélecteur / hook pur (`computeParcours(section, tentatives, anCourant)`), idéalement testé unitairement avec les 2 jeux d'exemple du proto.

## Données à charger (API suggérée)
- `GET /eleves/:no` → identité + section principale
- `GET /sections/:code/ues` → référentiel UE + prérequis + mise en page (col,row,alt,ei)
- `GET /eleves/:no/inscriptions` → toutes les tentatives (toutes sections, autres établissements inclus avec un flag)
- `GET /eleves/:no/controles` → points à vérifier
- `GET /eleves?q=` → recherche
États de chargement : squelettes gris `#EFECE5` aux emplacements des cartes et du plan. Erreur : message dans la carte du plan, le reste masqué.

## Design tokens
Couleurs :
- Encre `#191C28` · texte secondaire `#4B5266` · tertiaire `#6E7489`
- Fond page `#F4F2EC` · carte `#FFFFFF` · surface `#FAF9F5` · neutre clair `#EFECE5` · bordure `#DAD5CA`
- **Réussie `#0B8A6B`** · **Échec `#D9480F`** (fond clair `#FCEBE3`) · **Inscrite / cette année `#1F6FB2`** (halo `#1F6FB22E`) · **Jamais : bordure `#A3A7B4` dashed, texte `#8A8F9E`** · voie à faire `#D9D5CB` · bloqué `#C9C3B6`
- Accent ligne / section `#6D5CE8` · ambre `#C27A00` (texte `#9A6200`)
- Lignes secondaires : `#0E9F95` (NL), `#D63F8C` (EN) — en prod, une couleur par section.
Typo : Bricolage Grotesque 800 (titres, -0.015 à -0.04em), 700 (noms), 600 (boutons) ; JetBrains Mono 600 11px uppercase .14em (sur-titres), 11–11.5px (méta).
Rayons : 999px (pills), 24px (carte plan), 20px (cartes), 18px, 16px, 14px, 12px, 10px, 6px.
Espacements récurrents : 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 46px.
Ombres : tiroir `-30px 0 60px #1B1F2E26` ; palette `0 40px 80px #1B1F2E40`.

## Accessibilité
- Ne jamais coder l'état par la couleur seule : garder les glyphes ✓ ✕ ● ↻ et le texte de statut.
- Stations = vrais `<button>` avec `aria-label="Nom UE — statut"`.
- Tiroir et palette : focus piégé, Échap, retour du focus à l'élément d'origine.
- Contraste ≥ 4.5:1 pour le texte (vérifié avec les couleurs ci-dessus sur blanc / `#FAF9F5`).

## Impression
Bouton « Imprimer » : prévoir une feuille print (masquer en-tête sticky, palette, tiroir ; forcer la vue large du plan avec mise à l'échelle pour tenir en A4 paysage ; récap annuel sur la page suivante).

## Assets
Aucune image. Polices Google Fonts : Bricolage Grotesque, JetBrains Mono. Glyphes Unicode (✓ ✕ ● ↻ →). Le logo est en CSS (3 cercles).

## Fichiers
- `Suivi des élèves v3.dc.html` — prototype de référence (template en haut, logique `renderVals()` en bas)
- `support.js` — runtime nécessaire pour ouvrir le prototype dans un navigateur (ne pas porter)
