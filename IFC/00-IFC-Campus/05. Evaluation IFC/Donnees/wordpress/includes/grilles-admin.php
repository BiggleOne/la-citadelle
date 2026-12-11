<?php
defined('ABSPATH') || exit;

function ifce_grilles_url(array $args = []): string {
    return add_query_arg($args, admin_url('admin-post.php?action=ifce_grilles'));
}

function ifce_grilles_acces(): void {
    if (!ifce_secure() || !ifce_direction()) {
        wp_die('Cette page est réservée à la direction.', 'Grilles des UE', ['response'=>403]);
    }
    if (get_option('ifce_schema') !== IFCE_SCHEMA) {
        wp_die('Rouvrez le menu IFC Évaluations pour préparer les tables.', '', ['response'=>503]);
    }
}

function ifce_grilles_page(): void {
    ifce_grilles_acces();
    $code = ifce_grille_code(wp_unslash($_GET['ue'] ?? '')) ?: ifce_grille_pilote_code();
    $derniere = ifce_grille_derniere($code);
    $version = min($derniere, max(1, absint($_GET['version'] ?? $derniere)));
    $ref = ifce_grille_lire($code, $version);
    if ($ref === null) {
        wp_die('Cette grille n’existe pas.', 'Grilles des UE', ['response'=>404]);
    }
    nocache_headers();
    header('Cache-Control: private, no-store, max-age=0');
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    if (($_GET['telecharger'] ?? '') === '1') {
        header('Content-Disposition: attachment; filename="ifc-grille-publiee-' . $version . '.json"');
        wp_send_json(['format'=>'ifce-grille-publiee/1','grille'=>$ref]);
    }
    $versions = ifce_grille_versions($code);
    $scope = ifce_grille_perimetre();
    $pilote = $code === ifce_grille_pilote_code();
    $tokens = plugins_url('app/Donnees/tokens.css', IFCE_DIR . 'ifc-evaluations.php');
    $css = plugins_url('app/Donnees/interface.css', IFCE_DIR . 'ifc-evaluations.php');
    $local = plugins_url('app/Donnees/grilles.css', IFCE_DIR . 'ifc-evaluations.php');
    $url = ifce_grilles_url(['ue'=>$code, 'version'=>$version, 'telecharger'=>1]);
    $cle_creee = '';
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
        check_admin_referer('ifce_cle_grilles');
        $candidate = bin2hex(random_bytes(32));
        $reussi = update_option('ifce_cle_publication_grilles', [
            'empreinte'=>hash('sha256', $candidate),
            'auteur'=>get_current_user_id(),
            'cree'=>current_time('mysql', true)
        ], false);
        if (!$reussi) {
            wp_die('La clé n’a pas été créée.', 'Publication des grilles', ['response'=>500]);
        }
        $cle_creee = $candidate;
    }
    $a_cle = (bool) get_option('ifce_cle_publication_grilles');
    header('Content-Type: text/html; charset=UTF-8');
    ?>
    <!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Grilles publiées · IFC Évaluations</title>
    <link rel="stylesheet" href="<?php echo esc_url(add_query_arg('ver', IFCE_VERSION, $tokens)); ?>">
    <link rel="stylesheet" href="<?php echo esc_url(add_query_arg('ver', IFCE_VERSION, $css)); ?>">
    <link rel="stylesheet" href="<?php echo esc_url(add_query_arg('ver', IFCE_VERSION, $local)); ?>">
    </head><body><main>
    <div class="page-title"><div><div class="edition">Institut Fernand Cocq · Direction</div><h1>Grilles publiées</h1>
    <p>La direction modifie les grilles sur T: et les publie depuis ce dossier.</p></div>
    <a class="btn" href="<?php echo esc_url(admin_url('admin.php?page=ifc-evaluations')); ?>">← IFC Évaluations</a></div>
    <section class="panel grille-bande">
      <h2>Clé de publication des grilles</h2>
      <?php if ($cle_creee !== ''): ?>
        <p>Copiez cette clé dans l’éditeur ouvert depuis T:. Elle ne s’affiche qu’ici.</p>
        <label>Nouvelle clé <input type="text" spellcheck="false" autocomplete="off" readonly value="<?php echo esc_attr($cle_creee); ?>"></label>
      <?php else: ?>
        <p><?php echo $a_cle ? 'Une clé est configurée. Créer une autre clé remplacera celle en service.' : 'Créez une clé pour autoriser l’envoi depuis T:.'; ?></p>
      <?php endif; ?>
      <form method="post" action="<?php echo esc_url(ifce_grilles_url(['ue'=>$code,'version'=>$version])); ?>">
        <?php wp_nonce_field('ifce_cle_grilles'); ?>
        <button type="submit" class="btn"><?php echo $a_cle ? 'Remplacer la clé' : 'Créer la clé'; ?></button>
      </form>
    </section>
    <section class="panel grille-bande">
      <h2>Versions reçues</h2>
      <form action="<?php echo esc_url(admin_url('admin-post.php')); ?>" method="get" class="grille-controls">
        <input type="hidden" name="action" value="ifce_grilles">
        <label class="picker">Unité d’enseignement <select name="ue">
          <?php foreach (ifce_grille_ues() as $id=>$titre): ?>
          <option value="<?php echo esc_attr($id); ?>" <?php selected($id, $code); ?>><?php echo esc_html($id . ' · ' . $titre); ?></option>
          <?php endforeach; ?>
        </select></label><button type="submit" class="btn">Ouvrir cette UE</button>
      </form>
      <form action="<?php echo esc_url(admin_url('admin-post.php')); ?>" method="get" class="grille-controls">
        <input type="hidden" name="action" value="ifce_grilles"><input type="hidden" name="ue" value="<?php echo esc_attr($code); ?>">
        <label class="picker">Version <select name="version">
          <?php foreach ($versions as $ancienne): $v=(int) $ancienne['version']; ?>
          <option value="<?php echo esc_attr($v); ?>" <?php selected($v, $version); ?>><?php echo esc_html('Version ' . $v); ?></option>
          <?php endforeach; ?>
        </select></label><button type="submit" class="btn">Consulter</button>
      </form>
      <p><strong><?php echo esc_html($ref['titre'] . ' · version ' . $version); ?></strong></p>
      <p><?php echo esc_html(count($ref['cours']) . ' cours · ' . count($ref['criteres']) . ' critères'); ?></p>
      <?php if ($pilote): ?>
        <p><?php echo esc_html('Groupe courant : version ' . $scope['version'] . ($scope['fige']?' · version figée par l’encodage':' · en attente du premier encodage')); ?></p>
      <?php endif; ?>
      <p><a class="btn" href="<?php echo esc_url($url); ?>">Télécharger cette grille pour T:</a></p>
    </section>
    </main></body></html>
    <?php
    exit;
}

function ifce_grilles_lot(WP_REST_Request $request) {
    if (!ifce_secure() || get_option('ifce_schema') !== IFCE_SCHEMA) {
        return ifce_erreur('La publication est indisponible sur ce site.', 503);
    }
    $brut = $request->get_body();
    if (!is_string($brut) || strlen($brut) > 90000) {
        return ifce_erreur('Le lot dépasse la taille de publication autorisée.', 413);
    }
    $lot = json_decode($brut, true, 24);
    $cle = is_array($lot) ? ($lot['cle'] ?? '') : '';
    if (!is_string($cle) || !preg_match('/\A[a-f0-9]{64}\z/D', $cle)) {
        return ifce_erreur('Clé de publication refusée.', 403);
    }
    // La clé Direction de la page sur T: suffit ; l’ancienne clé des grilles reste acceptée.
    foreach (['ifce_cle_direction', 'ifce_cle_publication_grilles'] as $option) {
        $autorisation = get_option($option, []);
        if (is_array($autorisation) && is_string($autorisation['empreinte'] ?? null)
            && hash_equals($autorisation['empreinte'], hash('sha256', $cle))
            && user_can((int) ($autorisation['auteur'] ?? 0), 'manage_options')) {
            return ['lot'=>$lot, 'auteur'=>(int) $autorisation['auteur']];
        }
    }
    return ifce_erreur('Clé de publication refusée.', 403);
}

function ifce_grilles_publier(WP_REST_Request $request) {
    $autorisation = ifce_grilles_lot($request);
    if (is_wp_error($autorisation)) {
        return $autorisation;
    }
    $lot = $autorisation['lot'];
    $attendue = $lot['attendue'] ?? null;
    if (!is_int($attendue) || $attendue < 0 || !is_bool($lot['appliquer'] ?? null)) {
        return ifce_erreur('Version attendue ou choix d’application non valide.');
    }
    $ref = ifce_grille_valider($lot['grille'] ?? null);
    if (is_wp_error($ref)) {
        return $ref;
    }
    $version = ifce_grille_creer($ref, $attendue, $autorisation['auteur']);
    if (is_wp_error($version)) {
        return $version;
    }
    $classe = strtoupper($ref['codeGips'] ?? '');
    if ($classe !== '' && ifce_grille_derniere($ref['code']) === $version) {
        update_option('ifce_grille_code_gips_' . $classe, $ref['code'], false);
    }
    $appliquee = false;
    $organisation = ifce_organisation();
    if ($lot['appliquer'] && $organisation && ifce_grille_derniere($ref['code']) === $version) {
        foreach ($organisation['groupes'] as $groupe) {
            if ($groupe['classe'] !== $classe && $groupe['dossier'] !== $ref['code']
                && $ref['code'] !== 'GIPS-' . $groupe['classe']
                && !($groupe['classe'] === '4AESC' && $ref['code'] === ifce_grille_pilote_code())) {
                continue;
            }
            $GLOBALS['ifce_scope'] = ['annee'=>$organisation['annee'],'groupe'=>$groupe];
            $scope = ifce_grille_perimetre();
            if ($scope['ue'] === $ref['code'] && $scope['version'] <= $attendue) {
                $appliquee = ifce_grille_affecter($version, $scope['version']) || $appliquee;
            } elseif ($scope['ue'] === $ref['code'] && $scope['version'] === $version) {
                $appliquee = true;
            }
        }
        unset($GLOBALS['ifce_scope']);
    } elseif ($lot['appliquer'] && $ref['code'] === ifce_grille_pilote_code()) {
        $scope = ifce_grille_perimetre();
        // Ne pas remplacer une version affectée entre-temps ni régresser sur une publication plus récente.
        if (ifce_grille_derniere($ref['code']) === $version && $scope['version'] <= $attendue) {
            $appliquee = ifce_grille_affecter($version, $scope['version']);
        }
    }
    return ifce_reponse(['code'=>$ref['code'],'version'=>$version,'appliquee'=>$appliquee]);
}
