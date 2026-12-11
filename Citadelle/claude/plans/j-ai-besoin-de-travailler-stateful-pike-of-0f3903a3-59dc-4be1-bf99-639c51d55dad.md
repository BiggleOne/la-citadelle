# Plan : proposition des CET 2026-2027 (IFC)

## Contexte

Le secrétaire a proposé des dates de Conseils des études (CET) dans `T:\Ecole_IFC_Direction\Horaire CET 2026-2027.xlsx` (onglet « Date CET », colonnes Q 1re session, R 2e session, S « Dispo CET UE », T/U « Dispo CET Suivi élèves »). Une partie de ces dates tombe avant la fin de la 2e session. C'est impossible : un CET d'UE se tient après la 2e session de l'UE (l'examen de 1re session a lieu à la dernière séance de cours).

Erreurs déjà repérées :
- Educ. 1 BF (4EAC1-2-A, 4EAM1-2-A) : CET « 14 ou 15/12/2026 », 2e session le 17-18/12/2026.
- Educ. 1 Gr A : 4EDDM, CET le 18/12, 2e session le 04/01/2027 ; 4EAC1, CET le 18/12, 2e session les 08 et 10/02/2027.
- GIPS et Horaire ne concordent pas toujours (ex. 4EAM1 Educ 1A : fin le 10/12 dans GIPS, dernier cours le 17/12 dans l'Horaire).

Livrable : un HTML avec, pour chaque section et chaque UE, les vraies dates (début, fin, 2e session), le verdict sur la proposition du secrétaire et ma proposition de CET.

## Sources (lecture seule, rien n'est modifié)

T: n'est pas monté dans cette session (mode administrateur). Il faut passer par `\\xlsvfil01.ixelles.lan\Dept\03_Education_Culture_et_Sport\IP_Ecoles\` (= T:) et `\\rx17svapp02.ixelles.lan\Data_Gips\` (= W:).

| Source | Fichier | Ce qu'on y prend |
|---|---|---|
| GIPS | `Data_Gips\ec262027.mdb` (modifié le 02/12/2026) | `[T Groupes]` : UE (`Clas-Grp`), groupe, `DatDéb-Grp`, `DatFin-Grp`. `[T OrgClasGrp Cours]` : cours de chaque UE. Requêtes reprises de `00. IFC Campus\Donnees\gips\Actualiser-GIPS.ps1` (l. 96 et 103). Base copiée puis ouverte en `Mode=Read`, avec PowerShell 32 bits et ACE, comme le lecteur commun. Si la base est verrouillée, repli sur l'extrait du 28/11 `05. Evaluation IFC\Donnees\GIPS\actif.js` (groupes avec `promotions`, `debut`, `fin`, `cours`). |
| Horaire (référence des dates) | `Ecole_IFC\02. Horaire\Prive\donnees.js` (maj 02/12/2026 16:21) | `ues` (section, code UE type `4EAC1-1-A`, cours), `seances` (type `cours`, `stage`, `2e session`, `épreuve intégrée`), `conges`. Les Excel d'horaire d'Aland ne servent pas. |
| Proposition du secrétaire | `Ecole_IFC_Direction\Horaire CET 2026-2027.xlsx` | Uniquement pour comparer. Lu par le XML du .xlsx (openpyxl n'est pas installé). |

## Rapprochements

1. **Horaire et GIPS** : le code horaire `4EAC1-1-A` correspond au groupe GIPS `014EAC1A` (classe `4EAC1`, groupe n°1), et la section horaire `Educ 1A` à la promotion GIPS `EDUC1A`. Les cours de l'UE viennent de GIPS ; leurs séances viennent de l'Horaire.
2. **Séances de 2e session sans UE** (`ue: null`, par exemple Educ 1A) : elles sont reliées par leur libellé `objet` (`M1 - DM` → 4EAM1 + 4EDDM, `C1` → 4EAC1, `C2 - M2` → 4EAC2 + 4EAM2, `C3 - M3`…) et par leur `note`. La table de correspondance est affichée dans le rapport.
3. **Excel et UE** : rapprochement par section (colonne A, en tenant compte des fusions) et code UE (colonne B). Les sections absentes de l'Horaire (ex. « Educ. 1 B ») sont signalées.
4. **Dates du secrétaire** : interprétation du texte libre (« 14 ou 15/12/2026 », « semaine du 1/02 au 5/02/27 », « Mardi 18 ou 25 mai 2027 », « 7/01/27 AM », « 24 & 25 mai 2027 ») en une plage de dates. Ce qui reste illisible est affiché tel quel avec « à vérifier ».

## Règles de calcul (choix du Directeur, 03/12/2026)

Pour chaque UE :
- **Début / fin** : date GIPS et première / dernière séance de l'Horaire. Écart signalé dès 1 jour.
- **1re session** = dernière séance de cours (type `cours`) de l'UE dans l'Horaire.
- **2e session** = dernière séance `2e session` reliée à l'UE.
- **Fenêtre du CET** : du 1er au 5e jour ouvrable après la fin de la 2e session. Week-ends et `conges` de l'Horaire exclus.
- **Pas de 2e session encodée** : date **provisoire**, dans les 5 jours ouvrables après la 1re session, marquée « provisoire, à confirmer quand la 2e session sera fixée ».
- **Regroupement par section** : les UE d'une même section dont la 2e session (ou la 1re si provisoire) se termine la même semaine partagent un seul CET. Celui-ci se tient dans la fenêtre qui suit la dernière d'entre elles, pour rester valable pour toutes.
- **Choix du jour dans la fenêtre** : de préférence un jour où la section a cours et où le plus grand nombre de profs de l'UE donnent déjà cours (Horaire), avec le moment (matin / après-midi / soir) tiré des créneaux de la section.
- **Verdict sur la date du secrétaire** : ✅ conforme (dans la fenêtre), ❌ trop tôt (avant ou pendant la 2e session), ⚠️ tardif (après la fenêtre de 5 jours), ❓ illisible ou absent.

**CET de suivi des élèves** (sans lien avec une UE) : la proposition du secrétaire est gardée. On vérifie seulement que la date tombe au milieu de la période de cours de la section, hors congé, hors jour de 1re ou 2e session, et un jour où la section a cours. Sinon, une date proche est proposée.

## Livrable et rangement

Nouveau dossier `T:\Ecole_IFC_Direction\07 - CET 2026-2027\` :
- `CET 2026-2027.html` : page autonome, palette Ixelles, Expletus Sans / Montserrat.
  1. Synthèse : nombre d'UE, CET conformes, trop tôt, provisoires ; liste des CET proposés par ordre chronologique (date, moment, section, UE couvertes, profs concernés).
  2. Une fiche par section : tableau UE → cours, début/fin GIPS, première/dernière séance Horaire, 1re session, 2e session, date du secrétaire, verdict, date proposée.
  3. CET de suivi des élèves : date du secrétaire, contrôle, proposition éventuelle.
  4. Écarts GIPS / Horaire à corriger (dates, UE présentes d'un côté seulement, 2e sessions sans UE).
  5. Points à vérifier (dates illisibles, sections manquantes, UE sans séance).
  Filtres par section et par verdict, mise en page imprimable (A4 paysage).
- `Donnees\scripts\` : `extraire_gips_cet.ps1` (lecture GIPS en 32 bits, sortie JSON) et `analyser_cet.py` (rapprochements, règles, génération du HTML). Les deux peuvent être relancés quand l'Horaire ou GIPS change.
- `Donnees\data\` : extraits JSON du jour (GIPS, Horaire, Excel interprété).
- `Donnees\INSTRUCTIONS.md`, `CONTEXTE.md`, `README.md` : règles CET ci-dessus, sources, commande de mise à jour.
- `_archives\` créé vide.

Aucune écriture dans `02. Horaire`, `00. IFC Campus`, GIPS ni l'Excel du secrétaire. Le lecteur GIPS commun (`Actualiser GIPS.bat`) n'est pas lancé, pour ne pas réécrire les sorties des applis.

Les textes du HTML passent par le skill `humanizer`.

## Vérification

- Contrôles dans le script : chaque UE de l'Excel est rapprochée (ou signalée), chaque séance `2e session` est reliée à une UE (ou listée), aucune date proposée ne tombe un week-end, un congé ou avant la fin de la 2e session.
- Contrôle à la main sur 3 cas connus : Educ 1 BF (CET après le 18/12, donc en janvier, après les vacances d'hiver), Educ 1A 4EDDM (après le 04/01), Educ 1A 4EAC1 (après le 10/02).
- Ouverture du HTML dans Edge : capture d'écran (Playwright, outils dans `Citadelle\Travaux\outils-tests`), filtres, aperçu avant impression.
- Compte rendu : nombre de dates du secrétaire à corriger et liste des écarts GIPS / Horaire.
