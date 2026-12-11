# Contexte

## Opération du 07/10/2026 : remise à plat des comptes élèves

Point de départ : liste de 455 élèves inscrits (Nom, Prénom, adresse école prévue) comparée aux comptes `@ifcxl.com` d'Office 365.

| Action | Nombre |
|---|---|
| Comptes d'anciens élèves désactivés | 584 (+ 2 déjà désactivés) |
| Comptes réactivés (élèves inscrits désactivés par erreur) | 42 |
| Comptes existants conservés | 128 |
| Comptes créés | 57 + 228 |
| Mots de passe réinitialisés (existants + réactivés) | 169 |

Résultat : 454 comptes actifs avec licence étudiant et mot de passe connu, tous dans `_data\registre_comptes.csv`.

Les 584 comptes désactivés ne sont **pas supprimés** et gardent leur licence. Liste : `_archives\2026-10-07_mise_en_place\journal_desactivation_20261007.csv`.

## Suivi

| Date | Opération | Registre |
|---|---|---|
| 07/10/2026 | Second compte DIALLO Aminata (`aminata.diallo2@`) | 455 |
| 07/10/2026 | 15 nouveaux élèves créés (BAHAUTO à ZOYEMO SALONGO MARTINS), journal `2026-10-07_1542_creation.csv` | 470 |

## Décisions

- Élèves avec adresse privée ou sans adresse : compte créé en `prenom.nom@ifcxl.com`.
- 23 élèves dont le compte existait sous une autre adresse que celle prévue : on garde le compte existant.
- Les licences « FACULTY » sur `@ifcxl.com` étaient des erreurs : il n'y a pas d'enseignants sur ce domaine.
- Mots de passe sans changement obligatoire.

## Points en suspens

- **Fiches bloquées (07/10/2026)** : l'ancien `Fiches_comptes_eleves.html` du dossier secrétariat est resté ouvert sur un autre poste et ne peut pas être remplacé. Version à jour (470 fiches) publiée provisoirement sous `Fiches_comptes_eleves_maj.html`. Quand le fichier est fermé partout, relancer `.\Generer_fiches.ps1` : il remet le fichier principal à jour et supprime le `_maj`.

- **DIALLO Aminata** : deux élèves du même nom. Deux comptes : `aminata.diallo@` et `aminata.diallo2@` (créé le 07/10/2026). Noter qui reçoit quelle fiche.
- **FOKANGHA Assuele** : licence passée de FACULTY à STUDENT (fait le 07/10/2026).
- Noms gardés tels quels (validé le 07/10/2026) : `ebengoparadi@` et `farhan@` (sans prénom dans la liste source), `hong.nguyen@` et `sena.sagirogluelzanfaly@` (orthographe supposée). À corriger seulement si l'élève le demande.
- Suppression définitive des 584 comptes désactivés : à décider après quelques semaines (libère les licences).
- Contact d'aide indiqué sur les fiches : « secrétariat ». À adapter si besoin dans `_scripts\modeles\modele_page.html`.
