# Audit de l’espace enseignant : facilité d’utilisation (27 novembre 2026)

Demande du directeur : l’encodage doit être intuitif et rapide pour les enseignants. Parcours refait sur la page enseignant (maquette identique au site), sur ordinateur (1366 px) et sur téléphone (390 px), avec un cours de l’UE pilote (2 critères, 4 critères de maîtrise) et en tenant compte des grilles encodées le 26 novembre (jusqu’à 25 critères et 7 critères de maîtrise pour une UE à un cours).

## Ce qui fonctionne déjà

- Une seule adresse et la connexion Microsoft de l’école, comme pour Horaire.
- La liste des étudiants avec l’état de chaque fiche et une barre d’avancement.
- « Valider et passer au suivant », Précédent / Suivant, la copie de secours si la connexion coupe.
- Les contrôles utiles : justification obligatoire d’un NA, plafonds de points, verrou après le Conseil.

## Ce qui complique la vie de l’enseignant

### 1. La fiche demande trop de gestes et montre trop de champs
- Chaque critère affiche trois boutons (Acquis, Non acquis, Non évalué) et une grande zone « Observation » toujours ouverte, même quand le critère est acquis. Pour 2 critères et 4 critères de maîtrise : 6 zones de texte à l’écran, dont aucune n’est utile si tout est acquis.
- Le choix par défaut est « Non évalué » : l’enseignant ne voit pas tout de suite ce qui reste à faire.
- Sur téléphone, la fiche fait 2 000 px de haut (5 écrans) pour 2 critères ; les boutons d’action sont tout en bas.
- Grille longue (Français UF1 : 25 critères, 7 critères de maîtrise) : environ 33 gestes par étudiant, soit 500 pour un groupe de 15.

### 2. Trop de boutons et de mots techniques
- Trois boutons en bas de fiche (Enregistrer le brouillon, Valider l’évaluation, Valider et passer au suivant) : la différence n’est pas évidente.
- Des informations utiles à la direction, pas à l’enseignant : « Complément proposé · A3 », le code de l’UE « 98 52 13 U 21 D1 », « Session 1 » alors qu’il n’y en a qu’une, la phrase sur la pondération (« ce cours compte pour 16,67 % ») et « 12,5 points par critère ».
- La maîtrise demande un nombre à taper au clavier (« Points sur 12,5 »), avec des décimales, ce qui est lent sur téléphone.

### 3. La liste n’aide pas à savoir par où commencer
- Les 25 étudiants sont listés dans l’ordre alphabétique, ceux à faire mélangés avec les fiches validées ; il faut repérer « Évaluer » parmi les « Consulter ».
- Pas de bouton « Continuer » qui ouvre directement le prochain étudiant à évaluer.
- Le grand titre « Mes évaluations » et la carte d’avancement prennent le premier écran.

### 4. Corriger après validation est contraignant
- Une fois validée, la fiche est figée (sauf les points) : pour corriger un A / NA, il faut demander à la direction de rouvrir. Utile après le Conseil, lourd avant.

### 5. Pas d’aide intégrée
- Aucun mode d’emploi dans l’espace ; rien n’explique la règle (un NA = ajournement, pas de points).

## Propositions, par ordre de priorité

| N° | Proposition | Gain pour l’enseignant | Effort |
|---|---|---|---|
| 1 | **Fiche simplifiée** : deux gros boutons A / NA par critère (plus de « Non évalué » : un critère non coché reste à faire) ; la justification n’apparaît que si l’on choisit NA ; observations de maîtrise repliées derrière « + Ajouter une remarque ». | Fiche 2 à 3 fois plus courte ; une touche par critère | Moyen |
| 2 | **Points de maîtrise en un clic** : pour chaque critère, une rangée de boutons (par exemple 0 · ¼ · ½ · ¾ · max, ou des points entiers) en plus de la saisie libre. | Plus de clavier sur téléphone | Moyen |
| 3 | **Un seul bouton principal** : « Valider et suivant ». Le brouillon s’enregistre tout seul à chaque changement (plus de bouton « Enregistrer le brouillon »). | Moins de doute, rien ne se perd | Moyen (le site doit accepter des enregistrements fréquents) |
| 4 | **Liste « à faire d’abord »** : un bouton « Continuer : 4 étudiants à évaluer » qui ouvre le premier ; les fiches validées repliées en bas ; message « Tout est fait » à la fin. | On sait où on en est en un coup d’œil | Faible |
| 5 | **Moins de jargon** : retirer de l’écran enseignant le code DP, l’origine des critères, la pondération, « Session 1 » quand il n’y en a qu’une ; titre plus petit. | Écran plus lisible | Faible |
| 6 | **Barre d’action fixe sur téléphone** : Précédent · Valider et suivant · Suivant toujours visibles en bas de l’écran. | Plus besoin de défiler | Faible |
| 7 | **Modifier sa fiche jusqu’au Conseil** : l’enseignant peut rouvrir lui-même sa fiche validée tant que le Conseil n’a pas statué ; après, seule la direction rouvre. | Corrections sans passer par la direction | Moyen (règle à valider par le directeur) |
| 8 | **Mode « tout le groupe »** (option) : un tableau étudiants × critères avec A / NA à cocher, pour les enseignants qui préfèrent tout encoder d’un coup. | Très rapide pour les grands groupes | Élevé (déconseillé le 24 novembre, à reconsidérer) |
| 9 | **Aide intégrée** : un encadré « Comment ça marche » en trois étapes, repliable, et une fiche pratique d’une page à envoyer aux enseignants. | Prise en main sans formation | Faible |

## Ordre conseillé

1. Propositions 4, 5, 6 et 9 (rapides, sans changer les règles).
2. Propositions 1, 2 et 3 (le cœur de la simplification), d’abord sur la maquette, testées par deux ou trois enseignants avant le site.
3. Proposition 7 si le directeur accepte la règle ; proposition 8 seulement si les enseignants la demandent après l’essai.

Chaque étape : maquette d’abord, puis tests (`parcours.cjs`, `direction.cjs`), puis une nouvelle version de l’extension.

## Suite donnée (27 novembre 2026)

Propositions 1 à 8 acceptées et réalisées (version 1.5.0, maquette et page T:). Point 8 selon la règle du directeur : l’enseignant modifie sa fiche validée lui-même jusqu’à ce que la direction **clôture l’encodage** du groupe (Suivi et Conseil sur T:) ; la direction peut rouvrir l’encodage ou une fiche ; une décision du Conseil fige toujours les fiches de l’étudiant. « Valider et suivant » ouvre le prochain étudiant **à faire**. Fiche pratique : `docs/Guide enseignant - encoder les evaluations.html`. Proposition 9 (mode « tout le groupe ») : à reconsidérer après l’essai par les enseignants.
