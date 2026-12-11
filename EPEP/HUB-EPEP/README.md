# HUB EPEP

## Presentation

Hub numerique interne de l'EPEP Ixelles.

Le projet regroupe un portail central et plusieurs applications HTML integrees dans WordPress. Les utilisateurs passent d'abord par une page WordPress d'acces reserve. Apres connexion, ils arrivent sur `Le Hub`, qui donne acces aux applications.

## Structure

```text
HUB EPEP/
|-- INSTRUCTIONS.md
|-- CONTEXTE.md
|-- README.md
|-- Le Hub/
|   `-- Hub.html
|-- Plateforme EPEP/
|   |-- Plateforme.html
|   |-- INSTRUCTIONS.md
|   |-- CONTEXTE.md
|   `-- README.md
`-- Decisions de CC/
    |-- Decisions-CC.html
    |-- INSTRUCTIONS.md
    |-- CONTEXTE.md
    `-- README.md
```

## Applications

| Application | Dossier | Fichier de dev | Fichier prod | Role |
|---|---|---|---|---|
| Le Hub | `Le Hub` | `Hub-v2.html` | `Hub.html` | Portail central apres connexion WordPress |
| Plateforme EPEP | `Plateforme EPEP` | `Plateforme-v2.html` | `Plateforme.html` | Suivi interne, projets, PV, agenda, ressources, contrats d'objectifs |
| Decisions de CC | `Decisions de CC` | `Decisions-CC-v2.html` | `Decisions-CC.html` | Saisie et suivi des decisions de conseil de classe |
| Cabanga | externe | — | `https://app.cabanga.be` | Application externe accessible depuis le Hub |

Les fichiers `-v2` sont la version en refonte avec le design system La Copie. Pas encore en production.

Version de travail actuelle :

- `Plateforme EPEP/Plateforme-v2.html` : `2.1.0` - 23 juin 2026

## Fonctionnement general

1. L'utilisateur se connecte sur la page WordPress d'acces reserve.
2. WordPress redirige vers `Le Hub`.
3. L'utilisateur choisit une application.
4. L'application charge ou sauvegarde ses donnees dans SharePoint si necessaire.

## Fichiers importants

- `Le Hub/Hub.html` : page centrale a integrer dans WordPress.
- `Plateforme EPEP/Plateforme.html` : application principale.
- `Decisions de CC/Decisions-CC.html` : application decisions de conseil de classe.
- `Plateforme EPEP/Generer-preview.ps1` : genere une preview locale de la plateforme quand necessaire.

## Integration WordPress

Liens actuellement presents dans `Le Hub/Hub.html` :

- Plateforme : `https://epep.ixelles.be/connexion/le-hub-epep/plateforme-epep-2/`
- Decisions de CC : `https://epep.ixelles.be/connexion/le-hub-epep/decisions-cc/`
- Cabanga : `https://app.cabanga.be`

La page WordPress d'acces reserve doit rester le point de controle de connexion.

L'URL officielle de la Plateforme est :

`https://epep.ixelles.be/connexion/le-hub-epep/plateforme-epep-2/`

## Commandes utiles

Pour la plateforme :

```powershell
cd "C:\Users\bbenissa\Documents\HUB EPEP\Plateforme EPEP"
.\Generer-preview.ps1
```

La preview generee ne doit pas etre modifiee a la main.

## Dossier de références design

`Model Nouveau Design/` — ne pas modifier, source de vérité :
- `INSTRUCTIONS-CLAUDE-CODE.md` — règles et checklist 14 points
- `Reference-normalement complète.html` — CSS canonique complet
- `*.dc.html` — maquettes visuelles par app

## Travail courant

Refonte visuelle La Copie (Arrondi) en cours sur les trois apps v2 :
- Sidebar flottante arrondie : appliquée aux trois ✓
- Tableau d'encodage `.ssel` dans CC-v2 : à valider en conditions réelles
- Barres de progression Plateforme : carrées dans le patch ✓
- Validation finale dans WordPress/Elementor avant mise en production

## Notes

- Les regles generales sont dans les fichiers racine.
- Les regles propres a chaque application sont dans son sous-dossier.
- Les instructions les plus proches du fichier modifie sont prioritaires.

## Mise a jour du 18 juin 2026

Fichiers v2 actuellement travailles :

- `Le Hub/Hub-v2.html`
- `Plateforme EPEP/Plateforme-v2.html`
- `Decisions de CC/Decisions-CC-v2.html`

References design utilisees :

- `Model Nouveau Design/Reference-EPEP-La-Copie.html` pour la Plateforme et le style de contenu principal.
- `Reference-Arrondi-La-Copie (1).html` pour Decisions CC.

Preview :

- `Plateforme EPEP/Generer-preview.ps1` genere la preview depuis `Plateforme.html`.
- Pour controler la version v2, utiliser la preview separee : `Plateforme EPEP/_previews/Plateforme-v2-preview.html`.

Etat visuel des v2 :

- Le Hub v2 : plein ecran WordPress/Elementor, sidebar flottante arrondie, main en feuille de bloc, popup formulaires arrondie.
- Plateforme v2 : onglets principaux recalibres sur le style La Copie, contrastes renforces, Ressources pedagogiques compactees, bouton `Retour au Hub` dans la sidebar.
- Decisions CC v2 : style arrondi, feuille de bloc, tableau de saisie conserve en ligne, etats `filled` et `done` dynamiques, bouton `Retour au Hub` dans la sidebar.

Avant production :

- Verifier les trois fichiers v2 dans WordPress/Elementor.
- Tester les retours vers `https://epep.ixelles.be/connexion/le-hub-epep/` depuis Plateforme v2 et Decisions CC v2.
- Ne pas remplacer les fichiers prod sans validation explicite.
- Recontroler les liens et les fonctions SharePoint apres integration.

