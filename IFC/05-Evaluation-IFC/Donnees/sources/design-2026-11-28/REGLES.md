# IFC Évaluations : règles de finition

La DA est validée : on perfectionne, on ne refait pas. Chaque règle ci-dessous est vérifiable. En cas de doute, c'est le README qui fait foi pour les valeurs.

## Interdits absolus
- Ne pas toucher sans accord écrit à : la logique métier, les règles d'évaluation, les droits, l'authentification, la publication, `IFCServeur`.
- **Ne stocker aucune donnée nominative ni aucune évaluation en localStorage** (PC partagés). Brouillons et reprises passent par le serveur. Seules les préférences d'interface (densité, thème) peuvent aller en local.
- Pas de cartes arrondies, pilules, dégradés, ombres décoratives, icônes sans fonction, tuiles de statistiques.
- Pas de nouvelle couleur sans fonction. Pas de nouvelle dépendance.

## Couleur
- Action principale : fond `#0E0E0E`, texte `#FBFAF7`. **Un seul bouton primaire par écran.** Aucun bouton vert ni sarcelle.
- Rouge IFC `#E5372B` : uniquement la pastille de marque.
- Rouge fonctionnel `#C42A1F` : non acquis, refus, erreur, action destructive.
- Vert `#1E6B3A` : acquis, réussite, validé. Ambre `#7A5000` : à compléter, en cours.
- Chaque statut a son libellé texte, jamais la couleur seule.

## Signature IFC (identité par la composition)
- En-tête : pastille carrée rouge « IFC » en mono, 24 px, puis le nom de l'app en Bricolage 15 px / 600, puis la navigation. Même structure dans toutes les apps IFC.
- Chaque titre de section a un **filet noir de 1 px** dessous ; les lignes sont séparées par des filets `#E6E2D8`.
- Références administratives (matricules, codes UE, heures, raccourcis) : toujours en mono.
- Pages d'accueil et de synthèse : titre jusqu'à 32 px. Écrans d'encodage : 22 à 24 px.

## Typographie
Titre de page 24 à 32 · section 18 · texte 14 à 15 · tableau 13 à 14 · métadonnées **12 minimum**. Graisses 400 / 500 / 600 seulement. Pas de capitales systématiques. Chiffres tabulaires pour les cotes, totaux et progressions.

## Espacements et densité
- Échelle : 4 · 8 · 12 · 16 · 24 · 32 · 48.
- **Pas de réglage de densité pour l'instant** : le Conseil est en compact (lignes de 36 px), la vue enseignant en confort (lignes de 44 px, 48 px sur mobile). Les deux passent par les mêmes tokens (`--row-h`, `--pad`), pour pouvoir ajouter un réglage plus tard.

## Boutons
Quatre niveaux, une seule apparence par niveau :
- primaire : noir ;
- secondaire : `#FBFAF7` avec bordure `#BEB9AD` ;
- tertiaire : lien texte ;
- destructif : texte et bordure `#C42A1F`, avec un libellé qui nomme la conséquence.

États obligatoires : survol, focus (contour de 2 px), actif, sélectionné, désactivé, chargement.

## Volumes
Jusqu’à 25 critères et 7 degrés de maîtrise (max propre à chaque degré). Tester toujours au maximum. Desktop : passe Critères puis passe Maîtrise, jamais de défilement horizontal sur 1366 px.

## Vue enseignant
- **Desktop** :
  - en-têtes de colonnes et première colonne (étudiant) figés ;
  - ligne active surlignée ;
  - Tab / Entrée pour passer d'une cellule à l'autre ;
  - libellé complet du critère au survol de l'en-tête ;
  - filtres « Tous / À faire / Incomplets » ;
  - à l'ouverture, retour au dernier élève non validé.
- **Critère non encodé ≠ non acquis** : une case vide n'a aucune couleur ; seul un NA est rouge.
- **Mobile** : un élève par écran, progression « 4 sur 12 », barre d'action fixe en bas (Valider et suivant). Elle se replie quand le clavier virtuel est ouvert.

## Vue direction (Conseil)
- Grille du groupe et panneau latéral : le groupe reste visible pendant qu'on traite un élève.
- Trois états de décision affichés en toutes lettres : **Proposée** (cote calculée), **Enregistrée** (modifiable), **Définitive** (après clôture, verrouillée).
- Clôturer et imprimer le PV sont séparés des actions ordinaires, à droite, avec un espace.

## Actions sensibles
- Réversibles (une décision, une fiche) : annulation pendant 5 s, sans fenêtre de confirmation.
- Collectives ou définitives : confirmation qui donne le **périmètre et le nombre**. Exemples : « Passer 7 cases vides en Acquis pour C3 ? », « Clôturer le Conseil AS-2 : 12 décisions deviennent définitives ».

## États à couvrir
Liste vide · recherche sans résultat · aucune grille publiée · chargement (squelette) · lecture seule (avec qui contacter) · accès refusé · session expirée · **échec d'enregistrement** (bandeau rouge `role="alert"` + Réessayer, jamais un simple message gris). L'utilisateur doit toujours savoir si son travail est enregistré.

## Accessibilité
WCAG 2.2 AA, **testée** : clavier seul, lecteur d'écran sur la grille, zoom 200 %, contraste réel, cibles de 44 px sur mobile, `prefers-reduced-motion`.

## Reporté (ne pas faire maintenant)
Mode sombre, réglage de densité, nouvelles apps IFC. Les tokens doivent seulement le permettre plus tard.

## À fournir pour tester
Un groupe réel anonymisé, au volume maximal : nombre d'étudiants, nombre de critères, noms longs. Mesurer le temps d'encodage d'un groupe complet avant et après. Vérifier l'impression du PV.

## Ordre de travail
- P1 : stockage, échec d'enregistrement, distinction vide / NA, états de décision, confirmations collectives, clavier.
- P2 : tokens, signature d'en-tête, boutons, typographie.
- P3 : finitions.

Montrer un avant / après par écran principal avant de généraliser.
