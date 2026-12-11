---
name: reference-outils-tests
description: "Où sont Node, Playwright et Python sur le PC (réinstallés le 01/12/2026 après disparition) et piège du certificat réseau"
metadata:
  node_type: memory
  type: reference
  originSessionId: 50244dfc-98f4-4ae4-add8-8038add4a09a
  modified: 2026-12-09T14:16:07.740Z
---

Le 01/12/2026, Node, Python et Playwright avaient disparu du PC (réinitialisation probable). Réinstallés avec accord :
- Node portable : `%USERPROFILE%\Citadelle\Travaux\outils-tests\node-v26.14.0-win-x64` (pas dans le PATH, l'ajouter dans chaque commande PowerShell).
- Playwright : `Citadelle\Travaux\outils-tests\playwright-audit`, relié par jonction à `%USERPROFILE%\.codex\tools\playwright-audit` (chemin codé en dur dans ~54 tests des projets T:). Utilise le Chrome/Edge installés, pas de navigateur téléchargé.
- Python 3.12 via winget (compte utilisateur) : `%LOCALAPPDATA%\Programs\Python\Python312\python.exe`, + Pillow, PyMuPDF.
- Réseau de la commune : inspection HTTPS. `npm` échoue (SELF_SIGNED_CERT_IN_CHAIN) sans `NODE_OPTIONS=--use-system-ca` ; pip passe (truststore). Ne jamais désactiver la vérification TLS.
- winget n'a pas de Node LTS en portée utilisateur : prendre le zip officiel nodejs.org et vérifier SHASUMS256.

09/12/2026 : la jonction `%USERPROFILE%\.codex\tools\playwright-audit` a disparu (Codex déplacé dans Citadelle\codex). Ne pas la recréer à la racine du profil : lancer les anciens tests avec `$env:USERPROFILE` pointé vers un dossier du scratchpad contenant `.codex\tools\playwright-audit` (jonction vers Citadelle\Travaux\outils-tests\playwright-audit). Le chemin de Node est `outils-tests\node-v26.14.0-win-x64`.

**How to apply:** si un test échoue avec « node introuvable » ou module playwright manquant, vérifier d'abord ces emplacements. Lié à [[project-app-horaires]].
