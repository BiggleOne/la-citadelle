<?php
/**
 * Plugin Name: IFC Évaluations
 * Description: Espace privé des évaluations de l’Institut Fernand Cocq.
 * Version: 1.7.4
 * Requires at least: 6.5
 * Requires PHP: 8.1
 */

defined('ABSPATH') || exit;
if (defined('IFCE_VERSION')) {
    return;
}
define('IFCE_VERSION', '1.7.4');
define('IFCE_SCHEMA', '5');
define('IFCE_DIR', plugin_dir_path(__FILE__));
define('IFCE_PAGE_ENSEIGNANTS', 'evaluation-ifc');

require_once IFCE_DIR . 'includes/storage.php';
require_once IFCE_DIR . 'includes/application.php';
require_once IFCE_DIR . 'includes/admin.php';
require_once IFCE_DIR . 'includes/repertoire.php';
require_once IFCE_DIR . 'includes/gips-pilote.php';
require_once IFCE_DIR . 'includes/connexion-ms.php';
require_once IFCE_DIR . 'includes/grilles.php';
require_once IFCE_DIR . 'includes/grilles-admin.php';
require_once IFCE_DIR . 'includes/organisation.php';
require_once IFCE_DIR . 'includes/liaisons.php';
require_once IFCE_DIR . 'includes/essai.php';
require_once IFCE_DIR . 'includes/direction-t.php';
require_once IFCE_DIR . 'includes/conseil.php';
require_once IFCE_DIR . 'includes/signatures.php';

register_activation_hook(__FILE__, 'ifce_install');
// Mise à jour des tables après l’installation d’une nouvelle version : dès la première requête, sans attendre qu’un administrateur
// ouvre l’administration (sinon T: et les enseignants restent bloqués). Un essai qui échoue n’est retenté qu’après 5 minutes.
add_action('init', function () {
    if (get_option('ifce_schema') === IFCE_SCHEMA || (!current_user_can('manage_options') && get_transient('ifce_migration_essai'))) {
        return;
    }
    set_transient('ifce_migration_essai', 1, 5 * MINUTE_IN_SECONDS);
    ifce_install();
});
add_action('rest_api_init', 'ifce_routes');
add_action('template_redirect', 'ifce_page_enseignants');
add_action('admin_menu', 'ifce_admin_menu');
add_action('admin_post_ifce_workspace', 'ifce_workspace');
add_action('admin_post_nopriv_ifce_workspace', function () {
    if (ifce_ms_actif()) {
        wp_safe_redirect(ifce_ms_connexion_url());
        exit;
    }
    auth_redirect();
    exit;
});
add_action('admin_post_ifce_connexion_ms', 'ifce_ms_page');
add_action('admin_post_nopriv_ifce_connexion_ms', 'ifce_ms_page');
add_action('admin_post_nopriv_ifce_ms_challenge', 'ifce_ms_challenge');
add_action('admin_post_nopriv_ifce_ms_session', 'ifce_ms_ouvrir_session');
add_action('admin_post_ifce_cle_direction', 'ifce_cle_direction');
add_action('admin_post_ifce_grilles', 'ifce_grilles_page');

add_action('admin_post_ifce_repertoire', 'ifce_repertoire');
add_action('admin_post_nopriv_ifce_repertoire', function () {
    auth_redirect();
    exit;
});
add_shortcode('ifc_evaluations', 'ifce_access_link');
