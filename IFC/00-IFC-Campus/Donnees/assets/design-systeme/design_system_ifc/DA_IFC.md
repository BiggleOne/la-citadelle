# DA IFC : plateforme de l’école

Référence unique pour toute app ou tout module de la plateforme IFC (Évaluations, Présences, Étudiants, etc.).
Valeurs : `tokens.css`. Composants : `composants.css`. Rendu visuel : `Reference DA IFC.dc.html`.

## 1. D’où vient la DA
- **Base** : le thème des **Horaires IFC**, que l’on garde (fond papier, encre noire, rouge IFC, Bricolage Grotesque, mono pour les codes, filets noirs).
- **Ce qui change pour un outil** :
  - **Titres** : 22 à 28 px au lieu de 128 px. Les très grands titres restent aux écrans d’affichage.
  - **Bouton principal** : en noir. Le rouge ne sert plus jamais pour une action.
  - **Couleur** : réservée aux statuts.
  - **Fini** : pas de pilules ni de cartes arrondies, pas d’effets au survol.
- **Testé dans les écrans Évaluations** :
  - encodage enseignant jusqu’à 25 critères et 7 degrés, sur ordinateur et téléphone ;
  - Conseil des études côté direction.

## 2. Principes (vérifiables)
1. Surfaces plates séparées par des filets de 1 px. Un cadre ou une ombre seulement pour ce qui flotte : menu, toast, dialogue.
2. **Un seul bouton primaire par écran**, en noir.
3. **La couleur est sémantique** :
   - vert : acquis, réussite, validé, présent ;
   - rouge `--ko` : non acquis, refus, erreur ;
   - ambre : à compléter, retard ;
   - chaque statut a aussi un libellé texte.
4. **Une case vide n’est pas un « non acquis »** : vide = aucune couleur.
5. Les codes administratifs (matricules, codes UE, heures, locaux, raccourcis) sont **toujours en mono**.
6. Tableaux denses plutôt que cartes. En-têtes et colonne d’identité figés.
7. Pas d’animation décorative ; `prefers-reduced-motion` est respecté.

## 3. Typographie
- **Familles** : Bricolage Grotesque (400, 500, 600) et JetBrains Mono (400, 500, 600). Pas d’autre graisse.
- **Échelle** :

| Usage | Taille |
|---|---|
| Titre de page, outil | 24 px (22 sur mobile) |
| Accueil, synthèse | jusqu’à 32 px |
| Section | 15 à 18 px / 600, filet noir dessous |
| Texte | 14 à 15 px |
| Tableau | 13 à 14 px |
| Métadonnées | **12 px minimum** |

- Chiffres en `tabular-nums`. Pas de capitales systématiques.

## 4. Structure d’écran commune
```
┌ En-tête 48 px ─────────────────────────────────────────────┐
│ [IFC] Nom de l’app │ Module A  Module B  Module C │ état · compte │
├────────────────────────────────────────────────────────────┤
│ Fil d’Ariane                                                 │
│ Titre de page 24 px                  [secondaire] [Primaire] │
├────────────────────────────────────────────────────────────┤
│ (filtres / recherche / onglets d’étape)                      │
│ Contenu : tableau ou liste à filets, en-têtes figés          │
│                                         (panneau de détail à droite si besoin)
├────────────────────────────────────────────────────────────┤
│ Pied fixe si saisie : « Enregistré à 14:32 »   [Valider et suivant] │
└────────────────────────────────────────────────────────────┘
```
- **En-tête** :
  - pastille rouge « IFC » (24 px, mono) ;
  - nom de l’app à 15 px / 600 ;
  - navigation des modules, avec l’onglet actif souligné en noir ;
  - à droite, l’état de connexion **écrit en texte** et le compte.
- **Ajouter un module** = ajouter une entrée de navigation et ses pages, dans ce même gabarit. On ne redessine rien.
- **Accueil** : une liste **« À traiter »**, avec une action par ligne, triée par échéance. Pas de tuiles de chiffres.
- **Rôles** (enseignant, secrétariat, direction) : la navigation n’affiche que ce que le rôle peut faire. Une action interdite est masquée ; elle n’est grisée que si l’utilisateur doit comprendre pourquoi.
- **Mobile** : sous 720 px de largeur de **conteneur**, on passe à un élément par écran, avec la liste puis la fiche (modèle : fiche élève). Cibles de 44 à 48 px. Barre d’action fixe en bas.

## 5. Composants (`composants.css`)
- `.ifc-entete`, `.ifc-marque`, `.ifc-nav`, `.ifc-etat` : en-tête commun.
- `.page-tete`, `.page-titre`, `.page-actions`, `.fil` : titre de page.
- `.section-titre` : titre de section avec filet noir.
- `.btn`, `.btn--primaire`, `.btn--lien`, `.btn--danger` : 4 niveaux.
- `.badge--ok`, `--ko`, `--warn`, `--verrou` : statuts.
- `.seg` (A / NA en radiogroup) et `.case` (case compacte de grille : vide / A / NA).
- `.tableau` avec `.fige`, `.groupe`, ligne sélectionnée et ligne en lecture seule.
- `.champ` : libellé + saisie + erreur.
- `.bandeau`, `.bandeau--erreur`, `.bandeau--attention` : messages.
- `.enregistrement` : état de sauvegarde.
- `.toast` : avec Annuler.
- `.progression`.
- `.squelette` : chargement.

## 6. Comportements communs
- **Enregistrement** : automatique, avec un debounce de 600 à 700 ms. L’indicateur affiche « Enregistrement… » puis « Enregistré à HH:MM » ; en cas d’échec, un bandeau rouge `role="alert"` avec **Réessayer**.
- **Actions réversibles** (une fiche, une décision, une présence) : toast avec **Annuler** pendant 5 s, sans fenêtre de confirmation.
- **Actions collectives ou définitives** : confirmation qui donne le **périmètre et le nombre**, par exemple « Passer 7 cases vides en Acquis pour C3 ? » ou « Clôturer : 12 décisions deviennent définitives ».
- **États toujours prévus** :
  - chargement (squelette) ;
  - vide, ou recherche sans résultat (une phrase qui dit quoi faire) ;
  - lecture seule (avec qui contacter) ;
  - accès refusé ;
  - session expirée ;
  - erreur d’enregistrement.
- **Clavier** : tout est faisable au clavier.
  - Grilles : flèches, `A` / `N` / `Suppr`, Entrée pour descendre.
  - Navigation : Alt+↑↓ pour changer d’élément.
  - Validation : Ctrl+Entrée.
  - Les raccourcis sont inactifs pendant la saisie dans un champ.
- **Données** : **aucune donnée nominative en localStorage** (PC partagés). Seules les préférences d’interface peuvent y aller.

## 7. Interdits
Dégradés, ombres décoratives, cartes arrondies imbriquées, pilules, icônes dans des carrés pastel, tuiles de statistiques, titres d’affiche dans un outil, glyphes Unicode en guise d’icônes (utiliser des chevrons SVG de 1,75 px ou du texte), rouge IFC sur un bouton, nouvelle couleur sans fonction.

## 7 bis. Exception : la vitrine d'IFC Campus
Décision du Directeur (07/12/2026) : la page d'arrivée des enseignants (`modules/campus/vitrine.css`, classes `v-`) et l'écran de passage pendant la connexion sortent de cette DA. Ils utilisent le rouge IFC en grand, du jaune, du bleu et du rose décoratifs, des titres d'affiche et des formes animées (coupées avec `prefers-reduced-motion`). L'exception ne vaut que pour ces deux écrans : dès « Entrer », l'appli suit la DA ci-dessus.

## 8. Accessibilité
WCAG 2.2 AA, **testée** : clavier seul, focus visible (2 px noir), lecteur d’écran sur les grilles (`radiogroup`, `aria-checked`, `aria-pressed`, `aria-live`), zoom 200 %, contraste mesuré, cibles de 44 px sur mobile.

## 9. Fichiers de référence
- `Reference DA IFC.dc.html` : palette, typographie et composants rendus.
- `ProfIFC Grille longue.dc.html` + `Test grille longue.dc.html` : encodage enseignant (référence de comportement).
- `DirectionIFC.dc.html` : Conseil des études.
- `ProfIFC.dc.html` : vue enseignant simple.
- Ces fichiers `.dc.html` sont des **maquettes** qui s’ouvrent dans un navigateur, avec `support.js` à côté. **Ne pas les copier dans l’app** : recréer les écrans avec `tokens.css` et `composants.css`.
