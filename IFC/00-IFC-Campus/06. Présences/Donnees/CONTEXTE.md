# Présences : contexte

## Origine (07/12/2026)

Demande du directeur : chaque prof encode les présents et absents de ses séances dans IFC Campus. Le secrétariat voit ce qui manque, corrige, met « CM » pour une absence justifiée, note « Prof absent » ou « Pas de cours », et imprime la liste par UE en A4 paysage (barre verticale = présent, barre horizontale = absent). Les anciennes listes imprimables de l'horaire avaient été retirées le 02/10/2026.

Choix du directeur : une colonne par séance sous sa date ; clé Direction actuelle pour le secrétariat ; 7 jours pour le prof. Ajouts demandés pendant le plan : rappels au prof (accueil, compteur, e-mail en option) et suivi des encodages pour le secrétariat.

## Vérification des données (07/12/2026, lecture seule)

Script et rapport : `%USERPROFILE%\Citadelle\Travaux\ifc-campus\presences\` (`verifier_donnees.cjs`, `rapport-donnees.md`, sans nom).

- 4 252 séances de type cours ; 112 UE sur 126 se relient seules à GIPS.
- Sans groupe GIPS : surtout les groupes Actiris FR, 2-IFE, 2LNE2, 4IDAC, « A à la R ». À régler dans Correspondances.
- 9 UE ont des séances hors des dates GIPS (sans effet : les inscrits sont filtrés à la date de chaque séance).
- Clé de séance « cours + date + heure de début » : unique et stable d'une publication à l'autre.

## État au 07/12/2026

- Extension IFC Campus 1.2.0 (`..\..\Donnees\exports\ifc-campus-1.2.0.zip`, reconstruite après les décisions ci-dessous ; le premier ZIP est dans `..\..\_archives\2026-12-07_zip-1.2.0-avant-decisions\`) : module Présences (tables `ifcp_seances`, `ifcp_marques`, `ifcp_journal`, routes prof et route T:), espace prof, récap à l'accueil. **Pas installée sur le site.**
- Page T: `Présences.html`, maquette et test d'écrans faits. Entrée « Présences » ajoutée au portail `IFC Campus.html`.
- Tests : 5 scénarios WordPress au vert ; 68 contrôles d'écrans au vert (Edge, ordinateur 1366 × 640, téléphones 390 et 320 px, impression PDF, page ouverte depuis T:).
- Corrigé pendant les tests : l'envoi de l'encodage par le prof échouait toujours (paramètre vide) ; sur téléphone, le ruban des séances élargissait l'écran.

## Décisions du directeur après la maquette (07/12/2026)

- Le prof ne voit que ses propres séances (plus celles des collègues de l'UE). Filtré par le site, pas seulement à l'écran.
- Pas de différence pour les UE FSE : une seule impression.
- Pas d'e-mail aux profs. Le prof garde le récap à l'accueil et le compteur ; le secrétariat le prévient si nécessaire. Ajouté pour ça : « Par prof » liste ses séances non encodées, avec « Copier la liste » (texte sans nom d'étudiant). Code de l'e-mail retiré, archivé dans `..\_archives\2026-12-07_sans-email-seances-du-prof\`.
- Ouverte depuis T:, la page disait seulement « copie » : elle explique maintenant qu'elle n'est pas encore en service et propose la version avec données fictives. Le bandeau de la copie ne renvoie plus vers un dossier `06. Présences` inexistant.

## Version téléphone de l'appel (07/12/2026)

Demande du directeur : un vrai écran pour le téléphone, pas seulement une page qui rétrécit. Cas visé : le prof fait l'appel en classe, d'une main, en moins d'une minute.

- Le site envoie aussi les cours du jour du prof (`jour` dans le récap), même avant la fin du cours. Ils ne comptent pas comme oubli tant que le cours n'est pas fini.
- Accueil d'IFC Campus : carte « Aujourd'hui · heure · cours · local » en tête, bouton « Faire l'appel » pleine largeur. Elle disparaît quand l'appel est fait.
- Présences > Mes listes : bloc « Aujourd'hui » en tête (« Appel fait » une fois enregistré).
- Sur téléphone, deux écrans : « Mes séances » (liste verticale), puis l'appel en plein écran (la barre d'onglets du bas disparaît). « ‹ Mes séances » en haut ; le bouton retour du téléphone fait la même chose, sans quitter Présences.
- Appel : « Tous présents » puis toucher les absents ; une ligne par étudiant (nom à gauche, Présent / Absent à droite, 48 px) ; la liste ne saute pas quand on touche.
- Bouton du bas, sous le pouce : « Encore N à indiquer » (amène au premier oublié), puis « Enregistrer · 14 présents, 1 absent », puis « Terminé ». Confirmation verte après l'enregistrement.
- Sans réseau : « Pas de réseau. Ta liste reste à l'écran », bouton « Réessayer d'enregistrer », message quand le réseau revient.
- Brouillon : si le téléphone recharge l'onglet, l'appel revient (« Appel repris là où tu l'avais laissé »). Gardé dans l'onglet seulement (sessionStorage), numéros GIPS et P / A, aucun nom ; effacé à l'enregistrement ou à l'abandon.
- L'écran reste allumé pendant l'appel quand le téléphone le permet ; petite vibration à chaque toucher (Android).
- Ordinateur : inchangé (séances à gauche, appel à droite, touches P et A).
- Archives : `..\_archives\2026-12-07_avant-mobile\` (fichiers du prof avant ce travail) et `..\..\_archives\2026-12-07_zip-1.2.0-avant-mobile\` (ZIP précédent, jamais installé).
- Corrigé pendant les tests : le message « Pas de réseau » s'effaçait aussitôt affiché.

## État au 12/12/2026 (IFC Campus 1.3.2)

- La `1.2.0` a été installée sur le site le 07/12 ; la **`1.3.2`** (`..\..\Donnees\exports\ifc-campus-1.3.2.zip`) est prête à la remplacer au feu vert du Directeur (retour arrière : `1.2.0`).
- Sécurité & fiabilité (`presences.php`, `presences.js`) : compte d'essai Direction (`ifce_essai`) bloqué en écriture (`403`) et affiché en lecture seule ; existence des 3 tables vérifiée avant `ifcp_schema` ; erreurs SQL `$wpdb` renvoyées en `500` ; clés distinctes rétrocompatibles en cas de séances simultanées (`cle_base|id`) ; brouillon `ifcp-brouillon` conservé par séance (aucun nom) + tickets de requête monotones ; `aria-live="polite"` déplacé de `.p-encodage` vers `#p-etat` (`tabindex="-1"` sur `.p-encodage`) ; calcul des jours robuste au changement d'heure (UTC).
- Finitions & vouvoiement (`presences-t.js`, `presences-t.css`, `presences.js`) : vouvoiement harmonisé partout, texte copié aux profs corrigé en « jusqu'au » (délai inclusif), double pastille `IFC` masquée dans le portail (`body.dans-portail`), `print-color-adjust: exact` sur `.i-hors` et `.i-etat`.
- Tests au vert (12/12/2026) : `wordpress-campus.cjs` 5/5 (dont REST compte d'essai `403`, séances simultanées, compteur du jour) et `presences-ecrans.cjs` 68/68.

## Points ouverts

- Mise en ligne de la `1.3.2` sur le site (remplace la `1.2.0` installée le 07/12) : au feu vert du Directeur.
- Téléphone : testé dans Edge en mode téléphone, pas encore sur un vrai iPhone ou Android. À essayer après l'installation, avec un prof.
- Installation de la `1.3.2` : un seul ZIP (`ifc-campus-1.3.2.zip`, remplace l'extension en place), vérifier que l'ancienne IFC Évaluations est désactivée, cocher les testeurs dans Réglages > IFC Campus. La page T: du secrétariat ne marchera qu'après la bascule de la copie.
- Cours annulés dans l'horaire : pas filtrés aujourd'hui. Proposé : les reprendre automatiquement si l'horaire note déjà les annulations.
- Postes du secrétariat : vérifier que la page T: joint le site (comme IFC Évaluations).
- Organisation de l'année : cocher « Listes présence » quand une UE est complète, plus tard si utile.
- Dans la copie de travail (file://), la page T: ne peut pas joindre le site : la garde bloque les envois. Normal jusqu'à la bascule.
