<?php
// IFC Campus dans un WordPress jetable : module Horaires, appli des enseignants, connexion commune, désinstallation.
// Données fictives uniquement. Lancé par Donnees/extension/tests/wordpress-campus.cjs : ne pas exécuter sur le site réel.
require '/wordpress/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/plugin.php';
require_once ABSPATH . 'wp-admin/includes/template.php';   // écran de réglages appelé hors de l’administration

function ok($condition, $message) {
    if (!$condition) {
        throw new RuntimeException($message);
    }
}
function contient($texte, $morceau) {
    return strpos((string) $texte, $morceau) !== false;
}

// 1. Chargement
ok(is_plugin_active('horaires-ifc/horaires-ifc.php'), 'IFC Campus est actif sous l’identifiant horaires-ifc.');
ok(defined('IFCC_VERSION') && defined('IFCC_EVALUATIONS') && defined('IFCE_VERSION'), 'IFC Campus charge le module Évaluations.');
ok(get_option('ifce_schema') === IFCE_SCHEMA, 'Les tables Évaluations sont créées à l’activation.');
$plugins = get_plugins();
ok(($plugins['horaires-ifc/horaires-ifc.php']['Name'] ?? '') === 'IFC Campus', 'Nom affiché : IFC Campus.');
ok(count(array_filter(array_keys($plugins), function ($p) { return strpos($p, 'horaires-ifc/') === 0; })) === 1, 'Une seule extension visible dans le dossier.');

// 2. Routes et codes courts conservés
$routes = rest_get_server()->get_routes();
foreach (['/horaires-ifc/v1/publier', '/horaires-ifc/v1/donnees', '/horaires-ifc/v1/public', '/horaires-ifc/v1/config'] as $route) {
    ok(isset($routes[$route]), 'Route conservée : ' . $route);
}
foreach (['/ifc-evaluations/v1/direction-t', '/ifc-evaluations/v1/publier-grille', '/ifc-evaluations/v1/fiche', '/ifc-evaluations/v1/coordination'] as $route) {
    ok(isset($routes[$route]), 'Route Évaluations : ' . $route);
}
foreach (['horaires_ifc', 'horaires_ifc_public', 'ifc_evaluations', 'ifc_campus'] as $code) {
    ok(shortcode_exists($code), 'Code court : ' . $code);
}
ok(contient(do_shortcode('[horaires_ifc]'), '/wp-content/plugins/horaires-ifc/app/nouvelle.html'), '[horaires_ifc] ouvre app/nouvelle.html.');
ok(contient(do_shortcode('[horaires_ifc da="ancienne"]'), '/wp-content/plugins/horaires-ifc/app/index.html'), '[horaires_ifc da="ancienne"] ouvre app/index.html.');
ok(contient(do_shortcode('[horaires_ifc cadre="oui"]'), 'Ouvrir les horaires en plein écran'), '[horaires_ifc cadre="oui"] garde le bouton plein écran.');
ok(contient(do_shortcode('[horaires_ifc_public]'), '/wp-content/plugins/horaires-ifc/app/nouvelle-public.html'), '[horaires_ifc_public] ouvre app/nouvelle-public.html.');
ok(plugins_url('app/redirection.html', HIFC_PRINCIPAL) === content_url('plugins/horaires-ifc/app/redirection.html'), 'Adresse de redirection Microsoft inchangée.');

// 3. Publication de l’horaire (clé créée à l’activation, filtres conservés)
$reglages = hifc_reglages();
ok(strlen($reglages['cle']) === 64, 'Clé de publication créée à l’activation.');
$donnees = [
    'version' => 1, 'annee' => '2026-2027', 'maj' => '02/12/2026', 'sections' => [['id' => 'S1', 'nom' => 'Section fictive']],
    'ues' => [['id' => 'U1', 'section' => 'S1', 'code' => 'UE1', 'nom' => 'UE fictive', 'periodes' => 40, 'profs' => ['P1']]],
    'profs' => [['nom' => 'Prof Fictif', 'courriel' => 'prof@exemple.test']], 'locaux' => [['id' => 'L1', 'info' => 'Local fictif', 'cap' => 20]], 'conges' => [],
    'seances' => [['id' => '1', 'date' => '2026-12-03', 'debut' => '18:00', 'fin' => '21:00', 'ue' => 'U1', 'profs' => ['P1'], 'note' => 'note privée', 'absent' => true]],
    'absences' => [['prof' => 'P1', 'motif' => 'motif privé']], 'changements' => [['texte' => 'changement privé']], 'etudiants' => [['nom' => 'Élève Fictif']],
];
$publier = function ($cle, $envoi = null) use ($donnees) {
    $requete = new WP_REST_Request('POST', '/horaires-ifc/v1/publier');
    $requete->set_header('Content-Type', 'text/plain');
    $requete->set_body(wp_json_encode(['cle' => $cle, 'donnees' => $envoi ?? $donnees]));
    return rest_do_request($requete);
};
ok($publier(str_repeat('0', 64))->get_status() === 403, 'Une mauvaise clé est refusée.');
$reponse = $publier($reglages['cle']);
ok($reponse->get_status() === 200 && $reponse->get_data()['seances'] === 1, 'Publication acceptée : ' . wp_json_encode($reponse->get_data()));
$prive = file_get_contents(hifc_dossier() . '/donnees.php');
ok(strpos($prive, "<?php exit; ?>\n") === 0, 'Le fichier des enseignants commence par exit.');
ok(!contient($prive, 'note privée') && !contient($prive, 'motif privé') && !contient($prive, 'Élève') && !contient($prive, 'prof@exemple') && !contient($prive, 'changement privé'),
    'Version enseignants : ni notes, ni absences, ni élèves, ni courriels, ni changements.');
ok(contient($prive, '"absent":true'), 'La marque « absent » passe.');
$public = file_get_contents(hifc_dossier() . '/donnees-public.php');
ok(!contient($public, 'Prof Fictif') && !contient($public, 'P1'), 'Version publique sans aucun nom.');
ok(rest_do_request(new WP_REST_Request('GET', '/horaires-ifc/v1/donnees'))->get_status() === 403, 'Horaires des enseignants refusés sans connexion.');

// 4. Connexion Microsoft commune : le module Évaluations lit les réglages des horaires
$reglages['tenant'] = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
$reglages['client'] = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
$reglages['groupe'] = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
update_option('horaires_ifc_reglages', $reglages, false);
$commune = ifce_ms_dependance();
ok(($commune['client'] ?? '') === $reglages['client'] && contient($commune['redirect'] ?? '', '/plugins/horaires-ifc/app/redirection.html')
    && contient($commune['msal'] ?? '', '/plugins/horaires-ifc/app/msal-browser.min.js'), 'Connexion commune : ' . wp_json_encode($commune));
ok(hifc_verifier_jeton('a.b.c') !== true, 'Un faux jeton est refusé.');

// 5. Appli IFC Campus : accueil personnel, correspondance des noms, chacun ne voit que ses données (tout est fictif)
ok(file_exists(IFCC_DIR . 'modules/campus/da/tokens.css') && file_exists(IFCC_DIR . 'modules/campus/campus.js'), 'Fichiers de l’appli installés.');
$maintenant = ifcc_maintenant();
$j = function ($n) use ($maintenant) { return $maintenant->modify(($n < 0 ? '' : '+') . $n . ' days')->format('Y-m-d'); };
$horaire = [
    'version' => 1, 'annee' => '2026-2027', 'maj' => '02/12/2026',
    'sections' => [['id' => 'SA', 'court' => 'Section fictive A', 'nom' => 'Section A']],
    'ues' => [['id' => 'UA', 'section' => 'SA', 'code' => '4FICT', 'nom' => 'Communication fictive', 'periodes' => 40, 'profs' => ['DUMONT C.']],
              ['id' => 'UB', 'section' => 'SA', 'code' => '4AUTR', 'nom' => 'Cours d’un autre prof', 'periodes' => 40, 'profs' => ['MARTIN A.']]],
    'profs' => [['nom' => 'DUMONT C.'], ['nom' => 'DESMET J-P.'], ['nom' => 'MARTIN A.'], ['nom' => 'LEROY'], ['nom' => 'INCONNU X.']],
    'locaux' => [], 'conges' => [['du' => $j(-30), 'au' => $j(-20), 'label' => 'Congé passé'], ['du' => $j(5), 'au' => $j(9), 'label' => 'Congé fictif']],
    'seances' => [
        ['id' => '10', 'date' => $j(-1), 'debut' => '08:00', 'fin' => '10:00', 'ue' => 'UA', 'sections' => ['SA'], 'profs' => ['DUMONT C.'], 'local' => 'P01', 'type' => 'cours', 'code' => '4FICT-PASSE', 'statut' => 'prevue', 'groupe' => 'gr A'],
        ['id' => '11', 'date' => $j(1), 'debut' => '18:00', 'fin' => '21:20', 'ue' => 'UA', 'sections' => ['SA'], 'profs' => ['DUMONT C.'], 'local' => 'B204', 'type' => 'cours', 'code' => '4FICT-1', 'statut' => 'prevue', 'groupe' => 'gr A'],
        ['id' => '12', 'date' => $j(2), 'debut' => '09:00', 'fin' => '12:00', 'ue' => 'UA', 'sections' => ['SA'], 'profs' => ['DUMONT C.'], 'local' => '', 'type' => 'stage', 'code' => '4FICT-1', 'statut' => 'prevue', 'groupe' => 'gr A'],
        ['id' => '13', 'date' => $j(1), 'debut' => '13:00', 'fin' => '16:00', 'ue' => 'UB', 'sections' => ['SA'], 'profs' => ['MARTIN A.'], 'local' => 'C003', 'type' => 'cours', 'code' => '4AUTR-1', 'statut' => 'prevue', 'groupe' => 'gr B'],
    ],
];
ok($publier($reglages['cle'], $horaire)->get_status() === 200, 'Horaire fictif publié.');
$personne = function ($id, $nom, $prenom) { return ['id' => $id, 'nom' => $nom, 'prenom' => $prenom, 'adresse' => strtolower($id) . '@exemple.test']; };
$inscrit = function ($id) { return ['id' => $id, 'statut' => '', 'inscrit' => null, 'sorti' => null]; };
update_option('ifce_annee_active', '2026-2027');
update_option('ifce_organisation_2026-2027', [
    'annee' => '2026-2027', 'date' => $j(0),
    'enseignants' => ['E1' => $personne('E1', 'Dumont', 'Claire'), 'E2' => $personne('E2', 'De Smet', 'Jean-Pierre'),
        'E3' => $personne('E3', 'Martin', 'Anne'), 'E4' => $personne('E4', 'Martin', 'Alain'), 'E5' => $personne('E5', 'Leroy', 'Paul')],
    'etudiants' => ['S1' => ['id' => 'S1', 'nom' => 'Élève', 'prenom' => 'Premier'], 'S2' => ['id' => 'S2', 'nom' => 'Élève', 'prenom' => 'Second']],
    'groupes' => [
        'G1' => ['id' => 'G1', 'titre' => 'Groupe fictif A', 'classe' => '4FICTA', 'fin' => $j(20), 'inscrits' => ['S1' => $inscrit('S1'), 'S2' => $inscrit('S2')],
            'cours' => ['C1' => ['id' => 'C1', 'nom' => 'Communication', 'court' => 'Com', 'enseignants' => ['E1']]]],
        'G2' => ['id' => 'G2', 'titre' => 'Groupe fictif B', 'classe' => '4FICTB', 'fin' => $j(20), 'inscrits' => ['S1' => $inscrit('S1')],
            'cours' => ['C2' => ['id' => 'C2', 'nom' => 'Autre', 'court' => 'Autre', 'enseignants' => ['E3']]]],
    ],
], false);
$enseignants = ifce_organisation()['enseignants'];
$noms = ifcc_noms_horaire(ifcc_horaire());
ok(count($noms) === 5, 'Noms de l’horaire lus : ' . implode(', ', $noms));
$auto = ifcc_correspondances_auto($enseignants, $noms);
ok($auto === ['E1' => 'DUMONT C.', 'E2' => 'DESMET J-P.', 'E5' => 'LEROY'], 'Correspondances automatiques sûres seulement (deux Martin A. : aucun) : ' . wp_json_encode($auto));
ok(ifcc_enregistrer_correspondances(['E3' => 'MARTIN A.', 'E4' => 'FAUX', 'ZZ' => 'DUMONT C.', 'E5' => '-'], $enseignants, $noms) === ['E3' => 'MARTIN A.', 'E5' => '-'],
    'Réglage : seuls les choix valables sont gardés.');
$doublons = [];
ok(ifcc_enregistrer_correspondances(['E3' => 'MARTIN A.', 'E4' => 'MARTIN A.', 'E5' => '-'], $enseignants, $noms, $doublons) === ['E3' => 'MARTIN A.', 'E5' => '-']
    && isset($doublons['MARTIN A.']), 'Réglage : un même nom d’horaire ne peut pas être attribué à deux enseignants.');
ok(ifcc_correspondances($enseignants, $noms) === ['E3' => 'MARTIN A.', 'E1' => 'DUMONT C.', 'E2' => 'DESMET J-P.'], 'Le choix de la direction passe avant l’automatique.');

$adresse = home_url('/ifc-campus/');
ok(ifcc_statuts() === ['horaires' => 'service', 'evaluations' => 'beta', 'presences' => 'beta'], 'État par défaut : Horaires pour tous, Évaluations et Présences en bêta.');
// Contrôles de l’appli complète : tous les espaces ouverts (la version bêta est contrôlée plus bas, en 5 ter).
ifcc_enregistrer_statuts(['horaires' => 'service', 'evaluations' => 'service', 'presences' => 'dev']);
$claire = ifcc_rendu(['mode' => 'prof', 'gips' => 'E1', 'prenom' => 'Claire', 'nom' => 'Claire Dumont'], $adresse);
ok(contient($claire, 'Bonjour Claire') && contient($claire, 'Communication fictive') && contient($claire, '4FICT-1') && contient($claire, 'B204')
    && contient($claire, '>Stage<') && contient($claire, '<b>Demain</b>'), 'Accueil de Claire : ses prochains cours.');
ok(!contient($claire, '4FICT-PASSE') && !contient($claire, 'C003') && !contient($claire, '4AUTR'), 'Ni les cours passés, ni ceux des autres profs.');
ok(contient($claire, 'Congé fictif') && !contient($claire, 'Congé passé'), 'Prochains congés seulement.');
ok(contient($claire, 'Groupe fictif A') && contient($claire, '<span class="num">2</span> fiches, pas commencées') && contient($claire, 'groupe=G1')
    && !contient($claire, 'Groupe fictif B'), 'À traiter : ses groupes seulement, lien direct vers le groupe.');
ok(!preg_match('/MARTIN|DESMET|LEROY|Martin|Leroy|Smet|Élève|exemple\.test/', $claire), 'Aucune donnée d’un autre enseignant ni d’un étudiant dans la page.');
ok(contient($claire, 'nouvelle.html') && contient($claire, 'id="vue-evaluations"') && contient($claire, esc_url(ifce_url_enseignants())), 'Espaces Mes horaires et Mes évaluations.');
ok(!contient($claire, 'id="entrer-ms"') && !preg_match('/id="ecran-appli"[^>]*\shidden>/', $claire), 'Connecté : l’appli s’ouvre sans écran de connexion.');
ok(!preg_match('/pr[ée]sence/i', $claire), 'Présences : rien pour un prof dont aucune UE n’est reliée à GIPS.');

// 5 bis. Vitrine (1.3.0) : page d’arrivée à son nom, avant l’appli ; état des espaces réglé par la direction
ok(file_exists(IFCC_DIR . 'modules/campus/vitrine.css') && file_exists(IFCC_DIR . 'modules/campus/fonts/bricolage-grotesque-latin.woff2'), 'Vitrine et polices installées.');
ok(contient($claire, '<body data-ecran="vitrine">') && contient($claire, 'id="ecran-vitrine"') && !contient($claire, 'id="ecran-passage"'), 'Connectée : la vitrine s’affiche d’abord.');
ok(contient($claire, 'Institut Fernand Cocq') && !contient($claire, 'Formation Continue'), 'Vitrine : nom officiel « Institut Fernand Cocq ».');
ok(contient($claire, '<b>Claire Dumont</b>') && contient($claire, 'Entrer dans IFC Campus') && contient($claire, 'data-entrer="accueil"')
    && contient($claire, 'Votre prochain cours') && contient($claire, '<span class="v-lieu">B204</span>') && contient($claire, '>demain<'), 'Vitrine : nom, prochain cours, bouton Entrer.');
ok(contient($claire, 'fiches d’évaluation à compléter') && contient($claire, 'jours avant : Congé fictif') && contient($claire, 'Prêt à commencer, Claire ?'), 'Vitrine : à faire, prochain congé, appel final.');
ok(contient($claire, 'v-t-horaires') && contient($claire, 'v-t-evaluations') && substr_count($claire, '<span class="v-statut">En service</span>') === 2
    && !contient($claire, 'En développement') && !contient($claire, 'bandeau-dev'), 'Vitrine : ses espaces, en service.');
update_option('ifce_autorisations_' . strtolower($reglages['tenant']), ['adresses' => ['claire.dumont@ecole.test' => 'E1'], 'refus' => []], false);
ok(ifcc_courriel('E1') === 'claire.dumont@ecole.test' && ifcc_courriel('E3') === '', 'Adresse Microsoft autorisée par la direction.');
$avec_adresse = ifcc_rendu(['mode' => 'prof', 'gips' => 'E1', 'prenom' => 'Claire', 'nom' => 'Claire Dumont', 'courriel' => ifcc_courriel('E1')], $adresse);
ok(contient($avec_adresse, '<span>claire.dumont@ecole.test</span>'), 'Vitrine : adresse de connexion sous le nom.');
ifcc_enregistrer_statuts(['horaires' => 'masque', 'evaluations' => 'dev', 'presences' => 'n’importe quoi']);
ok(ifcc_statuts() === ['horaires' => 'masque', 'evaluations' => 'dev', 'presences' => 'beta'], 'Réglage des états : seuls les choix valables sont gardés.');
$reglee = ifcc_rendu(['mode' => 'prof', 'gips' => 'E1', 'prenom' => 'Claire', 'nom' => 'Claire Dumont'], $adresse);
ok(!contient($reglee, 'id="vue-horaires"') && !contient($reglee, 'v-t-horaires') && !contient($reglee, 'data-vue="horaires"'), 'Espace masqué : ni dans le menu, ni sur la vitrine.');
ok(contient($reglee, '<span class="v-statut v-statut--dev">En développement</span>') && contient($reglee, 'class="bandeau-dev" data-dev="evaluations"')
    && contient($reglee, '<span class="marque-dev">en dév.</span>') && contient($reglee, 'en développement</span>'), 'Espace en développement : badge, bandeau, mention dans le menu.');
ifcc_enregistrer_statuts([]);
ok(ifcc_statuts()['horaires'] === 'service', 'Retour aux états par défaut.');
file_put_contents('/kontrole/vitrine-claire.html', $avec_adresse);

// 5 ter. Version bêta (réglage par défaut) : les enseignants voient seulement les Horaires ; les testeurs voient tout, avec « Bêta ».
$e1 = ['mode' => 'prof', 'gips' => 'E1', 'prenom' => 'Claire', 'nom' => 'Claire Dumont', 'courriel' => 'claire.dumont@ecole.test'];
$horaires_seuls = ifcc_rendu($e1, $adresse);
ok(contient($horaires_seuls, 'v-t-horaires') && contient($horaires_seuls, 'id="vue-horaires"') && contient($horaires_seuls, 'Tout mon horaire')
    && contient($horaires_seuls, 'Communication fictive') && contient($horaires_seuls, 'v-t-jour') && contient($horaires_seuls, 'v-t-conge'), 'Bêta, pas testeur : horaire, prochain cours, congés.');
preg_match_all('/.{0,60}(?:[ée]valuation|pr[ée]sence|À faire|À traiter|Groupe fictif|v-t-faire|Bêta|bandeau-dev).{0,30}/iu', $horaires_seuls, $traces);
ok(!contient($horaires_seuls, 'v-t-evaluations') && !contient($horaires_seuls, 'id="vue-evaluations"') && !contient($horaires_seuls, 'data-vue="evaluations"') && !$traces[0],
    'Bêta, pas testeur : aucune trace des Évaluations ni des Présences, ni « À faire », ni badge. ' . implode(' | ', $traces[0]));
ok(contient($horaires_seuls, 'Votre prochain cours, votre local, les prochains congés.') && contient($horaires_seuls, 'Vous vous organisez')
    && contient($horaires_seuls, 'Votre accueil vous attend avec vos prochains cours et les congés.'), 'Bêta, pas testeur : textes de la vitrine sur l’horaire seulement.');
ok(!ifcc_acces('evaluations', $e1) && !ifcc_acces('presences', $e1) && ifcc_acces('horaires', $e1), 'Bêta, pas testeur : accès refusé côté serveur.');
file_put_contents('/kontrole/vitrine-horaires.html', $horaires_seuls);
ok(ifcc_enregistrer_testeurs(['E1', 'ZZ', 'E1', ''], $enseignants) === ['E1'] && ifcc_testeurs() === ['E1'], 'Testeurs : seules les fiches GIPS de l’année sont gardées, sans doublon.');
$testeuse = ifcc_rendu($e1, $adresse);
ok(contient($testeuse, 'v-t-evaluations') && contient($testeuse, 'id="vue-evaluations"') && contient($testeuse, '<span class="v-statut v-statut--dev">Bêta</span>')
    && contient($testeuse, '<span class="marque-dev">bêta</span>') && contient($testeuse, 'class="bandeau-dev" data-dev="evaluations"')
    && contient($testeuse, 'Vous faites partie des testeurs') && contient($testeuse, 'fiches d’évaluation à compléter') && contient($testeuse, 'Groupe fictif A'),
    'Bêta, testeuse : Évaluations avec le badge « Bêta », à faire, à traiter.');
ok(ifcc_acces('evaluations', $e1) && ifcc_acces('presences', ['mode' => 'direction']) && !ifcc_acces('presences', ['mode' => 'invite'])
    && !ifcc_acces('evaluations', ['mode' => 'prof', 'gips' => 'E3']), 'Accès : testeuse et direction oui, visiteur et autre prof non.');
$invite_beta = ifcc_rendu(['mode' => 'invite'], $adresse);
ok(contient($invite_beta, 'v-t-horaires') && !contient($invite_beta, 'v-t-evaluations') && !preg_match('/[ée]valuation|pr[ée]sence/iu', $invite_beta),
    'Bêta, sans connexion : la vitrine ne présente que les Horaires.');
wp_set_current_user(1);
ob_start();
ifcc_ecran_reglages();
$ecran_reglages = (string) ob_get_clean();
wp_set_current_user(0);
ok(contient($ecran_reglages, 'Testeurs de la version bêta') && contient($ecran_reglages, 'name="testeur[E1]" value="1" checked')
    && contient($ecran_reglages, 'Bêta (testeurs seulement)') && contient($ecran_reglages, '<strong>1</strong> testeur coché'), 'Réglages : liste des testeurs à cocher.');
file_put_contents('/kontrole/vitrine-testeuse.html', $testeuse);
ifcc_enregistrer_testeurs([], $enseignants);
// Suite des contrôles : appli complète.
ifcc_enregistrer_statuts(['horaires' => 'service', 'evaluations' => 'service', 'presences' => 'dev']);
$alain = ifcc_rendu(['mode' => 'prof', 'gips' => 'E4', 'prenom' => 'Alain', 'nom' => 'Alain Martin'], $adresse);
ok(contient($alain, 'pas encore relié à votre fiche GIPS') && !contient($alain, 'Communication fictive') && contient($alain, 'Rien à compléter'), 'Prof sans nom dans l’horaire : message, aucun cours d’un autre.');
$invite = ifcc_rendu(['mode' => 'invite'], $adresse);
ok((contient($invite, 'id="entrer-ms"') || contient($invite, 'pas encore réglée')) && !contient($invite, 'Communication fictive') && !contient($invite, 'Bonjour')
    && !contient($invite, 'id="vue-evaluations"'), 'Sans connexion : écran de connexion, aucune donnée, pas d’évaluations.');
ok(contient($invite, 'id="ecran-vitrine"') && contient($invite, 'Connectez-vous') && !contient($invite, 'Claire') && !contient($invite, 'v-t-conge')
    && !contient($invite, 'v-t-jour') && !contient($invite, 'data-entrer'), 'Vitrine sans connexion : présentation et connexion seulement, aucun nom ni horaire.');
// Connexion Microsoft prête (réglages fictifs, site local) : écran de passage puis vitrine ; après « Se déconnecter », pas de reconnexion automatique.
$invite_ms = $invite;
$invite_sortie = ifcc_rendu(['mode' => 'invite', 'sortie' => true], $adresse);
ok(contient($invite_ms, 'id="entrer-ms"'), 'Réglages fictifs : la connexion Microsoft est prête.');
if (contient($invite_ms, 'id="entrer-ms"')) {
    ok(contient($invite_ms, '<body data-ecran="passage">') && contient($invite_ms, 'Connexion en cours') && contient($invite_ms, 'data-auto="1"')
        && contient($invite_ms, 'data-page="' . esc_url($adresse) . '"') && contient($invite_ms, '/plugins/horaires-ifc/app/redirection.html'), 'Connexion automatique : passage, retour sur la page IFC Campus.');
    ok(contient($invite_sortie, '<body data-ecran="vitrine">') && contient($invite_sortie, 'data-auto="0"') && contient($invite_sortie, 'Déconnexion faite')
        && !contient($invite_sortie, 'id="ecran-passage"'), 'Après « Sortir » : vitrine et bouton, pas de reconnexion automatique.');
    file_put_contents('/kontrole/vitrine-invite.html', $invite_sortie);
} else {
    file_put_contents('/kontrole/vitrine-invite.html', $invite);
}
ok(contient(ifcc_rendu(['mode' => 'direction', 'prenom' => 'Admin', 'nom' => 'Admin'], $adresse), 'Compte de la direction'), 'Compte direction : pas d’accueil personnel.');
ok(contient(ifcc_rendu(['mode' => 'autre'], $adresse), 'Changer de compte')
    && contient(ifcc_rendu(['mode' => 'autre'], $adresse), 'data-sortir'), 'Session sans Microsoft : changer de compte purge la session.');
// Contrôles 1.3.1 : pas de mot de passe provisoire dans les pages publiques, grille vide non comptée « Acquis », double inclusion sans erreur fatale.
foreach (['app/nouvelle.html', 'app/nouvelle-public.html', 'app/index.html', 'app/public.html'] as $page_h) {
    $contenu_h = file_get_contents(IFCC_DIR . $page_h);
    ok(!contient($contenu_h, 'IFC2026') && !contient($contenu_h, '7dc57b60'), 'Aucun mot de passe provisoire dans ' . $page_h);
}
$bilan_vide = ifce_conseil_bilan(['version' => 0, 'acquis' => [], 'criteres' => [], 'dimensions' => [], 'cours' => []], 'S1', 1);
ok($bilan_vide['resultat'] === 'incomplet' && !$bilan_vide['validees'], 'Grille vide : jamais comptée Acquis.');
include IFCC_DIR . 'modules/evaluations/ifc-evaluations.php';
ok(defined('IFCE_VERSION'), 'Réinclusion de ifc-evaluations.php sans erreur fatale.');
ok(ifcc_etat() === ['mode' => 'invite'], 'Personne connectée : invite.');
wp_set_current_user(1);
ok(ifcc_etat()['mode'] === 'direction', 'Administrateur : direction.');
ob_start();
ifcc_ecran_reglages();
$ecran = ob_get_clean();
ok(contient($ecran, 'enseignants reliés') && contient($ecran, 'INCONNU X.') && contient($ecran, 'Martin Alain'), 'Écran Réglages > IFC Campus.');
wp_set_current_user(0);

$campus = wp_insert_post(['post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'IFC Campus', 'post_name' => 'ifc-campus', 'post_content' => '[ifc_campus]']);
$autre = wp_insert_post(['post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Mes horaires', 'post_name' => 'mes-horaires', 'post_content' => '[horaires_ifc]']);
ok(ifcc_page_campus()->ID === $campus && contient(do_shortcode('[ifc_campus]'), esc_url(get_permalink($campus))), 'Le code court ailleurs : un lien vers l’appli.');
$GLOBALS['wp_query'] = $GLOBALS['wp_the_query'] = new WP_Query(['page_id' => $campus]);
ok(ifcc_est_page_campus(), 'La page [ifc_campus] est prise en plein écran.');
$GLOBALS['wp_query'] = $GLOBALS['wp_the_query'] = new WP_Query(['page_id' => $autre]);
ok(!ifcc_est_page_campus(), 'Les autres pages gardent le thème.');
// 6. Désinstallation : seules les données des horaires partent, les évaluations restent
global $wpdb;
$tables = $wpdb->get_col($wpdb->prepare('SHOW TABLES LIKE %s', $wpdb->esc_like($wpdb->prefix . 'ifce_') . '%'));
ok(count($tables) >= 5, 'Tables Évaluations : ' . implode(', ', $tables));
define('WP_UNINSTALL_PLUGIN', 'horaires-ifc/horaires-ifc.php');
include WP_PLUGIN_DIR . '/horaires-ifc/uninstall.php';
ok(get_option('horaires_ifc_reglages', 'parti') === 'parti' && !file_exists(hifc_dossier() . '/donnees.php'), 'Désinstallation : réglages et horaires publiés retirés.');
$restantes = $wpdb->get_col($wpdb->prepare('SHOW TABLES LIKE %s', $wpdb->esc_like($wpdb->prefix . 'ifce_') . '%'));
ok($restantes === $tables && get_option('ifce_schema') === IFCE_SCHEMA, 'Désinstallation : tables et schéma Évaluations conservés.');

file_put_contents('/kontrole/campus-ok.txt', 'Chargement, routes et codes courts conservés, publication filtrée, version publique sans nom, connexion commune, appli (accueil personnel, correspondance des noms, données d’un seul enseignant, connexion, pas de Présences sans UE reliée), vitrine (nom, adresse, prochain cours, à faire, congé, état des espaces, connexion automatique et après « Sortir »), version bêta (Horaires seuls pour les enseignants, testeurs avec « Bêta », accès fermés côté serveur, liste des testeurs), désinstallation sans perte des évaluations.');
