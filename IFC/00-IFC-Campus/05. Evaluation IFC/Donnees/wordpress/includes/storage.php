<?php
defined('ABSPATH') || exit;

function ifce_table(string $table): string {
    global $wpdb;
    return $wpdb->prefix . 'ifce_' . $table;
}

function ifce_install(): void {
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $charset = $wpdb->get_charset_collate();
    $fiches = ifce_table('fiches');
    $coord = ifce_table('coordination');
    dbDelta("CREATE TABLE $fiches (
        id bigint unsigned NOT NULL AUTO_INCREMENT,
        groupe varchar(50) NOT NULL,
        session_no tinyint unsigned NOT NULL,
        etudiant varchar(40) NOT NULL,
        cours varchar(30) NOT NULL,
        revision bigint unsigned NOT NULL,
        auteur bigint unsigned NOT NULL,
        date_utc datetime NOT NULL,
        contenu longtext NOT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY fiche_revision (groupe,session_no,etudiant,cours,revision)
    ) $charset;");
    dbDelta("CREATE TABLE $coord (
        id bigint unsigned NOT NULL AUTO_INCREMENT,
        groupe varchar(50) NOT NULL,
        revision bigint unsigned NOT NULL,
        cours varchar(30) NOT NULL,
        utilisateur bigint unsigned NOT NULL,
        auteur bigint unsigned NOT NULL,
        date_utc datetime NOT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY groupe_revision (groupe,revision)
    ) $charset;");
    $grilles = ifce_table('grilles');
    $groupes = ifce_table('grilles_groupes');
    dbDelta("CREATE TABLE $grilles (
        ue varchar(60) NOT NULL,
        version int unsigned NOT NULL,
        titre varchar(250) NOT NULL,
        contenu longtext NOT NULL,
        auteur bigint unsigned NOT NULL,
        date_utc datetime NOT NULL,
        PRIMARY KEY  (ue,version)
    ) $charset;");
    dbDelta("CREATE TABLE $groupes (
        groupe varchar(50) NOT NULL,
        ue varchar(60) NOT NULL DEFAULT '',
        version int unsigned NOT NULL,
        fige tinyint unsigned NOT NULL DEFAULT 0,
        PRIMARY KEY  (groupe)
    ) $charset;");
    // Décisions du Conseil des études : une ligne par révision, jamais écrasée.
    $decisions = ifce_table('decisions');
    dbDelta("CREATE TABLE $decisions (
        id bigint unsigned NOT NULL AUTO_INCREMENT,
        groupe varchar(50) NOT NULL,
        session_no tinyint unsigned NOT NULL,
        etudiant varchar(40) NOT NULL,
        revision bigint unsigned NOT NULL,
        auteur bigint unsigned NOT NULL,
        date_utc datetime NOT NULL,
        contenu longtext NOT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY decision_revision (groupe,session_no,etudiant,revision)
    ) $charset;");
    // Signatures des enseignants : une ligne par signature, jamais écrasée ; l’image reste dans cette table privée.
    $signatures = ifce_table('signatures');
    dbDelta("CREATE TABLE $signatures (
        id bigint unsigned NOT NULL AUTO_INCREMENT,
        groupe varchar(50) NOT NULL,
        session_no tinyint unsigned NOT NULL,
        enseignant varchar(40) NOT NULL,
        auteur bigint unsigned NOT NULL,
        date_utc datetime NOT NULL,
        image mediumtext NOT NULL,
        contenu longtext NOT NULL,
        PRIMARY KEY  (id),
        KEY signature_groupe (groupe,session_no,enseignant),
        KEY signature_enseignant (enseignant)
    ) $charset;");
    $erreur = $wpdb->last_error;
    foreach ([$fiches, $coord, $grilles, $groupes, $decisions, $signatures] as $table) {
        if ($wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $wpdb->esc_like($table))) !== $table) {
            // La raison est gardée pour la page T: et l’administration (aucune donnée personnelle).
            update_option('ifce_migration_erreur', 'Table ' . $table . ' non créée' . ($erreur ? ' : ' . substr($erreur, 0, 300) : '') . '.', false);
            return;
        }
    }
    if (ifce_grille_installer_origine()) {
        update_option('ifce_schema', IFCE_SCHEMA, false);
        delete_option('ifce_migration_erreur');
        delete_transient('ifce_migration_essai');
    } else {
        update_option('ifce_migration_erreur', 'Grille d’origine non enregistrée.', false);
    }
}

function ifce_pilot_id(): string {
    $lot = ifce_pilote_gips();
    return $lot ? 'gips-' . $lot['annee'] . '-' . $lot['groupe'] . '-v1' : 'demo-2026-2027-groupe-1-v1';
}

function ifce_fixture(): array {
    static $fixture;
    if ($fixture === null) {
        $fixture = require IFCE_DIR . 'includes/fixture.php';
    }
    $scope = ifce_scope();
    if ($scope) {
        $organisation = ifce_organisation($scope['annee']);
        $groupe = $scope['groupe'];
        $perimetre = $groupe ? ifce_grille_perimetre() : [];
        $ref = !empty($perimetre['disponible']) ? ifce_grille_lire($perimetre['ue'], $perimetre['version']) : null;
        $cours = [];
        foreach ($groupe['cours'] ?? [] as $c) {
            $cours[] = array_diff_key($c, ['enseignants'=>true, 'remplacants'=>true]);
        }
        $ref ??= [
            'code'=>($groupe['dossier'] ?? '') ?: ($groupe['classe'] ?? ''), 'titre'=>$groupe['titre'] ?? 'Évaluations IFC',
            'section'=>$groupe['section'] ?? '', 'cours'=>$cours, 'acquis'=>[], 'criteres'=>[], 'dimensions'=>[],
            'introduction'=>'', 'version'=>0,
        ];
        $ref['annee'] = $scope['annee'];
        foreach ($ref['cours'] as &$c) {
            $organise = $groupe['cours'][$c['id']] ?? [];
            $c['organisees'] = $organise['periodes'] ?? null;
            $c['autonomieAttribuee'] = $organise['autonomie'] ?? null;
        }
        unset($c);
        return ['referentiel'=>$ref,'etudiants'=>ifce_etudiants_actifs($organisation, $groupe)];
    }
    $configuration = $fixture;
    $configuration['referentiel'] = ifce_grille_pilote();
    $lot = ifce_pilote_gips();
    if (!$lot) {
        return $configuration;
    }
    $configuration['etudiants'] = array_map(static fn($p) => [
        'id' => $p['id'], 'matricule' => $p['id'], 'nom' => $p['prenom'] . ' ' . $p['nom']
    ], $lot['etudiants']);
    return $configuration;
}

// Étudiants inscrits à la fin du groupe, ou à la date de l’extrait si le groupe est en cours.
function ifce_etudiants_actifs(array $organisation, array $groupe): array {
    $etudiants = [];
    $date_groupe = !empty($groupe['fin']) && $groupe['fin'] < $organisation['date'] ? $groupe['fin'] : $organisation['date'];
    foreach ($groupe['inscrits'] ?? [] as $id => $i) {
        if (($i['inscrit'] && $i['inscrit'] > $date_groupe) || ($i['sorti'] && $i['sorti'] <= $date_groupe)) {
            continue;
        }
        $personne = $organisation['etudiants'][$id];
        $etudiants[] = ['id'=>$personne['id'],'nom'=>trim($personne['prenom'] . ' ' . $personne['nom']),'matricule'=>$personne['id'],
            'tri'=>ifce_cle_tri($personne)];
    }
    // Ordre alphabétique : nom de famille, puis prénom.
    usort($etudiants, static fn($a, $b) => strnatcasecmp($a['tri'], $b['tri']));
    return array_map(static fn($e) => array_diff_key($e, ['tri'=>true]), $etudiants);
}

// Clé de tri d’une personne GIPS : nom puis prénom, sans accents ni casse.
function ifce_cle_tri(array $personne): string {
    return remove_accents(trim(($personne['nom'] ?? '') . ' ' . ($personne['prenom'] ?? '')));
}

function ifce_empty_fiche(): array {
    return ['valide' => false, 'notes' => (object) [], 'maitrise' => (object) [], 'points' => (object) [], 'revision' => 0];
}

function ifce_fiche_json(array $fiche, int $revision): array {
    foreach (['notes', 'maitrise', 'points'] as $champ) {
        $fiche[$champ] = (object) ($fiche[$champ] ?? []);
    }
    $fiche['revision'] = $revision;
    return $fiche;
}

function ifce_fiche_actuelle(string $etudiant, string $cours, int $session = 1): array {
    global $wpdb;
    $table = ifce_table('fiches');
    $row = $wpdb->get_row($wpdb->prepare(
        "SELECT revision, contenu FROM $table WHERE groupe = %s AND session_no = %d AND etudiant = %s AND cours = %s ORDER BY revision DESC LIMIT 1",
        ifce_cle_groupe(), $session, $etudiant, $cours
    ), ARRAY_A);
    return $row ? ifce_fiche_json(json_decode($row['contenu'], true, 512, JSON_THROW_ON_ERROR), (int) $row['revision'])
        : ifce_empty_fiche();
}

function ifce_inscrire_fiche(string $etudiant, string $cours, int $revision, array $fiche, int $session = 1): bool {
    global $wpdb;
    $silence = $wpdb->suppress_errors(true);
    try {
        return $wpdb->insert(ifce_table('fiches'), [
            'groupe' => ifce_cle_groupe(), 'session_no' => $session, 'etudiant' => $etudiant, 'cours' => $cours,
            'revision' => $revision, 'auteur' => get_current_user_id(), 'date_utc' => current_time('mysql', true),
            'contenu' => wp_json_encode($fiche)
        ], ['%s', '%d', '%s', '%s', '%d', '%d', '%s', '%s']) === 1;
    } finally {
        $wpdb->suppress_errors($silence);
    }
}

function ifce_coordination_actuelle(): array {
    global $wpdb;
    $table = ifce_table('coordination');
    $row = $wpdb->get_row($wpdb->prepare(
        "SELECT revision, cours, utilisateur FROM $table WHERE groupe = %s ORDER BY revision DESC LIMIT 1", ifce_cle_groupe()
    ), ARRAY_A);
    if (!$row) {
        return ['revision' => 0, 'cours' => '', 'utilisateur' => 0];
    }
    $row['revision'] = (int) $row['revision'];
    $row['utilisateur'] = (int) $row['utilisateur'];
    return $row;
}

function ifce_inscrire_coordination(string $cours, int $utilisateur, int $revision): bool {
    global $wpdb;
    $silence = $wpdb->suppress_errors(true);
    try {
        return $wpdb->insert(ifce_table('coordination'), [
            'groupe' => ifce_cle_groupe(), 'revision' => $revision, 'cours' => $cours,
            'utilisateur' => $utilisateur, 'auteur' => get_current_user_id(), 'date_utc' => current_time('mysql', true)
        ], ['%s', '%d', '%s', '%d', '%d', '%s']) === 1;
    } finally {
        $wpdb->suppress_errors($silence);
    }
}
