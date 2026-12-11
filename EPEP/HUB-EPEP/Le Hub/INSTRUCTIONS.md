# INSTRUCTIONS - Le Hub

## Role

`Le Hub` est le portail central apres connexion WordPress.

Il donne acces aux applications HTML internes de l'EPEP Ixelles.

## Regles de travail

- Le fichier actif est `Hub-v2.html`.
- Garder le Hub comme page d'accueil apres connexion WordPress.
- Ne pas ajouter de donnees sensibles directement dans le HTML.
- Les liens vers les applications doivent pointer vers les pages WordPress protegees.
- Les liens ouverts dans un nouvel onglet doivent utiliser `rel="noopener"`.
- Ne pas toucher au PHP WordPress sans demande explicite.
- Ne pas creer de fichiers `AGENTS.md`, `CLAUDE.md` ou `GEMINI.md` dans ce dossier.

## Applications liees

- Plateforme EPEP : `https://epep.ixelles.be/connexion/le-hub-epep/plateforme-epep-2/`
- Conseil de classe : `https://epep.ixelles.be/connexion/le-hub-epep/decisions-cc/`
- Stages : `https://epep.ixelles.be/connexion/le-hub-epep/epep-rapports-visites-de-stage/`
- PIA - Accès rapide : `https://epep.ixelles.be/connexion/le-hub-epep/pia/`
- Cabanga : `https://app.cabanga.be` — lien externe, ouvre dans un nouvel onglet

## Formulaires

Section "Formulaires" avec quatre cartes visibles directement (plus de popup-menu intermédiaire — retiré car peu intuitif pour les enseignants) :

- Sorties scolaires : `https://forms.gle/4uZ5feVfMKgasJ8E6` (Google Forms) — carte lien, nouvel onglet
- Contribution aux reseaux sociaux : `https://forms.office.com/e/c42AtijhH5` (Microsoft Forms) — carte lien, nouvel onglet
- Demande de matériel — carte bouton, ouvre le popup interne du Hub (`#modalRequest`) avec le formulaire chargé en iframe depuis `https://epep.ixelles.be/formulaire-demande-materiel-chef-datelier/`
- Assistance numérique — carte bouton, ouvre le popup interne du Hub (`#modalIT`) avec le formulaire chargé en iframe depuis `https://epep.ixelles.be/formulaire-intervention-it/` (souci Hub, Cabanga ou Teams, destinataire fixe El Mir Nasreddine). Nom volontairement choisi pour éviter le mot "aide".

Les deux formulaires externes s'ouvrent dans un nouvel onglet avec `rel="noopener"`.

Les popups "Demande de matériel" et "Assistance numérique" se ferment via le bouton ×, un clic sur l'overlay ou la touche Echap. `openModal`/`closeModal` sont génériques : `closeModal` retrouve l'iframe et le bloc de succès à partir de l'id du modal (convention `<idModal>Success` pour le message de confirmation), et le listener `postMessage` identifie l'iframe émettrice via `e.source` — donc tout nouveau formulaire interne suit la même convention sans toucher au JS.

**Important — ne pas utiliser le système de Popup natif d'Elementor Pro** (`elementorProFrontend.modules.popup.showPopup(...)`) pour un popup qui doit s'afficher par-dessus le Hub : `#epep-hub` a un z-index très élevé (999999, pour rester au-dessus du thème WordPress) qui masque silencieusement les popups Elementor sans erreur JS visible — très difficile à diagnostiquer à distance. Le popup Elementor "s'ouvre" (classe ajoutée, aucune erreur) mais reste invisible en `display:none` ou caché sous le Hub. Utiliser à la place le modal HTML propre au Hub, avec le formulaire construit sur une **Page** Elementor classique (pas un Popup) chargée en iframe.

**Confirmation d'envoi (iframe → Hub)** : comme le formulaire vit sur une autre page (dans l'iframe), le Hub ne peut pas savoir tout seul qu'il a été envoyé. Le pont se fait via `postMessage` :
- Sur la page du formulaire, un widget **HTML** dédié (pas le champ "CSS personnalisé" — piège rencontré : un `<script>` collé dans le CSS personnalisé casse la page avec une erreur JS "Unexpected token '<'") contient un script qui écoute l'évènement `submit_success` d'Elementor et envoie `postMessage('epep-form-submitted', 'https://epep.ixelles.be')` au parent.
- Dans `Hub-v2.html`, un listener `window.addEventListener('message', ...)` reçoit ce message, masque l'iframe et affiche un message "Formulaire envoyé" dans le popup. Tout se réinitialise (iframe rechargée, message caché) à la fermeture du popup.

## Connexion Microsoft (depuis v2.7.0)

- Le Hub affiche un popup de connexion Microsoft (MSAL) tant qu'aucun compte n'est actif. Ce popup doit être **ouvert par défaut dans le HTML** (`class="modal-overlay open"` sur `#authModal`), jamais seulement ouvert par JS après coup — sinon le contenu du Hub est visible une fraction de seconde avant la connexion, ce qui n'est pas voulu.
- Réutiliser le même app registration Entra que Stages et Décisions CC (`clientId: dae10cff-4214-41a3-bd98-6161086c8b7a`, tenant `078bb307-…`) pour toute connexion Microsoft dans le Hub — ne pas en créer une nouvelle sans raison précise.
- Avant toute mise en production d'une page utilisant ce login depuis une nouvelle URL, vérifier que cette URL est bien ajoutée aux URI de redirection de l'app registration dans Entra.

## Ton des textes pour le personnel

- Les pages ou messages destinés au personnel de l'école (collègues, enseignants) utilisent le **vouvoiement**, jamais le tutoiement — à la différence de contenus qui s'adresseraient à des élèves.

## Design

- Design systeme : serrigraphie (paper/ink/coral/blue/yellow).
- Fontes : Big Shoulders Display (titres) + Archivo (corps).
- Bandeau date vivant (JS pur, calcul semaine ISO).
- La carte Conseil de classe ne porte pas de tag de statut.
- Sur ordinateur, `#epep-hub` reste en `position: fixed`, avec `z-index: 999999`. Sur mobile (largeur maximale 860 px), il passe en `position: relative` et hauteur automatique pour laisser défiler le document.
- Le modal Hub (`.modal-overlay`) : `z-index: 1000000` — doit toujours rester au-dessus de `#epep-hub`.

## Versionnage

La version de `Hub-v2.html` suit le semantic versioning `MAJOR.MINOR.PATCH`.

Règle d'incrément à appliquer à chaque fin de session :

| Type de changement | Incrément | Exemples |
|---|---|---|
| Correction de bug, fix visuel, ajustement CSS | **PATCH** | Corriger une couleur, fixer un hover, ajuster un spacing |
| Nouvelle fonctionnalité ou contenu sans casser l'existant | **MINOR** | Ajouter une application, un formulaire, une animation |
| Changement qui casse la structure ou les liens | **MAJOR** | Modifier les URLs protégées, refondre la navigation, changer l'architecture |

Quand on incrémente un chiffre, ceux à droite repassent à zéro.

La version courante est notée dans `CONTEXTE.md` en tête de fichier.
L'agent doit proposer la version mise à jour à chaque `MAJ MD` ou `FIN SESSION`.

A chaque `MAJ MD`, mettre à jour les trois endroits en même temps :

1. `CONTEXTE.md` — table d'historique des versions (en tête de fichier)
2. `README.md` — ligne "Version courante" sous le titre
3. `Hub-v2.html` — constante `HUB_VERSION` en haut du bloc `<script>`

Une mise à jour documentaire seule conserve la version déjà attribuée au dernier changement du HTML.

## Tests avant livraison

- Verifier l'ouverture du Hub apres connexion WordPress.
- Tester chaque lien de navigation.
- Tester les deux liens formulaires externes (Google/Microsoft Forms).
- Tester le bouton "Demande de matériel" : ouverture du popup, chargement de l'iframe, envoi du formulaire, réception de l'email chez le bon destinataire selon le choix fait dans la liste déroulante.
- Tester le bouton "Assistance numérique" : ouverture du popup, chargement de l'iframe, envoi du formulaire, réception de l'email chez El Mir Nasreddine, affichage du message "Formulaire envoyé".
- Verifier la fermeture du popup (bouton ×, clic overlay, Echap).
- Verifier le rendu desktop et mobile.
- Sur smartphone, verifier un vrai geste tactile vertical et pas seulement la hauteur apparente de la page.
- Le premier ecran mobile doit montrer clairement que d'autres contenus sont disponibles plus bas.
- Eviter de cumuler plusieurs conteneurs plein ecran avec `height: 100vh` et `overflow: hidden` dans WordPress/Elementor.
- Sur mobile, un seul niveau doit gerer le defilement vertical. Prevoir si necessaire `touch-action: pan-y` et `-webkit-overflow-scrolling: touch`.
- Sur mobile, garder le defilement sur le document (`html`) et `body` en `overflow: visible`. Ne pas retablir `overflow-y: auto` avec `overscroll-behavior-y: contain` sur le body : cette combinaison bloque les gestes tactiles. Les conteneurs Elementor `.e-con` et `.e-con-inner` doivent aussi conserver une hauteur automatique et un overflow visible.
- Verifier que les applications s'ouvrent correctement depuis le Hub.
