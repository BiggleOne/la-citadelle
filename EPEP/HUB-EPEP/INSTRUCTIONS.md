# INSTRUCTIONS - HUB EPEP

## Role du projet

Ce dossier regroupe le hub numerique interne de l'EPEP Ixelles.

Le principe valide est le suivant :

1. WordPress gere l'acces reserve et l'obligation de connexion.
2. Apres connexion WordPress, l'utilisateur est redirige vers `Le Hub`.
3. `Le Hub` sert de portail central.
4. Les applications HTML sont ouvertes depuis le Hub.
5. SharePoint stocke les donnees utilisees par les applications.

## Regles de travail

- Ne pas remplacer l'authentification WordPress par une autre authentification globale.
- Ne pas toucher au PHP WordPress sans demande explicite.
- Garder `Le Hub` comme point d'entree apres connexion WordPress.
- Garder les applications separees : `Plateforme EPEP`, `Decisions de CC` et `Cabanga`.
- Lire les fichiers `INSTRUCTIONS.md`, `CONTEXTE.md` et `README.md` du sous-dossier concerne avant de modifier une application.
- Ne pas creer de fichiers `AGENTS.md`, `CLAUDE.md` ou `GEMINI.md` dans les sous-dossiers projet.
- Ne rien supprimer sans confirmation explicite.

## Integration WordPress

- La page WordPress d'acces reserve impose la connexion.
- La redirection apres connexion doit envoyer vers la page du Hub.
- Les applications HTML sont integrees dans WordPress, principalement via Elementor et widget HTML.
- Le Hub ouvre les applications depuis les URL protegees sous `/connexion/le-hub-epep/`.

## Donnees et SharePoint

- SharePoint est la source principale de stockage des donnees.
- Les donnees sensibles ne doivent pas etre stockees en dur dans les fichiers HTML.
- Les applications peuvent utiliser Microsoft Graph/MSAL si une connexion Microsoft est necessaire pour lire ou ecrire dans SharePoint.
- Les droits SharePoint doivent rester coherents avec le niveau de confidentialite des donnees.

## Applications connues

- `Le Hub` : portail central apres connexion WordPress.
- `Plateforme EPEP` : application interne principale de suivi, documents, PV, agenda et ressources.
- `Decisions de CC` : application de saisie et suivi des decisions de conseil de classe.
- `Cabanga` : application externe ouverte depuis le Hub.

## Standards visuels â€” Design system La Copie (Arrondi)

- Appliquer le design system "La Copie" registre **Arrondi** Ã  toutes les apps v2.
- RÃ©fÃ©rence canonique : `Model Nouveau Design/Reference-normalement complÃ¨te.html` + `INSTRUCTIONS-CLAUDE-CODE.md`.
- Maquettes par app : `Model Nouveau Design/*.dc.html` â€” les lire avant toute refonte.
- Les maquettes `.dc.html` montrent le registre CarrÃ© (ombres dures) mais l'utilisateur a validÃ© le registre Arrondi (sidebar flottante, ombres douces) â€” **appliquer l'Arrondi**.
- Sidebar identique en structure sur les trois apps : flottante, `border-radius: 22px`, dÃ©gradÃ© salle.
- Couleur maÃ®tre uniquement via les 6 variables `--salle*`. Rien en dur ailleurs.
- Logo toujours tournÃ© (-4deg), fond corail (Hub/Plateforme) ou jaune (CC). Jamais la couleur maÃ®tre.
- SÃ©lects de saisie : style `.ssel` â€” fond `--card-2`, bord `--card-bd`, radius 13px.
- Verifier le rendu dans WordPress/Elementor apres modification visuelle importante.

## Tests avant livraison

- Verifier localement quand un mode preview existe.
- Verifier ensuite dans WordPress/Elementor si la modification touche l'integration reelle.
- Tester sur mobile pour les menus, modales, boutons et zones scrollables.
- Pour les fonctions SharePoint, tester avec un compte Microsoft autorise.

## Regles v2 - refonte visuelle

- Travailler sur les fichiers `*-v2.html` pour la refonte design : `Le Hub/Hub-v2.html`, `Plateforme EPEP/Plateforme-v2.html`, `Decisions de CC/Decisions-CC-v2.html`.
- Ne pas remplacer les fichiers sans `-v2` par les versions v2 sans validation explicite de mise en production.
- Ne pas modifier les liens WordPress, SharePoint, Microsoft Graph, MSAL, formulaires ou Cabanga lors d'une correction purement visuelle.
- Pour la partie droite de la Plateforme, utiliser `Model Nouveau Design/Reference-EPEP-La-Copie.html` comme reference CSS.
- Pour Decisions CC, utiliser `Reference-Arrondi-La-Copie (1).html` comme reference visuelle principale.
- Conserver le style "feuille de bloc" dans les zones principales des apps v2 : fond papier rule, filet de marge corail et contenu dans `.main-inner`.
- Le Hub v2 doit rester en plein ecran dans WordPress/Elementor, avec sidebar flottante arrondie et espace a gauche.
- La popup des formulaires du Hub doit suivre le style arrondi La Copie, meme si elle est placee hors du conteneur `#epep-hub`.
- Les applications secondaires doivent proposer le menu commun `Aller à…`, avec accès direct aux applications du Hub et indication de l’application actuelle.
- `Plateforme EPEP/Generer-preview.ps1` genere la preview depuis `Plateforme.html`; pour controler `Plateforme-v2.html`, utiliser une preview v2 separee.
- Pendant la phase v2, tracer les changements fonctionnels avec un versioning `MAJOR.MINOR.PATCH` dans le sous-dossier concerne.

