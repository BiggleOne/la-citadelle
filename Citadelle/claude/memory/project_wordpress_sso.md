---
name: project_wordpress_sso
description: SSO Microsoft sur le login WordPress EPEP (plugin WPO365) — en cours de configuration
metadata: 
  node_type: memory
  type: project
  originSessionId: 83305e58-2174-42e7-a891-8ca1c9d355d2
  modified: 2026-09-13T01:00:01.836Z
---

**But :** remplacer le login WordPress (identifiant/mot de passe) de l'espace « accès réservé » d'`epep.ixelles.be` par « Se connecter avec Microsoft », pour éviter la double connexion (WordPress puis MSAL dans chaque app). Le site public de l'école reste public — **seule la section réservée** (Hub + apps) est concernée.

**Contexte contraintes :**
- Tenant `Ecoles de la Commune d'Ixelles` (`secondairexl.com`, id `078bb307-c86e-4d8a-b012-e125dd53ed4e`). **Aucun abonnement Azure** → Azure Static Web Apps impossible. Entra ID (app registrations) reste dispo.
- Azure Static Web Apps Standard écarté (payant, pas d'abonnement). Cloudflare Pages + Access = plan B gratuit (≤50 users) si un jour sortie de WordPress.

**Fait :** plugin **WPO365 | LOGIN** installé. Config Single Sign-on visée : Entra ID / OpenID Connect / Authorization Code Flow / response mode form_post / scenario Internet / domain hint `secondairexl.com`.

**Décision (10 sept.) :** on **crée une NOUVELLE app registration Entra dédiée** pour le SSO WordPress — on ne réutilise rien. Plateforme « Web », redirect URI = celle affichée par WPO365, un client secret neuf.

**⚠️ Point critique — plusieurs écoles dans le même tenant.** La restriction ne doit PAS être « membres du tenant » ni juste le domaine `secondairexl.com` (partagé). Il faut cibler **le personnel EPEP précisément** :
- Entra → **Applications d'entreprise** → l'app → Propriétés → **« Affectation requise ? » = Oui**
- **Utilisateurs et groupes** → assigner **uniquement un groupe de sécurité "personnel EPEP"** (à identifier / créer)
- Faire **la même chose sur l'app registration des apps SPA** (`dae10cff-…`) pour qu'un élève ne puisse pas non plus obtenir un jeton pour Décisions CC / Stages.
- En complément WPO365 : auto-création de compte sur OFF, domaines autorisés restreints.

**Avant tout test :** WPO365 en simple « fournisseur de login » (PAS « secure all pages / require SSO ») ; garder `wp-login.php` accessible + noter l'URL de secours WPO365 ; e-mail du compte Microsoft = e-mail d'un compte admin WordPress. Ne pas activer la redirection automatique au 1er essai.

**⚠️ Renouveler le client secret WPO365 début 2028** (expire en 2028 ; date exacte dans Entra → l'app → Certificats et secrets).

**Ensuite :** ajouter `ssoSilent` dans les apps ([[project_decisions_cc]], Stages, Plateforme, Le Hub) pour rendre le login MSAL invisible quand une session Office/Teams est active.

**Reprise prévue : 11 septembre 2026** — création de la nouvelle app Entra + config fine (groupe personnel EPEP).

**Statut au 13 sept. 2026 :** rien n'a encore été configuré côté WPO365 (le plugin est installé mais aucune app Entra créée, aucun secret généré, aucun groupe "personnel EPEP" créé). Guide complet en 7 étapes redonné à l'utilisateur ce jour-là (app registration → secret → permissions Graph → config WPO365 → groupe de sécurité + "Affectation requise" → test prudent avec wp-login.php en secours → répéter sur l'app SPA `dae10cff-…`). Rappel clé : ne pas restreindre par simple domaine `secondairexl.com`, le tenant est partagé entre plusieurs écoles de la Commune d'Ixelles.

**Mise à jour 12 oct. 2026 (dit par l'utilisateur) :** WPO365 finalement PAS utilisé à l'EPEP (il forçait la connexion Office 365 même pour l'admin WordPress). Connexion Microsoft faite directement dans le code des apps (MSAL). Pour l'IFC (autre site WordPress, mêmes accès), même approche envisagée pour l'appli horaires ([[project_app_horaires]]).
