# CONTEXTE - Citadelle

Date de mise a jour : 12/12/2026

---

## Session du 10/12/2026 - Sauvegarde GitHub

- Depot prive `BiggleOne/la-citadelle` (compte GitHub de Bilal), en service depuis le 10/12/2026 : 3 720 fichiers, ~400 Mo.
- Contenu : les 13 projets IFC et IFC Direction (dossiers avec INSTRUCTIONS / CONTEXTE / README), le Hub EPEP (lu sur `E:\Sauvegarde PC 2026-12-01\Documents\HUB EPEP`) et la Citadelle (consignes, skills, plans, memoire).
- ~~Decision de Bilal : les donnees eleves partent aussi.~~ Remplacee le 11/12/2026 : GitHub ne garde que ce qui sert a tout reinstaller. Aucune donnee nominative (eleves, profs, RH), aucun export recalculable, aucun fichier jetable : tout cela reste sur T: / W:.
- Assainissement des 11 et 12/12/2026 : exclusions ajoutees dans `sauvegarder.ps1` et `depot\.gitignore` (retrait de la copie et controle bloquant avant `git add`), depot GitHub supprime puis recree avec 1 commit propre (2 132 fichiers, 63 Mo, envoye d'un bloc), ancien historique supprime. Detail dans `Travaux\github-sauvegarde\PLAN.md`.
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
