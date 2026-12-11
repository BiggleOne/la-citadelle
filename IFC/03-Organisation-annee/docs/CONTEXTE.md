# Contexte - Suivi encodage IFC

## Objectif

Donner à l'équipe IFC une vue claire des échéances d'encodage par UE : qui valide les dossiers et les listes de présence, quand Aland peut encoder le DocA, le Doc 1 & 2 et le Doc 1D, et ce qui reste à faire.

## Historique

**09/11/2026**
- Le projet a démarré dans `T:\Ecole_IFC_Direction\04. Organisation de l'année`. Il a été déplacé dans `T:\Ecole_IFC\03. Organisation de l'année`, accessible à l'équipe, et l'ancien dossier a été supprimé.
- L'Excel a été construit : onglet `Synthèse` avec formules, onglet `Paramètres` et mise en forme conditionnelle (rouge pour les dates passées, orange pour celles à 7 jours).
- La page HTML partagée a été créée, avec l'écriture dans `suivi.json` via l'API d'accès aux fichiers du navigateur.
- La section « Langue des signes » (9 UE) a été ajoutée dans `UE - Sections`.
- Les éducateurs ont reçu trois validations par UE (dossiers, liste 1/10, liste 5/10). Les 8 anciennes validations « listes » ont été converties en dossiers + liste 1/10.

**10/11/2026**
- Documents d'Aland : Doc 1 & 2 au 1/10 (1/10 + 14 j), Doc 1D au 5/10 (5/10 + 14 j). Excel : colonnes O (Listes 5/10 prêtes) et P (Doc 1D) ajoutées dans `Synthèse`. Sauvegarde : `_archives\Ephemerides_avant_doc1D_2026-11-10.xlsx`.
- La carte Doc 1 & 2 garde deux boutons (Doc 1, Doc 2), car l'un peut être bloqué quand l'autre est fait.
- Incident : la version du matin effaçait les validations Doc 1 / Doc 2 à l'enregistrement. Un Doc 1 (4III-1-A, Aland, 09/11) a été perdu puis restauré depuis `_archives\suivi_2026-11-10.json`. Corrigé et testé.
- Interface épurée : cartes plus courtes, pas de bouton « Bloqué » chez Aland, renvoi sous forme de lien, notifications sur une ligne.

## Décisions en vigueur

- 4 personnes : Aland centralise (DocA, Doc 1 & 2, Doc 1D, attribution). Roberto, Muriel et Freddy valident dossiers élèves, liste 1/10 et liste 5/10.
- Envoi à Aland : UE de 20 semaines ou moins, quand les trois validations sont faites (Doc 1 & 2 et Doc 1D). UE de plus de 20 semaines, dossiers + liste 1/10 pour le Doc 1 & 2, puis liste 5/10 pour le Doc 1D.
- Délais : DocA 1/10 + 7 j, Doc 1 & 2 1/10 + 14 j, Doc 1D 5/10 + 14 j, listes à valider 7 jours avant chaque document.
- L'attribution se fait par section. Les UE hors section s'attribuent une par une.
- Une UE présente dans deux sections apparaît chez les deux responsables.
- Aland peut renvoyer une liste à l'éducateur avec la correction à faire.
- Chaque personne a un Résumé limité à ses UE. Aland voit toutes les UE.
- Les n° admin 531 et 533 sont exclus. La colonne C.P. de `UE - Sections` n'est pas utilisée.

## Points d'attention

- Pour une UE de 20 semaines ou moins, l'échéance du Doc 1 & 2 tombe souvent avant celle de la liste 5/10 : la carte affiche « échéance passée » tant que la liste 5/10 n'est pas validée. C'est la conséquence de la règle.
- Une UE de l'export a le code école `-2-A` (Informatique : introduction à l'informatique) : code de classe vide dans GIPS, à vérifier.
- Il n'y a pas de contrôle d'accès : n'importe qui peut choisir « Aland » dans la liste.
- Le « dernier passage » des notifications d'Aland est mémorisé sur le poste, pas dans le fichier partagé.
- La page ne fonctionne qu'avec Edge ou Chrome.
- Les polices viennent d'internet. Hors ligne, la page reste utilisable avec la police par défaut.
- Les fichiers du projet sont dans `docs\` et non à la racine : le signaler aux agents en début de session.

## Pistes non retenues pour l'instant

- Courriels ou rappels Teams automatiques (nécessiteraient Power Automate).
- Historique détaillé des modifications, fiche UE avec note partagée.
- Code d'accès pour la vue d'Aland.
