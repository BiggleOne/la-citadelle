# INSTRUCTIONS CLAUDE CODE — FORMULAIRES UNIQUEMENT

> **Périmètre strict : tu ne touches QUE les formulaires.** Pas la sidebar, pas les tableaux,
> pas les cartes de dashboard, pas la navigation. **Uniquement** les champs de saisie, leurs
> labels, leurs conteneurs (modales/panneaux) et leurs boutons d'action.
>
> Source du code : **`Reference-FORMULAIRES-La-Copie.html`** — copie les classes
> `.lbl .inp .ta .sel .frow .btn .btn-ghost .modal*` telles quelles. N'invente aucune valeur.

---

## ÉTAPE 1 — D'ABORD : trouver TOUS les formulaires (ne rien convertir encore)

Avant toute modification, **dresse la liste complète** des formulaires du projet. Cherche dans
tout le code source les signaux suivants et **liste chaque endroit trouvé** (fichier + nom) :

- balises `<form>`,
- composants dont le nom contient : `Form`, `Modal`, `Dialog`, `Drawer`, `Create`, `Edit`,
  `New`, `Nouveau`, `Nouvelle`, `Ajouter`, `Formulaire`,
- groupes de `<input>`, `<textarea>`, `<select>` (2 champs ou plus côte à côte),
- boutons « Enregistrer », « Créer », « Ajouter », « Valider », « Soumettre », « Annuler ».

**Termine cette étape par un tableau récapitulatif** : `| # | Formulaire | Fichier | Nb de champs |`
puis demande-moi : « Voici les N formulaires trouvés, je commence par le n°1 ? »
**Ne passe à l'étape 2 qu'après avoir affiché cette liste.**

> Commandes utiles pour ne rien rater (exemples) :
> `grep -rniE "<form|Modal|Dialog|Nouveau|Nouvelle|Ajouter|Formulaire" src/`
> `grep -rniE "<input|<textarea|<select|Enregistrer|Annuler|Valider" src/`

---

## ÉTAPE 2 — Convertir, un formulaire à la fois

Pour CHAQUE formulaire de la liste, applique exactement ceci, puis annonce
« Formulaire n°X converti » avant de passer au suivant :

1. **Chaque label** de champ → `class="lbl"` (Big Shoulders, couleur `--salle-ink`).
   Astérisque d'obligation → `<span class="req">*</span>`.
2. **Chaque `<input>`/champ texte** → `class="inp"`.
3. **Chaque `<textarea>`** → `class="ta"` + **`spellcheck="false"`** (obligatoire, sinon vagues rouges).
4. **Chaque `<select>`** → `class="sel"`.
5. **Regrouper les champs courts** (Date, Durée, Matière, etc.) sur une même rangée avec
   `<div class="frow c2">` ou `c3` au lieu de les empiler → le formulaire est plus court.
6. **Boutons d'action — RÈGLE NON NÉGOCIABLE :**
   - le bouton qui **enregistre / crée / valide** = `class="btn"` (corail plein, action principale).
   - le bouton **Annuler / Fermer** = `class="btn-ghost"` (contour discret).
   - ❌ **Ne jamais inverser** (erreur déjà vue : Annuler en plein corail et Enregistrer délavé).
   - Footer : `display:flex; justify-content:flex-end; gap:10px;`.
7. **Si le formulaire est dans une modale** → enveloppe avec `.overlay > .modal` et la structure
   `.modal-head` (kicker + titre Newsreader + `.modal-close`) / `.modal-body` (scrollable) /
   `.modal-foot` (les 2 boutons). Voir l'exemple 2 du fichier de référence.
8. **Couleur de l'app** : ne change QUE les variables `--salle / --salle-ink / --salle-tintbd`
   en haut du CSS (Plateforme = bleu `#3A4D9E` / `#26336F` ; Décisions CC = teal `#119C92` /
   `#0C6B64` / `#9FD9D3` ; Hub = charbon `#3A352C`). Rien d'autre codé en dur.

---

## CHECKLIST par formulaire (cocher avant de passer au suivant)

- [ ] Tous les labels en `.lbl` (couleur de la salle, pas une autre teinte).
- [ ] Tous les `input`/`textarea`/`select` en `.inp`/`.ta`/`.sel`.
- [ ] Tous les `textarea` ont `spellcheck="false"`.
- [ ] Champs courts regroupés en `.frow c2/c3` (formulaire pas inutilement long).
- [ ] Bouton d'enregistrement = `.btn` corail ; Annuler = `.btn-ghost`. **Pas inversés.**
- [ ] Si modale : structure `.overlay/.modal/.modal-head/.modal-body/.modal-foot`, titre Newsreader.
- [ ] Fond des champs = crème `--field` (jamais blanc pur ni gris froid).
- [ ] Couleur via variables `--salle*` uniquement.

---

## À NE PAS FAIRE

- ❌ Toucher à autre chose que les formulaires.
- ❌ Commencer à convertir avant d'avoir affiché la liste complète (étape 1).
- ❌ Inverser les boutons (Enregistrer doit être le corail plein).
- ❌ Empiler 6 champs courts à la verticale au lieu de les grouper sur une rangée.
- ❌ Oublier `spellcheck="false"` sur les zones de texte.
- ❌ Laisser des champs blanc pur / gris froid (toujours le crème `--field`).
- ❌ Mettre les labels en teal sur une page Plateforme (ils suivent `--salle-ink`).
