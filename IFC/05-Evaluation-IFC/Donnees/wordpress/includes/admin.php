<?php
defined('ABSPATH') || exit;

function ifce_workspace_url(): string {
    return admin_url('admin-post.php?action=ifce_workspace');
}

function ifce_admin_menu(): void {
    add_menu_page('IFC Évaluations', 'IFC Évaluations', 'manage_options', 'ifc-evaluations', 'ifce_setup', 'dashicons-welcome-learn-more');
}

function ifce_access_link(): string {
    if (!is_user_logged_in()) {
        return ifce_ms_actif() ? ifce_ms_formulaire()
            : '<p><a href="' . esc_url(wp_login_url(ifce_workspace_url())) . '">Se connecter à IFC Évaluations</a></p>';
    }
    if (!ifce_direction() && ifce_ms_actif() && !ifce_ms_session_valide()) {
        return '<p><a href="' . esc_url(wp_logout_url(ifce_url_enseignants())) . '">Se reconnecter avec Microsoft</a></p>';
    }
    return '<p><a href="' . esc_url(ifce_url_enseignants()) . '">Ouvrir IFC Évaluations</a></p>';
}

function ifce_setup(): void {
    if (!ifce_direction()) {
        wp_die('Accès réservé.');
    }
    $organisation = ifce_organisation();
    $microsoft = ifce_ms_configuration();
    ?>
    <div class="wrap">
      <h1>IFC Évaluations</h1>
      <?php if (get_option('ifce_schema') !== IFCE_SCHEMA): ?>
        <div class="notice notice-error"><p><strong>Mise à jour des tables non terminée.</strong>
          <?php echo esc_html((string) get_option('ifce_migration_erreur', 'Rechargez cette page.')); ?></p></div>
      <?php endif; ?>
      <?php if ($organisation): ?>
        <p><strong><?php echo esc_html($organisation['annee']); ?></strong> ·
          <?php echo esc_html(count($organisation['groupes']) . ' groupes · ' . count($organisation['etudiants']) . ' étudiants · ' . count($organisation['enseignants']) . ' enseignants'); ?></p>
      <?php else: ?>
        <p>Pour ouvrir l’année scolaire, publiez-la depuis la page <strong>IFC Évaluations</strong> sur T: (onglet Année et comptes).</p>
      <?php endif; ?>
      <p><a class="button button-primary" href="<?php echo esc_url(ifce_url_enseignants()); ?>">Ouvrir l’espace direction</a></p>
      <h2>Clé Direction</h2>
      <p>La clé Direction autorise, depuis la page IFC Évaluations sur T:, la publication de l’année, des grilles et des décisions du Conseil, ainsi que la validation des comptes enseignants.</p>
      <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
        <input type="hidden" name="action" value="ifce_cle_direction">
        <?php wp_nonce_field('ifce_cle_direction'); ?>
        <?php submit_button(get_option('ifce_cle_direction') ? 'Remplacer la clé Direction' : 'Créer la clé Direction'); ?>
      </form>
      <h2>Connexion des enseignants</h2>
      <p><?php echo $microsoft ? 'L’accès réservé d’Horaire est disponible sur ce site.' : 'Vérifiez la configuration Microsoft de l’extension Horaire.'; ?></p>
      <p>Les propositions de correspondance s’affichent sur T: (onglet Année et comptes) après la première connexion des enseignants.</p>
      <h2>Grilles des UE</h2>
      <p><a class="button" href="<?php echo esc_url(ifce_grilles_url()); ?>">Voir les grilles publiées et la clé</a></p>
      <h2>Répertoire GIPS</h2>
      <p><a class="button" href="<?php echo esc_url(ifce_repertoire_url()); ?>">Consulter un extrait GIPS local</a></p>
    </div>
    <?php
}

