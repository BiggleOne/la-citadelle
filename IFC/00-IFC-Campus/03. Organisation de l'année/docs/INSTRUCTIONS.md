# Instructions - Suivi encodage IFC

## Règles de travail

- Ne jamais modifier `suivi.json` à la main ni le supprimer : il contient le travail de toute l'équipe.
- Ne pas modifier l'onglet `Synthèse` : il est calculé. Les délais se changent dans `Paramètres`.
- Coller l'export GIPS tel quel dans l'onglet `2026-2027`, sans changer l'ordre des colonnes.
- Modifier l'Excel avec Excel (ou par automatisation Excel) plutôt qu'avec openpyxl : openpyxl supprime une partie de la mise en forme conditionnelle.
- Toujours enregistrer l'Excel après une modification : la page lit les valeurs calculées enregistrées.

## Modifier la page HTML

- Travailler sur une copie hors de T:, puis la copier sur `Suivi IFC.html`.
- Tester avant de déployer : Chromium headless avec un dossier simulé en mémoire, pour ne jamais toucher aux vraies données.
- Si `Suivi IFC.html` est verrouillé (onglet ou aperçu ouvert), renommer l'ancien fichier puis écrire le nouveau.
- Pas de dialogues navigateur (`alert`, `confirm`, `prompt`) : confirmations et saisies se font dans la page.
- Garder une seule page HTML dans le dossier, pour éviter que l'équipe ouvre une ancienne version.
- Une conversion de données (fonction `normalize`) ne doit jamais supprimer une validation existante. Avant de changer la structure de `suivi.json`, vérifier le fichier réel et les copies de `_archives`.
- Le test doit couvrir le circuit complet : validations éducateur, envoi à Aland (UE longue et UE courte), Doc 1 / Doc 2, renvoi et correction, Résumé, et la conservation des anciennes données.
- Après chaque test, fermer le Chromium de test, sinon le test suivant se connecte à l'ancien et ne teste rien.

## Vocabulaire et style

- Dire « Point d'attention » ou « Échéance passée », jamais « En retard ».
- Tags des tâches en couleurs pastel : DocA bleu, Listes présence pêche, Doc 1 & 2 lavande, Doc 1D vert d'eau.
- Garder l'interface épurée : une ligne d'état par carte, pas d'information en double.
- Direction artistique propre à cet outil (Fraunces + Instrument Sans, vert profond, fond papier). Elle a été choisie volontairement à la place de la charte Ixelles.
- Pas de tirets longs dans les textes.
- Interface simple : ne pas ajouter de fonctions sans besoin réel de l'équipe.
