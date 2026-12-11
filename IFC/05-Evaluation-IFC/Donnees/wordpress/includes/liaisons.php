<?php
defined('ABSPATH') || exit;

function ifce_ecrire_option(string $nom, $avant, array $apres): bool {
    global $wpdb;
    if ($avant === $apres) {
        return true;
    }
    if ($avant === null) {
        $ecrit = $wpdb->query($wpdb->prepare(
            "INSERT IGNORE INTO $wpdb->options (option_name, option_value, autoload) VALUES (%s,%s,'no')",
            $nom, maybe_serialize($apres)
        ));
    } else {
        $ecrit = $wpdb->update($wpdb->options, ['option_value'=>maybe_serialize($apres)], [
            'option_name'=>$nom, 'option_value'=>maybe_serialize($avant),
        ]);
    }
    foreach ([$nom, 'alloptions', 'notoptions'] as $cle) {
        wp_cache_delete($cle, 'options');
    }
    return $ecrit === 1;
}

function ifce_liaisons(string $tenant): array {
    $nom = 'ifce_liaisons_' . strtolower($tenant);
    $etat = get_option($nom, null);
    $actives = $etat['actives'] ?? [];
    $anciennes = ifce_ms_reglages();
    if (($anciennes['tenant'] ?? '') === $tenant) {
        foreach (ifce_comptes_gips() as $gips => $uid) {
            $oid = $anciennes['identites'][$uid] ?? '';
            if (ifce_ms_guid($oid) && !isset($actives[$oid])) {
                $actives[$oid] = ['gips'=>(string) $gips, 'wp'=>(int) $uid];
            }
        }
    }
    return ['nom'=>$nom, 'avant'=>$etat, 'actives'=>$actives, 'demandes'=>$etat['demandes'] ?? []];
}

function ifce_gips_utilisateur(): string {
    $essai = ifce_essai_session();
    if ($essai !== '') {
        return $essai;
    }
    $uid = get_current_user_id();
    $config = ifce_ms_configuration();
    if (!$uid || !$config) {
        return '';
    }
    foreach (ifce_liaisons($config['tenant'])['actives'] as $liaison) {
        if ((int) $liaison['wp'] === $uid) {
            return $liaison['gips'];
        }
    }
    return '';
}

function ifce_session_annuelle(int $uid, array $config, string $preuve): bool {
    if (!$config) {
        return false;
    }
    foreach (ifce_liaisons($config['tenant'])['actives'] as $oid => $liaison) {
        if ((int) $liaison['wp'] === $uid && hash_equals($config['tenant'] . ':' . $oid, $preuve)) {
            return true;
        }
    }
    return false;
}

function ifce_demande_connexion(array $claims, array $config, array $organisation) {
    $oid = strtolower($claims['oid']);
    $tenant = $config['tenant'];
    $liaisons = ifce_liaisons($tenant);
    if (isset($liaisons['actives'][$oid])) {
        $liaison = $liaisons['actives'][$oid];
        $gips = $organisation['enseignants'][$liaison['gips']] ?? [];
        $uid = (int) $liaison['wp'];
        if ($gips && get_userdata($uid) && is_user_member_of_blog($uid) && !user_can($uid, 'manage_options')) {
            return $uid;
        }
        return ifce_erreur('Ton compte est reconnu. Aucune attribution GIPS active n’est disponible.', 403);
    }
    // Adresses autorisées par la direction sur T: (choix du directeur, 07/12/2026) : une adresse Microsoft par enseignant GIPS.
    // Une adresse autorisée ouvre l’accès dès la première connexion ; les autres sont refusées et signalées à la direction.
    $indices = array_values(array_filter(array_unique([
        ifce_adresse_gips($claims['preferred_username'] ?? ''),
        ifce_adresse_gips($claims['email'] ?? ''),
    ])));
    $autorisations = ifce_autorisations($tenant);
    $gips = '';
    foreach ($indices as $adresse) {
        if (isset($autorisations['adresses'][$adresse])) {
            $gips = $autorisations['adresses'][$adresse];
            break;
        }
    }
    $p = $gips !== '' ? ($organisation['enseignants'][$gips] ?? null) : null;
    if (!$p) {
        ifce_noter_refus($tenant, $indices[0] ?? '', $claims['name'] ?? '');
        return ifce_erreur('Connexion Microsoft vérifiée, mais ton adresse n’est pas encore autorisée. Demande à la direction de l’ajouter.', 403);
    }
    if (in_array($p['id'], array_column($liaisons['actives'], 'gips'), true)) {
        return ifce_erreur('Ta fiche est déjà reliée à un autre compte Microsoft. Contacte la direction.', 403);
    }
    $uid = ifce_compte_wordpress_gips($p, $tenant);
    if (is_wp_error($uid)) {
        return $uid;
    }
    $actives = $liaisons['actives'];
    $actives[$oid] = ['gips'=>$p['id'], 'wp'=>$uid, 'auteur'=>'autorisation', 'date'=>gmdate('c')];
    unset($liaisons['demandes'][$oid]);
    if (!ifce_ecrire_option($liaisons['nom'], $liaisons['avant'], ['actives'=>$actives, 'demandes'=>$liaisons['demandes']])) {
        return ifce_erreur('La connexion n’a pas pu être enregistrée. Réessaie.', 409);
    }
    return $uid;
}

// Adresses autorisées : {adresses: {adresse: gips}, refus: [{adresse, nom, recu}]}, une option par tenant Microsoft.
function ifce_autorisations(string $tenant): array {
    $nom = 'ifce_autorisations_' . strtolower($tenant);
    $etat = get_option($nom, null);
    return ['nom'=>$nom, 'avant'=>$etat, 'adresses'=>is_array($etat['adresses'] ?? null) ? $etat['adresses'] : [],
        'refus'=>array_values(array_filter(is_array($etat['refus'] ?? null) ? $etat['refus'] : [], static fn($r) => ($r['recu'] ?? 0) >= time() - 30 * DAY_IN_SECONDS))];
}

// Connexion refusée : gardée 30 jours (30 au plus) pour que la direction puisse attribuer l’adresse en un clic.
function ifce_noter_refus(string $tenant, string $adresse, $nom): void {
    if ($adresse === '') {
        return;
    }
    $a = ifce_autorisations($tenant);
    $refus = array_values(array_filter($a['refus'], static fn($r) => $r['adresse'] !== $adresse));
    array_unshift($refus, ['adresse'=>$adresse, 'nom'=>is_string($nom) ? mb_substr(sanitize_text_field($nom), 0, 80) : '', 'recu'=>time()]);
    ifce_ecrire_option($a['nom'], $a['avant'], ['adresses'=>$a['adresses'], 'refus'=>array_slice($refus, 0, 30)]);
}

// État des comptes pour T: : adresse autorisée et liaison de chaque enseignant GIPS, connexions refusées.
function ifce_comptes_direction(): array {
    $config = ifce_ms_configuration();
    if (!$config) {
        return ['adresses'=>(object) [], 'relies'=>[], 'refus'=>[]];
    }
    $a = ifce_autorisations($config['tenant']);
    $relies = array_values(array_unique(array_column(ifce_liaisons($config['tenant'])['actives'], 'gips')));
    return ['adresses'=>(object) array_flip($a['adresses']), 'relies'=>$relies, 'refus'=>array_map(static fn($r) => [
        'adresse'=>$r['adresse'], 'nom'=>$r['nom'], 'date'=>gmdate('c', $r['recu'])], $a['refus'])];
}

// Enregistrement depuis T: (clé Direction) : la liste complète remplace la précédente. {gips: adresse}, adresse vide = retirée.
// Retirer une adresse n’efface pas une liaison déjà faite.
function ifce_publier_autorisations($liste) {
    $config = ifce_ms_configuration();
    $organisation = ifce_organisation();
    if (!$config || !$organisation) {
        return ifce_erreur('Publiez d’abord l’année et vérifiez la connexion Microsoft.', 409);
    }
    if (!is_array($liste) || count($liste) > 1200) {
        return ifce_erreur('Liste des adresses invalide.');
    }
    $adresses = [];
    foreach ($liste as $gips => $adresse) {
        $gips = (string) $gips;
        if (!isset($organisation['enseignants'][$gips])) {
            return ifce_erreur('Un enseignant n’est plus dans l’année publiée. Actualisez la page.', 409);
        }
        if ($adresse === '' || $adresse === null) {
            continue;
        }
        $propre = ifce_adresse_gips($adresse);
        if ($propre === '') {
            return ifce_erreur('Adresse invalide : ' . mb_substr((string) $adresse, 0, 80) . '.');
        }
        if (isset($adresses[$propre])) {
            return ifce_erreur('La même adresse est donnée à deux enseignants : ' . $propre . '.');
        }
        $adresses[$propre] = $gips;
    }
    $a = ifce_autorisations($config['tenant']);
    $refus = array_values(array_filter($a['refus'], static fn($r) => !isset($adresses[$r['adresse']])));
    if (!ifce_ecrire_option($a['nom'], $a['avant'], ['adresses'=>$adresses, 'refus'=>$refus])) {
        return ifce_erreur('Les adresses ont changé entre-temps. Actualisez puis recommencez.', 409);
    }
    return ifce_reponse(['autorisees'=>count($adresses), 'comptes'=>ifce_comptes_direction()]);
}

function ifce_demandes_direction(): array {
    $config = ifce_ms_configuration();
    $organisation = ifce_organisation();
    if (!$config || !$organisation) {
        return [];
    }
    $demandes = [];
    foreach (ifce_liaisons($config['tenant'])['demandes'] as $oid => $d) {
        $p = $organisation['enseignants'][$d['gips']] ?? null;
        if ($p && $p['adresse'] && $p['adresse'] === $d['adresse'] && $d['recu'] >= time() - 30 * DAY_IN_SECONDS) {
            $demandes[] = ['id'=>$oid,'nom'=>$p['prenom'] . ' ' . $p['nom'],'adresse'=>$p['adresse']];
        }
    }
    return $demandes;
}

function ifce_publier_liaisons($ids, int $auteur) {
    $config = ifce_ms_configuration();
    $organisation = ifce_organisation();
    if (!$config || !$organisation || !is_array($ids) || !array_is_list($ids) || !$ids || count($ids) > 250) {
        return ifce_erreur('Sélectionnez des demandes du répertoire scolaire publié.');
    }
    $liaisons = ifce_liaisons($config['tenant']);
    $actives = $liaisons['actives'];
    $demandes = $liaisons['demandes'];
    $prevues = array_fill_keys(array_column($actives, 'gips'), true);
    $confirmer = [];
    foreach ($ids as $oid) {
        if (!ifce_ms_guid($oid) || !isset($demandes[$oid]) || isset($actives[$oid])) {
            return ifce_erreur('Une demande a déjà changé. Actualisez la liste.', 409);
        }
        $d = $demandes[$oid];
        $p = $organisation['enseignants'][$d['gips']] ?? [];
        $adresse = $p['adresse'] ?? '';
        if (!$adresse || $adresse !== $d['adresse'] || isset($prevues[$d['gips']]) || $d['recu'] < time() - 30 * DAY_IN_SECONDS
            || count(array_keys(array_column($organisation['enseignants'], 'adresse'), $adresse, true)) !== 1) {
            return ifce_erreur('Une adresse ou une liaison GIPS a changé. Vérifiez la demande.', 409);
        }
        $prevues[$d['gips']] = true;
        $confirmer[$oid] = $p;
    }
    foreach ($confirmer as $oid => $p) {
        $uid = ifce_compte_wordpress_gips($p, $config['tenant']);
        if (is_wp_error($uid)) {
            return $uid;
        }
        $actives[$oid] = ['gips'=>$p['id'],'wp'=>$uid,'auteur'=>$auteur,'date'=>gmdate('c')];
        unset($demandes[$oid]);
    }
    if (!ifce_ecrire_option($liaisons['nom'], $liaisons['avant'], compact('actives','demandes'))) {
        return ifce_erreur('Les demandes ont changé. Actualisez-les avant de recommencer.', 409);
    }
    return ifce_reponse(['validees'=>count($confirmer)]);
}
