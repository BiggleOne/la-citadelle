<?php
// suppression de l'extension : on retire ses réglages et son dossier de données, rien d'autre
if (!defined('WP_UNINSTALL_PLUGIN')) exit;

delete_option('horaires_ifc_reglages');
$u = wp_upload_dir(null, false);
$d = trailingslashit($u['basedir']) . 'horaires-ifc';
if (is_dir($d)) {
    foreach (['donnees.php', 'donnees.php.tmp', 'donnees-public.php', 'donnees-public.php.tmp', '.htaccess', 'index.php'] as $f) {
        if (file_exists("$d/$f")) unlink("$d/$f");
    }
    foreach (glob("$d/envois/*.php") ?: [] as $f) unlink($f);
    @rmdir("$d/envois");
    @rmdir($d);
}
