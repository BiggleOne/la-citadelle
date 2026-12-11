---
name: feedback-report-ifc-campus
description: "toute modification d'un outil IFC (Horaire, Organisation, Suivi, Évaluation) se fait dans l'original ET dans la copie T:\\Ecole_IFC\\00. IFC Campus"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 88d0c868-ff69-41a9-868f-cf6913e1e94a
  modified: 2026-12-07T14:48:06.336Z
---

Quand je modifie un outil IFC sur T: (par exemple `05. Evaluation IFC`), je dois aussi reporter la modification dans IFC Campus (`T:\Ecole_IFC\00. IFC Campus\<même dossier>`), « pour garder tout en commun » (directeur, 07/12/2026).

**Why:** IFC Campus est une copie de travail qui remplacera les originaux à la bascule ; son extension WordPress reprend le module Évaluations depuis la copie. Une modification faite d'un seul côté serait perdue.

**How to apply:** corriger d'abord l'original, puis reporter dans la copie sans écraser ses adaptations propres (garde `copie-travail.js`, raccourcis, scripts GIPS communs) : relever les empreintes de la copie avant, ne recopier que les fichiers restés identiques, sinon refaire l'édition à la main. Rejouer ensuite `Donnees/extension/tests/wordpress-campus.cjs` depuis IFC Campus. Ne pas reconstruire le ZIP IFC Campus (nouveau numéro) sans accord : une autre session peut y travailler. Lié à [[project-evaluation-ifc]], [[project-presences-ifc]].
