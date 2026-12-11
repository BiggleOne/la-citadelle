# INSTRUCTIONS - Decisions de CC

## Contexte

Application interne de saisie et de suivi des decisions de conseil de classe pour l'EPEP Ixelles.

Ici, `CC` signifie `Conseil de classe`, pas Conseil communal.

## Regles de travail

- Le fichier actif est `Decisions-CC-v2.html`.
- Deux modules (selecteur sidebar) : `Conseil de classe de fin d'annee` (interface decisions historique, ecrit dans la liste SharePoint `Decisions`) et `Conseil de classe (1/2/3)` (formulaire -> PV PDF direct en bibliotheque, sans stockage des reponses dans une liste).
- Les 4 questions du formulaire CC 1/2/3 sont identiques pour les 3 conseils : Aspects pedagogiques, Aspects educatifs, Decision du conseil de classe, Objectif PIA. En-tete du PV : date du conseil, classe, professeurs presents (champ libre).
- Ne pas confondre cette application avec un dossier d'archives du Conseil communal.
- Ne pas modifier les donnees SharePoint directement depuis les fichiers locaux.
- Ne pas publier de liste d'eleves locale comme ressource publique WordPress.
- Ne pas supprimer d'anciens fichiers sans confirmation explicite.
- Ne pas creer de fichiers `AGENTS.md`, `CLAUDE.md` ou `GEMINI.md` dans ce dossier.

## Integration WordPress

- URL cible : `https://epep.ixelles.be/connexion/le-hub-epep/decisions-cc/`.
- L'application est accessible depuis `Le Hub`.
- WordPress gere l'acces reserve avant l'arrivee sur le Hub.
- La connexion Microsoft/SharePoint reste propre a l'application.

## Roles

- **Admin** : tout (encoder les decisions, generer les PV, verrouiller). Defini par `CONFIG.adminUsers` (bilal.benissa, david.petermans, jeanmarc.debeur @secondairexl.com), a defaut par l'ecriture SharePoint sur `EPEP  Eleves  CC`.
- **Consultation** : tout le reste. Uniquement la barre de recherche -> documents de l'eleve. Aucune saisie.
- Plus de role « Editeur » : les titulaires n'encodent plus, seuls les admins.

## Donnees

- Les donnees sont stockees dans SharePoint (site EPEP2). Voir `CONTEXTE.md` pour le detail des listes et colonnes.
- Le fichier `Liste élèves 2025.2026.txt` est une source locale sensible : ne pas le publier, ne pas le dupliquer inutilement, ne pas le traiter comme un asset du site.
- Listes / bibliotheque utilisees :
  - `EPEP  Liste élèves` (partagee Plateforme) — trombinoscope de l'annee, identifiee par URL (`CONFIG.sharedStudentsListUrl`). Colonnes lues : `Titre`, `Prénom`, `Classe`, `Groupe PP`.
  - `EPEP  Decisions CC` — decisions + verrou (mot-cle `Decisions`).
  - `EPEP  Eleves  CC` — ancienne liste, gelee, sert d'ancre pour le role Admin (`CONFIG.rightsListUrl`). **Ne pas l'archiver.**
  - bibliotheque `EPEP - Conseil de classe` — PV generes, arborescence `Conseil de classe / annee / classe`. Le dossier `PIA` y est reserve pour un usage futur. Ne pas la confondre avec `/PIA - PIT/PIA - élèves` (fichiers PIA source).
- **Secteur** = deduit du `Groupe PP` (table dans `CONTEXTE.md`) — pas de colonne dediee, pas d'encodage.
- **Annee scolaire** = calculee depuis la date (bascule 1er aout, `CONFIG.schoolYearCutoverMonth`). Pas de bouton « nouvelle annee ». Regler le mois de bascule AVANT de swapper le trombinoscope.
- Les droits sont verifies via `effectiveBasePermissions` (API REST SharePoint). Ne pas revenir a la sonde POST : peu fiable avec le scope `Sites.ReadWrite.All`.
- Le dossier PIA est charge au demarrage depuis `/PIA - PIT/PIA - élèves`. Fichiers nommes `Nom Prenom.xlsx`.
- Les codes `Classe` doivent etre identiques entre `EPEP  Liste élèves` et les items `EPEP  Decisions CC`, sinon les decisions ne se rattachent pas aux eleves.
- Rollback vers l'ancienne liste dediee : `CONFIG.useSharedStudentList = false`.

## Permission Azure requise

- API : SharePoint (pas Microsoft Graph)
- Type : Delegated
- Permission : `AllSites.Read`
- Consentement admin obligatoire

Sans cette permission, la verification des droits echoue et l'app bascule en lecture seule avec un bandeau d'avertissement.

## Tests avant livraison

- Tester l'ouverture depuis `Le Hub`.
- Tester la connexion Microsoft avec un compte autorise.
- Verifier le chargement des eleves depuis SharePoint.
- Verifier l'enregistrement d'une decision de conseil de classe.
- Verifier l'affichage sur mobile avant publication finale.

## Versionnage

La version de `Decisions-CC-v2.html` suit le semantic versioning `MAJOR.MINOR.PATCH`.

Regle d'increment a appliquer a chaque fin de session :

| Type de changement | Increment | Exemples |
|---|---|---|
| Correction de bug, fix visuel, ajustement CSS | **PATCH** | Corriger une couleur, fixer un hover, ajuster un spacing |
| Nouvelle fonctionnalite ou animation sans casser l'existant | **MINOR** | Ajouter un composant, une animation, une vue, un bouton |
| Changement qui casse la compatibilite des donnees ou la structure | **MAJOR** | Renommer les colonnes SharePoint, refondre la navigation, changer l'architecture |

Quand on incremente un chiffre, ceux a droite repassent a zero.

La version courante est notee dans `CONTEXTE.md` en tete de fichier.
L'agent doit proposer la version mise a jour a chaque `MAJ MD` ou `FIN SESSION`.

A chaque `MAJ MD`, mettre a jour les trois endroits en meme temps :

1. `CONTEXTE.md` — table d'historique des versions (en tete de fichier)
2. `README.md` — ligne "Version courante" sous le titre
3. `Decisions-CC-v2.html` — constante `CC_VERSION` en haut du bloc `<script>`
