# Vérifications de livraison - 05/11/2026

- Extraction initiale et seconde actualisation : réussies sur le réseau.
- Données : 537 fiches, 482 personnes inscrites, 2 049 inscriptions, 144 groupes, 68 dossiers à compléter, 28 cours sans attribution.
- Contrôles navigateur Edge : navigation, filtres, tri accessible, recherche sans résultat, pagination, fiches, export, aide et absence de débordement mobile.
- Zéro erreur JavaScript et zéro requête HTTP externe pendant les parcours contrôlés.
- Export de contrôle relu avec openpyxl : 28 lignes, filtre A1:E29, première ligne figée, aucune formule issue du texte.
- Source inexistante simulée : code d’erreur attendu, empreinte SHA256 de data.js inchangée, état d’erreur enregistré puis statut réel rétabli.
- Verrou simultané : code 2, fichiers de données et de statut inchangés.
- Nettoyage : aucune copie temporaire restante.
- Rendu bureau et mobile inspecté. Captures conservées dans ce dossier réseau.

Point métier restant : groupe 02A sans référence d’UE dans la base. Signalé sans modifier l’original.
Validation avec quelques situations connues dans Gips à effectuer avec l’utilisateur.
## Contrôle des requêtes

- Neuf requêtes testées : comptages, recherche vide, filtre de section, réinitialisation, tri et changement de requête après tri.
- Résultats sur la photographie chargée : 15 lignes de section (dont sans rattachement), 144 groupes, 20 sorties, 68 dossiers, 44 professeurs, 28 cours sans attribution, 10 démarrages dans les 30 jours, 9 capacités manquantes, 1 référence d’UE absente.
- Somme des périodes de la synthèse professeurs comparée au total des attributions extraites : identique.
- Export sorties relu avec openpyxl : 20 lignes, filtre, première ligne figée et règle de calcul présents.
- Aucun débordement horizontal du catalogue sur écran étroit ; captures conservées sur le réseau.
- Vues existantes : tests de non-régression réussis, aucune erreur JavaScript, aucun appel HTTP externe.
## Gestion v2 - 06/11/2026

Tests gestion.cjs réussis en prévisualisation puis sur la version livrée : 60 enseignants, 542 étudiants, 149 groupes, 14 sections. Contrôles des données signalétiques et diplômes sans affichage dans les journaux, inscriptions, périodes de cours/autonomie, dates, liens entre les quatre rubriques, retour entre fiches, recherche, filtres, tri, pagination, export de fiche et mobile. Zéro erreur JavaScript et zéro appel HTTP externe.

Tests model.cjs : 30 p + 18 p = 48 p ; composantes absentes ; début futur, dernier jour, dates inversées ; formats d’adresse détaillé et ancien.

Tests queries.cjs : neuf requêtes conservées, résultats cohérents avec la nouvelle extraction.

Les fichiers gestion-accueil.png, gestion-enseignant.png, gestion-ue.png, gestion-mobile.png, fiche-enseignant.xlsx et ue-calendrier.xlsx restent sur le réseau. Les captures de fiches de contrôle masquent les coordonnées et diplômes.