# CONTEXTE - HUB EPEP

## Objectif

Creer un hub numerique interne pour l'EPEP Ixelles.

Le Hub est le tableau de bord d'entree des applications internes de l'ecole. Il est accessible apres connexion WordPress obligatoire.

## Architecture validee

```text
WordPress
|-- Page Acces reserve
|   |-- connexion obligatoire via WordPress
|   `-- redirection apres connexion vers Le Hub
|
`-- Le Hub
    |-- lien vers Plateforme EPEP
    |-- lien vers Decisions de CC
    `-- lien vers Cabanga
```

Dans le dossier local :

```text
HUB EPEP/
|-- Le Hub/
|   `-- Hub.html
|-- Plateforme EPEP/
|   `-- Plateforme.html
`-- Decisions de CC/
    `-- Decisions-CC.html
```

## Etat actuel (juin 2026)

Trois fichiers `-v2` sont en cours de refonte visuelle avec le design system "La Copie" (registre Arrondi) :

- `Le Hub/Hub-v2.html` — refonte terminee, fichier stable
- `Plateforme EPEP/Plateforme-v2.html` — CSS original conserve + patch La Copie en fin de style
- `Decisions de CC/Decisions-CC-v2.html` — refonte avancee, encoding table en cours d'ajustement

Les fichiers sans `-v2` (`Hub.html`, `Plateforme.html`, `Decisions-CC.html`) sont les anciennes versions.

### Design system La Copie — Arrondi

Design system commun applique aux trois apps :

- **Fonts** : Newsreader (titres), Public Sans (corps/nav/boutons), Big Shoulders Display (stats, cachets)
- **Sidebar** : flottante, `border-radius: 22px`, `margin: 16px 0 16px 14px`, ombre douce, trame de points
- **Logo** : rotation -4deg ; fond corail (#F64B33) pour Hub et Plateforme ; fond jaune (#FFC42E) pour CC
- **Sélects** : style `.ssel` — fond `--card-2` (#FBF5E6), bord `--card-bd` (#E7DEC9), radius 13px ; classe `filled` = teinte salle
- **Filet de marge** : lignes corail à gauche du `.main` (signature de l'UI)
- **Boutons** : fond corail + ombre douce ; Arrondi 13px
- **Cartes** : `border-radius: 16px`, ombre douce, hover lift

### Couleurs maîtres par app

| App | `--salle` | `--salle-deep` | `--salle-text` |
|---|---|---|---|
| Le Hub | `#2E2920` | `#191510` | `#ECE5D6` |
| Decisions CC | `#0F8C84` | `#0B6A64` | `#EAF6F4` |
| Plateforme | `#2A3A8C` | `#192459` | `#E7E9F5` |

### Références de design

Dossier `Model Nouveau Design/` contient :

- `INSTRUCTIONS-CLAUDE-CODE.md` — checklist 14 points et règles élément par élément
- `Reference-normalement complète.html` — CSS canonique complet (source de vérité)
- `Décisions CC - La Copie.dc.html`, `Le Hub - La Copie.dc.html`, `La Plateforme - La Copie.dc.html` — maquettes visuelles par app

## URLs reperees

Dans `Le Hub/Hub-v2.html`, les liens actuels pointent vers :

- `https://epep.ixelles.be/connexion/le-hub-epep/plateforme-epep-2/`
- `https://epep.ixelles.be/connexion/le-hub-epep/decisions-cc/`

Dans `Plateforme EPEP`, l'ancienne URL documentee etait :

- `https://epep.ixelles.be/plateforme-epep/`

Decision du 28 juin 2026 : l'URL officielle de la Plateforme v2 est maintenant :

- `https://epep.ixelles.be/connexion/le-hub-epep/plateforme-epep-2/`

Le `redirectUri` Microsoft de `Plateforme-v2.html` doit rester aligne sur cette URL.

## Donnees

SharePoint est la source principale pour les donnees des applications.

Site SharePoint repere dans les applications :

- `https://ixelleseducation.sharepoint.com/sites/EPEP2`

La plateforme utilise notamment :

- `EPEP - Projets`
- `EPEP - PV`
- `EPEP - Ressources`
- `EPEP Agenda`
- `EPEP Contrats Objectifs`

`Decisions de CC` utilise aussi Microsoft Graph et SharePoint pour charger/sauvegarder les donnees de l'application.

`Decisions de CC` signifie Conseil de classe, pas Conseil communal.

Depuis le 6 juin 2026, `Cabanga` est retire de la plateforme et accessible directement depuis `Le Hub` comme application externe.

## Decisions importantes

- WordPress reste la barriere d'entree du Hub.
- Le Hub est le point central apres connexion.
- Les applications HTML restent independantes.
- SharePoint est le stockage principal des donnees.
- Ne pas stocker de donnees sensibles directement dans le HTML.
- Ne pas modifier les donnees SharePoint lors d'un simple rangement documentaire local.

## Points d'attention

- Une application HTML peut etre ouverte directement si son URL est connue : la protection doit donc etre coherente cote WordPress et cote SharePoint.
- Les permissions SharePoint restent indispensables pour les donnees sensibles.
- Les fichiers locaux peuvent contenir des identifiants techniques Azure/Graph ; ne pas les publier ailleurs que dans le cadre prevu.
- Le fichier local `Decisions de CC/Liste élèves 2025.2026.txt` est sensible et ne doit pas etre publie comme asset WordPress.
- Les sous-dossiers ont leurs propres consignes : les lire avant toute modification.

## Points d'attention persistants

- **Sécurité** : ne pas remplacer l'auth WordPress par une autre auth globale. Ne pas toucher au PHP WordPress sans demande explicite.
- `Decisions de CC/Liste élèves 2025.2026.txt` : fichier sensible — ne pas publier comme asset WordPress.
- Les fichiers locaux peuvent contenir des identifiants techniques Azure/Graph : ne pas diffuser hors du cadre prévu.

## Prochaine action logique

- Publier progressivement les versions locales contenant le menu commun `Aller à…`, puis vérifier les liens dans WordPress/Elementor.

- Vérifier le rendu visuel des trois apps v2 dans WordPress/Elementor.
- Verifier dans WordPress que les boutons `Retour au Hub` de `Plateforme-v2.html` et `Decisions-CC-v2.html` reviennent bien vers `/connexion/le-hub-epep/`.
- Valider le tableau d'encodage (`.ssel`) dans CC-v2 sur un vrai conseil de classe.
- Aligner les fichiers sans `-v2` si la refonte v2 est validée pour mise en production.

## Mise a jour du 22 juin 2026

- `Plateforme EPEP/Plateforme-v2.html` : ajout d'un bouton lateral `Retour au Hub` dans la sidebar, au-dessus de `Support`.
- `Decisions de CC/Decisions-CC-v2.html` : ajout d'un bouton lateral `Retour au Hub` sous la navigation des classes.
- Les deux boutons pointent vers `https://epep.ixelles.be/connexion/le-hub-epep/`.
- Les fichiers de production sans `-v2` n'ont pas ete modifies.

## Mise a jour du 18 juin 2026

Travail de recalibrage visuel effectue sur les versions v2 uniquement :

- `Plateforme EPEP/Plateforme-v2.html` : la partie droite a ete recalee sur `Reference-EPEP-La-Copie.html`. Les onglets Dashboard, Agenda, Informations ecole, Legislative, Par fonction, Contrat d'objectif, Ressources pedagogiques et autres vues principales ont recu une couche CSS finale pour supprimer les restes de l'ancien style : contrastes faibles, angles vifs, ombres dures, trames et cartes froides.
- `Plateforme EPEP/Plateforme-v2.html` : l'onglet Ressources pedagogiques a ete compacte, surtout la zone haute de filtres/statistiques, pour limiter la place perdue.
- `Decisions de CC/Decisions-CC-v2.html` : refonte arrondie selon `Reference-Arrondi-La-Copie (1).html`, ajout du style feuille de bloc dans le main, selects `.ssel`, remarques `.srem`, et etats dynamiques `filled` / `done` sans modifier la logique SharePoint.
- `Le Hub/Hub-v2.html` : recalibrage plein ecran pour WordPress/Elementor, sidebar flottante arrondie avec espace a gauche, style feuille de bloc dans le main, et popup des formulaires extraire remise au style arrondi.
- Les liens critiques du Hub ont ete conserves : Plateforme, Decisions CC, Cabanga, Google Forms et Microsoft Forms.

Points d'attention apres ces modifications :

- Verifier le rendu des trois fichiers v2 dans WordPress/Elementor, car l'integration peut ajouter des marges ou wrappers qui n'existent pas en local.
- Verifier particulierement `Le Hub/Hub-v2.html` en plein ecran : largeur utile, sidebar flottante, absence d'espace vide inutile a gauche.
- Verifier la popup des formulaires dans le Hub depuis le clic reel, pas seulement le CSS statique.
- Verifier `Decisions de CC/Decisions-CC-v2.html` avec de vraies donnees de conseil de classe avant toute mise en production.
- La preview v2 de la Plateforme a ete produite separement dans `Plateforme EPEP/_previews/Plateforme-v2-preview.html`; le script existant `Generer-preview.ps1` reste lie a `Plateforme.html`.

## Mise a jour du 23 juin 2026

- `Plateforme EPEP/Plateforme-v2.html` : harmonisation des couleurs sur une palette plus douce et plus coherente.
- `Plateforme EPEP/Plateforme-v2.html` : le libelle visible `Dashboard` devient `Tableau de bord`.
- `Plateforme EPEP/Plateforme-v2.html` : ajout des ressources `Video externe` dans l'onglet Ressources pedagogiques.
- Les videos externes peuvent etre visionnees directement dans la plateforme quand le lien est compatible.
- La modale `Nouveautes de la plateforme` a ete mise a jour avec des formulations utiles pour les utilisateurs, sans details techniques.
- Version de travail `Plateforme-v2.html` : `2.1.0`.
