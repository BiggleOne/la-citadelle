---
name: pia-pv-nouveau-mod-le-2026-2027
description: Refonte du modèle Excel PV conseil de classe (PIA) et migration de tous les élèves
metadata: 
  node_type: memory
  type: project
  originSessionId: e78c6336-eb00-46a9-aa9e-cf12206a8986
  modified: 2026-09-10T23:22:03.339Z
---

Refonte du modèle Excel des PV de conseil de classe (dossiers PIA), démarrée le 11 septembre 2026.

**Dossier de travail :** `C:\Users\bbenissa\Desktop\TEST PIA`
**Sortie des fichiers élèves :** `Desktop\TEST PIA\Tous les PIAs\` (source d'origine : sous-dossier `OneDrive_1_11-09-2026`, ~197 fichiers, ne pas toucher).

**Nouveau format d'un fichier PIA** (onglets, dans cet ordre) :
1. `Capacités & Difficultés` — détail par cours, 1 ligne par prof, colonne `Année scolaire` + `Conseil / Bilan`, ~200 lignes vides
2. `PV <année courante>` — colonnes CC 1 + Bilan 1 (déc) + Bilan 2 (mars) + Bilan 3 (juin)
3. `PV <année précédente>` — seulement si données reprises ; 3 bilans, pas de CC 1
4. `U.Q` — Unités de Qualification, seulement si l'ancien fichier en avait un
5. `PV modele vierge` — matrice à copier chaque année
6. `Listes` — MASQUÉE, alimente les menus déroulants

**Décisions de conception validées par l'utilisateur :**
- Zéro cellule fusionnée. Bandeaux = « centrer sur plusieurs colonnes ».
- Objectifs = un registre continu (un objectif par ligne, colonnes État + Dernière éval), plus de 4 blocs répétés. Idem projets.
- Évaluations = codes `A / EVA / NA / NE` avec pastilles couleur (mise en forme conditionnelle).
- Une teinte sobre par période : sable CC 1, teal pâle Décembre, pêche pâle Mars, mauve-gris pâle Juin.
- `PV 2026-2027` toujours AVANT `PV 2025-2026`.
- Hauteur des lignes calculée selon le texte repris (sinon cellules trop petites).

**État au 11/09/2026 :** 47 nouveaux élèves créés (vierges), 191 anciens PIA migrés avec reprise des données (capacités, difficultés, objectifs fusionnés, décisions, membres, dates, Forces & Freins, U.Q). Reste : adapter `pv_visuel.html` (lit encore l'ancien format `PV CC 25-26` plage `AB1:AO122`), remonter sur SharePoint `/PIA - PIT/PIA - élèves`. L'onglet `2024-2025` de 87 fichiers n'est PAS repris (choix utilisateur).

**Scripts** (copiés dans `Desktop\TEST PIA\_scripts\`) : `pia_model.py` (générateur du classeur), `extract_old.py` (lecture ancien format 3 blocs + réparation XML `<family val>` invalide), `migrate.py` (`--all` migre tout), `gen_new.py` (liste des 47 nouveaux).

Voir [[feedback_standards]] pour la palette et la règle « pas de tiret cadratin ».
