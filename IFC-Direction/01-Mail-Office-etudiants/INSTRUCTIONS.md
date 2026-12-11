# Règles de travail

## Sécurité

- Ce dossier (Direction) contient le registre avec tous les mots de passe : accès réservé à la direction et à l'économat.
- Le secrétariat n'a accès qu'à `T:\Ecole_IFC\01. Mail étudiants`, qui ne doit contenir **que** `Fiches_comptes_eleves.html`. Ne jamais y copier le registre, les scripts ou les archives.
- Le chemin de publication est défini dans `_scripts\_commun.ps1` (variable `$Publication`).
- Ne jamais envoyer les fiches ou le registre par mail, ni les afficher.
- Une fiche = un élève, remise en main propre.

## Comptes

- Domaine élèves : `@ifcxl.com`. Aucun enseignant n'a de compte sur ce domaine.
- Adresse : `prenom.nom@ifcxl.com`, premier prénom seulement, sans accents ni espaces. Si l'adresse est prise : `prenom.nom2@`, `3`...
- Licence : `STANDARDWOFFPACK_STUDENT`. Pays d'utilisation : `BE`.
- Mot de passe aléatoire (`Ifc` + 6 caractères + 2 chiffres + `!`), **sans changement obligatoire** à la première connexion (choix du 07/10/2026 : les élèves se connectent surtout sur téléphone).
- On **désactive** d'abord, on ne supprime qu'après plusieurs semaines sans réclamation.

## Comptes à ne jamais toucher

- `Muriel.ngoie@ifcxl.com` (compte avec droits d'administration).
- Comptes partagés : `english1@` à `english5@`, `user01@` à `user15@`, `user.one@`..., `utilisateur01@` à `utilisateur15@`, `utilisateur.un@`...
- Comptes de service : `numerique@`, `pasrepondre@`.

## Scripts

- Toujours passer par les scripts de `_scripts` : ils mettent à jour le registre, écrivent un journal et régénèrent les fiches.
- Ne pas modifier `Fiches_comptes_eleves.html` à la main.
- Une modification faite directement dans le centre d'administration Microsoft n'apparaît pas dans le registre. Dans ce cas, relancer `2_Nouveau_mot_de_passe.ps1` pour l'élève concerné.
- Ne rien supprimer sans confirmation explicite.
- Lancer PowerShell sans droits administrateur (sinon T: est invisible) ou utiliser le chemin réseau indiqué dans le README.
- Dans les scripts, ne jamais réutiliser un nom de variable déjà défini dans `_commun.ps1` en changeant seulement la casse : PowerShell ne fait pas la différence (`$Registre` = `$registre`). Le chemin du registre s'appelle `$FichierRegistre`.
- Avant de remplacer les fiches publiées, ne pas les supprimer : un fichier supprimé alors qu'il est ouvert sur un autre poste reste bloqué jusqu'à sa fermeture. Toujours renommer puis publier.
