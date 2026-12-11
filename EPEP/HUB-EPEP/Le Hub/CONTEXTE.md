# CONTEXTE - Le Hub

## Historique des versions

| Version | Date | Description |
|---|---|---|
| 2.8.1 | 15/09/2026 | Correction du blocage tactile mobile : défilement porté par le document, body en overflow visible, suppression du contain et prise en charge des conteneurs Elementor modernes. Blocage reproduit localement avant correction (0 px), puis balayage fonctionnel (495 px). Publication et contrôle sur smartphone réel à effectuer. |
| 2.8.0 | 15/09/2026 | Ajout "Assistance numérique" : quatrième carte Formulaires, popup interne (`#modalIT`) avec le formulaire chargé en iframe depuis `https://epep.ixelles.be/formulaire-intervention-it/` (souci Hub/Cabanga/Teams, destinataire fixe El Mir Nasreddine). Nom choisi pour éviter le mot "aide". `openModal`/`closeModal` et le listener `postMessage` généralisés (convention `<idModal>Success` + identification de l'iframe par `e.source`) pour supporter plusieurs popups-formulaires sans dupliquer le JS. |
| 2.7.2 | 13/09/2026 | Retour arrière sur le 2.7.1 : le popup de connexion est ouvert par défaut dans le HTML (`class="modal-overlay open"`) au lieu d'être ouvert par JS après coup, pour qu'il n'y ait plus aucune fraction de seconde où le contenu du Hub est visible sans être connecté (même pendant le chargement du script MSAL). |
| 2.7.1 | 13/09/2026 | (Corrigé en 2.7.2) Le popup de connexion Microsoft n'apparaissait plus instantanément : délai de 900 ms avant affichage, pour laisser voir le contenu du Hub un instant avant le flou. |
| 2.7.0 | 13/09/2026 | Ajout d'une connexion Microsoft directement dans le Hub (popup modal flouté, non fermable tant que non connecté), sur le modèle MSAL déjà utilisé par Stages/Décisions CC — abandon de la piste WPO365/WordPress SSO. Réutilise l'app registration Entra existante (`dae10cff-…`). Compte affiché et bouton « Se déconnecter » dans le pied de la sidebar. |
| 2.6.1 | 10/09/2026 | Amélioration mobile : navigation compacte et repliable, bandeau de date réduit, contenu principal visible plus tôt et indication de continuité. |
| 2.6.0 | 09/09/2026 | Ajout de l’application interne `PIA - Accès rapide` dans la navigation et la grille principale, vers la page WordPress protégée `/pia/`. |
| 2.5.0 | 31/08/2026 | Ajout de l'application interne `Stages` dans la navigation et la grille principale du Hub, avec une carte prune vers sa page WordPress protegee. |
| 2.4.0 | 27/08/2026 | Message de confirmation "Formulaire envoyé" dans le popup après un envoi réussi, via un pont `postMessage` entre la page du formulaire (iframe) et le Hub. Piège rencontré et corrigé : le script avait été collé par erreur dans le champ CSS personnalisé de la page (au lieu d'un widget HTML séparé), causant une erreur JS "Unexpected token '<'". |
| 2.3.0 | 26/08/2026 | Ajout "Demande de matériel" : bouton ouvrant le popup interne du Hub avec le formulaire chargé en iframe depuis une Page Elementor dédiée (nom, date, destinataire, demande — routage automatique de l'email selon le destinataire choisi via `[field id="destinataire"]`). Le popup Elementor natif a été essayé en premier mais abandonné : `#epep-hub` a un z-index trop élevé et masquait silencieusement le popup sans erreur JS. Correction associée : z-index de `#epep-hub` ramené de 2147483000 à 999999. |
| 2.1.0 | 26/08/2026 | Retrait du popup-menu "Formulaires" (peu intuitif — les enseignants ne comprenaient pas qu'il fallait cliquer) : les deux formulaires externes (Google/Microsoft Forms) sont désormais des cartes visibles directement dans le Hub. |
| 1.1.0 | 16/06/2026 | Audit triple (ui-ux-pro-max, impeccable, emil-design-eng) : accessibilité WCAG AA, suppression stripes latéraux, animations custom easing, hover guards tactile |
| 1.0.0 | 09/06/2026 | Version initiale — design sérigraphie, sidebar, bandeau date, modal formulaires, 4 applications |

**Version courante : 2.8.1**

---

## Objectif

Page centrale du hub interne EPEP.

Le Hub est la page vers laquelle les utilisateurs sont rediriges apres connexion a l'acces reserve WordPress.

## Etat actuel (15 septembre 2026)

- Fichier actif v2 : `Hub-v2.html`, version `2.8.1`.
- Correctif tactile validé localement ; la publication dans Elementor et le contrôle sur smartphone réel restent à effectuer. Aucune modification du site publié pendant cette session.
- Design serrigraphie complet : palette paper/ink/coral/blue/yellow, fontes Big Shoulders Display + Newsreader + Public Sans, fond dot-grid, texture bruit.
- Bandeau date vivant en haut de page (jour, numero, mois, nom complet, semaine ISO, annee scolaire).
- Le Hub exige désormais une connexion Microsoft (voir section dédiée plus bas) avant d'afficher quoi que ce soit.
- Le Hub contient des acces vers :
  - `Plateforme EPEP` — carte bleue, lien interne
  - `Conseil de classe` — carte corail, lien interne
  - `Stages` — carte prune, lien interne
  - `PIA - Accès rapide` — carte, lien interne
  - `Formulaires` — quatre cartes visibles directement : Sorties scolaires, Réseaux sociaux (liens externes), Demande de matériel, Assistance numérique (popups internes + iframe)
  - `Cabanga` — carte verte, lien externe nouvel onglet
- Les liens internes utilisent les URLs protegees sous `/connexion/le-hub-epep/`.

## Page « Procédure PWA » (13 septembre 2026)

- Nouveau fichier `Procedure-PWA.html` dans ce dossier : page explicative pour le personnel, en vouvoiement, expliquant la nouvelle connexion Microsoft et l'installation du Hub en PWA (Android via Chrome, iOS via Safari uniquement).
- **État transitoire actuel** : le menu **Accès réservé** du site amène pour l'instant vers cette page « Procédure PWA », pas directement vers Le Hub. La page contient donc un bouton **« Ouvrir Le Hub »** (vers `https://epep.ixelles.be/connexion/le-hub-epep/`) et un encart annonçant que ça deviendra une redirection directe plus tard.
- **À faire avant diffusion** : compléter le contact placeholder `[nom / adresse mail à compléter]` dans le bloc « Un souci ? » de `Procedure-PWA.html`.
- **Plus tard** : quand Accès réservé redirigera directement vers Le Hub, la page Procédure PWA n'aura plus besoin du bouton « Ouvrir Le Hub » ni de l'encart transitoire — à revoir à ce moment-là (ou à archiver si elle n'est plus utile).

## URLs

- Plateforme EPEP : `https://epep.ixelles.be/connexion/le-hub-epep/plateforme-epep-2/`
- Conseil de classe : `https://epep.ixelles.be/connexion/le-hub-epep/decisions-cc/`
- Stages : `https://epep.ixelles.be/connexion/le-hub-epep/epep-rapports-visites-de-stage/`
- PIA - Accès rapide : `https://epep.ixelles.be/connexion/le-hub-epep/pia/`
- Cabanga : `https://app.cabanga.be`
- Sorties scolaires (Google Forms) : `https://forms.gle/4uZ5feVfMKgasJ8E6`
- Reseaux sociaux (Microsoft Forms) : `https://forms.office.com/e/c42AtijhH5`
- Demande de matériel (Page Elementor, chargée en iframe) : `https://epep.ixelles.be/formulaire-demande-materiel-chef-datelier/`
- Assistance numérique (Page Elementor, chargée en iframe) : `https://epep.ixelles.be/formulaire-intervention-it/`

## Formulaires

Section "Formulaires" : quatre cartes visibles directement, plus de popup-menu intermédiaire.

- Sorties scolaires (Google Forms) et Réseaux sociaux (Microsoft Forms) : liens directs, nouvel onglet.
- Demande de matériel : ouvre le popup interne du Hub (`#modalRequest`), contenant un iframe vers `https://epep.ixelles.be/formulaire-demande-materiel-chef-datelier/` (Page Elementor dédiée, modèle Canvas, avec le widget Formulaire Elementor Pro).
  - Champs : Nom Prénom, Date, Demande (texte libre), Destinataire (liste déroulante).
  - Destinataire — routage automatique de l'email selon le choix, via les valeurs des options (`Label|email`) et le tag `[field id="destinataire"]` dans le champ "À" de l'action Email :
    - Sabrina Constant → `sabrina.constant@ixelles.brussels`
    - Moustafa Mjoti → `moustafa.mjoti@ixelles.brussels`
  - CSS personnalisé ajouté sur cette Page (onglet Avancé) pour : masquer la barre d'admin WordPress (`#wpadminbar`), et réhabiller le formulaire Elementor par défaut au design "La Copie" (fond crème, bordures beige, coins arrondis, police Hanken Grotesk/Public Sans).
  - Widget **HTML** séparé (pas dans le CSS personnalisé) contenant le script `postMessage` qui prévient le Hub d'un envoi réussi (voir `INSTRUCTIONS.md`).
- Assistance numérique : ouvre le popup interne du Hub (`#modalIT`), contenant un iframe vers `https://epep.ixelles.be/formulaire-intervention-it/` (Page Elementor dédiée : "Formulaire Intervention IT").
  - Champs : Destinataire (fixe, El Mir Nasreddine), Nom et prénom de l'enseignant·e, Intervention pour (Hub / Cabanga / Teams), Remarque.
  - Pas de routage par destinataire à configurer côté Hub : le destinataire est déjà fixe sur la page WordPress.
  - Nom "Assistance numérique" choisi en session pour désigner un formulaire de demande d'aide/intervention technique sans utiliser le mot "aide".
  - **À vérifier côté WordPress** (non fait depuis le Hub) : que cette page dispose bien du même widget **HTML** avec le script `postMessage('epep-form-submitted', 'https://epep.ixelles.be')` sur l'évènement `submit_success`, comme pour la page "Demande de matériel" — sans ça, le popup ne passera jamais au message "Formulaire envoyé" après l'envoi.
- Après un envoi réussi, l'iframe est masquée et un message "Formulaire envoyé" s'affiche dans le popup, avec un bouton Fermer.
- Fermeture du popup : bouton ×, clic overlay, touche Echap (`openModal`/`closeModal`) — réinitialise l'iframe et cache le message de confirmation pour la prochaine ouverture.
- `closeModal` et le listener `postMessage` sont génériques (13/09→15/09/2026) : ils retrouvent l'iframe et le bloc de succès à partir de l'id du modal (convention `<idModal>Success`) et identifient l'iframe émettrice via `e.source`, donc un futur formulaire interne suit juste la même convention d'id sans modifier le JS.

**Piège rencontré** : le popup natif Elementor Pro (`elementorProFrontend.modules.popup.showPopup`) ne s'affichait pas, sans erreur JS — `#epep-hub` avait un z-index de 2147483000 (quasi-maximal), qui masquait silencieusement tout popup Elementor. Abandonné au profit du modal HTML du Hub + iframe vers une **Page** Elementor (pas un Popup — un Popup ne se rend pas correctement visité seul, il faut une vraie Page). Z-index de `#epep-hub` corrigé à 999999 ; celui du modal Hub fixé à 1000000 pour rester toujours au-dessus.

## Connexion Microsoft (v2.7.0)

- Le Hub affiche un popup de connexion Microsoft (MSAL, `loginRedirect`) tant qu'aucun compte n'est actif. Le popup ne se ferme pas au clic sur l'overlay ni à Echap avant connexion.
- Réutilise le **même app registration Entra** que Stages et Décisions CC (`clientId: dae10cff-4214-41a3-bd98-6161086c8b7a`, tenant `078bb307-…`), authority single-tenant → seuls les comptes du tenant `secondairexl.com` peuvent se connecter.
- **À faire dans Entra avant mise en prod** : ajouter `https://epep.ixelles.be/connexion/le-hub-epep/` à la liste des URI de redirection de cette app registration (sinon `AADSTS50011`).
- **Point d'attention non résolu** : le tenant `secondairexl.com` est partagé par plusieurs écoles de la Commune d'Ixelles — cette connexion n'exclut pas le personnel d'une autre école du réseau. Comme pour Stages/Décisions CC, la vraie protection des données reste les permissions SharePoint (Graph), pas ce login en tant que tel. Une restriction fine (groupe Entra + « Affectation requise ») reste possible plus tard si besoin.
- Mode aperçu local (`?preview` ou ouverture en `file://`) : contourne la connexion avec un compte factice « Aperçu local », comme dans Stages.

## Points d'attention

- Le Hub demande sa propre connexion Microsoft, en plus de l'accès réservé WordPress (deux couches, pas une seule).
- Contact à compléter dans `Procedure-PWA.html` avant diffusion au personnel.
- Le Hub ne stocke pas les donnees des applications.
- Les donnees metier restent gerees par les applications et SharePoint.
- Les liens en nouvel onglet doivent rester securises avec `rel="noopener"`.
- **Défilement mobile** : le test tactile du 15 septembre a reproduit un blocage réel, que l'ancien contrôle programmatique ne détectait pas. La combinaison `overflow-y: auto` et `overscroll-behavior-y: contain` du body empêchait le geste de faire défiler le document.
- Après correction, `_qa_touch_scroll.js` mesure 495 px de défilement au premier balayage, après fermeture d'Assistance numérique et dans un conteneur Elementor `.e-con` simulé. Menu ouvrable et refermable, aucun débordement horizontal à 390 × 844 px, position fixe conservée sur ordinateur, aucune erreur JavaScript.
- Ces tests utilisent Chromium avec événements tactiles simulés. Ils ne valident pas Safari/iOS, la page WordPress publiée, la connexion Microsoft réelle ni l'envoi des formulaires.
- La cascade CSS reste fragile dans WordPress/Elementor : plusieurs regles imposent `height: 100vh` et `overflow: hidden`, puis sont annulees dans les correctifs mobiles places plus bas.

## Prochaine action logique

- Publier le contenu de `Hub-v2.html` version `2.8.1` dans le widget HTML Elementor du Hub, puis vérifier le balayage jusqu'aux dernières cartes sur smartphone réel, y compris après fermeture d'un formulaire.
- Ajouter `https://epep.ixelles.be/connexion/le-hub-epep/` aux URI de redirection de l'app registration Entra `dae10cff-…` (sinon la connexion Microsoft échoue en production avec `AADSTS50011`).
- Compléter le contact dans `Procedure-PWA.html`, puis publier cette page sur WordPress et faire pointer le menu **Accès réservé** vers elle.
- Une fois le personnel habitué, faire pointer **Accès réservé** directement vers Le Hub (retirer l'étape intermédiaire) et alléger `Procedure-PWA.html` en conséquence.
- Vérifier que l'email de "Demande de matériel" part bien vers la bonne adresse réelle (Sabrina/Moustafa) une fois les adresses de test remplacées par les vraies dans les Options du champ Destinataire.
- Vérifier sur la page WordPress `formulaire-intervention-it` la présence du widget HTML avec le script `postMessage` (voir section Formulaires ci-dessus) — condition pour que le popup "Assistance numérique" affiche bien "Formulaire envoyé".

Tester le parcours complet une fois en production :

1. page WordPress d'accès réservé ;
2. connexion Microsoft sur Le Hub (popup flouté, non contournable) ;
3. ouverture de chaque application interne (Plateforme, Conseil de classe, Stages, PIA) ;
4. test des deux liens formulaires externes ;
5. test du popup "Demande de matériel" (ouverture, envoi, réception email selon destinataire) ;
6. ouverture de Cabanga ;
7. déconnexion Microsoft depuis la sidebar puis reconnexion.
