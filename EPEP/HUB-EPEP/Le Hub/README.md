# Le Hub - EPEP Ixelles

**Version courante : 2.8.1**

## Presentation

Portail central du hub interne EPEP.

Cette page est affichee apres connexion WordPress et donne acces aux applications internes.

## Fichier actif

`Hub-v2.html`

## Autres fichiers

`_qa_touch_scroll.js` : contrôle de régression du défilement par gestes tactiles simulés, du menu et du retour après fermeture d'Assistance numérique. Produit `_mobile-touch-bottom.png`.

`_check_mobile_scroll.js` : ancien contrôle par molette et défilement programmatique ; insuffisant pour détecter le blocage tactile corrigé en `2.8.1`.

`Procedure-PWA.html` : page explicative pour le personnel (vouvoiement, collègues et non élèves) — nouvelle connexion Microsoft + installation du Hub en application (PWA) sur Android et iOS. Pensée pour l'état actuel où le menu « Accès réservé » amène sur cette page (bouton « Ouvrir Le Hub » vers `https://epep.ixelles.be/connexion/le-hub-epep/`), avec un encart annonçant que ça deviendra une redirection directe. Contact « en cas de souci » à compléter avant diffusion.

## Role dans le projet

```text
Acces reserve WordPress
`-- Procédure PWA (état actuel, temporaire)
    `-- bouton "Ouvrir Le Hub"
        `-- Le Hub (connexion Microsoft obligatoire)
            |-- Plateforme EPEP
            |-- Conseil de classe
            |-- Stages
            |-- PIA - Accès rapide
            |-- Formulaires
            |   |-- Sorties scolaires (Google Forms)        [carte, lien direct]
            |   |-- Reseaux sociaux (Microsoft Forms)        [carte, lien direct]
            |   |-- Demande de matériel                      [popup Hub + iframe]
            |   `-- Assistance numérique                     [popup Hub + iframe]
            `-- Cabanga           [externe]
```

Plus tard, **Accès réservé** pointera directement vers Le Hub (l'étape « Procédure PWA » disparaîtra du parcours).

## Applications et liens

| Element | URL | Type |
|---|---|---|
| Plateforme EPEP | `https://epep.ixelles.be/connexion/le-hub-epep/plateforme-epep-2/` | interne |
| Conseil de classe | `https://epep.ixelles.be/connexion/le-hub-epep/decisions-cc/` | interne |
| Stages | `https://epep.ixelles.be/connexion/le-hub-epep/epep-rapports-visites-de-stage/` | interne |
| PIA - Accès rapide | `https://epep.ixelles.be/connexion/le-hub-epep/pia/` | interne |
| Sorties scolaires | `https://forms.gle/4uZ5feVfMKgasJ8E6` | Google Forms |
| Reseaux sociaux | `https://forms.office.com/e/c42AtijhH5` | Microsoft Forms |
| Demande de matériel | `https://epep.ixelles.be/formulaire-demande-materiel-chef-datelier/` | Page Elementor, chargée en iframe dans le popup Hub |
| Assistance numérique | `https://epep.ixelles.be/formulaire-intervention-it/` | Page Elementor, chargée en iframe dans le popup Hub |
| Cabanga | `https://app.cabanga.be` | externe |

## Structure de Hub-v2.html

- CSS WordPress/Elementor shell (masque header/footer)
- Variables CSS serrigraphie (paper, ink, coral, blue, yellow)
- Sidebar avec dot-grid et navigation vers les applications
- Main : bandeau date (JS), en-tête, grille des applications, section formulaires (4 cartes) et Cabanga
- Modal "Demande de matériel" (`#modalRequest`) et modal "Assistance numérique" (`#modalIT`) : chacun une iframe vers une Page Elementor externe, position fixed, z-index 1000000 (au-dessus de `#epep-hub`, lui-même à 999999)
- Modal "Connexion Microsoft" (`#authModal`) : MSAL (`loginRedirect`), même app registration que Stages/Décisions CC, non fermable tant qu'aucun compte n'est actif
- JS : date ISO, openModal/closeModal génériques (fonctionnent pour tout modal contenant une iframe, convention d'id `<idModal>Success` pour le message de confirmation), fermeture ESC et clic overlay (sauf `#authModal` non connecté), listener `postMessage` générique qui identifie l'iframe émettrice via `e.source`, connexion/déconnexion Microsoft

## Integration WordPress

- Coller le contenu de `Hub-v2.html` dans la page WordPress protegee prevue pour le Hub, via Elementor ou le mecanisme retenu.
- Coller le contenu de `Procedure-PWA.html` sur la page pointée pour l'instant par le menu **Accès réservé** (état transitoire — voir `CONTEXTE.md`).
- Avant mise en production de la connexion Microsoft : ajouter `https://epep.ixelles.be/connexion/le-hub-epep/` aux URI de redirection de l'app registration Entra `dae10cff-…`.

## Verification

- Le Hub s'affiche apres connexion WordPress.
- Les liens ouvrent les bonnes applications.
- Les deux liens formulaires externes fonctionnent.
- Le bouton "Demande de matériel" ouvre le popup, l'iframe charge le formulaire, l'envoi déclenche bien un email vers le destinataire choisi, et le popup affiche "Formulaire envoyé" à la place du formulaire.
- Le bouton "Assistance numérique" ouvre le popup, l'iframe charge le formulaire d'intervention IT, l'envoi déclenche bien un email vers El Mir Nasreddine, et le popup affiche "Formulaire envoyé" à la place du formulaire.
- La carte Conseil de classe est visible sans tag de statut.
- Le rendu reste lisible sur mobile.
- Sur smartphone, la page defile avec un geste vertical naturel et les cartes situees sous le premier ecran restent accessibles.
- Le bandeau mobile ne doit pas donner l'impression que la page est terminee. La continuation du contenu doit etre perceptible sans explication externe.

## Diagnostic mobile du 1er septembre 2026

Un controle local a ete realise avec une largeur de 390 px et une hauteur de 844 px :

- hauteur totale du contenu : environ 1 675 px ;
- defilement programmatique fonctionnel ;
- aucune erreur JavaScript detectee ;
- aucune modification fonctionnelle appliquee au Hub.

Ce diagnostic historique concernait la version `2.5.0`. Les corrections suivantes sont décrites ci-dessous ; le défilement programmatique seul ne permettait pas d'écarter un blocage tactile.

## Amélioration mobile du 10 septembre 2026

La version `2.6.1` remplace la navigation mobile toujours ouverte par une barre compacte avec bouton `Menu`. Le bandeau de date et l'en-tête sont réduits afin que les applications apparaissent plus tôt dans le premier écran. Une indication légère confirme que les autres outils restent disponibles plus bas. Le menu complet reste accessible en un toucher et conserve des cibles tactiles d'au moins 44 px.

## Correction tactile du 15 septembre 2026

La version `2.8.1` corrige le blocage des gestes tactiles causé par le body défilable avec `overscroll-behavior-y: contain`. Sur mobile, seul le document gère désormais le défilement ; le body et les conteneurs Elementor restent en overflow visible. Le test `_qa_touch_scroll.js` utilise des événements tactiles Chromium et vérifie aussi le menu, le retour après fermeture du formulaire et l'intégration dans un conteneur Elementor. Coller la version corrigée de `Hub-v2.html` dans Elementor, puis contrôler sur un smartphone réel.

Résultat local : 0 px avant correction, puis 495 px au balayage dans les trois scénarios testés, aucune erreur JavaScript. Le correctif n'a pas été publié pendant la session.

Depuis ce dossier, avec Node.js, le module `playwright` et Chromium disponibles :

```powershell
node .\_qa_touch_scroll.js
```

Si Playwright est installé hors du projet, renseigner `NODE_PATH` avec le dossier `node_modules` de cette installation. Le test local ne couvre pas l'authentification Microsoft réelle ni les envois de formulaires.
