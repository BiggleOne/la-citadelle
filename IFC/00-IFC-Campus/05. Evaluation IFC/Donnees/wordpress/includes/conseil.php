<?php
defined('ABSPATH') || exit;

// Décision du Conseil des études, seconde session et réouverture des fiches.
// Décision automatique (directeur, 08/12/2026) : l’enseignant tient lieu de Conseil des études. Dès que toutes les fiches
// d’un étudiant sont validées (et la maîtrise notée en cas de réussite), la décision s’enregistre d’elle-même, motivée par
// les enseignants (« auto » dans la décision). Elle suit les fiches tant que l’encodage n’est pas clôturé.
// La direction peut la remplacer depuis T: (onglet Suivi et Conseil, clé Direction) : sa décision n’est plus automatique.

const IFCE_DECISIONS = ['reussite', 'ajourne', 'refus'];

// Décision en vigueur, ou null. Une ligne sans décision (« decision » vide) annule la décision automatique précédente.
function ifce_decision_actuelle(string $etudiant, int $session): ?array {
    global $wpdb;
    $table = ifce_table('decisions');
    $row = $wpdb->get_row($wpdb->prepare(
        "SELECT revision, contenu, date_utc FROM $table WHERE groupe = %s AND session_no = %d AND etudiant = %s ORDER BY revision DESC LIMIT 1",
        ifce_cle_groupe(), $session, $etudiant
    ), ARRAY_A);
    if (!$row) {
        return null;
    }
    $decision = json_decode($row['contenu'], true, 12, JSON_THROW_ON_ERROR);
    if (($decision['decision'] ?? '') === '') {
        return null;
    }
    $decision['revision'] = (int) $row['revision'];
    $decision['enregistree'] = $row['date_utc'];
    return $decision;
}

function ifce_decision_derniere_revision(string $etudiant, int $session): int {
    global $wpdb;
    return (int) $wpdb->get_var($wpdb->prepare(
        'SELECT MAX(revision) FROM ' . ifce_table('decisions') . ' WHERE groupe = %s AND session_no = %d AND etudiant = %s',
        ifce_cle_groupe(), $session, $etudiant
    ));
}

function ifce_inscrire_decision(string $etudiant, int $session, int $revision, array $decision, int $auteur): bool {
    global $wpdb;
    $silence = $wpdb->suppress_errors(true);
    try {
        return $wpdb->insert(ifce_table('decisions'), [
            'groupe'=>ifce_cle_groupe(), 'session_no'=>$session, 'etudiant'=>$etudiant, 'revision'=>$revision,
            'auteur'=>$auteur, 'date_utc'=>current_time('mysql', true), 'contenu'=>wp_json_encode($decision),
        ], ['%s', '%d', '%s', '%d', '%d', '%s', '%s']) === 1;
    } finally {
        $wpdb->suppress_errors($silence);
    }
}

// Acquis à représenter en seconde session, ou null si l’étudiant n’est pas ajourné.
function ifce_reprises(string $etudiant): ?array {
    $premiere = ifce_decision_actuelle($etudiant, 1);
    return ($premiere['decision'] ?? '') === 'ajourne' ? array_values($premiere['reprises'] ?? []) : null;
}

// Une fiche se modifie tant que la décision est automatique (elle suit les fiches) ou absente, ou après une réouverture
// depuis T:. Une décision de la direction la verrouille. En première session, la fiche ne bouge plus dès que la seconde
// session de l’étudiant a commencé (ses acquis à représenter en dépendent). Renvoie la raison du verrou, ou ''.
function ifce_fiche_verrou(string $etudiant, int $session, array $fiche): string {
    global $wpdb;
    if (!empty($fiche['rouverte'])) {
        return '';
    }
    $decision = ifce_decision_actuelle($etudiant, $session);
    if ($decision !== null && empty($decision['auto'])) {
        return 'Le Conseil des études a statué. Demandez à la direction de rouvrir la fiche.';
    }
    if ($session === 1 && $decision !== null && (int) $wpdb->get_var($wpdb->prepare(
        'SELECT COUNT(*) FROM ' . ifce_table('fiches') . ' WHERE groupe = %s AND session_no = 2 AND etudiant = %s', ifce_cle_groupe(), $etudiant))) {
        return 'La seconde session de cet étudiant a commencé. Demandez à la direction de rouvrir la fiche.';
    }
    return '';
}

// Décision automatique d’après les fiches validées (règle du directeur, 08/12/2026), ou null tant qu’elle n’est pas possible :
// tous les acquis atteints et maîtrise notée par tous les cours : réussite, cote = 50 + points de maîtrise ;
// un acquis non atteint, toutes les fiches validées : ajournement en première session (acquis non atteints à représenter),
// refus en seconde session. La motivation reprend celle de chaque enseignant qui a mis un Non acquis.
function ifce_decision_automatique(array $ref, string $etudiant, int $session): ?array {
    $bilan = ifce_conseil_bilan($ref, $etudiant, $session);
    if (!$bilan['validees']) {
        return null;
    }
    $contenu = ['cote'=>null, 'motivation'=>'', 'motivations'=>(object) [], 'dateConseil'=>gmdate('Y-m-d'), 'reprises'=>[],
        'versionGrille'=>$ref['version'], 'auto'=>true];
    if ($bilan['resultat'] === 'A') {
        if ($bilan['total'] === null) {
            return null;
        }
        return ['decision'=>'reussite', 'cote'=>round(50 + $bilan['total'], 2)] + $contenu;
    }
    if ($bilan['resultat'] !== 'NA') {
        return null;
    }
    $reprises = $session === 2 ? (ifce_reprises($etudiant) ?? []) : [];
    $motivations = [];
    foreach ($ref['cours'] as $c) {
        // Seconde session : seuls les cours réévalués motivent (les autres gardent leur fiche de première session).
        if ($session === 2 && !array_filter($ref['criteres'], static fn($k) => $k['cours'] === $c['id'] && in_array($k['acquis'], $reprises, true))) {
            continue;
        }
        $f = ifce_fiche_actuelle($etudiant, $c['id'], $session);
        $texte = trim((string) ($f['motivation'] ?? ''));
        if ($f['valide'] && $texte !== '') {
            $motivations[$c['id']] = $texte;
        }
    }
    // Un seul texte : tel quel ; plusieurs cours : chaque texte précédé du nom de son cours.
    $noms = array_column($ref['cours'], 'nom', 'id');
    $motivation = count($motivations) === 1 ? reset($motivations)
        : implode("\n\n", array_map(static fn($id, $t) => ($noms[$id] ?? $id) . ' : ' . $t, array_keys($motivations), $motivations));
    $contenu = ['motivation'=>$motivation, 'motivations'=>(object) $motivations] + $contenu;
    if ($session === 2) {
        return ['decision'=>'refus'] + $contenu;
    }
    return ['decision'=>'ajourne', 'reprises'=>array_keys(array_filter($bilan['acquis'], static fn($e) => $e === 'NA'))] + $contenu;
}

// Après chaque enregistrement d’une fiche : la décision automatique suit les fiches. Une décision de la direction ne bouge pas.
// Si la décision n’est plus possible (fiche rouverte), une ligne vide l’annule ; l’historique garde toutes les lignes.
function ifce_decision_suivre(string $etudiant, int $session, int $auteur): void {
    $actuelle = ifce_decision_actuelle($etudiant, $session);
    if ($actuelle !== null && empty($actuelle['auto'])) {
        return;
    }
    $auto = ifce_decision_automatique(ifce_fixture()['referentiel'], $etudiant, $session);
    if ($auto === null && $actuelle === null) {
        return;
    }
    $comparer = static fn(?array $d) => $d === null ? null
        : wp_json_encode([$d['decision'], $d['cote'] ?? null, $d['motivation'] ?? '', array_values($d['reprises'] ?? []), $d['versionGrille'] ?? null]);
    if ($comparer($auto) === $comparer($actuelle)) {
        return;
    }
    ifce_inscrire_decision($etudiant, $session, ifce_decision_derniere_revision($etudiant, $session) + 1,
        $auto ?? ['decision'=>'', 'auto'=>true], $auteur);
}

// Les actions de T: s’exécutent au nom du compte qui a créé la clé Direction.
function ifce_conseil_scope(array $lot, int $auteur) {
    wp_set_current_user($auteur);
    $annee = $lot['annee'] ?? null;
    $groupe = $lot['groupe'] ?? null;
    if (!ifce_annee_valide($annee) || !ifce_identifiant_gips($groupe)) {
        return ifce_erreur('Choisissez l’année et le groupe.');
    }
    ifce_selectionner_scope(['annee'=>$annee, 'groupe'=>$groupe]);
    $scope = ifce_scope();
    if (($scope['annee'] ?? '') !== $annee || ($scope['groupe']['id'] ?? '') !== $groupe) {
        return ifce_erreur('Ce groupe n’est pas publié sur le site pour cette année.', 404);
    }
    return $scope;
}

function ifce_conseil_etat_fiche(array $fiche, bool $contenu, bool $brouillons = false): array {
    $a_contenu = array_filter((array) $fiche['notes'], static fn($n) => ($n['etat'] ?? '') !== '' || trim($n['observation'] ?? '') !== '')
        || array_filter((array) $fiche['points'], static fn($p) => $p !== null);
    $etat = $fiche['valide'] ? 'valide' : (!empty($fiche['rouverte']) ? 'rouverte' : ($a_contenu ? 'brouillon' : 'vide'));
    // Un brouillon reste privé : seul son état est transmis.
    // Pour la saisie de la direction, le brouillon est transmis aussi, pour être repris et non écrasé.
    return $contenu && ($fiche['valide'] || $brouillons) ? ['etat'=>$etat] + $fiche : ['etat'=>$etat, 'revision'=>$fiche['revision'], 'valide'=>false,
        'notes'=>(object) [], 'points'=>(object) [], 'maitrise'=>(object) []];
}

function ifce_conseil_groupe(array $lot, int $auteur, bool $brouillons = false) {
    $scope = ifce_conseil_scope($lot, $auteur);
    if (is_wp_error($scope)) {
        return $scope;
    }
    $fixture = ifce_fixture();
    $organisation = ifce_organisation($scope['annee']);
    $cours = [];
    foreach ($fixture['referentiel']['cours'] as $c) {
        $ids = $scope['groupe']['cours'][$c['id']]['enseignants'] ?? [];
        usort($ids, static fn($a, $b) => strnatcasecmp(ifce_cle_tri($organisation['enseignants'][$a] ?? []), ifce_cle_tri($organisation['enseignants'][$b] ?? [])));
        $cours[] = ['id'=>$c['id'], 'nom'=>implode(' · ', array_map(static fn($id) =>
            trim(($organisation['enseignants'][$id]['prenom'] ?? '') . ' ' . ($organisation['enseignants'][$id]['nom'] ?? '')), $ids))
            ?: 'Aucun enseignant attribué'];
    }
    $dossiers = [];
    foreach ($fixture['etudiants'] as $e) {
        $dossier = ['s1'=>['fiches'=>[], 'decision'=>ifce_decision_actuelle($e['id'], 1)], 's2'=>null];
        foreach ($cours as $c) {
            $dossier['s1']['fiches'][$c['id']] = ifce_conseil_etat_fiche(ifce_fiche_actuelle($e['id'], $c['id'], 1), true, $brouillons);
        }
        $reprises = ifce_reprises($e['id']);
        if ($reprises !== null) {
            $dossier['s2'] = ['fiches'=>[], 'decision'=>ifce_decision_actuelle($e['id'], 2), 'reprises'=>$reprises];
            foreach ($cours as $c) {
                $dossier['s2']['fiches'][$c['id']] = ifce_conseil_etat_fiche(ifce_fiche_actuelle($e['id'], $c['id'], 2), true, $brouillons);
            }
        }
        $dossiers[$e['id']] = $dossier;
    }
    return ifce_reponse([
        'annee'=>$scope['annee'], 'groupe'=>$scope['groupe']['id'], 'titreGroupe'=>$scope['groupe']['titre'],
        'grilleDisponible'=>(bool) $fixture['referentiel']['version'], 'referentiel'=>$fixture['referentiel'],
        'anneeActive'=>$scope['annee'] === get_option('ifce_annee_active', ''),
        'encodageClos'=>ifce_encodage_clos()['date'] ?? null,
        // Dates des examens par session et par cours : elles datent les grilles imprimées.
        'datesExamen'=>ifce_dates_examen_ecran(),
        'etudiants'=>$fixture['etudiants'], 'comptes'=>$cours, 'dossiers'=>(object) $dossiers,
        // Signatures des enseignants du groupe, images comprises : grilles et motivations imprimées sur T:.
        'signatures'=>ifce_signatures_du_groupe(),
    ]);
}

// Bilan d’un étudiant pour la décision, calculé comme evaluation.js (bilan, dossierSession2, decisionsPossibles) :
// résultat des acquis (A, NA ou incomplet) sur les fiches validées, maîtrise complète, toutes les fiches validées.
function ifce_conseil_bilan(array $ref, string $etudiant, int $session): array {
    $evaluateurs = array_values(array_filter($ref['cours'], static fn($c) => (bool) array_filter($ref['criteres'], static fn($k) => $k['cours'] === $c['id'])));
    $evaluateurs = $evaluateurs ?: $ref['cours'];
    $reprises = $session === 2 ? (ifce_reprises($etudiant) ?? []) : [];
    $fiches = [];
    foreach ($ref['cours'] as $c) {
        $f1 = ifce_fiche_actuelle($etudiant, $c['id'], 1);
        $f1 = ['valide'=>(bool) $f1['valide'], 'notes'=>json_decode(wp_json_encode($f1['notes']), true) ?: [], 'points'=>json_decode(wp_json_encode($f1['points']), true) ?: []];
        if ($session === 1) {
            $fiches[$c['id']] = $f1;
            continue;
        }
        // Cours sans critère d’un acquis à représenter : sa fiche de première session est gardée telle quelle (même règle que evaluation.js).
        if (!array_filter($ref['criteres'], static fn($k) => $k['cours'] === $c['id'] && in_array($k['acquis'], $reprises, true))) {
            $fiches[$c['id']] = $f1;
            continue;
        }
        $f2 = ifce_fiche_actuelle($etudiant, $c['id'], 2);
        $f2 = ['valide'=>(bool) $f2['valide'], 'notes'=>json_decode(wp_json_encode($f2['notes']), true) ?: [], 'points'=>json_decode(wp_json_encode($f2['points']), true) ?: []];
        $notes = [];
        foreach ($ref['criteres'] as $k) {
            if ($k['cours'] !== $c['id']) {
                continue;
            }
            $source = in_array($k['acquis'], $reprises, true) ? $f2 : $f1;
            if ($source['valide'] && isset($source['notes'][$k['id']])) {
                $notes[$k['id']] = $source['notes'][$k['id']];
            }
        }
        $fiches[$c['id']] = ['valide'=>$f1['valide'] && $f2['valide'], 'notes'=>$notes, 'points'=>$f2['points']];
    }
    $etats = [];
    foreach ($ref['acquis'] as $a) {
        $valeurs = [];
        foreach ($ref['criteres'] as $k) {
            if ($k['acquis'] === $a['id'] && !empty($k['requis'])) {
                $f = $fiches[$k['cours']] ?? null;
                $valeurs[] = $f && $f['valide'] ? (string) ($f['notes'][$k['id']]['etat'] ?? '') : '';
            }
        }
        $etats[$a['id']] = in_array('NA', $valeurs, true) ? 'NA' : ($valeurs && !array_diff($valeurs, ['A']) ? 'A' : 'incomplet');
    }
    $resultat = in_array('NA', $etats, true) ? 'NA' : ($etats && !array_diff($etats, ['A']) ? 'A' : 'incomplet');
    $dimensions = $ref['dimensions'] ?? [];
    $ponderations = $ref['ponderations'] ?? null;
    $ponderee = is_array($ponderations) && count($ponderations) === count($dimensions);
    // Poids de chaque cours dans la moyenne : ses périodes plus son autonomie (comme poidsCours dans evaluation.js).
    $brut = array_map(static fn($c) => (float) ($c['periodes'] ?? 0) + (float) ($c['autonomie'] ?? ($c['autonomieAttribuee'] ?? 0)), $evaluateurs);
    $somme = array_sum($brut);
    $maitrise = (bool) $dimensions;
    $total = 0.0;
    foreach ($dimensions as $i => $d) {
        $max = $ponderee ? (float) $ponderations[$i] : 50 / count($dimensions);
        foreach ($evaluateurs as $j => $c) {
            $f = $fiches[$c['id']];
            $p = $f['points'][$i] ?? ($f['points'][(string) $i] ?? null);
            if (!$f['valide'] || (!is_int($p) && !is_float($p)) || $p < 0 || $p > $max) {
                $maitrise = false;
                continue;
            }
            $total += $p * ($somme > 0 ? $brut[$j] / $somme : 1 / count($evaluateurs));
        }
    }
    $validees = (bool) $evaluateurs && !array_filter($evaluateurs, static fn($c) => !$fiches[$c['id']]['valide']);
    return ['resultat'=>$resultat, 'acquis'=>$etats, 'maitrise'=>$maitrise, 'total'=>$maitrise ? $total : null, 'validees'=>$validees];
}

// Règle de décision (directeur, 28/11/2026) : la raison du refus, ou '' si la décision est possible.
function ifce_conseil_refus_decision(array $bilan, string $decision, int $session): string {
    if ($decision === 'reussite' && !($bilan['resultat'] === 'A' && $bilan['maitrise'])) {
        return $bilan['resultat'] === 'NA' ? 'Réussite impossible : un acquis n’est pas atteint.'
            : ($bilan['resultat'] === 'A' ? 'Réussite impossible : la maîtrise n’est pas encore notée par tous les cours.' : 'Réussite impossible : des fiches ne sont pas encore validées.');
    }
    if ($decision === 'ajourne' && $bilan['resultat'] !== 'NA') {
        return 'Ajournement impossible : aucun acquis non atteint.';
    }
    if ($decision === 'refus' && !$bilan['validees']) {
        return 'Refus impossible : toutes les fiches doivent être validées.';
    }
    return '';
}

function ifce_conseil_session($valeur): int {
    return in_array($valeur, [1, 2], true) ? $valeur : 0;
}

function ifce_conseil_decider(array $lot, int $auteur) {
    $scope = ifce_conseil_scope($lot, $auteur);
    if (is_wp_error($scope)) {
        return $scope;
    }
    $fixture = ifce_fixture();
    if ((int) ($fixture['referentiel']['version'] ?? 0) <= 0) {
        return ifce_erreur('La grille d’évaluation n’est pas encore publiée pour ce groupe.', 409);
    }
    $etudiant = $lot['etudiant'] ?? '';
    $session = ifce_conseil_session($lot['session'] ?? null);
    $decision = $lot['decision'] ?? '';
    if (!is_string($etudiant) || !in_array($etudiant, array_column($fixture['etudiants'], 'id'), true)) {
        return ifce_erreur('Cet étudiant ne fait pas partie du groupe.', 404);
    }
    if (!$session || !in_array($decision, IFCE_DECISIONS, true) || ($session === 2 && $decision === 'ajourne')) {
        return ifce_erreur('Choisissez une décision valide pour cette session.');
    }
    if ($session === 2 && ifce_reprises($etudiant) === null) {
        return ifce_erreur('La seconde session n’est ouverte qu’après un ajournement en première session.', 409);
    }
    $actuelle = ifce_decision_actuelle($etudiant, $session);
    if (($lot['revision'] ?? null) !== ($actuelle['revision'] ?? 0)) {
        return ifce_erreur('La décision a changé depuis le chargement. Actualisez le groupe.', 409);
    }
    $refus = ifce_conseil_refus_decision(ifce_conseil_bilan($fixture['referentiel'], $etudiant, $session), $decision, $session);
    if ($refus !== '') {
        return ifce_erreur($refus);
    }
    $cote = $lot['cote'] ?? null;
    if ($decision === 'reussite') {
        if ((!is_int($cote) && !is_float($cote)) || !is_finite((float) $cote) || $cote < 50 || $cote > 100) {
            return ifce_erreur('Indiquez la cote retenue, entre 50 et 100.');
        }
        $cote = round((float) $cote, 2);
    } else {
        $cote = null;
    }
    $motivation = $lot['motivation'] ?? '';
    if (!is_string($motivation) || strlen($motivation) > 8000) {
        return ifce_erreur('La motivation est trop longue.');
    }
    $motivation = sanitize_textarea_field($motivation);
    if ($decision !== 'reussite' && trim($motivation) === '') {
        return ifce_erreur('Motivez l’ajournement ou le refus.');
    }
    $date = $lot['dateConseil'] ?? '';
    if (!ifce_date_gips($date)) {
        return ifce_erreur('Indiquez la date du Conseil des études.');
    }
    $reprises = [];
    if ($decision === 'ajourne') {
        $acquis = array_column($fixture['referentiel']['acquis'], 'id');
        $reprises = $lot['reprises'] ?? null;
        if (!is_array($reprises) || !array_is_list($reprises) || !$reprises
            || array_filter($reprises, static fn($a) => !is_string($a) || !in_array($a, $acquis, true))
            || count(array_unique($reprises)) !== count($reprises)) {
            return ifce_erreur('Choisissez les acquis à représenter en seconde session.');
        }
    }
    // Décision de la direction : elle remplace la décision automatique et verrouille les fiches de la session.
    $contenu = ['decision'=>$decision, 'cote'=>$cote, 'motivation'=>$motivation, 'dateConseil'=>$date, 'reprises'=>$reprises,
        'versionGrille'=>$fixture['referentiel']['version'], 'auto'=>false];
    $revision = ifce_decision_derniere_revision($etudiant, $session) + 1;
    if (!ifce_inscrire_decision($etudiant, $session, $revision, $contenu, $auteur)) {
        return ifce_erreur('La décision n’a pas été enregistrée. Actualisez le groupe.', 409);
    }
    return ifce_reponse(['revision'=>$revision] + $contenu);
}

function ifce_conseil_rouvrir(array $lot, int $auteur) {
    $scope = ifce_conseil_scope($lot, $auteur);
    if (is_wp_error($scope)) {
        return $scope;
    }
    $fixture = ifce_fixture();
    $etudiant = $lot['etudiant'] ?? '';
    $cours = $lot['cours'] ?? '';
    $session = ifce_conseil_session($lot['session'] ?? null);
    if (!is_string($etudiant) || !in_array($etudiant, array_column($fixture['etudiants'], 'id'), true)
        || !is_string($cours) || !in_array($cours, array_column($fixture['referentiel']['cours'], 'id'), true) || !$session) {
        return ifce_erreur('Fiche introuvable.', 404);
    }
    $fiche = ifce_fiche_actuelle($etudiant, $cours, $session);
    if (($lot['revision'] ?? null) !== $fiche['revision']) {
        return ifce_erreur('La fiche a changé depuis le chargement. Actualisez le groupe.', 409);
    }
    if (!$fiche['valide']) {
        return ifce_erreur('Seule une fiche validée peut être rouverte.', 409);
    }
    // La révision rouverte garde la saisie validée : l’enseignant la corrige puis la valide de nouveau.
    $suivante = ifce_fiche_json(['valide'=>false, 'rouverte'=>true, 'notes'=>$fiche['notes'], 'maitrise'=>$fiche['maitrise'],
        'points'=>$fiche['points'], 'motivation'=>$fiche['motivation'] ?? ''], $fiche['revision'] + 1);
    wp_set_current_user($auteur);
    if (!ifce_inscrire_fiche($etudiant, $cours, $fiche['revision'] + 1, $suivante, $session)) {
        return ifce_erreur('La fiche n’a pas été rouverte. Actualisez le groupe.', 409);
    }
    ifce_decision_suivre($etudiant, $session, $auteur);
    return ifce_reponse(ifce_conseil_etat_fiche($suivante, false));
}

// Avancement de tous les groupes publiés, pour l’onglet Suivi de la page sur T:. Lecture seule, sans contenu des fiches.
function ifce_suivi_annee(array $lot, int $auteur) {
    global $wpdb;
    wp_set_current_user($auteur);
    $annee = $lot['annee'] ?? null;
    if (!ifce_annee_valide($annee)) {
        return ifce_erreur('Année scolaire invalide.');
    }
    $organisation = ifce_organisation($annee);
    if (!$organisation) {
        return ifce_erreur('Cette année n’est pas encore publiée sur le site.', 404);
    }
    $prefixe = $wpdb->esc_like('gips-' . $annee . '-') . '%';
    $fiches = ifce_table('fiches');
    $lignes = $wpdb->get_results($wpdb->prepare(
        "SELECT f.groupe, f.etudiant, f.cours, f.contenu FROM $fiches f WHERE f.groupe LIKE %s AND f.session_no = 1
         AND f.revision = (SELECT MAX(g.revision) FROM $fiches g WHERE g.groupe = f.groupe AND g.session_no = 1
         AND g.etudiant = f.etudiant AND g.cours = f.cours)", $prefixe
    ), ARRAY_A);
    $par_groupe = [];
    foreach ($lignes as $l) {
        $par_groupe[$l['groupe']][] = $l;
    }
    // Décisions en vigueur de première session : la dernière ligne de chaque étudiant, sauf une décision automatique annulée.
    $decisions = [];
    $table_decisions = ifce_table('decisions');
    foreach ($wpdb->get_results($wpdb->prepare(
        "SELECT d.groupe, d.etudiant, d.contenu FROM $table_decisions d WHERE d.groupe LIKE %s AND d.session_no = 1
         AND d.revision = (SELECT MAX(e.revision) FROM $table_decisions e WHERE e.groupe = d.groupe AND e.session_no = 1 AND e.etudiant = d.etudiant)", $prefixe
    ), ARRAY_A) as $d) {
        if ((json_decode($d['contenu'], true)['decision'] ?? '') !== '') {
            $decisions[$d['groupe']][$d['etudiant']] = true;
        }
    }
    $grilles = [];
    foreach ($wpdb->get_results($wpdb->prepare(
        'SELECT groupe, ue, version FROM ' . ifce_table('grilles_groupes') . ' WHERE groupe LIKE %s', $prefixe
    ), ARRAY_A) as $g) {
        $grilles[$g['groupe']] = ['ue'=>$g['ue'], 'version'=>(int) $g['version']];
    }
    $resultat = [];
    foreach ($organisation['groupes'] as $g) {
        if (!$g['cours'] || !$g['inscrits']) {
            continue;
        }
        $cle = ifce_identifiant_groupe($annee, $g['id']);
        $etudiants = array_flip(array_column(ifce_etudiants_actifs($organisation, $g), 'id'));
        $valides = $brouillons = 0;
        foreach ($par_groupe[$cle] ?? [] as $l) {
            if (!isset($etudiants[$l['etudiant']], $g['cours'][$l['cours']])) {
                continue;
            }
            $fiche = json_decode($l['contenu'], true);
            if (!is_array($fiche)) {
                continue;
            }
            if (!empty($fiche['valide'])) {
                $valides++;
            } elseif (ifce_conseil_etat_fiche(ifce_fiche_json($fiche, 0), false)['etat'] !== 'vide') {
                $brouillons++;
            }
        }
        // Grille : celle déjà affectée au groupe, sinon une version publiée pour son UE.
        $ue = $g['classe'] === '4AESC' ? ifce_grille_pilote_code()
            : get_option('ifce_grille_code_gips_' . $g['classe'], $g['dossier'] ?: 'GIPS-' . $g['classe']);
        $affectee = $grilles[$cle] ?? null;
        $version = $affectee['version'] ?? ifce_grille_derniere($ue);
        $ref = $version ? ifce_grille_lire(($affectee['ue'] ?? '') ?: $ue, $version) : null;
        // Seuls les cours qui portent des critères attendent une fiche (pas le temps de stage de l’étudiant).
        $evaluateurs = $ref ? array_intersect(array_keys($g['cours']), array_unique(array_column($ref['criteres'], 'cours'))) : [];
        $nb_cours = $evaluateurs ? count($evaluateurs) : count($g['cours']);
        $resultat[] = [
            'id'=>$g['id'], 'titre'=>$g['titre'], 'fin'=>$g['fin'], 'etudiants'=>count($etudiants), 'cours'=>$nb_cours,
            'attendues'=>count($etudiants) * $nb_cours, 'valides'=>$valides, 'brouillons'=>$brouillons,
            'decisions'=>count(array_intersect_key($decisions[$cle] ?? [], $etudiants)),
            'grille'=>$version > 0,
        ];
    }
    return ifce_reponse(['annee'=>$annee, 'date'=>$organisation['date'], 'groupes'=>$resultat]);
}

// Saisie d’une fiche par la direction depuis T:, avec la clé Direction : mêmes contrôles que pour l’enseignant.
function ifce_saisie_direction(array $lot, int $auteur) {
    $scope = ifce_conseil_scope($lot, $auteur);
    if (is_wp_error($scope)) {
        return $scope;
    }
    if ($scope['annee'] !== get_option('ifce_annee_active', '')) {
        return ifce_erreur('Seule l’année active peut être encodée.', 409);
    }
    return ifce_sauver_fiche(['action'=>$lot['saisie'] ?? ''] + $lot, true);
}

// Clôture de l’encodage d’un groupe, décidée par la direction depuis T: (clé : identifiant du groupe sur le site).
function ifce_encodage_clos(?string $groupe = null): ?array {
    $clos = get_option('ifce_encodage_clos', []);
    $cle = $groupe ?? ifce_cle_groupe();
    return is_array($clos) && isset($clos[$cle]) && is_array($clos[$cle]) ? $clos[$cle] : null;
}

// Remise à zéro d’un groupe depuis T: (choix du directeur, 30/11/2026) : toutes ses fiches et décisions sont effacées, l’encodage est rouvert
// et le groupe est délié de sa version de grille ; il prendra la dernière version publiée. Définitif : aucune copie n’est gardée.
function ifce_groupe_remettre_a_zero(array $lot, int $auteur) {
    global $wpdb;
    $scope = ifce_conseil_scope($lot, $auteur);
    if (is_wp_error($scope)) {
        return $scope;
    }
    if (($lot['confirmation'] ?? '') !== $scope['groupe']['id']) {
        return ifce_erreur('Recopiez le code du groupe pour confirmer la remise à zéro.');
    }
    $cle = ifce_cle_groupe();
    $fiches = $wpdb->query($wpdb->prepare('DELETE FROM ' . ifce_table('fiches') . ' WHERE groupe = %s', $cle));
    $decisions = $wpdb->query($wpdb->prepare('DELETE FROM ' . ifce_table('decisions') . ' WHERE groupe = %s', $cle));
    $lien = $wpdb->query($wpdb->prepare('DELETE FROM ' . ifce_table('grilles_groupes') . ' WHERE groupe = %s', $cle));
    // Les signatures du groupe portent sur les fiches effacées : elles partent avec elles.
    $signatures = $wpdb->query($wpdb->prepare('DELETE FROM ' . ifce_table('signatures') . ' WHERE groupe = %s', $cle));
    if ($fiches === false || $decisions === false || $lien === false || $signatures === false) {
        return ifce_erreur('La remise à zéro n’a pas abouti. Actualisez le groupe et réessayez.', 500);
    }
    $clos = get_option('ifce_encodage_clos', []);
    if (is_array($clos) && isset($clos[$cle])) {
        unset($clos[$cle]);
        update_option('ifce_encodage_clos', $clos, false);
    }
    $dates = get_option('ifce_dates_examen', []);
    if (is_array($dates) && isset($dates[$cle])) {
        unset($dates[$cle]);
        update_option('ifce_dates_examen', $dates, false);
    }
    return ifce_reponse(['groupe'=>$scope['groupe']['id'], 'fiches'=>(int) $fiches, 'decisions'=>(int) $decisions]);
}

function ifce_encodage_clore(array $lot, int $auteur) {
    $scope = ifce_conseil_scope($lot, $auteur);
    if (is_wp_error($scope)) {
        return $scope;
    }
    $cle = ifce_cle_groupe();
    $clos = get_option('ifce_encodage_clos', []);
    $clos = is_array($clos) ? $clos : [];
    if (!empty($lot['clos'])) {
        $clos[$cle] = ['date'=>gmdate('Y-m-d'), 'auteur'=>$auteur];
    } else {
        unset($clos[$cle]);
    }
    update_option('ifce_encodage_clos', $clos, false);
    return ifce_reponse(['groupe'=>$scope['groupe']['id'], 'encodageClos'=>$clos[$cle]['date'] ?? null]);
}
