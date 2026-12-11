# Contexte - Dotation IFC

## Objectif

Calculer la dotation sans erreur : savoir combien de périodes sont utilisées sur l'enveloppe de chaque année civile et combien il en reste, en sortant ce qui est financé par convention ou FSE. Outil durable, réutilisé chaque année, complété par deux personnes (jamais en même temps).

## Décisions (10/11/2026)

- HTML plutôt qu'Excel : le poste a Excel 2013 (pas de RECHERCHEX, pas de formules dynamiques). Excel reste le format de sauvegarde et d'export.
- Sauvegarde dans un .xlsx (pas de JSON pour les saisies, à la demande de l'utilisateur). Même mécanisme d'écriture que `T:\Ecole_IFC\03. Organisation de l'année` (API d'accès aux fichiers d'Edge).
- Enveloppe de dotation par année civile (choix B). Colonnes Dotation, Convention, FSE, chacune en N et N+1.
- Le × 1,25 SS s'applique à toutes les périodes (cours et autonomie). Unité : périodes.
- Stages : seul l'encadrement compte, le stage étudiant non (confirmé par l'utilisateur).
- Ventilation N / N+1 : imposée si l'UE est dans une seule année civile, sinon prorata proposé et ajustable.

## Source Gips vérifiée (ec262027.mdb)

- Groupe `T Groupes` > classe `T Classes` (Form-Cl) > catalogue `T Bibli Form` : NoAdm-BF (n° admin), Code-BF, Niv-BF > `TA Niveaux` (Cat 2 = SS, 3 = SI), NbPérBAS (cours), NbPérAUT (autonomie), NbPérSTP (encadrement), NbPérSTE (stage étudiant).
- NbPér-BF inclut déjà l'autonomie (ex. 60 = 48 + 12).
- 149 groupes : 116 SS, 32 SI, 1 sans fiche (02A). 52 à cheval sur 2026 et 2027. Total à couvrir 13 837,5 p (avant exclusions).
- À exclure probablement : 01NCCA (Personnel administratif, 0 p), n° admin 531 et 533 (exclus aussi dans l'outil de suivi). Laissé au choix de l'utilisateur via ⊘.

## Vérifications

- Test Edge sur dossier simulé : 149 lignes, prorata (014LS8A 150 p : 125 / 25), verrou d'année, dépassement signalé, enregistrement, rechargement, filtre à cheval (52), export.
- Classeur écrit ouvert et recalculé dans Excel 2013 (15.0) : mêmes totaux que la page (test : 7 266 p sur 2026, reste 2 799 sur 10 065).

## Ajouts du 10/11/2026 (après-midi)

- Retrait (ligne cachée) essayé puis abandonné à la demande de l'utilisateur : on garde l'exclusion ⊘, la ligne reste visible et grisée, tout ce qui vient de la base reste affiché.
- Tri par n° admin. Sections extraites de `T Unités` + `T Sections` : 102 groupes sur 149 ont une section, 38 en ont deux, 47 sans section.
- Regroupement par section avec sous-totaux ; export avec colonne Section(s).
- L'exclusion vaut pour un groupe d'une année scolaire : à refaire pour la nouvelle base.

## Données de dotation déjà présentes dans Gips (vérifié le 10/11/2026, lecture seule)

- `T Dotation Résultats` : totaux école par période, SD = septembre-décembre, JJ = janvier-juin (PérD_SD/JJ dotation, PérD_CG/CP cours généraux/pratiques, PérFSE_SD/JJ, Réel, Potentiel). Table **vide** (0 ligne) : probablement remplie par le calcul de dotation lancé dans Gips. Totaux seulement, pas de détail par UE.
- `T Organisations.Financ-Org` (lien `T Groupes.FormOrg-Grp` = `NoFormOrg-Org`) : type de financement par UE organisée, codes de `TA Financement` : D Dotation (100), C Convention/intervention extérieure (38), F FSE (10), E Horaire réduit (0).
- `T Attributions.Financement` : même code par attribution de cours (234 D, 83 C, 22 F).
- `Pourcent-Org` / `Pourcent2-Org` : valeurs 0, 50, 100, sens inconnu. Non utilisés.

## Pistes en attente de réponse de l'utilisateur

1. Pré-remplir la ventilation selon Financ-Org (D, C, F) avec répartition N / N+1 par les dates, et signaler les écarts avec Gips.
2. Contrôle croisé avec les totaux SD/JJ de `T Dotation Résultats`, une fois le calcul lancé dans Gips.
3. Questions posées : écran Gips qui affiche SD/JJ, sens de Pourcent-Org.

## Points d'attention

- Le .bat n'a pas été testé par double-clic (fenêtre de choix interactive). L'extraction elle-même est testée.
- L'enveloppe 2026 est aussi consommée par la fin de l'année scolaire 2025-2026, qui n'est pas dans l'outil. Si besoin, extraire aussi l'ancienne base pour l'ajouter.
- Polices chargées depuis internet ; hors ligne, police système.
- Pas de contrôle d'accès : le nom saisi sert seulement à tracer « Modifié par ».
