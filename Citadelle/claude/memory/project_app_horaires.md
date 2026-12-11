---
name: project-app-horaires
description: Application HTML des horaires IFC (tout dans T:\Ecole_IFC\02. Horaire depuis le 20/11/2026) + diffusion sur le site WordPress IFC
metadata:
  node_type: memory
  type: project
  originSessionId: 0e2f7964-39d9-47d6-8fcf-e3e1d7d8b38e
  modified: 2026-12-09T16:00:13.250Z
---

Depuis le 20/11/2026, TOUT est dans `T:\Ecole_IFC\02. Horaire` (choix de l'utilisateur : un seul endroit, pas de secret, le code admin sert à éviter les erreurs de modification) : `horaire.html`, `Prive\`, `Public\` en service ; atelier dans `Donnees\` (app-nouvelle, _import, _tests, _wordpress, _installation, INSTRUCTIONS/CONTEXTE/README) ; archives dans `_archives\`. Ancien `Documents\IFC\Application horaires` = copie périmée avec avis DÉPLACÉ. Remplacer les pages de Prive/Public seulement sur décision de l'utilisateur. Lire `Donnees\CONTEXTE.md` en début de session.

Au 02/10/2026 : attributions, bascule entre fiches, absences (plage + remplaçant, visibles dans l'horaire), derniers changements, étudiants (fiche + horaire limité à ses UE, accessible à tous ; listes de présence retirées à la demande) sont faits. Restent : choix 50/50 cours partagés, export CSV ou xlsx, visibilité des données étudiants et absences, conflits remplaçant, points en suspens (PLA/PAR, 2e local Actiris, FR1-FR2 détente, FRDA/FRDB), conflits source, impressions A07, lot 3 audit, effectifs, installation T:.

Depuis le 12-14/10/2026 : diffusion sur le site WordPress https://ifc.ixelles.be via une extension sur mesure « Horaires IFC » (page profs avec connexion Microsoft MSAL + page publique « Horaires des sections » sans noms, charte Ixelles). Une publication depuis la version admin alimente les deux. Pare-feu de l'hébergeur : envois > ~128 Ko bloqués. Détails, état et reste à faire : section « Site internet IFC » de `CONTEXTE.md` et `README.md`. Lié à [[project_wordpress_sso]].

Export étudiants : nouveau fichier daté dans `_sources\etudiants\Etudiants_AAAA-MM-JJ.xls`, puis `python _import\import_etudiants.py`.

12/11/2026 : vue « Grille » (admin, fiche section, puis fiche prof le 15/11 pour la distribution) ajoutée dans l'atelier : fonctionnement de la maquette App IFC (année en lignes, pinceaux, Maj + clic prolonger), pas ses couleurs. Aperçu `output/preview-grille`, test `_tests/grille.cjs`. Installée sur T: le 16/11/2026 ; en admin, Grille = 1re vue et vue d'ouverture.

19/11/2026 : audit complet de la preview nouvelle DA (Index-frise) dans `Donnees/audit-2026-11-19/AUDIT.md` (14/20, 2 bloquants : fenêtres sous la barre du haut, absences générales non modifiables). Nouvelle DA à stabiliser avant installation officielle ; prioritaires PC, portable, téléphone (version profs pour le site) ; WCAG AA. Scripts d'audit réutilisables dans le même dossier. Décisions du 19/11 : la Grille est le seul outil d'encodage (pas d'encodage 4 semaines, pas de déplacements Semaine/Année, pas de comparaison, pas de formulaire d'ajout) ; liste déroulante conservée ; À prévenir sans case à cocher (secrétariat lit seulement) ; glisser-déposer dans la Grille via le moteur de déplacement du 05/11 ; en-tête repliable d'un cran de molette.

20/11/2026 : `app-nouvelle/index.html` = source unique de la nouvelle DA, nettoyée (454 → 356 Ko) et corrigée après revue de code (BOM CSV, préfixes Safari, code mort). Contrôles : `_tests/controles-fichier.cjs` + `_tests/index-frise-stabilisation.cjs` (114) + captures pixel + robot de parité (≈45 min, gourmand en mémoire : ne le relancer que sur demande).
20/11/2026 : nouvelle DA INSTALLÉE sur T: (Prive + Public), archive et commande de retour dans `_archives/2026-11-20_installation-nouvelle-DA/`. Chaîne désormais : app-nouvelle/index.html → tests → `_import/construire-version-reelle.cjs` → `_installation/nouvelle-da/index.html` → `python _import/installer_nouvelle_da.py`. L'ancien app/ et deployer_pages.py ne servent plus pour T:.
20/11/2026 : site en nouvelle DA (extension 0.7.0, `_wordpress/construire_app_nouvelle.py`, codes courts da="nouvelle", élèves aussi en nouvelle DA) validé par l'utilisateur.
Reste à faire (l'utilisateur a demandé de le garder en tête) : 1) Attributions et Données dans la nouvelle DA, puis fusion des surcharges CSS (point 9 de la revue) ; 2) Locaux sur mobile ; 3) plus tard, sur décision : archiver app/ (ancienne DA) et les pages ancienne DA de l'extension. Fait le 20/11 : menu « Tous les horaires », extension 0.7.3, previews T: retirées, README réécrit.

01/12/2026 : « Prof absent » hachuré sur les pages élèves et profs du site (marque absent:true calculée à la publication, sans nom ; remplacé = rien), installé sur T:. 02/12/2026 : affichage téléphone compact (Semaine, Toute l'année, Parcours, légende repliée) validé et installé, extension 0.7.6 en ligne. Reste : l'utilisateur doit cliquer « Publier pour les profs » (prévu le 03/12), puis vérifier les marques absent sur le site. Outils : [[reference-outils-tests]].

07/12/2026 : cours en parallèle d'une même section (BAPA Soir UF1/UF2, champ `groupe`) : la fenêtre « Modifier » d'une séance oubliait le groupe, corrigé (`corrections-groupe-fenetre-seance.cjs`), atelier + copie IFC Campus, installé et vérifié sur T: le 07/12. Décision : Grille inchangée ; dès l'an prochain une section par groupe (BAPA UF1 / BAPA UF2). Test `site-nouvelle-da` : contrôle téléphone adapté le 07/12 (la journée tient sur un écran, carte ≤ 140 px ; l'ancien seuil de 100 px échouait selon le jour), 96 OK.

09/12/2026 : fiche du cours, « Changer le local » (nouveau) et « Changer le professeur » (refait, l'ancien était jugé peu clair) sur plusieurs séances, même forme (à partir d'une date / entre deux dates / toute l'année, libre ou pris, résumé, case titulaire). Atelier, copie IFC Campus et T: (Prive + Public) installés et vérifiés le 09/12.

**Why:** l'utilisateur a demandé de retenir ce qui reste à faire.
**How to apply:** proposer ces points en début de session sur ce projet ; tester avec `_tests\*.cjs` après chaque changement. Lié à [[feedback-tirets]], [[feedback-excel-avant-pdf]].
