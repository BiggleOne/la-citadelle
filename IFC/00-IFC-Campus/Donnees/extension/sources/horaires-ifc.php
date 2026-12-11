<?php
/**
 * Plugin Name: IFC Campus
 * Description: Appli des enseignants de l’IFC (page [ifc_campus]) : accueil personnel, Mes horaires, Mes évaluations et Présences, une seule connexion Microsoft de l’école. Remplace « Horaires IFC » (même dossier, mêmes codes courts, même adresse de publication) et « IFC Évaluations » (mêmes tables, mêmes réglages).
 * Version: 1.3.0
 * Requires at least: 6.5
 * Requires PHP: 8.1
 * Author: IFC
 */

defined('ABSPATH') || exit;

define('IFCC_VERSION', '1.3.0');
define('IFCC_DIR', plugin_dir_path(__FILE__));
// Fichier principal : les adresses app/… des horaires (dont la redirection déclarée chez Microsoft) et leur activation s’y rattachent.
define('HIFC_PRINCIPAL', __FILE__);
const IFCC_ANCIENNE_EVALUATIONS = 'ifc-evaluations/ifc-evaluations.php';

/** L’ancienne extension « IFC Évaluations » est-elle encore active ? Dans ce cas, le module n’est pas chargé une seconde fois. */
function ifcc_ancienne_evaluations_active(): bool {
    if (in_array(IFCC_ANCIENNE_EVALUATIONS, (array) get_option('active_plugins', []), true)) {
        return true;
    }
    return is_multisite() && isset(((array) get_site_option('active_sitewide_plugins', []))[IFCC_ANCIENNE_EVALUATIONS]);
}

// Module Horaires : le code de « Horaires IFC » 0.7.6, sans changement de comportement.
require_once IFCC_DIR . 'modules/horaires/horaires.php';

// Module Évaluations : le code de « IFC Évaluations », mêmes tables (ifce_*) et mêmes réglages.
if (ifcc_ancienne_evaluations_active()) {
    add_action('admin_notices', 'ifcc_avis_ancienne_evaluations');
} else {
    require_once IFCC_DIR . 'modules/evaluations/ifc-evaluations.php';
    define('IFCC_EVALUATIONS', true);
    register_activation_hook(__FILE__, 'ifce_install');
    // L’ancienne extension ne doit plus être réactivée : son code est déjà chargé ici.
    add_filter('plugin_action_links_' . IFCC_ANCIENNE_EVALUATIONS, function ($liens) {
        unset($liens['activate']);
        $liens[] = '<span>Remplacée par IFC Campus</span>';
        return $liens;
    });
}

// Appli des enseignants, plein écran, sur la page qui contient [ifc_campus] ; réglage « Réglages > IFC Campus ».
require_once IFCC_DIR . 'modules/campus/campus.php';

// Liste de présence : encodage par les enseignants dans l’appli, suivi et impression par le secrétariat depuis T:.
// Le module a besoin des Évaluations (UE, inscrits) et des Horaires (séances) ; sans eux, il ne montre rien.
require_once IFCC_DIR . 'modules/presences/presences.php';
register_activation_hook(__FILE__, 'ifcp_installer');

function ifcc_avis_ancienne_evaluations(): void {
    if (!current_user_can('activate_plugins')) {
        return;
    }
    echo '<div class="notice notice-warning"><p><strong>IFC Campus</strong> : le module Évaluations attend. '
        . 'Désactivez l’extension « IFC Évaluations » (sans la supprimer) : IFC Campus reprend ses tables et ses réglages.</p></div>';
}
