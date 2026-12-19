<?php
defined('ABSPATH') || exit;

add_filter('rest_pre_serve_request', static function ($servi, $reponse, $requete) {
    if (in_array($requete->get_route(), ['/ifc-evaluations/v1/direction-t', '/ifc-evaluations/v1/publier-grille'], true)) {
        header('Access-Control-Allow-Origin: *');
        header('Cache-Control: private, no-store');
    }
    return $servi;
}, 20, 3);

function ifce_cle_direction(): void {
    if (!ifce_direction() || !ifce_secure()) {
        wp_die('Accès réservé.', '', ['response'=>403]);
    }
    check_admin_referer('ifce_cle_direction');
    $cle = bin2hex(random_bytes(32));
    update_option('ifce_cle_direction', ['empreinte'=>hash('sha256', $cle), 'auteur'=>get_current_user_id()], false);
    nocache_headers();
    $html = '<p>Copiez la clé dans les Réglages de la page IFC Évaluations sur T:. Elle sert aussi à publier les grilles.</p><p><input type="text" size="68" readonly value="'
        . esc_attr($cle) . '" aria-label="Clé Direction"></p><p><a href="'
        . esc_url(admin_url('admin.php?page=ifc-evaluations')) . '">Retour à IFC Évaluations</a></p>';
    wp_die($html, 'Clé Direction IFC', ['response'=>200]);
}

function ifce_direction_lot(WP_REST_Request $request) {
    if (!ifce_secure()) {
        return ifce_erreur('La gestion depuis T: est indisponible : le site doit être en https.', 503);
    }
    if (get_option('ifce_schema') !== IFCE_SCHEMA) {
        // Nouvelle version installée, tables pas encore à jour : on dit quoi faire, et pourquoi si l’essai a échoué.
        $raison = (string) get_option('ifce_migration_erreur', '');
        return ifce_erreur('Le site termine l’installation d’IFC Évaluations ' . IFCE_VERSION . ' (tables à mettre à jour). '
            . ($raison !== '' ? 'Échec : ' . $raison . ' ' : '') . 'Ouvrez une fois l’administration WordPress avec un compte administrateur, puis recommencez.', 503);
    }
    $brut = $request->get_body();
    if (strlen($brut) > 90000) {
        return ifce_erreur('Cette publication dépasse 90 Ko d’envoi compressé.', 413);
    }
    $lot = json_decode($brut, true, 12);
    $cle = $lot['cle'] ?? '';
    $autorisation = get_option('ifce_cle_direction', []);
    $auteur = (int) ($autorisation['auteur'] ?? 0);
    if (!is_string($cle) || !preg_match('/\A[a-f0-9]{64}\z/D', $cle)
        || !hash_equals($autorisation['empreinte'] ?? '', hash('sha256', $cle)) || !user_can($auteur, 'manage_options')) {
        return ifce_erreur('Clé Direction refusée.', 403);
    }
    return ['lot'=>$lot,'auteur'=>$auteur];
}

function ifce_etat_organisation(array $lot) {
    $actuelle = ifce_organisation();
    $annee = $lot['annee'] ?? null;
    if ($annee !== null && !ifce_annee_valide($annee)) {
        return ifce_erreur('Année scolaire invalide.');
    }
    $cible = $annee === null ? $actuelle : ifce_organisation($annee);
    $etat = [
        'active'=>$actuelle['annee'] ?? '', 'revision'=>$cible['revision'] ?? 0,
        'date'=>$cible['date'] ?? '', 'groupes'=>count($cible['groupes'] ?? []),
        'etudiants'=>count($cible['etudiants'] ?? []), 'enseignants'=>count($cible['enseignants'] ?? []),
        'demandes'=>ifce_demandes_direction(),
        'comptes'=>ifce_comptes_direction(),
        'essai'=>ifce_essai_etat(),
    ];
    if (isset($lot['gzip'])) {
        $nouveau = ifce_lire_organisation_comprimee($lot['gzip']);
        if (is_wp_error($nouveau)) {
            return $nouveau;
        }
        if ($nouveau['annee'] !== $annee) {
            return ifce_erreur('L’année de l’extrait a changé. Rechargez le fichier.');
        }
        $anciens = $cible['groupes'] ?? [];
        $modifies = [];
        foreach (array_intersect_key($nouveau['groupes'], $anciens) as $id => $groupe) {
            $changements = [];
            foreach (['inscrits'=>'inscriptions','cours'=>'cours, périodes ou attributions','titre'=>'intitulé','debut'=>'début','fin'=>'fin'] as $champ => $libelle) {
                if ($anciens[$id][$champ] !== $groupe[$champ]) {
                    $changements[] = $libelle;
                }
            }
            if ($changements) {
                $modifies[] = $groupe['id'] . ' · ' . implode(', ', $changements);
            }
        }
        $etat['comparaison'] = [
            'ajoutes'=>count(array_diff_key($nouveau['groupes'], $anciens)),
            'absents'=>count(array_diff_key($anciens, $nouveau['groupes'])),
            'modifies'=>count($modifies),
            'details'=>array_slice($modifies, 0, 25),
        ];
    }
    return ifce_reponse($etat);
}

function ifce_lire_organisation_comprimee($gz) {
    if (!is_string($gz) || !function_exists('gzdecode')) {
        return ifce_erreur('L’envoi de l’organisation est invalide.');
    }
    $octets = base64_decode($gz, true);
    $json = $octets === false ? false : @gzdecode($octets, 4000000);
    return ifce_organisation_valider(is_string($json) ? json_decode($json, true, 24) : null);
}

function ifce_publier_organisation(array $lot, int $auteur) {
    $revision = $lot['revision'] ?? null;
    if (!is_int($revision)) {
        return ifce_erreur('Version attendue invalide.');
    }
    $organisation = ifce_lire_organisation_comprimee($lot['gzip'] ?? null);
    if (is_wp_error($organisation)) {
        return $organisation;
    }
    $nom = 'ifce_organisation_' . $organisation['annee'];
    $avant = get_option($nom, null);
    if (($avant['revision'] ?? 0) !== $revision) {
        return ifce_erreur('L’année a changé depuis la vérification. Actualisez la page.', 409);
    }
    $organisation['revision'] = $revision + 1;
    $organisation['auteur'] = $auteur;
    if (!ifce_ecrire_option($nom, $avant, $organisation)) {
        return ifce_erreur('Cette année a changé entre-temps. Actualisez puis réessayez.', 409);
    }
    update_option('ifce_annee_active', $organisation['annee'], false);
    $annees = get_option('ifce_annees', []);
    $annees[$organisation['annee']] = true;
    update_option('ifce_annees', $annees, false);
    return ifce_etat_organisation(['annee'=>$organisation['annee']]);
}

function ifce_direction_action(WP_REST_Request $request) {
    $controle = ifce_direction_lot($request);
    if (is_wp_error($controle)) {
        return $controle;
    }
    $lot = $controle['lot'];
    return match ($lot['action'] ?? '') {
        'actualiser'=>ifce_etat_organisation($lot),
        'publier-organisation'=>ifce_publier_organisation($lot, $controle['auteur']),
        'publier-validations'=>ifce_publier_liaisons($lot['demandes'] ?? null, $controle['auteur']),
        'autorisations'=>ifce_publier_autorisations($lot['adresses'] ?? null),
        'conseil-groupe'=>ifce_conseil_groupe($lot, $controle['auteur']),
        'conseil-decider'=>ifce_conseil_decider($lot, $controle['auteur']),
        'conseil-rouvrir'=>ifce_conseil_rouvrir($lot, $controle['auteur']),
        'saisie-groupe'=>ifce_conseil_groupe($lot, $controle['auteur'], true),
        'saisie-fiche'=>ifce_saisie_direction($lot, $controle['auteur']),
        'encodage-clore'=>ifce_encodage_clore($lot, $controle['auteur']),
        'groupe-remettre-a-zero'=>ifce_groupe_remettre_a_zero($lot, $controle['auteur']),
        'suivi'=>ifce_suivi_annee($lot, $controle['auteur']),
        'essai'=>ifce_essai_regler($lot, $controle['auteur']),
        default=>ifce_erreur('Action Direction inconnue.'),
    };
}
