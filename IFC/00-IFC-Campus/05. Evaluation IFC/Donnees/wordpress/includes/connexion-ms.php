<?php
defined('ABSPATH') || exit;

function ifce_ms_guid($value): bool {
    return is_string($value) && preg_match('/\A[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\z/iD', $value) === 1;
}

function ifce_ms_reglages(): array {
    $r = get_option('ifce_ms_' . ifce_pilot_id(), []);
    return is_array($r) ? $r : [];
}

function ifce_ms_actif(): bool {
    return ifce_ms_configuration() !== [] || ifce_organisation() !== [] || ifce_pilote_gips() !== []
        || !empty(ifce_ms_reglages()['actif']);
}

function ifce_ms_origine(string $url): string {
    $p = wp_parse_url($url);
    if (empty($p['scheme']) || empty($p['host'])) {
        return '';
    }
    $port = isset($p['port']) && !(($p['scheme'] === 'https' && $p['port'] === 443) || ($p['scheme'] === 'http' && $p['port'] === 80))
        ? ':' . $p['port'] : '';
    return strtolower($p['scheme'] . '://' . $p['host'] . $port);
}

function ifce_ms_dependance(): array {
    if (!function_exists('hifc_reglages') || !function_exists('hifc_verifier_jeton') || !function_exists('openssl_verify')) {
        return [];
    }
    $reglages = hifc_reglages();
    foreach (['tenant', 'client', 'groupe'] as $champ) {
        if (!ifce_ms_guid($reglages[$champ] ?? null)) {
            return [];
        }
    }
    $plugin = WP_PLUGIN_DIR . '/horaires-ifc/horaires-ifc.php';
    if (!is_readable(dirname($plugin) . '/app/redirection.html') || !is_readable(dirname($plugin) . '/app/msal-browser.min.js')) {
        return [];
    }
    $redirect = plugins_url('app/redirection.html', $plugin);
    if (ifce_ms_origine($redirect) !== ifce_ms_origine(admin_url())) {
        return [];
    }
    return [
        'tenant' => $reglages['tenant'], 'client' => $reglages['client'], 'redirect' => $redirect,
        'msal' => plugins_url('app/msal-browser.min.js', $plugin)
    ];
}

function ifce_ms_configuration(): array {
    return ifce_secure() ? ifce_ms_dependance() : [];
}

function ifce_ms_session_valide(): bool {
    if (!ifce_ms_actif()) {
        return true;
    }
    $id = get_current_user_id();
    $info = ifce_ms_reglages();
    $identite = $info['identites'][$id] ?? '';
    $config = ifce_ms_configuration();
    $session = $id ? WP_Session_Tokens::get_instance($id)->get(wp_get_session_token()) : null;
    if (ifce_organisation()) {
        return is_array($session) && (ifce_session_annuelle($id, $config, (string) ($session['ifce_entra'] ?? ''))
            || ifce_essai_session() !== '');
    }
    if (!$id || !$identite || !$config || ($info['tenant'] ?? '') !== $config['tenant']) {
        return false;
    }
    $cle = $config['tenant'] . ':' . $identite;
    return is_array($session) && hash_equals($cle, (string) ($session['ifce_entra'] ?? ''));
}

function ifce_ms_connexion_url(): string {
    return admin_url('admin-post.php?action=ifce_connexion_ms');
}

function ifce_url_enseignants(): string {
    $page = get_page_by_path(IFCE_PAGE_ENSEIGNANTS, OBJECT, 'page');
    if ($page && $page->post_status === 'publish' && $page->post_password === '') {
        $url = get_permalink($page);
        if ($url && ifce_ms_origine($url) === ifce_ms_origine(admin_url())) {
            return $url;
        }
    }
    return ifce_workspace_url();
}

function ifce_ms_cookie_nom(): string {
    return is_ssl() ? '__Host-ifce_ms_challenge' : 'ifce_ms_challenge';
}

function ifce_ms_cookie(string $valeur, int $expiration): void {
    setcookie(ifce_ms_cookie_nom(), $valeur, [
        'expires' => $expiration, 'path' => '/', 'secure' => is_ssl(),
        'httponly' => true, 'samesite' => 'Strict'
    ]);
}

function ifce_ms_json_erreur(string $message, int $status): void {
    nocache_headers();
    wp_send_json_error(['message' => $message], $status);
}

function ifce_ms_verifier_demande(): array {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || is_user_logged_in()
        || ($_SERVER['HTTP_ORIGIN'] ?? '') !== ifce_ms_origine(admin_url())
        || !str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json')) {
        ifce_ms_json_erreur('Revenez à la page de connexion et recommencez.', 403);
    }
    $config = ifce_ms_configuration();
    if (!$config) {
        ifce_ms_json_erreur('La connexion Microsoft n’est pas disponible.', 503);
    }
    return $config;
}

function ifce_ms_challenge(): void {
    ifce_ms_verifier_demande();
    $precedent = $_COOKIE[ifce_ms_cookie_nom()] ?? '';
    if (is_string($precedent) && preg_match('/\A[a-f0-9]{64}\z/D', $precedent)) {
        delete_transient('ifce_ms_ch_' . $precedent);
    }
    $cle = bin2hex(random_bytes(32));
    $nonce = bin2hex(random_bytes(32));
    $ttl = 6 * MINUTE_IN_SECONDS;
    if (!set_transient('ifce_ms_ch_' . $cle, $nonce, $ttl)) {
        ifce_ms_json_erreur('Impossible de préparer la connexion.', 503);
    }
    ifce_ms_cookie($cle, time() + $ttl);
    nocache_headers();
    wp_send_json_success(['nonce' => $nonce]);
}

function ifce_ms_lire_partie(string $partie): ?array {
    $base = base64_decode(strtr($partie, '-_', '+/'), true);
    $decoded = $base === false ? null : json_decode($base, true, 12);
    return is_array($decoded) ? $decoded : null;
}

function ifce_ms_ouvrir_session(): void {
    $config = ifce_ms_verifier_demande();
    $cle = $_COOKIE[ifce_ms_cookie_nom()] ?? '';
    if (!is_string($cle) || !preg_match('/\A[a-f0-9]{64}\z/D', $cle)) {
        ifce_ms_json_erreur('Cette demande de connexion a expiré.', 403);
    }
    $transient = 'ifce_ms_ch_' . $cle;
    $nonce = get_transient($transient);
    if (!is_string($nonce) || !delete_transient($transient)) {
        ifce_ms_json_erreur('Cette demande de connexion a expiré.', 403);
    }
    ifce_ms_cookie('', time() - 3600);
    $data = file_get_contents('php://input', false, null, 0, 24001);
    $payload = is_string($data) && strlen($data) <= 24000 ? json_decode($data, true) : null;
    $token = is_array($payload) ? ($payload['jeton'] ?? '') : '';
    if (!is_string($token) || !preg_match('/\A[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\z/D', $token)) {
        ifce_ms_json_erreur('La preuve de connexion est invalide.', 403);
    }
    [$header, $body] = explode('.', $token, 3);
    $entete = ifce_ms_lire_partie($header);
    $claims = ifce_ms_lire_partie($body);
    $kid = $entete['kid'] ?? '';
    $oid = $claims['oid'] ?? '';
    if (($entete['alg'] ?? '') !== 'RS256' || !is_string($kid) || $kid === '' || strlen($kid) > 160
        || ($claims['tid'] ?? null) !== $config['tenant'] || ($claims['aud'] ?? null) !== $config['client']
        || ($claims['iss'] ?? null) !== 'https://login.microsoftonline.com/' . $config['tenant'] . '/v2.0'
        || !is_string($claims['nonce'] ?? null) || !hash_equals($nonce, $claims['nonce'])
        || !ifce_ms_guid($oid) || !is_int($claims['exp'] ?? null) || $claims['exp'] <= time()
        || !is_int($claims['nbf'] ?? null) || !is_int($claims['iat'] ?? null)
        || $claims['nbf'] > time() + 90 || $claims['iat'] < time() - 600 || $claims['iat'] > time() + 90) {
        ifce_ms_json_erreur('La preuve de connexion est invalide ou a expiré.', 403);
    }
    try {
        $verifie = hifc_verifier_jeton($token) === true;
    } catch (Throwable $e) {
        $verifie = false;
    }
    if (!$verifie) {
        ifce_ms_json_erreur('Ce compte Microsoft n’est pas autorisé par l’établissement.', 403);
    }
    $organisation = ifce_organisation();
    // Compte d’essai de la direction : priorité sur la liaison habituelle, lecture seule.
    $essai = $organisation ? ifce_essai_connexion($claims, $config) : 0;
    if ($essai) {
        $uid = $essai;
    } elseif ($organisation) {
        $uid = ifce_demande_connexion($claims, $config, $organisation);
        if (is_wp_error($uid)) {
            ifce_ms_json_erreur($uid->get_error_message(), $uid->get_error_data()['status']);
        }
    } else {
    $reglages = ifce_ms_reglages();
    $identites = $reglages['identites'] ?? [];
    $uid = ($reglages['tenant'] ?? '') === $config['tenant']
        ? (int) array_search(strtolower($oid), $identites, true) : 0;
    if (!$uid || !in_array($uid, array_values(ifce_attributions()), true)
        || !get_userdata($uid) || !is_user_member_of_blog($uid) || user_can($uid, 'manage_options')) {
        ifce_ms_json_erreur('Connexion Microsoft vérifiée. Ton compte doit être associé à une attribution GIPS pour ouvrir tes évaluations.', 403);
    }
    }
    $sessions = WP_Session_Tokens::get_instance($uid);
    $id_session = $sessions->create(time() + 8 * HOUR_IN_SECONDS);
    $session = $sessions->get($id_session);
    $session['ifce_entra'] = $config['tenant'] . ':' . strtolower($oid);
    if ($essai) {
        $session['ifce_essai'] = ifce_essai_empreinte(ifce_essai());
    }
    $sessions->update($id_session, $session);
    wp_set_current_user($uid);
    wp_set_auth_cookie($uid, false, is_ssl(), $id_session);
    nocache_headers();
    wp_send_json_success(['destination' => ifce_url_enseignants()]);
}

function ifce_ms_formulaire(?array $config = null): string {
    if ($config === null) {
        $config = ifce_ms_configuration();
        if (!$config) {
            return '<p>La connexion Microsoft est indisponible. Contactez la direction.</p>';
        }
        $js = plugins_url('app/Donnees/connexion-ms.js', IFCE_DIR . 'ifc-evaluations.php');
        wp_enqueue_script('ifce-msal', $config['msal'], [], null, true);
        wp_enqueue_script('ifce-connexion-ms', $js, ['ifce-msal'], IFCE_VERSION, true);
    }
    ob_start();
    ?>
    <p class="wp-block-button">
      <button class="wp-block-button__link wp-element-button btn primary" id="entrer-ms" type="button" disabled
        data-client="<?php echo esc_attr($config['client']); ?>"
        data-tenant="<?php echo esc_attr($config['tenant']); ?>"
        data-retour="<?php echo esc_url($config['redirect']); ?>"
        data-challenge="<?php echo esc_url(admin_url('admin-post.php?action=ifce_ms_challenge')); ?>"
        data-ouvrir="<?php echo esc_url(admin_url('admin-post.php?action=ifce_ms_session')); ?>"
      >Se connecter avec Microsoft</button>
    </p>
    <p id="etat-ms" role="status">Préparation de la connexion…</p>
    <?php
    return (string) ob_get_clean();
}

function ifce_ms_page(): void {
    if (is_user_logged_in()) {
        $url = ifce_direction() || ifce_ms_session_valide() ? ifce_workspace_url() : wp_logout_url(ifce_ms_connexion_url());
        wp_safe_redirect(html_entity_decode($url, ENT_QUOTES));
        exit;
    }
    if (!ifce_ms_actif()) {
        auth_redirect();
        exit;
    }
    ifce_ecran_connexion();
}

function ifce_page_enseignants(): void {
    if (!is_page(IFCE_PAGE_ENSEIGNANTS) || is_preview() || is_customize_preview() || is_feed() || is_embed()) {
        return;
    }
    $page = get_queried_object();
    if (!$page instanceof WP_Post || $page->post_name !== IFCE_PAGE_ENSEIGNANTS || $page->post_parent
        || $page->post_status !== 'publish' || $page->post_password !== '') {
        return;
    }
    ifce_selectionner_scope($_GET);
    if (ifce_acces()) {
        ifce_workspace();
    }
    ifce_ecran_connexion();
}

function ifce_ecran_connexion(): void {
    $config = is_user_logged_in() ? [] : ifce_ms_configuration();
    $invite = 'Connecte-toi avec ton compte Microsoft de l’école.';
    $lien = $libelle = '';
    if (is_user_logged_in()) {
        $invite = 'Ouvre une session avec le compte Microsoft associé à tes attributions.';
        $lien = wp_logout_url(ifce_url_enseignants());
        $libelle = 'Changer de compte';
    } elseif (!$config && !ifce_ms_actif()) {
        $invite = 'Connecte-toi pour ouvrir ton espace Évaluations.';
        $lien = wp_login_url(ifce_url_enseignants());
        $libelle = 'Se connecter';
    } elseif (!$config) {
        status_header(503);
        $invite = 'La connexion Microsoft est indisponible. Contactez la direction.';
    }
    nocache_headers();
    header('Cache-Control: private, no-store, max-age=0');
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    header('Referrer-Policy: no-referrer');
    header('Content-Type: text/html; charset=UTF-8');
    $js = plugins_url('app/Donnees/connexion-ms.js', IFCE_DIR . 'ifc-evaluations.php');
    $css = plugins_url('app/Donnees/interface.css', IFCE_DIR . 'ifc-evaluations.php');
    $tokens = plugins_url('app/Donnees/tokens.css', IFCE_DIR . 'ifc-evaluations.php');
    ?>
    <!doctype html><html lang="fr"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Connexion Microsoft · IFC Évaluations</title>
    <script>
    let modeConnexionIFC;
    try { modeConnexionIFC = localStorage.getItem('ifc-evaluations-theme'); } catch {}
    document.documentElement.dataset.theme = modeConnexionIFC || (matchMedia('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair');
    </script>
    <link rel="stylesheet" href="<?php echo esc_url(add_query_arg('ver', IFCE_VERSION, $tokens)); ?>">
    <link rel="stylesheet" href="<?php echo esc_url(add_query_arg('ver', IFCE_VERSION, $css)); ?>">
    <?php if ($config): ?>
    <script defer src="<?php echo esc_url($config['msal']); ?>"></script>
    <script defer src="<?php echo esc_url(add_query_arg('ver', IFCE_VERSION, $js)); ?>"></script>
    <?php endif; ?>
    </head><body class="ecran-connexion"><main class="panel">
      <h1>Évaluations IFC</h1>
      <p class="connexion-intro"><?php echo esc_html($invite); ?></p>
      <?php if ($config): ?>
        <?php echo ifce_ms_formulaire($config); ?>
        <noscript>Active JavaScript pour te connecter.</noscript>
      <?php elseif ($lien): ?>
        <a class="btn primary" href="<?php echo esc_url($lien); ?>"><?php echo esc_html($libelle); ?></a>
      <?php endif; ?>
    </main></body></html>
    <?php
    exit;
}
