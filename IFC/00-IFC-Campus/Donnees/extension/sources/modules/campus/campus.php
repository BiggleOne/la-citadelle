<?php
// IFC Campus : l’appli plein écran des enseignants, sur la page qui contient [ifc_campus] (adresse prévue : /ifc-campus/).
// Connexion : celle du module Évaluations (compte Microsoft de l’école relié à la fiche GIPS), une seule fois pour tous les espaces.
// L’accueil est calculé ici, sur le serveur : l’enseignant ne reçoit que ses propres cours et ses propres groupes.
// Les espaces Mes horaires et Mes évaluations sont les applis existantes, ouvertes telles quelles dans l’appli.
defined('ABSPATH') || exit;

const IFCC_CORRESPONDANCES = 'ifcc_correspondances';   // [id GIPS => nom dans l’horaire, ou « - » : pas dans l’horaire]
const IFCC_STATUTS = 'ifcc_statuts';                    // [espace => service | dev | beta | masque], réglé par la direction
const IFCC_TESTEURS = 'ifcc_testeurs';                  // [id GIPS, …] : enseignants de la version bêta

/* ---------- état des espaces : En service, En développement, Bêta, Masqué ---------- */

const IFCC_ESPACES = ['horaires' => 'Horaires', 'evaluations' => 'Évaluations', 'presences' => 'Présences'];
const IFCC_STATUTS_VALEURS = [
    'service' => 'En service (tous les enseignants)',
    'dev' => 'En développement (tous, avec le badge)',
    'beta' => 'Bêta (testeurs seulement)',
    'masque' => 'Masqué (personne)',
];

/**
 * État de chaque espace, réglé par la direction. Par défaut (décision du Directeur, 07/12/2026) : les Horaires pour tous ;
 * Évaluations et Présences en bêta, réservées aux testeurs, tant que la communication aux profs n’est pas faite.
 */
function ifcc_statuts(): array {
    $statuts = ['horaires' => 'service', 'evaluations' => 'beta', 'presences' => 'beta'];
    $choix = get_option(IFCC_STATUTS, []);
    foreach (is_array($choix) ? $choix : [] as $id => $valeur) {
        if (isset($statuts[$id]) && isset(IFCC_STATUTS_VALEURS[$valeur])) {
            $statuts[$id] = $valeur;
        }
    }
    return $statuts;
}

function ifcc_enregistrer_statuts(array $choix): array {
    $garde = [];
    foreach (IFCC_ESPACES as $id => $nom) {
        $valeur = is_string($choix[$id] ?? null) ? $choix[$id] : '';
        if (isset(IFCC_STATUTS_VALEURS[$valeur])) {
            $garde[$id] = $valeur;
        }
    }
    update_option(IFCC_STATUTS, $garde, false);
    return ifcc_statuts();
}

/** Testeurs de la version bêta : identifiants GIPS. */
function ifcc_testeurs(): array {
    $liste = get_option(IFCC_TESTEURS, []);
    return array_values(array_filter(array_map('strval', is_array($liste) ? $liste : []), static fn($id) => $id !== ''));
}

function ifcc_enregistrer_testeurs(array $ids, array $enseignants): array {
    $garde = array_values(array_unique(array_filter(array_map('strval', $ids), static fn($id) => isset($enseignants[$id]))));
    update_option(IFCC_TESTEURS, $garde, false);
    return $garde;
}

/** La personne voit-elle les espaces en bêta ? La direction toujours ; un enseignant s’il est dans la liste des testeurs. */
function ifcc_testeur(array $etat): bool {
    $mode = $etat['mode'] ?? '';
    return $mode === 'direction' || ($mode === 'prof' && in_array((string) ($etat['gips'] ?? ''), ifcc_testeurs(), true));
}

/** État des espaces pour cette personne : un espace en bêta est « masqué » pour qui n’est pas testeur. */
function ifcc_statuts_pour(array $etat): array {
    $testeur = ifcc_testeur($etat);
    return array_map(static fn($s) => $s === 'beta' && !$testeur ? 'masque' : $s, ifcc_statuts());
}

/** Contrôle côté serveur (routes des modules) : l’espace est-il ouvert à cette personne ? */
function ifcc_acces(string $espace, ?array $etat = null): bool {
    return (ifcc_statuts_pour($etat ?? ifcc_etat())[$espace] ?? 'masque') !== 'masque';
}

/** Espace pas encore définitif : badge « En développement » ou « Bêta ». */
function ifcc_en_test(string $statut): bool {
    return $statut === 'dev' || $statut === 'beta';
}

function ifcc_libelle_test(string $statut): string {
    return $statut === 'beta' ? 'Bêta' : 'En développement';
}

/** Bandeau en haut d’un espace en développement ou en bêta (masquable pour la session, sans aucune donnée personnelle). */
function ifcc_bandeau_dev(string $id, array $statuts): string {
    if (!ifcc_en_test($statuts[$id] ?? '')) {
        return '';
    }
    $beta = $statuts[$id] === 'beta';
    return '<div class="bandeau-dev" data-dev="' . esc_attr($id) . '" role="status"><span class="dev">' . ifcc_libelle_test($statuts[$id]) . '</span>'
        . '<span><b>' . ($beta ? 'Vous faites partie des testeurs.' : 'Cet espace est encore en rodage.') . '</b> '
        . ($beta ? 'Cet espace n’est pas encore ouvert à tous : il fonctionne, mais il peut encore changer. Votre avis compte : en cas de souci, prévenez le secrétariat.'
            : 'Il fonctionne, mais il peut encore changer. En cas de souci : prévenez le secrétariat.') . '</span>'
        . '<button type="button" class="btn btn--lien" data-masquer-dev>Masquer</button></div>';
}

/* ---------- noms : fiche GIPS ↔ nom dans l’horaire ---------- */

/** Nom réduit à ses lettres, en majuscules et sans accents : « De Smet » → « DE SMET ». */
function ifcc_cle(string $texte): string {
    $texte = strtoupper(remove_accents($texte));
    return trim((string) preg_replace('/[^A-Z]+/', ' ', $texte));
}

/** L’horaire écrit « NOM P. » ou « NOM J-P. » : [nom, initiale du prénom]. Sans initiale : [nom, '']. */
function ifcc_decouper_nom_horaire(string $nom): array {
    $morceaux = preg_split('/\s+/', trim($nom)) ?: [];
    if (count($morceaux) > 1 && substr((string) end($morceaux), -1) === '.') {
        $initiale = substr(ifcc_cle((string) array_pop($morceaux)), 0, 1);
        return [ifcc_cle(implode(' ', $morceaux)), $initiale];
    }
    return [ifcc_cle($nom), ''];
}

/** Variantes d’un nom : « DE SMET » et « DESMET ». */
function ifcc_variantes(string $cle): array {
    return array_values(array_unique([$cle, str_replace(' ', '', $cle)]));
}

/**
 * Correspondances automatiques, seulement quand elles sont sûres : même nom et même initiale du prénom, un seul candidat
 * de chaque côté. Un nom de l’horaire écrit sans initiale n’est relié que si ce nom est unique des deux côtés.
 * @param array $enseignants fiches GIPS [id => ['nom', 'prenom']]   @param array $noms noms de l’horaire
 * @return array [id GIPS => nom dans l’horaire]
 */
function ifcc_correspondances_auto(array $enseignants, array $noms): array {
    $avec_initiale = $sans_initiale = [];
    foreach ($noms as $nom) {
        [$cle, $initiale] = ifcc_decouper_nom_horaire((string) $nom);
        if ($cle === '') {
            continue;
        }
        foreach (ifcc_variantes($cle) as $v) {
            if ($initiale !== '') {
                $avec_initiale[$v . '|' . $initiale][$nom] = true;
            } else {
                $sans_initiale[$v][$nom] = true;
            }
        }
    }
    $meme_nom = [];
    foreach ($enseignants as $id => $p) {
        foreach (ifcc_variantes(ifcc_cle((string) ($p['nom'] ?? ''))) as $v) {
            $meme_nom[$v][$id] = true;
        }
    }
    $trouves = [];
    foreach ($enseignants as $id => $p) {
        $cle = ifcc_cle((string) ($p['nom'] ?? ''));
        $initiale = substr(ifcc_cle((string) ($p['prenom'] ?? '')), 0, 1);
        if ($cle === '') {
            continue;
        }
        $candidats = [];
        foreach (ifcc_variantes($cle) as $v) {
            $candidats += $avec_initiale[$v . '|' . $initiale] ?? [];
        }
        if (!$candidats) {
            foreach (ifcc_variantes($cle) as $v) {
                if (count($meme_nom[$v] ?? []) === 1) {
                    $candidats += $sans_initiale[$v] ?? [];
                }
            }
        }
        if (count($candidats) === 1) {
            $trouves[(string) $id] = (string) array_key_first($candidats);
        }
    }
    // Un nom de l’horaire réclamé par deux fiches GIPS n’est donné à personne.
    $compte = array_count_values($trouves);
    return array_filter($trouves, static fn($nom) => $compte[$nom] === 1);
}

/** Correspondances retenues : celles choisies par la direction d’abord, puis les automatiques qui ne les contredisent pas. */
function ifcc_correspondances(array $enseignants, array $noms): array {
    $manuelles = get_option(IFCC_CORRESPONDANCES, []);
    $manuelles = is_array($manuelles) ? $manuelles : [];
    $retenues = [];
    foreach ($manuelles as $id => $nom) {
        if (isset($enseignants[$id]) && ($nom === '-' || in_array($nom, $noms, true))) {
            $retenues[(string) $id] = (string) $nom;
        }
    }
    $pris = array_flip(array_diff($retenues, ['-']));
    foreach (ifcc_correspondances_auto($enseignants, $noms) as $id => $nom) {
        if (!isset($retenues[$id]) && !isset($pris[$nom])) {
            $retenues[$id] = $nom;
        }
    }
    return array_filter($retenues, static fn($nom) => $nom !== '-');
}

/* ---------- horaire publié (module Horaires) ---------- */

function ifcc_horaire(bool $relire = false): array {
    static $horaire;
    if ($horaire === null || $relire) {
        $horaire = [];
        $fichier = function_exists('hifc_dossier') ? hifc_dossier() . '/' . HIFC_FICHIER : '';
        if ($fichier !== '' && is_readable($fichier)) {
            $texte = (string) file_get_contents($fichier);
            $donnees = json_decode(substr($texte, strpos($texte, "\n") + 1), true);
            $horaire = is_array($donnees) ? $donnees : [];
        }
    }
    return $horaire;
}

function ifcc_noms_horaire(array $horaire): array {
    $noms = array_filter(array_map(static fn($p) => trim((string) ($p['nom'] ?? '')), (array) ($horaire['profs'] ?? [])));
    $noms = array_values(array_unique($noms));
    sort($noms, SORT_NATURAL | SORT_FLAG_CASE);
    return $noms;
}

function ifcc_maintenant(): DateTimeImmutable {
    return new DateTimeImmutable('now', wp_timezone());
}

/** Prochains cours d’un nom de l’horaire : les 14 prochains jours (au moins 3 cours s’il y en a), 10 au plus. */
function ifcc_prochains_cours(array $horaire, string $nom, ?DateTimeImmutable $maintenant = null): array {
    $maintenant ??= ifcc_maintenant();
    $jour = $maintenant->format('Y-m-d');
    $heure = $maintenant->format('H:i');
    $limite = $maintenant->modify('+13 days')->format('Y-m-d');
    $ues = [];
    foreach ((array) ($horaire['ues'] ?? []) as $u) {
        if (is_array($u) && isset($u['id'])) {
            $ues[(string) $u['id']] = $u;
        }
    }
    $sections = [];
    foreach ((array) ($horaire['sections'] ?? []) as $s) {
        if (is_array($s) && isset($s['id'])) {
            $sections[(string) $s['id']] = (string) ($s['court'] ?? $s['nom'] ?? $s['id']);
        }
    }
    $cours = [];
    foreach ((array) ($horaire['seances'] ?? []) as $s) {
        if (!is_array($s) || !in_array($nom, (array) ($s['profs'] ?? []), true)) {
            continue;
        }
        $date = (string) ($s['date'] ?? '');
        if (!preg_match('/\A\d{4}-\d\d-\d\d\z/', $date) || $date < $jour || ($date === $jour && (string) ($s['fin'] ?? '') < $heure)) {
            continue;
        }
        $ue = $ues[(string) ($s['ue'] ?? '')] ?? [];
        $cours[] = [
            'date' => $date, 'debut' => (string) ($s['debut'] ?? ''), 'fin' => (string) ($s['fin'] ?? ''),
            'nom' => (string) (($ue['nom'] ?? '') ?: ($ue['libelle'] ?? '') ?: ($s['ue'] ?? '')),
            'code' => (string) (($s['code'] ?? '') ?: ($ue['code'] ?? '')),
            'sections' => implode(', ', array_map(static fn($id) => $sections[(string) $id] ?? (string) $id, (array) ($s['sections'] ?? []))),
            'groupe' => (string) ($s['groupe'] ?? ''), 'local' => (string) ($s['local'] ?? ''),
            'type' => (string) ($s['type'] ?? 'cours'), 'statut' => (string) ($s['statut'] ?? ''), 'absent' => ($s['absent'] ?? false) === true,
        ];
    }
    usort($cours, static fn($a, $b) => strcmp($a['date'] . $a['debut'], $b['date'] . $b['debut']));
    $proches = array_values(array_filter($cours, static fn($c) => $c['date'] <= $limite));
    if (count($proches) < 3) {
        $proches = array_slice($cours, 0, 3);
    }
    return array_slice($proches, 0, 10);
}

/** Les trois prochains congés (ou le congé en cours). */
function ifcc_conges(array $horaire, ?DateTimeImmutable $maintenant = null): array {
    $jour = ($maintenant ?? ifcc_maintenant())->format('Y-m-d');
    $conges = array_values(array_filter((array) ($horaire['conges'] ?? []), static fn($c) => is_array($c) && (string) ($c['au'] ?? '') >= $jour));
    usort($conges, static fn($a, $b) => strcmp((string) ($a['du'] ?? ''), (string) ($b['du'] ?? '')));
    return array_slice($conges, 0, 3);
}

/* ---------- évaluations (module Évaluations) ---------- */

function ifcc_evaluations_pretes(): bool {
    return function_exists('ifce_url_enseignants') && defined('IFCE_SCHEMA') && get_option('ifce_schema') === IFCE_SCHEMA;
}

/** Groupes de l’enseignant où des fiches de ses cours restent à valider (première session). null : module absent. */
function ifcc_a_traiter(string $gips): ?array {
    if (!ifcc_evaluations_pretes() || !function_exists('ifce_avancement_groupe')) {
        return null;
    }
    $organisation = ifce_organisation();
    if (!$organisation || $gips === '') {
        return [];
    }
    $liste = [];
    $complets = 0;
    foreach ($organisation['groupes'] ?? [] as $g) {
        if (!ifce_cours_gips($g, $gips)) {
            continue;
        }
        $a = ifce_avancement_groupe($organisation['annee'], $g, $gips, $organisation);
        if ($a['attendues'] === 0) {
            continue;
        }
        if ($a['valides'] >= $a['attendues']) {
            $complets++;
            continue;
        }
        $liste[] = ['id' => (string) $g['id'], 'titre' => (string) ($g['titre'] ?? $g['id']), 'classe' => (string) ($g['classe'] ?? ''),
            'fin' => (string) ($g['fin'] ?? ''), 'valides' => $a['valides'], 'attendues' => $a['attendues']];
    }
    usort($liste, static fn($a, $b) => strcmp($a['fin'] ?: '9999', $b['fin'] ?: '9999'));
    return ['groupes' => $liste, 'complets' => $complets];
}

/* ---------- la personne connectée ---------- */

/**
 * mode : « invite » (pas connecté), « prof » (connexion Microsoft reliée à une fiche GIPS), « direction » (administrateur
 * du site), « autre » (session WordPress qui ne vient pas de la connexion Microsoft de l’école).
 */
function ifcc_etat(): array {
    if (!is_user_logged_in()) {
        return ['mode' => 'invite'];
    }
    if (current_user_can('manage_options')) {
        $u = wp_get_current_user();
        return ['mode' => 'direction', 'prenom' => (string) ($u->first_name ?: $u->display_name), 'nom' => (string) $u->display_name];
    }
    $gips = function_exists('ifce_ms_session_valide') && function_exists('ifce_gips_utilisateur') && ifce_ms_session_valide()
        ? ifce_gips_utilisateur() : '';
    $fiche = $gips !== '' ? (ifce_organisation()['enseignants'][$gips] ?? []) : [];
    if (!$fiche) {
        return ['mode' => 'autre'];
    }
    return ['mode' => 'prof', 'gips' => $gips, 'prenom' => (string) $fiche['prenom'], 'nom' => trim($fiche['prenom'] . ' ' . $fiche['nom']),
        'fiche' => $fiche, 'courriel' => ifcc_courriel($gips)];
}

/** Adresse Microsoft autorisée par la direction pour cette fiche GIPS (celle qui sert à se connecter), ou chaîne vide. */
function ifcc_courriel(string $gips): string {
    if ($gips === '' || !function_exists('ifce_autorisations') || !function_exists('hifc_reglages') || hifc_reglages()['tenant'] === '') {
        return '';
    }
    $adresse = array_search($gips, ifce_autorisations(hifc_reglages()['tenant'])['adresses'], true);
    return is_string($adresse) && is_email($adresse) ? $adresse : '';
}

/** Adresses des espaces prêts, ou chaîne vide. */
function ifcc_espaces(): array {
    $horaires = '';
    if (function_exists('hifc_reglages')) {
        $r = hifc_reglages();
        $app = IFCC_DIR . 'app/nouvelle.html';
        if ($r['tenant'] !== '' && $r['client'] !== '' && $r['groupe'] !== '' && is_readable($app)
            && is_readable(hifc_dossier() . '/' . HIFC_FICHIER)) {
            $horaires = plugins_url('app/nouvelle.html', HIFC_PRINCIPAL) . '?v=' . filemtime($app);
        }
    }
    return ['horaires' => $horaires, 'evaluations' => ifcc_evaluations_pretes() ? ifce_url_enseignants() : ''];
}

/* ---------- la page ---------- */

/** Première page publiée (sans mot de passe) qui contient [ifc_campus], ou null. */
function ifcc_page_campus(): ?WP_Post {
    global $wpdb;
    $ids = $wpdb->get_col($wpdb->prepare(
        "SELECT ID FROM {$wpdb->posts} WHERE post_type = 'page' AND post_status = 'publish' AND post_password = '' AND post_content LIKE %s ORDER BY ID",
        '%[' . $wpdb->esc_like('ifc_campus') . '%'
    ));
    foreach ($ids as $id) {
        $page = get_post((int) $id);
        if ($page && has_shortcode($page->post_content, 'ifc_campus')) {
            return $page;
        }
    }
    return null;
}

function ifcc_est_page_campus(): bool {
    if (!is_page() || is_preview() || is_customize_preview() || is_feed() || is_embed()) {
        return false;
    }
    $page = get_queried_object();
    return $page instanceof WP_Post && $page->post_status === 'publish' && $page->post_password === ''
        && has_shortcode($page->post_content, 'ifc_campus');
}

// La page IFC Campus remplace tout le thème : l’appli occupe la fenêtre, sans menu ni pied de page du site.
add_action('template_redirect', function () {
    if (!ifcc_est_page_campus()) {
        return;
    }
    nocache_headers();
    header('Cache-Control: private, no-store, max-age=0');
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    header('Referrer-Policy: same-origin');
    header('X-Frame-Options: SAMEORIGIN');
    header("Content-Security-Policy: frame-ancestors 'self'");
    header('X-Content-Type-Options: nosniff');
    header('Content-Type: text/html; charset=UTF-8');
    // « ?sortie » : on vient de se déconnecter, la page ne reconnecte pas toute seule le même compte Microsoft.
    echo ifcc_rendu(ifcc_etat() + ['sortie' => isset($_GET['sortie'])], (string) get_permalink(get_queried_object()));
    exit;
}, 9);

// Ailleurs (extrait, autre page), le code court n’est qu’un lien vers l’appli.
add_shortcode('ifc_campus', function () {
    $page = ifcc_page_campus();
    return $page ? '<p><a href="' . esc_url(get_permalink($page)) . '">Ouvrir IFC Campus</a></p>' : '';
});

add_filter('wp_robots', function ($robots) {
    $page = get_queried_object();
    if ($page instanceof WP_Post && has_shortcode($page->post_content, 'ifc_campus')) {
        $robots['noindex'] = true;
        $robots['nofollow'] = true;
    }
    return $robots;
});

function ifcc_jour_court(string $date): string {
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', $date, wp_timezone());
    return $d ? $d->format('d/m') : $date;
}

function ifcc_titre_jour(string $date, DateTimeImmutable $maintenant): string {
    $jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', $date, wp_timezone());
    if (!$d) {
        return esc_html($date);
    }
    $nom = $jours[(int) $d->format('w')];
    $court = esc_html(substr($nom, 0, 3) . '. ' . $d->format('d/m'));
    if ($date === $maintenant->format('Y-m-d')) {
        return '<b>Aujourd’hui</b> · ' . $court;
    }
    if ($date === $maintenant->modify('+1 day')->format('Y-m-d')) {
        return '<b>Demain</b> · ' . $court;
    }
    return esc_html(ucfirst($nom) . ' · ' . $d->format('d/m'));
}

function ifcc_date_longue(DateTimeImmutable $d): string {
    $jours = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    $mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    return $jours[(int) $d->format('w')] . ' ' . (int) $d->format('j') . ' ' . $mois[(int) $d->format('n') - 1] . ' ' . $d->format('Y');
}

function ifcc_initiales(string $nom): string {
    $lettres = array_map(static fn($m) => substr(ifcc_cle($m), 0, 1), preg_split('/[\s-]+/', trim($nom)) ?: []);
    $lettres = array_values(array_filter($lettres));
    return $lettres ? $lettres[0] . (count($lettres) > 1 ? end($lettres) : '') : 'IFC';
}

/** Compteur des listes de présence à encoder, sur l’entrée « Présences » du menu. */
function ifcc_compteur(string $id, int $n): string {
    return $id === 'presences' && $n > 0
        ? ' <span class="compteur num" aria-label="' . esc_attr($n . ' à encoder') . '">' . $n . '</span>' : '';
}

function ifcc_icone(string $nom): string {
    return '<svg class="ico" aria-hidden="true"><use href="#i-' . esc_attr($nom) . '"/></svg>';
}

function ifcc_bloc_cours(array $etat, DateTimeImmutable $maintenant): string {
    $horaire = ifcc_horaire();
    $tete = '<h2 class="section-titre" id="t-cours">Mes prochains cours'
        . (ifcc_espaces()['horaires'] && ifcc_acces('horaires', $etat) ? ' <a href="#horaires" data-vue="horaires">Tout mon horaire</a>' : '') . '</h2>';
    if (!$horaire) {
        return $tete . '<p class="vide">L’horaire n’est pas encore publié sur le site.</p>';
    }
    $organisation = ifce_organisation();
    $nom = ifcc_correspondances($organisation['enseignants'] ?? [], ifcc_noms_horaire($horaire))[$etat['gips']] ?? '';
    if ($nom === '') {
        return $tete . '<p class="vide">Votre horaire n’est pas encore relié à votre fiche GIPS. La direction s’en occupe.</p>';
    }
    $cours = ifcc_prochains_cours($horaire, $nom, $maintenant);
    if (!$cours) {
        return $tete . '<p class="vide">Aucun cours prévu pour le moment.</p>';
    }
    $types = ['stage' => 'Stage', '2e session' => '2e session', 'épreuve intégrée' => 'Épreuve intégrée', 'remise TFE' => 'Remise TFE'];
    $html = $tete;
    $jour = '';
    foreach ($cours as $c) {
        if ($c['date'] !== $jour) {
            $jour = $c['date'];
            $html .= '<h3 class="jour">' . ifcc_titre_jour($jour, $maintenant) . '</h3>';
        }
        $meta = array_filter([$c['code'] !== '' ? '<span class="mono">' . esc_html($c['code']) . '</span>' : '',
            esc_html($c['sections']), esc_html($c['groupe'])]);
        $badges = '';
        if ($c['type'] !== '' && $c['type'] !== 'cours') {
            $badges .= '<span class="badge">' . esc_html($types[$c['type']] ?? ucfirst($c['type'])) . '</span>';
        }
        if ($c['statut'] !== '' && $c['statut'] !== 'prevue') {
            $badges .= '<span class="badge badge--warn">' . esc_html(ucfirst($c['statut'])) . '</span>';
        }
        if ($c['absent']) {
            $badges .= '<span class="badge badge--warn">Absence notée</span>';
        }
        $html .= '<div class="ligne"><span class="heure">' . esc_html($c['debut'] . '–' . $c['fin']) . '</span>'
            . '<span><span class="cours-nom">' . esc_html($c['nom']) . '</span><span class="cours-meta">' . implode(' · ', $meta) . '</span></span>'
            . '<span class="local">' . esc_html($c['local']) . '</span>'
            . ($badges !== '' ? '<span class="badges">' . $badges . '</span>' : '') . '</div>';
    }
    return $html;
}

function ifcc_bloc_a_traiter(array $etat): string {
    $a = ifcc_a_traiter($etat['gips']);
    if ($a === null) {
        return '';
    }
    $base = ifce_url_enseignants();
    $html = '<h2 class="section-titre" id="t-traiter">À traiter <span class="fil num">' . count($a['groupes']) . '</span></h2>';
    foreach ($a['groupes'] as $i => $g) {
        $reste = $g['valides'] === 0
            ? '<span><span class="num">' . $g['attendues'] . '</span> fiches, pas commencées</span>'
            : '<span><span class="num">' . $g['valides'] . '</span> fiches validées sur <span class="num">' . $g['attendues'] . '</span></span>';
        $fin = $g['fin'] !== '' ? '<span>fin du groupe le <span class="mono">' . esc_html(ifcc_jour_court($g['fin'])) . '</span></span>' : '';
        $adresse = add_query_arg('groupe', rawurlencode($g['id']), $base);
        $html .= '<div class="a-traiter"><div><div class="titre">' . esc_html($g['titre'])
            . ($g['classe'] !== '' ? ' · <span class="mono">' . esc_html($g['classe']) . '</span>' : '') . '</div>'
            . '<div class="detail"><span class="badge badge--warn">À compléter</span>' . $reste . $fin . '</div></div>'
            . '<a class="btn' . ($i === 0 ? ' btn--primaire' : '') . '" href="#evaluations" data-vue="evaluations" data-adresse="' . esc_url($adresse) . '">'
            . ($i === 0 ? 'Compléter' : 'Ouvrir') . '</a>'
            . '<div class="progression" aria-hidden="true"><span style="width:' . (int) floor(100 * $g['valides'] / $g['attendues']) . '%"></span></div></div>';
    }
    if (!$a['groupes']) {
        $html .= '<p class="vide">Rien à compléter pour le moment.</p>';
    } elseif ($a['complets']) {
        $html .= '<p class="vide">Vos autres groupes sont complets.</p>';
    }
    return $html;
}

/* ---------- présences (module Présences) ---------- */

/** Résumé des présences du prof (ses UE, ses séances à encoder), ou null si le module n’a rien pour lui. */
function ifcc_presences(array $etat, DateTimeImmutable $maintenant): ?array {
    if (($etat['mode'] ?? '') !== 'prof' || !function_exists('ifcp_pret') || !ifcp_pret()) {
        return null;
    }
    $nom = ifcp_nom_horaire((string) $etat['gips']);
    if ($nom === '') {
        return null;
    }
    $resume = ifcp_resume_prof($nom, $maintenant);
    return $resume['ues'] ? $resume : null;
}

/** Rappel en haut de l’accueil : une ligne par liste de présence pas encore encodée. */
function ifcc_bloc_rappels(?array $presences, DateTimeImmutable $maintenant): string {
    $du_jour = $presences ? array_values(array_filter($presences['jour'] ?? [], static fn($s) => !$s['encodee'] && $s['etat'] === '')) : [];
    if (!$presences || (!$presences['aEncoder'] && !$du_jour)) {
        return '';
    }
    $jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    $du_jour_seuls = array_values(array_filter($du_jour, static fn($s) => !in_array($s['cle'], array_column($presences['aEncoder'], 'cle'), true)));
    $total = count($presences['aEncoder']) + count($du_jour_seuls);
    $html = '<div class="rappels" role="region" aria-labelledby="t-rappels"><h2 class="section-titre" id="t-rappels">Présences à encoder <span class="fil num">'
        . $total . '</span></h2>';
    // Cours du jour (pas encore encodé) : l’appel en un toucher, depuis le téléphone.
    foreach ($du_jour_seuls as $s) {
        $html .= '<div class="a-traiter a-traiter--jour"><div><div class="titre">Aujourd’hui · <span class="mono">' . esc_html($s['debut'] . '-' . $s['fin']) . '</span> · ' . esc_html($s['cours']) . '</div>'
            . '<div class="detail"><span>' . esc_html($s['titre']) . '</span>' . ($s['sections'] !== '' ? '<span>' . esc_html($s['sections']) . '</span>' : '')
            . ($s['local'] !== '' ? '<span>local <span class="mono">' . esc_html($s['local']) . '</span></span>' : '') . '</div></div>'
            . '<a class="btn btn--primaire" href="#presences" data-vue="presences" data-encoder="' . esc_attr($s['groupe']) . '" data-seance="' . esc_attr($s['cle']) . '">Faire l’appel</a></div>';
    }
    foreach (array_slice($presences['aEncoder'], 0, 6) as $a) {
        $d = DateTimeImmutable::createFromFormat('!Y-m-d', $a['date'], wp_timezone());
        $quand = $a['date'] === $maintenant->format('Y-m-d') ? 'd’aujourd’hui' : 'du ' . $jours[(int) $d->format('w')] . ' ' . $d->format('d/m');
        $delai = $a['verrouillee']
            ? '<span class="badge badge--ko">Verrouillée</span><span>Délai passé : prévenez le secrétariat.</span>'
            : '<span class="badge badge--warn">À encoder</span><span>' . ($a['jours'] <= 0 ? 'Dernier jour pour l’encoder.'
                : 'Encore <span class="num">' . $a['jours'] . '</span> jour' . ($a['jours'] > 1 ? 's' : '') . ' pour l’encoder.') . '</span>';
        $html .= '<div class="a-traiter"><div><div class="titre">Votre liste de présence ' . esc_html($quand) . ' n’est pas encore encodée.</div>'
            . '<div class="detail"><span class="mono">' . esc_html($a['debut']) . '</span><span>' . esc_html($a['cours'] . ' · ' . $a['titre'])
            . '</span>' . ($a['sections'] !== '' ? '<span>' . esc_html($a['sections']) . '</span>' : '') . '</div>'
            . '<div class="detail">' . $delai . '</div></div>'
            . ($a['verrouillee'] ? '' : '<a class="btn btn--primaire" href="#presences" data-vue="presences" data-encoder="'
                . esc_attr($a['groupe']) . '" data-seance="' . esc_attr($a['cle']) . '">Encoder</a>') . '</div>';
    }
    if (count($presences['aEncoder']) > 6) {
        $html .= '<p class="vide"><a href="#presences" data-vue="presences">Voir les ' . count($presences['aEncoder']) . ' listes à encoder</a></p>';
    }
    return $html . '</div>';
}

function ifcc_bloc_conges(DateTimeImmutable $maintenant): string {
    $conges = ifcc_conges(ifcc_horaire(), $maintenant);
    if (!$conges) {
        return '';
    }
    $html = '<h2 class="section-titre" id="t-conges">Prochains congés</h2>';
    foreach ($conges as $c) {
        $periode = ($c['du'] ?? '') === ($c['au'] ?? '') ? ifcc_jour_court((string) $c['du'])
            : ifcc_jour_court((string) ($c['du'] ?? '')) . ' → ' . ifcc_jour_court((string) ($c['au'] ?? ''));
        $html .= '<div class="conge"><span>' . esc_html((string) ($c['label'] ?? 'Congé')) . '</span><span class="mono">' . esc_html($periode) . '</span></div>';
    }
    return $html;
}

/* ---------- vitrine : la page d’arrivée, avant l’appli ---------- */

/** Prochains cours de l’enseignant connecté (vide si l’horaire n’est pas publié ou pas relié). */
function ifcc_liste_cours(array $etat, DateTimeImmutable $maintenant): array {
    $horaire = ifcc_horaire();
    if (!$horaire || ($etat['mode'] ?? '') !== 'prof' || !function_exists('ifce_organisation')) {
        return [];
    }
    $nom = ifcc_correspondances(ifce_organisation()['enseignants'] ?? [], ifcc_noms_horaire($horaire))[$etat['gips']] ?? '';
    return $nom === '' ? [] : ifcc_prochains_cours($horaire, $nom, $maintenant);
}

function ifcc_pluriel(int $n, string $un, string $plusieurs): string {
    return $n . ' ' . ($n > 1 ? $plusieurs : $un);
}

/** « aujourd’hui, dans 3 h 20 », « en cours », « demain », « jeudi 10/12 ». */
function ifcc_quand(array $cours, DateTimeImmutable $maintenant): string {
    $jour = $maintenant->format('Y-m-d');
    if ($cours['date'] === $jour) {
        $debut = DateTimeImmutable::createFromFormat('!Y-m-d H:i', $jour . ' ' . $cours['debut'], wp_timezone());
        if (!$debut || $debut <= $maintenant) {
            return 'en cours, jusqu’à ' . $cours['fin'];
        }
        $minutes = intdiv($debut->getTimestamp() - $maintenant->getTimestamp(), 60);
        return 'aujourd’hui, dans ' . ($minutes >= 60 ? intdiv($minutes, 60) . ' h ' . sprintf('%02d', $minutes % 60) : $minutes . ' min');
    }
    if ($cours['date'] === $maintenant->modify('+1 day')->format('Y-m-d')) {
        return 'demain';
    }
    $jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', $cours['date'], wp_timezone());
    return $d ? $jours[(int) $d->format('w')] . ' ' . $d->format('d/m') : $cours['date'];
}

/** Ce qu’il reste à faire : [nombre de tâches, phrase]. */
function ifcc_resume_taches(array $etat, ?array $presences, bool $evaluations = true): array {
    $listes = $presences ? count($presences['aEncoder']) : 0;
    $a = $evaluations && ($etat['mode'] ?? '') === 'prof' ? ifcc_a_traiter((string) $etat['gips']) : null;
    $fiches = $a ? array_sum(array_map(static fn($g) => $g['attendues'] - $g['valides'], $a['groupes'])) : 0;
    $morceaux = array_filter([
        $listes ? ifcc_pluriel($listes, 'liste de présence à encoder', 'listes de présence à encoder') : '',
        $fiches ? ifcc_pluriel($fiches, 'fiche d’évaluation à compléter', 'fiches d’évaluation à compléter') : '',
    ]);
    return [$listes + $fiches, $morceaux ? implode(', ', $morceaux) : 'Rien à faire pour le moment.'];
}

function ifcc_svg_fleche(): string {
    return '<svg class="v-fleche" aria-hidden="true"><use href="#i-fleche"/></svg>';
}

/** Les espaces à présenter : ceux du menu pour une personne connectée, ceux du site sinon. Jamais un espace masqué. */
function ifcc_espaces_vitrine(array $menu, bool $entre, array $statuts): array {
    $textes = [
        'horaires' => ['Horaires', 'Vos cours semaine par semaine, vos locaux, les congés de l’année. Toujours à jour.', 'votre horaire', 'Mes horaires'],
        'evaluations' => ['Évaluations', 'Les fiches de vos groupes : acquis, non acquis, commentaires. Tout s’enregistre au fur et à mesure.', 'vos évaluations', 'Mes évaluations'],
        'presences' => ['Présences', 'L’appel en classe, d’une main, depuis votre téléphone. Jusqu’à 7 jours après la séance pour encoder.', 'vos listes de présence', 'Mes présences'],
    ];
    $ids = $entre ? array_keys(array_diff_key($menu, ['accueil' => 1])) : array_keys(array_filter([
        'horaires' => isset($menu['horaires']),
        'evaluations' => ifcc_espaces()['evaluations'] !== '',
        'presences' => function_exists('ifcp_pret') && ifcp_pret(),
    ]));
    $liste = [];
    foreach ($ids as $id) {
        if (isset($textes[$id]) && ($statuts[$id] ?? '') !== 'masque') {
            $liste[$id] = $textes[$id] + ['statut' => $statuts[$id]];
        }
    }
    return $liste;
}

/** Une phrase « a, b et c ». */
function ifcc_enumerer(array $mots): string {
    $dernier = array_pop($mots);
    return $mots ? implode(', ', $mots) . ' et ' . $dernier : (string) $dernier;
}

/** Largeur des tuiles : la grille compte 6 colonnes. */
function ifcc_largeur(int $n): string {
    return 'v-l' . ($n >= 3 ? 2 : ($n === 2 ? 3 : 6));
}

/**
 * La vitrine : grand titre, carte personnelle (nom, adresse, date, prochain cours, à faire), explication, espaces avec leur état,
 * bouton pour entrer. Une personne non connectée n’y voit aucune donnée : seulement la connexion.
 */
function ifcc_vitrine(array $etat, array $menu, ?array $presences, array $statuts, array $config, string $sortie, DateTimeImmutable $maintenant): string {
    $mode = $etat['mode'];
    $entre = in_array($mode, ['prof', 'direction'], true);
    $espaces = ifcc_espaces_vitrine($menu, $entre, $statuts);
    $date = ifcc_date_longue($maintenant);
    $annee = (string) (ifcc_horaire()['annee'] ?? '');
    $prenom = (string) ($etat['prenom'] ?? '');
    $nom = (string) ($etat['nom'] ?? '');
    $cours = $mode === 'prof' ? ifcc_liste_cours($etat, $maintenant) : [];
    $prochain = $cours[0] ?? null;
    // « À faire » n’existe que si un espace à encoder est ouvert (Évaluations ou Présences) : sinon, la vitrine ne parle que de l’horaire.
    $a_faire = $mode === 'prof' && (isset($menu['evaluations']) || isset($menu['presences']));
    [$nb_taches, $taches] = $a_faire ? ifcc_resume_taches($etat, isset($menu['presences']) ? $presences : null, isset($menu['evaluations'])) : [0, ''];
    $conge = $entre ? (ifcc_conges(ifcc_horaire(), $maintenant)[0] ?? null) : null;
    $e = 'esc_html';

    /* carte personnelle */
    if ($entre) {
        $lignes = '<dt>Aujourd’hui</dt><dd>' . $e($date) . '</dd>';
        if ($mode === 'prof') {
            if ($prochain) {
                $lignes .= '<dt>Prochain cours</dt><dd>' . $e($prochain['nom']) . ' · <span class="v-mono">' . $e($prochain['debut']) . '</span>'
                    . ($prochain['local'] !== '' ? ' · <span class="v-mono">' . $e($prochain['local']) . '</span>' : '')
                    . '<small>' . $e(ifcc_quand($prochain, $maintenant)) . '</small></dd>';
            }
            if ($a_faire) {
                $lignes .= '<dt>À faire</dt><dd>' . $e($taches) . '</dd>';
            }
        } else {
            $lignes .= '<dt>Compte</dt><dd>Compte de la direction : l’accueil personnel est réservé aux enseignants.</dd>';
        }
        $carte = '<aside class="v-carte" aria-label="Votre compte"><span class="v-tampon">Bienvenue</span>'
            . '<div class="v-carte-haut"><span class="v-avatar">' . $e(ifcc_initiales($nom)) . '</span>'
            . '<div class="v-qui"><small>Bonjour,</small><b>' . $e($nom) . '</b>'
            . (($etat['courriel'] ?? '') !== '' ? '<span>' . $e($etat['courriel']) . '</span>' : '') . '</div></div>'
            . '<dl>' . $lignes . '</dl>'
            . '<a class="v-btn" href="#accueil" data-entrer="accueil">Entrer dans IFC Campus' . ifcc_svg_fleche() . '</a>'
            . '<p class="v-note">Ce n’est pas vous ? <a href="' . esc_url($sortie) . '" data-sortir>Changer de compte</a></p></aside>';
    } elseif ($mode === 'autre') {
        $carte = '<aside class="v-carte" aria-label="Connexion"><span class="v-tampon">Personnel IFC</span>'
            . '<div class="v-carte-haut"><span class="v-avatar">?</span><div class="v-qui"><small>Bienvenue</small><b>Mauvais compte</b></div></div>'
            . '<p class="v-message" role="status">Cette session ne vient pas de la connexion Microsoft de l’école.</p>'
            . '<a class="v-btn" href="' . esc_url($sortie) . '" data-sortir>Changer de compte' . ifcc_svg_fleche() . '</a></aside>';
    } else {
        $controle = $config
            ? '<button type="button" class="v-btn" id="entrer-ms" disabled data-client="' . esc_attr($config['client']) . '" data-tenant="' . esc_attr($config['tenant']) . '"'
                . ' data-retour="' . esc_url($config['redirect']) . '" data-page="' . esc_url($config['page']) . '" data-auto="' . ($config['auto'] ? '1' : '0') . '"'
                . ' data-challenge="' . esc_url(admin_url('admin-post.php?action=ifce_ms_challenge')) . '"'
                . ' data-ouvrir="' . esc_url(admin_url('admin-post.php?action=ifce_ms_session')) . '">Se connecter avec Microsoft' . ifcc_svg_fleche() . '</button>'
                . '<p class="v-etat" id="etat-ms" role="status">' . (($etat['sortie'] ?? false) ? 'Déconnexion faite. À bientôt !' : '') . '</p>'
                . (isset($menu['horaires']) ? '<button type="button" class="v-btn v-btn--clair" id="horaire-seul" hidden>Ouvrir seulement mon horaire</button>' : '')
                . '<noscript><p class="v-message">Activez JavaScript pour vous connecter.</p></noscript>'
            : '<p class="v-message" role="status">La connexion Microsoft n’est pas encore réglée sur ce site. Prévenez la direction.</p>';
        $carte = '<aside class="v-carte" aria-label="Connexion"><span class="v-tampon">Personnel IFC</span>'
            . '<div class="v-carte-haut"><span class="v-avatar">?</span><div class="v-qui"><small>Bienvenue</small><b>Connectez-vous</b>'
            . '<span>avec votre compte Microsoft de l’école</span></div></div>'
            . '<dl><dt>Aujourd’hui</dt><dd>' . $e($date) . '</dd><dt>Compte</dt><dd>Le même que pour Teams et votre messagerie</dd></dl>'
            . $controle . '<p class="v-note">Une seule connexion pour tous les espaces.</p></aside>';
    }

    /* explication */
    $quoi = array_column($espaces, 2);
    $phrase = $quoi ? ucfirst(ifcc_enumerer($quoi)) . '. ' : '';
    $encodables = array_values(array_filter([isset($espaces['evaluations']) ? 'vos évaluations' : '', isset($espaces['presences']) ? 'vos présences' : '']));
    $etape3 = $encodables
        ? ['Vous encodez', ucfirst(ifcc_enumerer($encodables)) . ', sur ordinateur ou sur téléphone. Tout s’enregistre au fur et à mesure.']
        : ['Vous vous organisez', 'Votre horaire à jour, sur ordinateur ou sur téléphone, où que vous soyez.'];

    /* bandeau défilant */
    $defile = '';
    foreach (array_merge(array_column($espaces, 3), ['Une seule connexion', 'Sur ordinateur et téléphone']) as $mot) {
        $defile .= '<span>' . $e($mot) . '</span>';
    }

    /* tuiles des espaces */
    $illus = [
        'horaires' => '<svg class="v-illus" viewBox="0 0 240 170" aria-hidden="true"><g stroke="#0E0E0E" stroke-width="2.5"><rect x="2" y="2" width="236" height="166" rx="16" fill="#FBF8F1"/><path d="M2 40h236"/><circle cx="22" cy="21" r="6" fill="#E5372B"/><circle cx="42" cy="21" r="6" fill="#1F3FD1"/><rect x="16" y="56" width="58" height="30" rx="7" fill="#0E0E0E"/><rect x="91" y="56" width="58" height="30" rx="7" fill="#FBF8F1"/><rect x="166" y="56" width="58" height="30" rx="7" fill="#E5372B"/><rect x="16" y="98" width="58" height="30" rx="7" fill="#FBF8F1"/><rect x="91" y="98" width="58" height="30" rx="7" fill="#1F3FD1"/><rect x="166" y="98" width="58" height="30" rx="7" fill="#FBF8F1"/><path d="M16 146h120" stroke-dasharray="6 7"/></g></svg>',
        'evaluations' => '<svg class="v-illus" viewBox="0 0 240 170" aria-hidden="true"><g stroke="#0E0E0E" stroke-width="2.5"><rect x="2" y="2" width="236" height="166" rx="16" fill="#FBF8F1"/><rect x="18" y="22" width="110" height="12" rx="6" fill="#0E0E0E"/><rect x="18" y="56" width="70" height="10" rx="5" fill="#D9D5CB" stroke="none"/><rect x="150" y="48" width="34" height="26" rx="6" fill="#BFE3C9"/><rect x="188" y="48" width="34" height="26" rx="6" fill="#FBF8F1"/><rect x="18" y="94" width="90" height="10" rx="5" fill="#D9D5CB" stroke="none"/><rect x="150" y="86" width="34" height="26" rx="6" fill="#FBF8F1"/><rect x="188" y="86" width="34" height="26" rx="6" fill="#F6C7BE"/><rect x="18" y="132" width="60" height="10" rx="5" fill="#D9D5CB" stroke="none"/><rect x="150" y="124" width="34" height="26" rx="6" fill="#BFE3C9"/><rect x="188" y="124" width="34" height="26" rx="6" fill="#FBF8F1"/></g></svg>',
        'presences' => '<svg class="v-illus v-illus--tel" viewBox="0 0 170 220" aria-hidden="true"><g stroke="#0E0E0E" stroke-width="2.5"><rect x="2" y="2" width="166" height="216" rx="26" fill="#FBF8F1"/><rect x="58" y="12" width="54" height="8" rx="4" fill="#0E0E0E"/><circle cx="34" cy="54" r="11" fill="#BFE3C9"/><rect x="54" y="49" width="80" height="10" rx="5" fill="#D9D5CB" stroke="none"/><circle cx="34" cy="90" r="11" fill="#BFE3C9"/><rect x="54" y="85" width="64" height="10" rx="5" fill="#D9D5CB" stroke="none"/><circle cx="34" cy="126" r="11" fill="#F6C7BE"/><rect x="54" y="121" width="88" height="10" rx="5" fill="#D9D5CB" stroke="none"/><circle cx="34" cy="162" r="11" fill="#FBF8F1"/><rect x="54" y="157" width="56" height="10" rx="5" fill="#D9D5CB" stroke="none"/><rect x="20" y="184" width="130" height="22" rx="11" fill="#0E0E0E"/></g></svg>',
    ];
    $largeur = ifcc_largeur(count($espaces));
    $tuiles = '';
    $i = 0;
    foreach ($espaces as $id => [$titre, $texte]) {
        $i++;
        $statut = ifcc_en_test($statuts[$id]) ? '<span class="v-statut v-statut--dev">' . ifcc_libelle_test($statuts[$id]) . '</span>' : '<span class="v-statut">En service</span>';
        $interieur = $illus[$id] . '<span class="v-num">' . sprintf('%02d', $i) . '</span><h3>' . $e($titre) . '</h3><p>' . $e($texte) . '</p>'
            . '<div class="v-tuile-pied">' . $statut . ($entre ? '<span class="v-go">' . ifcc_svg_fleche() . '</span>' : '') . '</div>';
        $tuiles .= $entre
            ? '<a class="v-tuile v-t-' . $id . ' ' . $largeur . ' v-apparait" href="#' . $id . '" data-entrer="' . $id . '">' . $interieur . '</a>'
            : '<div class="v-tuile v-t-' . $id . ' ' . $largeur . ' v-apparait">' . $interieur . '</div>';
    }

    /* tuiles d’information (personne connectée seulement) */
    $infos = [];
    if ($mode === 'prof') {
        $infos[] = $prochain
            ? '<div class="v-tuile v-t-jour {LARGEUR} v-apparait"><span class="v-num">Votre prochain cours</span><p class="v-heure-xl">' . $e($prochain['debut']) . '</p>'
                . '<p class="v-cours">' . $e($prochain['nom']) . '</p>' . ($prochain['local'] !== '' ? '<span class="v-lieu">' . $e($prochain['local']) . '</span>' : '')
                . '<span class="v-dans">' . $e(ifcc_quand($prochain, $maintenant)) . '</span></div>'
            : '<div class="v-tuile v-t-jour {LARGEUR} v-apparait"><span class="v-num">Votre prochain cours</span><p class="v-cours">Aucun cours prévu pour le moment.</p></div>';
        if ($a_faire) {
            $infos[] = '<div class="v-tuile v-t-faire {LARGEUR} v-apparait"><span class="v-gros">' . $nb_taches . '</span><div><b>'
                . ($nb_taches ? ($nb_taches > 1 ? 'choses à faire' : 'chose à faire') : 'Tout est à jour') . '</b><span>' . $e($taches) . '</span></div></div>';
        }
    }
    if ($conge) {
        $du = DateTimeImmutable::createFromFormat('!Y-m-d', (string) ($conge['du'] ?? ''), new DateTimeZone('UTC'));
        $auj_utc = DateTimeImmutable::createFromFormat('!Y-m-d', $maintenant->format('Y-m-d'), new DateTimeZone('UTC'));
        $jours = $du && $auj_utc ? (int) $auj_utc->diff($du)->format('%r%a') : 0;
        $label = (string) ($conge['label'] ?? 'Congé');
        $periode = 'du ' . ifcc_jour_court((string) ($conge['du'] ?? '')) . ' au ' . ifcc_jour_court((string) ($conge['au'] ?? ''));
        $infos[] = $jours > 0
            ? '<div class="v-tuile v-t-conge {LARGEUR} v-apparait"><span class="v-gros">' . $jours . '</span><div><b>' . ($jours > 1 ? 'jours' : 'jour') . ' avant : '
                . $e($label) . '</b><span>' . $e($periode) . '</span></div></div>'
            : '<div class="v-tuile v-t-conge {LARGEUR} v-apparait"><div><b>' . $e($label) . '</b><span>En congé jusqu’au ' . $e(ifcc_jour_court((string) ($conge['au'] ?? ''))) . '. Bon repos !</span></div></div>';
    }
    $largeur_infos = ifcc_largeur(count($infos));
    $tuiles .= implode('', array_map(static fn($t) => str_replace('{LARGEUR}', $largeur_infos, $t), $infos));

    $entrer = $entre
        ? '<a class="v-btn v-btn--jaune" href="#accueil" data-entrer="accueil">Entrer dans IFC Campus' . ifcc_svg_fleche() . '</a>'
        : ($config ? '<button type="button" class="v-btn v-btn--jaune" data-connecter disabled>Se connecter avec Microsoft' . ifcc_svg_fleche() . '</button>' : '');
    $haut = $entre ? '<a class="v-btn v-btn--petit" href="#accueil" data-entrer="accueil">Entrer</a>'
        : ($config ? '<button type="button" class="v-btn v-btn--petit" data-connecter disabled>Se connecter</button>' : '');

    ob_start();
    ?>
<div class="vitrine" id="ecran-vitrine">
  <header class="v-barre">
    <span class="v-pastille">IFC</span><span class="v-nom-app">IFC Campus</span>
    <span class="v-date"><?php echo $e(lcfirst($date)); ?></span>
    <span class="v-heure" data-horloge><?php echo $e($maintenant->format('H:i')); ?></span>
    <?php echo $haut; ?>
  </header>

  <section class="v-heros" aria-labelledby="v-titre">
    <div class="v-points" aria-hidden="true"></div>
    <div class="v-formes" aria-hidden="true">
      <div class="v-forme v-soleil"></div><div class="v-forme v-carre"></div><div class="v-forme v-demi"></div><div class="v-forme v-anneau"></div>
      <div class="v-forme v-etoile"><svg viewBox="0 0 100 100"><path d="M50 0 61 39 100 50 61 61 50 100 39 61 0 50 39 39Z" fill="#0E0E0E"/></svg></div>
    </div>
    <div class="v-heros-texte">
      <span class="v-surtitre"><i></i>Institut Fernand Cocq<?php echo $annee !== '' ? ' · ' . $e($annee) : ''; ?></span>
      <h1 class="v-geant" id="v-titre"><span>IFC</span><span>Campus</span></h1>
      <p>L’espace des enseignants de l’IFC. Tout ce qu’il vous faut pour vos cours, réuni au même endroit.</p>
    </div>
    <?php echo $carte; ?>
  </section>

  <div class="v-defile" aria-hidden="true"><div><?php echo $defile . $defile . $defile; ?></div></div>

  <section class="v-section" aria-labelledby="v-quoi">
    <span class="v-etiquette v-apparait"><b>01</b> · Qu’est-ce qu’IFC Campus ?</span>
    <h2 class="v-grand-texte v-apparait" id="v-quoi"><?php echo $e($phrase); ?><em>Un seul endroit</em>, une <span class="v-rond">seule</span> connexion.</h2>
    <div class="v-etapes">
      <article class="v-etape v-apparait"><span class="v-chiffre">1</span><h3>Vous vous connectez</h3><p>Avec votre compte Microsoft de l’école. Pas de nouveau mot de passe à retenir.</p></article>
      <article class="v-etape v-apparait"><span class="v-chiffre">2</span><h3>Vous voyez votre journée</h3><p><?php echo $encodables ? 'Votre prochain cours, votre local, ce qu’il reste à faire.' : 'Votre prochain cours, votre local, les prochains congés.'; ?> Uniquement vos cours.</p></article>
      <article class="v-etape v-apparait"><span class="v-chiffre">3</span><h3><?php echo $e($etape3[0]); ?></h3><p><?php echo $e($etape3[1]); ?></p></article>
    </div>
  </section>

  <?php if ($tuiles !== ''): ?>
  <section class="v-section v-espaces" aria-labelledby="v-espaces">
    <div class="v-espaces-tete">
      <div><span class="v-etiquette v-apparait"><b>02</b> · Ce que vous trouvez à l’intérieur</span><h2 class="v-apparait" id="v-espaces">Vos espaces</h2></div>
      <?php if (in_array('beta', array_column($espaces, 'statut'), true)): ?>
        <p class="v-apparait">Vous faites partie des testeurs : les espaces marqués « Bêta » ne sont pas encore ouverts à tous. Ils fonctionnent, mais ils peuvent encore changer. Votre avis aide à les améliorer.</p>
      <?php elseif (in_array('dev', array_column($espaces, 'statut'), true)): ?>
        <p class="v-apparait">Un espace marqué « en développement » fonctionne déjà. Il peut encore changer : votre avis aide à l’améliorer.</p>
      <?php endif; ?>
    </div>
    <div class="v-bento"><?php echo $tuiles; ?></div>
  </section>
  <?php endif; ?>

  <?php if ($entrer !== ''): ?>
  <section class="v-final v-apparait" aria-labelledby="v-final">
    <h2 id="v-final"><?php echo $e($entre && $prenom !== '' ? 'Prêt à commencer, ' . $prenom . ' ?' : 'Prêt à commencer ?'); ?></h2>
    <p><?php echo $entre ? ($encodables ? 'Votre accueil vous attend avec votre prochain cours et ce qu’il reste à faire.' : 'Votre accueil vous attend avec vos prochains cours et les congés.') : 'Connectez-vous avec votre compte Microsoft de l’école pour entrer.'; ?></p>
    <?php echo $entrer; ?>
  </section>
  <?php endif; ?>

  <footer class="v-pied">
    <span>IFC Campus · Institut Fernand Cocq · réservé au personnel</span>
    <span>Une question, un souci : le secrétariat de l’IFC.</span>
  </footer>
</div>
    <?php
    return (string) ob_get_clean();
}

/** Écran de passage pendant la connexion automatique (reconnaissance silencieuse, puis page Microsoft). */
function ifcc_passage(): string {
    return '<div class="v-passage" id="ecran-passage" role="status"><div class="v-formes" aria-hidden="true"><div class="v-forme v-soleil"></div>'
        . '<div class="v-forme v-carre"></div><div class="v-forme v-anneau"></div></div><div class="v-passage-texte"><span class="v-pastille">IFC</span>'
        . '<p class="v-passage-titre">Connexion en cours…</p><p>Identification avec votre compte Microsoft de l’école.</p></div></div>';
}

/** Page complète. $etat : voir ifcc_etat(). $adresse : adresse de la page IFC Campus (retour après déconnexion). */
function ifcc_rendu(array $etat, string $adresse, ?DateTimeImmutable $maintenant = null): string {
    $maintenant ??= ifcc_maintenant();
    $mode = $etat['mode'];
    $espaces = ifcc_espaces();
    $statuts = ifcc_statuts_pour($etat);   // un espace en bêta est masqué pour qui n’est pas testeur
    $entre = in_array($mode, ['prof', 'direction'], true);
    $config = $mode === 'invite' && function_exists('ifce_ms_configuration') ? ifce_ms_configuration() : [];
    $limite = !$entre;   // sans session : seul l’horaire peut s’ouvrir (il vérifie lui-même le compte Microsoft)
    $menu = ['accueil' => 'Accueil'];
    if ($espaces['horaires'] !== '' && $statuts['horaires'] !== 'masque') {
        $menu['horaires'] = 'Horaires';
    }
    if ($espaces['evaluations'] !== '' && !$limite && $statuts['evaluations'] !== 'masque') {
        $menu['evaluations'] = 'Évaluations';
    }
    $presences = $statuts['presences'] !== 'masque' ? ifcc_presences($etat, $maintenant) : null;
    if ($presences) {
        $menu['presences'] = 'Présences';
    }
    $compteur = $presences ? count($presences['aEncoder']) : 0;
    $nom = (string) ($etat['nom'] ?? '');
    // Après la déconnexion, la page revient avec « ?sortie » : pas de reconnexion automatique du même compte.
    $sortie = is_user_logged_in() ? wp_logout_url(add_query_arg('sortie', '1', $adresse)) : '';
    $client = function_exists('hifc_reglages') ? hifc_reglages()['client'] : '';
    if ($config) {
        // Retour de la page Microsoft : la page IFC Campus elle-même (adresse déclarée dans Microsoft Entra).
        $config['page'] = $adresse;
        $config['auto'] = !($etat['sortie'] ?? false);
    }
    // Premier écran : la vitrine, ou le passage « On te reconnaît… » pendant la connexion automatique.
    $ecran = $config && $config['auto'] ? 'passage' : 'vitrine';
    $fichier = static fn($f) => esc_url(add_query_arg('ver', IFCC_VERSION, plugins_url('modules/campus/' . $f, HIFC_PRINCIPAL)));
    ob_start();
    ?>
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>IFC Campus</title>
<link rel="stylesheet" href="<?php echo $fichier('da/tokens.css'); ?>">
<link rel="stylesheet" href="<?php echo $fichier('da/composants.css'); ?>">
<link rel="stylesheet" href="<?php echo $fichier('campus.css'); ?>">
<link rel="stylesheet" href="<?php echo $fichier('vitrine.css'); ?>">
<noscript><style>html body #ecran-passage[id]{display:none!important}html body #ecran-vitrine[id]{display:block!important}</style></noscript>
<?php if ($config): ?>
<script defer src="<?php echo esc_url($config['msal']); ?>"></script>
<?php endif; ?>
<script defer src="<?php echo $fichier('campus.js'); ?>"></script>
<?php if ($presences): ?>
<link rel="stylesheet" href="<?php echo esc_url(ifcp_fichier('presences.css')); ?>">
<script defer src="<?php echo esc_url(ifcp_fichier('presences.js')); ?>"></script>
<?php endif; ?>
</head>
<body data-ecran="<?php echo esc_attr($ecran); ?>">
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-accueil" viewBox="0 0 24 24"><path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></symbol>
  <symbol id="i-horaires" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="1"/><path d="M4 10h16M9 3v4M15 3v4"/></symbol>
<?php if (isset($menu['evaluations'])): ?>
  <symbol id="i-evaluations" viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></symbol>
<?php endif; ?>
<?php if ($presences): ?>
  <symbol id="i-presences" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 4v16M4 9h16M12 12v5M15 14.5h3"/></symbol>
<?php endif; ?>
  <symbol id="i-fleche" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
</svg>

<?php if ($ecran === 'passage'): echo ifcc_passage(); endif; ?>
<?php echo ifcc_vitrine($etat, $menu, $presences, $statuts, $config, $sortie, $maintenant); ?>

<div class="appli" id="ecran-appli" data-vue="accueil" data-client="<?php echo esc_attr($client); ?>"
  data-sortie="<?php echo esc_url($sortie); ?>"<?php echo $entre ? '' : ' hidden'; ?>>
  <nav class="cote-nav" aria-label="Espaces">
    <button type="button" class="ifc-marque marque-bouton" data-vitrine title="Revenir à la page d’arrivée" aria-label="Revenir à la page d’arrivée">IFC</button>
    <?php foreach ($menu as $id => $titre): ?>
      <a href="#<?php echo esc_attr($id); ?>" data-vue="<?php echo esc_attr($id); ?>"><?php echo ifcc_icone($id) . esc_html($titre)
          . (ifcc_en_test($statuts[$id] ?? '') ? '<span class="marque-dev">' . ($statuts[$id] === 'beta' ? 'bêta' : 'en dév.') . '</span>' : '') . ifcc_compteur($id, $compteur); ?></a>
    <?php endforeach; ?>
    <div class="bas">
      <?php if ($entre): ?>
        <span class="initiales" title="<?php echo esc_attr($nom); ?>"><?php echo esc_html(ifcc_initiales($nom)); ?></span>
        <button type="button" class="btn btn--lien" data-sortir>Se déconnecter</button>
      <?php endif; ?>
    </div>
  </nav>

  <header class="ifc-entete">
    <button type="button" class="ifc-marque marque-bouton" data-vitrine title="Revenir à la page d’arrivée" aria-label="Revenir à la page d’arrivée">IFC</button><span class="ifc-app">IFC Campus</span>
    <?php if ($entre): ?>
      <div class="compte"><span class="initiales" aria-label="<?php echo esc_attr($nom); ?>"><?php echo esc_html(ifcc_initiales($nom)); ?></span>
        <button type="button" class="btn btn--lien" data-sortir>Se déconnecter</button></div>
    <?php endif; ?>
  </header>

  <section class="vue" id="vue-accueil" aria-labelledby="titre-accueil">
    <div class="accueil">
      <div class="page-tete">
        <div><div class="fil"><?php echo esc_html(ifcc_date_longue($maintenant)); ?></div>
          <h1 class="page-titre" id="titre-accueil"><?php echo esc_html($entre && ($etat['prenom'] ?? '') !== '' ? 'Bonjour ' . $etat['prenom'] : 'IFC Campus'); ?></h1></div>
        <?php if ($entre): ?><div class="page-actions"><span>Compte : <?php echo esc_html($nom); ?></span></div><?php endif; ?>
      </div>
      <?php if ($mode === 'prof'): ?>
        <?php $rappels = ifcc_bloc_rappels($presences, $maintenant); if ($rappels !== ''): ?><div class="colonnes colonnes--seule"><div class="bloc"><?php echo $rappels; ?></div></div><?php endif; ?>
        <div class="colonnes">
          <div class="bloc" aria-labelledby="t-cours"><?php echo ifcc_bloc_cours($etat, $maintenant); ?></div>
          <div class="cote">
            <?php $traiter = isset($menu['evaluations']) ? ifcc_bloc_a_traiter($etat) : ''; if ($traiter !== ''): ?><div class="bloc" aria-labelledby="t-traiter"><?php echo $traiter; ?></div><?php endif; ?>
            <?php $conges = ifcc_bloc_conges($maintenant); if ($conges !== ''): ?><div class="bloc" aria-labelledby="t-conges"><?php echo $conges; ?></div><?php endif; ?>
          </div>
        </div>
      <?php else: ?>
        <div class="colonnes">
          <div class="bloc">
            <?php if ($mode === 'direction'): ?>
              <p class="bandeau" role="status">Compte de la direction : l’accueil personnel est réservé aux enseignants. Les espaces s’ouvrent normalement.</p>
            <?php else: ?>
              <p class="bandeau bandeau--attention" role="status">Votre compte Microsoft n’est pas encore relié à votre fiche GIPS. Vous pouvez ouvrir votre horaire ; la direction s’occupe du reste.</p>
            <?php endif; ?>
          </div>
          <div class="cote"><?php $conges = ifcc_bloc_conges($maintenant); if ($conges !== ''): ?><div class="bloc" aria-labelledby="t-conges"><?php echo $conges; ?></div><?php endif; ?></div>
        </div>
      <?php endif; ?>
    </div>
  </section>

  <?php if (isset($menu['horaires'])): ?>
  <section class="vue vue--cadre" id="vue-horaires" hidden aria-label="Mes horaires"><?php echo ifcc_bandeau_dev('horaires', $statuts); ?><iframe title="Mes horaires" data-src="<?php echo esc_url($espaces['horaires']); ?>"></iframe></section>
  <?php endif; ?>
  <?php if (isset($menu['evaluations'])): ?>
  <section class="vue vue--cadre" id="vue-evaluations" hidden aria-label="Mes évaluations"><?php echo ifcc_bandeau_dev('evaluations', $statuts); ?><iframe title="Mes évaluations" data-src="<?php echo esc_url($espaces['evaluations']); ?>"></iframe></section>
  <?php endif; ?>
  <?php if (isset($menu['presences'])): ?>
  <section class="vue" id="vue-presences" hidden aria-label="Présences" data-api="<?php echo esc_url(rest_url('ifc-campus/v1/')); ?>"
    data-nonce="<?php echo esc_attr(wp_create_nonce('wp_rest')); ?>"><?php echo ifcc_bandeau_dev('presences', $statuts); ?><div class="presences" id="presences-app"><p class="vide">Chargement des présences…</p></div></section>
  <?php endif; ?>

  <nav class="onglets" aria-label="Espaces" style="--n:<?php echo count($menu); ?>">
    <?php foreach ($menu as $id => $titre): ?>
      <a href="#<?php echo esc_attr($id); ?>" data-vue="<?php echo esc_attr($id); ?>"><?php echo ifcc_icone($id) . esc_html($titre) . ifcc_compteur($id, $compteur)
          . (ifcc_en_test($statuts[$id] ?? '') ? '<span class="point-dev" aria-hidden="true"></span><span class="cache">, ' . ($statuts[$id] === 'beta' ? 'bêta' : 'en développement') . '</span>' : ''); ?></a>
    <?php endforeach; ?>
  </nav>
</div>
</body>
</html>
    <?php
    return (string) ob_get_clean();
}

/* ---------- réglages : relier les fiches GIPS aux noms de l’horaire ---------- */

add_action('admin_menu', function () {
    add_options_page('IFC Campus', 'IFC Campus', 'manage_options', 'ifc-campus', 'ifcc_ecran_reglages');
});

/** Garde les choix valables : « » = automatique (rien d’enregistré), « - » = pas dans l’horaire, sinon un nom de l’horaire (unique). */
function ifcc_enregistrer_correspondances(array $choix, array $enseignants, array $noms, ?array &$doublons = null): array {
    $garde = [];
    $pris = [];
    $doublons = [];
    foreach ($choix as $id => $nom) {
        $id = (string) $id;
        $nom = is_string($nom) ? $nom : '';
        if (!isset($enseignants[$id])) {
            continue;
        }
        if ($nom === '-') {
            $garde[$id] = '-';
            continue;
        }
        if (in_array($nom, $noms, true)) {
            if (isset($pris[$nom])) {
                $doublons[$nom] = true;
                continue;
            }
            $pris[$nom] = $id;
            $garde[$id] = $nom;
        }
    }
    update_option(IFCC_CORRESPONDANCES, $garde, false);
    return $garde;
}

function ifcc_ecran_reglages(): void {
    if (!current_user_can('manage_options')) {
        return;
    }
    $organisation = function_exists('ifce_organisation') ? ifce_organisation() : [];
    $enseignants = $organisation['enseignants'] ?? [];
    $noms = ifcc_noms_horaire(ifcc_horaire());
    echo '<div class="wrap"><h1>IFC Campus</h1>';
    $page = ifcc_page_campus();
    echo '<p>Page de l’appli : ' . ($page ? '<a href="' . esc_url(get_permalink($page)) . '">' . esc_html(get_permalink($page)) . '</a>'
        : 'aucune. Créez une page publiée avec le code court <code>[ifc_campus]</code> (adresse prévue : <code>/ifc-campus/</code>).') . '</p>';
    if ($page) {
        echo '<p>Connexion Microsoft en plein écran : cette adresse doit être déclarée dans Microsoft Entra (Inscriptions d’applications &gt; '
            . 'Authentification &gt; Application monopage), exactement comme ceci : <code>' . esc_html(get_permalink($page)) . '</code>. '
            . 'Garder aussi <code>' . esc_html(plugins_url('app/redirection.html', HIFC_PRINCIPAL)) . '</code> (Mes horaires, Mes évaluations, reconnaissance silencieuse).</p>';
    }
    // État des espaces, montré aux enseignants (vitrine, menu, bandeau en haut de l’espace).
    if (isset($_POST['ifcc_statuts_nonce']) && wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['ifcc_statuts_nonce'])), 'ifcc_statuts')) {
        ifcc_enregistrer_statuts((array) wp_unslash($_POST['statut'] ?? []));
        echo '<div class="notice notice-success"><p>État des espaces enregistré.</p></div>';
    }
    $statuts = ifcc_statuts();
    echo '<h2>État des espaces</h2><p>« En service » : ouvert à tous les enseignants. « En développement » : ouvert à tous, avec un badge sur la page d’arrivée '
        . 'et un bandeau en haut de l’espace. « Bêta » : ouvert seulement aux testeurs cochés plus bas (et à la direction) ; les autres enseignants ne le voient pas. '
        . '« Masqué » : l’espace disparaît pour tout le monde.</p>'
        . '<p>Les pages du site existantes ne changent pas : <code>/evaluation-ifc/</code> (Mes évaluations) reste ouverte comme avant.</p><form method="post">';
    wp_nonce_field('ifcc_statuts', 'ifcc_statuts_nonce');
    echo '<table class="widefat striped" style="max-width:520px"><tbody>';
    foreach (IFCC_ESPACES as $id => $titre) {
        echo '<tr><td>' . esc_html($titre) . '</td><td><select name="statut[' . esc_attr($id) . ']">';
        foreach (IFCC_STATUTS_VALEURS as $valeur => $libelle) {
            echo '<option value="' . esc_attr($valeur) . '"' . selected($statuts[$id], $valeur, false) . '>' . esc_html($libelle) . '</option>';
        }
        echo '</select></td></tr>';
    }
    echo '</tbody></table>';
    submit_button('Enregistrer l’état des espaces', 'secondary');
    echo '</form>';
    // Testeurs de la version bêta : eux seuls (et la direction) voient les espaces « Bêta ».
    echo '<h2 id="testeurs">Testeurs de la version bêta</h2>';
    if (!$enseignants) {
        echo '<p>Il faut d’abord les enseignants GIPS de l’année, publiés depuis IFC Évaluations.</p>';
    } else {
        if (isset($_POST['ifcc_testeurs_nonce']) && wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['ifcc_testeurs_nonce'])), 'ifcc_testeurs')) {
            ifcc_enregistrer_testeurs(array_keys((array) wp_unslash($_POST['testeur'] ?? [])), $enseignants);
            echo '<div class="notice notice-success"><p>Testeurs enregistrés.</p></div>';
        }
        $testeurs = ifcc_testeurs();
        $tries = $enseignants;
        uasort($tries, static fn($a, $b) => strnatcasecmp(remove_accents($a['nom'] . ' ' . $a['prenom']), remove_accents($b['nom'] . ' ' . $b['prenom'])));
        $beta = array_keys(array_filter($statuts, static fn($s) => $s === 'beta'));
        $n = count($testeurs);
        echo '<p>Les enseignants cochés voient les espaces en « Bêta »' . ($beta ? ' (aujourd’hui : <strong>'
            . esc_html(implode(', ', array_map(static fn($id) => IFCC_ESPACES[$id], $beta))) . '</strong>)' : ' (aucun espace en bêta pour l’instant)')
            . ', avec un badge « Bêta ». Les autres ne les voient pas du tout : ni sur la page d’arrivée, ni dans le menu. '
            . 'La direction les voit toujours. <strong>' . $n . '</strong> testeur' . ($n > 1 ? 's' : '') . ' coché' . ($n > 1 ? 's' : '') . '.</p>';
        echo '<form method="post">';
        wp_nonce_field('ifcc_testeurs', 'ifcc_testeurs_nonce');
        echo '<p><input type="search" placeholder="Chercher un nom" style="min-width:260px" oninput="var q=this.value.toLowerCase();'
            . 'document.querySelectorAll(\'#ifcc-testeurs label\').forEach(function(l){l.hidden=q&amp;&amp;l.textContent.toLowerCase().indexOf(q)&lt;0})"></p>';
        echo '<div id="ifcc-testeurs" style="max-width:900px;max-height:420px;overflow:auto;columns:3 240px;background:#fff;border:1px solid #c3c4c7;padding:10px 12px">';
        foreach ($tries as $id => $p) {
            $coche = in_array((string) $id, $testeurs, true);
            echo '<label style="display:block;break-inside:avoid;padding:2px 0' . ($coche ? ';font-weight:600' : '') . '"><input type="checkbox" name="testeur[' . esc_attr($id) . ']" value="1"'
                . checked($coche, true, false) . '> ' . esc_html($p['nom'] . ' ' . $p['prenom']) . '</label>';
        }
        echo '</div>';
        submit_button('Enregistrer les testeurs', 'secondary');
        echo '</form>';
    }
    echo '<h2>Enseignants et horaire</h2>';
    if (!$enseignants || !$noms) {
        echo '<p>Pour relier les enseignants à l’horaire, il faut l’horaire publié et les enseignants GIPS de l’année publiés depuis IFC Évaluations.</p></div>';
        return;
    }
    if (isset($_POST['ifcc_nonce']) && wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['ifcc_nonce'])), 'ifcc_correspondances')) {
        $doublons = [];
        ifcc_enregistrer_correspondances((array) wp_unslash($_POST['corr'] ?? []), $enseignants, $noms, $doublons);
        echo '<div class="notice notice-success"><p>Correspondances enregistrées.</p></div>';
        if ($doublons) {
            echo '<div class="notice notice-warning"><p>Un même nom d’horaire ne peut pas être attribué à deux enseignants : doublon ignoré pour <strong>'
                . esc_html(implode(', ', array_keys($doublons))) . '</strong>.</p></div>';
        }
    }
    $manuelles = (array) get_option(IFCC_CORRESPONDANCES, []);
    $auto = ifcc_correspondances_auto($enseignants, $noms);
    $retenues = ifcc_correspondances($enseignants, $noms);
    uasort($enseignants, static fn($a, $b) => strnatcasecmp(remove_accents($a['nom'] . ' ' . $a['prenom']), remove_accents($b['nom'] . ' ' . $b['prenom'])));
    $sans = count($enseignants) - count($retenues);
    echo '<p>L’accueil montre à chaque enseignant ses prochains cours. Il faut savoir quel nom de l’horaire correspond à sa fiche GIPS. '
        . 'La plupart sont trouvés automatiquement (même nom, même initiale du prénom). Pour les autres, choisissez le nom ci-dessous.</p>';
    echo '<p><strong>' . count($retenues) . '</strong> enseignants reliés, <strong>' . $sans . '</strong> sans horaire.</p>';
    echo '<form method="post">';
    wp_nonce_field('ifcc_correspondances', 'ifcc_nonce');
    echo '<table class="widefat striped" style="max-width:900px"><thead><tr><th>Fiche GIPS</th><th>Nom dans l’horaire</th></tr></thead><tbody>';
    foreach ($enseignants as $id => $p) {
        $choisi = (string) ($manuelles[$id] ?? '');
        $libelle_auto = isset($auto[$id]) ? 'Automatique : ' . $auto[$id] : 'Automatique : non trouvé';
        echo '<tr' . (isset($retenues[$id]) ? '' : ' style="background:#FBEFD6"') . '><td>' . esc_html($p['nom'] . ' ' . $p['prenom']) . '</td><td>'
            . '<select name="corr[' . esc_attr($id) . ']"><option value="">' . esc_html($libelle_auto) . '</option>'
            . '<option value="-"' . selected($choisi, '-', false) . '>Pas dans l’horaire</option>';
        foreach ($noms as $n) {
            echo '<option value="' . esc_attr($n) . '"' . selected($choisi, $n, false) . '>' . esc_html($n) . '</option>';
        }
        echo '</select></td></tr>';
    }
    echo '</tbody></table>';
    submit_button('Enregistrer');
    echo '</form>';
    $libres = array_diff($noms, $retenues);
    if ($libres) {
        echo '<h2>Noms de l’horaire sans fiche GIPS</h2><p>' . esc_html(implode(' · ', $libres)) . '</p>';
    }
    echo '</div>';
}
