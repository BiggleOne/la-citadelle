<?php
// Scénario annuel complet dans un WordPress jetable. Identités fictives uniquement.
// Lancé par Donnees/tests/wordpress.cjs : ne pas exécuter sur le site réel.

// Remplace l’extension Horaire (connexion Microsoft) par une version factice.
@mkdir('/wordpress/wp-content/plugins/horaires-ifc/app', 0777, true);
@mkdir('/wordpress/wp-content/mu-plugins', 0777, true);
file_put_contents('/wordpress/wp-content/plugins/horaires-ifc/app/redirection.html', '<!doctype html>');
file_put_contents('/wordpress/wp-content/plugins/horaires-ifc/app/msal-browser.min.js', '');
file_put_contents('/wordpress/wp-content/mu-plugins/horaires-factice.php', '<?php
function hifc_reglages() { return ["tenant"=>"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","client"=>"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","groupe"=>"cccccccc-cccc-cccc-cccc-cccccccccccc"]; }
function hifc_verifier_jeton($jeton) { return false; }');
require '/wordpress/wp-load.php';

function ok($condition, $message) {
    if (!$condition) {
        throw new RuntimeException($message);
    }
}
function post($route, $data) {
    $request = new WP_REST_Request('POST', '/ifc-evaluations/v1/' . $route);
    $request->set_header('Content-Type', 'application/json');
    $request->set_body(json_encode($data));
    return rest_do_request($request);
}
function statut($reponse) {
    return $reponse->get_status() . ' ' . wp_json_encode($reponse->get_data());
}

ok(get_option('ifce_schema') === IFCE_SCHEMA, 'Les tables doivent être prêtes.');
$cle = str_repeat('ab', 32);
$cle_grilles = str_repeat('cd', 32);
update_option('ifce_cle_direction', ['empreinte'=>hash('sha256', $cle), 'auteur'=>1], false);
update_option('ifce_cle_publication_grilles', ['empreinte'=>hash('sha256', $cle_grilles), 'auteur'=>1], false);
$t = fn($action, $donnees = []) => post('direction-t', ['cle'=>$cle, 'action'=>$action] + $donnees);

// 1. Publication de l’année depuis T: : un cours partagé par un titulaire et son remplaçant, un étudiant sans prénom.
$organisation = ['format'=>'ifce-organisation/1', 'annee'=>'2026-2027', 'date'=>'2026-11-24',
    'enseignants'=>[
        ['id'=>'P1', 'nom'=>'Titulaire', 'prenom'=>'Essai', 'adresse'=>'p1@ecole.test'],
        ['id'=>'P2', 'nom'=>'Remplacant', 'prenom'=>'Essai', 'adresse'=>'p2@ecole.test'],
        ['id'=>'P3', 'nom'=>'Second', 'prenom'=>'Essai', 'adresse'=>''],
    ],
    'ordrePromotions'=>['AUXI4', 'TB1', 'pas un code'],
    'etudiants'=>[['id'=>'E1', 'nom'=>'Premier', 'prenom'=>'Essai'], ['id'=>'E2', 'nom'=>'Nomunique', 'prenom'=>'']],
    'groupes'=>[['id'=>'G1', 'classe'=>'TST', 'titre'=>'UE d’essai', 'section'=>'Section d’essai', 'dossier'=>'',
        'debut'=>'2026-09-01', 'fin'=>'2026-12-20', 'promotions'=>['TB1', 'AUXI4', 'texte libre trop long pour un code', 7],
        'cours'=>[
            ['id'=>'C1', 'nom'=>'Cours un', 'enseignants'=>['P1', 'P2'], 'remplacants'=>['P2'], 'periodes'=>20, 'autonomie'=>null],
            ['id'=>'C2', 'nom'=>'Cours deux', 'enseignants'=>['P3'], 'remplacants'=>[], 'periodes'=>10, 'autonomie'=>null],
        ],
        'inscrits'=>[
            ['id'=>'E1', 'statut'=>'DE', 'inscrit'=>'2026-09-01', 'sorti'=>null],
            ['id'=>'E2', 'statut'=>'DE', 'inscrit'=>'2026-09-01', 'sorti'=>null],
        ]]]];
$r = $t('publier-organisation', ['revision'=>0, 'gzip'=>base64_encode(gzencode(json_encode($organisation)))]);
ok($r->get_status() === 200, 'Publication de l’année : ' . statut($r));
ok(ifce_organisation()['groupes']['G1']['promotions'] === ['TB1', 'AUXI4'], 'Promotions GIPS : codes courts seulement.');
ok(ifce_organisation()['ordrePromotions'] === ['AUXI4', 'TB1'], 'Ordre des promotions de l’école conservé.');
ok(post('direction-t', ['cle'=>str_repeat('00', 32), 'action'=>'actualiser'])->get_status() === 403, 'Clé Direction erronée refusée.');

// 2. Grille de l’UE publiée depuis T:.
$grille = ['code'=>'GIPS-TST', 'titre'=>'UE d’essai', 'section'=>'Section d’essai', 'autonomie'=>0, 'introduction'=>'',
    'dossierPedagogique'=>'', 'codeGips'=>'TST',
    'cours'=>[['id'=>'C1', 'court'=>'Un', 'nom'=>'Cours un', 'periodes'=>20, 'autonomie'=>4], ['id'=>'C2', 'court'=>'Deux', 'nom'=>'Cours deux', 'periodes'=>10]],
    'acquis'=>[['id'=>'A1', 'titre'=>'Acquis un', 'texte'=>'Texte un', 'points'=>[]], ['id'=>'A2', 'titre'=>'Acquis deux', 'texte'=>'Texte deux', 'points'=>[]]],
    'criteres'=>[
        ['id'=>'K1', 'acquis'=>'A1', 'cours'=>'C1', 'texte'=>'Critère un', 'origine'=>'', 'requis'=>true, 'contributeurs'=>[]],
        ['id'=>'K2', 'acquis'=>'A2', 'cours'=>'C1', 'texte'=>'Critère deux', 'origine'=>'', 'requis'=>true, 'contributeurs'=>[]],
        ['id'=>'K3', 'acquis'=>'A2', 'cours'=>'C2', 'texte'=>'Critère trois', 'origine'=>'', 'requis'=>true, 'contributeurs'=>[]],
    ],
    'dimensions'=>['Clarté', 'Pertinence'], 'ponderations'=>[24, 26]];
// Pondération de la maîtrise : un total différent de 50 ou un nombre de poids incomplet est refusé.
ok(post('publier-grille', ['cle'=>$cle, 'grille'=>['code'=>'GIPS-FAUX', 'ponderations'=>[30, 30]] + $grille, 'attendue'=>0,
    'appliquer'=>false])->get_status() === 400, 'Pondérations dont le total n’est pas 50 refusées.');
ok(post('publier-grille', ['cle'=>$cle, 'grille'=>['code'=>'GIPS-FAUX', 'ponderations'=>[50]] + $grille, 'attendue'=>0,
    'appliquer'=>false])->get_status() === 400, 'Pondérations incomplètes refusées.');
$r = post('publier-grille', ['cle'=>$cle_grilles, 'grille'=>$grille, 'attendue'=>0, 'appliquer'=>true]);
ok($r->get_status() === 200 && $r->get_data()['appliquee'], 'Publication de la grille : ' . statut($r));
ok((ifce_grille_lire('GIPS-TST', 1)['ponderations'] ?? null) === [24, 26], 'La pondération de la maîtrise est gardée avec la grille.');
ok((ifce_grille_lire('GIPS-TST', 1)['cours'][0]['autonomie'] ?? null) === 4 && !isset(ifce_grille_lire('GIPS-TST', 1)['cours'][1]['autonomie']),
    'L’autonomie des cours est gardée avec la grille.');
ok(post('publier-grille', ['cle'=>$cle, 'grille'=>['code'=>'GIPS-FAUX', 'cours'=>[['id'=>'C1', 'court'=>'Un', 'nom'=>'Cours un', 'periodes'=>20, 'autonomie'=>-1]]] + $grille,
    'attendue'=>0, 'appliquer'=>false])->get_status() === 400, 'Autonomie négative refusée.');
// La page unique sur T: publie les grilles avec la clé Direction.
$autre = ['code'=>'GIPS-AUTRE', 'codeGips'=>'AUTRE'] + $grille;
$r = post('publier-grille', ['cle'=>$cle, 'grille'=>$autre, 'attendue'=>0, 'appliquer'=>false]);
ok($r->get_status() === 200 && $r->get_data()['version'] === 1, 'Grille publiée avec la clé Direction : ' . statut($r));
ok(post('publier-grille', ['cle'=>str_repeat('00', 32), 'grille'=>$autre, 'attendue'=>1, 'appliquer'=>false])->get_status() === 403,
    'Clé inconnue refusée pour les grilles.');

// 3. Comptes enseignants liés à Microsoft (factice) et sessions ouvertes.
$config = ifce_ms_configuration();
ok($config !== [], 'La connexion Microsoft factice doit être reconnue.');
$annuelle = ifce_organisation();
$uid = [];
$actives = [];
foreach (['P1', 'P2', 'P3'] as $i => $p) {
    $uid[$p] = ifce_compte_wordpress_gips($annuelle['enseignants'][$p], $config['tenant']);
    ok(is_int($uid[$p]), 'Compte enseignant ' . $p);
    $actives[sprintf('%08d-0000-0000-0000-000000000000', $i + 1)] = ['gips'=>$p, 'wp'=>$uid[$p]];
}
update_option('ifce_liaisons_' . strtolower($config['tenant']), ['actives'=>$actives, 'demandes'=>[]], false);
$oids = array_combine(array_column($actives, 'gips'), array_keys($actives));
function connecter($uid, $oid, $tenant) {
    wp_set_current_user($uid);
    $sessions = WP_Session_Tokens::get_instance($uid);
    $jeton = $sessions->create(time() + 3600);
    $session = $sessions->get($jeton);
    $session['ifce_entra'] = $tenant . ':' . $oid;
    $sessions->update($jeton, $session);
    $_COOKIE[LOGGED_IN_COOKIE] = wp_generate_auth_cookie($uid, time() + 3600, 'logged_in', $jeton);
}
$prof = function ($p) use ($uid, $oids, $config) {
    connecter($uid[$p], $oids[$p], $config['tenant']);
};
$fiche = function ($etudiant, $cours, $action, $revision, $notes, $points, $session = 1, $motivation = 'Motivation d’essai.') {
    return post('fiche', ['annee'=>'2026-2027', 'groupe'=>'G1', 'etudiant'=>$etudiant, 'cours'=>$cours, 'action'=>$action,
        'revision'=>$revision, 'versionGrille'=>1, 'session'=>$session, 'notes'=>$notes, 'points'=>$points, 'maitrise'=>[], 'motivation'=>$motivation]);
};
$decision_de = function ($etudiant, $session = 1) {
    ifce_selectionner_scope(['annee'=>'2026-2027', 'groupe'=>'G1']);
    return ifce_decision_actuelle($etudiant, $session);
};
$notes_c1 = ['K1'=>['etat'=>'A', 'observation'=>''], 'K2'=>['etat'=>'NA', 'observation'=>'Justification d’essai.']];

// 4. Titulaire et remplaçant encodent la même fiche, avec contrôle des révisions.
$prof('P1');
$r = $fiche('E1', 'C1', 'brouillon', 0, $notes_c1, [10, 10]);
ok($r->get_status() === 200, 'Le titulaire enregistre un brouillon : ' . statut($r));
$prof('P2');
$r = $fiche('E1', 'C1', 'brouillon', 1, $notes_c1, [12, 12]);
ok($r->get_status() === 200, 'Le remplaçant reprend la même fiche : ' . statut($r));
ok($fiche('E1', 'C1', 'brouillon', 1, $notes_c1, [12, 12])->get_status() === 409, 'Une révision périmée est refusée.');
ok($fiche('E1', 'C2', 'brouillon', 0, [], [1, 1])->get_status() === 403, 'Le remplaçant n’écrit pas dans un autre cours.');
ok($fiche('E1', 'C1', 'brouillon', 2, $notes_c1, [25, 5])->get_status() === 400, 'Les points dépassant la pondération (24) sont refusés.');
$prof('P1');
// Date de l’examen (08/12/2026) : une par cours et par session, obligatoire pour valider.
$examen = fn($cours, $session, $date) => post('fiche', ['annee'=>'2026-2027', 'groupe'=>'G1', 'cours'=>$cours, 'action'=>'examen',
    'session'=>$session, 'date'=>$date]);
$r = $fiche('E1', 'C1', 'valider', 2, $notes_c1, [20, 20]);
ok($r->get_status() === 409 && strpos($r->get_data()['message'], 'date de l’examen') !== false, 'Pas de validation sans date d’examen : ' . statut($r));
ok($examen('C1', 1, '2026-02-30')->get_status() === 400, 'Date d’examen impossible refusée.');
ok($examen('C2', 1, '2026-12-15')->get_status() === 403, 'Pas de date pour le cours d’un autre enseignant.');
$r = $examen('C1', 1, '2026-12-15');
ok($r->get_status() === 200 && $r->get_data()['date'] === '2026-12-15', 'Date de l’examen enregistrée : ' . statut($r));
$r = $fiche('E1', 'C1', 'valider', 2, $notes_c1, [20, 20]);
ok($r->get_status() === 200 && $r->get_data()['valide'], 'Le titulaire valide : ' . statut($r));
ok($fiche('E2', 'C1', 'brouillon', 0, ['K1'=>['etat'=>'A', 'observation'=>'Brouillon privé.']], [null, null])->get_status() === 200,
    'Brouillon pour l’étudiant sans prénom.');
// Décision automatique (08/12/2026) : un Non acquis exige la motivation de l’enseignant pour valider.
$r = $fiche('E2', 'C1', 'valider', 1, $notes_c1, [null, null], 1, '  ');
ok($r->get_status() === 400 && strpos($r->get_data()['message'], 'motivation de l’ajournement') !== false, 'Non acquis sans motivation refusé : ' . statut($r));
ok($decision_de('E1') === null, 'Pas de décision tant qu’un cours n’a pas validé.');
$prof('P3');
ok($examen('C2', 1, '2026-12-18')->get_status() === 200, 'P3 indique la date de son examen.');
ok($fiche('E1', 'C2', 'valider', 0, ['K3'=>['etat'=>'A', 'observation'=>'']], [15, 15])->get_status() === 200, 'Second cours validé.');
$d = $decision_de('E1');
ok(($d['decision'] ?? '') === 'ajourne' && $d['auto'] === true && $d['reprises'] === ['A2'] && $d['motivation'] === 'Motivation d’essai.'
    && $d['revision'] === 1, 'Ajournement enregistré de lui-même, motivé par l’enseignant : ' . wp_json_encode($d));
// Tant que la décision est automatique, l’enseignant corrige sa fiche : la décision tombe, puis revient à la validation.
$r = $fiche('E1', 'C2', 'modifier', 1, [], []);
ok($r->get_status() === 200 && !empty($r->get_data()['rouverte']), 'Décision automatique : l’enseignant rouvre sa fiche : ' . statut($r));
ok($decision_de('E1') === null, 'Fiche rouverte : la décision automatique est annulée.');
ok($fiche('E1', 'C2', 'valider', 2, ['K3'=>['etat'=>'A', 'observation'=>'']], [15, 15])->get_status() === 200, 'Second cours revalidé.');
ok(($decision_de('E1')['revision'] ?? 0) === 3 && $decision_de('E1')['auto'] === true, 'La décision automatique revient, avec une nouvelle révision.');

// 5. La page Conseil sur T: reçoit les fiches validées, et seulement l’état des brouillons.
wp_set_current_user(0);
$r = $t('conseil-groupe', ['annee'=>'2026-2027', 'groupe'=>'G1']);
ok($r->get_status() === 200, 'Chargement du groupe sur T: : ' . statut($r));
$groupe = json_decode(wp_json_encode($r->get_data()), true);
ok($groupe['dossiers']['E1']['s1']['fiches']['C1']['etat'] === 'valide'
    && $groupe['dossiers']['E1']['s1']['fiches']['C1']['notes']['K2']['etat'] === 'NA', 'Fiche validée transmise à T:.');
ok($groupe['dossiers']['E2']['s1']['fiches']['C1']['etat'] === 'brouillon'
    && $groupe['dossiers']['E2']['s1']['fiches']['C1']['notes'] === [], 'Le contenu d’un brouillon reste privé.');
ok(array_column($groupe['etudiants'], 'nom', 'id')['E2'] === 'Nomunique', 'Le nom seul s’affiche sans espace.');
ok(($groupe['datesExamen']['1'] ?? null) === ['C1'=>'2026-12-15', 'C2'=>'2026-12-18'], 'T: reçoit les dates des examens : ' . wp_json_encode($groupe['datesExamen'] ?? null));
ok(array_column($groupe['etudiants'], 'id') === ['E2', 'E1'], 'Étudiants par ordre alphabétique du nom de famille (Nomunique, puis Premier).');
ok(strpos($groupe['comptes'][0]['nom'], 'Remplacant') !== false, 'Les deux enseignants du cours sont listés.');

// 6. Décision de première session par la direction : elle remplace la décision automatique (révision 3).
$decision = ['annee'=>'2026-2027', 'groupe'=>'G1', 'etudiant'=>'E1', 'session'=>1, 'revision'=>3, 'decision'=>'ajourne',
    'motivation'=>'Acquis deux non maîtrisé.', 'dateConseil'=>'2026-12-22', 'reprises'=>['A2']];
ok($t('conseil-decider', ['motivation'=>''] + $decision)->get_status() === 400, 'Un ajournement doit être motivé.');
ok($t('conseil-decider', ['reprises'=>[]] + $decision)->get_status() === 400, 'Un ajournement précise les acquis à représenter.');
ok($t('conseil-decider', ['decision'=>'reussite', 'cote'=>40] + $decision)->get_status() === 400, 'Une réussite exige une cote d’au moins 50.');
// Règle de décision : pas de réussite avec un acquis non atteint ; pas de refus tant qu’une fiche n’est pas validée.
$r = $t('conseil-decider', ['decision'=>'reussite', 'cote'=>75] + $decision);
ok($r->get_status() === 400 && strpos($r->get_data()['message'], 'acquis n’est pas atteint') !== false, 'Réussite refusée avec un NA : ' . statut($r));
$r = $t('conseil-decider', ['etudiant'=>'E2', 'decision'=>'refus', 'revision'=>0] + $decision);
ok($r->get_status() === 400 && strpos($r->get_data()['message'], 'fiches doivent être validées') !== false, 'Refus refusé tant que les fiches ne sont pas validées : ' . statut($r));
$r = $t('conseil-decider', ['etudiant'=>'E2', 'revision'=>0] + $decision);
ok($r->get_status() === 400, 'Ajournement refusé sans acquis non atteint.');
$r = $t('conseil-decider', $decision);
ok($r->get_status() === 200 && $r->get_data()['revision'] === 4 && $r->get_data()['auto'] === false, 'Décision de la direction enregistrée : ' . statut($r));
ok($t('conseil-decider', $decision)->get_status() === 409, 'Une décision périmée est refusée.');

// 7. Après le Conseil, la fiche est verrouillée jusqu’à sa réouverture depuis T:.
$prof('P1');
ok($fiche('E1', 'C1', 'points', 3, [], [21, 21])->get_status() === 409, 'Fiche verrouillée après la décision.');
wp_set_current_user(0);
ok($t('conseil-rouvrir', ['annee'=>'2026-2027', 'groupe'=>'G1', 'etudiant'=>'E1', 'cours'=>'C1', 'session'=>1, 'revision'=>2])->get_status() === 409,
    'Réouverture sur une révision périmée refusée.');
$r = $t('conseil-rouvrir', ['annee'=>'2026-2027', 'groupe'=>'G1', 'etudiant'=>'E1', 'cours'=>'C1', 'session'=>1, 'revision'=>3]);
ok($r->get_status() === 200 && $r->get_data()['etat'] === 'rouverte', 'Fiche rouverte depuis T: : ' . statut($r));
$prof('P1');
ok($fiche('E1', 'C1', 'brouillon', 4, $notes_c1, [19, 19])->get_status() === 200, 'L’enseignant corrige la fiche rouverte.');
ok($fiche('E1', 'C1', 'valider', 5, $notes_c1, [19, 19])->get_status() === 200, 'L’enseignant valide de nouveau.');
ok($fiche('E1', 'C1', 'points', 6, [], [18, 18])->get_status() === 409, 'La fiche revalidée est de nouveau verrouillée.');
ok(ifce_fiche_actuelle('E1', 'C1')['revision'] === 6, 'Chaque étape garde sa révision.');

// 8. Seconde session : seuls les critères des acquis repris s’enregistrent.
ok($fiche('E2', 'C1', 'brouillon', 0, [], [null, null], 2)->get_status() === 409, 'Pas de seconde session sans ajournement.');
ok($examen('C1', 2, '2027-01-20')->get_status() === 200, 'Date de l’examen de seconde session.');
$r = $fiche('E1', 'C1', 'valider', 0, ['K1'=>['etat'=>'NA', 'observation'=>'Ignoré.'], 'K2'=>['etat'=>'A', 'observation'=>'']], [22, 22], 2);
ok($r->get_status() === 200, 'Fiche de seconde session validée : ' . statut($r));
$s2 = json_decode(wp_json_encode($r->get_data()), true);
ok(isset($s2['notes']['K2']) && !isset($s2['notes']['K1']), 'Un acquis maîtrisé en première session n’est pas réévalué.');
ok(ifce_fiche_actuelle('E1', 'C1', 1)['notes']->K1['etat'] === 'A', 'La première session reste intacte.');

// 9. Décision de seconde session et historique : le second cours valide aussi sa seconde session (acquis A2 repris).
$prof('P3');
ok($examen('C2', 2, '2027-01-22')->get_status() === 200, 'P3 date sa seconde session.');
ok($fiche('E1', 'C2', 'valider', 0, ['K3'=>['etat'=>'A', 'observation'=>'']], [20, 20], 2)->get_status() === 200, 'Seconde session du second cours validée.');
// Réussite automatique : cote = 50 + maîtrise pondérée (poids C1 = 20 + 4, C2 = 10) : 2 × (22 × 24 + 20 × 10) / 34 = 42,82.
$d = $decision_de('E1', 2);
ok(($d['decision'] ?? '') === 'reussite' && $d['auto'] === true && $d['cote'] === 92.82, 'Réussite de seconde session enregistrée d’elle-même : ' . wp_json_encode($d));
wp_set_current_user(0);
ok($t('conseil-decider', ['session'=>2] + $decision)->get_status() === 400, 'Pas d’ajournement en seconde session.');
$r = $t('conseil-decider', ['session'=>2, 'decision'=>'reussite', 'cote'=>71.5, 'motivation'=>'', 'revision'=>1] + $decision);
ok($r->get_status() === 200 && $r->get_data()['cote'] === 71.5, 'La direction modifie la cote en seconde session : ' . statut($r));
global $wpdb;
ok((int) $wpdb->get_var('SELECT COUNT(*) FROM ' . ifce_table('decisions')) === 6, 'Les décisions sont historisées (automatiques, annulation, direction).');

// 9 bis. Onglet Suivi de la page sur T: : avancement de tous les groupes, sans contenu de fiche.
$r = $t('suivi', ['annee'=>'2026-2027']);
ok($r->get_status() === 200, 'Suivi de l’année : ' . statut($r));
$suivi = json_decode(wp_json_encode($r->get_data()), true)['groupes'][0];
ok($suivi['id'] === 'G1' && $suivi['attendues'] === 4 && $suivi['valides'] === 2 && $suivi['brouillons'] === 1
    && $suivi['decisions'] === 1 && $suivi['grille'] === true && !isset($suivi['fiches']), 'Chiffres du suivi : ' . wp_json_encode($suivi));
ok($t('suivi', ['annee'=>'2030-2031'])->get_status() === 404, 'Une année non publiée est signalée.');

// 9 ter. Saisie de la direction depuis T: : brouillons repris, tout cours de la grille, fiche marquée.
$r = $t('saisie-groupe', ['annee'=>'2026-2027', 'groupe'=>'G1']);
ok($r->get_status() === 200, 'Groupe chargé pour la saisie : ' . statut($r));
$sg = json_decode(wp_json_encode($r->get_data()), true);
ok(($sg['dossiers']['E2']['s1']['fiches']['C1']['notes']['K1']['observation'] ?? '') === 'Brouillon privé.' && $sg['anneeActive'] === true,
    'La saisie de la direction reprend les brouillons.');
$saisie = fn($donnees) => $t('saisie-fiche', $donnees + ['annee'=>'2026-2027', 'groupe'=>'G1', 'etudiant'=>'E2', 'cours'=>'C2',
    'session'=>1, 'revision'=>0, 'versionGrille'=>1, 'notes'=>['K3'=>['etat'=>'A', 'observation'=>'']], 'points'=>[10, 10], 'maitrise'=>[]]);
ok($saisie(['saisie'=>'valider', 'revision'=>3])->get_status() === 409, 'Révision périmée refusée pour la direction.');
ok($saisie(['saisie'=>'valider', 'cours'=>'XX'])->get_status() === 404, 'Cours hors grille refusé.');
ok($saisie(['saisie'=>'valider', 'notes'=>['K3'=>['etat'=>'NA', 'observation'=>'']]])->get_status() === 400, 'NA sans justification refusé.');
$r = $saisie(['saisie'=>'valider']);
ok($r->get_status() === 200 && $r->get_data()['valide'] && !empty($r->get_data()['parDirection']), 'Fiche validée par la direction : ' . statut($r));
ok((int) $wpdb->get_var("SELECT auteur FROM " . ifce_table('fiches') . " WHERE etudiant = 'E2' AND cours = 'C2' ORDER BY revision DESC LIMIT 1") === 1,
    'La fiche garde le compte de la clé Direction comme auteur.');
ok(post('direction-t', ['cle'=>str_repeat('00', 32), 'action'=>'saisie-fiche'])->get_status() === 403, 'Saisie refusée sans la clé Direction.');

// 9 quater. L’enseignant rouvre lui-même sa fiche validée, jusqu’à la clôture de l’encodage par la direction.
$prof('P3');
$r = $fiche('E2', 'C2', 'modifier', 1, [], []);
ok($r->get_status() === 200 && !$r->get_data()['valide'] && !empty($r->get_data()['rouverte']), 'L’enseignant rouvre sa fiche : ' . statut($r));
ok($fiche('E2', 'C2', 'modifier', 2, [], [])->get_status() === 409, 'Une fiche non validée ne se rouvre pas.');
ok($fiche('E2', 'C2', 'valider', 2, ['K3'=>['etat'=>'A', 'observation'=>'']], [11, 11])->get_status() === 200, 'Fiche corrigée et revalidée.');
wp_set_current_user(0);
$r = $t('encodage-clore', ['annee'=>'2026-2027', 'groupe'=>'G1', 'clos'=>true]);
ok($r->get_status() === 200 && $r->get_data()['encodageClos'], 'Encodage du groupe clôturé : ' . statut($r));
$prof('P3');
ok($fiche('E2', 'C2', 'modifier', 3, [], [])->get_status() === 409, 'Après la clôture, l’enseignant ne modifie plus.');
ok($examen('C2', 1, '2026-12-19')->get_status() === 409, 'Après la clôture, la date de l’examen ne change plus.');
wp_set_current_user(0);
ok($t('saisie-fiche', ['annee'=>'2026-2027', 'groupe'=>'G1', 'etudiant'=>'E2', 'cours'=>'C2', 'saisie'=>'modifier', 'session'=>1,
    'revision'=>3, 'versionGrille'=>1, 'notes'=>[], 'points'=>[], 'maitrise'=>[]])->get_status() === 200, 'La direction peut encore rouvrir depuis T:.');
ok($t('encodage-clore', ['annee'=>'2026-2027', 'groupe'=>'G1', 'clos'=>false])->get_data()['encodageClos'] === null, 'Encodage rouvert.');

// 10. Vue enseignant : décision résumée, seconde session, avancement de ses groupes.
$prof('P1');
ifce_selectionner_scope(['annee'=>'2026-2027', 'groupe'=>'G1']);
$vue = json_decode(wp_json_encode(ifce_donnees_ecran()), true);
ok(!isset($vue['dossiers']['E1']['decision']['motivation']) && $vue['dossiers']['E1']['decision']['decision'] === 'ajourne'
    && $vue['dossiers']['E1']['decision']['auto'] === false, 'L’enseignant reçoit la décision sans la motivation, et sait qu’elle vient de la direction.');
ok($vue['dossiers']['E1']['session2']['reprises'] === ['A2'], 'La seconde session indique les acquis repris.');
ok(($vue['datesExamen']['2']['C1'] ?? '') === '2027-01-20', 'L’enseignant reçoit les dates des examens.');
$navigation = ifce_navigation_groupes();
ok($navigation['groupes'][0]['avancement'] === ['valides'=>1, 'attendues'=>2], 'Avancement du groupe : '
    . wp_json_encode($navigation['groupes'][0]['avancement'] ?? null));

// 10 ter. Signature de l’enseignant : seulement quand toutes ses fiches sont validées ; elle tombe si une fiche change.
// Image d’essai : PNG transparent de 60 × 30 construit à la main (pas besoin de GD).
function png_essai($l = 60, $h = 30) {
    $morceau = fn($type, $donnees) => pack('N', strlen($donnees)) . $type . $donnees . pack('N', crc32($type . $donnees));
    $lignes = str_repeat("\0" . str_repeat("\0\0\0\0", $l), $h);
    return 'data:image/png;base64,' . base64_encode("\x89PNG\r\n\x1a\n" . $morceau('IHDR', pack('NNCCCCC', $l, $h, 8, 6, 0, 0, 0))
        . $morceau('IDAT', gzcompress($lignes)) . $morceau('IEND', ''));
}
$signer = fn($donnees) => post('signature', $donnees + ['annee'=>'2026-2027', 'groupe'=>'G1', 'session'=>1, 'confirme'=>true]);
$prof('P3');
$r = $signer(['image'=>png_essai()]);
ok($r->get_status() === 409 && strpos($r->get_data()['message'], '1 fiche') !== false, 'Pas de signature tant qu’une fiche reste à valider : ' . statut($r));
ok($fiche('E2', 'C2', 'valider', 4, ['K3'=>['etat'=>'A', 'observation'=>'']], [12, 12])->get_status() === 200, 'Dernière fiche de P3 validée.');
ok($signer(['image'=>png_essai(), 'confirme'=>false])->get_status() === 400, 'Signature sans confirmation refusée.');
ok($signer(['image'=>'data:image/png;base64,' . base64_encode('pas une image')])->get_status() === 400, 'Image invalide refusée.');
ok($signer(['image'=>png_essai(10, 5)])->get_status() === 400, 'Image trop petite refusée.');
ok($signer(['reprendre'=>true])->get_status() === 400, 'Rien à reprendre avant la première signature.');
$r = $signer(['image'=>png_essai()]);
ok($r->get_status() === 200 && $r->get_data()['etat']['signee']['valide'] === true, 'P3 signe ses fiches : ' . statut($r));
ifce_selectionner_scope(['annee'=>'2026-2027', 'groupe'=>'G1']);
$vue_p3 = json_decode(wp_json_encode(ifce_donnees_ecran()), true);
ok($vue_p3['signature']['sessions'][1]['signee']['valide'] === true && str_starts_with($vue_p3['signature']['derniere'], 'data:image/png'),
    'L’écran de P3 reçoit sa signature et l’image à reprendre.');
$ligne = $wpdb->get_row('SELECT * FROM ' . ifce_table('signatures') . ' ORDER BY id DESC LIMIT 1', ARRAY_A);
ok($ligne['enseignant'] === 'P3' && (int) $ligne['auteur'] === $uid['P3'] && json_decode($ligne['contenu'], true)['empreinte'] == ['C2'=>['E1'=>3, 'E2'=>5]],
    'La signature garde l’enseignant, son compte et les révisions signées : ' . $ligne['contenu']);
ok($fiche('E2', 'C2', 'modifier', 5, [], [])->get_status() === 200 && $fiche('E2', 'C2', 'valider', 6, ['K3'=>['etat'=>'A', 'observation'=>'']], [13, 13])->get_status() === 200,
    'P3 corrige une fiche après avoir signé.');
ifce_selectionner_scope(['annee'=>'2026-2027', 'groupe'=>'G1']);
ok(ifce_signature_etat('P3', 1)['signee']['valide'] === false, 'Après une correction, la signature est à refaire.');
$r = $signer(['reprendre'=>true]);
ok($r->get_status() === 200 && $r->get_data()['etat']['signee']['valide'] === true, 'P3 reprend sa signature d’un clic : ' . statut($r));
$r = $signer(['reprendre'=>true, 'session'=>2]);
ok($r->get_status() === 200 && $r->get_data()['etat']['attendues'] === 1, 'Seconde session : seule la fiche de l’étudiant ajourné est signée : ' . statut($r));
$prof('P1');
ok($signer(['image'=>png_essai()])->get_status() === 409, 'P1 a encore un brouillon : pas de signature.');
ifce_selectionner_scope(['annee'=>'2026-2027', 'groupe'=>'G1']);
ok(json_decode(wp_json_encode(ifce_donnees_ecran()), true)['signature']['derniere'] === null, 'P1 n’a pas de signature à reprendre (pas celle de P3).');
wp_set_current_user(1);
ok($signer(['image'=>png_essai()])->get_status() >= 401, 'La direction ne signe pas à la place d’un enseignant.');
ifce_selectionner_scope(['annee'=>'2026-2027', 'groupe'=>'G1', 'enseignant'=>'P3']);
$vue_dir = json_decode(wp_json_encode(ifce_donnees_ecran()), true);
ok(isset($vue_dir['signature']['sessions']) && $vue_dir['signature']['derniere'] === null, 'Vue professeur de la direction : état seulement, sans l’image.');
ok((int) $wpdb->get_var('SELECT COUNT(*) FROM ' . ifce_table('signatures')) === 3, 'Chaque signature est gardée.');
// Étape 2 : signatures pour les feuilles imprimées, que seule la direction imprime. L’enseignant et la vue professeur n’en reçoivent pas ;
// Direction en ligne et T: (Suivi et Conseil) reçoivent celles de tous les enseignants du groupe, images comprises, avec les révisions couvertes.
ok($vue_p3['signatures'] === null && $vue_dir['signatures'] === null, 'Ni l’enseignant ni la vue professeur ne reçoivent les signatures des feuilles.');
ifce_selectionner_scope(['annee'=>'2026-2027', 'groupe'=>'G1']);
$vue_direction = json_decode(wp_json_encode(ifce_donnees_ecran()), true);
ok(str_starts_with($vue_direction['signatures']['sessions']['1']['P3']['image'] ?? '', 'data:image/png'), 'Direction en ligne : signatures du groupe avec les images.');
wp_set_current_user(0);
$cg = json_decode(wp_json_encode($t('conseil-groupe', ['annee'=>'2026-2027', 'groupe'=>'G1'])->get_data()), true);
$sig_t = $cg['signatures'] ?? [];
ok(in_array('P3', array_column($sig_t['enseignants'] ?? [], 'id'), true) && in_array('P1', array_column($sig_t['enseignants'], 'id'), true),
    'T: reçoit tous les enseignants du groupe : ' . wp_json_encode(array_column($sig_t['enseignants'] ?? [], 'id')));
ok(str_starts_with($sig_t['sessions']['1']['P3']['image'] ?? '', 'data:image/png') && !isset($sig_t['sessions']['1']['P1']),
    'T: reçoit l’image de P3 ; P1 n’a pas signé.');
ok(($sig_t['sessions']['1']['P3']['empreinte']['C2']['E2'] ?? null) === $cg['dossiers']['E2']['s1']['fiches']['C2']['revision'],
    'La signature reprise couvre la révision actuelle de la fiche E2 · C2.');
ok(isset($sig_t['sessions']['2']['P3']), 'La signature de seconde session part aussi vers T:.');

// 10 sexies. Décision automatique de E2 (08/12/2026) : réussite avec la cote calculée, puis ajournement après correction ;
// une fois la seconde session commencée, la première ne se modifie plus sans la direction.
$prof('P1');
$rev = ifce_fiche_actuelle('E2', 'C1')['revision'];
ok($fiche('E2', 'C1', 'valider', $rev, ['K1'=>['etat'=>'A', 'observation'=>''], 'K2'=>['etat'=>'A', 'observation'=>'']], [20, 20])->get_status() === 200,
    'P1 valide E2 tout en Acquis.');
$d = $decision_de('E2');
ok(($d['decision'] ?? '') === 'reussite' && $d['auto'] === true && $d['cote'] === 85.88 && $d['motivation'] === '',
    'Réussite enregistrée d’elle-même, cote 50 + 2 × (20 × 24 + 13 × 10) / 34 : ' . wp_json_encode($d));
ok(($t('suivi', ['annee'=>'2026-2027'])->get_data()['groupes'][0]['decisions'] ?? 0) === 2, 'Le suivi compte la décision automatique.');
$prof('P1');
ok($fiche('E2', 'C1', 'modifier', $rev + 1, [], [])->get_status() === 200, 'P1 rouvre sa fiche malgré la décision automatique.');
ok($decision_de('E2') === null && ($t('suivi', ['annee'=>'2026-2027'])->get_data()['groupes'][0]['decisions'] ?? 0) === 1,
    'Décision annulée, et plus comptée dans le suivi.');
$prof('P1');
ok($fiche('E2', 'C1', 'valider', $rev + 2, $notes_c1, [null, null], 1, "Ligne un.\nLigne deux.")->get_status() === 200, 'P1 corrige : K2 non acquis, motivé.');
$d = $decision_de('E2');
ok(($d['decision'] ?? '') === 'ajourne' && $d['reprises'] === ['A2'] && $d['motivation'] === "Ligne un.\nLigne deux." && $d['cote'] === null,
    'Ajournement automatique avec la motivation de P1 : ' . wp_json_encode($d));
$prof('P3');
ok($fiche('E2', 'C2', 'brouillon', 0, ['K3'=>['etat'=>'A', 'observation'=>'']], [null, null], 2)->get_status() === 200, 'P3 commence la seconde session de E2.');
$prof('P1');
$r = $fiche('E2', 'C1', 'modifier', $rev + 3, [], []);
ok($r->get_status() === 409 && strpos($r->get_data()['message'], 'seconde session') !== false, 'Seconde session commencée : la première ne bouge plus : ' . statut($r));

// 10 bis. Compte d’essai de la direction : connexion Microsoft comme P1, lecture seule, arrêt.
wp_set_current_user(0);
ok($t('essai', ['adresse'=>'pas-une-adresse', 'enseignant'=>'P1'])->get_status() === 400, 'Adresse d’essai invalide refusée.');
ok($t('essai', ['adresse'=>'essai.direction@example.test', 'enseignant'=>'INCONNU'])->get_status() === 400, 'Professeur inconnu refusé.');
ok($t('essai', ['adresse'=>'p1@ecole.test', 'enseignant'=>'P2'])->get_status() === 409, 'L’adresse d’un professeur relié est refusée.');
$r = $t('essai', ['adresse'=>'Essai.Direction@example.test', 'enseignant'=>'P1']);
ok($r->get_status() === 200 && $r->get_data()['essai']['enseignant'] === 'P1' && $r->get_data()['essai']['adresse'] === 'essai.direction@example.test',
    'Compte d’essai activé : ' . statut($r));
ok($t('actualiser', [])->get_data()['essai']['enseignant'] === 'P1', 'L’état du compte d’essai remonte sur T:.');
$oid_essai = '99999999-0000-0000-0000-000000000000';
ok(ifce_essai_connexion(['oid'=>$oid_essai, 'preferred_username'=>'autre@example.test'], $config) === 0, 'Une autre adresse n’ouvre pas le compte d’essai.');
$uid_essai = ifce_essai_connexion(['oid'=>$oid_essai, 'preferred_username'=>'essai.direction@example.test'], $config);
ok($uid_essai > 0 && !user_can($uid_essai, 'manage_options'), 'Compte WordPress d’essai créé, sans droit d’administration.');
ok(ifce_essai_connexion(['oid'=>$oid_essai, 'email'=>'essai.direction@example.test'], $config) === $uid_essai, 'Le même compte est réutilisé.');
connecter($uid_essai, $oid_essai, $config['tenant']);
ok(ifce_essai_session() === '' && !ifce_ms_session_valide(), 'Sans l’empreinte d’essai, la session n’ouvre rien.');
$sessions_essai = WP_Session_Tokens::get_instance($uid_essai);
$jeton_essai = wp_parse_auth_cookie($_COOKIE[LOGGED_IN_COOKIE], 'logged_in')['token'];
$s = $sessions_essai->get($jeton_essai);
$s['ifce_essai'] = ifce_essai_empreinte(ifce_essai());
$sessions_essai->update($jeton_essai, $s);
ok(ifce_essai_session() === 'P1' && ifce_ms_session_valide() && ifce_gips_utilisateur() === 'P1', 'La session d’essai voit comme P1.');
ifce_selectionner_scope(['annee'=>'2026-2027', 'groupe'=>'G1']);
ok(ifce_acces() && ifce_cours_autorises() === array_column(ifce_cours_gips(ifce_scope()['groupe'], 'P1'), 'id'), 'Mêmes cours que P1.');
ok((ifce_navigation_groupes()['essai']['enseignant'] ?? '') === 'P1', 'Le bandeau d’essai est transmis.');
$r = $fiche('E2', 'C1', 'brouillon', ifce_fiche_actuelle('E2', 'C1')['revision'], [], [null, null]);
ok($r->get_status() === 403, 'Le compte d’essai n’enregistre rien : ' . statut($r));
ok($signer(['image'=>png_essai()])->get_status() === 403, 'Le compte d’essai ne signe pas.');
wp_set_current_user(0);
ok($t('essai', ['arreter'=>true])->get_data()['essai'] === null, 'Compte d’essai arrêté.');
connecter($uid_essai, $oid_essai, $config['tenant']);
ok(ifce_essai_session() === '' && !ifce_ms_session_valide(), 'Après l’arrêt, la session d’essai ne vaut plus rien.');
wp_set_current_user(0);

// 10 quater. Nouvelle version installée sans passage par l’administration : T: reçoit un message clair, puis le site
// met ses tables à jour tout seul à la requête suivante (cas du 07/12/2026 : « La gestion depuis T: est indisponible »).
update_option('ifce_schema', '4', false);
delete_transient('ifce_migration_essai');
$r = $t('actualiser', []);
ok($r->get_status() === 503 && strpos($r->get_data()['message'], 'termine l’installation') !== false, 'Message clair tant que les tables attendent : ' . statut($r));
wp_set_current_user(0);
do_action('init');
ok(get_option('ifce_schema') === IFCE_SCHEMA && !get_option('ifce_migration_erreur'), 'Tables mises à jour à la première requête, sans administrateur.');
ok($t('actualiser', [])->get_status() === 200, 'T: fonctionne de nouveau.');

// 10 quinquies. Adresses autorisées par la direction (07/12/2026) : plus de demande à valider ; une adresse inscrite sur T:
// ouvre l’accès dès la connexion, une autre est refusée et signalée. P3 perd sa liaison pour rejouer une première connexion.
wp_set_current_user(0);
$cle_liaisons = 'ifce_liaisons_' . strtolower($config['tenant']);
$liaisons_test = get_option($cle_liaisons);
$liaisons_test['actives'] = array_filter($liaisons_test['actives'], static fn($l) => $l['gips'] !== 'P3');
update_option($cle_liaisons, $liaisons_test, false);
$oid_p3 = '33333333-0000-0000-0000-000000000000';
$r = ifce_demande_connexion(['oid'=>$oid_p3, 'preferred_username'=>'P3.Microsoft@ecole.test', 'name'=>'Essai Second'], $config, ifce_organisation());
ok(is_wp_error($r) && strpos($r->get_error_message(), 'pas encore autorisée') !== false, 'Adresse inconnue : connexion refusée.');
ok(empty(get_option($cle_liaisons)['demandes']), 'Aucune demande à valider n’est créée.');
$comptes = $t('actualiser', [])->get_data()['comptes'];
ok(($comptes['refus'][0]['adresse'] ?? '') === 'p3.microsoft@ecole.test' && $comptes['refus'][0]['nom'] === 'Essai Second', 'Connexion refusée signalée sur T:.');
ok($t('autorisations', ['adresses'=>['P3'=>'pas une adresse']])->get_status() === 400, 'Adresse invalide refusée.');
ok($t('autorisations', ['adresses'=>['P1'=>'meme@ecole.test', 'P3'=>'MEME@ecole.test']])->get_status() === 400, 'Même adresse pour deux enseignants refusée.');
ok($t('autorisations', ['adresses'=>['P9'=>'p9@ecole.test']])->get_status() === 409, 'Enseignant absent de l’année refusé.');
$r = $t('autorisations', ['adresses'=>['P1'=>'p1@ecole.test', 'P3'=>'p3.microsoft@ecole.test', 'P2'=>'']]);
ok($r->get_status() === 200 && $r->get_data()['autorisees'] === 2 && $r->get_data()['comptes']['refus'] === [], 'Adresses enregistrées depuis T: : ' . statut($r));
$r = ifce_demande_connexion(['oid'=>$oid_p3, 'email'=>'p3.microsoft@ecole.test'], $config, ifce_organisation());
ok($r === $uid['P3'], 'Adresse autorisée : P3 entre dès sa connexion, avec son compte habituel.');
ok(ifce_demande_connexion(['oid'=>$oid_p3], $config, ifce_organisation()) === $uid['P3'], 'Connexion suivante : reconnu par son identifiant Microsoft.');
$r = ifce_demande_connexion(['oid'=>'44444444-0000-0000-0000-000000000000', 'preferred_username'=>'p1@ecole.test'], $config, ifce_organisation());
ok(is_wp_error($r) && strpos($r->get_error_message(), 'déjà reliée') !== false, 'Une fiche déjà reliée ne s’ouvre pas à un second compte Microsoft.');
ok(in_array('P3', $t('actualiser', [])->get_data()['comptes']['relies'], true), 'T: voit P3 relié.');
ok($t('autorisations', ['adresses'=>[]])->get_status() === 200 && ifce_demande_connexion(['oid'=>$oid_p3], $config, ifce_organisation()) === $uid['P3'],
    'Retirer l’adresse ne coupe pas une liaison déjà faite.');

// 11. Une réactivation conserve tout.
ifce_install();
ok(ifce_fiche_actuelle('E1', 'C1')['revision'] === 6 && (int) $wpdb->get_var('SELECT COUNT(*) FROM ' . ifce_table('decisions')) === 9,
    'Réactiver conserve fiches et décisions.');

file_put_contents('/kontrole/conseil-ok.txt', 'Année publiée, grilles avec la clé Direction, suivi de l’année, saisie de la direction, titulaire et remplaçant, brouillons privés, décision, verrou, réouverture, seconde session, historique, signatures des enseignants, compte d’essai en lecture seule et conservation vérifiés.');
