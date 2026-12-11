# Instructions Claude Code — Décisions CC, registre ARRONDI

> À donner à Claude Code avec le fichier **`Reference-Arrondi-La-Copie.html`**.
> Ce fichier de référence contient le **HTML/CSS exact à copier** (sidebar arrondie +
> tableau de saisie à listes déroulantes douces). **Copie le code, ne le réinvente pas.**

---

## Prompt à coller

> Refais l'interface de **Décisions CC** dans le style « La Copie — registre arrondi ».
> **Copie le HTML et le CSS depuis `Reference-Arrondi-La-Copie.html`** — c'est l'implémentation
> de référence, ne devine pas les valeurs.
>
> Exigences précises :
> 1. **Sidebar arrondie et flottante** : un panneau à coins arrondis (rayon 20px) avec une marge
>    autour, dégradé de la couleur de l'app (teal), trame de points discrète, ombre douce. Logo =
>    pastille **claire** (pas la couleur maître). Item de nav actif = fond blanc translucide arrondi
>    + petite puce jaune. Bloc de pied arrondi en bas.
> 2. **Tout est arrondi et doux** : cartes blanc-crème (rayon 16px), ombres légères diffuses
>    (`0 4px 16px rgba(42,38,32,.06)`), aucun angle vif, aucune ombre dure, aucun tampon.
> 3. **Tableau de saisie = lignes-cartes** : chaque élève est une carte arrondie qui se soulève
>    légèrement au survol (`translateY(-1px)` + ombre plus marquée).
> 4. **Listes déroulantes douces, toutes visibles en ligne** (NE PAS les cacher derrière un
>    accordéon, NE PAS faire un mur de boîtes grises) :
>    - `<select>` arrondi (rayon 11px), fond crème au repos, chevron SVG custom.
>    - **Vide** = fond crème neutre, texte gris.
>    - **Rempli** = fond teal très clair, bordure teal claire, texte teal, gras → ajoute la classe
>      `filled` au `<select>` en JS quand une valeur est choisie.
>    - Focus = bordure teal + halo `box-shadow 0 0 0 3px rgba(17,156,146,.16)`.
>    - Ligne dont la décision principale est posée → classe `done` (carte blanche, bordure teal,
>      avatar teal, bouton ✓ teal).
> 5. **Champ remarque** : `<textarea>` arrondi avec **`spellcheck="false"`** (obligatoire, sinon
>    le navigateur affiche des vagues rouges sous le français).
> 6. **Polices** : titres `Hanken Grotesk` (800), texte/données `Public Sans`. Pas de Inter/Roboto.

---

## Tokens (déjà en haut du fichier de référence)

```css
:root{
  --bg:#EFE8DC; --card:#FFFDFA; --field:#FBF7EF; --field-bd:#E7DFCF;
  --ink:#22302E; --ink-2:#6E685C; --ink-3:#9A9082; --hairline:#F0E9DC;
  --coral:#F2994A; --yellow:#FFC42E;

  /* Couleur MAÎTRE par app — Décisions CC (teal) : */
  --salle:#119C92; --salle-deep:#0C7A72; --salle-ink:#0C6B64;
  --salle-tintbg:#E3F4F2; --salle-tintbd:#9FD9D3; --salle-text:#EAF6F4;

  --ease:cubic-bezier(0.23,1,0.32,1);
  --r-lg:20px; --r-md:16px; --r-sm:11px;
}
```

### Couleur maître par application (change SEULEMENT ces variables)

| App | `--salle` | `--salle-deep` | `--salle-ink` | `--salle-tintbg` | `--salle-tintbd` | `--salle-text` |
|---|---|---|---|---|---|---|
| **Décisions CC** (teal) | `#119C92` | `#0C7A72` | `#0C6B64` | `#E3F4F2` | `#9FD9D3` | `#EAF6F4` |
| **La Plateforme** (bleu) | `#3A4D9E` | `#28367A` | `#28367A` | `#E7E9F6` | `#B9C0E4` | `#E7E9F5` |
| **Le Hub** (charbon) | `#3A352C` | `#28241D` | `#3A352C` | `#EDE7DA` | `#D8CFBC` | `#ECE5D6` |

> Pour les futures apps, reprends les couleurs « salle » du `DESIGN-SYSTEM.md` (Prune, Forêt,
> Bordeaux, Pétrole, Ocre) et calcule les 6 variantes sur le même principe : `--salle` = teinte ;
> `--salle-deep` ≈ −18 % luminosité ; `--salle-ink` = version lisible sur fond clair ;
> `--salle-tintbg` = très clair ; `--salle-tintbd` = clair ; `--salle-text` = quasi-blanc teinté.

---

## Rayons (cohérence des arrondis)

| Élément | Rayon |
|---|---|
| Sidebar, gros blocs | **20px** |
| Cartes-lignes, stat, modales | **16px** |
| Champs (`select`, `textarea`), items de nav, avatars | **11–13px** |
| Chips de filtre, badges, boutons pleins | **999px** (pilule) / **13px** (CTA) |

## Mouvement

- Un seul easing : `cubic-bezier(0.23, 1, 0.32, 1)`.
- Cartes-lignes au survol : `translateY(-1px)` + ombre plus profonde.
- CTA au survol : `translateY(-2px)` + ombre colorée plus large.
- Transitions 0.16–0.18 s. Respecter `prefers-reduced-motion`.

## À NE PAS faire (erreurs déjà rencontrées)

- ❌ Empiler 5–6 menus déroulants **encadrés de gris** côte à côte (mur dense, illisible).
- ❌ Cacher les champs derrière un accordéon (ralentit la saisie classe entière).
- ❌ Angles vifs, ombres dures portées, tampons — c'est l'autre registre, pas celui-ci.
- ❌ Oublier `spellcheck="false"` sur les `textarea` → vagues rouges sous le texte français.
- ❌ Mettre la couleur maître sur le logo (le logo doit être une pastille CLAIRE).
