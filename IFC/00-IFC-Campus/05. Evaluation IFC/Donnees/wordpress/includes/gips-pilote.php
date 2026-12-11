<?php
defined('ABSPATH') || exit;

function ifce_pilote_gips(): array {
    $option = get_option('ifce_gips_pilote', []);
    return is_array($option) ? $option : [];
}

function ifce_identifiant_gips($id): bool {
    return is_string($id) && preg_match('/\A[A-Za-z0-9._-]{1,40}\z/D', $id) === 1;
}

function ifce_personne_gips($ligne): ?array {
    if (!is_array($ligne) || !ifce_identifiant_gips($ligne['id'] ?? null)) {
        return null;
    }
    foreach (['nom', 'prenom'] as $champ) {
        if (!isset($ligne[$champ]) || !is_string($ligne[$champ]) || strlen($ligne[$champ]) > 300) {
            return null;
        }
    }
    $nom = sanitize_text_field($ligne['nom']);
    $prenom = sanitize_text_field($ligne['prenom']);
    // Une personne au nom unique n’a pas de prénom dans GIPS : seul le nom est exigé.
    if ($nom === '') {
        return null;
    }
    return ['id' => $ligne['id'], 'nom' => $nom, 'prenom' => $prenom];
}

function ifce_comptes_gips(): array {
    $comptes = ifce_ms_reglages()['comptes_gips'] ?? get_option('ifce_gips_comptes', []);
    return is_array($comptes) ? $comptes : [];
}

function ifce_compte_wordpress_gips(array $personne, string $tenant) {
    $cle = $tenant . ':' . $personne['id'];
    $login = 'ifce_gips_' . substr(hash('sha256', $cle), 0, 36);
    $compte = get_user_by('login', $login);
    if ($compte) {
        if (get_user_meta($compte->ID, 'ifce_personne_gips', true) !== $cle
            || !is_user_member_of_blog($compte->ID) || user_can($compte, 'manage_options')) {
            return ifce_erreur('Un compte WordPress doit être vérifié par l’administration.', 409);
        }
        return (int) $compte->ID;
    }
    $uid = wp_insert_user([
        'user_login' => $login, 'user_pass' => wp_generate_password(40), 'role' => 'subscriber',
        'display_name' => $personne['prenom'] . ' ' . $personne['nom'],
        'meta_input' => ['ifce_personne_gips' => $cle],
    ]);
    return is_wp_error($uid)
        ? ifce_erreur('Le compte enseignant n’a pas pu être créé. Rechargez la page et réessayez.', 409)
        : (int) $uid;
}
