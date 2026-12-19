---
name: project-site-ifc
description: "Refonte du site public ifc.ixelles.be (Elementor aujourd'hui) en extension WordPress \"design dans le code, contenu dans des formulaires\" ; doit suivre la charte de la Commune d'Ixelles"
metadata:
  node_type: memory
  type: project
  originSessionId: 9edd0df7-9b3b-4bc0-909f-304332d688fe
  modified: 2026-12-12T18:39:57.663Z
---

10-11/12/2026 : le directeur veut que la secrétaire puisse mettre à jour le site public ifc.ixelles.be sans toucher à la mise en page (aujourd'hui Elementor Pro + Hello Elementor, 31 pages, beaucoup d'infos périmées : « 18 août 2026 », « travaux jusqu'au 28/08 » sur 7 pages). Piste retenue en discussion : une extension WordPress à part (pas un module d'IFC Campus), 5 modèles de page (Accueil, Formation, Inscriptions, Page texte, Contact), infos centrales avec date de fin. Il veut aussi travailler le design.

Décision du directeur (11/12/2026) : **le site public suit la charte graphique de la Commune d'Ixelles** (https://www.ixelles.be/site/downloads/logo/charte-graphique.pdf : Expletus Sans Bold + Montserrat, vert d'eau principal, couleurs secondaires ponctuelles, le « cartouche » avec logo en bas à droite). **L'Horaire, IFC Campus et les outils internes gardent la DA IFC**, on n'y touche pas.

Constat du 11/12 (sites des écoles via enseignement.ixelles.be) : socle commun = Hello Elementor, Expletus Sans + Montserrat, vert #00928E, gris #9D9FA2, couleurs secondaires de la charte, logo commune, même pied de page (« Site développé par Follow us »). L'en-tête, le menu et l'accueil varient d'une école à l'autre (remarque du directeur) : liberté sur ces parties. Le site IFC respecte déjà ce socle.

Décisions du 11/12 : le secrétariat publie directement (pas de relecture) ; pas de rubrique Actualités ; site FR + EN, mais l'anglais seulement pour le public FLE : infos pratiques, inscriptions, cours de langue ; jamais les formations qualifiantes (Auxiliaire, Éducateur, CESS... données en français). Cours de langue en EN : FLE, conversation, alpha ; pas la langue des signes. Traduction à la main, case EN à côté de chaque case FR, seulement sur les fiches concernées. Plan complet de gestion du contenu : Donnees\docs\Gestion du contenu - plan.md.

12/12/2026 : direction visuelle choisie par le directeur = son brief « variante B, couleurs par famille » (Donnees\sources\IFC-dossier-Claude-Code\BRIEF-CLAUDE-CODE.md). Il prime sur les maquettes v1 à v3 ; la v4 l'applique. Pages suivantes à faire dans ce style. Voir [[feedback-pas-vibecoding]].

**Why:** le site d'information est une vitrine communale ; l'interne est pour les élèves et profs.
**How to apply:** ne pas proposer la DA IFC ni la vitrine Campus pour le site public. Dossier projet créé le 11/12 : T:\Ecole_IFC\06. Site internet (maquette accueil + page formation, logo IFC officiel dans Donnees\assets\logos). Maquettes avant code. Lié à [[project-accueil-campus]], [[feedback-report-ifc-campus]].
