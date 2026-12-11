# Instructions - Dotation IFC

- La base Gips n'est jamais modifiée : lecture seule (`Mode=Read`).
- Une UE exclue (⊘) reste toujours visible : pas de suppression ni de masquage des UE de la base (demande de l'utilisateur, pour éviter les erreurs).
- Requêtes sur la base : une à la fois, courtes. Une longue analyse a verrouillé la base le 10/11/2026.
- Ne pas modifier `Dotation_IFC.xlsx` pendant que la page est ouverte. Fermer Excel avant de saisir dans la page, sinon l'enregistrement échoue.
- Si une correction est faite dans Excel, garder les colonnes et les noms d'en-tête tels quels. La page relit les colonnes par leur nom.
- Ne pas supprimer `_archives`. Pour restaurer : copier une archive à la place de `Dotation_IFC.xlsx`.
- Le dossier `Dumeunier` est personnel : ne pas y toucher.
- Modifier la page sur une copie, tester avec `_tests/page.cjs` (dossier simulé en mémoire, jamais les vraies données), puis remplacer.
- Pas de dialogues navigateur (alert, confirm, prompt). Pas de tirets longs dans les textes.
- Direction artistique propre à l'outil (Schibsted Grotesk + Inter, encre, bleu dotation, ambre convention, vert FSE). La charte Ixelles n'est pas appliquée, à la demande de l'utilisateur.
- Interface en français, simple. Ne pas ajouter de fonctions sans besoin réel.
