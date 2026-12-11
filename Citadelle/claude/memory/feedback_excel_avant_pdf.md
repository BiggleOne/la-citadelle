---
name: feedback-excel-avant-pdf
description: "Livrer l'Excel modifié dans le dossier de l'utilisateur et le faire valider avant de générer ou publier des PDF"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 012f4bd3-b034-453d-8f40-362588d47473
  modified: 2026-09-29T13:47:32.074Z
---

Quand un travail part d'un Excel et aboutit à des PDF, livrer d'abord l'Excel à jour dans le dossier de l'utilisateur, attendre sa validation, puis seulement générer les PDF. Ne rien copier dans un dossier de publication sans « publie » explicite.

**Why:** le 29/09/2026 (horaires site internet), l'Excel complet est resté dans le scratchpad pendant que seuls les PDF étaient publiés ; l'utilisateur voulait travailler dans l'Excel d'abord et s'est retrouvé avec un fichier incomplet.

**How to apply:** à chaque étape, copier l'Excel modifié là où l'utilisateur travaille (ou le signaler clairement), et proposer les PDF après validation. Voir [[project-horaires-site-2627]].
