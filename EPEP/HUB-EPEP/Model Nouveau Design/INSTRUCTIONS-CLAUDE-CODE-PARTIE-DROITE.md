# INSTRUCTIONS CLAUDE CODE — PARTIE DROITE (contenu principal)

> **À lire APRÈS avoir stylé la sidebar.** La sidebar est terminée — **NE PLUS Y TOUCHER.**
> Ce fichier ne concerne QUE le contenu à droite (la zone `<main>`).
> Utilise toujours `Reference-EPEP-La-Copie.html` comme source du CSS (les classes existent déjà).

---

## ⚠️ Pourquoi tu bloques, et la méthode imposée

Tu styles la sidebar puis tu t'arrêtes parce que le contenu de droite est gros et éclaté.
**Interdiction de t'arrêter après la sidebar.** Tu dois traiter le `<main>` **section par section**,
dans cet ordre, et **annoncer après chaque section : « section X faite, je passe à X+1 »** jusqu'à
ce que les 7 sections soient faites.

### Méthode obligatoire
1. Vérifie d'abord que la zone de droite est bien enveloppée :
   ```html
   <main class="main">
     <div class="margin-rule"></div><div class="margin-rule2"></div>
     <div class="main-inner">
       <!-- TOUT le contenu de droite va ICI -->
     </div>
   </main>
   ```
   Si ce n'est pas le cas, crée cette enveloppe AVANT tout le reste. C'est elle qui pose le
   **papier ruleé + le filet de marge corail**. Sans elle, la droite reste « nue ».
2. Traite ensuite les 7 sections ci-dessous **une par une, de haut en bas**.
3. Pour chaque élément : repère le markup existant → applique la classe indiquée → vérifie le rendu.
4. Ne déclare la page finie que lorsque les 7 sections + la checklist en bas sont cochées.

---

## Les 7 sections du contenu de droite (dans l'ordre)

### Section 1 — En-tête de page
- Le petit label au-dessus du titre (ex. « Groupes métier ») → **`<span class="kicker">`**.
- Le grand titre → **`<h1 class="h1">`** (Newsreader). Mets **un seul mot en `<em>`** pour l'accent corail.
- Le sous-titre → **`<p class="lead">`**.
- Les boutons d'action (Nouveau projet / Nouveau PV) → **`<button class="btn">`** (corail plein) et
  **`<button class="btn btn-ghost">`** (secondaire).
- Le bloc utilisateur en haut à droite (nom + Déconnexion) → **`<div class="card">`** compacte.

### Section 2 — Cartes de catégorie / onglets (ex. « Cours Généraux », « PP Bois »…)
- Chaque tuile → **`<div class="card">`** avec `padding:16px 18px`, largeur fixe (~182px), en flex-row
  scrollable horizontalement (`display:flex; gap:12px; overflow-x:auto`).
- Titre de la tuile → **Newsreader** `font-size:18px`.
- Le petit tag dans la tuile (ex. « CG », « BOIS ») → **`<span class="stamp done">`** (cachet tourné).
- ❌ Surtout PAS de boîtes noires/marine à angles vifs avec trame de points (l'ancien style).

### Section 3 — Barre de recherche
- → **`<div class="field">`** avec un `<input type="text" spellcheck="false">` à l'intérieur.

### Section 4 — Rangée de statistiques (Projets total / En cours / Terminés / PV créés)
- Chaque carte → **`<div class="stat">`**. Le chiffre → **`<div class="v">`** (Big Shoulders, gros).
  Le libellé → **`<div class="l">`**.
- Couleur du `border-top` et du chiffre selon le sens : salle (neutre/total), `--green` (terminés),
  `--coral` (PV). Voir l'exemple exact dans le fichier de référence.
- ❌ PAS de cartes à bord épais + ombre dure.

### Section 5 — Filtres par discipline (Toutes / PP / Mathématiques…)
- Chaque filtre → **`<button class="chip">`** ; le filtre actif → **`<button class="chip active">`**.
- Conteneur : `display:flex; gap:8px; flex-wrap:wrap;` + séparateur bas `border-bottom:1px dashed var(--rule)`.

### Section 6 — Bascule Projets / PV Réunions
- → **`<div class="seg">`** contenant deux `<button>`, l'actif portant la classe `active`.

### Section 7 — Liste des projets / PV (et tableaux de saisie)
- Chaque projet → **`<div class="card">`** (fond `--card-2`).
  - Titre → Newsreader 17px ; auteur → `color:var(--ink-3)`.
  - Le badge de statut (ex. « À cadrer ») → **`<span class="stamp todo">`**.
  - La barre de progression → **`<div class="prog"><i style="width:XX%"></i></div>`** + **`<span class="prog-val">`** (Big Shoulders). ❌ PAS de barres pointillées.
- **Si la page contient un tableau de SAISIE (listes déroulantes, ex. Décisions CC) :**
  - chaque `<select>` → classe **`ssel`** ; ajoute **`filled`** en JS quand une valeur est choisie.
  - les `<textarea>` de remarque → classe **`srem`** + **`spellcheck="false"`**.
  - garde **toutes les listes visibles en ligne** (pas d'accordéon, pas de boîtes grises).

---

## Astuce si tu manques de contexte / tu t'épuises
Si le `<main>` est trop long pour être traité d'un coup, demande explicitement :
« colle-moi le markup de la **section N** » et convertis **uniquement** cette section, puis enchaîne.
Ne réécris jamais toute la page d'un bloc : convertis section par section, c'est ce qui évite que
tu t'arrêtes après la sidebar.

---

## CHECKLIST — contenu de droite (cocher les 9 avant de finir)

- [ ] 0. La zone droite est dans `<main class="main"> … <div class="main-inner">` (papier + marge corail visibles).
- [ ] 1. En-tête : `.kicker` + `.h1` Newsreader (1 mot `<em>`) + `.lead` + boutons `.btn`/`.btn-ghost`.
- [ ] 2. Tuiles de catégorie en `.card` arrondies + tag en `.stamp` (plus de boîtes vives à trame).
- [ ] 3. Recherche en `.field` (input `spellcheck="false"`).
- [ ] 4. Stats en `.stat` (chiffres Big Shoulders, `border-top` coloré selon le sens).
- [ ] 5. Filtres en `.chip` / `.chip.active`.
- [ ] 6. Bascule en `.seg`.
- [ ] 7. Cartes projet en `.card` + statut `.stamp.todo` + progression `.prog` pleine.
- [ ] 8. Tableaux de saisie : `<select class="ssel">` (état `filled` câblé) + `<textarea class="srem" spellcheck="false">`, tout en ligne.
- [ ] 9. Aucun reste de l'ancien style à droite (angles vifs, ombres dures, trame de points, tout-capitales, gris froid).
```
```
