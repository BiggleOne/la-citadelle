# Product

## Register

product

## Users

Équipe de l'EPEP Ixelles : éducateur-économe, direction, enseignants coordinateurs de classe (titulaires), conseillers pédagogiques. Accès différencié selon le rôle : **Lecture seule** (enseignants standard), **Éditeur** (titulaires de classe, saisissent les décisions), **Admin** (direction et économe, peuvent importer des élèves, verrouiller l'année). Utilisateurs sur desktop principalement. Pas nécessairement habitués aux outils numériques.

## Product Purpose

Application interne de saisie et de suivi des décisions de conseil de classe, connectée à SharePoint. Remplace les feuilles Excel circulant par email. Permet à chaque titulaire de classe de saisir les décisions du conseil (Réussite · Prolongation · Passage an 2), avec certification, stage, projet, orientation et remarques. La direction consulte les décisions en lecture seule ou les verrouille en fin d'année. Un export CSV et une impression « Décision de fin d'année » sont disponibles pour archivage.

## Brand Personality

Institutionnel mais chaleureux. Palette EPEP Ixelles officielle : teal profond (`#00928E`), fonds doux (`#F7F5F2`), typographie Expletus Sans (titres) + Montserrat (corps). Coins arrondis, ombres légères. L'outil doit inspirer confiance et sérieux sans intimider les utilisateurs non-techniciens.

## Anti-references

- Tableaux Excel bruts sans hiérarchie visuelle
- Interfaces SaaS génériques bleu-gris sans identité
- Complexité inutile : trop d'options visibles en même temps
- Glassmorphisme décoratif, gradients violet-bleu tendance
- Textes trop petits ou trop denses pour des enseignants qui saisissent rapidement

## Design Principles

1. **Clarté d'abord** — la décision du conseil est l'information centrale : elle doit être visible, colorée, et modifiable en un clic.
2. **Confiance institutionnelle** — palette officielle EPEP, typographie consistante, rien qui « ressemble à un site externe ».
3. **Progression visible** — barre de progression et badges nav montrent immédiatement l'avancement de la classe.
4. **Différenciation des rôles** — vue consultation (lecture seule) visuellement distincte de la vue édition.
5. **Impression fidèle** — les vues imprimées doivent être propres, sans éléments d'interface, utilisables comme documents officiels.

## Accessibility & Inclusion

- Contraste WCAG AA minimum (4.5:1 texte courant)
- Navigation clavier sur toutes les actions principales
- Labels explicites sur les sélecteurs et boutons
- Toasts avec aria-live pour les lecteurs d'écran
- Modales avec role="dialog" et gestion du focus
