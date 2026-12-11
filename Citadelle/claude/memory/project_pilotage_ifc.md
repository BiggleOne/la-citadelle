---
name: project_pilotage_ifc
description: "Outil HTML de pilotage du Directeur lisant W:\\ec262027.mdb en lecture seule, dossier T:\\Ecole_IFC_Direction\\02 - Gips Dir"
metadata:
  node_type: memory
  type: project
  originSessionId: 250dbcf8-5eb5-4cb4-99db-a4a8fbd43306
  modified: 2026-11-24T18:55:18.066Z
---

Démarré le 04/11/2026. Page HTML + "Ouvrir le pilotage IFC.bat" qui extrait la base FWB (copie, PowerShell 32 bits, ACE OLEDB) vers Donnees/data/data.js. Dossier rangé le 16/11/2026 (racine = HTML + .bat + Donnees + _archives). Base jamais modifiée.

**Why:** le Directeur trouve le HTML plus lisible qu'Excel/Access ; la base appartient au logiciel FWB.
**How to apply:** lire INSTRUCTIONS/CONTEXTE/README du dossier avant de reprendre ; rien n'est encore construit à cette date. Voir [[user_role]].

**Parcours étudiant (vérifié 17/11/2026) :** une base par année (W:\ecAAAAAA.mdb, de ec002001 à ec262027). Id_Etud est du TEXTE (ex. '26-00116', guillemets obligatoires en SQL) et change chaque année ; NoInit garde le numéro de première inscription et relie les années. Résultats : [T Inscription] (1Session/2Session, Pourcent1/2, Délibéré), [T Points Acquis] (Acquis/Non Acquis par session), et surtout [T Etudes antérieures] qui cumule l'historique des années précédentes (An_scol, 1Session, 2Session, Réussite, Valorisation). Codes vus : Aj = ajourné, R = refus, F/S/D/GD = mentions (sens exact à confirmer avec le secrétariat).

**Valorisation des acquis (vérifié 24/11/2026 sur ec262027) :** à l'admission, `T Inscription.TypeVA` (libellés dans `TA Type VA` : C01-C04 formelle V1-V4, C10 VANFI test, C20 VANFI dossier, C30 autres, C40 aucun titre) et `Valorisation` (91/93) ; à la sanction, `T Etudes antérieures.Valorisation` (92/94) + `TypeVASanction` (libellés dans `TA Type Sanction VA`). Codes 91-94 sans table de libellés dans la base : sens à confirmer avec le secrétariat. `T Groupes.Acquis-Grp` coché pour 14 groupes, sens inconnu. Drapeaux VA des organisations (`ValAcquis`, `ValorisationAcquis`) tous à faux.
