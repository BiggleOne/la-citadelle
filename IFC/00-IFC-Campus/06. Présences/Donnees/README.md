# Présences (IFC Campus)

Listes de présence par UE. Les profs encodent sur le site, dans IFC Campus. Le secrétariat suit, corrige et imprime depuis T:.

## Qui fait quoi

| Qui | Où | Quoi |
|---|---|---|
| Prof | IFC Campus sur le site, espace « Présences » | Voit ses UE (en cours, à venir, passées) et seulement ses propres séances. Encode présent ou absent du jour de la séance jusqu'à 7 jours après. Récap « Présences à encoder » sur l'accueil et compteur rouge sur le menu. Aucun e-mail. |
| Secrétariat | `Présences.html` sur T: (aussi dans le portail `IFC Campus.html`, menu « Présences ») | Suivi des encodages (manquantes, en retard, par UE et par prof). Par prof : ses séances non encodées et « Copier la liste » pour le prévenir. Corrige toute case (présent, absent, CM). Note une séance « Prof absent » ou « Pas de cours ». Relie les codes de l'horaire sans UE GIPS. Imprime en A4 paysage. |

Dans la copie de travail (ouverte depuis T:), la page ne lit rien : elle l'explique et propose la version avec données fictives.

Sur téléphone, le prof a « Faire l'appel » sur son cours du jour (accueil et Présences) et l'appel s'ouvre en plein écran.

## D'où viennent les séances

- Séances : l'horaire publié sur le site par l'application d'horaires (`T:\Ecole_IFC\02. Horaire` jusqu'à la bascule), type « cours » seulement. Une modification compte chez les profs dès que l'horaire est republié.
- Une séance est reconnue par cours + date + heure de début. Local, heure de fin ou prof changés : les présences restent. Date ou heure de début changées, séance supprimée ou changée de type après l'appel : l'ancienne passe « À vérifier », rien n'est effacé.
- Les cours annulés dans l'horaire ne sont pas filtrés : le secrétariat les note « Pas de cours ».
- Étudiants : GIPS, par l'organisation de l'année publiée par IFC Évaluations.

Les présences vivent sur le site (tables `ifcp_*` de l'extension IFC Campus). La page T: n'écrit rien sur T:. Elle passe par la clé Direction d'IFC Évaluations, gardée dans le navigateur (même réglage).

## Structure

```
06. Présences\
  Présences.html                 page du secrétariat
  Donnees\
    presences-t.js, presences-t.css
    assets\logo-ifc.jpeg         en-tête de l'impression
    maquettes\
      Présences - maquette.html  les quatre vues avec des données fictives
      prof.html                  l'appli du prof (vrais fichiers de l'extension) sur un faux site
      demo.js                    le faux site en mémoire (mêmes règles que presences.php)
    tests\presences-ecrans.cjs   test des écrans dans Edge
  _archives\
```

Côté site : `..\Donnees\extension\sources\modules\presences\` (`presences.php`, `presences.js`, `presences.css`). Test WordPress : `..\Donnees\extension\tests\campus-presences.php` (scénario « Présences » de `wordpress-campus.cjs`).

## Adresses utiles

- `Présences.html?demo` : données fictives, rien n'est envoyé.
- `Présences.html?demo&apercu#ue/014EAC1A` : les feuilles A4 à l'écran.
- `Présences.html#ue/<groupe GIPS>` : ouvre directement une UE.

## Imprimé

Barre verticale = présent, barre horizontale = absent, `CM` = certificat médical. « Prof absent » et « Pas de cours » sont écrits en travers de la colonne. 24 séances par feuille, noms répétés, totaux (présences, absences, CM) sur la dernière feuille. Case grisée : étudiant pas encore inscrit ou déjà sorti à cette date.

## Commandes

Depuis `T:\Ecole_IFC\00. IFC Campus`, avec Node portable dans le PATH (voir `..\Donnees\README.md`) :

```
node "06. Présences\Donnees\tests\presences-ecrans.cjs" "%USERPROFILE%\Citadelle\Travaux\ifc-campus\presences\captures"
node "Donnees\extension\tests\wordpress-campus.cjs"
python "Donnees\extension\construire_extension.py"
```
