<?php
defined('ABSPATH') || exit;

function ifce_organisation(?string $annee = null): array {
    $annee ??= (string) get_option('ifce_annee_active', '');
    if (!ifce_annee_valide($annee)) {
        return [];
    }
    $data = get_option('ifce_organisation_' . $annee, []);
    return is_array($data) ? $data : [];
}

function ifce_annee_valide($valeur): bool {
    return is_string($valeur) && preg_match('/\A(20\d\d)-(20\d\d)\z/D', $valeur, $annees)
        && (int) $annees[2] === (int) $annees[1] + 1;
}

function ifce_date_gips($valeur): bool {
    return is_string($valeur) && preg_match('/\A(\d{4})-(\d\d)-(\d\d)\z/D', $valeur, $date)
        && checkdate((int) $date[2], (int) $date[3], (int) $date[1]);
}

function ifce_adresse_gips($valeur): string {
    return is_string($valeur) && strlen($valeur) <= 254 && is_email(trim($valeur))
        ? strtolower(trim($valeur)) : '';
}

function ifce_organisation_valider($lot) {
    if (!is_array($lot) || ($lot['format'] ?? null) !== 'ifce-organisation/1'
        || !ifce_annee_valide($lot['annee'] ?? null) || !ifce_date_gips($lot['date'] ?? null)) {
        return ifce_erreur('Le fichier doit être un extrait annuel IFC valide.');
    }
    $donnees = ['annee' => $lot['annee'], 'date' => $lot['date']];
    // Ordre des promotions de l’école, réglé par la direction sur T: (codes courts seulement).
    $donnees['ordrePromotions'] = array_values(array_slice(array_unique(array_filter(is_array($lot['ordrePromotions'] ?? null) ? $lot['ordrePromotions'] : [],
        static fn($p) => is_string($p) && preg_match('/\A[A-Z0-9][A-Z0-9 .-]{0,11}\z/D', $p) === 1)), 0, 80));
    // Section de chaque promotion (famille de la Cartographie), réglée sur T: : texte court, pour ranger « Mes groupes ».
    $donnees['sectionsPromotions'] = [];
    foreach (is_array($lot['sectionsPromotions'] ?? null) ? $lot['sectionsPromotions'] : [] as $code => $section) {
        $texte = ifce_grille_texte($section, 80);
        if (is_string($code) && in_array($code, $donnees['ordrePromotions'], true) && $texte) {
            $donnees['sectionsPromotions'][$code] = $texte;
        }
    }
    foreach (['etudiants' => 5000, 'enseignants' => 1200] as $type => $max) {
        $liste = $lot[$type] ?? null;
        if (!is_array($liste) || !array_is_list($liste) || count($liste) > $max || !$liste) {
            return ifce_erreur('La liste des ' . $type . ' est manquante ou invalide.');
        }
        $donnees[$type] = [];
        foreach ($liste as $ligne) {
            $p = ifce_personne_gips($ligne);
            if (!$p || isset($donnees[$type][$p['id']])) {
                return ifce_erreur('Une personne GIPS est invalide ou apparaît deux fois.');
            }
            if ($type === 'enseignants') {
                $p['adresse'] = ifce_adresse_gips($ligne['adresse'] ?? '');
            }
            $donnees[$type][$p['id']] = $p;
        }
    }
    $groupes = $lot['groupes'] ?? null;
    if (!is_array($groupes) || !array_is_list($groupes) || count($groupes) > 1800 || !$groupes) {
        return ifce_erreur('La liste des groupes GIPS est invalide.');
    }
    $donnees['groupes'] = [];
    foreach ($groupes as $g) {
        $id = $g['id'] ?? null;
        $ue = $g['classe'] ?? null;
        $titre = ifce_grille_texte($g['titre'] ?? null, 350);
        $cours = $g['cours'] ?? null;
        $eleves = $g['inscrits'] ?? null;
        if (!ifce_identifiant_gips($id) || isset($donnees['groupes'][$id]) || !is_string($ue)
            || ($ue !== '' && !ifce_identifiant_gips($ue)) || !$titre || !is_array($cours)
            || !array_is_list($cours) || count($cours) > 60 || !is_array($eleves) || !array_is_list($eleves)
            || count($eleves) > 800) {
            return ifce_erreur('Une UE, un groupe ou sa liste de cours est invalide.');
        }
        $groupe = [
            'id'=>$id, 'classe'=>strtoupper($ue), 'titre'=>$titre,
            'dossier'=>ifce_grille_code($g['dossier'] ?? null), 'section'=>ifce_grille_texte($g['section'] ?? '', 400),
            'debut'=>ifce_date_gips($g['debut'] ?? null) ? $g['debut'] : null,
            'fin'=>ifce_date_gips($g['fin'] ?? null) ? $g['fin'] : null,
            'cours'=>[], 'inscrits'=>[],
            // Promotions GIPS (TB1, AUXI4…) : codes courts seulement, le reste est ignoré.
            'promotions'=>array_values(array_slice(array_unique(array_filter(is_array($g['promotions'] ?? null) ? $g['promotions'] : [],
                static fn($p) => is_string($p) && preg_match('/\A[A-Z0-9][A-Z0-9 .-]{0,11}\z/D', $p) === 1)), 0, 4)),
        ];
        foreach ($cours as $c) {
            $code = ifce_grille_id($c['id'] ?? null);
            $libelle = ifce_grille_texte($c['nom'] ?? null, 250);
            $profs = $c['enseignants'] ?? null;
            if (!$code || !$libelle || isset($groupe['cours'][$code]) || !is_array($profs) || !array_is_list($profs)) {
                return ifce_erreur('Un cours GIPS est incomplet ou apparaît deux fois.');
            }
            $cible = [];
            foreach ($profs as $prof) {
                if (!ifce_identifiant_gips($prof) || !isset($donnees['enseignants'][$prof]) || isset($cible[$prof])) {
                    return ifce_erreur('Une attribution GIPS désigne un enseignant invalide ou en double.');
                }
                $cible[$prof] = $prof;
            }
            $remplacants = $c['remplacants'] ?? [];
            if (!is_array($remplacants) || !array_is_list($remplacants)
                || array_filter($remplacants, static fn($r) => !is_string($r) || !isset($cible[$r])) || count(array_unique($remplacants)) !== count($remplacants)) {
                return ifce_erreur('Un remplaçant GIPS ne figure pas parmi les enseignants du cours.');
            }
            $volumes = [];
            foreach (['periodes','autonomie'] as $champ) {
                $v = $c[$champ] ?? null;
                if ($v !== null && (!is_numeric($v) || $v < 0 || $v > 3000)) {
                    return ifce_erreur('Le nombre de périodes indiqué dans GIPS est invalide.');
                }
                $volumes[$champ] = $v === null ? null : 0 + $v;
            }
            $groupe['cours'][$code] = ['id'=>$code,'nom'=>$libelle,'court'=>$libelle,'enseignants'=>array_values($cible),
                'remplacants'=>array_values($remplacants)] + $volumes;
        }
        foreach ($eleves as $i) {
            $e = $i['id'] ?? null;
            if (!ifce_identifiant_gips($e) || isset($groupe['inscrits'][$e]) || !isset($donnees['etudiants'][$e])) {
                return ifce_erreur('Une inscription GIPS désigne un étudiant invalide ou en double.');
            }
            $groupe['inscrits'][$e] = [
                'id'=>$e, 'statut'=>ifce_grille_texte($i['statut'] ?? '', 30),
                'inscrit'=>ifce_date_gips($i['inscrit'] ?? null) ? $i['inscrit'] : null,
                'sorti'=>ifce_date_gips($i['sorti'] ?? null) ? $i['sorti'] : null,
            ];
        }
        $donnees['groupes'][$id] = $groupe;
    }
    return $donnees;
}

function ifce_scope(): array {
    return $GLOBALS['ifce_scope'] ?? [];
}

function ifce_enseignant_du_scope(): string {
    return (string) (ifce_scope()['enseignant'] ?? '');
}

function ifce_cours_gips(array $groupe, string $professeur): array {
    return array_values(array_filter($groupe['cours'], static fn($c) => in_array($professeur, $c['enseignants'], true)));
}

function ifce_selectionner_scope(array $choix = []): void {
    $annee = isset($choix['annee']) && ifce_direction() && ifce_annee_valide($choix['annee']) ? $choix['annee'] : null;
    $organisation = ifce_organisation($annee) ?: ifce_organisation();
    if (!$organisation) {
        return;
    }
    $professeur = ifce_direction() ? ($choix['enseignant'] ?? '') : ifce_gips_utilisateur();
    $professeur = ifce_identifiant_gips($professeur) && isset($organisation['enseignants'][$professeur]) ? $professeur : '';
    $groupes = array_filter($organisation['groupes'], static fn($g) => ifce_direction() && $professeur === ''
        || ($professeur !== '' && ifce_cours_gips($g, $professeur)));
    $choisi = $choix['groupe'] ?? '';
    $avec_cours = array_filter($groupes, static fn($g) => $g['cours'] && $g['inscrits']);
    $groupe = is_string($choisi) && isset($groupes[$choisi]) ? $groupes[$choisi] : (reset($avec_cours) ?: reset($groupes) ?: []);
    $GLOBALS['ifce_scope'] = [
        'annee'=>$organisation['annee'], 'groupe'=>$groupe, 'groupes'=>$groupes, 'enseignant'=>$professeur,
        'tous_enseignants'=>ifce_direction() ? $organisation['enseignants'] : [],
    ];
}

function ifce_identifiant_groupe(string $annee, string $id): string {
    $cle = 'gips-' . $annee . '-' . $id . '-v1';
    return strlen($cle) <= 50 ? $cle : 'gips-' . $annee . '-' . substr(hash('sha256', $id), 0, 28);
}

function ifce_cle_groupe(): string {
    $scope = ifce_scope();
    return !empty($scope['groupe']) ? ifce_identifiant_groupe($scope['annee'], $scope['groupe']['id']) : ifce_pilot_id();
}

function ifce_avancement_groupe(string $annee, array $groupe, string $prof, array $organisation): array {
    global $wpdb;
    $cours = array_column(ifce_cours_gips($groupe, $prof), 'id');
    $etudiants = array_column(ifce_etudiants_actifs($organisation, $groupe), 'id');
    $attendues = count($cours) * count($etudiants);
    if (!$attendues) {
        return ['valides'=>0, 'attendues'=>0];
    }
    $table = ifce_table('fiches');
    $cle = ifce_identifiant_groupe($annee, $groupe['id']);
    $marques = implode(',', array_fill(0, count($cours), '%s'));
    $lignes = $wpdb->get_results($wpdb->prepare(
        "SELECT f.etudiant, f.contenu FROM $table f WHERE f.groupe = %s AND f.session_no = 1 AND f.cours IN ($marques)
         AND f.revision = (SELECT MAX(g.revision) FROM $table g WHERE g.groupe = f.groupe AND g.session_no = 1
         AND g.etudiant = f.etudiant AND g.cours = f.cours)", $cle, ...$cours
    ), ARRAY_A);
    $valides = 0;
    foreach ($lignes as $l) {
        if (in_array($l['etudiant'], $etudiants, true) && !empty(json_decode($l['contenu'], true)['valide'])) {
            $valides++;
        }
    }
    return ['valides'=>$valides, 'attendues'=>$attendues];
}

function ifce_navigation_groupes(): array {
    $scope = ifce_scope();
    if (!$scope) {
        return [];
    }
    $prof = $scope['enseignant'];
    $organisation = ifce_organisation($scope['annee']);
    $groupes = array_values(array_map(static function ($g) use ($prof, $organisation, $scope) {
        $ligne = ['id'=>$g['id'], 'titre'=>$g['titre'], 'classe'=>$g['classe'], 'fin'=>$g['fin'], 'promotions'=>$g['promotions'] ?? []];
        // L’enseignant voit, pour chacun de ses groupes, les fiches validées de ses cours en première session.
        if ($prof !== '' && !ifce_direction()) {
            $ligne['avancement'] = ifce_avancement_groupe($scope['annee'], $g, $prof, $organisation);
        }
        return $ligne;
    }, $scope['groupes']));
    $enseignants = array_values(array_map(static fn($p) => [
        'id'=>$p['id'], 'nom'=>$p['prenom'] . ' ' . $p['nom'], 'tri'=>ifce_cle_tri($p),
    ], $scope['tous_enseignants']));
    // Ordre alphabétique : nom de famille, puis prénom.
    usort($enseignants, static fn($a, $b) => strnatcasecmp($a['tri'], $b['tri']));
    $enseignants = array_map(static fn($p) => array_diff_key($p, ['tri'=>true]), $enseignants);
    $annees = ifce_direction() ? array_map('strval', array_keys(get_option('ifce_annees', []))) : [$scope['annee']];
    rsort($annees);
    return [
        'url'=>ifce_url_enseignants(),'annee'=>$scope['annee'],'groupe'=>$scope['groupe']['id'] ?? '',
        'groupes'=>$groupes,'enseignants'=>$enseignants,'prof'=>$scope['enseignant'],
        'annees'=>$annees,'direction'=>ifce_direction(),
        'essai'=>ifce_essai_session() !== '' ? ifce_essai_etat() : null,
        'ordrePromotions'=>$organisation['ordrePromotions'] ?? [],
        'sectionsPromotions'=>(object) ($organisation['sectionsPromotions'] ?? []),
    ];
}
