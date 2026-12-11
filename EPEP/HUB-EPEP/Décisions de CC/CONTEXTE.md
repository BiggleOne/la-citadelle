# CONTEXTE - Decisions de CC

Application interne HTML (un seul fichier `Decisions-CC-v2.html`) pour le conseil de classe de l'EPEP Ixelles. Ouverte depuis `Le Hub`, injectee dans WordPress, connectee a SharePoint via MSAL + Microsoft Graph.

`CC` = **Conseil de classe** (pas Conseil communal).

Version courante : **3.3.0** — 10 septembre 2026

---

## 1. Deux modules, deux roles

### Modules (selecteur `#modSwitch` dans la sidebar, visible pour les admins)

| Module | Contenu |
|---|---|
| **Conseil de classe de fin d'annee** | Interface historique : annee -> classe -> tableau editable des decisions (Decision, Certification, Stage, Projet, Orientation, Remarque), impressions, verrouillage. C'est le 4e conseil de l'annee. |
| **Conseil de classe (1 - 2 - 3)** | annee -> classe -> eleve -> formulaire (Conseil N deg, Date, Professeurs presents, Aspects pedagogiques, Aspects educatifs, Decision du conseil de classe, Objectif PIA) -> **Generer le PV** (PDF direct en bibliotheque). Formulaire identique pour les 3 conseils. |

### Roles (v3.2.0+)

| Role | Ce qu'il voit |
|---|---|
| **Admin** | Tout : encoder les decisions, generer les PV/rapports, verrouiller l'annee. |
| **Consultation** (tout le reste) | Uniquement une barre de recherche. Nom d'eleve -> tous ses PV et rapports depuis la bibliotheque (type + annee + classe + lien PDF). Aucune saisie, aucune navigation par classe. Les listes eleves/decisions ne sont meme pas chargees. |

L'ancien niveau « Editeur » (titulaires qui encodaient) n'existe plus : seuls les admins encodent.

**Definition d'un admin** (`loadFromSharePoint`) :
1. e-mail present dans `CONFIG.adminUsers` — source principale ;
2. a defaut, droit d'ecriture SharePoint (`addListItems`) sur la liste `EPEP  Eleves  CC` (ancre optionnelle).

`CONFIG.adminUsers` : `bilal.benissa@secondairexl.com`, `david.petermans@secondairexl.com`, `jeanmarc.debeur@secondairexl.com`.

---

## 2. Ressources SharePoint (site EPEP2)

`https://ixelleseducation.sharepoint.com/sites/EPEP2`

| Role dans l'app | Ressource | Comment l'app la trouve |
|---|---|---|
| Trombinoscope de l'annee en cours | **`EPEP  Liste élèves`** (partagee avec la Plateforme) | `CONFIG.sharedStudentsListUrl` = `.../Lists/EPEP  Liste lves` (match par URL) |
| Ancre du role Admin | **`EPEP  Eleves  CC`** (ancienne liste dediee, gelee) | `CONFIG.rightsListUrl` = `.../Lists/EPEP  Eleves  CC` (match par URL) |
| Decisions + verrou | **`EPEP  Decisions CC`** | mot-cle `CONFIG.decisionsKeyword = "Decisions"` |
| PV generes | bibliotheque **`EPEP - Conseil de classe`** | mot-cle `CONFIG.libraryKeyword = "Conseil de classe"` (liste de type documentLibrary) |
| Fichiers PIA source | dossier `/PIA - PIT/PIA - élèves` de `Documents partages` | `CONFIG.dossierElevesPath` |

**Permission Azure requise** : `AllSites.Read` (SharePoint API, Delegated, consentement admin) — ajoutee le 9 juin 2026 pour le tenant `Ecoles de la Commune d'Ixelles`. Sert a la verification des droits via `effectiveBasePermissions`. Le scope Graph `Sites.ReadWrite.All` (deja present) suffit pour ecrire dans la bibliotheque.

### Colonnes lues

- **`EPEP  Liste élèves`** : `Titre` (=nom), `Prénom`, `Classe`, `Groupe PP`. Lues par nom d'affichage via `getStudentColumns` + `pickField` (tolerant aux accents / noms internes). Pas de colonne annee ni secteur.
- **`EPEP  Decisions CC`** : `Title` (= cle `nom__prenom__classe__annee`), `Nom`, `Prenom`, `Classe`, `Secteur`, `AnneeScolaire`, `DecisionCC`, `Certification`, `Remarque`, `DateDecision`, `Stage`, `Projet`, `Orientation`. Un item par eleve et par annee (upsert par la cle `Title`).

### Listes de valeurs (dans le HTML)

- `DECISIONS` : Reussite de phase / Prolongation de phase / Passage a l'annee 2 de la phase
- `CERTIFICATIONS` : Obtention du CEB / Obtention du CQ (placeholder vide ; « Aucun » retire)
- `STAGES` : Stage accompli / Stage non accompli / Doit encore faire 20j consecutifs / Doit encore faire 30j de stage
- `PROJETS` : Immersion vers un autre secteur / Phase en une annee / Autre: Voir remarque
- `ORIENTATIONS_DEC` : Changement de type / Changement de secteur / Changement d'ecole / Orientation vers une autre ecole/secteur

---

## 3. Annee scolaire

Calculee depuis la date par `currentSchoolYear()` :
- `CONFIG.schoolYearOverride` non vide -> forcee (ex. `'2026-2027'`) ;
- sinon : mois >= `CONFIG.schoolYearCutoverMonth` (defaut 8 = aout) -> `AAAA-AAAA+1`, sinon `AAAA-1-AAAA`.

**Rollover automatique chaque annee** : l'utilisateur ecrase le trombinoscope dans `EPEP  Liste élèves`, l'app le lit et le tague avec l'annee courante. L'annee precedente devient historique, reconstruite depuis `EPEP  Decisions CC`. Aucun bouton « nouvelle annee ».

> Regler le mois de bascule AVANT de swapper le trombinoscope, pour que le nouveau roster soit tague avec la bonne annee.

Les annees passees : l'app synthetise les eleves depuis les items de decision (chaque item porte Nom/Prenom/Classe/Secteur/AnneeScolaire). Le selecteur d'annee liste l'annee courante + toutes celles trouvees dans les decisions.

---

## 4. Secteur — derive du `Groupe PP`

Pas de colonne dediee, pas d'encodage. `grpPpToSecteur(groupePP, classe)` :

| Groupe PP | Secteur |
|---|---|
| commence par `OBS` | Observation |
| `P1E…` / `P1C…` / `P1S…` | Orientation Économie / Construction / Services aux personnes |
| code metier `TM` ou `AM` (P2TM1, P3AM2…) | Économie |
| code metier `SP` (P2SP1, P3SP2…) | Services aux personnes |
| code metier `B` ou `MP` (P2B1, P3MP2…) | Construction |
| code metier `AG` ou `OS` (P2AG1, P3OS2…) | Arts appliqués |
| inconnu / vide | « Secteur à préciser » (affiche, jamais faux en silence) |

Motif : `^P[123]([A-Z]+)\d*$` -> code metier ; `^OBS` -> Observation ; `^P1[ECS]` -> Orientation X. Il n'existe pas de groupe PP « Orientation Arts appliques ». A la sauvegarde d'une decision, le secteur est ecrit dans la colonne `Secteur` -> il reste fige dans l'historique.

---

## 5. Colonne Stage — par type de classe

`CLASS_GROUPS` :

```javascript
const CLASS_GROUPS = [
  { label: 'Observation', prefix: 'OBS', hasStage: false },
  { label: 'Orientation', prefix: 'OR',  hasStage: false },
  { label: 'Phase 2',     prefix: 'P2',  hasStage: true  },
  { label: 'Phase 3',     prefix: 'P3',  hasStage: true  },
];
```

- OBS / OR : colonne Stage masquee.
- P2 : select limite a « accompli » / « non accompli » (`stagesForClasse`).
- P3 : toutes les options.
- Nouveau type de classe : ajouter une ligne a `CLASS_GROUPS`.

---

## 6. Generation des PV

Toute generation est **reservee aux admins**.

### Fin d'annee (vue tableau)

- **« Generer les PV de la classe »** (en-tete de classe) -> un PV 1 page A4 pour chaque eleve de la classe. Avertit si des decisions manquent, genere quand meme.
- **Bouton « PV »** en bout de chaque ligne eleve -> genere/regenere le PV d'un seul eleve ; confirmation si aucune decision.
- Nom : `CC_FIN-ANNEE_NOM_Prenom_CLASSE_<annee>.pdf`

### Conseils 1 / 2 / 3 (formulaire)

- Bouton **« Generer le PV »** du formulaire -> PDF multi-pages (en-tete « suite » sur les pages 2+).
- Nom : `CC1_ / CC2_ / CC3_NOM_Prenom_CLASSE_<annee>.pdf`
- Brouillon local `localStorage` (`epep_cc123_draft__<annee>__<cle-eleve>`) efface apres generation reussie. **Aucun stockage SharePoint des reponses** : corriger = re-remplir et regenerer.

### Commun

- Bibliotheque `EPEP - Conseil de classe`, arborescence creee a la volee : `Conseil de classe / <annee> / <classe> / <fichier>.pdf`.
- `@microsoft.graph.conflictBehavior=replace` : regenerer ecrase le fichier de meme nom.
- `jsPDF` (`jspdf@4.2.1`) et Montserrat charges a la volee depuis un CDN au 1er appel ; repli Helvetica.
- Le dossier `PIA` de la meme bibliotheque est reserve pour un usage futur (non utilise aujourd'hui).
- Fonctions cle : `generateClassPv`, `generateRowPv`, `submitConseilPv`, `buildPvFinAnnee`, `buildPvConseil`, `pushPvFinAnnee`, `getLibraryDriveId`, `ensureFolderChain`, `uploadPdfToFolder`.

---

## 7. Recherche / parcours eleve

`renderSearch` (async) regroupe par eleve :
- **Documents** : lus depuis la bibliotheque par `loadLibraryPvIndex` (marche recursive `Conseil de classe / annee / classe /`, cache en memoire, invalide a chaque upload). `parsePvName` reconstruit type / nom / prenom / classe / annee depuis le nom de fichier.
- **Decisions encodees** : depuis `state.years` (admins uniquement).

Cartes auto-portees : nom + section « Decisions encodees » (admin) + section « Proces-verbaux & rapports » (lien « Ouvrir le PDF »).

---

## 8. Verrouillage annuel

- Item special `Title = __LOCK__`, `AnneeScolaire = XXXX-XXXX` dans la liste Decisions.
- `fetchDecisions` le detecte -> `yearLocked = true`, stocke l'ID. L'item est filtre de la liste des eleves.
- Verrouiller = POST ; deverrouiller = DELETE. Boutons dans l'en-tete de classe (admin), icone cadenas dans le titre.
- Annee verrouillee -> la classe passe en vue consultation (fiches a badges, `buildROList`), sauf pour l'admin qui garde le tableau.

---

## 9. Impression (vue tableau, admin)

- **Recapitulatif** : document dedie A4 paysage (en-tete, stats, tableau non interactif).
- **Decisions fin d'annee** : A4 portrait, 5 colonnes (Eleve, Classe, Secteur, Decision, Certification), en-tete EPEP, zone signature.
- Vue consultation : bouton « Imprimer », A4 paysage.
- Commute par injection d'une balise `<style>` temporaire avant `window.print()`.

---

## 10. Fichiers PIA

A l'ouverture (admin), l'app liste les `.xlsx` du dossier `/PIA - PIT/PIA - élèves`. Nommage `Nom Prenom.xlsx`. Correspondance automatique (insensible casse/accents) -> bouton `PIA` sous le prenom, ouvre le fichier dans Excel Online. Si un bouton manque : verifier le nom du fichier.

---

## 11. Points d'attention

- `CC` = Conseil **de classe**. Ne pas documenter ce dossier comme un suivi du Conseil communal.
- Le fichier local `Liste élèves 2025.2026.txt` contient des donnees personnelles : ne pas le publier.
- Ne pas archiver `EPEP  Eleves  CC` tant que la detection Admin par SharePoint sert de filet (les 3 e-mails `adminUsers` restent prioritaires).
- Codes `Classe` : doivent etre identiques entre `EPEP  Liste élèves` et les items `EPEP  Decisions CC` (`P2A` == `P2A`), sinon les decisions ne se rattachent pas aux eleves.
- Diagnostic : console `[DecisionsCC] Listes SharePoint`, `[DecisionsCC] Résolues →`, `[DecisionsCC] Rôle →`.
- Rollback vers l'ancienne liste dediee : `CONFIG.useSharedStudentList = false`.
- Plein ecran WordPress : `position: fixed; inset: 0; z-index: 9999` — ne pas retirer sans tester en production.

---

## 12. Prochaine action logique

**Tester en conditions reelles** l'ensemble v2.3 -> v3.2 :
1. Rôle Admin (badge sidebar) pour les 3 comptes.
2. Trombinoscope 2026-2027 charge depuis `EPEP  Liste élèves` avec les bons secteurs (Groupe PP rempli).
3. Annee 2025-2026 dans le selecteur -> decisions de l'an passe visibles.
4. « Generer les PV de la classe » + bouton « PV » de ligne -> PDF dans la bibliotheque.
5. Formulaire CC 1/2/3 -> PDF.
6. Compte Consultation (ou retirer temporairement son e-mail de `adminUsers`) -> uniquement la recherche ; ouverture des PDF depuis les resultats.
7. Rendu plein ecran WordPress + mobile.

---

## Historique des versions

| Version | Date | Description |
|---|---|---|
| 3.3.0 | 10 sept. 2026 | Remplacement de `Retour au Hub` par le menu commun `Aller à…`, avec accès direct aux autres applications et indication de l’application actuelle. |
| 3.2.1 | 10 sept. 2026 | Nettoyage : suppression des modales « Importer CSV » / « Nouvelle annee » et de tout le code associe (import, createNewYear, openModal/closeModal, showStudentHistory). En-tete « suite » sur les PV CC 1/2/3 multi-pages. |
| 3.2.0 | 10 sept. 2026 | Deux roles seulement (Admin / Consultation). Un non-admin ne voit qu'une recherche : nom -> tous ses PV et rapports depuis la bibliotheque. `renderSearch` async + index bibliotheque (`loadLibraryPvIndex`, `parsePvName`). |
| 3.1.0 | 10 sept. 2026 | Role Admin defini d'abord par `CONFIG.adminUsers` ; sonde SharePoint devenue optionnelle. Bascule d'annee configurable (`schoolYearOverride`, `schoolYearCutoverMonth`). |
| 3.0.x | 10 sept. 2026 | Bascule de la source des eleves vers `EPEP  Liste élèves` (partagee). Secteur derive du `Groupe PP`. Annee calculee depuis la date. Historique reconstruit depuis les decisions. Listes identifiees par URL (`sharedStudentsListUrl`, `rightsListUrl`). `adminUsers` renseigne. |
| 2.5.x | 10 sept. 2026 | PV fin d'annee : « Generer les PV de la classe » + bouton « PV » par ligne. Generation reservee aux admins. |
| 2.4.0 | 9 sept. 2026 | Selecteur de module + nouveau module « Conseil de classe (1/2/3) » : formulaire -> PV PDF en bibliotheque, brouillon localStorage. |
| 2.3.0 | 9 sept. 2026 | Premiere generation de PV : PDF 1 page A4 (charte EPEP) classe dans la bibliotheque `EPEP - Conseil de classe`. jsPDF + Montserrat a la volee. |
| 2.2.2 | 29 juin 2026 | Impression Recapitulatif = document propre genere a part. |
| 2.2.1 | 29 juin 2026 | Tri alphabetique nom puis prenom partout. |
| 2.2.0 | 29 juin 2026 | Bouton « Tout verifier », confirmation avant remplacement d'une decision, recherche etendue. |
| 2.1.x | 29 juin 2026 | Vue eleves sans avatars/rectangles ; tag « Modifie par … le … » ; certification vide a l'impression si non choisie. |
| 2.0.x | 22-29 juin 2026 | v2 : refonte visuelle La Copie Arrondi, selects `.ssel`, remarques `.srem`, vue consultation, retours visuels du bouton Enreg. |
| 1.1.0 | 16 juin 2026 | Audits UI/UX Pro Max + Impeccable + Emil Kowalski. |
| 1.0.0 | — | Version initiale : MSAL, SharePoint, roles, impression, PIA, verrouillage annuel. |
