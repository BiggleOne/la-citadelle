# GIPS — groupe pilote 024AESCA

Diagnostic du 23 novembre 2026, en lecture seule sur `W:\ec262027.mdb`. Seuls les intitulés, les identifiants de groupes et les décomptes ont été relevés. Les décomptes portent sur des lignes et doivent être rapprochés du statut d’inscription avant un import réel.

L’UE « Accueil des enfants dans une structure collective : bases méthodologiques » correspond à la classe GIPS **4AESC**. Le champ `CodeUF-Cl` est vide pour cette classe. Le projet doit donc maintenir une correspondance vérifiée entre le code pédagogique **98 52 13 U 21 D1** et le code GIPS de l’année.

| Groupe GIPS | Lignes d’inscription | Attributions |
|---|---:|---|
| **024AESCA** | 19 | Une par cours pour les six cours. Retenu par le directeur pour le futur essai réel. |
| 014AESCA | 15 | Une par cours sauf organisation éducative, qui en compte deux. Identifier la portée des deux attributions avant utilisation. |

## Contrôle préparatoire du groupe retenu

La période du groupe dans GIPS va du **6 octobre au 13 novembre 2026**. Le contrôle a utilisé le **23 novembre 2026** comme date de référence.

| Vérification | Résultat |
|---|---|
| Étudiants | 19 identifiants distincts et 19 fiches retrouvées. Aucun doublon dans les lignes. |
| Dates d’inscription | Aucune date manquante, future ou contradictoire. Aucune date de sortie au plus tard le 23 novembre. |
| Statut administratif | 19 statuts renseignés. Le diagnostic n’interprète pas les codes de statut. |
| Attribution | Six enseignants distincts retrouvés, un par cours. Les six périodes d’attribution couvrent la date de référence. Toutes sont marquées prestées. Aucune ligne de remplacement ni fiche d’enseignant manquante. |

Ce résultat indique **19 dossiers candidats selon les dates**. Faire valider la sélection selon le statut administratif avant toute reprise nominative. Les dates d’attribution servent au contrôle de l’import. L’accès nécessaire aux évaluations après la fin des cours se règle dans Évaluations.

## Liens à utiliser

- `T Classes.No-Cl` → `T Groupes.Clas-Grp`.
- `T Groupes.OrgClasGrp-Grp` → `T Inscription.OrgClasGrp`, puis `Id_Etud` vers `T Etudiants.Id_Etud`.
- `T Groupes.OrgClasGrp-Grp` → `T OrgClasGrp Cours.OrgClasGrp-OCGC`, puis `Cours-OCGC` vers `T Cours.No-Cours`.
- `T OrgClasGrp Cours.Id-OCGC` → `T Attributions.Id_OCGC`, puis `Id_Prof` vers `T Professeurs.Id_Prof`.

Vérifier les inscriptions actives, notamment le sens de la date de sortie, et les attributions actives en présence de remplacements. Avant d’ouvrir l’accès enseignant, faire valider le rapprochement entre identifiant GIPS et compte de connexion. L’appariement par nom seul serait insuffisant pour les homonymes.

## Relancer le diagnostic

Depuis la racine du projet, avec Java 8 et Jackcess ainsi que ses dépendances disponibles, définir `$classpathGips` avec les chemins des fichiers JAR, séparés par des points-virgules dans PowerShell. Remplacer le fichier annuel, la classe, le groupe et la date pour un autre contrôle.

```powershell
java '-Dfile.encoding=UTF-8' -cp $classpathGips jdk.nashorn.tools.Shell Donnees/scripts/diagnostic-gips.js -- 'W:\ec262027.mdb' '4AESC' '024AESCA' '2026-11-23'
```

Sans groupe ni date, le script liste les groupes pour la classe choisie et compte leurs lignes d’inscription et d’attribution. Avec un groupe et une date, il vérifie aussi les doublons, les rattachements et la cohérence des dates. Les jointures utilisent des identifiants en mémoire. Le rapport n’affiche ni identifiants individuels, ni noms, ni matricules. Le fichier GIPS est ouvert en lecture seule.

## Extrait annuel pour toute l’école

Extrait du 23 novembre 2026. Il contient **149 groupes**, **272 cours organisés**, **491 étudiants rattachés à une inscription** et **48 enseignants rattachés à une attribution**. Les **2 065 inscriptions** et **344 attributions** retrouvent leur groupe ou leur cours et leur fiche individuelle. La ligne de groupe GIPS `02A`, sans classe, cours ni inscription, reste visible avec un signalement.

Le répertoire affiche les dates et statuts des inscriptions de l’année. Les lignes historiques font partie de l’extrait. La sélection administrative des inscrits actifs pourra être validée avant l’encodage réel.

Pour une nouvelle base, définir `$classpathGips` comme pour le diagnostic et exécuter depuis la racine :

```powershell
$sortie = Join-Path $env:LOCALAPPDATA ('IFC-Evaluations\imports-gips\IFC-GIPS-2026-2027-' + (Get-Date -Format yyyyMMdd-HHmmss) + '.json')
java '-Dfile.encoding=UTF-8' -cp $classpathGips jdk.nashorn.tools.Shell Donnees/scripts/extraire-gips.js -- 'W:\ec262027.mdb' '2026-2027' $sortie
```

Adapter la base et l’année pour un diagnostic. Cet outil lit GIPS en lecture seule et écrit l’extrait de préparation dans l’espace local Windows. L’extrait contient les noms et identifiants utiles. Il exclut les résultats, adresses, téléphones et numéros nationaux. Un extrait produit à la main reste dans l’espace local : le supprimer après usage. Pour le travail quotidien, ouvrir la page par le raccourci **Ouvrir IFC Évaluations**, qui relit la base avant chaque ouverture (une dizaine de secondes). L’organisation et le catalogue actifs sont générés dans `Donnees/GIPS` sur T:, puis chargés par la page. L’actualisation supprime ses extraits intermédiaires et n’archive pas l’ancien `actif.js` (décision du 24 novembre 2026). Elle retient pour chaque cours les attributions qui couvrent la période du groupe et marque les remplaçants. **Changer la base GIPS** permet de mémoriser un autre MDB et son année scolaire.

## Préparer le lot 024AESCA pour l’encodage

Le script `Donnees/scripts/preparer_pilote_gips.py` lit l’extrait annuel local. Il vérifie le groupe, les périodes, les doublons et les six codes de cours. Il prépare un lot minimal séparé pour WordPress. Il conserve les statuts GIPS pour le contrôle de la direction. Les 19 lignes du groupe ont le statut `DE` à la date de référence. La direction confirme le périmètre lors de l’ouverture du groupe.

```powershell
# Extrait produit avec la commande de la section précédente
$extrait = $sortie
$lot = Join-Path (Split-Path -Parent $extrait) ('IFC-PILOTE-024AESCA-' + (Get-Date -Format yyyyMMdd-HHmmss) + '.json')
python Donnees/scripts/preparer_pilote_gips.py $extrait '2026-11-23' $lot
```

Voir [INSTALLATION-PILOTE.md](INSTALLATION-PILOTE.md) pour l’ouverture et l’association des comptes.

## Catalogue de préparation des grilles

Le catalogue 2026–2027 reprend 168 fiches de `T Classes`, dont 164 détaillées et 91 rattachées à au moins un groupe annuel. Il contient 259 lignes de cours dans les fiches catalogue. Les 4 fiches sans lignes de cours sont visibles. Le champ de numéro du dossier pédagogique est vide dans la source.

Dans 20 des 164 fiches détaillées, la somme des lignes de cours diffère du volume global GIPS. L’éditeur affiche les deux valeurs avec un message de vérification.

- `T Classes.PérAn-Cl` donne le volume GIPS des cours, `PérAuto-Cl` l’autonomie prévue, et `T Classes Cours.NbPér-CC` le volume de chaque cours au catalogue.
- `T OrgClasGrp Cours.NbPér-OCGC` donne le volume organisé par groupe. La somme des `T Attributions.NbPérAuto` par cours expose l’autonomie enregistrée dans les attributions. En cas de plusieurs lignes ou de valeurs manquantes, rapprocher la répartition avant de la valider.

Pour la classe 4AESC et le groupe 024AESCA, les 100 périodes de cours s’ajoutent aux 20 d’autonomie. Ces 20 sont enregistrées ainsi : 8 en activités créatives, 4 en organisation éducative, 4 en santé et hygiène, 4 en psychologie, 0 en communication et 0 en déontologie.

Le script `Donnees/scripts/catalogue-ue-gips.js` peut régénérer ce catalogue depuis une future base annuelle. Fournir le chemin MDB, l’année et un nouveau fichier JS. Le fichier généré ne contient ni nom, ni adresse, ni identifiant d’étudiant ou d’enseignant.

```powershell
$sourceGips = Read-Host 'Chemin de la base MDB annuelle'
$anneeGips = Read-Host 'Année scolaire au format AAAA-AAAA'
$catalogueGips = Join-Path $env:TEMP ('catalogue-ue-gips-' + $anneeGips + '.js')
java '-Dfile.encoding=UTF-8' -cp $classpathGips jdk.nashorn.tools.Shell Donnees/scripts/catalogue-ue-gips.js -- $sourceGips $anneeGips $catalogueGips
```

Contrôler le nombre de fiches, les cours et les périodes du nouveau catalogue. Archiver ensuite l’ancien fichier avant de remplacer `Donnees/data/catalogue-ue-gips.js`. Les brouillons déjà préparés restent dans la bibliothèque sur T:.
