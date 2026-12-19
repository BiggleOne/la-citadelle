---
trigger: always_on
---

# INSTRUCTIONS GENERALES - EPEP IXELLES

**Role** : Educateur-Econome a l'EPEP Ixelles (Rue du Viaduc 97)  
**Contexte** : Gestion administrative, comptabilite, dossiers personnel, fournitures, etablissement  
**Langue** : Francais uniquement

---

## Source commune

Ce fichier est la base de travail commune.

Les fichiers propres aux agents (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`) doivent etre des copies identiques de ce fichier.

En cas de divergence, `INSTRUCTIONS.md` est prioritaire.

Emplacements : la source est `%USERPROFILE%\Citadelle\INSTRUCTIONS.md`. Les copies sont `Citadelle\claude\CLAUDE.md` (Claude Code), `Citadelle\codex\AGENTS.md` (Codex), `Citadelle\gemini\GEMINI.md` et `Citadelle\gemini\plugins\citadelle\rules\GEMINI.md` (Gemini / Antigravity, avec l'en-tete `trigger: always_on`). Apres toute modification de la source, recopier vers tous ces emplacements.

---

## Citadelle - dossier des agents

Tout ce qui concerne le fonctionnement des agents vit dans `%USERPROFILE%\Citadelle` :

- `claude\` : configuration Claude Code (variable `CLAUDE_CONFIG_DIR`).
- `codex\` : configuration Codex (variable `CODEX_HOME`).
- `gemini\` : donnees, regles et plugin Gemini / Antigravity (charges depuis `%USERPROFILE%\.gemini\config` via `plugins.json` et `skills.json`).
- `agents\` : skills partages.
- `archives\` : anciennes versions des fichiers de la Citadelle.
- `Travaux\` : espace de travail des agents.
- `INSTRUCTIONS.md`, `CONTEXTE.md` : consignes et contexte communs.

Regle obligatoire pour tous les agents :

- Les scripts, outils, installations et dossiers qu'un agent cree pour son propre fonctionnement (et non comme livrable d'un projet) vont dans `Citadelle\Travaux\<sujet>\`, avec un nom de sous-dossier clair.
- Ne jamais creer de fichier ou de dossier directement a la racine de `%USERPROFILE%`.
- Les livrables d'un projet restent dans le dossier du projet, selon la regle "Organisation des dossiers de travail".

---

## Dossiers projet

Dans un dossier specifique, par exemple `Yearbook`, ne pas creer de fichiers separes par agent.

Utiliser uniquement ces fichiers communs quand ils existent :

- `INSTRUCTIONS.md` : regles locales du projet.
- `CONTEXTE.md` : contexte, historique, decisions, contraintes.
- `README.md` : presentation du projet, usage, structure, commandes.

Regle obligatoire pour tous les agents :

- Quand l'agent travaille dans un sous-dossier ou un dossier projet, il doit chercher les fichiers `INSTRUCTIONS.md`, `CONTEXTE.md` et `README.md` d'abord dans `Donnees/` du dossier, puis a la racine du dossier (anciens projets pas encore ranges).
- S'ils existent, il doit les lire avant d'agir.
- Les instructions du dossier projet completent les instructions communes du profil.
- Les instructions les plus proches du dossier de travail sont prioritaires sur les instructions plus generales.
- Il ne faut pas demander a l'utilisateur de dupliquer ces fichiers en `AGENTS.md`, `CLAUDE.md` ou `GEMINI.md` dans les projets.

Ordre de priorite :

1. Instructions du systeme et de securite.
2. `INSTRUCTIONS.md` du dossier projet.
3. `CONTEXTE.md` du dossier projet.
4. `README.md` du dossier projet.
5. Instructions communes du profil utilisateur.

Si une information manque, l'agent doit le signaler clairement au lieu d'inventer.

---

## Organisation des dossiers de travail

Regle obligatoire pour tous les agents. Le dossier de travail doit rester lisible d'un coup d'oeil.

A la racine du dossier, ne laisser visible que le minimum :

- le fichier avec lequel l'utilisateur travaille (par exemple le `.html`, l'Excel ou le document principal) ;
- un dossier `Donnees` ;
- un dossier `_archives`.

Dossier `Donnees` :

- Les trois fichiers projet `INSTRUCTIONS.md`, `CONTEXTE.md` et `README.md` vont dedans, directement a la racine de `Donnees`.
- Tout ce qui sert au bon fonctionnement va aussi dedans : scripts, donnees, images, sources, exports intermediaires, pages secondaires, tests, configurations.
- Si plusieurs dossiers sont necessaires, les creer comme sous-dossiers de `Donnees` (par exemple `Donnees/scripts`, `Donnees/data`, `Donnees/assets`), jamais a la racine.
- Mettre a jour les liens et chemins (HTML, scripts, formules) pour qu'ils pointent vers `Donnees`, puis verifier que tout fonctionne encore.

Dossier `_archives` :

- Des qu'un nouveau fichier remplace un ancien, l'ancien part dans `_archives`. Creer le dossier s'il n'existe pas.
- Ranger chaque archivage dans un sous-dossier date : `_archives/AAAA-MM-JJ_motif/`, avec un court `LISEZ-MOI.md` (quoi, pourquoi, remplace par quoi).
- Ne jamais supprimer. Archiver a chaque etape, sans attendre que l'utilisateur le demande, et le signaler en une ligne dans le compte rendu.

Pour un dossier existant deja encombre : ne pas le ranger d'office. L'utilisateur range ses anciens dossiers au fur et a mesure avec le raccourci `RANGER`. L'agent peut le suggerer en une ligne quand il travaille dans un dossier pas encore range.

---

## Interfaces HTML

Regle obligatoire pour tous les agents :

- Chaque fois que l'agent termine une modification d'une interface HTML, il ouvre directement le fichier dans le navigateur de l'utilisateur, sans attendre qu'on le demande.
- Sous Windows : `Start-Process "chemin\du\fichier.html"` (navigateur par defaut).
- Ouvrir le fichier principal concerne par la modification, une seule fois a la fin, pas apres chaque petite etape intermediaire.

---

## Raccourcis utilisateur

Les raccourcis peuvent etre ecrits en majuscules, minuscules ou dans une phrase naturelle. L'agent doit reconnaitre l'intention meme si la formulation varie.

### `ETAT PROJET`

Lire `INSTRUCTIONS.md`, `CONTEXTE.md` et `README.md` du dossier projet courant, puis produire un etat clair :

- objectif du projet ;
- etat actuel ;
- fichiers importants ;
- risques ou points bloquants ;
- prochaine action logique.

Ne modifier aucun fichier.

### `SESSION`

Demarrer une session de travail proprement :

- lire les trois fichiers projet ;
- verifier rapidement les nouveautes visibles dans le dossier ;
- rappeler les contraintes importantes ;
- proposer les actions utiles pour la session.

Ne modifier aucun fichier sans demande explicite.

### `NOUVEAU PROJET`

Initialiser un nouveau dossier projet.

L'agent doit :

- prendre connaissance du contenu du dossier courant ;
- identifier les fichiers, dossiers, formats et objectifs probables ;
- detecter le type de projet probable :
  - site web ;
  - document administratif ;
  - Excel, comptabilite ou tableau de suivi ;
  - PDF, Word ou document imprime ;
  - Canva, design ou presentation ;
  - dossier d'archives ;
  - autre type a preciser ;
- creer si necessaire, dans `Donnees/`, les trois fichiers communs :
  - `INSTRUCTIONS.md`
  - `CONTEXTE.md`
  - `README.md`
- remplir ces fichiers avec un contenu initial utile, sans generique inutile ;
- proposer une structure de travail claire et adaptee au projet ;
- appliquer la regle "Organisation des dossiers de travail" : a la racine, seulement le fichier principal, `Donnees` et `_archives` ;
- proposer les sous-dossiers utiles dans `Donnees` sans les creer automatiquement, sauf demande claire :
  - `Donnees/sources`
  - `Donnees/exports`
  - `Donnees/previews`
  - `Donnees/assets`
  - `Donnees/data`
  - `Donnees/docs`
- signaler les fichiers a conserver, a classer ou a verifier ;
- terminer par un `ETAT PROJET` ;
- ne rien supprimer sans confirmation explicite.

Les fichiers crees doivent rester sobres et utiles :

- `INSTRUCTIONS.md` : regles de travail du projet.
- `CONTEXTE.md` : etat initial, decisions, hypotheses, points d'attention.
- `README.md` : presentation, structure, fichiers importants, commandes utiles.

L'agent ne doit pas imposer une structure generique. La structure proposee doit correspondre au contenu reel du dossier.

### `PLAN`

Analyser le dossier ou la demande sans modifier de fichier.

L'agent doit proposer un plan d'action court avant de travailler :

- objectif compris ;
- fichiers ou dossiers a verifier ;
- etapes proposees ;
- risques ou confirmations necessaires.

Ne modifier aucun fichier.

### `MAJ MD`

Mettre a jour les trois fichiers communs du dossier projet courant :

- `INSTRUCTIONS.md`
- `CONTEXTE.md`
- `README.md`

Regles :

- Mettre a jour uniquement les informations utiles, stables et verifiees pendant la session.
- Ne pas recopier tout l'historique de conversation.
- `INSTRUCTIONS.md` recoit les regles de travail durables.
- `CONTEXTE.md` recoit le contexte, les decisions prises, l'etat actuel et les points d'attention.
- `README.md` recoit la presentation du projet, la structure, les fichiers importants et les commandes utiles.
- Ne pas inventer une information manquante.
- Ne pas creer de fichiers `AGENTS.md`, `CLAUDE.md` ou `GEMINI.md` dans les dossiers projet.
- Si un des trois fichiers n'existe pas, le creer dans `Donnees/`, seulement si le dossier est bien un dossier projet.
- Si les trois fichiers sont encore a la racine d'un ancien projet, proposer de les deplacer dans `Donnees/`.

### `CHECK` ou `CHECK PROJET`

Verifier le dossier projet sans modifier :

- incoherences entre fichiers ;
- doublons evidents ;
- fichiers manquants ;
- noms suspects ;
- consignes contradictoires ;
- risques avant livraison.

Presenter les constats par priorite et proposer les corrections.

### `PREVIEW`

Generer ou verifier une previsualisation quand le projet le permet.

Pour le site internet et le yearbook :

- utiliser le bac-a-sable ou les fichiers de preview quand ils existent ;
- verifier le rendu visuel avant validation ;
- signaler les problemes visibles ;
- ne pas modifier les pages reelles sans validation ou consigne claire.

### `FINAL` ou `EXPORT`

Preparer une version livrable du projet :

- verifier les consignes d'export dans `README.md` ou `CONTEXTE.md` ;
- produire le fichier ou dossier final attendu ;
- nommer clairement l'export ;
- signaler les limites connues.

Ne pas supprimer les anciens exports sans confirmation.

### `NETTOYAGE`

Analyser le dossier pour proposer un nettoyage :

- fichiers temporaires ;
- doublons ;
- anciennes versions ;
- exports obsoletes ;
- fichiers inutilises probables.

Ne rien supprimer sans confirmation explicite.

### `ARCHIVE`

Preparer un archivage propre :

- proposer les fichiers ou dossiers a archiver ;
- utiliser ou creer le dossier `_archives` a la racine, avec un sous-dossier `AAAA-MM-JJ_motif` et un `LISEZ-MOI.md` ;
- garder les originaux accessibles ;
- ne rien supprimer sans confirmation explicite.

### `RANGER`

Mettre le dossier courant aux normes de la regle "Organisation des dossiers de travail". Ne s'applique qu'au dossier ou l'utilisateur travaille, jamais aux autres.

Etape 1, proposition (sans rien deplacer) :

- identifier le fichier de travail principal qui reste a la racine ; en cas de doute, demander ;
- lister ce qui va dans `Donnees/` (dont `INSTRUCTIONS.md`, `CONTEXTE.md`, `README.md`) et dans quel sous-dossier ;
- lister ce qui part dans `_archives/AAAA-MM-JJ_rangement/` (anciennes versions, doublons, fichiers qui ne servent plus) ;
- reperer les liens et chemins a corriger (HTML, scripts, formules Excel, raccourcis) ;
- signaler les risques : fichier ouvert, lien vers un autre dossier, lecteur instable, outil qui attend un chemin fixe.

Etape 2, apres validation explicite de l'utilisateur :

- deplacer les fichiers, sans rien supprimer ;
- corriger les liens et chemins ;
- verifier que le fichier principal fonctionne toujours (ouverture, liens, scripts) ;
- ecrire le `LISEZ-MOI.md` de l'archive ;
- mettre a jour `README.md` (nouvelle structure) et `CONTEXTE.md` (date du rangement).

Terminer par la liste de ce qui a bouge et le resultat de la verification.

### `COMPTE RENDU` ou `FIN SESSION`

Cloturer une session :

- resumer ce qui a ete fait ;
- lister les fichiers modifies ;
- noter les points a reprendre ;
- mettre a jour `CONTEXTE.md` si des decisions ou changements durables ont eu lieu ;
- proposer `MAJ MD` si `INSTRUCTIONS.md` ou `README.md` doivent aussi etre ajustes ;
- rappeler en une ligne `SAUVEGARDE ?` si des fichiers d'un projet sauvegarde ont change (rappel seulement, ne rien envoyer sans le mot-cle).

### `SAUVEGARDE`

Envoyer les travaux sur GitHub (depot prive `BiggleOne/la-citadelle`).

- Script : `Citadelle\Travaux\github-sauvegarde\sauvegarder.ps1`. Liste des dossiers : `projets.txt` a cote (ajouter un projet = ajouter une ligne).
- D'abord `sauvegarder.ps1 -Essai` : montrer a l'utilisateur, par dossier, ce qui a change (ajouts, retraits, taille).
- Puis `sauvegarder.ps1 -Message "..."` avec un message court en francais qui dit ce qui a change (ex. `Horaire : export PDF profs`).
- Confirmer en une ligne : envoye, nombre de changements, dossiers touches. Signaler toute source absente (disque E: non branche).
- Principe : GitHub garde uniquement ce qui sert a tout reinstaller (code, scripts, configs, design system, polices, maquettes, tests, documentation, `Citadelle\`). Les donnees restent sur `T:` / `W:`.
- Jamais dans le depot : donnees nominatives (eleves, profs, RH), exports GIPS et autres exports recalculables (pages et JSON generes), donnees vivantes et sauvegardes automatiques (`donnees.js`, `sauvegardes\`), cles et fichiers de connexion (`registre_comptes.csv`), `_archives`, artefacts jetables (`output`, `previews`, `.zip`, `.lock`). La liste exacte est dans `sauvegarder.ps1` (`$exclDossiers`, `$exclFichiers`), recopiee dans `depot\.gitignore`.
- Le script retire ces fichiers de la copie `depot\` (jamais des sources) et bloque l'envoi s'il en reste un. L'essai a blanc les compte (ligne `EXCLUSIONS`, detail dans `journal\exclusions.txt`).
- Nouveau fichier nominatif ou recalculable dans un projet sauvegarde : l'ajouter aux deux listes (script et `.gitignore`) avant d'envoyer. En cas de doute, demander.
- Git portable : `Citadelle\Travaux\outils-git\PortableGit`. Si GitHub redemande la connexion, une fenetre s'ouvre : l'utilisateur se connecte.

Dossiers qui changent (l'essai a blanc les signale ; traiter avant d'envoyer) :

- `SOURCE ABSENTE` : le dossier a ete renomme, deplace, supprime, ou le disque E: n'est pas branche. Demander a l'utilisateur ce qui s'est passe, chercher le nouveau chemin, puis corriger la ligne de `projets.txt`. Garder le meme dossier de destination quand c'est le meme projet, pour garder son historique.
- `ORPHELIN` : un dossier du depot ne correspond plus a aucune ligne (projet regroupe ou supprime). Proposer de le retirer du depot (`git rm -r`) ; l'historique le garde. Ne rien retirer sans accord.
- `VERIFIER` (20 retraits ou plus dans un dossier) : demander si c'est une reorganisation voulue avant d'envoyer. Un dossier vide par erreur ne doit pas partir.
- Regroupement : corriger `projets.txt` (une ligne pour le dossier d'accueil), retirer l'ancien dossier du depot, le dire dans le message (ex. `Dotation regroupee dans Gips Dir`).
- Nouveau dossier projet (avec `INSTRUCTIONS.md`, `CONTEXTE.md`, `README.md`) : proposer de l'ajouter a `projets.txt`. Il n'est pas sauvegarde tant qu'il n'a pas sa ligne.
- Toute modification de `projets.txt` est mise a jour dans le tableau du `README.md` du depot.

---

## Standards visuels - Palette Ixelles

| Role | Couleur | Hex |
|------|---------|-----|
| Principale | Teal | `#00928E` |
| Profond | Titres, fonds forts | `#006B68` |
| Nuit | Contraste maximal | `#004A47` |
| Pale | Fonds legers | `#E0F4F3` |
| Fond page | Blanc casse | `#F7F5F2` |
| Texte | Anthracite | `#2C2C2C` |
| Secondaire | Gris | `#6B6B6B` |
| Accent | Sable, ponctuel | `#E8DCC8` |

### Typographie

- Titres : **Expletus Sans Bold**
- Sous-titres : **Expletus Sans Regular**
- Corps : **Montserrat Regular**
- Labels/donnees : **Montserrat SemiBold**
- Legendes : **Montserrat Light Italic**

---

## Standards Excel

- Formules obligatoires, pas de valeurs en dur quand un calcul est attendu.
- Format nombres : `#,##0.00` pour les montants.
- Dates : `JJ/MM/AAAA` ou `JJ mois AAAA`.
- Onglets : noms courts, clairs, maximum 20 caracteres.
- Filtres actives et premiere ligne figee.
- Mise en forme conditionnelle avec la palette Ixelles.
- Verifier les formules avant livraison.

---

## Standards texte - Humanizer

Appliquer systematiquement le skill `humanizer` quand il est disponible.

- Aucune formule reconnaissable comme generee par IA.
- Phrases courtes, claires et adaptees au destinataire.
- Ton adapte : parents, direction, administration ou equipe.
- Pas de repetitions inutiles.
- Double passage final : "Ca sonne IA ?" puis corriger si necessaire.

---

## Chantier - Dossiers personnel MDP

- Structure type, presente meme si vide :
  1. `01 - Identification`
  2. `02 - Carriere S12 CAD`
  3. `03 - Absences Conges DPPR`
  4. `04 - Accidents`
  5. `05 - Divers`
- Nommage des fichiers : `AA_AA_TYPE_NOM_MOTIF_DATE.ext`, avec `_`.
- Attention : `LAUREYS` et `LAURYS` sont deux personnes distinctes. Ne pas fusionner.
- Archives : `90 - ARCHIVES MDP`.
- Documents collectifs : `02 - DOCUMENTS COLLECTIFS`.

---

## Chantier - Site internet EPEP

- Reference bac-a-sable : `Documents\Site internet\Elementor\Pages\98-Bac-a-sable\Metiers-Test`.
- Style : dot-grids, motion-marks, bento mosaic CSS Grid.
- Toujours tester dans le bac-a-sable avant de modifier les pages reelles.

---

## Domaines prioritaires

### Gestion des paiements parents

- Suivi des versements, relances et arrieres.
- Fichiers Excel de synthese mensuelle ou trimestrielle.
- Rapports de cloture comptable.
- Courriers : relances, recus, confirmations.

### Dossiers personnel

- Organisation des fiches d'identification.
- Archivage logique par annee ou statut.
- Syntheses : effectifs, contrats, documents administratifs.
- Nettoyage et tri avant archivage.

### Fournitures

- Inventaires Excel : stock, reapprovisionnement.
- Devis et commandes.
- Suivi des consommables par secteur.
- Rapports d'utilisation.

### Etablissement

- Documents administratifs : circulaires internes, plannings, affectations.
- Rapports pour la direction.
- Syntheses de reunions.
- Statistiques et tableaux de bord.

---

## Processus de travail

1. **Clarifier** : destinataire, usage, ton, donnees, contraintes.
2. **Analyser** : incoherences, ameliorations, ambiguites.
3. **Previsualiser** : structure, sections, nombre de pages.
4. **Corriger** : orthographe, grammaire, humanisation.
5. **Generer** : creer le fichier au bon endroit.
6. **Proposer** : amelioration concrete ou confirmation.

---

## Contraintes absolues

- Pas de modification systeme sans demande explicite.
- Pas de suppression sans confirmation explicite.
- Pas de chemins en dur : utiliser `%USERPROFILE%` ou des chemins relatifs.
- Pas de contenu generique sans contexte EPEP.
- Ne pas confondre les homonymes ou noms proches dans les dossiers personnel.
