---
name: feedback-html-pas-pdf
description: "Supports imprimables en HTML (affiches, signalétique) : modifier les HTML, PDF à la racine refaits seulement sur demande"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 9708bb8e-80a9-4e5d-a04f-99f137ab17a7
  modified: 2026-11-23T14:54:23.911Z
---

Quand un livrable imprimable existe en HTML (affiches, signalétique, plans de pose), les fichiers HTML sont les fichiers de travail : ils restent **à la racine** du dossier projet. Modifier uniquement les HTML. Pas de PDF à la racine ; un PDF ne se fait que sur demande explicite (dans `Donnees/exports/`). L'utilisateur imprime lui-même depuis le navigateur.

**Why:** projet Affiches Locaux (IFC), 23/11/2026. « je préfère que tu modifies des html, je m'occupe de l'impression », puis après un essai avec les PDF à la racine : « à la racine je veux les html pas les pdfs ».

**How to apply:** ne pas générer de PDF d'office ni les mettre à la racine. Vérifier les HTML (aperçus PNG internes) et livrer. Différent de [[feedback-excel-avant-pdf]], qui concerne les PDF officiels issus d'Excel.
