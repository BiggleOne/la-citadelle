# IFC Campus : règles de travail

## Copie de travail (jusqu'à la bascule)

- Les originaux `T:\Ecole_IFC\02. Horaire` à `05. Evaluation IFC` ne sont jamais modifiés. Le secrétariat travaille dessus.
- Dans la copie, on modifie le **code** (pages, scripts, réglages), jamais les **données** (`Prive\donnees.js`, `suivi.json`, `grilles-locales.json`, `Ephemerides.xlsx`, sauvegardes, extraits GIPS). Les données seront recopiées à jour le jour de la bascule.
- Aucune publication vers le site depuis la copie.
- Aucun raccourci ni script de la copie ne doit pointer vers les dossiers d'origine. Contrôle : rechercher `Ecole_IFC\0` dans la copie.
- Les noms des sous-dossiers restent inchangés (`02. Horaire`, `03. Organisation de l'année`, `04. Suivi des élèves`, `05. Evaluation IFC`). `Suivi IFC.html` vérifie le nom `03. Organisation de l'année`.

## Cartographie des formations

- Elle reste sur le partage Direction : `T:\Ecole_IFC_Direction\06 - Cartographie formations` (lecture seule depuis IFC Campus).
- IFC Campus la trouve par un réglage commun, pas par un chemin relatif.
- Ne pas la copier dans `T:\Ecole_IFC` : le secrétariat y aurait accès (désidératas compris).

## Règles de chaque module

Chaque module garde ses propres `Donnees\INSTRUCTIONS.md`, `CONTEXTE.md` et `README.md`. Ils restent valables et sont prioritaires pour leur module.

## Style

- **Horaire : sa DA ne change pas** (décision de l'utilisateur, 02/12/2026). C'est la DA de référence. Aucune refonte visuelle de l'Horaire, ni sur T: ni sur le site.
- Les autres modules et le portail suivent la DA IFC, déclinaison plus sobre de celle de l'Horaire : `Donnees\assets\design-systeme\design_system_ifc\` (`DA_IFC.md`, `tokens.css`, `composants.css`). Les fichiers `.dc.html` sont des maquettes : ne pas les copier dans les applis.
- Le bandeau « Copie de travail » (`Donnees\copie-travail.js`) se superpose aux pages pendant la phase de copie. Il ne modifie pas leur style et disparaît à la bascule.

## Bascule

- Seulement quand les postes sont éteints et que personne n'est connecté à T: (soir, week-end, congé).
- Avant : copie complète des originaux, contrôle qu'aucun fichier n'est ouvert.
- Les anciens dossiers partent dans `_archives\AAAA-MM-JJ_bascule\` avec un `LISEZ-MOI.md`. Rien n'est supprimé.
