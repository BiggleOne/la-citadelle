À coller dans Claude Code, à la racine du dépôt de l’app IFC Évaluations, après avoir copié le dossier `design_handoff_ifc_evaluations/` dans le dépôt.

---

Lis `design_handoff_ifc_evaluations/REGLES.md` puis `README.md` en entier (REGLES.md prime en cas de conflit), puis ouvre dans un navigateur `Test grille longue.dc.html` (vue enseignant à implémenter : jusqu’à 25 critères et 7 degrés de maîtrise) et `DirectionIFC.dc.html`. Ce sont des références de design, pas du code à copier.

Contexte : l’app existante est en JS vanilla (`Maquette.html`, `interface.js`, `interface.css`, `evaluation.js`, `window.IFCServeur`). Ne change pas de stack et ne réécris pas IFCServeur.

Commence par les points P1 de REGLES.md. Procède par étapes, et montre-moi le diff de chacune avant de passer à la suivante :
1. Crée `tokens.css` avec les variables du README et remplace progressivement les couleurs en dur d’`interface.css`. Liste-moi les couleurs actuelles qui n’ont pas d’équivalent.
2. Extrais les règles métier dans `domaine/regles.js` (fonctions pures). Compare-les avec `evaluation.js` et **signale-moi chaque divergence au lieu de trancher seul**.
3. Vue enseignant : grille desktop, puis fiche par élève sous 720 px, avec tous les états du README (chargement, enregistrement, erreur réseau, lecture seule, vide, annulation).
4. Vue direction : Conseil des études en grille avec panneau latéral et raccourcis clavier.
5. Passe d’accessibilité : clavier, focus, aria, contraste.

Contraintes : pas de nouvelle dépendance ; pas d’animation décorative ; pas de cartes ni de tuiles de chiffres ; un seul bouton primaire par écran ; le rouge est réservé à non acquis, refus et erreur.
