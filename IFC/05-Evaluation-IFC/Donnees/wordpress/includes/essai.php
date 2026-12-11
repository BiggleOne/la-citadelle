<?php
defined('ABSPATH') || exit;

// Compte d’essai de la direction : une adresse Microsoft choisie sur T: ouvre, après la connexion Microsoft,
// l’espace d’un professeur de l’année publiée, en lecture seule et pour 7 jours au plus.

function ifce_essai(): array {
    $essai = get_option('ifce_essai', []);
    $organisation = ifce_organisation();
    if (!is_array($essai) || !is_string($essai['adresse'] ?? null) || $essai['adresse'] === ''
        || !is_string($essai['enseignant'] ?? null) || (int) ($essai['expire'] ?? 0) <= time()
        || !$organisation || !isset($organisation['enseignants'][$essai['enseignant']])) {
        return [];
    }
    return $essai;
}

function ifce_essai_empreinte(array $essai): string {
    return hash('sha256', $essai['adresse'] . '|' . $essai['enseignant'] . '|' . $essai['date']);
}

function ifce_essai_etat(): ?array {
    $essai = ifce_essai();
    if (!$essai) {
        return null;
    }
    $p = ifce_organisation()['enseignants'][$essai['enseignant']];
    return ['adresse'=>$essai['adresse'], 'enseignant'=>$essai['enseignant'], 'nom'=>$p['prenom'] . ' ' . $p['nom'],
        'expire'=>gmdate('c', (int) $essai['expire'])];
}

function ifce_essai_regler(array $lot, int $auteur) {
    if (!empty($lot['arreter'])) {
        delete_option('ifce_essai');
        return ifce_reponse(['essai'=>null]);
    }
    $organisation = ifce_organisation();
    if (!$organisation) {
        return ifce_erreur('Publie d’abord l’année depuis Année et comptes.', 409);
    }
    $adresse = ifce_adresse_gips($lot['adresse'] ?? '');
    $prof = $lot['enseignant'] ?? '';
    if ($adresse === '') {
        return ifce_erreur('Indique ton adresse Microsoft complète.');
    }
    if (!is_string($prof) || !isset($organisation['enseignants'][$prof])) {
        return ifce_erreur('Choisis un professeur de l’année publiée.');
    }
    if (!array_filter($organisation['groupes'], static fn($g) => ifce_cours_gips($g, $prof))) {
        return ifce_erreur('Ce professeur n’a aucun cours dans l’année publiée.', 409);
    }
    // L’adresse d’un professeur déjà relié ou en attente de validation est refusée : il perdrait son propre espace.
    $config = ifce_ms_configuration();
    if ($config) {
        $liaisons = ifce_liaisons($config['tenant']);
        $occupes = array_merge(array_column($liaisons['actives'], 'gips'), array_column($liaisons['demandes'], 'gips'));
        foreach ($organisation['enseignants'] as $p) {
            if ($p['adresse'] === $adresse && in_array($p['id'], $occupes, true)) {
                return ifce_erreur('Cette adresse est celle d’un professeur qui se connecte déjà. Indique ta propre adresse Microsoft.', 409);
            }
        }
    }
    update_option('ifce_essai', [
        'adresse'=>$adresse, 'enseignant'=>$prof, 'expire'=>time() + 7 * DAY_IN_SECONDS, 'auteur'=>$auteur, 'date'=>gmdate('c'),
    ], false);
    return ifce_reponse(['essai'=>ifce_essai_etat()]);
}

// Après la vérification du jeton Microsoft : compte WordPress d’essai (abonné) si l’adresse est celle du compte d’essai.
function ifce_essai_connexion(array $claims, array $config): int {
    $essai = ifce_essai();
    if (!$essai) {
        return 0;
    }
    $adresses = array_filter([ifce_adresse_gips($claims['preferred_username'] ?? ''), ifce_adresse_gips($claims['email'] ?? '')]);
    if (!in_array($essai['adresse'], $adresses, true)) {
        return 0;
    }
    $preuve = $config['tenant'] . ':' . strtolower($claims['oid']);
    $login = 'ifce_essai_' . substr(hash('sha256', $preuve), 0, 36);
    $compte = get_user_by('login', $login);
    if ($compte) {
        return get_user_meta($compte->ID, 'ifce_essai', true) === $preuve && is_user_member_of_blog($compte->ID)
            && !user_can($compte, 'manage_options') ? (int) $compte->ID : 0;
    }
    $uid = wp_insert_user([
        'user_login'=>$login, 'user_pass'=>wp_generate_password(40), 'role'=>'subscriber',
        'display_name'=>'Compte d’essai direction', 'meta_input'=>['ifce_essai'=>$preuve],
    ]);
    return is_wp_error($uid) ? 0 : (int) $uid;
}

// Code GIPS du professeur « doublé » si la session en cours est une session d’essai encore valable, sinon ''.
function ifce_essai_session(): string {
    $id = get_current_user_id();
    $essai = $id ? ifce_essai() : [];
    $config = $essai ? ifce_ms_configuration() : [];
    if (!$config) {
        return '';
    }
    $session = WP_Session_Tokens::get_instance($id)->get(wp_get_session_token());
    $preuve = is_array($session) ? (string) ($session['ifce_entra'] ?? '') : '';
    if ($preuve === '' || !str_starts_with($preuve, $config['tenant'] . ':') || get_user_meta($id, 'ifce_essai', true) !== $preuve
        || !hash_equals(ifce_essai_empreinte($essai), (string) ($session['ifce_essai'] ?? ''))) {
        return '';
    }
    return $essai['enseignant'];
}
