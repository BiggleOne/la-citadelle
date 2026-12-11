---
name: project-presences-ifc
description: "Module Présences d'IFC Campus (listes de présence par UE, prof sur le site, secrétariat sur T:), construit et ajusté le 07/12/2026, ZIP 1.2.0 pas installé"
metadata:
  node_type: memory
  type: project
  originSessionId: 4ce501b5-cfb7-410e-abf4-235ff80d0d0e
  modified: 2026-12-07T16:17:15.581Z
---

Plan validé le 07/12/2026 : `Citadelle\Travaux\ifc-campus\PLAN-Presences.md`. Tout construit le 07/12 dans la copie `T:\Ecole_IFC\00. IFC Campus` : module site `Donnees\extension\sources\modules\presences\`, page secrétariat `06. Présences\Présences.html` (docs dans son `Donnees\`), entrée au portail `IFC Campus.html`, ZIP `Donnees\exports\ifc-campus-1.2.0.zip` **installé sur le site** (dit par le directeur le 07/12/2026 au soir ; vérifications en ligne à faire).

Choix du directeur : une colonne par séance sous sa date ; clé Direction actuelle ; prof jusqu'à 7 jours après la séance ; impression A4 paysage (barre verticale = présent, horizontale = absent, CM). Après la maquette (07/12) : le prof ne voit QUE ses séances (filtré côté site) ; pas de modèle FSE à part ; **pas d'e-mail aux profs** (récap à l'accueil + compteur, le secrétariat prévient via « Par prof » > « Copier la liste »).

Maquette sans site : `06. Présences\Donnees\maquettes\Présences - maquette.html` ; `Présences.html?demo`. Ouverte depuis T: (copie), la page explique qu'elle n'est pas en service et propose la démo. Tests : `wordpress-campus.cjs` (5 scénarios) et `06. Présences\Donnees\tests\presences-ecrans.cjs` (Edge, 68 contrôles).

Le directeur exige une vraie version téléphone (appel en classe, d'une main), faite le 07/12 : cours du jour + « Faire l'appel » à l'accueil, appel plein écran sans onglets, bouton du bas qui guide (« Encore N à indiquer » > « Enregistrer · … » > « Terminé »), brouillon sessionStorage sans nom, message sans réseau, retour du téléphone = « Mes séances ». Pas encore essayé sur un vrai téléphone.

**Why:** remplacer les listes papier par un encodage prof, contrôlé et imprimable par le secrétariat.
**How to apply:** ne pas réintroduire l'e-mail ni la vue des séances des collègues. Installation seulement avec l'accord du directeur. Toute retouche de l'espace prof se vérifie aussi à 390 et 320 px. Les tests WordPress ne lancent pas le JS : toujours rejouer aussi `presences-ecrans.cjs`. Le constructeur refuse d'écraser un ZIP existant : archiver l'ancien s'il n'a jamais été installé, sinon changer de version. Lié à [[project-evaluation-ifc]], [[project_app_horaires]].
