<?php
defined('ABSPATH') || exit;

function ifce_direction(): bool {
    return current_user_can('manage_options');
}

function ifce_secure(): bool {
    return is_ssl() || in_array(wp_parse_url(home_url(), PHP_URL_HOST), ['127.0.0.1', 'localhost', '::1'], true);
}

function ifce_attributions(): array {
    if (ifce_scope()) {
        $config = ifce_ms_configuration();
        $comptes = $config ? array_column(ifce_liaisons($config['tenant'])['actives'], 'wp', 'gips') : [];
        $map = [];
        foreach (ifce_scope()['groupe']['cours'] ?? [] as $code => $c) {
            // Un compte par cours pour la désignation du responsable : le titulaire d’abord, sinon le remplaçant.
            $remplacants = $c['remplacants'] ?? [];
            $ordre = array_merge(array_diff($c['enseignants'], $remplacants), $remplacants);
            foreach ($ordre as $gips) {
                if (!empty($comptes[$gips])) {
                    $map[$code] = (int) $comptes[$gips];
                    break;
                }
            }
        }
        return $map;
    }
    $lot = ifce_pilote_gips();
    if (!$lot) {
        $valeurs = get_option('ifce_professeurs', []);
        return is_array($valeurs) ? $valeurs : [];
    }
    $comptes = ifce_comptes_gips();
    $map = [];
    foreach ($lot['enseignants'] as $code => $p) {
        $wp_id = (int) ($comptes[$p['id']] ?? 0);
        if ($wp_id > 0 && get_userdata($wp_id) && is_user_member_of_blog($wp_id) && !user_can($wp_id, 'manage_options')) {
            $map[$code] = $wp_id;
        }
    }
    return $map;
}

function ifce_cours_autorises(): array {
    if (!is_user_logged_in() || ifce_direction()) {
        return [];
    }
    if (ifce_scope()) {
        $groupe = ifce_scope()['groupe'];
        $prof = ifce_enseignant_du_scope();
        return $groupe && $prof !== '' ? array_column(ifce_cours_gips($groupe, $prof), 'id') : [];
    }
    $me = get_current_user_id();
    return array_keys(array_filter(ifce_attributions(), static fn($id) => (int) $id === $me));
}

function ifce_acces(): bool {
    return ifce_secure() && is_user_logged_in() && get_option('ifce_schema') === IFCE_SCHEMA
        && (ifce_direction() || (ifce_cours_autorises() !== [] && ifce_ms_session_valide()));
}

function ifce_routes(): void {
    register_rest_route('ifc-evaluations/v1', '/direction-t', [
        'methods'=>'POST',
        'permission_callback'=>static function (WP_REST_Request $request) {
            $autorisation = ifce_direction_lot($request);
            return is_wp_error($autorisation) ? $autorisation : true;
        },
        'callback'=>'ifce_direction_action',
    ]);
    register_rest_route('ifc-evaluations/v1', '/publier-grille', [
        'methods' => 'POST',
        'permission_callback' => static function (WP_REST_Request $request) {
            $autorisation = ifce_grilles_lot($request);
            return is_wp_error($autorisation) ? $autorisation : true;
        },
        'callback' => 'ifce_grilles_publier'
    ]);
    register_rest_route('ifc-evaluations/v1', '/fiche', [
        'methods' => 'POST',
        'permission_callback' => static fn(WP_REST_Request $r) => ifce_acces_requete($r) && !ifce_direction() && ifce_cours_autorises() !== [],
        'callback' => 'ifce_enregistrer_evaluation'
    ]);
    register_rest_route('ifc-evaluations/v1', '/signature', [
        'methods' => 'POST',
        'permission_callback' => static fn(WP_REST_Request $r) => ifce_acces_requete($r) && !ifce_direction() && ifce_cours_autorises() !== [],
        'callback' => 'ifce_enregistrer_signature'
    ]);
    register_rest_route('ifc-evaluations/v1', '/coordination', [
        'methods' => 'POST',
        'permission_callback' => static fn(WP_REST_Request $r) => ifce_acces_requete($r) && ifce_direction() && ifce_enseignant_du_scope() === '',
        'callback' => 'ifce_enregistrer_responsable'
    ]);
}

function ifce_acces_requete(WP_REST_Request $request): bool {
    $choix = $request->get_json_params() ?: [];
    ifce_selectionner_scope($choix);
    $scope = ifce_scope();
    return (!$scope || (!empty($scope['groupe']) && ($choix['groupe'] ?? '') === $scope['groupe']['id']
        && ($choix['annee'] ?? '') === $scope['annee'] && $scope['annee'] === get_option('ifce_annee_active', ''))) && ifce_acces();
}

function ifce_erreur(string $message, int $status = 400): WP_Error {
    return new WP_Error('ifce_action_refusee', $message, ['status' => $status]);
}

function ifce_reponse(array $data): WP_REST_Response {
    $response = new WP_REST_Response($data);
    $response->header('Cache-Control', 'private, no-store');
    return $response;
}

function ifce_enregistrer_responsable(WP_REST_Request $request) {
    $data = $request->get_json_params();
    $cours = $data['cours'] ?? '';
    $attendu = $data['revision'] ?? null;
    $map = ifce_attributions();
    if (!is_string($cours) || empty($map[$cours]) || !get_userdata((int) $map[$cours])) {
        return ifce_erreur('Choisissez un enseignant attribué à l’UE.');
    }
    $revision = ifce_coordination_actuelle()['revision'];
    if ($attendu !== $revision) {
        return ifce_erreur('Le responsable a changé. Rechargez la page avant de recommencer.', 409);
    }
    if (!ifce_inscrire_coordination($cours, (int) $map[$cours], $revision + 1)) {
        return ifce_erreur('Le responsable n’a pas été enregistré. Rechargez la page.', 409);
    }
    return ifce_reponse(['revision' => $revision + 1]);
}

function ifce_enregistrer_evaluation(WP_REST_Request $request) {
    $data = $request->get_json_params();
    $data = is_array($data) ? $data : [];
    $cours = $data['cours'] ?? '';
    if (ifce_essai_session() !== '') {
        return ifce_erreur('Compte d’essai : consultation seulement, rien n’est enregistré.', 403);
    }
    if (!is_string($cours) || !in_array($cours, ifce_cours_autorises(), true)) {
        return ifce_erreur('Ce cours ne vous est pas attribué.', 403);
    }
    if (ifce_scope() && !(ifce_scope()['groupe']['cours'][$cours]['enseignants'] ?? [])) {
        return ifce_erreur('Aucun enseignant n’est attribué à ce cours dans GIPS.', 409);
    }
    return ifce_sauver_fiche($data, false);
}

// Date de l’examen (directeur, 08/12/2026) : une par cours et par session pour le groupe, saisie par l’enseignant
// (ou par la direction depuis T:). Obligatoire pour valider une fiche ; elle date la grille individuelle.
// Option ifce_dates_examen : {groupe du site : {session : {cours : {date, auteur, le}}}}.
function ifce_dates_examen(): array {
    $toutes = get_option('ifce_dates_examen', []);
    $groupe = is_array($toutes) ? ($toutes[ifce_cle_groupe()] ?? []) : [];
    return is_array($groupe) ? $groupe : [];
}

function ifce_date_examen(string $cours, int $session): string {
    return (string) (ifce_dates_examen()[$session][$cours]['date'] ?? '');
}

// Pour les écrans : {session : {cours : date}} (aucune donnée nominative).
function ifce_dates_examen_ecran(): object {
    $dates = [];
    foreach (ifce_dates_examen() as $session => $cours) {
        foreach ((array) $cours as $code => $d) {
            if (!empty($d['date'])) {
                $dates[(string) $session][$code] = $d['date'];
            }
        }
    }
    return (object) array_map(static fn($c) => (object) $c, $dates);
}

function ifce_sauver_date_examen(array $data, bool $par_direction) {
    $cours = $data['cours'] ?? '';
    $session = $data['session'] ?? 1;
    $date = $data['date'] ?? '';
    if (!in_array($session, [1, 2], true)) {
        return ifce_erreur('Session inconnue.');
    }
    if (!ifce_date_gips($date) || $date < '2000-01-01' || $date > '2100-12-31') {
        return ifce_erreur('Indiquez une date d’examen valide.');
    }
    if (!$par_direction && ifce_encodage_clos()) {
        return ifce_erreur('L’encodage de ce groupe est clôturé par la direction.', 409);
    }
    $toutes = get_option('ifce_dates_examen', []);
    $toutes = is_array($toutes) ? $toutes : [];
    $toutes[ifce_cle_groupe()][$session][$cours] = ['date'=>$date, 'auteur'=>get_current_user_id(), 'le'=>current_time('mysql', true)];
    update_option('ifce_dates_examen', $toutes, false);
    return ifce_reponse(['cours'=>$cours, 'session'=>$session, 'date'=>$date]);
}

// Contrôles et enregistrement d’une fiche, communs à l’enseignant et à la saisie de la direction depuis T:.
// La direction encode n’importe quel cours de la grille, même sans enseignant attribué ; la fiche le mentionne.
function ifce_sauver_fiche(array $data, bool $par_direction) {
    $id = $data['etudiant'] ?? '';
    $cours = $data['cours'] ?? '';
    $action = $data['action'] ?? '';
    $fixture = ifce_fixture();
    if (!is_string($cours) || !in_array($cours, array_column($fixture['referentiel']['cours'], 'id'), true)) {
        return ifce_erreur('Ce cours ne fait pas partie de la grille.', 404);
    }
    if ($action === 'examen') {
        return ifce_sauver_date_examen($data, $par_direction);
    }
    $version_grille = $fixture['referentiel']['version'];
    if (!$version_grille) {
        return ifce_erreur('La grille de cette UE est en attente de publication.', 409);
    }
    if (($data['versionGrille'] ?? 1) !== $version_grille) {
        return ifce_erreur('La version de grille a changé. Gardez votre saisie avant de recharger la page.', 409);
    }
    if (!is_string($id) || !in_array($id, array_column($fixture['etudiants'], 'id'), true)) {
        return ifce_erreur('Cet étudiant ne fait pas partie du groupe.', 404);
    }
    if (!in_array($action, ['brouillon', 'valider', 'points', 'modifier'], true)) {
        return ifce_erreur('Action inconnue.');
    }
    $session = $data['session'] ?? 1;
    if (!in_array($session, [1, 2], true)) {
        return ifce_erreur('Session inconnue.');
    }
    // En seconde session, seuls les acquis à représenter se réévaluent. Les autres gardent la première session.
    $reprises = $session === 2 ? ifce_reprises($id) : null;
    if ($session === 2 && $reprises === null) {
        return ifce_erreur('La seconde session n’est pas ouverte pour cet étudiant.', 409);
    }
    if ($session === 2 && !array_filter($fixture['referentiel']['criteres'], static fn($k) => $k['cours'] === $cours && in_array($k['acquis'], $reprises, true))) {
        return ifce_erreur('Ce cours n’a rien à réévaluer en seconde session : sa fiche de première session est gardée.', 409);
    }
    $fiche = ifce_fiche_actuelle($id, $cours, $session);
    if (($data['revision'] ?? null) !== $fiche['revision']) {
        return ifce_erreur('La fiche a changé. Gardez votre saisie avant de recharger la page.', 409);
    }
    $verrou = ifce_fiche_verrou($id, $session, $fiche);
    if ($verrou !== '') {
        return ifce_erreur($verrou, 409);
    }
    // Encodage clôturé par la direction : l’enseignant ne modifie plus ; la direction peut encore saisir depuis T:.
    if (!$par_direction && ifce_encodage_clos()) {
        return ifce_erreur('L’encodage de ce groupe est clôturé par la direction.', 409);
    }
    // L’enseignant rouvre lui-même une fiche validée pour la corriger, tant que l’encodage n’est pas clôturé.
    if ($action === 'modifier') {
        if (!$fiche['valide']) {
            return ifce_erreur('Cette fiche n’est pas encore validée.', 409);
        }
        $revision = $fiche['revision'] + 1;
        $suivante = ifce_fiche_json(['valide'=>false, 'rouverte'=>true, 'notes'=>$fiche['notes'], 'maitrise'=>$fiche['maitrise'],
            'points'=>$fiche['points'], 'motivation'=>$fiche['motivation'] ?? ''], $revision);
        if (!ifce_inscrire_fiche($id, $cours, $revision, $suivante, $session)) {
            return ifce_erreur('La fiche n’a pas été rouverte. Rechargez la page.', 409);
        }
        // La décision automatique de l’étudiant tombe tant que la fiche n’est pas de nouveau validée.
        ifce_decision_suivre($id, $session, get_current_user_id());
        return ifce_reponse($suivante);
    }
    if ($fiche['valide'] !== ($action === 'points')) {
        return ifce_erreur('L’action ne correspond pas à l’état de la fiche.', 409);
    }
    if ($action === 'valider' && ifce_date_examen($cours, $session) === '') {
        return ifce_erreur('Indiquez d’abord la date de l’examen de ce cours.', 409);
    }

    $notes = $fiche['notes'];
    if (!$fiche['valide']) {
        $notes = [];
        foreach ($fixture['referentiel']['criteres'] as $critere) {
            if ($critere['cours'] !== $cours || ($reprises !== null && !in_array($critere['acquis'], $reprises, true))) {
                continue;
            }
            $code = $critere['id'];
            $note = $data['notes'][$code] ?? [];
            $etat = $note['etat'] ?? '';
            $observation = $note['observation'] ?? '';
            if (!in_array($etat, ['', 'A', 'NA'], true) || !is_string($observation) || strlen($observation) > 8000) {
                return ifce_erreur($code . ' : saisie non valide.');
            }
            $observation = sanitize_textarea_field($observation);
            if ($action === 'valider' && $critere['requis'] && $etat === '') {
                return ifce_erreur($code . ' : choisissez Acquis ou Non acquis.');
            }
            if ($action === 'valider' && $etat === 'NA' && trim($observation) === '') {
                return ifce_erreur($code . ' : ajoutez une justification.');
            }
            $notes[$code] = ['etat' => $etat, 'observation' => $observation];
        }
    }
    // Motivation de l’ajournement (première session) ou du refus (seconde session), écrite par l’enseignant dès qu’il met un
    // Non acquis (directeur, 08/12/2026). Obligatoire pour valider ; sans Non acquis, elle est vide. Une fiche validée la garde.
    $avec_na = (bool) array_filter((array) $notes, static fn($n) => (is_array($n) ? ($n['etat'] ?? '') : ($n->etat ?? '')) === 'NA');
    if ($fiche['valide']) {
        $motivation = (string) ($fiche['motivation'] ?? '');
    } else {
        $motivation = $data['motivation'] ?? '';
        if (!is_string($motivation) || strlen($motivation) > 8000) {
            return ifce_erreur('La motivation est trop longue.');
        }
        $motivation = $avec_na ? sanitize_textarea_field($motivation) : '';
        if ($action === 'valider' && $avec_na && trim($motivation) === '') {
            return ifce_erreur($session === 2 ? 'Écrivez la motivation du refus.' : 'Écrivez la motivation de l’ajournement.');
        }
    }
    $maitrise = [];
    $points = [];
    $dimensions = $fixture['referentiel']['dimensions'];
    $ponderations = $fixture['referentiel']['ponderations'] ?? null;
    $ponderee = is_array($ponderations) && count($ponderations) === count($dimensions);
    foreach ($dimensions as $index => $dimension) {
        $max = $ponderee ? (float) $ponderations[$index] : 50 / count($dimensions);
        $point = $data['points'][$index] ?? null;
        $observation = $data['maitrise'][$index] ?? '';
        if ($point === null && $action === 'points') {
            return ifce_erreur('Renseignez tous les points de maîtrise.');
        }
        if ($point !== null && ((!is_float($point) && !is_int($point)) || !is_finite((float) $point) || $point < 0 || $point > $max)) {
            return ifce_erreur('Un point de maîtrise dépasse les limites autorisées.');
        }
        if (!is_string($observation) || strlen($observation) > 8000) {
            return ifce_erreur('Une observation de maîtrise est invalide.');
        }
        $points[$index] = $point;
        $maitrise[$index] = sanitize_textarea_field($observation);
    }
    $revision = $fiche['revision'] + 1;
    $suivante = ['valide' => $action !== 'brouillon', 'notes' => $notes, 'maitrise' => $maitrise, 'points' => $points, 'motivation' => $motivation];
    if ($par_direction) {
        $suivante['parDirection'] = gmdate('Y-m-d');
    }
    // Une fiche rouverte le reste jusqu’à sa nouvelle validation.
    if (!empty($fiche['rouverte']) && $action === 'brouillon') {
        $suivante['rouverte'] = true;
    }
    $suivante = ifce_fiche_json($suivante, $revision);
    if (!ifce_grille_figer($version_grille)) {
        return ifce_erreur('La version de grille a changé. Gardez votre saisie avant de recharger la page.', 409);
    }
    if (!ifce_inscrire_fiche($id, $cours, $revision, $suivante, $session)) {
        return ifce_erreur('La fiche n’a pas été enregistrée. Gardez votre saisie avant de recharger.', 409);
    }
    if ($action !== 'brouillon') {
        ifce_decision_suivre($id, $session, get_current_user_id());
    }
    return ifce_reponse($suivante);
}

function ifce_donnees_ecran(): array {
    $fixture = ifce_fixture();
    $scope = ifce_scope();
    $prof = ifce_enseignant_du_scope();
    $direction = ifce_direction() && $prof === '';
    $autorises = ifce_direction() && $prof !== '' && !empty($scope['groupe'])
        ? array_column(ifce_cours_gips($scope['groupe'], $prof), 'id') : ifce_cours_autorises();
    $map = ifce_attributions();
    $coordination = ifce_coordination_actuelle();
    $responsable = $coordination['utilisateur'] && (int) ($map[$coordination['cours']] ?? 0) === $coordination['utilisateur']
        && get_userdata($coordination['utilisateur']) ? $coordination['cours'] : '';
    $lot = ifce_pilote_gips();
    $organisation = $scope ? ifce_organisation($scope['annee']) : [];
    $cours = $fixture['referentiel']['cours'];
    $comptes = [];
    foreach ($cours as $matiere) {
        $code = $matiere['id'];
        if (!$direction && !in_array($code, $autorises, true)) {
            continue;
        }
        $user = empty($map[$code]) ? false : get_userdata((int) $map[$code]);
        $personne = $lot['enseignants'][$code] ?? null;
        $nom = $personne ? $personne['prenom'] . ' ' . $personne['nom'] : ($user ? $user->display_name : 'Compte à attribuer');
        $encodeur = true;
        if ($scope) {
            $ids = $scope['groupe']['cours'][$code]['enseignants'] ?? [];
            $remplacants = $scope['groupe']['cours'][$code]['remplacants'] ?? [];
            $ids_visibles = $direction ? $ids : [$prof];
            $nom = implode(' · ', array_map(static function ($id) use ($organisation, $remplacants) {
                $p = $organisation['enseignants'][$id];
                return $p['prenom'] . ' ' . $p['nom'] . (in_array($id, $remplacants, true) ? ' (remplaçant)' : '');
            }, $ids_visibles)) ?: 'Aucun enseignant attribué';
            // Tous les enseignants actifs du cours, titulaire ou remplaçant, peuvent encoder.
            $encodeur = $ids !== [];
        }
        $comptes[] = ['id' => $code, 'nom' => $nom, 'actif' => (bool) $user, 'encodeur'=>$encodeur];
    }
    $dossiers = [];
    $voir = ifce_direction();
    $fiches_session = static function (string $etudiant, int $session) use ($comptes, $direction): object {
        $fiches = [];
        foreach ($comptes as $compte) {
            $fiche = ifce_fiche_actuelle($etudiant, $compte['id'], $session);
            // La direction voit le bilan validé. L’enseignant conserve son brouillon.
            $fiches[$compte['id']] = $direction && !$fiche['valide'] ? ifce_empty_fiche() : $fiche;
        }
        return (object) $fiches;
    };
    // La décision complète (motivation de tous les cours comprise) n’est transmise qu’à la direction ; l’enseignant reçoit
    // le code, la date et « auto » : une décision automatique ne verrouille pas ses fiches.
    $resume = static fn(?array $d) => $d === null ? null
        : ($voir ? $d : ['decision'=>$d['decision'], 'dateConseil'=>$d['dateConseil'], 'auto'=>!empty($d['auto'])]);
    foreach ($fixture['etudiants'] as $etudiant) {
        $decision = $scope ? ifce_decision_actuelle($etudiant['id'], 1) : null;
        $dossier = ['fiches' => $fiches_session($etudiant['id'], 1), 'decision' => $resume($decision), 'session2' => null];
        $reprises = $scope ? ifce_reprises($etudiant['id']) : null;
        if ($reprises !== null) {
            $dossier['session2'] = ['reprises' => $reprises, 'fiches' => $fiches_session($etudiant['id'], 2),
                'decision' => $resume(ifce_decision_actuelle($etudiant['id'], 2))];
        }
        $dossiers[$etudiant['id']] = $dossier;
    }
    return [
        'groupe' => $scope ? ($scope['groupe']['id'] ?? '') : ($lot['groupe'] ?? ''),
        'organisation' => (bool) $scope,
        'grilleDisponible' => (bool) $fixture['referentiel']['version'],
        'referentiel' => $fixture['referentiel'],
        'etudiants' => $fixture['etudiants'], 'comptes' => $comptes, 'dossiers' => (object) $dossiers,
        'responsable' => $direction ? $responsable : '',
        'estResponsable' => $responsable !== '' && get_current_user_id() === $coordination['utilisateur'],
        'versionResponsable' => $direction ? $coordination['revision'] : 0,
        'encodageClos' => ifce_encodage_clos()['date'] ?? null,
        'datesExamen' => ifce_dates_examen_ecran(),
        // Signature de l’enseignant (état par session) ; l’image à reprendre n’est jamais envoyée en lecture seule.
        'signature' => $direction ? null : ifce_signature_ecran(ifce_direction() || ifce_essai_session() !== ''),
        // Direction en ligne : signatures de tous les enseignants du groupe pour les grilles imprimées.
        'signatures' => $direction ? ifce_signatures_du_groupe() : null,
    ];
}

function ifce_workspace(): void {
    ifce_selectionner_scope($_GET);
    if (ifce_ms_actif() && is_user_logged_in() && !ifce_direction() && !ifce_ms_session_valide()) {
        wp_safe_redirect(ifce_ms_connexion_url());
        exit;
    }
    if (!ifce_acces()) {
        wp_die('Votre compte n’a pas accès à ce groupe.', 'Accès à IFC Évaluations', ['response' => 403]);
    }
    nocache_headers();
    header('Cache-Control: private, no-store, max-age=0');
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    header('Referrer-Policy: same-origin');
    header('X-Frame-Options: SAMEORIGIN');
    header("Content-Security-Policy: frame-ancestors 'self'");
    header('X-Content-Type-Options: nosniff');
    header('Content-Type: text/html; charset=UTF-8');
    ob_start();
    require IFCE_DIR . 'app/page.php';
    $html = ob_get_clean();
    $html = preg_replace('/<link[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>\s*/', '', $html);
    $html = str_replace('<script defer src="Donnees/data/demonstration.js"></script>', '', $html);
    $html = preg_replace_callback('/(src|href)="(Donnees\/[^"]+)"/', static function ($m) {
        $url = add_query_arg('ver', IFCE_VERSION, plugins_url('app/' . $m[2], IFCE_DIR . 'ifc-evaluations.php'));
        return $m[1] . '="' . esc_url($url) . '"';
    }, $html);
    $bootstrap = [
        'direction' => ifce_direction() && ifce_enseignant_du_scope() === '',
        'lectureSeule' => (ifce_direction() && ifce_enseignant_du_scope() !== '') || (ifce_scope() && ifce_scope()['annee'] !== get_option('ifce_annee_active', ''))
            || ifce_essai_session() !== '',
        'nonce' => wp_create_nonce('wp_rest'),
        'evaluation' => rest_url('ifc-evaluations/v1/fiche'),
        'coordination' => rest_url('ifc-evaluations/v1/coordination'),
        'signature' => rest_url('ifc-evaluations/v1/signature'),
        'donnees' => ifce_donnees_ecran(),
        'navigation' => ifce_navigation_groupes(),
    ];
    $json = wp_json_encode($bootstrap, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
    $html = str_replace('Vue simulée', ifce_direction() ? 'Espace réservé' : 'Cours attribués', $html);
    echo str_replace('</head>', '<script>window.IFCServeur=' . $json . ';</script></head>', $html);
    exit;
}
