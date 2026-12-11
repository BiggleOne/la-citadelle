# Présences : règles de travail

Complète `..\..\Donnees\INSTRUCTIONS.md` (IFC Campus), qui reste prioritaire pour la copie de travail et la bascule.

## Règles du module (décidées le 07/12/2026)

- Une liste par UE (groupe GIPS), avec tous les cours de l'UE. Une colonne par séance, regroupée sous sa date.
- Séances concernées : type `cours` de l'horaire publié. Pas les stages, 2e session, épreuve intégrée, TFE, ni le « hors légende ».
- Lien horaire ↔ GIPS : `4EAC1-1-A` = `014EAC1A`. Les codes qui ne suivent pas la règle se relient dans l'onglet Correspondances.
- Le prof encode ses séances (son nom dans l'horaire), du jour de la séance jusqu'à 7 jours après. Ensuite seul le secrétariat modifie.
- Le prof ne voit que ses propres séances : le site ne lui envoie ni les séances ni les cases de ses collègues (décision du 07/12/2026).
- Le secrétariat utilise la clé Direction actuelle (celle d'IFC Évaluations).
- CM, « Prof absent » et « Pas de cours » : secrétariat seulement. Une case corrigée par le secrétariat ne change plus quand le prof réencode.
- Une séance est encodée quand chaque étudiant inscrit ce jour-là a une case, ou quand elle a un état.
- Séance déplacée dans l'horaire après encodage : rien n'est effacé, elle passe « À vérifier » et se rattache à la bonne séance.
- Pas d'e-mail aux profs (décision du 07/12/2026). Le prof a son récap à l'accueil ; le secrétariat le prévient si nécessaire (« Par prof » > « Copier la liste »). L'ancien code d'e-mail est dans `_archives\2026-12-07_sans-email-seances-du-prof\`.
- Une seule impression pour toutes les UE, FSE compris.
- Téléphone (07/12/2026) : l'écran du prof est pensé pour l'appel en classe, d'une main. Toute modification de l'espace prof se vérifie aussi à 390 et 320 px : rien ne dépasse, boutons de 48 px, bouton du bas visible, barre d'onglets cachée pendant l'appel.

## Données

- Aucun nom d'étudiant dans le navigateur. Seul un résumé chiffré (`ifc-presences-resume`) y reste, pour l'accueil du portail.
- Côté prof, un appel pas encore enregistré est gardé dans l'onglet (`sessionStorage`, clé `ifcp-brouillon`) : numéros GIPS et P / A seulement, effacé à l'enregistrement ou à l'abandon. Jamais de `localStorage` pour ça.
- Les données de `Donnees\maquettes\demo.js` sont fictives. Ne jamais y mettre de vrais noms.
- Intitulés des UE : ceux de GIPS, mot pour mot.

## Avant de livrer

1. `presences-ecrans.cjs` (écrans) et `wordpress-campus.cjs` (5 scénarios) au vert.
2. Nouveau ZIP par `construire_extension.py`, nouvelle version si le code du site a changé.
3. Installation sur le site : seulement avec l'accord du directeur.
