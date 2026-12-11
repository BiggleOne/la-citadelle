# Organisation de l'année - Suivi encodage IFC

Suivi des échéances d'encodage (DocA, listes de présence, Doc 1 & 2, Doc 1D) par UE. Une page HTML est partagée sur T: entre Aland, Roberto, Muriel et Freddy.

## Fichiers

| Fichier | Rôle |
|---|---|
| `Ephemerides.xlsx` | Données et calculs |
| `Suivi IFC.html` | Page de suivi (ouvrir avec Edge ou Chrome) |
| `suivi.json` | Coches, attributions, équipe. Écrit par la page, ne pas modifier à la main |
| `_archives/` | Copie quotidienne de suivi.json (30 jours). Pour restaurer : renommer la copie en suivi.json |
| `assets/xlsx.full.min.js` | Librairie de lecture Excel (locale, pas besoin d'internet) |
| `docs/` | README, INSTRUCTIONS et CONTEXTE du projet |

## Onglets de l'Excel

- `Synthèse` : calculé automatiquement, ne rien saisir.
- `2026-2027` : export GIPS collé tel quel chaque année (mêmes colonnes).
- `Organisation Global` : n° admin, nom de l'UE, niveau, n° UE FWB.
- `UE - Sections` : regroupement des UE par section. Seules les colonnes Section et OrgClasGrp sont utilisées (C.P. ignorée).
- `Paramètres` : délais (colonne B) et n° admin exclus (colonne E : 531, 533).

## Calcul des délais (valeurs actuelles de `Paramètres`)

| Élément | Règle |
|---|---|
| +20 sem. | OUI si (Fin - Début) > 20 semaines |
| DocA | 1/10 + 7 jours |
| Doc 1 & 2 | 1/10 + 14 jours |
| Doc 1D | 5/10 + 14 jours |
| Dossiers élèves et Liste 1/10 | Doc 1 & 2 - 7 jours |
| Liste 5/10 | Doc 1D - 7 jours |
| Alerte orange | échéance dans les 7 jours |

Pour changer un délai : modifier la colonne B de `Paramètres`, puis enregistrer l'Excel. La FAQ de la page affiche les valeurs en vigueur.

## Rôles

| Personne | Tâches |
|---|---|
| Roberto, Muriel, Freddy | Pour leurs UE : Dossiers élèves, Liste 1/10, Liste 5/10 |
| Aland | DocA, Doc 1 & 2 (1/10) et Doc 1D (5/10) pour toutes les UE. Voit tout, gère l'attribution |

Il n'y a pas de mot de passe : chacun choisit son nom dans la liste.

## Fonctionnement de la page

- **Mes tâches** : colonnes Bloqué / à corriger, Point d'attention, 7 prochains jours, Plus tard, Fait. Une vue Tableau (une ligne par UE) est aussi disponible.
- **Listes (éducateurs)** : une carte avec trois boutons, Dossiers élèves, Liste 1/10 et Liste 5/10.
- **Envoi à Aland** : UE de 20 semaines ou moins, quand les trois sont validés (Doc 1 & 2 et Doc 1D). UE de plus de 20 semaines, dossiers + liste 1/10 pour le Doc 1 & 2, puis liste 5/10 pour le Doc 1D.
- **Documents d'Aland** : une carte par document (DocA, Doc 1 & 2, Doc 1D), avec « Prêt à encoder » ou « Attend : … ». La carte Doc 1 & 2 a deux boutons, Doc 1 et Doc 2 : elle passe en Fait quand les deux sont validés.
- **Repère sur Doc 1 & 2 et Doc 1D** : « ✓ Prêt à encoder », « ⏳ Attend : … » (validations manquantes et éducateur), « ✗ Listes bloquées » ou « ↩ Liste renvoyée ».
- **Bloqué** (éducateurs) : signaler un problème avec une note. Aland voit un bandeau rouge.
- **Renvoi** (Aland) : lien « ↩ Problème dans la liste ? Renvoyer » sur une carte prête. L'éducateur voit un bandeau « liste à corriger » et clique sur « Corrigé ✓ » une fois réglé.
- **Notifications d'Aland** : envois des éducateurs depuis son dernier passage (« → Doc 1 & 2 », « → Doc 1D », « Liste corrigée »), bouton « C'est vu », compteur « prêts à encoder » cliquable.
- **Vue d'ensemble** : avancement par personne.
- **Attribution** : par section (une personne par section) ou UE par UE hors section, avec un contrôle des oublis.
- **Résumé** : pour chacun, ses UE seulement (toutes pour Aland). Colonnes Dossiers, Liste 1/10, Liste 5/10, DocA, Doc 1, Doc 2, Doc 1D : ✓ si fait, sinon la date d'échéance.
- **Imprimer l'état** : rapport A4 pour la direction (PDF possible).
- Les retraits de personnes et les attributions groupées demandent une confirmation et peuvent être annulés.

## Où sont les données

| Endroit | Contenu |
|---|---|
| `suivi.json` (partagé) | Toutes les validations (avec date, heure et nom), blocages, renvois, attributions, équipe |
| `Ephemerides.xlsx` | UE, sections, dates et échéances. La page le lit sans jamais l'écrire |
| Navigateur de chaque poste | Nom choisi, dossier mémorisé, vue Colonnes/Tableau, dernier « C'est vu » d'Aland |
| `_archives/` | Copie de suivi.json au premier enregistrement de chaque jour (30 jours) |

Si `suivi.json` disparaît, renommer la copie la plus récente de `_archives` en `suivi.json`.

## Nouvelle année

1. Coller l'export GIPS dans `2026-2027`.
2. Mettre à jour `UE - Sections` si besoin.
3. Enregistrer l'Excel.
4. Vérifier le bloc Contrôle dans l'onglet Attribution.

Les coches sont classées par année scolaire. Les attributions sont reprises si le n° admin et le code école ne changent pas.
