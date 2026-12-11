À coller dans Claude Code, à la racine du dépôt, après avoir copié le dossier `design_system_ifc/` dans le dépôt.

---

Lis `design_system_ifc/DA_IFC.md` en entier, puis ouvre `Reference DA IFC.dc.html` et `Test grille longue.dc.html` dans un navigateur. Ce sont des références visuelles, pas du code à copier.

Objectif : faire évoluer l’app IFC Évaluations vers une **plateforme IFC** à plusieurs modules, avec **cette DA et aucune autre**.

Contexte : l’app existante est en JS vanilla (`interface.js`, `evaluation.js`, `window.IFCServeur`). Garde cette stack, n’ajoute pas de dépendance et ne réécris pas IFCServeur.

Avant toute chose : n’altère ni les règles métier, ni les droits, ni la publication, ni les données sans mon accord écrit. Si quelque chose dans la DA entre en conflit avec `evaluation.js`, **signale-le au lieu de trancher seul**.

Procède par étapes, et montre-moi le diff et une capture avant / après de chacune :
1. Ajoute `tokens.css` et `composants.css`, puis remplace les couleurs et tailles en dur d’`interface.css` par les tokens. Liste les valeurs actuelles qui n’ont pas d’équivalent.
2. Mets en place le gabarit commun : en-tête IFC, navigation des modules selon le rôle, titre de page avec ses actions, indicateur d’enregistrement.
3. Applique-le au module Évaluations existant (encodage enseignant, puis Conseil direction), en suivant les maquettes de référence.
4. Ajoute tous les états : chargement, vide, lecture seule, erreur d’enregistrement avec Réessayer, annulation de 5 s, confirmations collectives avec le nombre d’éléments touchés.
5. Passe d’accessibilité : clavier, focus, aria, contraste, zoom 200 %, et mobile sous 720 px.

Pour chaque nouveau module ensuite : réutilise le gabarit et les composants existants. Ne crée pas de nouveau style sans me le proposer d’abord.
