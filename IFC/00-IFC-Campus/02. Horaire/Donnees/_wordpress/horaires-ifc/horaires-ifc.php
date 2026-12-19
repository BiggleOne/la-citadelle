<?php
/**
 * Plugin Name: Horaires IFC
 * Description: Horaires de l'IFC réservés au personnel. Connexion Microsoft (compte IFC, groupe du personnel). Les données sont envoyées depuis l'application d'encodage avec une clé secrète.
 * Version: 0.7.7
 * Requires PHP: 7.4
 * Author: IFC
 */

if (!defined('ABSPATH')) exit;

const HIFC_OPTION   = 'horaires_ifc_reglages';
const HIFC_DOSSIER  = 'horaires-ifc';            // dans wp-content/uploads
const HIFC_FICHIER  = 'donnees.php';             // commence par <?php exit; : illisible depuis Internet
const HIFC_PUBLIC   = 'donnees-public.php';      // version sans aucun nom, pour la page « Horaires des sections »
const HIFC_MAX_OCTETS = 15 * 1024 * 1024;
// mêmes listes que _import/preparer_enseignants.py : seules ces clés sont gardées
const HIFC_CLES = ['version', 'annee', 'maj', 'sections', 'ues', 'profs', 'locaux', 'conges',
                   'seances', 'absences', 'changements', 'publique', 'enseignants'];

/* ---------- réglages ---------- */

function hifc_reglages() {
    return wp_parse_args(get_option(HIFC_OPTION, []), [
        'tenant' => '', 'client' => '', 'groupe' => '', 'cle' => '', 'publie_le' => '', 'publie_taille' => 0,
    ]);
}

function hifc_dossier() {
    $u = wp_upload_dir(null, false);
    return trailingslashit($u['basedir']) . HIFC_DOSSIER;
}

register_activation_hook(__FILE__, function () {
    $r = hifc_reglages();
    if ($r['cle'] === '') $r['cle'] = bin2hex(random_bytes(32));
    update_option(HIFC_OPTION, $r, false);
    hifc_preparer_dossier();
});

function hifc_preparer_dossier() {
    $d = hifc_dossier();
    if (!is_dir($d)) wp_mkdir_p($d);
    // double protection, utile seulement sur Apache ; le vrai verrou est le « exit » en tête du fichier
    if (!file_exists("$d/.htaccess")) file_put_contents("$d/.htaccess", "Require all denied\nDeny from all\n");
    if (!file_exists("$d/index.php")) file_put_contents("$d/index.php", "<?php // vide\n");
    return $d;
}

/* ---------- API : publier (application d'encodage) et lire (enseignants connectés) ---------- */

add_action('rest_api_init', function () {
    register_rest_route('horaires-ifc/v1', '/publier', [
        'methods' => 'POST', 'callback' => 'hifc_publier', 'permission_callback' => '__return_true',
    ]);
    register_rest_route('horaires-ifc/v1', '/donnees', [
        'methods' => 'GET', 'callback' => 'hifc_lire', 'permission_callback' => '__return_true',
    ]);
    register_rest_route('horaires-ifc/v1', '/public', [
        'methods' => 'GET', 'callback' => 'hifc_lire_public', 'permission_callback' => '__return_true',
    ]);
    register_rest_route('horaires-ifc/v1', '/config', [
        'methods' => 'GET', 'callback' => 'hifc_config', 'permission_callback' => '__return_true',
    ]);
});

// l'application d'encodage est ouverte depuis T: (origine « null ») : on l'autorise pour /publier seulement
add_filter('rest_pre_serve_request', function ($servi, $resultat, $requete) {
    if (strpos($requete->get_route(), '/horaires-ifc/v1/') === 0) {
        if ($requete->get_route() !== '/horaires-ifc/v1/public') header('Cache-Control: private, no-store, max-age=0');
        if ($requete->get_route() === '/horaires-ifc/v1/publier') header('Access-Control-Allow-Origin: *');
    }
    return $servi;
}, 10, 3);

function hifc_erreur($code, $message) {
    return new WP_REST_Response(['ok' => false, 'erreur' => $message], $code);
}

function hifc_secure() {
    return is_ssl() || in_array(wp_parse_url(home_url(), PHP_URL_HOST), ['127.0.0.1', 'localhost', '::1'], true);
}

// corps envoyé en text/plain (pas de requête préalable du navigateur).
// Le pare-feu de l'hébergeur coupe les envois de plus de ~128 Ko (constaté le 13/10/2026) : l'application envoie
// les données compressées (gzip + base64) en morceaux : {"cle", "envoi", "partie", "total", "gzip"}.
// L'ancien format {"cle", "donnees": {...}} reste accepté pour les petits envois et les tests.
function hifc_publier(WP_REST_Request $req) {
    if (!hifc_secure()) return hifc_erreur(503, 'Publication indisponible : le site doit être en https.');
    $r = hifc_reglages();
    $brut = $req->get_body();
    if (strlen($brut) > HIFC_MAX_OCTETS) return hifc_erreur(413, 'Données trop volumineuses.');
    $corps = json_decode($brut, true);
    if (!is_array($corps) || !isset($corps['cle']) || !is_string($corps['cle']) || (!isset($corps['donnees']) && !isset($corps['gzip']))) {
        return hifc_erreur(400, 'Envoi mal formé.');
    }
    if ($r['cle'] === '' || !hash_equals($r['cle'], $corps['cle'])) {
        sleep(1);
        return hifc_erreur(403, 'Clé de publication refusée.');
    }
    if (isset($corps['gzip'])) {
        $d = hifc_morceau($corps);
        if ($d instanceof WP_REST_Response) return $d;   // morceau reçu (ou erreur) : on attend la suite
    } else {
        $d = $corps['donnees'];
    }
    if (!is_array($d) || !isset($d['seances'], $d['sections'], $d['profs']) || !is_array($d['seances'])) {
        return hifc_erreur(400, 'Les données ne ressemblent pas à un horaire.');
    }
    // seconde barrière : on ne garde que ce qui est prévu, même si l'application envoie plus
    $d = array_intersect_key($d, array_flip(HIFC_CLES));
    $d['profs'] = array_map(function ($p) { return ['nom' => (string) ($p['nom'] ?? '')]; }, (array) $d['profs']);
    // ni absences ni élèves pour les enseignants (décision du 12/10/2026) ;
    // seule la marque « absent » (cours sans prof disponible, sans nom ni motif) passe, depuis le 01/12/2026
    $d['absences'] = [];
    // ni « Derniers changements » (14/10/2026)
    $d['changements'] = [];
    foreach ($d['seances'] as &$s) { if (is_array($s)) { unset($s['note']); if (array_key_exists('absent', $s) && $s['absent'] !== true) unset($s['absent']); } }
    unset($s);
    $d['publique'] = true;
    $d['enseignants'] = true;

    $json = wp_json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) return hifc_erreur(400, 'Données illisibles.');
    $dossier = hifc_preparer_dossier();
    $tmp = "$dossier/" . HIFC_FICHIER . '.' . uniqid('', true) . '.tmp';
    if (file_put_contents($tmp, "<?php exit; ?>\n" . $json, LOCK_EX) === false || !rename($tmp, "$dossier/" . HIFC_FICHIER)) {
        @unlink($tmp);
        return hifc_erreur(500, 'Écriture impossible sur le serveur.');
    }
    // version publique, fabriquée ici à partir des mêmes données : aucun nom ne quitte le serveur pour la page publique
    $pub = wp_json_encode(hifc_version_publique($d), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $tmp = "$dossier/" . HIFC_PUBLIC . '.' . uniqid('', true) . '.tmp';
    if ($pub === false || file_put_contents($tmp, "<?php exit; ?>\n" . $pub, LOCK_EX) === false || !rename($tmp, "$dossier/" . HIFC_PUBLIC)) {
        @unlink($tmp);
        return hifc_erreur(500, 'Écriture de la version publique impossible.');
    }
    $r['publie_le'] = current_time('mysql');
    $r['publie_taille'] = strlen($json);
    update_option(HIFC_OPTION, $r, false);
    return new WP_REST_Response(['ok' => true, 'publie_le' => $r['publie_le'], 'seances' => count($d['seances'])], 200);
}

// liste blanche : même règle que version_publique() dans _import/preparer_enseignants.py.
// « objet » exclu : pour les 2e sessions il contient souvent le nom du prof (colonne Prof de l'Excel).
function hifc_version_publique(array $d) {
    $garder = function ($x, $cles) { $o = []; foreach ($cles as $k) $o[$k] = is_array($x) && array_key_exists($k, $x) ? $x[$k] : null; return $o; };
    return [
        'version' => $d['version'] ?? null, 'annee' => $d['annee'] ?? null, 'maj' => $d['maj'] ?? null,
        'sections' => array_values((array) ($d['sections'] ?? [])), 'conges' => array_values((array) ($d['conges'] ?? [])),
        'locaux' => array_map(function ($L) use ($garder) { return $garder($L, ['id', 'info', 'cap']); }, array_values((array) ($d['locaux'] ?? []))),
        'ues' => array_map(function ($u) use ($garder) { return $garder($u, ['id', 'section', 'code', 'nom', 'libelle', 'periodes']) + ['profs' => []]; }, array_values((array) ($d['ues'] ?? []))),
        // « absent » (01/12/2026) : vrai quand aucun prof n'est disponible, sans nom ni motif ; seul true est gardé
        'seances' => array_map(function ($s) use ($garder) { return $garder($s, ['id', 'date', 'debut', 'fin', 'ue', 'sections', 'local', 'type', 'code', 'statut', 'groupe']) + ['profs' => [], 'adesigner' => false] + (is_array($s) && ($s['absent'] ?? false) === true ? ['absent' => true] : []); }, array_values((array) ($d['seances'] ?? []))),
        'profs' => [], 'changements' => [], 'absences' => [], 'publique' => true, 'site' => true,
    ];
}

/** @return array|WP_REST_Response  les données complètes au dernier morceau, sinon une réponse */
function hifc_morceau(array $c) {
    $envoi = (string) ($c['envoi'] ?? '');
    $partie = (int) ($c['partie'] ?? -1);
    $total = (int) ($c['total'] ?? 0);
    if (!preg_match('/^[a-z0-9]{8,40}$/', $envoi) || $total < 1 || $total > 100 || $partie < 0 || $partie >= $total || !is_string($c['gzip'])) {
        return hifc_erreur(400, 'Morceau mal formé.');
    }
    $dossier = hifc_preparer_dossier() . '/envois';
    if (!is_dir($dossier)) wp_mkdir_p($dossier);
    // ménage : envois abandonnés de plus d'une heure
    foreach (glob("$dossier/*.php") ?: [] as $vieux) { if (filemtime($vieux) < time() - HOUR_IN_SECONDS) @unlink($vieux); }
    if (file_put_contents("$dossier/$envoi-$partie.php", "<?php exit; ?>\n" . $c['gzip'], LOCK_EX) === false) {
        return hifc_erreur(500, 'Écriture impossible sur le serveur.');
    }
    $b64 = '';
    for ($i = 0; $i < $total; $i++) {
        $f = "$dossier/$envoi-$i.php";
        if (!is_readable($f)) return new WP_REST_Response(['ok' => true, 'partiel' => true, 'recu' => $partie + 1, 'total' => $total], 200);
        $t = file_get_contents($f);
        $b64 .= substr($t, strpos($t, "\n") + 1);
    }
    for ($i = 0; $i < $total; $i++) @unlink("$dossier/$envoi-$i.php");
    $gz = base64_decode($b64, true);
    if (!function_exists('gzdecode')) return hifc_erreur(500, 'Décompression indisponible.');
    $json = $gz === false ? false : @gzdecode($gz, HIFC_MAX_OCTETS);
    $d = $json === false ? null : json_decode($json, true);
    return is_array($d) ? $d : hifc_erreur(400, 'Données compressées illisibles.');
}

function hifc_lire(WP_REST_Request $req) {
    if (!hifc_secure()) return hifc_erreur(503, 'Connexion indisponible : le site doit être en https.');
    $jeton = $req->get_header('x_horaires_jeton');   // en-tête propre : certains hébergeurs suppriment « Authorization »
    $verif = hifc_verifier_jeton((string) $jeton);
    if ($verif !== true) return hifc_erreur(403, $verif);
    $f = hifc_dossier() . '/' . HIFC_FICHIER;
    if (!is_readable($f)) return hifc_erreur(404, 'Aucun horaire publié pour le moment.');
    $txt = file_get_contents($f);
    $json = substr($txt, strpos($txt, "\n") + 1);
    // réponse brute (pas de double encodage) : 1 à 2 Mo
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: private, no-store, max-age=0');
    echo $json;
    exit;
}

// page publique : sans connexion, version sans aucun nom (fabriquée à la publication)
function hifc_lire_public() {
    $f = hifc_dossier() . '/' . HIFC_PUBLIC;
    if (!is_readable($f)) return hifc_erreur(404, 'Horaires pas encore publiés.');
    $txt = file_get_contents($f);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: public, max-age=300');
    echo substr($txt, strpos($txt, "\n") + 1);
    exit;
}

// ce dont la page a besoin pour lancer la connexion Microsoft (rien de secret)
function hifc_config() {
    $r = hifc_reglages();
    return new WP_REST_Response(['tenant' => $r['tenant'], 'client' => $r['client']], 200);
}

/* ---------- vérification du jeton Microsoft (jeton d'identité, RS256) ---------- */

function hifc_b64($s) {
    return base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4));
}

function hifc_cles_microsoft($tenant, $forcer = false) {
    $cache = 'hifc_jwks_' . md5($tenant);
    $cles = get_transient($cache);
    if ($forcer) {
        $verrou = 'hifc_jwks_rafraichi_' . md5($tenant);
        if (get_transient($verrou)) return is_array($cles) ? $cles : [];
        set_transient($verrou, 1, 5 * MINUTE_IN_SECONDS);
    } elseif (is_array($cles)) {
        return $cles;
    }
    $rep = wp_remote_get("https://login.microsoftonline.com/$tenant/discovery/v2.0/keys", ['timeout' => 10]);
    if (is_wp_error($rep) || wp_remote_retrieve_response_code($rep) !== 200) return is_array($cles) ? $cles : [];
    $jwks = json_decode(wp_remote_retrieve_body($rep), true);
    $cles = [];
    foreach ($jwks['keys'] ?? [] as $k) {
        if (!empty($k['kid']) && !empty($k['x5c'][0])) {
            $cles[$k['kid']] = "-----BEGIN CERTIFICATE-----\n" . chunk_split($k['x5c'][0], 64, "\n") . "-----END CERTIFICATE-----\n";
        }
    }
    if ($cles) set_transient($cache, $cles, DAY_IN_SECONDS);
    return $cles;
}

/** @return true|string  true si le jeton est valable, sinon la raison du refus */
function hifc_verifier_jeton($jeton) {
    $r = hifc_reglages();
    if ($r['tenant'] === '' || $r['client'] === '' || $r['groupe'] === '') return 'Extension non configurée.';
    $parts = explode('.', $jeton);
    if (count($parts) !== 3) return 'Connexion requise.';
    $entete = json_decode(hifc_b64($parts[0]), true);
    $c = json_decode(hifc_b64($parts[1]), true);
    if (!is_array($entete) || !is_array($c) || ($entete['alg'] ?? '') !== 'RS256' || empty($entete['kid'])) return 'Jeton illisible.';

    $cles = hifc_cles_microsoft($r['tenant']);
    if (!isset($cles[$entete['kid']])) $cles = hifc_cles_microsoft($r['tenant'], true);   // Microsoft a changé ses clés
    if (!isset($cles[$entete['kid']])) return 'Clé de signature inconnue.';
    $ok = openssl_verify("$parts[0].$parts[1]", hifc_b64($parts[2]), $cles[$entete['kid']], OPENSSL_ALGO_SHA256);
    if ($ok !== 1) return 'Signature invalide.';

    $maintenant = time();
    if (($c['iss'] ?? '') !== "https://login.microsoftonline.com/{$r['tenant']}/v2.0") return 'Émetteur refusé.';
    if (($c['aud'] ?? '') !== $r['client']) return 'Jeton destiné à une autre application.';
    if (($c['tid'] ?? '') !== $r['tenant']) return 'Organisation refusée.';
    if (($c['exp'] ?? 0) < $maintenant - 300 || ($c['nbf'] ?? 0) > $maintenant + 300) return 'Session expirée, reconnectez-vous.';
    if (isset($c['_claim_names']['groups'])) return 'Trop de groupes sur ce compte : voir le réglage « groupes affectés à l’application » dans Entra.';
    if (!in_array($r['groupe'], (array) ($c['groups'] ?? []), true)) return 'Ce compte ne fait pas partie du personnel autorisé.';
    return true;
}

/* ---------- page : code court [horaires_ifc] ---------- */

// [horaires_ifc] : plein écran par défaut (l'appli recouvre toute la fenêtre, menu du site compris, quel que soit le thème) ;
// [horaires_ifc cadre="oui"] : ancienne présentation, dans la page avec un bouton « plein écran ».
// Nouvelle présentation par défaut depuis la 0.7.1 (app/nouvelle.html) ; [horaires_ifc da="ancienne"] : ancienne présentation, en secours.
add_shortcode('horaires_ifc', function ($atts) {
    $atts = shortcode_atts(['cadre' => 'non', 'da' => ''], $atts, 'horaires_ifc');
    $fichier = $atts['da'] === 'ancienne' ? 'app/index.html' : 'app/nouvelle.html';
    $app = plugin_dir_path(__FILE__) . $fichier;
    if (!file_exists($app)) return '<p>Horaires IFC : l’application n’est pas encore installée.</p>';
    $url = plugins_url($fichier, __FILE__) . '?v=' . filemtime($app);
    if ($atts['cadre'] !== 'oui') {
        // au-dessus de tout (barre d'admin WordPress comprise) ; 100dvh suit la barre d'adresse des téléphones
        return '<style>html,body{overflow:hidden!important}#horaires-ifc-plein{position:fixed;inset:0;z-index:2147483000;background:#1F1F1E}'
             . '#horaires-ifc-plein iframe{width:100%;height:100vh;height:100dvh;border:0;display:block}</style>'
             . '<div id="horaires-ifc-plein"><iframe src="' . esc_url($url) . '" title="Horaires IFC"></iframe></div>';
    }
    return '<div class="horaires-ifc">'
         . '<p style="margin:0 0 10px"><a href="' . esc_url($url) . '" target="_blank" rel="noopener" style="display:inline-block;background:#C9572F;color:#fff;padding:9px 16px;border-radius:8px;text-decoration:none;font-weight:600">Ouvrir les horaires en plein écran</a></p>'
         . '<iframe src="' . esc_url($url) . '" title="Horaires IFC" style="width:100%;height:85vh;border:0;display:block"></iframe></div>';
});

// [horaires_ifc_public] : page « Horaires des sections », accessible à tous, sans connexion ni nom de prof.
// Plein écran par défaut (avec un lien « Site de l'IFC ») ; [horaires_ifc_public cadre="oui"] pour l'afficher dans la page.
// Nouvelle présentation par défaut depuis la 0.7.1 (app/nouvelle-public.html) ; [horaires_ifc_public da="ancienne"] : ancienne présentation.
add_shortcode('horaires_ifc_public', function ($atts) {
    $atts = shortcode_atts(['cadre' => 'non', 'da' => ''], $atts, 'horaires_ifc_public');
    $fichier = $atts['da'] === 'ancienne' ? 'app/public.html' : 'app/nouvelle-public.html';
    $app = plugin_dir_path(__FILE__) . $fichier;
    if (!file_exists($app)) return '<p>Horaires des sections : l’application n’est pas encore installée.</p>';
    $url = esc_url(plugins_url($fichier, __FILE__) . '?v=' . filemtime($app));
    if ($atts['cadre'] === 'oui') return '<iframe src="' . $url . '" title="Horaires des sections" style="width:100%;height:85vh;border:0;display:block"></iframe>';
    return '<style>html,body{overflow:hidden!important}#horaires-ifc-plein{position:fixed;inset:0;z-index:2147483000;background:#F7F5F2}'
         . '#horaires-ifc-plein iframe{width:100%;height:100vh;height:100dvh;border:0;display:block}</style>'
         . '<div id="horaires-ifc-plein"><iframe src="' . $url . '" title="Horaires des sections"></iframe></div>';
});

/* ---------- écran de réglages ---------- */

add_action('admin_menu', function () {
    add_options_page('Horaires IFC', 'Horaires IFC', 'manage_options', 'horaires-ifc', 'hifc_ecran');
});

function hifc_ecran() {
    if (!current_user_can('manage_options')) return;
    $r = hifc_reglages();
    if (isset($_POST['hifc_nonce']) && wp_verify_nonce($_POST['hifc_nonce'], 'hifc')) {
        foreach (['tenant', 'client', 'groupe'] as $k) $r[$k] = sanitize_text_field(wp_unslash($_POST[$k] ?? ''));
        if (!empty($_POST['nouvelle_cle'])) $r['cle'] = bin2hex(random_bytes(32));
        update_option(HIFC_OPTION, $r, false);
        echo '<div class="notice notice-success"><p>Réglages enregistrés.</p></div>';
    }
    $redirection = plugins_url('app/redirection.html', __FILE__);
    ?>
    <div class="wrap">
      <h1>Horaires IFC</h1>
      <form method="post">
        <?php wp_nonce_field('hifc', 'hifc_nonce'); ?>
        <table class="form-table">
          <tr><th>ID de l’annuaire (tenant)</th><td><input name="tenant" class="regular-text" value="<?php echo esc_attr($r['tenant']); ?>"></td></tr>
          <tr><th>ID de l’application (client)</th><td><input name="client" class="regular-text" value="<?php echo esc_attr($r['client']); ?>"></td></tr>
          <tr><th>ID d’objet du groupe du personnel IFC</th><td><input name="groupe" class="regular-text" value="<?php echo esc_attr($r['groupe']); ?>"></td></tr>
          <tr><th>URI de redirection à déclarer dans Entra</th><td><code><?php echo esc_html($redirection); ?></code><br><span class="description">Plateforme « Application monopage (SPA) ».</span></td></tr>
          <tr><th>Adresse de publication</th><td><code><?php echo esc_html(rest_url('horaires-ifc/v1/publier')); ?></code></td></tr>
          <tr><th>Clé de publication</th><td><code style="word-break:break-all"><?php echo esc_html($r['cle']); ?></code><br>
            <label><input type="checkbox" name="nouvelle_cle" value="1"> Générer une nouvelle clé (l’ancienne ne fonctionnera plus)</label></td></tr>
          <tr><th>Dernière publication</th><td><?php echo $r['publie_le'] ? esc_html($r['publie_le'] . ' (' . size_format($r['publie_taille']) . ')') : 'Aucune'; ?></td></tr>
        </table>
        <?php submit_button('Enregistrer'); ?>
      </form>
    </div>
    <?php
}
