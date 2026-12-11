# INSTRUCTIONS CLAUDE CODE — Refonte UI « La Copie » (EPEP Ixelles)

> **Objectif :** appliquer le design system « La Copie » (registre arrondi + signatures maison)
> à toutes les pages de l'application. Style : *copie d'école raffinée* — papier chaud, filet de
> marge corail, cachets assouplis, titres éditoriaux — MAIS confortable et arrondi (pas le riso lourd).
>
> **⚠️ DEUX FICHIERS À UTILISER ENSEMBLE :**
> 1. **`Reference-EPEP-La-Copie.html`** = le code HTML/CSS exact. **COPIE LE CSS ET LE MARKUP DE CE
>    FICHIER. Ne réinvente aucune valeur** (couleurs, rayons, ombres, paddings sont déjà calibrés).
> 2. **Ce fichier** = la liste de contrôle de TOUT ce qui doit être appliqué, élément par élément.
>
> **⚠️ MÉTHODE OBLIGATOIRE (parce que tu oublies des choses) :** travaille **page par page** et,
> pour chaque page, **coche toute la checklist §6 avant de passer à la suivante**. Ne déclare une
> page terminée que si les 14 points sont vérifiés. Si un composant n'existe pas dans la page,
> écris-le en commentaire « non applicable » plutôt que de l'ignorer silencieusement.

---

## 1. Mise en place (à faire une seule fois)

1. Copier le bloc `<style>` complet de `Reference-EPEP-La-Copie.html` dans la feuille de styles
   globale (ou un fichier `design-system.css` importé partout). Il contient **toutes** les classes :
   `.sidebar .nav .brand-logo .main .margin-rule .kicker .stamp .h1 .btn .chip .seg .stat .card
   .field .prog .ssel .srem .grain`.
2. Charger les 3 polices dans le `<head>` de chaque page :
   ```html
   <link rel="preconnect" href="https://fonts.googleapis.com">
   <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
   <link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,wght@0,400;0,500;0,600;1,500&family=Public+Sans:wght@400;500;600;700&family=Big+Shoulders+Display:wght@700;800;900&display=swap" rel="stylesheet">
   ```
3. Ajouter `<div class="grain"></div>` une fois en haut du `<body>` (overlay de grain global).
4. Structure de page commune :
   ```html
   <div class="app">
     <div class="side-wrap"><aside class="sidebar"> … </aside></div>
     <main class="main">
       <div class="margin-rule"></div><div class="margin-rule2"></div>
       <div class="main-inner"> … contenu de la page … </div>
     </main>
   </div>
   ```

---

## 2. Les 3 rôles typographiques (RESPECTER STRICTEMENT)

| Police | Sert à | Ne JAMAIS utiliser pour |
|---|---|---|
| **Newsreader** (serif) | Grands titres `.h1`, noms de fonction, titres de projet, nom dans le logo | Le corps, les tableaux |
| **Public Sans** | Corps, nav, boutons, champs, descriptions, données | — |
| **Big Shoulders Display** (900) | Gros chiffres de stats, cachets/tampons (`.kicker`, `.stamp`), logo | Le texte courant |

- Corps & données : interligne ≥ 1.5, bas de casse.
- Chiffres alignés (tableaux) : `font-variant-numeric: tabular-nums;`

---

## 3. Couleur par application — CHANGER SEULEMENT 6 VARIABLES

La couleur maître ne touche QUE : la sidebar, les filets `border-top` des stats/cartes, les
pastilles `.stamp.done` et `.ssel.filled`, les barres de progression, l'état actif des chips/nav.
Tout le reste (papier, encre, marge corail, accents système) est **commun**.

```css
:root{
  /* … garder tout le bloc substrat + accents système … */
  --salle:#3A4D9E; --salle-deep:#26336F; --salle-ink:#26336F;
  --salle-tintbg:#E7E9F6; --salle-tintbd:#B9C0E4; --salle-text:#E7E9F5;
}
```

| App | `--salle` | `--salle-deep` | `--salle-ink` | `--salle-tintbg` | `--salle-tintbd` | `--salle-text` |
|---|---|---|---|---|---|---|
| **La Plateforme** (bleu) | `#3A4D9E` | `#26336F` | `#26336F` | `#E7E9F6` | `#B9C0E4` | `#E7E9F5` |
| **Décisions CC** (teal) | `#119C92` | `#0C7A72` | `#0C6B64` | `#E3F4F2` | `#9FD9D3` | `#EAF6F4` |
| **Le Hub** (charbon) | `#3A352C` | `#26221B` | `#3A352C` | `#EDE7DA` | `#D8CFBC` | `#ECE5D6` |

**Futures apps** (reprendre une teinte et dériver les 6 variantes au même principe) :
Prune `#6A3F86` · Forêt `#2C6B43` · Bordeaux `#8A2F3C` · Pétrole `#1E5F77` · Ocre `#A85A1E`.
Méthode : `--salle` = teinte ; `--salle-deep` ≈ −18 % luminosité ; `--salle-ink` = version lisible
sur fond clair ; `--salle-tintbg` = très clair ; `--salle-tintbd` = clair ; `--salle-text` = quasi-blanc teinté.

---

## 4. Spécification élément par élément

**Sidebar** — `padding:16px` autour (elle flotte), panneau `border-radius:22px`, dégradé
`--salle → --salle-deep`, trame de points en `::before`, logo = `.brand-logo` (carré arrondi 14px,
fond **corail**, `rotate(-4deg)`, ombre corail douce — **jamais** la couleur maître sur le logo),
nom en **Newsreader**, item actif `.active` (fond blanc translucide arrondi + puce corail),
bouton Support + version en bas.

**Bandeau d'en-tête** — `.kicker` (mini-cachet tourné) → `.h1` Newsreader (un mot en `<em>` corail)
→ `.lead`. Boutons d'action `.btn` (corail plein) + `.btn-ghost`.

**Filet de marge** — `.margin-rule` + `.margin-rule2` à gauche du `.main`, contenu en
`.main-inner` avec `padding-left:74px` pour passer au-delà de la marge. NE PAS oublier : c'est une
signature clé.

**Stats** — `.stat`, gros chiffre **Big Shoulders** coloré, `border-top` 3px de la couleur
(salle / vert / corail selon le sens).

**Cartes** — `.card` (fond `--card`, radius 16px, ombre douce). Hover = `translateY(-2px)` +
ombre plus profonde. Cartes secondaires : fond `--card-2`.

**Cachets / statuts** — `.stamp.todo` (jaune « À cadrer / en cours ») · `.stamp.done` (teinte salle
« Actée / validé »). Toujours **Big Shoulders**, arrondi léger 7px, `rotate(-1.5deg)`.

**Chips de filtre** — `.chip` pilule ; actif = fond couleur salle.
**Toggle** — `.seg` (segmented, fond papier, onglet actif en carte claire).
**Recherche / inputs** — `.field`, toujours `spellcheck="false"`.
**Progression** — `.prog` barre pleine arrondie + `.prog-val` Big Shoulders.

**Listes déroulantes (data-entry, ex. Décisions CC)** — `.ssel`. **Toutes visibles en ligne**,
PAS d'accordéon, PAS de boîtes grises encadrées. Vide = crème neutre ; rempli = ajouter la classe
`filled` (pastille teintée). `<textarea class="srem" spellcheck="false">` pour les remarques.
Ligne dont la décision est posée → ajoute une classe d'état (carte claire + avatar coloré + ✓ actif).

---

## 5. Mouvement

- Un seul easing partout : `cubic-bezier(0.23, 1, 0.32, 1)` (déjà dans `--ease`).
- Cartes hover : `translateY(-1 à -2px)` + ombre. CTA hover : `translateY(-2px)` + ombre colorée.
- Transitions 0.16–0.20 s. Respecter `@media (prefers-reduced-motion: reduce)` (couper transforms).

---

## 6. CHECKLIST par page (cocher les 14 AVANT de passer à la page suivante)

- [ ] 1. Bloc `<style>` du design system présent ; 3 polices chargées ; `<div class="grain">` posé.
- [ ] 2. Structure `.app > .side-wrap/.sidebar + .main/.main-inner` en place.
- [ ] 3. Sidebar : arrondie + flottante + dégradé salle + trame de points.
- [ ] 4. Logo `.brand-logo` corail, tourné (PAS la couleur maître). Nom en Newsreader.
- [ ] 5. Item de nav actif stylé (`.active` + puce corail).
- [ ] 6. **Filet de marge corail** présent + `main-inner` en `padding-left:74px`.
- [ ] 7. Fond papier ruleé (pas de blanc nu, pas de gris froid).
- [ ] 8. Titres en Newsreader ; gros chiffres en Big Shoulders ; corps en Public Sans.
- [ ] 9. Au moins un cachet (`.kicker` et/ou `.stamp`) là où il y a un label/statut.
- [ ] 10. Cartes `.card` arrondies + ombres douces + hover lift (aucun angle vif, aucune ombre dure).
- [ ] 11. Chips/onglets/boutons aux styles `.chip` / `.seg` / `.btn` (pas de boutons par défaut).
- [ ] 12. Listes déroulantes en `.ssel` (toutes visibles, état `filled` câblé en JS). Pas de mur gris.
- [ ] 13. Tous les `<input>`/`<textarea>` ont `spellcheck="false"`.
- [ ] 14. Couleur maître = SEULEMENT via les 6 variables `--salle*` (rien codé en dur ailleurs).

---

## 7. À NE PAS FAIRE (erreurs déjà observées)

- ❌ Garder le titre géant **tout en capitales condensées** (Big Shoulders en titre courant) → lourd.
- ❌ Boîtes à **angles vifs + ombres dures portées + trame de demi-teinte** sur chaque carte.
- ❌ **Barres de progression pointillées / segmentées** → utiliser `.prog` pleine arrondie.
- ❌ Empiler des **menus déroulants encadrés gris** → utiliser `.ssel` (discret au repos).
- ❌ Cacher des champs derrière un **accordéon** (ralentit la saisie classe entière).
- ❌ Fonds **blanc pur ou gris froid** → toujours le papier chaud `--paper` / `--card`.
- ❌ Mettre la **couleur maître sur le logo** → le logo est corail.
- ❌ Oublier le **filet de marge** ou le **grain** (ce sont les signatures qui rendent l'UI « EPEP »).
- ❌ Polices Inter / Roboto / Arial.
