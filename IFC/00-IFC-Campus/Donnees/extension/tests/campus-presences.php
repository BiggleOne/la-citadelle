<?php
// Module Présences d’IFC Campus dans un WordPress jetable. Données fictives uniquement.
// Lancé par Donnees/extension/tests/wordpress-campus.cjs : ne pas exécuter sur le site réel.
require '/wordpress/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/plugin.php';
require_once ABSPATH . 'wp-admin/includes/template.php';

function ok($condition, $message) {
    if (!$condition) {
        throw new RuntimeException($message);
    }
}
function contient($texte, $morceau) {
    return strpos((string) $texte, $morceau) !== false;
}
function donnees($r) {
    if (is_wp_error($r)) {
        return ['erreur' => $r->get_error_message(), 'status' => $r->get_error_data()['status'] ?? 0];
    }
    return $r instanceof WP_REST_Response ? $r->get_data() : $r;
}

// 1. Chargement
ok(function_exists('ifcp_index') && get_option('ifcp_schema') === IFCP_SCHEMA, 'Module Présences chargé, tables créées.');
global $wpdb;
foreach (['seances', 'marques', 'journal'] as $t) {
    ok($wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', ifcp_table($t))) === ifcp_table($t), 'Table ' . $t);
}
$routes = rest_get_server()->get_routes();
foreach (['/ifc-campus/v1/presences', '/ifc-campus/v1/presences/ue', '/ifc-campus/v1/presences/encoder', '/ifc-campus/v1/presences-t'] as $route) {
    ok(isset($routes[$route]), 'Route : ' . $route);
}
ok(rest_do_request(new WP_REST_Request('GET', '/ifc-campus/v1/presences'))->get_status() >= 401, 'Sans connexion : présences refusées.');

// 2. Données fictives : horaire publié + organisation GIPS
$maintenant = ifcp_maintenant();
$j = function ($n) use ($maintenant) { return $maintenant->modify(($n < 0 ? '' : '+') . $n . ' days')->format('Y-m-d'); };
$reglages = hifc_reglages();
$publier = function ($horaire) use ($reglages) {
    $requete = new WP_REST_Request('POST', '/horaires-ifc/v1/publier');
    $requete->set_header('Content-Type', 'text/plain');
    $requete->set_body(wp_json_encode(['cle' => $reglages['cle'], 'donnees' => $horaire]));
    $r = rest_do_request($requete);
    ifcc_horaire(true);
    ifcp_index(true);
    return $r;
};
$seance = function ($id, $jour, $debut, $fin, $ue, $code, $profs) use ($j) {
    return ['id' => $id, 'date' => $j($jour), 'debut' => $debut, 'fin' => $fin, 'ue' => $ue, 'sections' => ['E1A'], 'profs' => $profs,
        'local' => '312', 'type' => 'cours', 'code' => $code, 'statut' => 'prevue', 'groupe' => 'Gr A'];
};
$horaire = [
    'version' => 1, 'annee' => '2026-2027', 'maj' => '07/12/2026',
    'sections' => [['id' => 'E1A', 'court' => 'Éduc 1A', 'nom' => 'Éduc. 1 Gr A']],
    'ues' => [
        ['id' => 'E1A#2', 'section' => 'E1A', 'code' => '4EAC1-1-A', 'nom' => 'Psychopédagogie', 'libelle' => 'Educateur : approche conceptuelle 1', 'profs' => ['DUMONT C.']],
        ['id' => 'E1A#3', 'section' => 'E1A', 'code' => '4EAC1-1-A', 'nom' => 'Sociologie', 'libelle' => 'Educateur : approche conceptuelle 1', 'profs' => ['LEROY']],
        ['id' => 'E1A#9', 'section' => 'E1A', 'code' => '4CDE - 1 -A', 'nom' => 'Connaissance de l’entreprise', 'libelle' => 'Connaissance de l’entreprise', 'profs' => ['LEROY']],
        ['id' => 'E1A#10', 'section' => 'E1A', 'code' => '2FR1-9-A', 'nom' => 'Français', 'libelle' => 'Langue : Français UF1', 'profs' => ['LEROY']],
        ['id' => 'E1A#hl1', 'section' => 'E1A', 'code' => 'A à la R', 'nom' => 'Aide à la réussite', 'libelle' => 'Hors légende', 'profs' => []],
    ],
    'profs' => [['nom' => 'DUMONT C.'], ['nom' => 'LEROY'], ['nom' => 'MARTIN A.']],
    'locaux' => [], 'conges' => [],
    'seances' => [
        $seance('1', -10, '09:00', '12:00', 'E1A#2', 'C1 Psycho', ['DUMONT C.']),
        $seance('2', -3, '09:00', '12:00', 'E1A#2', 'C1 Psycho', ['DUMONT C.']),
        $seance('3', -3, '13:00', '16:00', 'E1A#3', 'C1 Socio', ['LEROY']),
        $seance('4', -1, '09:00', '12:00', 'E1A#3', 'C1 Socio', ['LEROY']),
        $seance('5', 2, '09:00', '12:00', 'E1A#2', 'C1 Psycho', ['DUMONT C.']),
        $seance('6', -2, '18:00', '21:00', 'E1A#9', '4CDE - 1 -A', ['LEROY']),
        $seance('7', -2, '18:00', '21:00', 'E1A#10', '2FR1-9-A', ['LEROY']),
        $seance('8', -2, '17:00', '18:00', 'E1A#hl1', 'A à la R', []),
        ['id' => '9', 'date' => $j(-2), 'debut' => '09:00', 'fin' => '12:00', 'ue' => 'E1A#2', 'sections' => ['E1A'], 'profs' => ['DUMONT C.'],
            'type' => 'stage', 'code' => 'C1 Psycho', 'statut' => 'prevue'],
    ],
];
ok($publier($horaire)->get_status() === 200, 'Horaire fictif publié.');
$personne = function ($id, $nom, $prenom) { return ['id' => $id, 'nom' => $nom, 'prenom' => $prenom, 'adresse' => strtolower($id) . '@exemple.test']; };
update_option('ifce_annee_active', '2026-2027');
update_option('ifce_organisation_2026-2027', [
    'annee' => '2026-2027', 'date' => $j(0),
    'enseignants' => ['E1' => $personne('E1', 'Dumont', 'Claire'), 'E5' => $personne('E5', 'Leroy', 'Paul'), 'E3' => $personne('E3', 'Martin', 'Anne')],
    'etudiants' => ['S1' => ['id' => 'S1', 'nom' => 'Zeller', 'prenom' => 'Ana'], 'S2' => ['id' => 'S2', 'nom' => 'Adam', 'prenom' => 'Bob'],
        'S3' => ['id' => 'S3', 'nom' => 'Martin', 'prenom' => 'Chloé']],
    'groupes' => [
        '014EAC1A' => ['id' => '014EAC1A', 'titre' => 'Educateur : approche conceptuelle 1', 'classe' => '4EAC1', 'debut' => $j(-10), 'fin' => $j(20),
            'inscrits' => ['S1' => ['id' => 'S1', 'statut' => '', 'inscrit' => $j(-10), 'sorti' => null],
                'S2' => ['id' => 'S2', 'statut' => '', 'inscrit' => $j(-10), 'sorti' => null],
                'S3' => ['id' => 'S3', 'statut' => '', 'inscrit' => $j(-2), 'sorti' => null]],
            'cours' => ['PSY' => ['id' => 'PSY', 'nom' => 'Psychopédagogie', 'court' => 'Psy', 'enseignants' => ['E1']],
                'SOC' => ['id' => 'SOC', 'nom' => 'Sociologie', 'court' => 'Soc', 'enseignants' => ['E5']]]],
        '014CDEA' => ['id' => '014CDEA', 'titre' => 'Connaissance de l’entreprise', 'classe' => '4CDE', 'debut' => $j(-2), 'fin' => $j(20),
            'inscrits' => ['S2' => ['id' => 'S2', 'statut' => '', 'inscrit' => null, 'sorti' => null]],
            'cours' => ['CENT' => ['id' => 'CENT', 'nom' => 'Connaissance de l’entreprise', 'court' => 'CE', 'enseignants' => ['E5']]]],
    ],
], false);
ifcp_index(true);

// 3. Index : UE à plusieurs cours, code tolérant, hors légende et stage exclus, code sans groupe signalé
$index = ifcp_index();
$ue = $index['ues']['014EAC1A'] ?? null;
ok($ue && count($ue['seances']) === 5 && count($ue['cours']) === 2, 'UE à deux cours : 5 séances « cours » (stage exclu) : ' . wp_json_encode(array_keys($ue['seances'] ?? [])));
ok($ue['seances']['E1A#2|' . $j(-3) . '|09:00']['court'] === 'C1 Psycho', 'Abréviation du cours reprise de la séance.');
ok(isset($index['ues']['014CDEA']) && count($index['ues']['014CDEA']['seances']) === 1, 'Code mal tapé « 4CDE - 1 -A » relié à 014CDEA.');
ok(isset($index['sans_groupe']['2FR1-9-A']) && $index['sans_groupe']['2FR1-9-A']['propose'] === '092FR1A', 'Code sans groupe GIPS signalé : ' . wp_json_encode($index['sans_groupe']));
ok(!preg_match('/A À LA R|HL1/i', wp_json_encode($index)), 'Hors légende exclu.');

// 4. Le prof : ses UE, ses séances à encoder, rien d’autre
$claire = ['gips' => 'E1', 'nom' => 'DUMONT C.'];
$paul = ['gips' => 'E5', 'nom' => 'LEROY'];
ok(ifcp_nom_horaire('E1') === 'DUMONT C.' && ifcp_nom_horaire('E5') === 'LEROY', 'Noms de l’horaire reliés aux fiches GIPS.');
$r = ifcp_resume_prof('DUMONT C.');
ok(count($r['ues']) === 1 && $r['ues'][0]['groupe'] === '014EAC1A' && $r['ues'][0]['statut'] === 'en-cours', 'Claire : une UE en cours.');
ok(count($r['aEncoder']) === 2 && $r['ouvertes'] === 1 && $r['verrouillees'] === 1, 'Claire : 2 listes à encoder, dont 1 verrouillée : ' . wp_json_encode($r['aEncoder']));
ok($r['aEncoder'][1]['jours'] === 4 && !$r['aEncoder'][1]['verrouillee'] && $r['aEncoder'][0]['verrouillee'], 'Délai restant : 4 jours ; séance de J-10 verrouillée.');
ok(count(ifcp_resume_prof('LEROY')['ues']) === 2, 'Paul : deux UE (le code sans groupe n’apparaît pas).');
ok(donnees(ifcp_ue_prof($claire, '014CDEA'))['status'] === 403, 'Claire ne peut pas ouvrir une UE où elle n’a pas de séance.');
$t = donnees(ifcp_ue_prof($claire, '014EAC1A'));
ok(count($t['etudiants']) === 3 && $t['etudiants'][0]['nom'] === 'Adam' && $t['etudiants'][2]['nom'] === 'Zeller', 'Étudiants triés par nom.');
$mienne = array_values(array_filter($t['seances'], fn($s) => $s['cle'] === 'E1A#2|' . $j(-3) . '|09:00'))[0];
ok($mienne['mienne'] && $mienne['modifiable'], 'Sa séance du jour J-3 est modifiable.');
ok(count(array_filter($t['seances'], fn($s) => !in_array('DUMONT C.', $s['profs'], true))) === 0 && count($t['cours']) === 1,
    'Le prof ne reçoit que ses séances et son cours, rien des collègues : ' . wp_json_encode(array_column($t['seances'], 'cle')));
ok($t['orphelines'] === [] && !isset($t['seances'][0]['auteur']), 'Le prof ne reçoit pas les informations du secrétariat.');

// 5. Encodage du prof : contrôles
$cle = 'E1A#2|' . $j(-3) . '|09:00';
$enc = fn($prof, $seance, $marques) => donnees(ifcp_encoder($prof, ['groupe' => '014EAC1A', 'seance' => $seance, 'marques' => $marques]));
ok($enc($paul, $cle, ['S1' => 'P', 'S2' => 'P'])['status'] === 403, 'Paul ne peut pas encoder une séance de Claire.');
ok($enc($claire, 'E1A#2|' . $j(2) . '|09:00', ['S1' => 'P', 'S2' => 'P', 'S3' => 'P'])['status'] === 403, 'Séance future refusée.');
ok($enc($claire, 'E1A#2|' . $j(-10) . '|09:00', ['S1' => 'P', 'S2' => 'P'])['status'] === 403, 'Délai de 7 jours passé : refusé.');
ok($enc($claire, $cle, ['S1' => 'P'])['status'] === 400, 'Un étudiant sans valeur : refusé.');
ok($enc($claire, $cle, ['S1' => 'P', 'S2' => 'CM'])['status'] === 400, 'Le prof ne pose pas de CM.');
$ok = $enc($claire, $cle, ['S1' => 'P', 'S2' => 'A', 'S3' => 'P']);
ok(!empty($ok['ok']), 'Encodage accepté : ' . wp_json_encode($ok));
$lu = ifcp_lire_ue('2026-2027', '014EAC1A');
ok(count($lu['marques'][$cle]) === 2 && !isset($lu['marques'][$cle]['S3']), 'S3, inscrit après la séance, n’est pas marqué.');
ok(ifcp_resume_prof('DUMONT C.')['ouvertes'] === 0, 'Après encodage, plus rien d’ouvert à encoder pour Claire.');

// 6. Secrétariat sur T: avec la clé Direction
$cle_direction = str_repeat('ab', 32);
update_option('ifce_cle_direction', ['empreinte' => hash('sha256', $cle_direction), 'auteur' => 1], false);
$t_action = function ($lot, $cle = null) use ($cle_direction) {
    $requete = new WP_REST_Request('POST', '/ifc-campus/v1/presences-t');
    $requete->set_header('Content-Type', 'text/plain');
    $requete->set_body(wp_json_encode(['cle' => $cle ?? $cle_direction] + $lot));
    $r = rest_do_request($requete);
    return [$r->get_status(), json_decode(wp_json_encode($r->get_data()), true)];   // comme la page T: le reçoit
};
ok($t_action(['action' => 'suivi'], str_repeat('0', 64))[0] === 403, 'Clé Direction fausse : refusée.');
[$st, $suivi] = $t_action(['action' => 'suivi']);
ok($st === 200 && count($suivi['ues']) === 2, 'Suivi : deux UE : ' . wp_json_encode($suivi));
$eac = array_values(array_filter($suivi['ues'], fn($u) => $u['groupe'] === '014EAC1A'))[0];
ok($eac['echues'] === 4 && $eac['encodees'] === 1 && $eac['manquantes'] === 3 && $eac['retard'] === 1, 'Suivi de l’UE : 4 passées, 1 encodée, 3 manquantes dont 1 en retard : ' . wp_json_encode($eac));
$profs = array_column($suivi['profs'], null, 'nom');
ok($profs['LEROY']['manquantes'] === 3 && $profs['DUMONT C.']['manquantes'] === 1 && $profs['DUMONT C.']['retard'] === 1, 'Suivi par prof : ' . wp_json_encode($suivi['profs']));
ok(count($profs['LEROY']['seances']) === 3 && $profs['LEROY']['seances'][0]['date'] <= $profs['LEROY']['seances'][2]['date']
    && isset($profs['LEROY']['seances'][0]['cours'], $profs['LEROY']['seances'][0]['limite']), 'Suivi : la liste des séances à signaler à chaque prof.');
ok(count($suivi['sansGroupe']) === 1 && !isset($suivi['rappels']), 'Codes à relier ; plus de réglage d’e-mail.');

[$st, $r] = $t_action(['action' => 'marquer', 'groupe' => '014EAC1A', 'marques' => [['seance' => $cle, 'etudiant' => 'S2', 'valeur' => 'CM']]]);
ok($st === 200 && $r['changes'] === 1, 'Le secrétariat pose un CM.');
ok($t_action(['action' => 'marquer', 'groupe' => '014EAC1A', 'marques' => [['seance' => $cle, 'etudiant' => 'S9', 'valeur' => 'P']]])[0] === 400, 'Étudiant inconnu : refusé.');
ok($t_action(['action' => 'marquer', 'groupe' => '014EAC1A', 'marques' => [['seance' => $cle, 'etudiant' => 'S1', 'valeur' => 'X']]])[0] === 400, 'Valeur inconnue : refusée.');
$ok = $enc($claire, $cle, ['S1' => 'A', 'S3' => 'P']);
ok(!empty($ok['ok']), 'Le prof réencode sans toucher au CM : ' . wp_json_encode($ok));
$lu = ifcp_lire_ue('2026-2027', '014EAC1A');
ok($lu['marques'][$cle]['S2']['v'] === 'CM' && $lu['marques'][$cle]['S2']['role'] === 'secretariat' && $lu['marques'][$cle]['S1']['v'] === 'A', 'CM gardé, correction du prof prise.');

$socio = 'E1A#3|' . $j(-1) . '|09:00';
[$st] = $t_action(['action' => 'seance', 'groupe' => '014EAC1A', 'seance' => $socio, 'etat' => 'prof_absent']);
ok($st === 200, 'Séance marquée « Prof absent ».');
ok($enc($paul, $socio, ['S1' => 'P', 'S2' => 'P', 'S3' => 'P'])['status'] === 409, 'Séance « Prof absent » : le prof ne l’encode plus.');
ok($t_action(['action' => 'seance', 'groupe' => '014EAC1A', 'seance' => $socio, 'etat' => 'grève'])[0] === 400, 'État inconnu refusé.');
[$st, $ue_t] = $t_action(['action' => 'ue', 'groupe' => '014EAC1A']);
$s_socio = array_values(array_filter($ue_t['seances'], fn($s) => $s['cle'] === $socio))[0];
ok($st === 200 && $s_socio['encodee'] && $s_socio['etat'] === 'prof_absent' && $s_socio['par']['role'] === 'secretariat', 'Séance « Prof absent » comptée comme traitée.');
ok(isset($ue_t['marques'][$cle]['S2']['le']), 'Le secrétariat voit qui a modifié et quand.');
$journal = (int) $wpdb->get_var('SELECT COUNT(*) FROM ' . ifcp_table('journal'));
ok($journal >= 5, 'Chaque changement est tracé : ' . $journal);

// 7. Séance déplacée dans l’horaire : marques gardées, « À vérifier », rattachement
$horaire['seances'][1]['date'] = $j(-4);
ok($publier($horaire)->get_status() === 200, 'Horaire republié avec la séance déplacée.');
[$st, $ue_t] = $t_action(['action' => 'ue', 'groupe' => '014EAC1A']);
ok(count($ue_t['orphelines']) === 1 && $ue_t['orphelines'][0]['cle'] === $cle && $ue_t['orphelines'][0]['marques'] === 2, 'Ancienne séance « À vérifier » avec ses 2 marques.');
$nouvelle = 'E1A#2|' . $j(-4) . '|09:00';
[$st, $r] = $t_action(['action' => 'rattacher', 'groupe' => '014EAC1A', 'de' => $cle, 'vers' => $nouvelle]);
ok($st === 200 && $r['tableau']['orphelines'] === [], 'Rattachement fait.');
$lu = ifcp_lire_ue('2026-2027', '014EAC1A');
ok(count($lu['marques'][$nouvelle]) === 2 && $lu['marques'][$nouvelle]['S2']['v'] === 'CM' && empty($lu['marques'][$cle]), 'Marques passées sur la nouvelle date.');

// 8. Correspondances : relier un code, ou « pas de liste »
[$st, $suivi] = $t_action(['action' => 'correspondances', 'correspondances' => ['2fr1-9-a' => '014CDEA']]);
ok($st === 200 && $suivi['sansGroupe'] === [] && count(ifcp_index()['ues']['014CDEA']['seances']) === 2, 'Code relié à la main.');
ok($t_action(['action' => 'correspondances', 'correspondances' => ['2FR1-9-A' => 'INCONNU']])[0] === 400, 'Groupe inconnu refusé.');
[$st, $suivi] = $t_action(['action' => 'correspondances', 'correspondances' => ['2FR1-9-A' => '-']]);
ok($st === 200 && $suivi['sansGroupe'] === [] && count(ifcp_index()['ues']['014CDEA']['seances']) === 1, 'Code réglé « pas de liste ».');

// 9. Accueil d’IFC Campus : rappels et compteur
$adresse = home_url('/ifc-campus/');
ifcc_enregistrer_statuts(['presences' => 'dev', 'evaluations' => 'service']);   // Présences ouvertes à tous, en développement
$page = ifcc_rendu(['mode' => 'prof', 'gips' => 'E5', 'prenom' => 'Paul', 'nom' => 'Paul Leroy'], $adresse);
ok(contient($page, 'Présences à encoder') && contient($page, 'n’est pas encore encodée') && contient($page, 'id="vue-presences"')
    && contient($page, 'class="compteur num"') && contient($page, 'modules/presences/presences.js'), 'Accueil de Paul : rappels, compteur, espace Présences.');
ok(!contient($page, 'Zeller') && !contient($page, 'Adam'), 'Aucun nom d’étudiant dans l’accueil.');
ok(contient($page, 'v-t-presences') && preg_match('/\d+ listes? de présence à encoder/u', $page) && contient($page, '<span class="v-statut v-statut--dev">En développement</span>')
    && contient($page, 'class="bandeau-dev" data-dev="presences"'), 'Vitrine de Paul : Présences en développement, listes à encoder.');
// Version bêta (réglage par défaut) : Présences pour les testeurs seulement, routes comprises.
ifcc_enregistrer_statuts([]);
$paul = ['mode' => 'prof', 'gips' => 'E5', 'prenom' => 'Paul', 'nom' => 'Paul Leroy'];
$cache = ifcc_rendu($paul, $adresse);
ok(!contient($cache, 'v-t-presences') && !contient($cache, 'id="vue-presences"') && !contient($cache, 'Présences à encoder') && !preg_match('/pr[ée]sence/iu', $cache)
    && !contient($cache, 'presences.js') && !ifcc_acces('presences', $paul), 'Bêta, Paul pas testeur : aucune trace des Présences.');
ifcc_enregistrer_testeurs(['E5'], ifce_organisation()['enseignants']);
$page = ifcc_rendu($paul, $adresse);
ok(ifcc_acces('presences', $paul) && contient($page, 'id="vue-presences"') && contient($page, '<span class="v-statut v-statut--dev">Bêta</span>')
    && contient($page, 'Vous faites partie des testeurs') && contient($page, '<span class="marque-dev">bêta</span>') && contient($page, 'Présences à encoder'),
    'Bêta, Paul testeur : Présences avec le badge « Bêta ».');
file_put_contents('/kontrole/vitrine-paul.html', $page);
ifcc_enregistrer_testeurs([], ifce_organisation()['enseignants']);
ifcc_enregistrer_statuts(['presences' => 'dev', 'evaluations' => 'service']);
$anne = ifcc_rendu(['mode' => 'prof', 'gips' => 'E3', 'prenom' => 'Anne', 'nom' => 'Anne Martin'], $adresse);
ok(!contient($anne, 'vue-presences') && !contient($anne, 'Présences à encoder'), 'Prof sans séance : pas d’espace Présences.');

// 10. Aucun e-mail : pas de fonction d’envoi, pas de tâche planifiée, rien dans Réglages
ok(!function_exists('ifcp_envoyer_rappels') && !wp_next_scheduled('ifcp_rappels'), 'Aucun rappel par e-mail (décision du 07/12/2026).');

// 10 bis. Cours du jour (téléphone) : visible avant la fin du cours, avec « Faire l’appel » à l’accueil
$avec_jour = $horaire;
$avec_jour['seances'][] = $seance('10', 0, '09:00', '12:00', 'E1A#2', 'C1 Psycho', ['DUMONT C.']);
$publier($avec_jour);
$matin = new DateTimeImmutable($j(0) . ' 08:30', wp_timezone());
$rj = ifcp_resume_prof('DUMONT C.', $matin);
ok(count($rj['jour']) === 1 && $rj['jour'][0]['cle'] === 'E1A#2|' . $j(0) . '|09:00' && $rj['jour'][0]['local'] === '312' && !$rj['jour'][0]['encodee']
    && !in_array($rj['jour'][0]['cle'], array_column($rj['aEncoder'], 'cle'), true), 'Cours du jour annoncé avant son début, sans compter comme oubli : ' . wp_json_encode($rj['jour']));
ok(ifcp_resume_prof('LEROY', $matin)['jour'] === [], 'Paul n’a pas de cours ce jour-là : rien.');
$bloc = ifcc_bloc_rappels($rj, $matin);
ok(contient($bloc, 'Faire l’appel') && contient($bloc, 'data-seance="E1A#2|' . $j(0) . '|09:00"'), 'Accueil : carte « Aujourd’hui » avec « Faire l’appel ».');
// Compteur du bloc « Présences à encoder » : jamais 0 quand un cours du jour est affiché.
$rj_jour_seul = $rj;
$rj_jour_seul['aEncoder'] = [];
$bloc_seul = ifcc_bloc_rappels($rj_jour_seul, $matin);
ok(contient($bloc_seul, 'Présences à encoder <span class="fil num">1</span>'), 'Compteur du jour : affiche 1 (jamais 0) quand seul un cours du jour est présent.');

// 10 ter. Compte d’essai Direction (ifce_essai) via la vraie route REST : lecture OK, écriture refusée en 403.
update_option('horaires_ifc_reglages', ['tenant' => 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'client' => 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'groupe' => 'cccccccc-cccc-cccc-cccc-cccccccccccc'] + hifc_reglages(), false);
$essai_info = ['adresse' => 'direction.essai@exemple.test', 'enseignant' => 'E1', 'expire' => time() + 3600, 'auteur' => 1, 'date' => gmdate('c')];
update_option('ifce_essai', $essai_info, false);
$essai_uid = wp_insert_user(['user_login' => 'ifce_essai_test_presences', 'user_pass' => wp_generate_password(32), 'role' => 'subscriber']);
$essai_preuve = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa:11111111-1111-1111-1111-111111111111';
update_user_meta($essai_uid, 'ifce_essai', $essai_preuve);
$tok = WP_Session_Tokens::get_instance($essai_uid)->create(time() + 3600);
$sess = WP_Session_Tokens::get_instance($essai_uid)->get($tok);
$sess['ifce_entra'] = $essai_preuve;
$sess['ifce_essai'] = ifce_essai_empreinte($essai_info);
WP_Session_Tokens::get_instance($essai_uid)->update($tok, $sess);
$_COOKIE[LOGGED_IN_COOKIE] = wp_generate_auth_cookie($essai_uid, time() + 3600, 'logged_in', $tok);
wp_set_current_user($essai_uid);
ok(ifce_essai_session() === 'E1' && ifcp_est_essai(), 'Session d’essai Direction active pour E1.');
$req_ue_essai = new WP_REST_Request('GET', '/ifc-campus/v1/presences/ue');
$req_ue_essai->set_param('groupe', '014EAC1A');
$res_ue_essai = rest_do_request($req_ue_essai);
ok($res_ue_essai->get_status() === 200 && !empty($res_ue_essai->get_data()['essai'])
    && count(array_filter($res_ue_essai->get_data()['seances'], fn($s) => !empty($s['modifiable']))) === 0,
    'Compte d’essai : lecture UE OK, aucune séance modifiable.');
$avant_essai = (int) $wpdb->get_var('SELECT COUNT(*) FROM ' . ifcp_table('marques'));
$req_enc_essai = new WP_REST_Request('POST', '/ifc-campus/v1/presences/encoder');
$req_enc_essai->set_header('Content-Type', 'application/json');
$req_enc_essai->set_body(wp_json_encode(['groupe' => '014EAC1A', 'seance' => 'E1A#2|' . $j(0) . '|09:00', 'marques' => ['S1' => 'P', 'S2' => 'P', 'S3' => 'A']]));
$res_enc_essai = rest_do_request($req_enc_essai);
ok($res_enc_essai->get_status() === 403 && (int) $wpdb->get_var('SELECT COUNT(*) FROM ' . ifcp_table('marques')) === $avant_essai,
    'Compte d’essai : POST /presences/encoder refusé en 403, aucune écriture DB (status=' . $res_enc_essai->get_status() . ').');
unset($_COOKIE[LOGGED_IN_COOKIE]);
wp_set_current_user(0);
delete_option('ifce_essai');

// 10 quater. Deux séances simultanées du même cours : clés distinctes, première clé rétrocompatible, encodage séparé.
$sim = $avec_jour;
$sim['seances'][] = $seance('10b', 0, '09:00', '12:00', 'E1A#2', 'C1 Psycho', ['DUMONT C.']);
$publier($sim);
$cles_jour = array_values(array_filter(array_keys(ifcp_index()['ues']['014EAC1A']['seances']), fn($k) => strpos($k, 'E1A#2|' . $j(0) . '|09:00') === 0));
ok(count($cles_jour) === 2 && in_array('E1A#2|' . $j(0) . '|09:00', $cles_jour, true) && in_array('E1A#2|' . $j(0) . '|09:00|10b', $cles_jour, true),
    'Deux séances simultanées gardent des clés distinctes (première rétrocompatible) : ' . wp_json_encode($cles_jour));
$enc_sim = donnees(ifcp_encoder($claire, ['groupe' => '014EAC1A', 'seance' => 'E1A#2|' . $j(0) . '|09:00|10b', 'marques' => ['S1' => 'A', 'S2' => 'P', 'S3' => 'P']]));
ok(!empty($enc_sim['ok']), 'Seconde séance simultanée encodée indépendamment.');
$publier($avec_jour);

$enc_jour = donnees(ifcp_encoder($claire, ['groupe' => '014EAC1A', 'seance' => 'E1A#2|' . $j(0) . '|09:00', 'marques' => ['S1' => 'P', 'S2' => 'P', 'S3' => 'A']]));
ok(!empty($enc_jour['ok']), 'L’appel du jour s’enregistre pendant le cours.');
ok(ifcp_resume_prof('DUMONT C.', $matin)['jour'][0]['encodee'] && !contient(ifcc_bloc_rappels(ifcp_resume_prof('DUMONT C.', $matin), $matin), 'Faire l’appel'),
    'Appel fait : la carte disparaît de l’accueil.');

// 11. Écran Réglages et désinstallation des horaires : les présences restent
wp_set_current_user(1);
ob_start();
ifcc_ecran_reglages();
$ecran = ob_get_clean();
ok(!contient($ecran, 'e-mail') && contient($ecran, 'IFC Campus'), 'Réglages > IFC Campus : plus d’interrupteur d’e-mail.');
wp_set_current_user(0);
$avant = (int) $wpdb->get_var('SELECT COUNT(*) FROM ' . ifcp_table('marques'));
define('WP_UNINSTALL_PLUGIN', 'horaires-ifc/horaires-ifc.php');
include WP_PLUGIN_DIR . '/horaires-ifc/uninstall.php';
ok((int) $wpdb->get_var('SELECT COUNT(*) FROM ' . ifcp_table('marques')) === $avant && $avant > 0 && get_option('ifcp_schema') === IFCP_SCHEMA,
    'Désinstallation : les présences sont gardées.');

file_put_contents('/kontrole/presences-ok.txt', 'Tables et routes, UE à plusieurs cours (code tolérant, hors légende et stage exclus), UE du prof (en cours, à encoder, verrouillées, seulement ses séances), encodage du prof (séance à son nom, pas avant le jour, 7 jours, chaque étudiant, pas de CM, inscrits à la date), clé Direction (suivi par UE et par prof avec les séances à signaler, CM, Prof absent, refus), CM gardé quand le prof réencode, journal, séance déplacée « À vérifier » et rattachement, correspondances, accueil (récap à encoder, compteur, sans nom d’étudiant), cours du jour (appel pendant le cours, « Faire l’appel » à l’accueil), aucun e-mail, présences gardées à la désinstallation.');
