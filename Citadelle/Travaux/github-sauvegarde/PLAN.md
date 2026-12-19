# Sauvegarde GitHub des travaux IFC, IFC Direction, Hub EPEP et Citadelle

## Contexte

Aucune sauvegarde versionnée des outils construits ensemble (HTML, scripts, extensions WordPress, fichiers MD). Les dossiers sont éparpillés sur T: (serveur commune), E: (copie « Sauvegarde PC 2026-12-01 ») et C: (Citadelle). Objectif : un dépôt GitHub **privé**, alimenté sur demande par le mot-clé **SAUVEGARDE**, qui garde l'historique de chaque version.

Décisions prises avec Bilal (10/12/2026) :
- périmètre : seulement les dossiers projet avec INSTRUCTIONS / CONTEXTE / README ;
- données élèves : envoyées aussi (dépôt privé), **sauf les mots de passe** ;
- compte GitHub personnel existant ;
- Citadelle incluse ;
- déclenchement : mot-clé SAUVEGARDE en fin de session.

## PHASE 1 (maintenant) : ranger le plan + tester GitHub, rien d'autre

Demande de Bilal : d'abord vérifier que la liaison avec GitHub marche, avant de lancer le plan complet.

0. **Mémoire** : compléter `memory\user_role.md` : sur ce PC (compte bbenissa), l'utilisateur est **Bilal** (B-I-L-A-L), jamais Mouncef, même si l'adresse mail du compte Claude est celle de Mouncef. Mettre à jour la ligne d'index dans MEMORY.md.
1. **Ranger ce plan** : copie dans `Citadelle\Travaux\github-sauvegarde\PLAN.md` (dossier de travail des agents), pour le retrouver à la prochaine session.
2. **Installer Git sans droits admin** : PortableGit (git-for-windows) dans `Citadelle\Travaux\outils-git\`, réglages `http.sslBackend schannel`, `core.longpaths true`, nom + adresse « noreply » GitHub de Bilal (je la lui demande).
3. **Créer un dépôt de test** `test-sauvegarde` en **Private** sur github.com (Bilal le crée dans son navigateur, je donne les clics ; ou via Claude in Chrome s'il préfère).
4. **Cloner** dans `Citadelle\Travaux\github-sauvegarde\test\`, y mettre un seul `README.md` (texte de test, aucune donnée), commit, push. La fenêtre de connexion GitHub s'ouvre au premier push : Bilal se connecte.
5. **Vérifier** : le fichier apparaît sur github.com, badge Private ; modifier le README, deuxième push sans redemande de mot de passe ; cloner à nouveau dans le scratchpad pour simuler « nouveau PC ».
6. **Bilan** : ça marche ou pas (proxy/certificats du réseau communal = risque principal). Si OK, Bilal donne le feu vert pour la phase 2. Le dépôt de test peut être gardé ou supprimé par lui sur github.com.

### Résultat phase 1 (10/12/2026) : OK

- Git 2.56.1 portable dans `Citadelle\Travaux\outils-git\PortableGit` (empreinte + signature vérifiées). Réglages dans `PortableGit\etc\gitconfig` (--system), rien à la racine du profil. Identité : BiggleOne / 277545265+BiggleOne@users.noreply.github.com.
- Dépôt `BiggleOne/test-sauvegarde` (privé, 404 sans connexion), clone local dans `github-sauvegarde\test\`.
- Deux envois réussis, le 2e sans redemande de connexion ; clone « nouveau PC » OK.
- Piège agent : l'environnement de Claude Code impose `GCM_INTERACTIVE=never` et `GIT_TERMINAL_PROMPT=0`. Pour une (re)connexion : dans la commande, `$env:GCM_INTERACTIVE='auto'` et `cmd\` de PortableGit dans le PATH, puis `git clone`/`git push` : le navigateur s'ouvre.

### Résultat phase 2 (10/12/2026) : OK

- Dépôt privé `BiggleOne/la-citadelle`, 3 720 fichiers (~400 Mo), identique au PC, aucun fichier interdit, invisible sans connexion.
- Envoi d'un seul bloc refusé par le proxy (HTTP 502) : premier envoi refait en 11 lots de 40 Mo. Le script réessaie désormais 3 fois.
- Raccourci `SAUVEGARDE` + rappel en `FIN SESSION` ajoutés dans INSTRUCTIONS.md, recopié dans CLAUDE.md et AGENTS.md (ancienne version : `Citadelle\archives\2026-12-10_raccourci-sauvegarde`).

### Assainissement (11 et 12/12/2026) : OK

Nouvelle règle décidée par Bilal : GitHub ne garde que ce qui sert à tout réinstaller. Aucune donnée nominative (élèves, profs, RH), aucun export recalculable, aucun fichier jetable : tout cela reste sur T: / W:.

- Exclusions ajoutées dans `sauvegarder.ps1` et `depot\.gitignore` : exports GIPS (`bases`, `archives`, `ec??????.js`, `etudiants.js`...), données vivantes (`donnees.js` avec la clé de publication WordPress, `sauvegardes`), exports avec noms de profs (Horaire, CET, Gips Dir), documents nominatifs, `output`, `previews`, `.zip`, `.lock`. 1 593 fichiers, 334 Mo.
- Le script retire ces fichiers de la copie `depot\` (robocopy /MIR ne le fait pas pour un fichier exclu) et bloque l'envoi s'il en reste un.
- Historique repris à zéro : dépôt GitHub supprimé puis recréé par Bilal, un seul commit « Commit initial propre », 2 132 fichiers, 63 Mo, envoyé d'un bloc sans 502. Vérifié : aucun fichier interdit, clé WordPress absente.
- Ancien historique local : supprimé le 12/12/2026 à la demande de Bilal. Il ne reste aucune copie de l'ancien historique, ni sur GitHub ni sur le PC.
- Restent volontairement, avec 1 à 3 noms : exemples dans les scripts et docs de Mail Office, `Ephemerides.xlsx`, `inventaire-teams.json`, quelques `CONTEXTE.md`. À anonymiser à la source un jour.
- À faire par Bilal : renouveler le mot de passe d'application WordPress (resté un jour sur GitHub).
- 12/12/2026 : l'ancien chantier MDP (noms et matricules du personnel) était dans `Citadelle\CONTEXTE.md`, donc dans le commit initial. Il a été déplacé dans le `CONTEXTE.md` du dossier MDP sur I:. Choix de Bilal : ne pas recréer le dépôt. Ces données restent donc dans le premier commit sur GitHub (dépôt privé), mais plus dans la version courante.

## PHASE 2 (après feu vert) : le plan complet ci-dessous

## Analyse : ce qui part sur GitHub

| Dossier | Actif (hors _archives) | Intérêt | Remarque |
|---|---|---|---|
| T:\Ecole_IFC\00. IFC Campus | 887 fichiers, 145 Mo | Très fort | Cœur du système (extension WP, modules). 353 PNG, 21 ZIP de versions |
| T:\Ecole_IFC\02. Horaire | 1251 f., 185 Mo | Fort | 908 PNG (captures) = l'essentiel du poids |
| T:\Ecole_IFC\03. Organisation de l'année | 12 f., 1 Mo | Moyen | |
| T:\Ecole_IFC\04. Suivi des élèves | 37 f., 8 Mo | Fort | Exports GIPS ec2xxx.js (données élèves) |
| T:\Ecole_IFC\05. Evaluation IFC | 147 f., 8 Mo | Fort | Extension WP + .jar |
| IFC_Direction\01 - Mail Office étudiants | 12 f., 0,1 Mo | Fort (scripts) | **registre_comptes.csv contient la colonne MotDePasse : exclu** |
| IFC_Direction\02 - Gips Dir | 48 f., 3 Mo | Fort | |
| IFC_Direction\03 - Dotation | 15 f., 2 Mo | Fort | |
| IFC_Direction\04 - App IFC (+ TEST) | 36 f., 6 Mo | Moyen | En attente de fusion dans IFC Campus ; TEST = doublon, exclu |
| IFC_Direction\05. Organisation année suivante | 8 f., 13 Mo | Faible | Surtout Excel/Word, un xlsx de 13 Mo ; inclus quand même (léger) |
| IFC_Direction\06 - Cartographie formations | 25 f., 1 Mo | Fort | |
| IFC_Direction\07 - CET 2026-2027 | 13 f., 1 Mo | Fort | |
| E:\...\HUB EPEP (7 sous-projets) | 98 f., 6,5 Mo | Très fort | Seul exemplaire connu sur E: : priorité |
| Citadelle (sélection) | ~25 Mo | Très fort | Permet de tout reconstruire sur un autre PC |

Total estimé : ~400 Mo, largement sous les limites GitHub (100 Mo par fichier, ~5 Go conseillé par dépôt).

**Exclus partout** : `_archives/` (déjà sur T:, et Git garde désormais l'historique), `node_modules`, `__pycache__`, `*.pyc`, fichiers temporaires Office `~$*`, `registre_comptes.csv`.

**Citadelle, inclus** : `INSTRUCTIONS.md`, `CONTEXTE.md`, `agents\`, `claude\CLAUDE.md`, `claude\settings.json`, `claude\skills\`, `claude\plans\`, `claude\projects\*\memory\`, `codex\AGENTS.md`.
**Citadelle, exclu** : `.credentials.json`, `.claude.json`, `settings.local.json`, `history.jsonl`, transcriptions (`claude\projects\*\*.jsonl`, 400 Mo), `file-history`, `cache`, `plugins` (réinstallables), le reste de `codex\` (2,4 Go de sessions), `Travaux\` (outils téléchargés), `archives\`.

Vérifié : aucun secret écrit en dur dans les scripts actifs (le secret MSAL est dans WordPress, pas dans les fichiers).

## Organisation retenue

Un seul dépôt privé `la-citadelle`, cloné localement dans `Citadelle\Travaux\github-sauvegarde\depot\` :

```
depot/
  IFC/            00-IFC-Campus, 02-Horaire, 03-Organisation, 04-Suivi-eleves, 05-Evaluation
  IFC-Direction/  01-Mail-Office, 02-Gips-Dir, 03-Dotation, 04-App-IFC, 05-Organisation, 06-Cartographie, 07-CET
  EPEP/           HUB-EPEP
  Citadelle/
  README.md       (carte : dossier du dépôt -> chemin réel)
  .gitignore      (2e barrière : mots de passe, credentials, ~$*, *.pyc)
```

Pourquoi un miroir plutôt que Git directement dans T: : rien n'apparaît dans les dossiers partagés avec les collègues, un seul dépôt pour trois lecteurs, et le filtre d'exclusion est en un seul endroit.

## Étapes

1. **Installer Git sans droits admin** : PortableGit (git-for-windows, GitHub) dans `Citadelle\Travaux\outils-git\`. Réglages : `http.sslBackend schannel` (certificats du réseau communal), `core.longpaths true`, `core.autocrlf true`, nom + adresse « noreply » GitHub de Bilal. Connexion via Git Credential Manager (fenêtre navigateur au premier envoi).
2. **Créer le dépôt** `la-citadelle` en **Private** sur GitHub (Bilal le fait dans le navigateur, je guide) puis le cloner dans `depot\`.
3. **Écrire les scripts** dans `Citadelle\Travaux\github-sauvegarde\` :
   - `projets.txt` : une ligne `source | destination` par dossier (ajouter un projet = ajouter une ligne) ;
   - `sauvegarder.ps1` : `robocopy /MIR` de chaque source vers sa destination avec les exclusions, puis contrôle (aucun fichier > 90 Mo, aucun nom interdit), puis `git add -A`, résumé des changements par projet, `git commit`, `git push`. Option `-Essai` = robocopy `/L`, rien n'est copié ni envoyé ;
   - `.gitignore` et `README.md`.
4. **Premier passage à blanc** (`-Essai`) : liste et taille de ce qui partirait, à valider par Bilal.
5. **Premier envoi** après validation.
6. **Raccourci SAUVEGARDE** ajouté dans `Citadelle\INSTRUCTIONS.md`, puis recopié dans `claude\CLAUDE.md` et `codex\AGENTS.md` : lancer le script, montrer ce qui a changé, commit avec un message en français lisible (« Horaire : ajout export PDF profs »), envoyer, confirmer. Plus une ligne mémoire « reference » pointant vers le dépôt.

## Si le PC plante : ce qu'on récupère, ce qu'on ne récupère pas

Récupéré depuis GitHub (état de la **dernière** SAUVEGARDE) : tous les fichiers actifs des 13 projets IFC, le Hub EPEP, les consignes, skills et mémoire des agents. Sur un nouveau PC : installer Git, cloner le dépôt, recopier les dossiers à leur place, se reconnecter à Claude/Codex.

Pas dans GitHub, à savoir :
- ce qui a été modifié **après** la dernière SAUVEGARDE ;
- `registre_comptes.csv` (mots de passe élèves) : reste uniquement sur T: ;
- toutes les données (exports GIPS, données de l'horaire et leurs sauvegardes, pages et JSON générés, ZIP des extensions) : restent sur T: / W:. Les ZIP se refont avec `construire_extension.py` / `construire_zip.py`, les pages CET avec `analyser_cet.py` ;
- les `_archives/` : restent sur T: (serveur de la commune, sauvegardé par l'informatique communale) ;
- l'historique des conversations avec Claude/Codex, les connexions (à refaire), les outils installés (Node, Playwright, Python : à réinstaller, la marche à suivre est dans la mémoire) ;
- le site WordPress lui-même (il vit sur le serveur du site ; le code de l'extension est dans IFC Campus).

## Rythme

C'est Bilal qui dit SAUVEGARDE, quand il veut. Filet de sécurité : à chaque `FIN SESSION` / `COMPTE RENDU`, l'agent rappelle en une ligne « SAUVEGARDE ? » si des fichiers ont changé depuis le dernier envoi (rappel seulement, rien n'est envoyé sans le mot-clé). À ajouter dans INSTRUCTIONS.md avec le raccourci (étape 6).

## Points d'attention

- Plus de données élèves sur GitHub depuis le 11/12/2026 (choix de Bilal, voir « Assainissement »). Le dépôt reste **Private**, sans collaborateur ajouté sans réfléchir. Tout nouveau fichier nominatif ou recalculable doit être ajouté aux exclusions avant d'envoyer.
- Le Hub EPEP n'existe que sur E: (« Sauvegarde PC 2026-12-01 ») : si E: est un disque externe, il doit être branché lors de SAUVEGARDE ; le script signale une source absente sans bloquer les autres.
- T: lent : la première copie peut prendre plusieurs minutes, les suivantes ne copient que les changements.

## Vérification

- `git ls-files` ne contient aucun fichier exclu par `sauvegarder.ps1` (le script le contrôle avant chaque `git add`).
- Sur github.com : le dépôt affiche le badge **Private** et les 4 dossiers.
- Clone de test dans le scratchpad : ouvrir `Hub IFC.html` et une page du Hub EPEP, elles s'affichent.
- Modifier un MD, lancer SAUVEGARDE : un seul fichier dans le commit.
