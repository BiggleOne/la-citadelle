# Contexte - Pilotage IFC

## Objectif et décisions

Outil de consultation de la base Gips de l’IFC : vue d’ensemble, étudiants, groupes et encadrement. L’utilisateur indique être seul à accéder au dossier. Pas de compte utilisateur ajouté dans l’outil.

- Source officielle : `W:\ec262027.mdb`. Aucune écriture dans cette base.
- Une photographie périodique suffit ; les modifications ultérieures sont reprises à la prochaine actualisation.
- Un double-clic sur `Ouvrir le pilotage IFC.bat` extrait les données puis ouvre la page locale.
- Le 04/11/2026, l’utilisateur a explicitement autorisé une direction artistique indépendante d’Ixelles : navigation sombre, fond clair, bleu électrique et accents abricot, menthe et lavande.
- Données conservées sur le réseau de l’école, ressources de l’interface autonomes, aucun service en ligne.

## Première version réalisée les 04 et 05/11/2026

Interface HTML/CSS/JavaScript sans dépendance, extraction PowerShell 32 bits avec ACE OLEDB 12.0, export XLSX intégré. Recherche, filtres, tri, pagination, fiches étudiants, groupes et cours ; adaptation aux écrans étroits.

La publication est précédée des contrôles des identifiants et des liens d’inscription. Les références absentes du catalogue sont signalées, avec conservation des codes disponibles. La photographie précédente est conservée en cas d’échec. Un verrou empêche deux extractions simultanées.

## Constats vérifiés sur la base

| Donnée | Nombre |
|---|---:|
| Fiches étudiants | 537 |
| Personnes avec au moins une inscription | 482 |
| Inscriptions | 2 049 |
| Groupes | 144 |
| Groupes sans capacité positive | 9 |
| Fiches marquées dossier pas en ordre | 68 |
| Inscriptions avec une date de sortie | 20 |
| Fiches professeurs | 59 |
| Professeurs distincts avec attribution | 44 |
| Attributions | 326 |
| Cours organisés par groupe | 267 |
| Cours organisés sans attribution | 28 |

- Aucune inscription orpheline d’étudiant ou de groupe lors du contrôle.
- Le groupe `02A` possède une référence d’UE vide. Il reste visible et un avertissement est affiché. La base n’a pas été corrigée.
- 26 références d’UE ont plusieurs lignes de rattachement dans la table des unités/sections. Les sections ne doivent pas être additionnées.
- 435 opérations dans les paiements : 418 Bancontact, 1 Espèces, 16 Remboursement. Les finances ne sont pas extraites dans cette version.
- Absences détaillées : tables vides lors de l’inspection.
- Première session renseignée pour 143 inscriptions sur 2 049. Codes à interpréter avec le secrétariat avant toute statistique de réussite.

## Vérifications

Tests navigateur Edge : comptages, navigation, filtres, recherche sans résultat, pagination, fiches, export, aide, présentation mobile ; aucun appel HTTP externe ni erreur JavaScript observé. Export XLSX relu avec openpyxl : 28 lignes filtrées, filtres et ligne figée valides, aucune cellule interprétée comme formule.

Un test avec une source inexistante a confirmé la conservation du fichier de données à l’identique et l’affichage d’un état d’erreur. Le statut réel a ensuite été rétabli. Les captures et exports de contrôle restent dans `_tests` sur T:.

## Limites et suite

- La copie est contrôlée par taille et date de modification, puis par contrôles relationnels. Cela ne constitue pas une garantie transactionnelle de sauvegarde Access pendant des écritures concurrentes.
- Les noms et prénoms sont extraits pour la recherche. Les mots de passe, numéros nationaux, coordonnées bancaires et champs sociaux/médicaux ne le sont pas.
- Les compteurs décrivent l’encodage : une sortie vide n’atteste pas une présence ; un cours sans attribution n’est pas nécessairement un poste vacant.
- Les finances et les résultats attendent la validation de leurs règles métier.
- Prochaine étape : retour utilisateur sur cette version et comparaison de quelques situations avec Gips.

## Validation finale du 05/11/2026

- Seconde actualisation reussie sur le lecteur reseau : remplacement de data.js confirme sous PowerShell 5 (argument nul explicite avec NullString pour File.Replace).
- Refus d'une actualisation simultanee verifie : donnees et statut inchanges.
- Aucun fichier temporaire _travail_ ou _publication_ restant apres les controles.
- Dernier passage navigateur reussi sur la version livree, avec captures bureau et mobile dans _tests.

## Espace Requêtes ajouté le 05/11/2026

Neuf questions prêtes à lancer sont accessibles dans le menu Requêtes :

1. Effectifs par section (personnes distinctes, inscriptions, groupes).
2. Remplissage des groupes (effectif sans sortie / capacité).
3. Inscriptions avec une date de sortie.
4. Fiches marquées dossier pas en ordre.
5. Périodes encodées par professeur (somme brute, pas un ETP).
6. Cours sans attribution.
7. Groupes démarrant dans les 30 jours suivant la photographie.
8. Groupes sans capacité positive.
9. Groupes sans référence d’UE retrouvée.

Les résultats ont une recherche, un filtre de section, un tri, une pagination et un export XLSX de toute la liste filtrée. L’onglet Repères de l’export inclut la règle de calcul. Les requêtes travaillent sur data.js ; aucune nouvelle extraction et aucune écriture dans W: ne sont nécessaires pour les utiliser.

Fichiers ajoutés : assets/queries.js, assets/queries.css et _tests/queries.cjs. Les finances et résultats scolaires restent à valider avant leur ajout.
## Refonte en outil de gestion - 06/11/2026

La demande est recentrée sur l’accès rapide aux informations des personnes et de l’offre, au-delà des seuls compteurs. Quatre entrées principales sont livrées : Enseignants, Étudiants, UE & calendrier, Sections. Les cours/attributions et les neuf requêtes restent disponibles.

- Accueil : recherche transversale et prochains démarrages.
- Enseignant : coordonnées, naissance, diplômes avec dates et établissements, titre pédagogique, fonctions, toutes les attributions et ventilation des périodes. Accès rapides aux diplômes et attributions.
- Étudiant : coordonnées, naissance, état du dossier, toutes les inscriptions et liens vers les UE et enseignants.
- Groupe organisé : calendrier, durée, délai restant, cours + autonomie + supplémentaires, enseignants et fonctions, étudiants, sections et fiche catalogue.
- Section : arbre des UE, groupes, cours et enseignants. Les UE non organisées conservent leur composition de catalogue.
- Navigation entre fiches avec retour ; exports de fiches et de listes XLSX.

Extraction enrichie : meta.profileVersion=2, compatible schemaVersion=1. Champs sélectionnés explicitement, données uniquement sur T:. Les adresses enseignantes utilisent majoritairement l’ancien champ AdrN°Bte ; le repli est pris en charge. Les fonctions des attributions sont des libellés textuels. Les champs FoncPrinc/FoncAcces sont des booléens et ne sont pas interprétés comme des noms de fonction.

Photographie du 06/11/2026 : 60 enseignants, 542 fiches étudiants, 2 084 inscriptions, 149 groupes et 14 sections. Les neuf requêtes retrouvent notamment 26 inscriptions avec sortie, 60 dossiers marqués incomplets, 46 enseignants avec attribution et 28 cours sans attribution. Ces volumes remplacent les chiffres antérieurs uniquement pour cette nouvelle photographie.

Vérifications : coordonnées et diplômes comparés aux données extraites ; parcours section → cours → enseignant et enseignant → cours → UE → étudiant ; retour, recherches, filtres, tri, pagination et mobile. Périodes, durée et totaux comparés aux données. Cas fictif 30 + 18 = 48 p validé. Neuf requêtes retestées. Aucune erreur JavaScript ni requête HTTP externe observée.

Code précédent conservé dans _archives/avant_fiches_v2_*. Prévisualisation sur le réseau dans _previews/gestion-v2. La version principale est installée. Les données absentes sont affichées comme non renseignées ; le groupe 02A sans référence UE demeure signalé sans correction de la base.

Suite : retour utilisateur sur les fiches et contrôles métier de quelques attributions. Finances, résultats et absences restent hors périmètre de cette livraison.
## Excel UE - 08/11/2026

Classeur livre dans _exports/UE_IFC_2026-11-08_181739.xlsx : 149 groupes organises et 272 cours, nouvelle photographie de la base officielle. Dates Excel natives, filtres chronologiques cumulables Debut/Fin, sections, composition, enseignants et periodes. Onglets UE, Cours, Reperes et Periodes cours. Totaux calcules par formules, recalcules avec Excel et compares aux 272 cours ; aucune erreur de formule.

Limite : jours et heures non inclus. IDHR vaut S pour les cours et ne relie pas les horaires ; l'egalite Id-OCGC / Id-Hor n'est pas validee et n'est pas utilisee. Aucune association d'horaire inventee. Donnees et export restent sur le reseau ; aucune modification de la base officielle.



## Prévisualisation direction - 16/11/2026

Prévisualisation : `_previews/pilotage-direction-20261117/Pilotage_IFC.html`. Version principale inchangée. Ouverture sur les UE en cours, tri par fin, raccourcis fins/démarrages sous 30 jours, filtres cumulables section, enseignant, dates, échéance et anomalies. Périodes organisées et attribuées séparées ; aucun solde de dotation supposé. Export de toute la sélection filtrée. Calcul des échéances au jour de consultation.

Tests Edge : 70 groupes en cours, 17 fins proches, filtres croisés comparés aux données, export de la sélection, fiches, dates inversées, recherche vide et mobile vérifiés. Aucun appel HTTP externe ni erreur JavaScript. Captures et verification.json dans la prévisualisation. Photographie du 06/11, aucune extraction relancée.

## Integration et archivage
Pilotage_IFC.html contient les filtres directeur et un lien Parcours des formations vers Parcours_IFC.html, retour integre. Parcours Excel independant de la photographie Gips : 158 entrees, 146 datees, erreurs source restantes ; exhaustivite non certifiee. Le lanceur Gips ne met pas ce parcours a jour.
Archives : integration_parcours_20261116_130633. Anciennes pages Parcours et gestion-v2 deplacees. Preview pilotage-direction conservee car le reseau refuse son deplacement ; copie archivee. Donnees, exports, scripts et tests conserves. Aucune suppression.


## Parcours interne alimente par Gips
Le menu Parcours des formations affiche maintenant un onglet interne de Pilotage_IFC.html, sans autre page ni iframe. Dates, intitules et cours proviennent de window.DATA, donc de la photographie produite par le lanceur habituel. Aucune nouvelle extraction effectuee pendant cette integration.
Les 149 groupes Gips sont inclus : 135 relies aux formations du tableau utilisateur, 14 visibles dans Groupes Gips a rattacher. Table de correspondance : assets/parcours-formations.js. 21 references du tableau sans correspondance figurent dans References a rapprocher. Ne pas leur attribuer de dates supposees. Les nouvelles organisations Gips non mappees restent visibles a rattacher.
Ancien HTML externe archive. Tests Edge : presence de tous les groupes, navigation interne, filtre terminees depuis, detail et retour valides. Cette integration remplace la description anterieure du parcours Excel independant.

## Rangement du dossier - 16/11/2026

Racine reduite a Pilotage_IFC.html, Ouvrir le pilotage IFC.bat, Donnees et _archives. Le lanceur reste a la racine pour garder l'actualisation en double-clic (choix valide par l'utilisateur).
- Dans Donnees : les trois MD, assets, data, scripts (ex-_scripts), exports (ex-_exports), tests (ex-_tests).
- Dans _archives/2026-11-16_rangement : Actualiser.bat (doublon), 10 telechargements bruts des tests, preview pilotage-direction (deja integree). LISEZ-MOI joint. Aucune suppression.
- Chemins corriges : 13 liens du HTML, lanceur, scripts Excel (racine passee = Donnees, dossiers scripts/exports), tests (racine passee = dossier projet). extract.ps1 inchange : il deduit Donnees de son propre emplacement.
- Verification Edge apres rangement : 149 groupes, 542 etudiants, 60 enseignants, 8 vues ouvertes, aucun fichier manquant, aucune erreur JavaScript, aucun appel externe. Pas de nouvelle extraction lancee.
- Point d'attention : un verrou (navigateur ouvert) empechait d'ecrire le HTML et de deplacer _previews. Fermer la page avant toute modification.


## Harmonisation des fiches
Parcours ouvre la fiche UE commune de gestion.js (cours, enseignants, inscriptions, calendrier, periodes et export). Liste Cours : enseignants cliquables. Menu Pilotage : recherche transversale retablie. Rattachements de formations affiches dans la fiche UE. Tests Edge passes : fiche complete, export accessible, enseignants, recherche et navigation ; aucune erreur JS. Voir AUDIT_INFORMATIONS.md pour les limites de couverture Gips. Aucune extraction relancee.

