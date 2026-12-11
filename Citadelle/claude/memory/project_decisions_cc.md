---
name: project_decisions_cc
description: "Décisions CC — app conseil de classe EPEP, évolution vers 4 conseils + PV PDF en bibliothèque"
metadata: 
  node_type: memory
  type: project
  originSessionId: 83305e58-2174-42e7-a891-8ca1c9d355d2
  modified: 2026-09-10T00:11:28.742Z
---

App `Documents/HUB EPEP/Décisions de CC/Decisions-CC-v2.html` (HTML unique, MSAL + Graph, injectée dans WordPress). Lire `INSTRUCTIONS.md` + `CONTEXTE.md` du dossier avant chaque session. `CC` = conseil **de classe**.

**Cap fixé par l'utilisateur (sept. 2026) :** 4 conseils de classe par an.
- CC 1/2/3 : formulaire identique, **rapport par élève**, **PV PDF généré directement dans une bibliothèque SharePoint** (pas de brouillon ré-ouvrable — corriger = regénérer, écrase le fichier). Format PDF via jsPDF, comme le module Stages.
- CC 4 = conseil de fin d'année = l'interface actuelle (décisions réussite/prolongation/certification…).
- Navigation cible : menu latéral « Conseil de classe » vs « Conseil de classe de fin d'année ».
- Recherche par élève : doit agréger décisions fin d'année **+** PV de la bibliothèque (recherche des fichiers par nom, comme « Parcours élève » dans Stages).
- Objectif à terme : **une seule liste élèves** (celle de la Plateforme) au lieu de la liste « Eleves CC » dédiée.

**Bibliothèque SharePoint :** `EPEP - Conseil de classe` sur site EPEP2, contenant 2 dossiers `Conseil de classe` et `PIA` (PIA réservé pour plus tard). SharePoint interdit `/` dans les noms de bibliothèque/dossier. L'utilisateur doit créer cette bibliothèque manuellement.

**Fait (v2.3.0 → v2.5.0) :** génération PV fin d'année → PDF 1 page classé dans `Conseil de classe / année / classe /` (`conflictBehavior=replace`, pas de nouvelle permission Azure). v2.5.0 : bouton « Générer les PV de la classe » (toute la classe) + bouton « PV » en bout de chaque ligne élève (unitaire). L'ancien « Générer tous les PV » (année entière) a été retiré.

**Fait (v2.4.0) :** sélecteur de module sidebar + module « Conseil de classe » (CC 1/2/3). Formulaire : Conseil 1/2/3, date, professeurs présents, 4 questions (Aspects pédagogiques / Aspects éducatifs / Décision du conseil de classe / Objectif PIA). `Générer le PV` → PDF `CC{n}_NOM_Prenom_CLASSE_année.pdf` dans le dossier de la classe. Brouillon localStorage. Pas de stockage des réponses en liste SharePoint (corriger = re-remplir).

**Fait (v3.0.0) — migration liste élèves :** Décisions CC lit la liste partagée Plateforme `EPEP  Liste élèves` (`CONFIG.useSharedStudentList = true`, rollback = false). Secteur dérivé du `Groupe PP` via `grpPpToSecteur` (OBS→Observation, P1E/P1C/P1S→Orientation Éco/Constr/Services, TM·AM→Économie, SP→Services, B·MP→Construction, AG·OS→Arts appliqués). Année courante = `currentSchoolYear()` (bascule 1er août). Historique reconstruit depuis `EPEP - Decisions CC`. Droits admin toujours ancrés sur l'ancienne liste dédiée CC (`spRightsListId`) — ne pas l'archiver. Pas encore testé en réel.

**Listes SharePoint (site EPEP2), identifiées par URL dans CONFIG :**
- données élèves : `.../Lists/EPEP  Liste lves` (« EPEP  Liste élèves », partagée Plateforme) — `CONFIG.sharedStudentsListUrl`
- ancre de droits Admin : `.../Lists/EPEP  Eleves  CC` (ancienne liste dédiée, gelée) — `CONFIG.rightsListUrl`
- décisions : `EPEP  Decisions CC` (par mot-clé)
- bibliothèque PV : `EPEP - Conseil de classe`

**Admins Décisions CC** (`CONFIG.adminUsers`, v3.1.0) : bilal.benissa@secondairexl.com, david.petermans@secondairexl.com, jeanmarc.debeur@secondairexl.com — source PRINCIPALE du rôle Admin. La sonde SharePoint sur `EPEP  Eleves  CC` n'est qu'un complément optionnel : cette liste peut être supprimée. Rôle Éditeur (titulaires) = toujours via `effectiveBasePermissions` sur la liste Décisions.

**Rollover d'année : automatique.** `currentSchoolYear()` déduit l'année de la date (`CONFIG.schoolYearCutoverMonth`, défaut août=8) ou la force via `CONFIG.schoolYearOverride`. Chaque septembre : l'utilisateur écrase le roster de `EPEP  Liste élèves`, l'app le lit et le tague avec la nouvelle année. L'année précédente devient historique (reconstruite depuis `EPEP  Decisions CC`). Aucun bouton « nouvelle année ».

**Fait (v3.2.0) — 2 rôles + recherche documentaire :** Admin (tout) vs Consultation. Un non-admin ne voit qu'une barre de recherche → nom d'élève → tous ses PV/rapports lus depuis la bibliothèque (`loadLibraryPvIndex` marche récursivement `Conseil de classe/année/classe/`, `parsePvName` reconstruit type/nom/prénom/classe/année depuis le nom de fichier). Cartes de recherche auto-portées. Plus de rôle « Éditeur ». Pour un consultant, les listes élèves/décisions ne sont pas chargées.

**v3.2.1** — nettoyage : modales Import CSV / Nouvelle année + code mort supprimés, en-tête « suite » sur PV multi-pages, diag SharePoint retiré. `CONTEXTE.md` / `README.md` / `INSTRUCTIONS.md` réécrits au propre (état courant + table d'historique condensée).

**Reste à faire :** rien de majeur — tester l'ensemble v2.3→v3.2 en réel (rôle consultation, recherche bibliothèque, secteurs 2026-2027, badge Admin, mobile).

Voir [[feedback_standards]] pour la charte (palette Ixelles, Montserrat, humanizer sur les textes).
