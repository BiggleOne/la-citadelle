---
name: project-accueil-campus
description: "Vitrine colorée d'IFC Campus + connexion Microsoft plein écran + version bêta (Horaires pour tous, Évaluations/Présences pour testeurs) : ZIP 1.3.0 construit le 07/12/2026, pas installé"
metadata:
  node_type: memory
  type: project
  originSessionId: 2cc0c5be-c067-405b-8399-be58258e3d33
  modified: 2026-12-07T20:13:56.993Z
---

07/12/2026 : le directeur voulait une page d'arrivée « comme un site web », waouh, colorée (nom, adresse, date, explication, bouton Entrer), avant l'appli. Maquette validée (« exactement ce que je voulais ») : `T:\Ecole_IFC\00. IFC Campus\Donnees\extension\maquette\IFC Campus - vitrine (maquette).html`.

Construit dans `ifc-campus-1.3.0.zip` (`modules/campus/vitrine.css`, `campus.php`, `campus.js`), pas installé. Connexion : session > `ssoSilent` > `loginRedirect` vers `/ifc-campus/` (URI ajoutée dans Entra par le directeur le 07/12). `?sortie` = pas de reconnexion auto. Le ZIP embarque Évaluations 1.7.3.

Même soir, décision : pas encore d'annonce aux profs. État « Bêta (testeurs seulement) » + liste de testeurs (fiches GIPS) dans Réglages > IFC Campus. Par défaut : Horaires en service, Évaluations et Présences en bêta. Non-testeur = horaire seul, aucune trace du reste ; routes Présences fermées côté serveur ; `/evaluation-ifc/` reste ouverte comme avant. Détail : CONTEXTE d'IFC Campus, sections « Vitrine » et « Version bêta ».

**Why:** le directeur n'est pas sûr de la communication à faire ; il veut tester avec quelques profs avant d'ouvrir à tous. Exception à la DA IFC limitée à la vitrine (DA_IFC.md 7 bis).
**EN STANDBY depuis le 07/12/2026** : le directeur a dit « on laisse comme ça », il donnera son feu vert pour installer. Ne rien relancer avant ; s'il en parle, rappeler que la 1.2.0 installée montre tout à qui ouvre /ifc-campus/.
**How to apply:** installation seulement avec son accord ; ensuite cocher les testeurs, tester la vraie connexion Microsoft (Outlook ouvert, sans session, téléphone, Sortir). Le jour de l'annonce : passer les espaces sur « En service » dans Réglages, pas de nouvelle version. Un prof non testeur ne doit voir aucun mot sur les évaluations ou présences (le test l'exige). Lié à [[project-presences-ifc]], [[feedback-report-ifc-campus]].
