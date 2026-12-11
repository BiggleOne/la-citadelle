# Organisation de l’année scolaire suivante — IFC

Dossier de travail pour les formations Auxiliaire de l’enfance et Éducateur.

## Fichiers à ouvrir
- [Planning Auxi et Éducateurs](Proposition%20de%20programmation/Horaires_Auxi_Educ_semaines_4_lignes.xlsx) : version courante condensée.
- [UE et cours par section](UE_et_cours_Auxi_Edu_blocs.xlsx).

## Structure et lecture
- Racine : horaire source 2026-2027, tableau UE/cours et documentation commune.
- Proposition de programmation : deux propositions Word et un seul classeur de planning courant.
- Une feuille visible par section, jours en colonnes et quatre lignes par semaine : deux blocs matin et deux blocs après-midi, chacun de 2 × 50 minutes.
- Deux cases fusionnées verticalement représentent quatre périodes du même cours. Les exceptions impaires sont orange ; les commentaires conservent les textes complets raccourcis à l’affichage.
- Les feuilles masquées conservent le détail des séances et les notes méthodologiques. Aucun volume de cours n’a été supprimé lors de la condensation.
- Les stages, présentations et évaluations ne sont pas tous fixés précisément. Consulter CONTEXTE.md pour les ajustements à valider.

## Scripts de travail
Les scripts sont actuellement dans le profil utilisateur, hors du dossier partagé :
- `%USERPROFILE%\simuler_auxi_2027.py`, `simuler_auxi_blocs4.py`, `simplifier_auxi_blocs4.py`, `colorer_auxi.py`, `polir_auxi.py` : étapes successives du planning Auxi.
- `%USERPROFILE%\simuler_educ_2027.py` : génération et contrôles du planning Éducateurs.

Ces scripts nécessitent Python, openpyxl, xlsxwriter et python-docx selon l’étape. Ils refusent généralement d’écraser leur fichier de sortie. Ne pas les relancer aveuglément : vérifier le nom de sortie et préserver les versions existantes. La procédure n’est pas encore autonome dans le dossier partagé. Certains scripts utilisent des fichiers intermédiaires supprimés : adapter leurs entrées ou régénérer leurs dépendances avant utilisation.

## Livraison
Les livrables actuels sont des classeurs Excel. Aucun export PDF n’est demandé. Avant toute livraison définitive : valider les ajustements, les volumes, les horaires de stage, les évaluations et les contraintes des deux classes.


## Récapitulatif des UE
La feuille Récap UE regroupe les deux sections avec filtres : début et fin des cours ou stages, évaluations et précision des dates. Les UE sans programmation restent sans date.
