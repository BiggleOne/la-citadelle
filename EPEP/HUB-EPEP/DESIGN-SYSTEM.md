# Design System « La Copie » — EPEP Ixelles

Brief complet pour reproduire et étendre l'écosystème visuel des outils numériques de l'école
(Le Hub · La Plateforme · Décisions CC). À donner tel quel à Claude Code.

> **Univers :** la *copie d'école raffinée*. Papier, filet de marge, cachets et tampons de
> l'administration scolaire. Chaleureux, lisible, mémorable.
> **À éviter absolument :** le look SaaS générique (coins très arrondis partout, ombres floues
> diffuses, blanc clinique, dégradés tape-à-l'œil, dégradés violet/bleu).

---

## 0. Principe directeur

Une **famille**, plusieurs **salles**. Tout est identique d'une app à l'autre — la grammaire,
les polices, le papier, les cachets — **seule la couleur maître change** (portée par la sidebar
et les filets d'accent). Un utilisateur sait instantanément dans quelle app il se trouve, sans
jamais perdre ses repères ergonomiques.

Trois signatures rendent l'identité **impossible à confondre** :
1. **Le papier ruleé** + le **filet de marge corail** (la copie d'école).
2. **Les cachets / tampons** (Big Shoulders, légèrement tournés) pour dates, sceaux, statuts.
3. **Le couple typographique** éditorial + ultra-lisible.

---

## 1. Typographie — 3 rôles, jamais plus

Charger via Google Fonts :

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Newsreader:wght@400;500;600&family=Public+Sans:wght@400;500;600;700&family=Big+Shoulders+Display:wght@700;800;900&display=swap" rel="stylesheet">
```

| Rôle | Police | Usage | Interdit |
|---|---|---|---|
| **Éditorial** | `Newsreader` (serif) | Grands titres, noms d'écran | Pas dans les tableaux |
| **Lecture & données** | `Public Sans` | Corps, tableaux, formulaires, nav, descriptions | — |
| **Signature / tampon** | `Big Shoulders Display` 800–900 | Cachets, gros chiffres, labels de section EN CAPITALES | **Jamais** dans le texte courant |

Règles de lisibilité (ce qui règle la « lourdeur ») :
- Corps et données **en bas de casse**, interligne **≥ 1.55**.
- Chiffres de tableaux/stats : `font-variant-numeric: tabular-nums;`
- Les CAPITALES ne servent **que** aux tampons et labels de section (toujours en Big Shoulders).

---

## 2. Tokens couleur

```css
:root {
  /* ── Substrat (commun à TOUTES les apps, ne change jamais) ── */
  --paper:        #F5EFDD;   /* fond page */
  --paper-top:    #F7F1E0;   /* dégradé page, haut */
  --paper-bot:    #F2EBD8;   /* dégradé page, bas */
  --paper-card:   rgba(255,251,240,0.72); /* fond des cartes/tableaux sur le papier */
  --ink:          #1F1B16;   /* encre — texte principal, bordures */
  --ink-2:        #3E3A33;
  --ink-3:        #6B6453;   /* texte secondaire */
  --ink-4:        #8A8170;   /* labels, méta */
  --rule:         rgba(31,27,22,0.08);  /* hairlines de tableau */
  --rule-strong:  rgba(31,27,22,0.18);  /* séparateur d'en-tête */
  --card-border:  rgba(31,27,22,0.14);

  /* ── Accents SYSTÈME (partagés par toutes les apps) ── */
  --coral:        #F64B33;   /* filet de marge, CTA primaire, alertes */
  --yellow:       #FFC42E;   /* highlights, badges, hover de ligne (à 10%) */
  --green:        #1FA06A;   /* succès, progression terminée */

  /* ── Couleur MAÎTRE : définie par app (voir §5) ── */
  --salle:        #21317B;   /* exemple : Plateforme */
  --salle-deep:   #192459;
  --salle-text:   #E7E9F5;

  /* ── Mouvement ── */
  --ease: cubic-bezier(0.23, 1, 0.32, 1);
}
```

---

## 3. Layout Matrix (structure identique partout)

```
┌──────────────┬──────────────────────────────────────┐
│  SIDEBAR     │  MAIN — le papier (réglure + marge)   │
│  248px       │                                        │
│  dégradé de  │   [tampon kicker]                      │
│  la couleur  │   Titre éditorial (Newsreader)  [cachet date]
│  maître      │   ───────────────────────────────────  │
│  + trame     │   contenu (cartes, tableaux, stats)    │
│  + tampons   │                                        │
└──────────────┴──────────────────────────────────────┘
```

```css
.app   { display:grid; grid-template-columns:248px 1fr; height:100vh; background:var(--paper); }

/* MAIN = le papier : réglure horizontale + dégradé */
.main  {
  position:relative; overflow-y:auto;
  background:
    repeating-linear-gradient(180deg, transparent, transparent 33px,
      rgba(31,27,22,0.035) 33px, rgba(31,27,22,0.035) 34px),
    linear-gradient(180deg, var(--paper-top), var(--paper-bot));
}
.main-inner { position:relative; z-index:2; padding:34px 48px 48px 96px; max-width:1100px; }

/* FILET DE MARGE corail (vertical, comme un cahier) */
.margin-rule  { position:absolute; top:0; bottom:0; left:64px; width:2px;
                background:rgba(246,75,51,0.42); pointer-events:none; z-index:1; }
.margin-rule2 { position:absolute; top:0; bottom:0; left:60px; width:1px;
                background:rgba(246,75,51,0.18); pointer-events:none; z-index:1; }

/* GRAIN — overlay global */
.grain { position:fixed; inset:0; z-index:60; pointer-events:none;
         opacity:0.04; mix-blend-mode:multiply;
         background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
```

---

## 4. La sidebar (recette universelle)

```css
.sidebar {
  background: linear-gradient(178deg, var(--salle) 0%, var(--salle-deep) 100%);
  color: var(--salle-text);
  display:flex; flex-direction:column; padding:22px 16px 16px;
  position:relative; overflow:hidden;
}
/* trame de points par-dessus le dégradé */
.sidebar::before {
  content:''; position:absolute; inset:0; pointer-events:none;
  background-image: radial-gradient(rgba(255,255,255,0.5) 1.2px, transparent 1.5px);
  background-size: 9px 9px; opacity:0.09;
}
.sidebar > * { position:relative; }

/* Logo = TAMPON : carré, accent SYSTÈME (jamais la couleur maître), tourné, ombre dure */
.brand-logo {
  width:44px; height:44px; background:var(--coral); /* ou --yellow */
  border:2px solid var(--salle-deep); color:#FFF3EE;
  display:grid; place-items:center;
  font-family:'Big Shoulders Display',sans-serif; font-weight:900; font-size:17px;
  transform:rotate(-4deg); box-shadow:3px 3px 0 rgba(0,0,0,0.4);
}

/* Nav : item actif = fond translucide + puce accent système */
.nav-item        { display:flex; align-items:center; gap:11px; padding:10px 12px;
                   border-radius:8px; font-size:13.5px; color:var(--salle-text);
                   text-decoration:none; transition:background-color .2s var(--ease); }
.nav-item:hover  { background:rgba(255,255,255,0.10); }
.nav-item.active { background:rgba(255,255,255,0.16); color:#fff; font-weight:700; }
.nav-item.active .dot { width:7px; height:7px; border-radius:50%; background:var(--yellow); } /* ou --coral */
```

> **Règle d'or :** le logo-tampon et la puce active prennent toujours un **accent système**
> (corail ou jaune), **jamais** la couleur maître — c'est ce qui les fait ressortir.

---

## 5. Couleurs par application (la « salle »)

La couleur maître ne sert qu'à la **sidebar** et aux **filets d'accent** des cartes.
Tout le reste (papier, encre, marge corail, cachets) est commun.

### Applications existantes

| App | `--salle` | `--salle-deep` | `--salle-text` | Logo-tampon | Puce active |
|---|---|---|---|---|---|
| **Le Hub** (hall neutre) | `#2E2920` | `#191510` | `#ECE5D6` | corail `#F64B33` | jaune `#FFC42E` |
| **La Plateforme** (bleu marine) | `#2A3A8C` | `#192459` | `#E7E9F5` | corail `#F64B33` | corail `#F64B33` |
| **Décisions CC** (teal) | `#0F8C84` | `#0B6A64` | `#EAF6F4` | jaune `#FFC42E` | jaune `#FFC42E` |

> Le Hub utilise volontairement un **charbon neutre** : c'est le hall d'accueil, il ne rivalise
> pas avec les apps, il les présente. Les accents (bleu, teal) y apparaissent en confettis sur
> les cartes.

### Couleurs prêtes pour les FUTURES applications

Déjà harmonisées (sombres, saturées, distinctes entre elles et des trois ci-dessus).
Prends-en une par nouvelle app, dans l'ordre.

| Salle | `--salle` | `--salle-deep` | `--salle-text` |
|---|---|---|---|
| **Prune** | `#6A3F86` | `#4A2A60` | `#EFE7F4` |
| **Forêt** | `#2C6B43` | `#1A4A2C` | `#E6F1E8` |
| **Bordeaux** | `#8A2F3C` | `#5E1F28` | `#F6E6E8` |
| **Pétrole** | `#1E5F77` | `#133F50` | `#E4F0F4` |
| **Ocre brûlé** | `#A85A1E` | `#7A3F12` | `#F6EAD9` |

### Comment fabriquer une NOUVELLE couleur de salle soi-même

1. Choisir une teinte **sombre et saturée** (jamais pastel) — éviter le rouge pur (réservé au
   corail système) et le jaune (réservé au système).
2. `--salle`      = la teinte choisie.
3. `--salle-deep` = la même teinte **assombrie d'environ 18 % de luminosité**.
4. `--salle-text` = la même teinte poussée à **~94 % de luminosité, chroma très bas**
   (un blanc cassé légèrement teinté de la couleur).
5. Logo-tampon + puce active = corail OU jaune (accent système).

---

## 6. Composants signature

### Cachet / tampon
Pour : dates, sceaux de séance, statuts officiels.
```css
.cachet {
  border:2.5px solid var(--ink);       /* ou var(--salle) */
  padding:10px 16px 8px; text-align:center;
  transform:rotate(3deg);               /* alterner ±2 à 4deg */
  background:rgba(31,27,22,0.04);
  font-family:'Big Shoulders Display',sans-serif;
}
.cachet .big   { font-weight:900; font-size:40px; line-height:0.82; }
.cachet hr     { border:none; border-top:1.5px solid currentColor; margin:5px 0; }
.cachet .small { font-weight:800; font-size:12px; letter-spacing:0.08em; }
```

### Kicker / label de section (mini-tampon)
```css
.kicker {
  display:inline-flex; align-items:center; gap:8px;
  font-family:'Big Shoulders Display',sans-serif; font-weight:800;
  font-size:13px; letter-spacing:0.08em; text-transform:uppercase;
  color:var(--salle); border:1.5px solid var(--salle);
  padding:3px 9px; transform:rotate(-1.5deg);
}
```

### Statut estampillé (dans les tableaux)
```css
.stamp {
  font-family:'Big Shoulders Display',sans-serif; font-weight:800;
  font-size:13px; letter-spacing:0.07em; text-transform:uppercase;
  padding:3px 9px; border:1.5px solid; transform:rotate(-1.5deg);
}
.stamp.done   { color:var(--salle); border-color:var(--salle); background:rgba(15,140,132,0.07); }
.stamp.todo   { color:#A0967F; border-color:#C9C0AE; background:transparent; }
```

### Carte-objet (apps, boutons d'action)
```css
.card-object {
  background:var(--paper-card); border:1.5px solid var(--ink);
  border-top:4px solid var(--salle);      /* filet d'accent */
  box-shadow:4px 4px 0 rgba(31,27,22,0.16);
  padding:22px; transition:transform .15s var(--ease), box-shadow .15s var(--ease);
}
.card-object:hover { transform:translate(-3px,-3px); box-shadow:7px 7px 0 rgba(31,27,22,0.22); }
/* Titre en Newsreader, description en Public Sans */
```

### Bouton primaire (CTA)
```css
.btn-primary {
  background:var(--coral); color:#FFF7F0;
  border:2px solid var(--ink); box-shadow:3px 3px 0 var(--ink);
  padding:9px 16px; font-weight:700; font-size:13px; cursor:pointer;
  transition:transform .14s var(--ease), box-shadow .14s var(--ease);
}
.btn-primary:hover { transform:translate(-2px,-2px); box-shadow:5px 5px 0 var(--ink); }
```

### Stat card
```css
.stat { background:var(--paper-card); border:1px solid var(--card-border);
        border-top:3px solid var(--salle); padding:16px 18px; }
.stat .label { font-size:12.5px; color:var(--ink-4); font-weight:600; }
.stat .value { font-family:'Big Shoulders Display',sans-serif; font-weight:900;
               font-size:40px; line-height:1; margin-top:6px; }
```

### Tableau de données (zone de lecture — calme)
```css
.table        { background:var(--paper-card); border:1px solid var(--card-border); }
.table-head   { font-family:'Big Shoulders Display',sans-serif; font-weight:800;
                font-size:12px; letter-spacing:0.1em; text-transform:uppercase;
                color:var(--ink-4); border-bottom:1.5px solid var(--rule-strong); }
.table-row    { border-bottom:1px solid var(--rule);
                transition:background-color .18s var(--ease); }
.table-row:hover { background:rgba(255,196,46,0.10); }   /* hover jaune doux */
.table-row .name { font-size:15px; font-weight:600; color:var(--ink); }
/* catégorie = pastille pastel + point coloré ; statut = .stamp */
.pill { display:inline-flex; align-items:center; gap:9px; font-size:12.5px;
        font-weight:700; padding:5px 12px; border-radius:999px; }
.pill .dot { width:8px; height:8px; border-radius:50%; }
```

Pastilles de décision (Décisions CC) — fond / texte / point :
| Décision | bg | texte | point |
|---|---|---|---|
| Réussite | `#DEEFE4` | `#176A43` | `#1FA06A` |
| Prolongation | `#FBECCB` | `#8A5A10` | `#E0A21B` |
| Passage AN2 | `#DCEFEC` | `#0C6B64` | `#119C92` |
| Certification CEB | `#CFE8E5` | `#044F4C` | `#006B68` |
| Réorientation | `#FBE0DA` | `#A23218` | `#F64B33` |

---

## 7. Mouvement & micro-interactions (2026)

- **Un seul easing** partout : `cubic-bezier(0.23, 1, 0.32, 1)`.
- **Deux régimes de hover :**
  - *Objets* (cartes-app, boutons) → **lift** : `translate(-2/-3px)` + croissance de l'ombre dure.
  - *Zones de lecture* (lignes de tableau, items de nav) → **teinte douce** (pas de mouvement).
- Transitions courtes : 0.14–0.25 s.
- Respecter `@media (prefers-reduced-motion: reduce)` → couper transitions/animations.

---

## 8. Accessibilité

- Cibles tactiles ≥ 44px.
- `:focus-visible` visible (outline jaune `#FFC42E`, offset 2px).
- Lien d'évitement « Aller au contenu principal ».
- Contraste : texte encre `#1F1B16` sur papier `#F5EFDD` = OK ; textes secondaires ≥ `#6B6453`.
- Ne jamais coder une information par la seule couleur : un statut a un **libellé** (le tampon),
  une décision a un **texte** + un point coloré.

---

## 9. Checklist « est-ce bien La Copie ? »

- [ ] Sidebar en dégradé de la couleur maître + trame de points
- [ ] Logo-tampon (accent système, tourné, ombre dure)
- [ ] Papier ruleé + **filet de marge corail** dans le `<main>`
- [ ] Titres en `Newsreader`, données en `Public Sans` tabulaire, tampons en `Big Shoulders`
- [ ] Au moins un **cachet** (date / sceau / statut)
- [ ] Cartes-objet à ombre dure + hover lift ; tableaux calmes à hairlines + hover doux
- [ ] Grain global discret
- [ ] Aucun coin très arrondi, aucune ombre floue diffuse, aucun dégradé décoratif
