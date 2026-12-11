# Suivi administratif IFC

Suivi des échéances et validations administratives des UE, avec répartition des responsabilités.

## Fichiers

- Suivi IFC.html : interface principale.
- Ephemerides.xlsx : planning, UE, dates et paramètres.
- suivi.json : état du suivi et attributions ; ne pas modifier manuellement pendant l'utilisation.
- assets/ : ressources techniques, notamment xlsx.full.min.js pour lire l'Excel.
- docs/ : dossier existant, contenu non examiné pendant cette session.
- Donnees/ : INSTRUCTIONS.md, CONTEXTE.md et README.md ; scripts/ : `corriger-ouverture.cjs` (correction de l'ouverture du 26/11/2026) et `test-ouverture.cjs` (essai en navigateur sur une copie).
- _archives/ : copies de sécurité et anciennes versions.

## Utilisation

1. Ouvrir Suivi IFC.html dans Edge ou Chrome.
2. Sélectionner ou autoriser le dossier contenant Ephemerides.xlsx et suivi.json lorsque l'interface le demande.
   Si rien n'avance, le suivi l'explique après quelques secondes et propose « Oublier le dossier et recommencer ». Pour changer de dossier : « Choisir un autre dossier » sous le bouton d'ouverture. Seul le dossier « 03. Organisation de l'année » contenant suivi.json est accepté.
3. Choisir son nom pour accéder aux tâches.
4. Après une modification du HTML, actualiser la page avec Ctrl + F5.

Les cartes, le tableau et le résumé affichent le numéro administratif ainsi que les dates de début et de fin des UE.

Pour modifier les délais, utiliser l'onglet Paramètres de l'Excel, puis enregistrer. Si les dates calculées sont vides, ouvrir l'Excel et l'enregistrer avant de recharger le suivi.

## Contrôles et maintenance

Avant remplacement du HTML, créer une copie dans un sous-dossier daté de _archives et documenter le remplacement dans LISEZ-MOI.md. Vérifier la syntaxe du JavaScript, l'enregistrement effectif puis le rendu dans le navigateur.

Aucune procédure d'export distincte n'a été vérifiée. Les chemins de chargement actuels supposent que les fichiers de données restent à leur emplacement historique.