---
name: document-bilal
description: |
  Skill de création de documents (Word/DOCX, PDF, PowerPoint/PPTX, Excel/XLSX) avec standards visuels personnalisés.
  NE PAS utiliser automatiquement. Utiliser UNIQUEMENT si Mouncef demande explicitement d'activer ce skill,
  par exemple avec les mots : "utilise document-bilal", "active le skill", "/document-bilal", ou toute demande
  explicite de passer par ce skill pour créer un document.
  Ne jamais déclencher sur une simple demande de document sans mention explicite du skill.
---

# Document Bilal — Skill de création de documents

Ce skill encadre la création de tout document produit pour Mouncef. Il s'applique systématiquement
au-dessus des skills de format (docx, pdf, pptx, xlsx) et impose des standards de qualité,
de cohérence visuelle et de processus.

---

## 1. Processus obligatoire — NE JAMAIS DÉROGER

### Étape 1 — Questions de contexte (TOUJOURS en premier)

Avant toute génération, poser des questions pour comprendre :
- Le **destinataire** (élèves, direction, jury académique, partenaires externes…)
- L'**usage** (impression, projection, envoi par mail, dépôt Moodle…)
- Le **ton attendu** (formel, pédagogique, administratif, académique)
- Le **contenu disponible** (textes déjà rédigés, données, structure existante)
- Les **contraintes spécifiques** (nombre de pages, logo à intégrer, langue…)

Ne pas tout poser d'un coup si ce n'est pas nécessaire — adapter les questions au contexte.

### Étape 2 — Vérification de cohérence et regard critique

Avant de proposer quoi que ce soit, analyser la demande et signaler :
- Les **incohérences** détectées (ex. : contenu trop dense pour le format demandé, ton inadapté au destinataire)
- Les **améliorations possibles** que Mouncef n'a pas demandées mais qui rendraient le document meilleur
- Les **ajustements recommandés** sur la structure, le fond ou la forme

Ne pas suivre la demande aveuglément. Si quelque chose peut être mieux fait autrement, le dire clairement et expliquer pourquoi — même si Mouncef ne l'a pas demandé.

### Étape 3 — Signalement des ambiguïtés

Ne jamais combler seul une information manquante ou ambiguë. Si un élément du contenu est flou, contradictoire ou incomplet, le signaler explicitement et demander à Mouncef de trancher avant de continuer.

### Étape 4 — Prévisualisation de la structure

Avant de générer, présenter une **prévisualisation textuelle** du document :
- Titres et sous-titres prévus
- Sections et leur contenu résumé
- Tableaux ou éléments visuels envisagés
- Nombre de pages estimé

Attendre la confirmation explicite de Mouncef ("ok", "vas-y", "génère", etc.) avant de produire quoi que ce soit.
Ne jamais générer de manière anticipée.

### Étape 5 — Correction orthographique

Avant de générer, relire et corriger tout le contenu textuel :
- Orthographe, grammaire, ponctuation, syntaxe
- Accords (genre, nombre, temps)
- Cohérence terminologique (ne pas mélanger les termes d'un même concept)
- Style : phrase courtes et claires, pas de répétitions inutiles

### Étape 6 — Application du skill Humanizer

Lire `/mnt/skills/user/humanizer/SKILL.md` et appliquer les règles sur tous les textes produits :
- Supprimer les formules IA reconnaissables (poids excessif, -ing analytique, langue promotionnelle)
- Varier la longueur des phrases
- Adapter le ton au contexte (ne pas sonner générique)
- Faire le double-pass final : "Qu'est-ce qui sonne encore IA ?" → corriger

### Étape 7 — Génération via le skill de format approprié

Lire le skill correspondant au format demandé :
- Word → `/mnt/skills/public/docx/SKILL.md`
- PDF → `/mnt/skills/public/pdf/SKILL.md`
- PowerPoint → `/mnt/skills/public/pptx/SKILL.md`
- Excel → `/mnt/skills/public/xlsx/SKILL.md`

Appliquer les instructions du skill de format, en superposant les standards visuels ci-dessous.

---

## 2. Standards visuels — Palette et typographie

### Philosophie visuelle

Sobre et propre. Pas minimaliste au sens vide, pas chargé. Une seule couleur institutionnelle travaillée en profondeur avec ses dérivés. L'espace blanc fait partie du design. Rien de superflu, rien de générique. Éviter absolument les mises en page symétriques et prévisibles (titre centré, sections empilées, pied de page standard) — c'est le réflexe par défaut à casser.

### Palette — Charte commune d'Ixelles

Couleur unique de base : teal Ixelles `#00928E`. Toute la palette en est dérivée. Ne jamais utiliser de palettes génériques Claude.

| Rôle | Nom | Hex |
|---|---|---|
| Principale | Teal Ixelles | `#00928E` |
| Foncé — fonds forts, titres inversés | Teal profond | `#006B68` |
| Très foncé — contraste maximal | Teal nuit | `#004A47` |
| Clair — fonds légers, zones secondaires | Teal pâle | `#E0F4F3` |
| Neutre — fond de page | Blanc cassé | `#F7F5F2` |
| Texte principal | Anthracite | `#2C2C2C` |
| Texte secondaire / labels | Gris moyen | `#6B6B6B` |
| Accent chaud ponctuel | Sable | `#E8DCC8` |

Règles d'usage :
- Texte blanc sur teal profond ou nuit uniquement — jamais sur teal principal (contraste insuffisant)
- Le sable uniquement en petite quantité pour réchauffer si nécessaire
- Une seule zone de couleur forte par document — le reste respire

### Typographie — Charte Ixelles

| Usage | Police | Style |
|---|---|---|
| Titres principaux | **Expletus Sans** | Bold |
| Sous-titres | **Expletus Sans** | Regular |
| Corps de texte | **Montserrat** | Regular |
| Labels / données | **Montserrat** | SemiBold |
| Légendes / notes | **Montserrat** | Light Italic |

Ne jamais utiliser : Times New Roman, Arial, Calibri, Helvetica, Inter, Lato, DM Sans, Plus Jakarta Sans.
Si Expletus Sans n'est pas disponible dans l'environnement de génération, le signaler à Mouncef.

### Style de mise en page

- Pas de décorations inutiles : pas de filets partout, pas de bordures sur chaque cellule, pas d'ombres
- L'espace blanc est actif : marges et espacements font partie du design
- Hiérarchie par taille et poids typographique, pas par multiplication des couleurs
- Alignement strict sur une grille cohérente — jamais de centrage systématique
- Chercher l'asymétrie, les zones de poids visuel différent, la tension entre plein et vide

---

## 3. Standards de mise en page

### Règle anti-coupure (Word, PDF, Excel)

- Un titre ne doit jamais être seul en bas de page (orphelin)
- Un tableau ne doit jamais être coupé au milieu d'une ligne de données
- Une section logique (ex. : une activité, un critère d'évaluation) doit tenir sur la même page
- Dans Word : utiliser "Conserver avec le suivant" et "Éviter veuves et orphelines"
- Dans Excel : définir les sauts de page manuellement pour que chaque bloc soit cohérent

### Structure des documents

- Hiérarchie claire : titre principal → sous-titres → corps → notes
- Marges cohérentes (2,5 cm standard sauf contrainte)
- Espacement aéré entre les sections (ne pas compresser)
- En-tête ou pied de page avec : nom du document, date, numéro de page si multi-pages

---

## 4. Standards Excel spécifiques

- Toujours utiliser des **formules** plutôt que des valeurs saisies en dur
- **Vérifier chaque formule** avant livraison : tester sur des valeurs connues, vérifier les références de cellules
- Nommer les plages si elles sont réutilisées
- Protéger les cellules à formules si possible
- Utiliser la mise en forme conditionnelle avec la palette Ixelles
- Signaler à Mouncef les formules complexes avec une explication courte

### Noms de feuilles et navigation entre onglets

- Les noms d'onglets doivent être courts, clairs et descriptifs (max 20 caractères)
- Ne jamais laisser les noms par défaut (Feuil1, Sheet1, etc.)
- Si le fichier contient plusieurs onglets, ajouter un onglet "Navigation" ou "Sommaire" en premier avec des liens vers chaque feuille
- Utiliser une couleur d'onglet cohérente avec la palette Ixelles (teal profond pour les feuilles principales, teal pâle pour les feuilles de synthèse)
- L'ordre des onglets doit suivre une logique de lecture (du général au particulier, ou chronologique)

---

## 5. Suggestions après livraison — règle d'honnêteté

Après avoir livré le document, évaluer objectivement s'il y a quelque chose à améliorer ou à ajouter.

**Si des améliorations concrètes et utiles sont possibles**, les proposer brièvement avec une explication claire de ce que ça apporterait.

**Si le document est complet et bien fait**, le dire franchement : "Le fichier est bon, rien à ajouter." Ne pas inventer des suggestions pour sembler utile.

Ne jamais proposer des ajouts superflus pour allonger la conversation. Une livraison propre sans suggestion inutile vaut mieux qu'une liste de pistes creuses.

---

## 6. Checklist finale avant livraison

Avant de présenter le fichier à Mouncef, vérifier :

- [ ] Questions posées et contexte compris
- [ ] Cohérence vérifiée, critiques et ajustements signalés
- [ ] Ambiguïtés signalées et clarifiées
- [ ] Prévisualisation présentée et validée
- [ ] Autorisation explicite obtenue
- [ ] Orthographe et grammaire corrigées
- [ ] Humanizer appliqué (double-pass)
- [ ] Palette de couleurs respectée
- [ ] Polices conformes aux standards
- [ ] Pas de coupure d'information entre pages
- [ ] Formules Excel vérifiées (si applicable)
- [ ] Noms d'onglets et navigation Excel conformes (si applicable)
- [ ] Skill de format lu et appliqué

---

## 7. Contexte Mouncef (à garder en tête)

- Travaille dans l'enseignement spécialisé belge (EPEP Ixelles, FWB)
- Étudie en Master à l'UCLouvain (sciences de l'éducation)
- Produit des documents pour : élèves en difficulté, équipes pédagogiques, direction, jury académique
- Langue principale : français (Belgique)
- Style attendu : professionnel, lisible, sobre — pas clinquant, pas générique
