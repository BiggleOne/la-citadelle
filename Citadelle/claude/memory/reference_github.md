---
name: reference-github
description: Git portable + compte GitHub BiggleOne pour sauvegarder les travaux ; plan dans Citadelle\Travaux\github-sauvegarde\PLAN.md ; phase 1 (test) OK le 10/12/2026
metadata:
  node_type: memory
  type: reference
  originSessionId: adc59f49-37dd-4adb-b6b3-8798db641213
  modified: 2026-12-12T19:08:26.687Z
---

- Compte GitHub de Bilal : **BiggleOne** (adresse de signature noreply : 277545265+BiggleOne@users.noreply.github.com). Dépôts privés.
- Git portable : `%USERPROFILE%\Citadelle\Travaux\outils-git\PortableGit\cmd\git.exe` (pas dans le PATH, l'ajouter dans la commande). Réglages en `--system` (schannel, longpaths, credential.helper=manager).
- Plan complet et suivi : `Citadelle\Travaux\github-sauvegarde\PLAN.md`. Phase 1 (dépôt `test-sauvegarde`) validée le 10/12/2026. Phase 2 faite le 10/12/2026 : dépôt privé `BiggleOne/la-citadelle` (nom choisi par Bilal), 3 720 fichiers / ~400 Mo, raccourci SAUVEGARDE dans INSTRUCTIONS.md. Script `Citadelle\Travaux\github-sauvegarde\sauvegarder.ps1` (-Essai puis -Message), liste `projets.txt`, copie locale `depot\`.
- Proxy communal XLFIRE : refuse un envoi de ~400 Mo d'un coup (HTTP 502) et coupe parfois un envoi (le script réessaie 3 fois). Pour un gros ajout, envoyer en lots de ~40 Mo.
- Règle décidée par Bilal le 11/12/2026 : GitHub ne garde que ce qui sert à tout réinstaller (code, scripts, configs, design, docs, Citadelle). Jamais de données nominatives (élèves, profs, RH), d'exports recalculables (GIPS, pages générées) ni de fichiers jetables : ils restent sur T: / W:. Exclusions dans `sauvegarder.ps1` + `depot\.gitignore`, purge de la copie et contrôle bloquant avant `git add`. Fait le 11-12/12/2026 : dépôt GitHub supprimé et recréé, 1 commit initial propre (2 132 fichiers, 63 Mo, passé d'un bloc), ancien historique local supprimé. Reste : Bilal doit renouveler le mot de passe d'application WordPress.
- Hub EPEP lu sur `E:\Sauvegarde PC 2026-12-01\Documents\HUB EPEP` : si E: absent, le script le signale.
- Connexion : l'environnement agent impose `GCM_INTERACTIVE=never` ; pour se (re)connecter, mettre `$env:GCM_INTERACTIVE='auto'` dans la commande puis lancer git clone/push : le navigateur s'ouvre pour Bilal.
- Réseau communal : Git passe grâce à `http.sslBackend schannel` (même inspection HTTPS que dans [[reference-outils-tests]]).
