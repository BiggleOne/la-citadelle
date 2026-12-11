<?php
defined('ABSPATH') || exit;

// Signature des enseignants (choix du directeur, 07/12/2026). Quand toutes ses fiches d’un groupe sont validées pour une session,
// l’enseignant signe une fois (doigt, souris ou stylet) ; il peut reprendre sa dernière signature dans un autre groupe.
// La signature couvre les révisions des fiches au moment où il signe : toute modification ultérieure la rend « à refaire ».
// Elle ne verrouille rien (la clôture reste à la direction). L’image reste privée : elle ne sort que vers l’enseignant lui-même,
// la direction (T:, clé Direction) et les feuilles imprimées ; jamais vers une page publique ni la médiathèque.

const IFCE_SIGNATURE_OCTETS = 150000;

// Cours que l’enseignant évalue dans le groupe ouvert : ses cours GIPS qui notent dans la grille (un cours sans critère ne note pas).
function ifce_signature_cours(string $prof): array {
    $scope = ifce_scope();
    if (!$scope || empty($scope['groupe']) || $prof === '') {
        return [];
    }
    $ref = ifce_fixture()['referentiel'];
    $avec = array_values(array_unique(array_column($ref['criteres'], 'cours')));
    $grille = array_column($ref['cours'], 'id');
    $evaluateurs = $avec ?: $grille;
    return array_values(array_intersect(array_column(ifce_cours_gips($scope['groupe'], $prof), 'id'), $evaluateurs));
}

// Fiches attendues de l’enseignant pour une session, avec leur révision actuelle si elles sont validées.
function ifce_signature_fiches(string $prof, int $session): array {
    $ref = ifce_fixture()['referentiel'];
    $empreinte = [];
    $attendues = 0;
    $validees = 0;
    foreach (ifce_signature_cours($prof) as $cours) {
        foreach (ifce_fixture()['etudiants'] as $etudiant) {
            $id = $etudiant['id'];
            if ($session === 2) {
                // Seconde session : seulement les étudiants ajournés, et le cours seulement s’il porte un critère d’un acquis repris.
                $reprises = ifce_reprises($id);
                if ($reprises === null || !array_filter($ref['criteres'], static fn($k) => $k['cours'] === $cours && in_array($k['acquis'], $reprises, true))) {
                    continue;
                }
            }
            $attendues++;
            $fiche = ifce_fiche_actuelle($id, $cours, $session);
            if ($fiche['valide']) {
                $validees++;
                $empreinte[$cours][$id] = $fiche['revision'];
            }
        }
    }
    foreach ($empreinte as &$liste) {
        ksort($liste, SORT_STRING);
    }
    unset($liste);
    ksort($empreinte, SORT_STRING);
    return ['attendues'=>$attendues, 'validees'=>$validees, 'empreinte'=>$empreinte];
}

function ifce_signature_ligne(string $groupe, int $session, string $prof): ?array {
    global $wpdb;
    $row = $wpdb->get_row($wpdb->prepare(
        'SELECT date_utc, image, contenu FROM ' . ifce_table('signatures') . ' WHERE groupe = %s AND session_no = %d AND enseignant = %s ORDER BY id DESC LIMIT 1',
        $groupe, $session, $prof
    ), ARRAY_A);
    if (!$row) {
        return null;
    }
    $contenu = json_decode($row['contenu'], true) ?: [];
    return ['date'=>$row['date_utc'], 'image'=>$row['image'], 'contenu'=>$contenu];
}

// État de la signature d’un enseignant dans le groupe ouvert : peut-il signer, a-t-il signé, la signature tient-elle encore ?
function ifce_signature_etat(string $prof, int $session): array {
    $fiches = ifce_signature_fiches($prof, $session);
    $complet = $fiches['attendues'] > 0 && $fiches['validees'] === $fiches['attendues'];
    $ligne = ifce_signature_ligne(ifce_cle_groupe(), $session, $prof);
    $etat = ['attendues'=>$fiches['attendues'], 'validees'=>$fiches['validees'], 'peutSigner'=>$complet, 'signee'=>null];
    if ($ligne) {
        $tient = $complet && ($ligne['contenu']['empreinte'] ?? null) == $fiches['empreinte'];
        $etat['signee'] = ['date'=>$ligne['date'], 'valide'=>$tient];
    }
    return $etat;
}

// Dernière signature de l’enseignant, tous groupes confondus : celle qu’il peut reprendre d’un clic.
function ifce_signature_derniere_image(string $prof): string {
    global $wpdb;
    return (string) $wpdb->get_var($wpdb->prepare(
        'SELECT image FROM ' . ifce_table('signatures') . ' WHERE enseignant = %s ORDER BY id DESC LIMIT 1', $prof
    ));
}

// Image envoyée par la page : PNG en data URL, taille et dimensions bornées.
function ifce_signature_image_valide($image): bool {
    if (!is_string($image) || strlen($image) > IFCE_SIGNATURE_OCTETS * 1.4 || !str_starts_with($image, 'data:image/png;base64,')) {
        return false;
    }
    $octets = base64_decode(substr($image, 22), true);
    if ($octets === false || strlen($octets) > IFCE_SIGNATURE_OCTETS || !str_starts_with($octets, "\x89PNG\r\n\x1a\n")) {
        return false;
    }
    $taille = @getimagesizefromstring($octets);
    return is_array($taille) && ($taille['mime'] ?? '') === 'image/png' && $taille[0] >= 40 && $taille[0] <= 1600 && $taille[1] >= 20 && $taille[1] <= 800;
}

function ifce_enregistrer_signature(WP_REST_Request $request) {
    $data = $request->get_json_params();
    $data = is_array($data) ? $data : [];
    if (ifce_essai_session() !== '') {
        return ifce_erreur('Compte d’essai : consultation seulement, rien n’est enregistré.', 403);
    }
    $prof = ifce_enseignant_du_scope();
    if (!ifce_scope() || $prof === '') {
        return ifce_erreur('La signature n’est possible que dans l’organisation annuelle.', 409);
    }
    $session = $data['session'] ?? 1;
    if (!in_array($session, [1, 2], true)) {
        return ifce_erreur('Session inconnue.');
    }
    if (($data['confirme'] ?? false) !== true) {
        return ifce_erreur('Cochez la confirmation avant de signer.');
    }
    $fiches = ifce_signature_fiches($prof, $session);
    if (!$fiches['attendues'] || $fiches['validees'] !== $fiches['attendues']) {
        $reste = $fiches['attendues'] - $fiches['validees'];
        return ifce_erreur('Il reste ' . $reste . ' fiche' . ($reste > 1 ? 's' : '') . ' à valider avant de signer.', 409);
    }
    $image = ($data['reprendre'] ?? false) === true ? ifce_signature_derniere_image($prof) : ($data['image'] ?? null);
    if (!ifce_signature_image_valide($image)) {
        return ifce_erreur(($data['reprendre'] ?? false) === true ? 'Aucune signature à reprendre : dessinez-la.' : 'La signature n’a pas pu être lue. Effacez et recommencez.');
    }
    $organisation = ifce_organisation(ifce_scope()['annee']);
    $personne = $organisation['enseignants'][$prof] ?? [];
    $contenu = ['empreinte'=>$fiches['empreinte'], 'cours'=>array_keys($fiches['empreinte']),
        'nom'=>trim(($personne['prenom'] ?? '') . ' ' . ($personne['nom'] ?? ''))];
    global $wpdb;
    $ok = $wpdb->insert(ifce_table('signatures'), [
        'groupe'=>ifce_cle_groupe(), 'session_no'=>$session, 'enseignant'=>$prof, 'auteur'=>get_current_user_id(),
        'date_utc'=>current_time('mysql', true), 'image'=>$image, 'contenu'=>wp_json_encode($contenu),
    ], ['%s', '%d', '%s', '%d', '%s', '%s', '%s']);
    if ($ok !== 1) {
        return ifce_erreur('La signature n’a pas été enregistrée. Réessayez.', 500);
    }
    return ifce_reponse(['session'=>$session, 'etat'=>ifce_signature_etat($prof, $session)]);
}

// Pour l’écran de l’enseignant : l’état de chaque session et, hors lecture seule, sa signature à reprendre.
function ifce_signature_ecran(bool $lecture_seule): ?array {
    $prof = ifce_enseignant_du_scope();
    if (!ifce_scope() || empty(ifce_scope()['groupe']) || $prof === '' || !ifce_signature_cours($prof)) {
        return null;
    }
    $ecran = ['sessions'=>[1=>ifce_signature_etat($prof, 1), 2=>ifce_signature_etat($prof, 2)]];
    $image = $lecture_seule ? '' : ifce_signature_derniere_image($prof);
    $ecran['derniere'] = $image !== '' ? $image : null;
    return $ecran;
}

// Signatures de tous les enseignants du groupe ouvert, images comprises : pour la direction seulement
// (Direction en ligne et T:), qui imprime les grilles individuelles et les motivations. L’enseignant n’imprime pas ces feuilles.
function ifce_signatures_du_groupe(): ?array {
    $scope = ifce_scope();
    if (!$scope || empty($scope['groupe']['cours'])) {
        return null;
    }
    return ifce_signatures_feuilles(array_merge(...array_values(array_map(static fn($c) => $c['enseignants'] ?? [], $scope['groupe']['cours']))), true);
}

// Signatures du groupe ouvert pour les feuilles imprimées (grille individuelle, motivations) :
// enseignants avec leurs cours évaluateurs, et pour chaque session la dernière signature (date, empreinte, image si permise).
// La feuille de chaque étudiant compare l’empreinte aux révisions de ses fiches (IFCEvaluation.signaturesFeuille).
function ifce_signatures_feuilles(array $profs, bool $images): array {
    $scope = ifce_scope();
    $organisation = $scope ? ifce_organisation($scope['annee']) : [];
    $enseignants = [];
    $sessions = [1=>[], 2=>[]];
    foreach (array_values(array_unique($profs)) as $prof) {
        $cours = ifce_signature_cours((string) $prof);
        if (!$cours) {
            continue;
        }
        $p = $organisation['enseignants'][$prof] ?? [];
        $enseignants[] = ['id'=>(string) $prof, 'nom'=>trim(($p['prenom'] ?? '') . ' ' . ($p['nom'] ?? '')) ?: (string) $prof, 'cours'=>$cours];
        foreach ([1, 2] as $session) {
            $ligne = ifce_signature_ligne(ifce_cle_groupe(), $session, (string) $prof);
            if ($ligne) {
                $sessions[$session][$prof] = ['date'=>$ligne['date'], 'empreinte'=>(object) ($ligne['contenu']['empreinte'] ?? []),
                    'image'=>$images ? $ligne['image'] : null];
            }
        }
    }
    return ['enseignants'=>$enseignants, 'sessions'=>['1'=>(object) $sessions[1], '2'=>(object) $sessions[2]]];
}
