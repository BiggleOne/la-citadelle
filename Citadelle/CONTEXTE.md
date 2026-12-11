# CONTEXTE - MDP EPEP

Date de mise a jour : 29/04/2026

---

## Session du 10/12/2026 - Sauvegarde GitHub

- Depot prive `BiggleOne/la-citadelle` (compte GitHub de Bilal), en service depuis le 10/12/2026 : 3 720 fichiers, ~400 Mo.
- Contenu : les 13 projets IFC et IFC Direction (dossiers avec INSTRUCTIONS / CONTEXTE / README), le Hub EPEP (lu sur `E:\Sauvegarde PC 2026-12-01\Documents\HUB EPEP`) et la Citadelle (consignes, skills, plans, memoire).
- Decision de Bilal : les donnees eleves partent aussi (depot prive), sauf `registre_comptes.csv` (mots de passe). Les `_archives` restent sur T:.
- Envoi uniquement sur le mot-cle `SAUVEGARDE` (Claude et Codex), rappel en `FIN SESSION`. Regles detaillees dans `INSTRUCTIONS.md`.
- Outils et suivi : `Citadelle\Travaux\github-sauvegarde\` (`sauvegarder.ps1`, `projets.txt`, `PLAN.md`, copie locale `depot\`) ; Git portable dans `Citadelle\Travaux\outils-git\`.
- Proxy communal : refuse un tres gros envoi d'un coup (premier envoi fait en 11 lots de 40 Mo) ; le script reessaie 3 fois.
- A faire : tester `SAUVEGARDE` dans Codex ; dire si le depot `test-sauvegarde` est garde ou supprime.

---

## Session du 17/05/2026 - Instructions agents

Objectif de la session : harmoniser les instructions entre Codex, Claude et Gemini.

Ce qui a ete fait :

- `INSTRUCTIONS.md` est devenu la source commune principale a la racine de `%USERPROFILE%`.
- `AGENTS.md`, `CLAUDE.md` et `GEMINI.md` sont maintenant des copies identiques de `INSTRUCTIONS.md`.
- Les fichiers `.bat` du Bureau synchronisent automatiquement `INSTRUCTIONS.md` vers le fichier attendu par chaque agent au lancement :
  - `CO.bat` vers `AGENTS.md`
  - `CL.bat` vers `CLAUDE.md`
  - `GE.bat` vers `GEMINI.md`
- Les instructions racines imposent aux agents de lire les fichiers projet locaux quand ils travaillent dans un sous-dossier :
  - `INSTRUCTIONS.md`
  - `CONTEXTE.md`
  - `README.md`
- Le dossier `Documents\Yearbook` utilise maintenant `INSTRUCTIONS.md`, `CONTEXTE.md` et `README.md`.
- Les anciens `AGENTS.md` actifs du chantier Site internet, sous `Documents\Site internet\Elementor\Pages`, ont ete renommes en `INSTRUCTIONS.md`.
- Les archives et les dossiers `node_modules` du Site internet n'ont pas ete modifies.
- Un memo des raccourcis agents a ete cree sur le Bureau : `Raccourcis agents.txt`.

Raccourcis ajoutes aux instructions communes :

- `ETAT PROJET`
- `SESSION`
- `NOUVEAU PROJET`
- `PLAN`
- `MAJ MD`
- `CHECK` / `CHECK PROJET`
- `PREVIEW`
- `FINAL` / `EXPORT`
- `NETTOYAGE`
- `ARCHIVE`
- `COMPTE RENDU` / `FIN SESSION`

Point a retenir pour la suite :

- Modifier les regles communes uniquement dans `%USERPROFILE%\INSTRUCTIONS.md`.
- Ne pas modifier manuellement `AGENTS.md`, `CLAUDE.md` ou `GEMINI.md` pour des regles communes, car ils sont regeneres depuis `INSTRUCTIONS.md`.
- Dans les projets, ne pas creer de variantes par agent : garder seulement `INSTRUCTIONS.md`, `CONTEXTE.md` et `README.md`.
- Le raccourci `NOUVEAU PROJET` sert a initialiser un dossier projet : analyser le contenu, detecter le type de projet, creer les trois fichiers `.md` utiles si absents, proposer une structure adaptee sans creer automatiquement les dossiers, puis terminer par un `ETAT PROJET`.

## Objectif du chantier

Remettre de l'ordre dans `I:\Partage_Ixelles\Partage IP-Ecoles\MDP ACJ_EPEP_IRC\MDP EPEP` en gardant :

- tous les dossiers du personnel visibles au meme niveau ;
- un dossier dedie pour les archives ;
- un dossier dedie pour les documents collectifs ;
- un bac de tri visible ;
- des dossiers a verifier clairement identifies.

## Structure retenue

Dans chaque dossier actif, la structure cible est maintenant :

- `01 - Identification`
- `02 - Carriere S12 CAD`
- `03 - Absences Conges DPPR`
- `04 - Accidents`
- `05 - Divers`

Ces 5 rubriques restent presentes meme si elles sont vides.

## Ce qui a deja ete fait

- `02 - A CLASSER` a ete renomme en `01 - A CLASSER`.
- Un dossier `02 - DOCUMENTS COLLECTIFS` a ete cree.
- Les dossiers collectifs ont ete deplaces dedans sans le prefixe repete :
  - `01 - RIM`
  - `02 Greves`
  - `07 LISTING ABS`
  - `08 - DPPR`
  - `09 CAD`
  - `FICHIERS RACINE`
- Un dossier `90 - ARCHIVES MDP` a ete cree.
- Tous les anciens dossiers `ZZ_ARCHIVES - ...` ont ete deplaces dedans.
- Les archives ont ete renommees sans le prefixe `ZZ_ARCHIVES -`.
- Les anciens dossiers `ZZ - AUTRES MDP` et `ZZZ-Archives` ont ete supprimes apres vidage.
- Les dossiers incomplets a la racine ont ete renommees en `ZZ_A_VERIFIER - ... - MATRICULE A COMPLETER`.
- `LEGRAND -28608281858` a ete corrige en `LEGRAND - 28608281858`.
- Un lot de dossiers vides hors structure standard a ete supprime.
- `HERBET - 16303281037\25_26_HERBET_64_11.05.26.pdf` a ete replace dans `02 - Carriere S12 CAD`.
- `DELVILLE_01.10.25.pdf` a ete place dans `02 - Carriere S12 CAD`.
- `FELLAH_ABSENCES_NON_REGLEMENTAIRE_14.01.25.pdf` a ete place dans `03 - Absences Conges DPPR`.
- Plusieurs fichiers clairement identifies ont ete classes dans la bonne rubrique.
- Dans `C:\Users\bbenissa\Documents\MDP`, les archives de `90 - ARCHIVES MDP` ont ete aplaties : les fichiers ont ete remontes a la racine de chaque dossier archive et les sous-dossiers vides ont ete supprimes apres validation.
- Les fichiers dates des dossiers actifs ont ete prefixes par annee scolaire quand la date etait identifiable :
  - `23_24`
  - `24_25`
  - `25_26`
- Les cas ambigus de prefixe ont ete arbitres manuellement avant renommage.
- Les fichiers poses directement a la racine de certains dossiers MDP ont ete classes dans les rubriques standard validees :
  - `BERREWAERTS JOACHIM - 10104130506\CV EP.pdf` vers `01 - Identification`
  - `BONANGA BASELE TRESOR - 18801030938\25_26_FICHE_SIGNA_BONANGA.pdf` vers `01 - Identification`
  - `EL MIR - 19308120610\25_26_2526_FICHE_SIGNA_ELMIR_10.02.26.pdf` vers `01 - Identification`
  - `FELLAH Nadia - 27512201159\23_24_FELLAHN.28.08 (1).pdf` vers `02 - Carriere S12 CAD`
  - `FELLAH Nadia - 27512201159\23_24_FELLAHN.28.08.pdf` vers `02 - Carriere S12 CAD`
  - `GOXHAJ - 19406100607\23_24_GOXHAJ_SE12_COR_01.10.23.pdf` vers `02 - Carriere S12 CAD`
  - `LADJALI - 29210230701\25_26_FICHE_SIGNA_LADJALI_02.02.26.pdf` vers `01 - Identification`
- Les sous-dossiers non standard vides ont ete supprimes apres verification :
  - `HERBET - 16303281037\2023 - 2024\SCAN_SIGNE_CAD_S12`
  - `HERBET - 16303281037\2023 - 2024`
  - `LOOS - 27009080470\03 - Absences`

## Structure actuelle importante

A la racine de `MDP EPEP`, on trouve maintenant :

- `01 - A CLASSER`
- `02 - DOCUMENTS COLLECTIFS`
- `90 - ARCHIVES MDP`
- les dossiers du personnel actifs

## Etat actuel des dossiers actifs

- 100 dossiers actifs ont ete controles.
- La structure standard a ete appliquee partout ou possible.
- 12 dossiers avaient encore des ecarts de structure avant nettoyage.
- Les sous-dossiers vides non standard ont ete supprimes.
- Les 5 rubriques standard restent conservees, meme vides.
- Apres le nettoyage du 29/04/2026, les dossiers actifs controles ne doivent plus contenir de sous-dossiers hors structure standard dans `HERBET - 16303281037` et `LOOS - 27009080470`.

## Points encore ouverts

1. Vider et classer le contenu de `01 - A CLASSER`.
2. Nettoyer les noms suspects uniquement apres validation, sans supprimer les motifs administratifs utiles.
3. Verifier les fichiers techniques ou anormaux avant suppression eventuelle.
4. Ranger les fichiers de travail presents a la racine MDP.
5. Continuer la normalisation des dossiers actifs si de nouveaux ecarts apparaissent.
6. Plus tard seulement, standardiser l'interieur des dossiers actifs au niveau fin si necessaire.

## Regle retenue pour la suite

- Pas de deuxieme niveau pour separer actifs et archives dans la vue principale.
- Les archives restent dans `90 - ARCHIVES MDP`.
- Les documents collectifs restent dans `02 - DOCUMENTS COLLECTIFS`.
- Les 5 rubriques standard restent en place dans tous les dossiers actifs.
- Les changements dans l'interieur des dossiers actifs sont limites a ce qui est clairement identifiable.
- Regle de nommage retenue : `AA_AA_TYPE_NOM_MOTIF_DATE.ext`.
- Si le document couvre une periode : `AA_AA_TYPE_NOM_MOTIF_DATE_DEBUT_AU_DATE_FIN.ext`.
- Le motif administratif est essentiel et ne doit pas etre supprime quand il explique le document.
- Utiliser les underscores `_` entre les blocs.
- Exemples :
  - `24_25_S12_WISEUR_2C_14.03.24.pdf`
  - `24_25_CAD_MJOTI_4D_26.08.24_AU_30.04.26.pdf`
  - `25_26_S12_WALBRECQ_PROLONGATION_BE_01.03.26.pdf`

## Fichier de travail

- `PLAN_MIGRATION_MDP_FINAL.xlsx` contient le plan de migration final et les cas a verifier.
- `DOSSIERS_A_CLASSER.txt` a servi de liste temporaire pour les fichiers a arbitrer.
- `AUDIT_STRUCTURE_ACTIFS.txt` contient l'audit de structure des dossiers actifs.
- `PROPOSITIONS_CHANGEMENTS_MDP.txt` contient les propositions de nettoyage du dossier `C:\Users\bbenissa\Documents\MDP`.
- Les priorites 4, 5, 6 et 7 de ce fichier sont reportees a plus tard.

## Referentiel matricules recu

Le tableau de matricules transmis le 28/04/2026 sert de reference pour les dossiers a normaliser.

### Ecarts et corrections deja visibles

- `AZEM - 29910050958` est le dossier de reference.
- `BAGUIDA - 17401220473` est le dossier de reference.
- `BOBEICA - 29510261005` est le dossier de reference.
- `BONANGA BASELE TRESOR - 18801030938` est le dossier de reference.
- `CLEMENT - 28510240493` est le dossier de reference.
- `BERREWAERTS JOACHIM - 10104130506` est le dossier de reference.
- `DELVILLE - 19206050676` a ete sorti des archives.
- `FELLAH Nadia - 27512201159` et `FELLAH Soraya - 28304181217` sont separes.
- `GILLET Jerome - 18108060760` et `GILLET Camille - 29810140958` sont separes.
- `HERMANT - 17511170270` a ete sorti des archives.
- `KABUYA WA BA KABUYA - 17704290639` est le dossier de reference.
- `LADJALI - 29210230701` est le dossier de reference.
- `Laurys Caroline` correspond a `LAURYS - 28410090666`.
- `Laureys Maurine` correspond a `LAUREYS - 29407130110`.
- `LAUREYS - 28410090666` et `LAURYS - 28410090666` ont ete confirmes comme deux personnes differentes : ne pas fusionner.
- `POSTIAUX - 28612180169` est le dossier de reference.

### Points a traiter ensuite

- Verifier les doublons de prenom ou de matricule quand plusieurs entrees existent pour un meme nom.
- Renommer les dossiers `ZZ_A_VERIFIER - ...` avec le nom complet et le bon matricule si de nouveaux cas apparaissent.
- Controler les dossiers deja classes dans `90 - ARCHIVES MDP` si leur libelle doit etre normalise avec le nouveau referentiel.
