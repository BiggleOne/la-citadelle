---
name: feedback-archiver
description: "Toujours archiver (jamais supprimer) ce qui ne sert plus dans un projet, à chaque étape, sans attendre qu'on le demande"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 96a50f41-f9c7-436f-8d60-45b5aa40a2d6
  modified: 2026-11-23T16:33:43.583Z
---

Dès qu'un fichier ne sert plus (maquette remplacée, pilote terminé, ancienne version, export périmé), le déplacer dans `_archives/AAAA-MM-JJ_motif/` du projet avec un `LISEZ-MOI.md` (quoi, pourquoi, remplacé par quoi), puis mettre à jour les références (README, CONTEXTE, pages de suivi). Ne jamais supprimer. À la racine du projet, ne laisser que le fichier de travail (ex. le HTML), `Donnees/` et `_archives/` ; les 3 `.md` (INSTRUCTIONS, CONTEXTE, README) vont dans `Donnees/`, et tous les autres dossiers nécessaires en sous-dossiers de `Donnees/` (règle écrite le 16/11/2026 dans INSTRUCTIONS.md du profil, section « Organisation des dossiers de travail »).

**Why:** le Directeur l'a demandé le 16/11/2026 (« tu veux bien toujours archiver ce qu'on a plus besoin parce que sinon ça va pas ») : les fichiers périmés à la racine l'embrouillent.
Anciens dossiers pas encore rangés : ne pas faire d'inventaire ni de rangement global. L'utilisateur les range lui-même au fur et à mesure avec le raccourci `RANGER` (16/11/2026, il a refusé un scan de tous ses projets) ; au plus, le suggérer en une ligne.
Avant de copier dans `_archives/AAAA-MM-JJ_motif/`, vérifier que ce dossier n'existe pas déjà. Sinon, choisir un autre motif. Le 23/11/2026, un `mkdir -p` suivi d'un `cp` a écrasé une archive « maj-md » créée plus tôt le même jour. Elle a pu être reconstituée grâce à l'historique de session.
**How to apply:** à la fin de chaque étape de travail, faire le tri dans le dossier du projet avant de rendre la main ; le signaler en une ligne dans le compte rendu. Lié à [[project_app_ifc]].
