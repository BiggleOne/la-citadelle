# La Citadelle

Sauvegarde de mes travaux EPEP et IFC : outils HTML, scripts, extensions WordPress, consignes et mémoire des agents.

Dépôt **privé** : ne pas le rendre public, ne pas ajouter de collaborateur. Il ne contient que ce qui sert à tout réinstaller (code, scripts, configs, design, documentation). Aucune donnée d'élève, de prof ou RH : elles restent sur T: / W:.

## Où va chaque dossier

| Dossier du dépôt | Emplacement réel |
|---|---|
| `IFC/00-IFC-Campus` | `T:\Ecole_IFC\00. IFC Campus` |
| `IFC/02-Horaire` | `T:\Ecole_IFC\02. Horaire` |
| `IFC/03-Organisation-annee` | `T:\Ecole_IFC\03. Organisation de l'année` |
| `IFC/04-Suivi-eleves` | `T:\Ecole_IFC\04. Suivi des élèves` |
| `IFC/05-Evaluation-IFC` | `T:\Ecole_IFC\05. Evaluation IFC` |
| `IFC-Direction/01-Mail-Office-etudiants` | `T:\Ecole_IFC_Direction\01 - Mail Office étudiants` |
| `IFC-Direction/02-Gips-Dir` | `T:\Ecole_IFC_Direction\02 - Gips Dir` |
| `IFC-Direction/03-Dotation` | `T:\Ecole_IFC_Direction\03 - Dotation` |
| `IFC-Direction/04-App-IFC` | `T:\Ecole_IFC_Direction\04 - App IFC` |
| `IFC-Direction/05-Organisation-annee-suivante` | `T:\Ecole_IFC_Direction\05. Organisation année scolaire suivante` |
| `IFC-Direction/06-Cartographie-formations` | `T:\Ecole_IFC_Direction\06 - Cartographie formations` |
| `IFC-Direction/07-CET-2026-2027` | `T:\Ecole_IFC_Direction\07 - CET 2026-2027` |
| `EPEP/HUB-EPEP` | `E:\Sauvegarde PC 2026-12-01\Documents\HUB EPEP` |
| `Citadelle/` | `%USERPROFILE%\Citadelle` (sélection : consignes, skills, plans, mémoire) |

La liste qui fait foi est `Citadelle/Travaux/github-sauvegarde/projets.txt`.

## Ce qui n'est pas ici

- `registre_comptes.csv` (mots de passe des élèves) : uniquement sur T:.
- Les données : exports GIPS, données de l'horaire et leurs sauvegardes automatiques, listes d'élèves, exports avec des noms de profs. Elles restent sur T: / W:.
- Ce qui se refait : pages et JSON générés, ZIP des extensions (`construire_extension.py`, `construire_zip.py`), pages CET (`analyser_cet.py`), captures de tests. La liste exacte des exclusions est dans `sauvegarder.ps1` et `.gitignore`.
- Après une réinstallation, relancer les extractions GIPS et les scripts de construction pour retrouver les données.
- Les dossiers `_archives` : ils restent sur T:. Pour les versions récentes, l'historique Git suffit.
- Les conversations avec les agents, les connexions, les outils installés (Git, Node, Python, Playwright).

## Sauvegarder

Dire **SAUVEGARDE** à l'agent, ou lancer :

```powershell
& "$env:USERPROFILE\Citadelle\Travaux\github-sauvegarde\sauvegarder.ps1" -Essai       # voir sans rien envoyer
& "$env:USERPROFILE\Citadelle\Travaux\github-sauvegarde\sauvegarder.ps1" -Message "Horaire : export PDF profs"
```

## Tout récupérer sur un nouveau PC

1. Installer Git (PortableGit dans `Citadelle\Travaux\outils-git`).
2. `git clone https://github.com/BiggleOne/la-citadelle.git` puis se connecter à GitHub dans la fenêtre qui s'ouvre.
3. Recopier chaque dossier à son emplacement réel (tableau ci-dessus).
4. Reconnecter Claude Code et Codex. La Citadelle reprend ses consignes et sa mémoire.
