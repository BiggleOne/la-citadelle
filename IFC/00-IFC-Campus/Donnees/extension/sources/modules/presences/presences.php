<?php
// Module Présences d’IFC Campus : listes de présence par UE.
// - Les séances viennent de l’horaire publié (module Horaires), seulement le type « cours ».
// - Les UE, cours et inscrits viennent de l’organisation GIPS publiée (module Évaluations).
// - Le prof encode présent / absent pour ses séances, du jour de la séance jusqu’à 7 jours après.
// - Le secrétariat travaille depuis T: avec la clé Direction : toute case (présent, absent, CM), état d’une séance
//   (« Prof absent », « Pas de cours »), correspondances des codes, rattachement d’une séance déplacée.
// Rien n’est jamais effacé : les marques d’une séance déplacée restent et sont signalées « À vérifier ».
defined('ABSPATH') || exit;

const IFCP_SCHEMA = '1';
const IFCP_DELAI = 7;                                   // jours pendant lesquels le prof peut modifier
const IFCP_CORRESPONDANCES = 'ifcp_correspondances';    // [code horaire normalisé => id groupe GIPS, ou « - » : pas de liste]
const IFCP_VALEURS = ['P', 'A', 'CM'];                  // présent, absent, absence justifiée (CM : secrétariat seulement)
const IFCP_ETATS = ['', 'prof_absent', 'pas_de_cours'];
const IFCP_LIBELLES_ETATS = ['prof_absent' => 'Prof absent', 'pas_de_cours' => 'Pas de cours'];

/* ---------- tables ---------- */

function ifcp_table(string $nom): string {
    global $wpdb;
    return $wpdb->prefix . 'ifcp_' . $nom;
}

function ifcp_installer(): void {
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $charset = $wpdb->get_charset_collate();
    $seances = ifcp_table('seances');
    $marques = ifcp_table('marques');
    $journal = ifcp_table('journal');
    // cle = empreinte de (année, groupe, séance[, étudiant]) : une seule ligne par case, index court sur tous les serveurs.
    dbDelta("CREATE TABLE $seances (
        id bigint unsigned NOT NULL AUTO_INCREMENT,
        cle char(40) NOT NULL,
        annee varchar(9) NOT NULL,
        groupe varchar(40) NOT NULL,
        seance varchar(160) NOT NULL,
        etat varchar(20) NOT NULL DEFAULT '',
        auteur bigint unsigned NOT NULL DEFAULT 0,
        role varchar(12) NOT NULL DEFAULT '',
        modifie datetime NOT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY cle (cle),
        KEY ue (annee, groupe)
    ) $charset;");
    dbDelta("CREATE TABLE $marques (
        id bigint unsigned NOT NULL AUTO_INCREMENT,
        cle char(40) NOT NULL,
        annee varchar(9) NOT NULL,
        groupe varchar(40) NOT NULL,
        seance varchar(160) NOT NULL,
        etudiant varchar(40) NOT NULL,
        valeur varchar(2) NOT NULL,
        auteur bigint unsigned NOT NULL DEFAULT 0,
        role varchar(12) NOT NULL DEFAULT '',
        modifie datetime NOT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY cle (cle),
        KEY ue (annee, groupe)
    ) $charset;");
    dbDelta("CREATE TABLE $journal (
        id bigint unsigned NOT NULL AUTO_INCREMENT,
        quand datetime NOT NULL,
        annee varchar(9) NOT NULL,
        groupe varchar(40) NOT NULL,
        seance varchar(160) NOT NULL,
        etudiant varchar(40) NOT NULL DEFAULT '',
        avant varchar(20) NOT NULL DEFAULT '',
        apres varchar(20) NOT NULL DEFAULT '',
        auteur bigint unsigned NOT NULL DEFAULT 0,
        role varchar(12) NOT NULL DEFAULT '',
        PRIMARY KEY  (id),
        KEY ue (annee, groupe)
    ) $charset;");
    foreach ([$seances, $marques, $journal] as $t) {
        if ($wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $t)) !== $t) {
            return;
        }
    }
    update_option('ifcp_schema', IFCP_SCHEMA, false);
}

// Une mise à jour par ZIP ne relance pas l’activation : le schéma est vérifié au chargement.
add_action('plugins_loaded', function () {
    if (get_option('ifcp_schema') !== IFCP_SCHEMA) {
        ifcp_installer();
    }
});

function ifcp_pret(): bool {
    return get_option('ifcp_schema') === IFCP_SCHEMA && function_exists('ifce_organisation') && function_exists('ifcc_horaire');
}

/* ---------- dates ---------- */

function ifcp_maintenant(): DateTimeImmutable {
    return function_exists('ifcc_maintenant') ? ifcc_maintenant() : new DateTimeImmutable('now', wp_timezone());
}

function ifcp_date_valide($v): bool {
    return is_string($v) && preg_match('/\A(\d{4})-(\d\d)-(\d\d)\z/', $v, $m) === 1 && checkdate((int) $m[2], (int) $m[3], (int) $m[1]);
}

/** Dernier jour où le prof peut encoder ou modifier la séance. */
function ifcp_limite(string $date): string {
    return (new DateTimeImmutable($date, wp_timezone()))->modify('+' . IFCP_DELAI . ' days')->format('Y-m-d');
}

/** La séance est-elle passée (ou en cours de journée et terminée) ? Une séance du jour compte dès sa fin. */
function ifcp_echue(array $s, DateTimeImmutable $maintenant): bool {
    $jour = $maintenant->format('Y-m-d');
    return $s['date'] < $jour || ($s['date'] === $jour && $s['fin'] !== '' && $s['fin'] <= $maintenant->format('H:i'));
}

/* ---------- codes de l’horaire ↔ groupes GIPS ---------- */

/** Code tel qu’écrit dans l’horaire, nettoyé : majuscules, espaces autour des tirets retirés. Sert de clé de correspondance. */
function ifcp_code_net(string $code): string {
    $net = strtoupper(trim(preg_replace('/\s+/', ' ', $code)));
    $net = (string) preg_replace('/\s*-\s*/', '-', $net);
    return (string) preg_replace('/\A([0-9A-Z]+) (\d+-[A-Z])\z/', '$1-$2', $net);
}

/** « 4EAC1-1-A » → « 014EAC1A » (n° d’organisation sur deux chiffres, code, groupe). Chaîne vide si le code ne suit pas la règle. */
function ifcp_code_gips(string $code): string {
    return preg_match('/\A([0-9A-Z]+)-(\d+)-([A-Z])\z/', ifcp_code_net($code), $m) === 1
        ? sprintf('%02d', (int) $m[2]) . $m[1] . $m[3] : '';
}

/**
 * Toutes les UE qui ont des séances « cours » dans l’horaire publié, reliées à leur groupe GIPS.
 * Le code de l’UE est sur la fiche du cours (ues[].code) ; sur la séance, « code » est souvent l’abréviation du cours.
 * @return array ['ues' => [groupe => ['seances' => [cle => séance], 'cours' => [...]]], 'sans_groupe' => [code => …]]
 */
function ifcp_index(bool $relire = false): array {
    static $index = null;
    if ($index !== null && !$relire) {
        return $index;
    }
    $index = ['ues' => [], 'sans_groupe' => []];
    $horaire = function_exists('ifcc_horaire') ? ifcc_horaire() : [];
    $organisation = function_exists('ifce_organisation') ? ifce_organisation() : [];
    if (!$horaire || !$organisation) {
        return $index;
    }
    $cours = [];
    foreach ((array) ($horaire['ues'] ?? []) as $u) {
        if (is_array($u) && isset($u['id'])) {
            $cours[(string) $u['id']] = $u;
        }
    }
    $sections = [];
    foreach ((array) ($horaire['sections'] ?? []) as $s) {
        if (is_array($s) && isset($s['id'])) {
            $sections[(string) $s['id']] = (string) (($s['court'] ?? '') ?: ($s['nom'] ?? '') ?: $s['id']);
        }
    }
    $manuelles = get_option(IFCP_CORRESPONDANCES, []);
    $manuelles = is_array($manuelles) ? $manuelles : [];
    foreach ((array) ($horaire['seances'] ?? []) as $s) {
        if (!is_array($s) || (string) ($s['type'] ?? 'cours') !== 'cours' || !ifcp_date_valide($s['date'] ?? null)) {
            continue;
        }
        $id_cours = (string) ($s['ue'] ?? '');
        if ($id_cours === '' || preg_match('/#hl\d*\z/', $id_cours)) {
            continue;   // « Hors légende » (aide à la réussite…) : pas une UE
        }
        $c = $cours[$id_cours] ?? [];
        $code_cours = (string) ($c['code'] ?? '');
        $code_seance = (string) ($s['code'] ?? '');
        $code = ifcp_code_gips($code_cours) !== '' ? $code_cours : (ifcp_code_gips($code_seance) !== '' ? $code_seance : ($code_cours ?: $code_seance));
        $net = ifcp_code_net($code);
        if ($net === '') {
            continue;
        }
        $groupe = (string) ($manuelles[$net] ?? '');
        if ($groupe === '-') {
            continue;   // réglé « pas de liste de présence »
        }
        if ($groupe === '' || !isset($organisation['groupes'][$groupe])) {
            $groupe = ifcp_code_gips($code);
        }
        $noms_sections = array_values(array_map(static fn($x) => $sections[(string) $x] ?? (string) $x, (array) ($s['sections'] ?? [])));
        if ($groupe === '' || !isset($organisation['groupes'][$groupe])) {
            $sg = &$index['sans_groupe'][$net];
            $sg ??= ['code' => $net, 'libelle' => (string) (($c['libelle'] ?? '') ?: ($c['nom'] ?? '')), 'sections' => [], 'seances' => 0,
                'propose' => ifcp_code_gips($code)];
            $sg['seances']++;
            $sg['sections'] = array_values(array_unique(array_merge($sg['sections'], $noms_sections)));
            unset($sg);
            continue;
        }
        $court = $code_seance !== '' && ifcp_code_gips($code_seance) === '' ? $code_seance : '';
        $profs = array_values(array_filter(array_map('strval', (array) ($s['profs'] ?? [])), static fn($p) => trim($p) !== ''));
        $cle_base = $id_cours . '|' . $s['date'] . '|' . (string) ($s['debut'] ?? '');
        $ue = &$index['ues'][$groupe];
        $ue ??= ['groupe' => $groupe, 'code' => $net, 'seances' => [], 'cours' => [], 'sections' => []];
        $cle = $cle_base;
        if (isset($ue['seances'][$cle])) {
            $disc = trim((string) ($s['id'] ?? ''));
            $n = 2;
            $cle = $disc !== '' ? $cle_base . '|' . $disc : $cle_base . '|' . $n;
            while (isset($ue['seances'][$cle])) {
                $cle = $cle_base . '|' . (++$n);
            }
            if (strlen($cle) > 160) {
                $cle = substr($cle_base, 0, 147) . '|' . substr(sha1($cle), 0, 12);
            }
        }
        $ue['seances'][$cle] = [
            'cle' => $cle, 'date' => $s['date'], 'debut' => (string) ($s['debut'] ?? ''), 'fin' => (string) ($s['fin'] ?? ''),
            'cours' => $id_cours, 'nom' => (string) (($c['nom'] ?? '') ?: $id_cours), 'court' => $court,
            'profs' => $profs, 'local' => (string) ($s['local'] ?? ''),
        ];
        $ue['cours'][$id_cours] ??= ['id' => $id_cours, 'nom' => (string) (($c['nom'] ?? '') ?: $id_cours), 'court' => $court, 'profs' => []];
        $ue['cours'][$id_cours]['profs'] = array_values(array_unique(array_merge($ue['cours'][$id_cours]['profs'], $profs)));
        $ue['sections'] = array_values(array_unique(array_merge($ue['sections'], $noms_sections)));
        unset($ue);
    }
    foreach ($index['ues'] as &$ue) {
        uasort($ue['seances'], static fn($a, $b) => strcmp($a['date'] . $a['debut'], $b['date'] . $b['debut']));
        $ue['cours'] = array_values($ue['cours']);
    }
    unset($ue);
    ksort($index['ues']);
    ksort($index['sans_groupe']);
    return $index;
}

/* ---------- étudiants et marques ---------- */

/** Inscrits GIPS du groupe, triés nom puis prénom, avec leurs dates d’inscription et de sortie. */
function ifcp_etudiants(array $groupe, array $organisation): array {
    $liste = [];
    foreach ((array) ($groupe['inscrits'] ?? []) as $id => $i) {
        $p = $organisation['etudiants'][$id] ?? null;
        if (!$p) {
            continue;
        }
        $liste[] = ['id' => (string) $id, 'nom' => (string) $p['nom'], 'prenom' => (string) $p['prenom'],
            'inscrit' => $i['inscrit'] ?? null, 'sorti' => $i['sorti'] ?? null,
            'tri' => function_exists('ifce_cle_tri') ? ifce_cle_tri($p) : remove_accents($p['nom'] . ' ' . $p['prenom'])];
    }
    usort($liste, static fn($a, $b) => strnatcasecmp($a['tri'], $b['tri']));
    return array_map(static fn($e) => array_diff_key($e, ['tri' => true]), $liste);
}

/** L’étudiant fait-il partie du groupe ce jour-là ? (avant son inscription ou dès sa sortie : non) */
function ifcp_inscrit_le(array $etudiant, string $date): bool {
    return !(($etudiant['inscrit'] ?? null) && $etudiant['inscrit'] > $date) && !(($etudiant['sorti'] ?? null) && $etudiant['sorti'] <= $date);
}

function ifcp_annee(): string {
    return (string) (ifce_organisation()['annee'] ?? '');
}

/** Marques et états d’une UE : ['marques' => [séance => [étudiant => ['v','role','le']]], 'seances' => [séance => [...]]]. */
function ifcp_lire_ue(string $annee, string $groupe): array {
    global $wpdb;
    $resultat = ['marques' => [], 'seances' => []];
    $lignes = $wpdb->get_results($wpdb->prepare('SELECT seance, etudiant, valeur, role, modifie FROM ' . ifcp_table('marques')
        . ' WHERE annee = %s AND groupe = %s', $annee, $groupe), ARRAY_A) ?: [];
    foreach ($lignes as $l) {
        $resultat['marques'][$l['seance']][$l['etudiant']] = ['v' => $l['valeur'], 'role' => $l['role'], 'le' => $l['modifie']];
    }
    $lignes = $wpdb->get_results($wpdb->prepare('SELECT seance, etat, auteur, role, modifie FROM ' . ifcp_table('seances')
        . ' WHERE annee = %s AND groupe = %s', $annee, $groupe), ARRAY_A) ?: [];
    foreach ($lignes as $l) {
        $resultat['seances'][$l['seance']] = ['etat' => $l['etat'], 'role' => $l['role'], 'le' => $l['modifie'], 'auteur' => (int) $l['auteur']];
    }
    return $resultat;
}

/**
 * Une séance est encodée quand elle a un état (« Prof absent », « Pas de cours ») ou quand chaque étudiant inscrit ce jour-là
 * a une marque. Sans étudiant inscrit ce jour-là, il n’y a rien à encoder.
 */
function ifcp_statut_seance(array $s, array $etudiants, array $lu, DateTimeImmutable $maintenant): array {
    $etat = (string) ($lu['seances'][$s['cle']]['etat'] ?? '');
    $actifs = array_filter($etudiants, static fn($e) => ifcp_inscrit_le($e, $s['date']));
    $marques = $lu['marques'][$s['cle']] ?? [];
    $faites = count(array_filter($actifs, static fn($e) => isset($marques[$e['id']])));
    $encodee = $etat !== '' || ($actifs && $faites === count($actifs));
    $echue = ifcp_echue($s, $maintenant);
    $limite = ifcp_limite($s['date']);
    return [
        'etat' => $etat, 'encodee' => $encodee, 'echue' => $echue, 'limite' => $limite,
        'aEncoder' => $echue && !$encodee && (bool) $actifs,
        'retard' => $echue && !$encodee && $actifs && $maintenant->format('Y-m-d') > $limite,
        'actifs' => count($actifs), 'faites' => $faites,
    ];
}

/** Séances encodées (marques ou état) qui n’existent plus dans l’horaire : à vérifier par le secrétariat. */
function ifcp_orphelines(array $ue, array $lu): array {
    $connues = $ue['seances'] ?? [];
    $orphelines = [];
    foreach (array_unique(array_merge(array_keys($lu['marques']), array_keys($lu['seances']))) as $cle) {
        if (isset($connues[$cle])) {
            continue;
        }
        $etat = (string) ($lu['seances'][$cle]['etat'] ?? '');
        $n = count($lu['marques'][$cle] ?? []);
        if (!$n && $etat === '') {
            continue;
        }
        [$cours, $date, $debut] = array_pad(explode('|', (string) $cle, 4), 3, '');
        $orphelines[] = ['cle' => (string) $cle, 'cours' => $cours, 'date' => $date, 'debut' => $debut, 'marques' => $n,
            'etat' => $etat, 'valeurs' => array_map(static fn($m) => $m['v'], $lu['marques'][$cle] ?? [])];
    }
    usort($orphelines, static fn($a, $b) => strcmp($a['date'] . $a['debut'], $b['date'] . $b['debut']));
    return $orphelines;
}

/** Écrit les marques d’une séance et en garde la trace. $marques : [étudiant => valeur, « » = effacer]. Renvoie le nombre de changements, ou null en cas d’erreur SQL. */
function ifcp_ecrire_marques(string $annee, string $groupe, string $seance, array $marques, int $auteur, string $role): ?int {
    global $wpdb;
    $table = ifcp_table('marques');
    $avant = ifcp_lire_ue($annee, $groupe)['marques'][$seance] ?? [];
    $maintenant = current_time('mysql');
    $changes = 0;
    foreach ($marques as $etudiant => $valeur) {
        $etudiant = (string) $etudiant;
        $ancien = (string) ($avant[$etudiant]['v'] ?? '');
        if ($ancien === $valeur && ($valeur === '' || ($avant[$etudiant]['role'] ?? '') === $role)) {
            continue;
        }
        $cle = sha1($annee . "\n" . $groupe . "\n" . $seance . "\n" . $etudiant);
        if ($valeur === '') {
            $ok = $wpdb->delete($table, ['cle' => $cle]);
        } else {
            $ok = $wpdb->replace($table, ['cle' => $cle, 'annee' => $annee, 'groupe' => $groupe, 'seance' => $seance, 'etudiant' => $etudiant,
                'valeur' => $valeur, 'auteur' => $auteur, 'role' => $role, 'modifie' => $maintenant]);
        }
        if ($ok === false) {
            return null;
        }
        if ($ancien !== $valeur) {
            ifcp_journaliser($annee, $groupe, $seance, $etudiant, $ancien, $valeur, $auteur, $role);
            $changes++;
        }
    }
    return $changes;
}

function ifcp_ecrire_seance(string $annee, string $groupe, string $seance, string $etat, int $auteur, string $role): bool {
    global $wpdb;
    $avant = (string) (ifcp_lire_ue($annee, $groupe)['seances'][$seance]['etat'] ?? '');
    $ok = $wpdb->replace(ifcp_table('seances'), ['cle' => sha1($annee . "\n" . $groupe . "\n" . $seance), 'annee' => $annee, 'groupe' => $groupe,
        'seance' => $seance, 'etat' => $etat, 'auteur' => $auteur, 'role' => $role, 'modifie' => current_time('mysql')]);
    if ($ok === false) {
        return false;
    }
    if ($avant !== $etat) {
        ifcp_journaliser($annee, $groupe, $seance, '', $avant ?: 'normal', $etat ?: 'normal', $auteur, $role);
    }
    return true;
}

function ifcp_journaliser(string $annee, string $groupe, string $seance, string $etudiant, string $avant, string $apres, int $auteur, string $role): void {
    global $wpdb;
    $wpdb->insert(ifcp_table('journal'), ['quand' => current_time('mysql'), 'annee' => $annee, 'groupe' => $groupe, 'seance' => $seance,
        'etudiant' => $etudiant, 'avant' => $avant, 'apres' => $apres, 'auteur' => $auteur, 'role' => $role]);
}

/* ---------- le prof connecté ---------- */

/** Session d’essai ouverte par la direction (lecture seule) ? */
function ifcp_est_essai(): bool {
    return function_exists('ifce_essai_session') && ifce_essai_session() !== '';
}

/** ['gips', 'nom' (nom dans l’horaire)] du prof connecté par Microsoft, ou null. */
function ifcp_prof(): ?array {
    if (!function_exists('ifcc_etat')) {
        return null;
    }
    $etat = ifcc_etat();
    if (($etat['mode'] ?? '') !== 'prof') {
        return null;
    }
    $nom = ifcp_nom_horaire((string) $etat['gips']);
    return $nom === '' ? null : ['gips' => (string) $etat['gips'], 'nom' => $nom, 'prenom' => (string) ($etat['prenom'] ?? '')];
}

function ifcp_nom_horaire(string $gips): string {
    if ($gips === '' || !function_exists('ifcc_correspondances')) {
        return '';
    }
    return (string) (ifcc_correspondances(ifce_organisation()['enseignants'] ?? [], ifcc_noms_horaire(ifcc_horaire()))[$gips] ?? '');
}

/** Le prof peut-il encoder cette séance aujourd’hui ? */
function ifcp_prof_peut(array $s, string $nom, DateTimeImmutable $maintenant): bool {
    $jour = $maintenant->format('Y-m-d');
    return in_array($nom, $s['profs'], true) && $s['date'] <= $jour && $jour <= ifcp_limite($s['date']);
}

/** Les UE où le nom de l’horaire donne au moins une séance. */
function ifcp_ues_du_prof(string $nom): array {
    return array_filter(ifcp_index()['ues'], static function ($ue) use ($nom) {
        foreach ($ue['seances'] as $s) {
            if (in_array($nom, $s['profs'], true)) {
                return true;
            }
        }
        return false;
    });
}

/**
 * Vue d’ensemble pour un prof : ses UE (passées, en cours, à venir) et ses séances à encoder.
 * Seules ses séances comptent ; les étudiants ne sont pas nommés ici.
 */
function ifcp_resume_prof(string $nom, ?DateTimeImmutable $maintenant = null): array {
    $maintenant ??= ifcp_maintenant();
    $jour = $maintenant->format('Y-m-d');
    $organisation = ifce_organisation();
    $annee = (string) ($organisation['annee'] ?? '');
    $ues = [];
    $a_encoder = [];
    $du_jour = [];
    $verrouillees = 0;
    foreach (ifcp_ues_du_prof($nom) as $groupe => $ue) {
        $g = $organisation['groupes'][$groupe];
        $etudiants = ifcp_etudiants($g, $organisation);
        $lu = ifcp_lire_ue($annee, $groupe);
        $miennes = array_filter($ue['seances'], static fn($s) => in_array($nom, $s['profs'], true));
        $dates = array_column($miennes, 'date');
        $premiere = min($dates);
        $derniere = max($dates);
        $faites = $manquantes = 0;
        foreach ($miennes as $s) {
            $st = ifcp_statut_seance($s, $etudiants, $lu, $maintenant);
            if ($s['date'] === $jour && $st['actifs']) {
                // Cours du jour : l’appel se fait pendant le cours, sur le téléphone.
                $du_jour[] = ['groupe' => $groupe, 'titre' => (string) $g['titre'], 'cle' => $s['cle'], 'date' => $s['date'], 'debut' => $s['debut'],
                    'fin' => $s['fin'], 'cours' => $s['nom'], 'local' => $s['local'], 'sections' => implode(', ', $ue['sections']),
                    'encodee' => $st['encodee'], 'etat' => $st['etat'], 'faites' => $st['faites'], 'actifs' => $st['actifs']];
            }
            if ($st['encodee']) {
                $faites++;
            }
            if ($st['aEncoder']) {
                $manquantes++;
                if ($st['retard']) {
                    $verrouillees++;
                }
                $a_encoder[] = ['groupe' => $groupe, 'titre' => (string) $g['titre'], 'cle' => $s['cle'], 'date' => $s['date'], 'debut' => $s['debut'],
                    'fin' => $s['fin'], 'cours' => $s['nom'], 'sections' => implode(', ', $ue['sections']), 'limite' => $st['limite'],
                    'verrouillee' => $st['retard'],
                    'jours' => (int) (new DateTimeImmutable($jour, new DateTimeZone('UTC')))->diff(new DateTimeImmutable($st['limite'], new DateTimeZone('UTC')))->format('%r%a')];
            }
        }
        $ues[] = ['groupe' => $groupe, 'titre' => (string) $g['titre'], 'sections' => implode(', ', $ue['sections']),
            'statut' => $derniere < $jour ? 'passe' : ($premiere > $jour ? 'a-venir' : 'en-cours'),
            'premiere' => $premiere, 'derniere' => $derniere, 'seances' => count($miennes),
            'echues' => count(array_filter($miennes, static fn($s) => ifcp_echue($s, $maintenant))), 'encodees' => $faites, 'manquantes' => $manquantes,
            'cours' => array_values(array_unique(array_column($miennes, 'nom')))];
    }
    usort($ues, static fn($a, $b) => strcmp($a['premiere'], $b['premiere']));
    usort($a_encoder, static fn($a, $b) => strcmp($a['date'] . $a['debut'], $b['date'] . $b['debut']));
    usort($du_jour, static fn($a, $b) => strcmp($a['debut'], $b['debut']));
    return ['aujourdhui' => $jour, 'ues' => $ues, 'aEncoder' => $a_encoder, 'jour' => $du_jour,
        'ouvertes' => count($a_encoder) - $verrouillees, 'verrouillees' => $verrouillees, 'delai' => IFCP_DELAI];
}

/**
 * Tableau d’une UE. $prof : nom dans l’horaire du prof qui regarde (null : secrétariat).
 * Le prof ne reçoit que ses propres séances (décision du 07/12/2026) : ni les séances ni les cases de ses collègues.
 */
function ifcp_tableau(string $groupe, ?string $prof = null, ?DateTimeImmutable $maintenant = null): ?array {
    $maintenant ??= ifcp_maintenant();
    $organisation = ifce_organisation();
    $ue = ifcp_index()['ues'][$groupe] ?? null;
    $g = $organisation['groupes'][$groupe] ?? null;
    if (!$ue || !$g) {
        return null;
    }
    $annee = (string) $organisation['annee'];
    $etudiants = ifcp_etudiants($g, $organisation);
    $lu = ifcp_lire_ue($annee, $groupe);
    $essai = $prof !== null && ifcp_est_essai();
    $seances = [];
    $visibles = [];
    foreach ($ue['seances'] as $s) {
        if ($prof !== null && !in_array($prof, $s['profs'], true)) {
            continue;
        }
        $visibles[$s['cle']] = true;
        $st = ifcp_statut_seance($s, $etudiants, $lu, $maintenant);
        $info = $lu['seances'][$s['cle']] ?? [];
        $seances[] = $s + $st + [
            'mienne' => $prof !== null && in_array($prof, $s['profs'], true),
            'modifiable' => $prof === null ? true : (!$essai && ifcp_prof_peut($s, $prof, $maintenant)),
            'par' => ($info['role'] ?? '') !== '' ? ['role' => $info['role'], 'le' => $info['le']] : null,
        ];
    }
    $marques = [];
    foreach ($lu['marques'] as $cle => $liste) {
        if ($prof !== null && !isset($visibles[$cle])) {
            continue;
        }
        foreach ($liste as $etudiant => $m) {
            $marques[$cle][$etudiant] = $prof === null ? $m : ['v' => $m['v'], 'role' => $m['role']];
        }
    }
    return [
        'annee' => $annee, 'aujourdhui' => $maintenant->format('Y-m-d'), 'delai' => IFCP_DELAI, 'essai' => $essai,
        'groupe' => ['id' => $groupe, 'titre' => (string) $g['titre'], 'classe' => (string) $g['classe'], 'code' => $ue['code'],
            'sections' => $ue['sections'], 'debut' => $g['debut'] ?? null, 'fin' => $g['fin'] ?? null],
        'cours' => $prof === null ? $ue['cours'] : array_values(array_filter($ue['cours'], static fn($c) => in_array($prof, $c['profs'], true))),
        'seances' => $seances, 'etudiants' => $etudiants, 'marques' => (object) $marques,
        'orphelines' => $prof === null ? ifcp_orphelines($ue, $lu) : [],
    ];
}

/** Suivi des encodages de toute l’école (secrétariat) : par UE et par prof. */
function ifcp_suivi(?DateTimeImmutable $maintenant = null): array {
    $maintenant ??= ifcp_maintenant();
    $organisation = ifce_organisation();
    $annee = (string) ($organisation['annee'] ?? '');
    $index = ifcp_index();
    $ues = [];
    $profs = [];
    foreach ($index['ues'] as $groupe => $ue) {
        $g = $organisation['groupes'][$groupe];
        $etudiants = ifcp_etudiants($g, $organisation);
        $lu = ifcp_lire_ue($annee, $groupe);
        $c = ['echues' => 0, 'encodees' => 0, 'manquantes' => 0, 'retard' => 0];
        foreach ($ue['seances'] as $s) {
            $st = ifcp_statut_seance($s, $etudiants, $lu, $maintenant);
            if (!$st['echue'] || !$st['actifs']) {
                continue;
            }
            $c['echues']++;
            if ($st['encodee']) {
                $c['encodees']++;
                continue;
            }
            $c['manquantes']++;
            $c['retard'] += $st['retard'] ? 1 : 0;
            foreach ($s['profs'] ?: ['(sans prof)'] as $p) {
                $profs[$p] ??= ['nom' => $p, 'manquantes' => 0, 'retard' => 0, 'seances' => []];
                $profs[$p]['manquantes']++;
                $profs[$p]['retard'] += $st['retard'] ? 1 : 0;
                // Pour prévenir le prof : quoi, quand, et jusqu’à quand il peut encoder lui-même.
                $profs[$p]['seances'][] = ['groupe' => $groupe, 'titre' => (string) $g['titre'], 'sections' => $ue['sections'], 'cle' => $s['cle'],
                    'date' => $s['date'], 'debut' => $s['debut'], 'cours' => $s['nom'], 'limite' => $st['limite'], 'retard' => $st['retard']];
            }
        }
        $dates = array_column($ue['seances'], 'date');
        $ues[] = ['groupe' => $groupe, 'titre' => (string) $g['titre'], 'classe' => (string) $g['classe'], 'sections' => $ue['sections'],
            'cours' => count($ue['cours']), 'profs' => array_values(array_unique(array_merge([], ...array_column($ue['cours'], 'profs')))),
            'seances' => count($ue['seances']), 'premiere' => min($dates), 'derniere' => max($dates),
            'inscrits' => count($etudiants), 'verifier' => count(ifcp_orphelines($ue, $lu))] + $c;
    }
    foreach ($profs as &$p) {
        usort($p['seances'], static fn($a, $b) => strcmp($a['date'] . $a['debut'], $b['date'] . $b['debut']));
    }
    unset($p);
    usort($profs, static fn($a, $b) => [$b['retard'], $b['manquantes'], $a['nom']] <=> [$a['retard'], $a['manquantes'], $b['nom']]);
    $groupes = [];
    foreach ($organisation['groupes'] ?? [] as $id => $g) {
        $groupes[] = ['id' => (string) $id, 'titre' => (string) $g['titre'], 'classe' => (string) $g['classe']];
    }
    return ['annee' => $annee, 'aujourdhui' => $maintenant->format('Y-m-d'), 'delai' => IFCP_DELAI,
        'horaire' => (string) (ifcc_horaire()['maj'] ?? ''), 'gips' => (string) ($organisation['date'] ?? ''),
        'ues' => $ues, 'profs' => array_values($profs), 'sansGroupe' => array_values($index['sans_groupe']),
        'correspondances' => (object) (array) get_option(IFCP_CORRESPONDANCES, []), 'groupes' => $groupes];
}

/* ---------- routes du prof (session WordPress + nonce REST) ---------- */

add_action('rest_api_init', function () {
    // Espace « Bêta » ou « Masqué » dans IFC Campus : les routes se ferment aussi pour qui ne doit pas le voir.
    $prof = static fn() => ifcp_pret() && ifcp_prof() !== null && (!function_exists('ifcc_acces') || ifcc_acces('presences'));
    register_rest_route('ifc-campus/v1', '/presences', ['methods' => 'GET', 'permission_callback' => $prof,
        'callback' => static fn() => ifcp_reponse(ifcp_resume_prof(ifcp_prof()['nom']))]);
    register_rest_route('ifc-campus/v1', '/presences/ue', ['methods' => 'GET', 'permission_callback' => $prof,
        'callback' => 'ifcp_route_ue', 'args' => ['groupe' => ['type' => 'string', 'required' => true]]]);
    register_rest_route('ifc-campus/v1', '/presences/encoder', ['methods' => 'POST', 'permission_callback' => $prof,
        'callback' => 'ifcp_route_encoder']);
    register_rest_route('ifc-campus/v1', '/presences-t', ['methods' => 'POST', 'permission_callback' => '__return_true',
        'callback' => 'ifcp_route_t']);
});

function ifcp_reponse(array $donnees): WP_REST_Response {
    $r = new WP_REST_Response($donnees);
    $r->header('Cache-Control', 'private, no-store');
    return $r;
}

function ifcp_erreur(string $message, int $status = 400): WP_Error {
    return new WP_Error('ifcp_refus', $message, ['status' => $status]);
}

function ifcp_route_ue(WP_REST_Request $requete) {
    return ifcp_ue_prof(ifcp_prof(), (string) $requete->get_param('groupe'));
}

function ifcp_route_encoder(WP_REST_Request $requete) {
    return ifcp_encoder(ifcp_prof(), (array) $requete->get_json_params());
}

/** Tableau d’une UE pour un prof (['nom' => nom dans l’horaire]) : seulement une UE où il a des séances. */
function ifcp_ue_prof(array $prof, string $groupe, ?DateTimeImmutable $maintenant = null) {
    if (!isset(ifcp_ues_du_prof($prof['nom'])[$groupe])) {
        return ifcp_erreur('Cette UE ne fait pas partie de vos cours.', 403);
    }
    return ifcp_reponse(ifcp_tableau($groupe, $prof['nom'], $maintenant));
}

/** Encodage d’une séance par un prof : toutes les vérifications sont ici (séance à son nom, date, délai, état, chaque étudiant). */
function ifcp_encoder(array $prof, array $data, ?DateTimeImmutable $maintenant = null) {
    if (ifcp_est_essai()) {
        return ifcp_erreur('Compte d’essai : consultation seulement, rien n’est enregistré.', 403);
    }
    $groupe = (string) ($data['groupe'] ?? '');
    $cle = (string) ($data['seance'] ?? '');
    $envoi = $data['marques'] ?? null;
    $maintenant ??= ifcp_maintenant();
    $s = ifcp_index()['ues'][$groupe]['seances'][$cle] ?? null;
    if (!$s || !in_array($prof['nom'], $s['profs'], true)) {
        return ifcp_erreur('Cette séance n’est pas à votre nom dans l’horaire.', 403);
    }
    if ($s['date'] > $maintenant->format('Y-m-d')) {
        return ifcp_erreur('Cette séance n’a pas encore eu lieu : vous pourrez l’encoder le jour même.', 403);
    }
    if (!ifcp_prof_peut($s, $prof['nom'], $maintenant)) {
        return ifcp_erreur('Le délai de ' . IFCP_DELAI . ' jours est passé : prévenez le secrétariat pour toute correction.', 403);
    }
    if (!is_array($envoi)) {
        return ifcp_erreur('Liste de présence invalide.');
    }
    $organisation = ifce_organisation();
    $annee = (string) $organisation['annee'];
    $lu = ifcp_lire_ue($annee, $groupe);
    $etat = (string) ($lu['seances'][$cle]['etat'] ?? '');
    if ($etat !== '') {
        return ifcp_erreur('Le secrétariat a noté cette séance « ' . IFCP_LIBELLES_ETATS[$etat] . ' ». Contactez-le si ce n’est pas exact.', 409);
    }
    $existantes = $lu['marques'][$cle] ?? [];
    $a_ecrire = [];
    foreach (ifcp_etudiants($organisation['groupes'][$groupe], $organisation) as $e) {
        if (!ifcp_inscrit_le($e, $s['date'])) {
            continue;
        }
        // Une case corrigée par le secrétariat (dont les CM) ne change plus par l’encodage du prof.
        if (($existantes[$e['id']]['role'] ?? '') === 'secretariat') {
            continue;
        }
        $v = $envoi[$e['id']] ?? null;
        if (!in_array($v, ['P', 'A'], true)) {
            return ifcp_erreur('Indiquez présent ou absent pour chaque étudiant.');
        }
        $a_ecrire[$e['id']] = $v;
    }
    if (ifcp_ecrire_marques($annee, $groupe, $cle, $a_ecrire, get_current_user_id(), 'prof') === null
        || !ifcp_ecrire_seance($annee, $groupe, $cle, '', get_current_user_id(), 'prof')) {
        return ifcp_erreur('Enregistrement impossible sur le serveur. Réessayez ou prévenez le secrétariat.', 500);
    }
    return ifcp_reponse(['ok' => true, 'tableau' => ifcp_tableau($groupe, $prof['nom'], $maintenant)]);
}

/* ---------- page sur T: (clé Direction, comme IFC Évaluations) ---------- */

add_filter('rest_pre_serve_request', static function ($servi, $reponse, $requete) {
    if ($requete->get_route() === '/ifc-campus/v1/presences-t') {
        header('Access-Control-Allow-Origin: *');
        header('Cache-Control: private, no-store');
    }
    return $servi;
}, 20, 3);

function ifcp_route_t(WP_REST_Request $requete) {
    if (!ifcp_pret() || !function_exists('ifce_direction_lot')) {
        return ifcp_erreur('Les présences ne sont pas disponibles sur ce site.', 503);
    }
    $controle = ifce_direction_lot($requete);
    if (is_wp_error($controle)) {
        return $controle;
    }
    $lot = $controle['lot'];
    $auteur = (int) $controle['auteur'];
    $organisation = ifce_organisation();
    if (!$organisation || !ifcc_horaire()) {
        return ifcp_erreur('Il faut l’horaire publié et l’année GIPS publiée sur le site.', 409);
    }
    $annee = (string) $organisation['annee'];
    $groupe = (string) ($lot['groupe'] ?? '');
    $ue = ifcp_index()['ues'][$groupe] ?? null;
    switch ((string) ($lot['action'] ?? '')) {
        case 'suivi':
            return ifcp_reponse(ifcp_suivi());
        case 'ue':
            return $ue ? ifcp_reponse(ifcp_tableau($groupe)) : ifcp_erreur('UE inconnue.', 404);
        case 'marquer':
            if (!$ue || !is_array($lot['marques'] ?? null) || count($lot['marques']) > 2000) {
                return ifcp_erreur('Envoi invalide.');
            }
            $inscrits = $organisation['groupes'][$groupe]['inscrits'] ?? [];
            $par_seance = [];
            foreach ($lot['marques'] as $m) {
                $cle = (string) ($m['seance'] ?? '');
                $etudiant = (string) ($m['etudiant'] ?? '');
                $v = (string) ($m['valeur'] ?? '');
                if (!isset($ue['seances'][$cle]) || !isset($inscrits[$etudiant]) || ($v !== '' && !in_array($v, IFCP_VALEURS, true))) {
                    return ifcp_erreur('Une case envoyée est invalide.');
                }
                $par_seance[$cle][$etudiant] = $v;
            }
            $changes = 0;
            foreach ($par_seance as $cle => $marques) {
                $n = ifcp_ecrire_marques($annee, $groupe, $cle, $marques, $auteur, 'secretariat');
                if ($n === null) {
                    return ifcp_erreur('Enregistrement impossible sur le serveur.', 500);
                }
                $changes += $n;
            }
            return ifcp_reponse(['ok' => true, 'changes' => $changes, 'tableau' => ifcp_tableau($groupe)]);
        case 'seance':
            $cle = (string) ($lot['seance'] ?? '');
            $etat = (string) ($lot['etat'] ?? '');
            if (!$ue || !isset($ue['seances'][$cle]) || !in_array($etat, IFCP_ETATS, true)) {
                return ifcp_erreur('Séance ou état invalide.');
            }
            if (!ifcp_ecrire_seance($annee, $groupe, $cle, $etat, $auteur, 'secretariat')) {
                return ifcp_erreur('Enregistrement impossible sur le serveur.', 500);
            }
            return ifcp_reponse(['ok' => true, 'tableau' => ifcp_tableau($groupe)]);
        case 'rattacher':
            return ifcp_rattacher($annee, $groupe, $ue, (string) ($lot['de'] ?? ''), (string) ($lot['vers'] ?? ''), $auteur);
        case 'correspondances':
            $choix = $lot['correspondances'] ?? null;
            if (!is_array($choix) || count($choix) > 500) {
                return ifcp_erreur('Correspondances invalides.');
            }
            $garde = (array) get_option(IFCP_CORRESPONDANCES, []);
            foreach ($choix as $code => $valeur) {
                $code = ifcp_code_net((string) $code);
                $valeur = (string) $valeur;
                if ($code === '' || strlen($code) > 60) {
                    continue;
                }
                if ($valeur === '') {
                    unset($garde[$code]);
                } elseif ($valeur === '-' || isset($organisation['groupes'][$valeur])) {
                    $garde[$code] = $valeur;
                } else {
                    return ifcp_erreur('Groupe GIPS inconnu : ' . $valeur);
                }
            }
            update_option(IFCP_CORRESPONDANCES, $garde, false);
            ifcp_index(true);
            return ifcp_reponse(ifcp_suivi());
        default:
            return ifcp_erreur('Action inconnue.');
    }
}

/** Rattache les marques d’une séance qui n’existe plus (déplacée dans l’horaire) à une séance de la même UE. */
function ifcp_rattacher(string $annee, string $groupe, ?array $ue, string $de, string $vers, int $auteur) {
    global $wpdb;
    if (!$ue || isset($ue['seances'][$de]) || !isset($ue['seances'][$vers])) {
        return ifcp_erreur('Choisissez une séance à vérifier et une séance de l’horaire.');
    }
    $lu = ifcp_lire_ue($annee, $groupe);
    if (!empty($lu['marques'][$vers]) || ($lu['seances'][$vers]['etat'] ?? '') !== '') {
        return ifcp_erreur('La séance choisie est déjà encodée : corrige-la directement.', 409);
    }
    $anciennes = $lu['marques'][$de] ?? [];
    if (ifcp_ecrire_marques($annee, $groupe, $vers, array_map(static fn($m) => $m['v'], $anciennes), $auteur, 'secretariat') === null) {
        return ifcp_erreur('Enregistrement impossible sur le serveur.', 500);
    }
    if (($lu['seances'][$de]['etat'] ?? '') !== '' && !ifcp_ecrire_seance($annee, $groupe, $vers, $lu['seances'][$de]['etat'], $auteur, 'secretariat')) {
        return ifcp_erreur('Enregistrement impossible sur le serveur.', 500);
    }
    // L’ancienne séance quitte la liste « À vérifier » ; ses lignes restent dans le journal.
    if (ifcp_ecrire_marques($annee, $groupe, $de, array_fill_keys(array_keys($anciennes), ''), $auteur, 'secretariat') === null) {
        return ifcp_erreur('Enregistrement impossible sur le serveur.', 500);
    }
    $wpdb->delete(ifcp_table('seances'), ['cle' => sha1($annee . "\n" . $groupe . "\n" . $de)]);
    ifcp_journaliser($annee, $groupe, $de, '', 'rattachée', $vers, $auteur, 'secretariat');
    return ifcp_reponse(['ok' => true, 'tableau' => ifcp_tableau($groupe)]);
}

/* ---------- appli des enseignants : fichiers ---------- */

function ifcp_fichier(string $nom): string {
    return add_query_arg('ver', defined('IFCC_VERSION') ? IFCC_VERSION : '1', plugins_url('modules/presences/' . $nom, HIFC_PRINCIPAL));
}
