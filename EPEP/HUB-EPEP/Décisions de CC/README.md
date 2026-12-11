# Decisions de CC - EPEP Ixelles

Version courante : **`3.3.0`** — 10 septembre 2026

Application HTML interne (un seul fichier) pour les conseils de classe de l'EPEP Ixelles. Ouverte depuis `Le Hub`, connectee a SharePoint (site EPEP2) via Microsoft.

- Fichier actif : `Decisions-CC-v2.html`
- URL WordPress : `https://epep.ixelles.be/connexion/le-hub-epep/decisions-cc/`
- Details techniques : voir `CONTEXTE.md`. Regles de travail : voir `INSTRUCTIONS.md`.

## Structure du dossier

```text
Decisions de CC/
|-- Decisions-CC-v2.html      application
|-- INSTRUCTIONS.md / CONTEXTE.md / README.md
|-- CSV/  JPG/                sources
|-- _archives/                versions anterieures
`-- Liste élèves 2025.2026.txt   source locale SENSIBLE — ne pas publier
```

## Les 4 conseils de classe

| | Ce que fait l'app |
|---|---|
| **Conseils 1 / 2 / 3** | Formulaire par eleve (Date, Professeurs presents, Aspects pedagogiques, Aspects educatifs, Decision du conseil de classe, Objectif PIA) -> genere un **PV PDF** classe dans la bibliotheque. |
| **Conseil de fin d'annee** | Tableau editable des decisions (Decision, Certification, Stage, Projet, Orientation, Remarque) par classe -> quand c'est complet, genere les **PV PDF** (par classe ou par eleve). Impressions + verrouillage de l'annee. |

Selecteur de module dans la barre laterale (visible pour les admins).

## Roles

- **Admin** : tout (encoder, generer les PV, verrouiller). Comptes : bilal.benissa, david.petermans, jeanmarc.debeur (`@secondairexl.com`), definis dans `CONFIG.adminUsers`.
- **Consultation** (tout le reste) : uniquement une barre de recherche -> nom d'eleve -> tous ses PV et rapports (type, annee, classe, lien PDF). Aucune saisie.

## Generation et rangement des PV

- Bibliotheque SharePoint **`EPEP - Conseil de classe`** (dossiers `Conseil de classe` et `PIA`), a creer une fois sur le site EPEP2.
- Arborescence automatique : `Conseil de classe / <annee> / <classe> /`
  - `CC_FIN-ANNEE_NOM_Prenom_CLASSE_<annee>.pdf`
  - `CC1_ / CC2_ / CC3_NOM_Prenom_CLASSE_<annee>.pdf`
- Regenerer un PV **ecrase** le fichier de meme nom (pas de doublons).
- Aucune nouvelle permission Azure requise.

## Donnees SharePoint

| Usage | Liste |
|---|---|
| Eleves de l'annee en cours | `EPEP  Liste élèves` (partagee avec la Plateforme, identifiee par URL) |
| Decisions + verrou | `EPEP  Decisions CC` |
| Role Admin (ancre) | `EPEP  Eleves  CC` (ancienne liste, gelee — ne pas archiver) |
| PV generes | bibliotheque `EPEP - Conseil de classe` |

- **Secteur** de chaque eleve : deduit du `Groupe PP` (voir table dans `CONTEXTE.md`).
- **Annee scolaire** : calculee depuis la date (bascule au 1er aout). Pas de bouton « nouvelle annee ».
- Historique des annees passees : reconstruit depuis `EPEP  Decisions CC`.

## Points a verifier apres publication

- Acces depuis `Le Hub` + connexion Microsoft.
- Badge **Admin** dans la barre laterale pour les 3 comptes.
- Eleves 2026-2027 charges avec le bon secteur.
- Generation d'un PV (classe + ligne) -> PDF dans la bibliotheque.
- Compte Consultation -> uniquement la recherche, ouverture des PDF.
- Rendu plein ecran WordPress + mobile.
