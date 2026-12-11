<?php
defined('ABSPATH') || exit;

function ifce_repertoire_url(): string {
    return admin_url('admin-post.php?action=ifce_repertoire');
}

function ifce_repertoire(): void {
    if (!ifce_secure() || !ifce_direction()) {
        wp_die('Cette page est réservée à la direction.', 'Répertoire GIPS', ['response' => 403]);
    }
    nocache_headers();
    header('Cache-Control: private, no-store, max-age=0');
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    header('Referrer-Policy: no-referrer');
    header("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; connect-src 'none'; form-action 'none'");
    header('Content-Type: text/html; charset=UTF-8');
    ob_start();
    require IFCE_DIR . 'app/repertoire.php';
    $html = ob_get_clean();
    $html = str_replace('../IFC%20Evaluations.html', esc_url(admin_url('admin.php?page=ifc-evaluations')), $html);
    foreach (['tokens.css', 'interface.css', 'catalogue-gips.css', 'catalogue-gips.js'] as $fichier) {
        $url = add_query_arg('ver', IFCE_VERSION, plugins_url('app/Donnees/' . $fichier, IFCE_DIR . 'ifc-evaluations.php'));
        $html = str_replace('"' . $fichier . '"', '"' . esc_url($url) . '"', $html);
    }
    echo $html;
    exit;
}
