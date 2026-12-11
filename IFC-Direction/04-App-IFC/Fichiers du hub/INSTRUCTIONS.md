# Instructions - App IFC (horaires, périodes, dotation)

## Périmètre

- On travaille uniquement dans `T:\Ecole_IFC_Direction\04 - App IFC` et dans son bac à sable `T:\Ecole_IFC_Direction\04 - App IFC TEST` (créé à la demande du Directeur le 16/11/2026).
- À la racine de `04 - App IFC` : seulement `Hub IFC.html` et le dossier « Fichiers du hub » (demande du Directeur : l'éducateur utilise aussi le dossier). Tout le reste va dans « Fichiers du hub ».
- Les autres dossiers servent de référence et restent en lecture seule :
  - `T:\Ecole_IFC\02. Horaire` (outil horaires en service, données vivantes dans `Prive\donnees.js`) ;
  - `T:\Ecole_IFC_Direction\03 - Dotation` (outil de ventilation) ;
  - `T:\Ecole_IFC_Direction\02 - Gips Dir` (pilotage, extraction Gips) ;
  - `T:\Ecole_IFC\03. Organisation de l'année` (suivi des échéances DocA, Doc 1 & 2, Doc 1D) ;
  - les classeurs Excel de l'éducateur économe dans `T:\Ecole_IFC_Direction`.
- Aucune modification des outils en service ni de la base Gips sans demande explicite.

## Base Gips (`W:\ec262027.mdb`)

- Jamais d'écriture. Travailler sur une copie temporaire, supprimée après usage.
- PowerShell 32 bits, `Microsoft.ACE.OLEDB.12.0`, `Mode=Read`.
- Requêtes courtes, une à la fois (une longue analyse a déjà verrouillé la base).
- Pas de `SELECT *` sur les tables de personnes. Ne jamais extraire mots de passe, numéros nationaux, comptes bancaires ni données sociales ou médicales.

## Méthode

- Avancer étape par étape. Pas de développement sans validation de l'étape par le Directeur.
- Réutiliser l'existant avant de construire. Toute nouvelle saisie doit éviter un double encodage.
- Relier les données par identifiant (code école `4EAC1-2-A` et identifiant Gips `024EAC1A`), jamais par le nom.
- Sauvegardes des saisies en `.xlsx` (pas de JSON), lisibles dans Excel 2013.
- `Hub IFC.html` est généré : ne jamais le modifier à la main. Modifier la page source dans `_pages` ou `_scripts/hub_gabarit.html`, puis relancer `python _scripts/construire_hub.py`, `python _scripts/creer_test.py` et les tests (`_tests`). Si `Hub IFC.html` est ouvert dans Edge, il est verrouillé : construire dans une copie pour tester, puis demander de le fermer.
- Tenir `_pages/Suivi du projet.html` à jour à chaque étape (le Directeur suit le projet par cette page), puis reconstruire le hub.
- Le suivi est rédigé au nom du Directeur, à la première personne du singulier (« j'ai… », « où j'en suis »), pour l'équipe : pas de « vous », pas de mention de l'assistant, pas de détails techniques (tests, scripts).
- **Archiver ce qui ne sert plus, à chaque étape** (demande du Directeur, 16/11/2026) : déplacer dans `_archives/AAAA-MM-JJ_motif/` avec un `LISEZ-MOI.md` qui dit quoi, pourquoi et par quoi c'est remplacé. Ne jamais supprimer. Mettre à jour les références (README, CONTEXTE, suivi). À la racine, seulement ce que le Directeur utilise.
- Données personnelles : rien ne sort du réseau de l'école, pas de publication en ligne.
- Penser à l'éducateur, qui utilise aussi le hub : libellés simples, sans jargon technique, peu d'étapes, rien à ouvrir en dehors de `Hub IFC.html`.
- Toute modification du hub est appliquée aux deux hubs (vrai et test) et vérifiée par les tests avant d'être annoncée.

## Style

- Français, phrases simples, pas de tirets longs.
- Pas de dialogues navigateur (alert, confirm, prompt) dans les pages.
