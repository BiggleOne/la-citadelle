# CET 2026-2027 : proposition de calendrier

Page HTML qui propose les dates des Conseils des études (CET) de chaque UE et contrôle la proposition du secrétariat. Elle croise trois sources : GIPS (quels cours forment chaque UE, dates officielles), l'Horaire (dates réelles des cours et des 2e sessions) et l'Excel du secrétariat.

## Structure

```
07 - CET 2026-2027\
  CET 2026-2027.html        le livrable (ouvrir dans Edge ou Chrome)
  Récapitulatif CET par UE 2026-2027.html   une ligne par UE : CET ou entretien, date et heure (à imprimer en A4)
  Calendrier CET 2026-2027 - personnel.html  feuille A4 à distribuer au personnel : CET d'UE et CET de suivi des élèves (section, date, heure, UE concernées), sur une page ; les épreuves intégrées sont envoyées à part
  Épreuves intégrées 2026-2027 - professeurs.html  fiche A4 pour les professeurs : chaque épreuve, son professeur, ses demi-journées, les UE déterminantes (membres potentiels du jury)
  Donnees\
    data\decisions_directeur.json   dates de CET fixées par le Directeur, CET de suivi compris (liste suivi_eleves) ; à modifier ici si une date change
    INSTRUCTIONS.md, CONTEXTE.md, README.md
    scripts\extraire_gips_cet.ps1   lecture de GIPS (PowerShell 32 bits)
    scripts\analyser_cet.py         rapprochements, règles, fabrication du HTML
    data\gips_cet.json              extrait GIPS (UE, groupes, cours, profs, nombre d'inscrits)
    data\excel_cet.json             proposition du secrétariat, lue telle quelle
    data\analyse_cet.json           résultat (contrôle)
  _archives\
```

## Mettre à jour (après un changement dans l'Horaire ou GIPS)

Depuis `Donnees\scripts` :

```
C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe -NoProfile -ExecutionPolicy Bypass -File extraire_gips_cet.ps1
python analyser_cet.py
```

Avant de relancer, archiver l'ancien `CET 2026-2027.html` dans `_archives\AAAA-MM-JJ_motif\`.

Le script s'arrête si un CET proposé tombe un jour sans cours, avant la fin d'une 2e session ou hors de la fenêtre de 5 jours ouvrables.

## Contenu de la page

Sections dans l'ordre voulu par le Directeur : AUXI 4, AUXI BF, Educ 1A, Educ BF, Educ 2, TBJ1A, TBJ2, CESI, CESS 1 & 2, CESS 1 Soir, Néerlandais CESS.

00. CET de suivi des élèves (travail en cours). D'abord, la frise des réunions de chaque section de janvier à juin, avec les semaines d'école entre elles. Ensuite, les profs qui doivent venir exprès. Enfin, le détail de chaque CET de suivi à 12h30. Pour tester un autre écart minimum, lancer le script avec la variable d'environnement `ECART_MIN` en jours ouvrables (15 par défaut, soit 3 semaines).
0. Calendrier retenu par le Directeur : date, heure proposée, UE couvertes, profs à convoquer, contrôle (date avant la fin d'une UE ou d'une épreuve intégrée).
 Pour voir tous les jours testés : `$env:DEBUG_SUIVI = "1"` avant `python analyser_cet.py`.
1. En bref : chiffres, erreurs de la proposition du secrétariat, règles appliquées.
2. Mes propositions, section par section : CET d'UE et CET de suivi à venir, avec la date du secrétariat en regard.
3. Calendrier complet des CET d'UE, par ordre chronologique (y compris les CET passés), avec les profs présents ce jour-là.
4. Détail par section et par UE : cours (GIPS), dates GIPS et Horaire, 1re et 2e session, fenêtre, date du secrétariat et verdict, date proposée.
5. CET de suivi des élèves : contrôle des dates du secrétariat, puis mes propositions (milieu de chaque période d'au moins 30 jours ouvrables sans CET d'UE).
5. Écarts entre GIPS et l'Horaire, UE présentes d'un seul côté.
6. Points à vérifier, et table de rattachement des 2e sessions encodées sans UE.

Filtres par section et par verdict, impression en A4 paysage.

## Notes techniques

- T: n'est pas monté dans une session administrateur. Chemin réseau équivalent : `\\xlsvfil01.ixelles.lan\Dept\03_Education_Culture_et_Sport\IP_Ecoles\`. Le script retrouve les sources à partir de son propre dossier.
- Correspondance des codes : `4EAC1-1-A` dans l'Horaire = groupe GIPS `014EAC1A`.
- Libellés des 2e sessions sans UE : `C1`, `M1`, `DM`… (Éducateur), `BM`, `AT`, `AM`, `TL`, `Déonto`, `DM12` (Auxiliaire de l'enfance), `4CDA` = `4ICDA`.
