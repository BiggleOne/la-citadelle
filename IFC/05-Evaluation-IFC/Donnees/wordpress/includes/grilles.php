<?php
defined('ABSPATH') || exit;

function ifce_grille_source(): array {
    static $ref;
    if ($ref === null) {
        $fixture = require IFCE_DIR . 'includes/fixture.php';
        $ref = $fixture['referentiel'];
        $ref['version'] = 1;
    }
    return $ref;
}

function ifce_grille_code($value): string {
    if (!is_string($value)) {
        return '';
    }
    $code = strtoupper(trim(preg_replace('/\s+/', ' ', $value)));
    return preg_match('/\A[A-Z0-9][A-Z0-9. \/_-]{0,59}\z/D', $code) ? $code : '';
}

function ifce_grille_pilote_code(): string {
    return ifce_grille_source()['code'];
}

function ifce_grille_derniere(string $code): int {
    global $wpdb;
    $table = ifce_table('grilles');
    $numero = (int) $wpdb->get_var($wpdb->prepare("SELECT MAX(version) FROM $table WHERE ue = %s", $code));
    return max($numero, $code === ifce_grille_pilote_code() ? 1 : 0);
}

function ifce_grille_lire(string $code, int $version): ?array {
    global $wpdb;
    $table = ifce_table('grilles');
    $json = $wpdb->get_var($wpdb->prepare("SELECT contenu FROM $table WHERE ue = %s AND version = %d", $code, $version));
    return is_string($json) ? json_decode($json, true, 512, JSON_THROW_ON_ERROR) : null;
}

function ifce_grille_installer_origine(): bool {
    global $wpdb;
    $ref = ifce_grille_source();
    if (ifce_grille_lire($ref['code'], 1) !== null) {
        return true;
    }
    $silence = $wpdb->suppress_errors(true);
    try {
        $wpdb->insert(ifce_table('grilles'), [
            'ue'=>$ref['code'],'version'=>1,'titre'=>$ref['titre'],'contenu'=>wp_json_encode($ref),
            'auteur'=>0,'date_utc'=>current_time('mysql', true)
        ], ['%s','%d','%s','%s','%d','%s']);
    } finally {
        $wpdb->suppress_errors($silence);
    }
    return ifce_grille_lire($ref['code'], 1) !== null;
}

function ifce_grille_ues(): array {
    global $wpdb;
    $table = ifce_table('grilles');
    $code = ifce_grille_pilote_code();
    $ues = [$code => ifce_grille_source()['titre']];
    foreach ($wpdb->get_results("SELECT ue, titre FROM $table ORDER BY ue, version", ARRAY_A) as $row) {
        $ues[$row['ue']] = $row['titre'];
    }
    return $ues;
}

function ifce_grille_versions(string $code): array {
    global $wpdb;
    $table = ifce_table('grilles');
    $versions = $wpdb->get_results($wpdb->prepare(
        "SELECT version, auteur, date_utc FROM $table WHERE ue = %s ORDER BY version DESC", $code
    ), ARRAY_A);
    return $versions;
}

function ifce_grille_perimetre(): array {
    global $wpdb;
    $table = ifce_table('grilles_groupes');
    $group = ifce_cle_groupe();
    $cours_gips = ifce_scope()['groupe']['cours'] ?? null;
    $read = $wpdb->prepare("SELECT ue, version, fige FROM $table WHERE groupe = %s", $group);
    $row = $wpdb->get_row($read, ARRAY_A);
    if ($row === null) {
        $groupe = ifce_scope()['groupe'] ?? [];
        $classe = $groupe['classe'] ?? '';
        $ue = !$groupe || $classe === '4AESC' ? ifce_grille_pilote_code()
            : get_option('ifce_grille_code_gips_' . $classe, $groupe['dossier'] ?: 'GIPS-' . $classe);
        $version = ifce_grille_derniere($ue);
        if (!$version || !ifce_grille_cours_correspondent(ifce_grille_lire($ue, $version), $cours_gips)) {
            return ['ue'=>$ue,'version'=>0,'fige'=>false,'disponible'=>false];
        }
        $fiches = ifce_table('fiches');
        $deja = $wpdb->get_var($wpdb->prepare("SELECT id FROM $fiches WHERE groupe = %s LIMIT 1", $group));
        $ancien = $wpdb->suppress_errors(true);
        try {
            $wpdb->insert($table, ['groupe'=>$group,'ue'=>$ue,'version'=>$version,'fige'=>$deja !== null ? 1 : 0], ['%s','%s','%d','%d']);
        } finally {
            $wpdb->suppress_errors($ancien);
        }
        $row = $wpdb->get_row($read, ARRAY_A);
    }
    if (!is_array($row)) {
        return ['ue'=>'','version'=>0,'fige'=>true,'disponible'=>false];
    }
    $ue = $row['ue'] ?: ifce_grille_pilote_code();
    $version = (int) $row['version'];
    return ['ue'=>$ue,'version'=>$version,'fige'=>(bool) $row['fige'],
        'disponible'=>ifce_grille_cours_correspondent(ifce_grille_lire($ue, $version), $cours_gips)];
}

function ifce_grille_cours_correspondent(?array $ref, ?array $cours_gips): bool {
    if (!$ref) {
        return false;
    }
    if ($cours_gips === null) {
        return true;
    }
    $attendus = array_map('strval', array_keys($cours_gips));
    $saisis = array_column($ref['cours'], 'id');
    sort($attendus);
    sort($saisis);
    return $attendus === $saisis;
}

function ifce_grille_pilote(): array {
    $scope = ifce_grille_perimetre();
    return ifce_grille_lire(ifce_grille_pilote_code(), $scope['version']) ?? ifce_grille_source();
}

function ifce_grille_figer(int $version): bool {
    global $wpdb;
    $scope = ifce_grille_perimetre();
    if (!$scope['disponible'] || $scope['version'] !== $version) {
        return false;
    }
    $table = ifce_table('grilles_groupes');
    $wpdb->query($wpdb->prepare("UPDATE $table SET fige = 1 WHERE groupe = %s AND version = %d AND fige = 0", ifce_cle_groupe(), $version));
    $scope = ifce_grille_perimetre();
    return $scope['disponible'] && $scope['fige'] && $scope['version'] === $version;
}

function ifce_grille_compatible(array $ref): bool {
    $source = ifce_grille_lire(ifce_grille_pilote_code(), 1) ?? ifce_grille_source();
    $attendus = array_column($source['cours'], 'id');
    $nouveaux = array_column($ref['cours'], 'id');
    sort($attendus);
    sort($nouveaux);
    return $attendus === $nouveaux;
}

function ifce_grille_affecter(int $version, int $attendue): bool {
    global $wpdb;
    $scope = ifce_grille_perimetre();
    $code = $scope['ue'];
    $ref = ifce_grille_lire($code, $version);
    $cours_gips = ifce_scope()['groupe']['cours'] ?? null;
    if (!$ref || (!$cours_gips && !ifce_grille_compatible($ref)) || !ifce_grille_cours_correspondent($ref, $cours_gips)
        || $scope['fige'] || $scope['version'] !== $attendue) {
        return false;
    }
    if ($version === $attendue) {
        return true;
    }
    $table = ifce_table('grilles_groupes');
    return $wpdb->query($wpdb->prepare(
        "UPDATE $table SET version = %d WHERE groupe = %s AND version = %d AND fige = 0",
        $version, ifce_cle_groupe(), $attendue
    )) === 1;
}

function ifce_grille_texte($val, int $limite, bool $long = false): string {
    if (!is_string($val) || strlen($val) > 4 * $limite) {
        return '';
    }
    return $long ? sanitize_textarea_field($val) : sanitize_text_field($val);
}

function ifce_grille_id($val): string {
    return is_string($val) && preg_match('/\A[A-Za-z0-9][A-Za-z0-9_.-]{0,29}\z/D', $val) ? $val : '';
}

function ifce_grille_lignes($val, int $limite, int $longueur): ?array {
    if (!is_array($val) || count($val) > $limite) {
        return null;
    }
    $rows = [];
    foreach ($val as $ligne) {
        $texte = ifce_grille_texte($ligne, $longueur, true);
        if (!$texte) {
            return null;
        }
        $rows[] = $texte;
    }
    return $rows;
}

function ifce_grille_valider($brut) {
    if (!is_array($brut)) {
        return ifce_erreur('La grille est illisible.');
    }
    $code = ifce_grille_code($brut['code'] ?? null);
    $titre = ifce_grille_texte($brut['titre'] ?? null, 200);
    $section = ifce_grille_texte($brut['section'] ?? null, 180);
    if (!$code || !$titre || !$section || strlen($titre) > 250) {
        return ifce_erreur('Indiquez le code de l’UE, son intitulé et sa section.');
    }
    foreach (['cours'=>35,'acquis'=>35,'criteres'=>180] as $cle=>$max) {
        if (!is_array($brut[$cle] ?? null) || count($brut[$cle]) < 1 || count($brut[$cle]) > $max) {
            return ifce_erreur('Renseignez les cours, acquis et critères. Une des listes est vide ou trop longue.');
        }
    }

    $cours = [];
    foreach ($brut['cours'] as $r) {
        $id = ifce_grille_id($r['id'] ?? null);
        $court = ifce_grille_texte($r['court'] ?? null, 100);
        $nom = ifce_grille_texte($r['nom'] ?? null, 250);
        $periodes = $r['periodes'] ?? null;
        // Autonomie du cours (facultative) : elle compte avec les périodes dans le poids du cours pour la maîtrise.
        $autonomie = $r['autonomie'] ?? null;
        if (!$id || isset($cours[$id]) || !$court || !$nom || !is_int($periodes) || $periodes < 0 || $periodes > 2000
            || ($autonomie !== null && (!is_int($autonomie) || $autonomie < 0 || $autonomie > 2000))) {
            return ifce_erreur('Chaque cours doit avoir un code distinct, un libellé, un intitulé et un volume de périodes valide.');
        }
        $cours[$id] = ['id'=>$id,'court'=>$court,'nom'=>$nom,'periodes'=>$periodes] + ($autonomie !== null ? ['autonomie'=>$autonomie] : []);
    }
    $acquis = [];
    foreach ($brut['acquis'] as $r) {
        $id = ifce_grille_id($r['id'] ?? null);
        $label = ifce_grille_texte($r['titre'] ?? null, 250);
        $texte = ifce_grille_texte($r['texte'] ?? null, 5000, true);
        $points = ifce_grille_lignes($r['points'] ?? [], 50, 5000);
        if (!$id || !$label || !$texte || isset($acquis[$id]) || $points === null) {
            return ifce_erreur('Chaque acquis doit avoir un code distinct, un titre et son texte de référence.');
        }
        $acquis[$id] = ['id'=>$id,'titre'=>$label,'texte'=>$texte,'points'=>$points];
    }
    $criteres = [];
    $requis = [];
    $cours_unique = count($cours) === 1 ? reset($cours)['id'] : null;
    foreach ($brut['criteres'] as $r) {
        $id = ifce_grille_id($r['id'] ?? null);
        $aa = ifce_grille_id($r['acquis'] ?? null);
        $prof = $cours_unique ?? ifce_grille_id($r['cours'] ?? null);
        $texte = ifce_grille_texte($r['texte'] ?? null, 5000, true);
        $origine = ifce_grille_texte($r['origine'] ?? '', 150);
        $autres = $cours_unique === null ? ($r['contributeurs'] ?? []) : [];
        $obligatoire = $r['requis'] ?? null;
        if (!$id || !$texte || isset($criteres[$id]) || !isset($acquis[$aa],$cours[$prof])
            || !is_bool($obligatoire) || !is_array($autres) || count($autres) > 35) {
            return ifce_erreur('Vérifiez les codes, les textes et les rattachements aux acquis et aux cours.');
        }
        $contributeurs = [];
        foreach ($autres as $autre) {
            $autre_id = ifce_grille_id($autre);
            if (!isset($cours[$autre_id]) || $autre_id === $prof) {
                return ifce_erreur('Un cours contributeur doit exister et être différent du cours responsable.');
            }
            $contributeurs[$autre_id] = $autre_id;
        }
        $criteres[$id] = ['id'=>$id,'acquis'=>$aa,'cours'=>$prof,'texte'=>$texte,'origine'=>$origine,
            'requis'=>$obligatoire,'contributeurs'=>array_values($contributeurs)];
        if ($obligatoire) {
            $requis[$aa] = true;
        }
    }
    if (array_diff_key($acquis, $requis)) {
        return ifce_erreur('Chaque acquis doit avoir au moins un critère requis.');
    }
    $dimensions = ifce_grille_lignes($brut['dimensions'] ?? null, 30, 400);
    if (!$dimensions || count($dimensions) !== count(array_unique($dimensions))) {
        return ifce_erreur('Indiquez des critères de maîtrise distincts, un par ligne.');
    }
    // Pondération facultative de la maîtrise : un nombre par critère, total 50. Sans elle, parts égales.
    $ponderations = null;
    if (isset($brut['ponderations'])) {
        $p = $brut['ponderations'];
        if (!is_array($p) || array_values($p) !== $p || count($p) !== count($dimensions)) {
            return ifce_erreur('Donnez une pondération à chaque critère de maîtrise, ou à aucun.');
        }
        $somme = 0.0;
        foreach ($p as $poids) {
            if ((!is_int($poids) && !is_float($poids)) || !is_finite((float) $poids) || $poids <= 0 || $poids > 50) {
                return ifce_erreur('Une pondération de la maîtrise n’est pas valide.');
            }
            $somme += $poids;
        }
        if (abs($somme - 50) > 0.001) {
            return ifce_erreur('Les pondérations de la maîtrise doivent totaliser 50 points.');
        }
        $ponderations = $p;
    }
    $autonomie = $brut['autonomie'] ?? null;
    if (!is_int($autonomie) || $autonomie < 0 || $autonomie > 2000) {
        return ifce_erreur('Le nombre de périodes d’autonomie n’est pas valide.');
    }
    return [
        'section'=>$section,'titre'=>$titre,'code'=>$code,'annee'=>ifce_grille_source()['annee'],
        'autonomie'=>$autonomie,'introduction'=>ifce_grille_texte($brut['introduction'] ?? '', 3000, true),
        'dossierPedagogique'=>ifce_grille_code($brut['dossierPedagogique'] ?? ''),
        'codeGips'=>ifce_grille_id($brut['codeGips'] ?? ''),
        'cours'=>array_values($cours),'acquis'=>array_values($acquis),'criteres'=>array_values($criteres),'dimensions'=>$dimensions
    ] + ($ponderations ? ['ponderations'=>$ponderations] : []);
}

function ifce_grille_creer(array $data, int $attendue, ?int $auteur = null) {
    global $wpdb;
    if (ifce_grille_derniere($data['code']) !== $attendue) {
        return ifce_erreur('Une autre version existe maintenant. Rechargez la grille avant de continuer.', 409);
    }
    $data['version'] = $attendue + 1;
    $ancien = $wpdb->suppress_errors(true);
    try {
        $ok = $wpdb->insert(ifce_table('grilles'), [
            'ue'=>$data['code'],'version'=>$data['version'],'titre'=>$data['titre'],
            'contenu'=>wp_json_encode($data),'auteur'=>$auteur ?? get_current_user_id(),'date_utc'=>current_time('mysql', true)
        ], ['%s','%d','%s','%s','%d','%s']);
    } finally {
        $wpdb->suppress_errors($ancien);
    }
    return $ok === 1 ? $data['version'] : ifce_erreur('La version n’a pas été enregistrée. Rechargez la page.', 409);
}
