# Contexte — Suivi IFC

## État au 18/11/2026

Le dossier contient un suivi HTML des tâches administratives liées aux UE : DocA, listes de présence, Doc 1 & 2 et Doc 1D. Les attributions et validations sont partagées au moyen des fichiers du dossier sélectionné dans l'application.

Sources vérifiées dans le code :
- Ephemerides.xlsx : onglet Synthèse pour les UE et dates, Paramètres pour les délais, UE - Sections pour le rattachement aux sections.
- suivi.json : avancement, validations et attributions.

## Modification réalisée

Le 18/11/2026, ajout du numéro administratif, de la date de début et de la date de fin sous le nom des UE dans les cartes, le tableau et le résumé. Ces champs étaient déjà lus dans l'Excel (colonnes A, F et G de Synthèse). La fonction ueDetails mutualise leur affichage. Les données sources n'ont pas été modifiées.

La syntaxe JavaScript et la concordance du contenu enregistré ont été vérifiées. Aucun contrôle visuel en navigateur n'a été réalisé pendant cette session. Le HTML a été sauvegardé dans des sous-dossiers datés de _archives avant les tentatives d'écriture.

## Points d'attention

- Plusieurs tentatives ont échoué en raison d'un verrou sur le HTML ; la dernière a réussi et a été vérifiée. L'origine du verrou n'a pas été identifiée.
- Le code existant conserve 30 sauvegardes quotidiennes de suivi.json et supprime les plus anciennes. Ce comportement préexistant diffère de la consigne générale de non-suppression ; il n'a pas été modifié.
- Le dossier conserve son organisation historique (assets, docs et données à la racine). Seuls les trois fichiers de référence ont été créés dans Donnees. Un rangement nécessiterait une proposition puis une validation explicite.

Prochaine vérification utile : ouvrir le suivi et contrôler le rendu des nouvelles informations avec les données réelles.
## Ouverture du dossier (26/11/2026)

Même défaut que l'application des horaires (02. Horaire), signalé par le Directeur. Corrigé dans `Suivi IFC.html` :
- bouton « Ouverture… » dès le clic ; l'autorisation n'est redemandée au navigateur que si elle n'est pas déjà acquise ;
- si l'ouverture attend plus de 6 s (souvent la petite question « Modifier les fichiers ? » sous la barre d'adresse), un message explique quoi faire, avec « Oublier le dossier et recommencer » ;
- message clair si la fenêtre du dossier est fermée ou l'accès refusé (avant : rien) ;
- dossier vérifié : il doit s'appeler « 03. Organisation de l'année » (ou porter le nom du dossier de la page) et contenir Ephemerides.xlsx et suivi.json. Avant, une copie de l'Excel ailleurs était acceptée et un suivi.json séparé pouvait y être créé : les coches de cette personne n'étaient pas vues par l'équipe ;
- lien « Choisir un autre dossier » sur l'écran d'accueil (avant : seulement une fois le suivi ouvert).

Essai en navigateur sur une copie (17 contrôles, `Donnees/scripts/test-ouverture.cjs`), page ouverte depuis T: sans erreur. Ancien HTML : `_archives/2026-11-26_choix-dossier/`. Non vérifié : les postes de l'équipe. Si un poste avait retenu une copie ailleurs, ses coches peuvent se trouver dans un autre suivi.json : à rechercher si quelqu'un signale des coches disparues.
