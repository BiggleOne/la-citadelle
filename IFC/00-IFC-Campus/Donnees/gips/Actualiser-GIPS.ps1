# IFC Campus : lecteur GIPS commun (02/12/2026). Un seul lecteur, une sortie par appli :
#   evaluation : 05. Evaluation IFC\Donnees\GIPS\actif.js   (remplace actualiser_gips.ps1 + lire-gips.js Java/Jackcess + preparer_organisation_gips.py)
#   suivi      : 04. Suivi des élèves\Donnees\data           (remplace extraire_gips.ps1 du Suivi, option -Archive comprise)
#   pilotage   : Direction 02 - Gips Dir\Donnees\data         (remplace extract.ps1)
#   hub        : Direction 04 - App IFC\Fichiers du hub\data   (remplace _scripts\extraire_gips.ps1)
# Chaque sortie garde exactement les champs et le format de l'ancien extracteur.
# Lecture seule : chaque base est copiée (taille et date contrôlées, 3 essais), ouverte en Mode=Read, puis la copie est supprimée.
# Un verrou empêche deux actualisations en même temps. En cas d'erreur, l'ancien fichier de l'appli est gardé.
# PowerShell 32 bits obligatoire (moteur Access ACE 32 bits) : passer par les lanceurs .bat de ce dossier.
# Réglages : config.json (base annuelle, année, dossier des bases, sorties).
param(
    [string[]]$Sorties = @('evaluation'),
    [string]$Base = '', [string]$Annee = '', [string]$DossierBases = '',
    [string]$CibleEvaluation = '', [string]$CibleSuivi = '', [string]$CiblePilotage = '', [string]$CibleHub = '',
    [switch]$Tout, [switch]$Archive, [string]$Nom = '', [string]$NoInit = '',
    [switch]$Configurer
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$Ici = $PSScriptRoot
$Campus = Split-Path (Split-Path $Ici -Parent) -Parent
$utf8 = New-Object System.Text.UTF8Encoding($false)
$Inv = [Globalization.CultureInfo]::InvariantCulture
$Ord = [StringComparer]::Ordinal
$Sep = [string][char]0

# ---------------------------------------------------------------- outils communs
function Chemin([string]$p) { if ([IO.Path]::IsPathRooted($p)) { return $p }; return (Join-Path $Campus $p) }
function Ecrire-Atomique([string]$chemin, [string]$texte) {
    $tmp = $chemin + '.' + [guid]::NewGuid().ToString('N') + '.tmp'
    [IO.File]::WriteAllText($tmp, $texte, $utf8)
    if (Test-Path -LiteralPath $chemin) { [IO.File]::Replace($tmp, $chemin, [NullString]::Value) } else { [IO.File]::Move($tmp, $chemin) }
}
function Copier-Base([string]$source, [string]$dossierTemp) {
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw ('Base GIPS inaccessible : ' + $source + '. Vérifiez la connexion au lecteur W:.') }
    $copie = Join-Path $dossierTemp ([guid]::NewGuid().ToString('N') + '_' + [IO.Path]::GetFileName($source))
    for ($t = 1; $t -le 3; $t++) {
        $avant = Get-Item -LiteralPath $source
        $debut = Get-Date
        Copy-Item -LiteralPath $source -Destination $copie -Force
        $apres = Get-Item -LiteralPath $source
        if ($avant.Length -eq $apres.Length -and $avant.LastWriteTimeUtc.Ticks -eq $apres.LastWriteTimeUtc.Ticks -and (Get-Item -LiteralPath $copie).Length -eq $avant.Length) {
            return [pscustomobject]@{ Copie = $copie; Source = $apres; Debut = $debut }
        }
    }
    Remove-Item -LiteralPath $copie -Force -ErrorAction SilentlyContinue
    throw ('La base ' + [IO.Path]::GetFileName($source) + ' a changé pendant les trois copies. Les anciennes données sont gardées. Relancez plus tard.')
}
function Ouvrir-Base([string]$fichier) {
    $derniere = ''
    foreach ($p in @('Microsoft.ACE.OLEDB.12.0', 'Microsoft.Jet.OLEDB.4.0')) {
        $c = New-Object System.Data.OleDb.OleDbConnection ('Provider=' + $p + ';Data Source=' + $fichier + ';Mode=Read;OLE DB Services=-2;Persist Security Info=False;')
        try { $c.Open(); return $c } catch { $c.Dispose(); $derniere = $_.Exception.Message }
    }
    throw $derniere
}
function Fermer-Base($conn, [string]$copie) {
    if ($conn) { try { $conn.Close() } catch {}; $conn.Dispose() }
    [System.Data.OleDb.OleDbConnection]::ReleaseObjectPool(); [GC]::Collect(); [GC]::WaitForPendingFinalizers()
    if (-not $copie) { return $true }
    for ($i = 0; $i -lt 10; $i++) {
        Remove-Item -LiteralPath $copie -Force -ErrorAction SilentlyContinue
        Remove-Item -LiteralPath ([IO.Path]::ChangeExtension($copie, '.ldb')) -Force -ErrorAction SilentlyContinue
        if (-not (Test-Path -LiteralPath $copie)) { return $true }
        Start-Sleep -Milliseconds 500
    }
    Write-Host ('Copie temporaire à supprimer à la main : ' + $copie)
    return $false
}
# Lecture brute : DBNull -> $null, les autres valeurs restent telles quelles (chaque sortie applique les règles de son ancien extracteur).
function Lire-Brut($conn, [string]$sql) {
    $cmd = $conn.CreateCommand(); $cmd.CommandText = $sql; $cmd.CommandTimeout = 300
    $out = New-Object 'System.Collections.Generic.List[object]'
    try {
        $r = $cmd.ExecuteReader()
        try { while ($r.Read()) { $o = [ordered]@{}; for ($i = 0; $i -lt $r.FieldCount; $i++) { $v = $r.GetValue($i); if ($v -is [DBNull]) { $v = $null }; $o[$r.GetName($i)] = $v }; $out.Add($o) } }
        finally { $r.Dispose() }
    } finally { $cmd.Dispose() }
    return $out.ToArray()
}

# ---------------------------------------------------------------- sortie « hub » (ancien _scripts\extraire_gips.ps1 du Hub)
function Sortie-Hub($conn, [string]$baseAffichee, [string]$dossier) {
    $m = [regex]::Match([IO.Path]::GetFileNameWithoutExtension($baseAffichee), '(?i)ec(\d{2})(20\d{2})')
    if (-not $m.Success) { throw "Année scolaire introuvable dans le nom de la base (attendu par ex. ec262027.mdb) : $baseAffichee" }
    $annee = "20$($m.Groups[1].Value)-$($m.Groups[2].Value)"
    function Lignes($sql) {
        foreach ($r in @(Lire-Brut $conn $sql)) {
            $o = [ordered]@{}
            foreach ($k in $r.Keys) { $v = $r[$k]; if ($v -is [datetime]) { $v = $v.ToString('yyyy-MM-dd') }; $o[$k] = $v }
            [pscustomobject]$o
        }
    }
    $d = [ordered]@{
        meta = [ordered]@{ annee = $annee; base = $baseAffichee; extraitLe = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss') }
        groupes = @(Lignes 'SELECT [OrgClasGrp-Grp] AS id, [Clas-Grp] AS classe, [No-Grp] AS lettre, [DatDéb-Grp] AS debut, [DatFin-Grp] AS fin, [FormOrg-Grp] AS formOrg FROM [T Groupes]')
        organisations = @(Lignes 'SELECT [NoFormOrg-Org] AS formOrg, [No-Org] AS noOrg, [Form-Org] AS form, [Financ-Org] AS financement, [Pourcent-Org] AS pourcent, [Comment-Org] AS commentaire FROM [T Organisations]')
        classes = @(Lignes 'SELECT [No-Cl] AS id, [Lib-Cl] AS libelle, [PérAn-Cl] AS periodes, [PérAuto-Cl] AS autonomie, [Form-Cl] AS form FROM [T Classes]')
        ues = @(Lignes 'SELECT [No-BF] AS id, [NoAdm-BF] AS adm, [Code-BF] AS code, [Niv-BF] AS niveau FROM [T Bibli Form]')
        niveaux = @(Lignes 'SELECT [No-Niv] AS id, [Lib-Niv] AS libelle, [Cat-Niv] AS cat FROM [TA Niveaux]')
        classesCours = @(Lignes 'SELECT [Clas-CC] AS classe, [Cours-CC] AS cours, [NbPér-CC] AS periodes FROM [T Classes Cours]')
        cours = @(Lignes 'SELECT [No-Cours] AS id, [AbrLib-Cours] AS abrege, [Lib-Cours] AS libelle FROM [T Cours]')
        coursOrganises = @(Lignes 'SELECT [Id-OCGC] AS id, [OrgClasGrp-OCGC] AS groupe, [Cours-OCGC] AS cours, [NbPér-OCGC] AS periodes, [PartAuto-OCGC] AS autonomie, [PartSupp-OCGC] AS supplement, VPSD, VPJJ, VPASD, VPAJJ, VPSSD, VPSJJ, VCESD, VCEJJ FROM [T OrgClasGrp Cours]')
    }
    New-Item -ItemType Directory -Path $dossier -Force | Out-Null
    $sortie = Join-Path $dossier "gips_$annee.json"
    Ecrire-Atomique $sortie ($d | ConvertTo-Json -Depth 5)
    Write-Host "Hub : Gips $annee extrait dans $sortie"
    foreach ($k in 'groupes', 'organisations', 'classes', 'ues', 'niveaux', 'classesCours', 'cours', 'coursOrganises') { Write-Host ("  $k : " + $d[$k].Count) }
}

# ---------------------------------------------------------------- sortie « pilotage » (ancien extract.ps1 du Pilotage)
function Statut-Pilotage([string]$dossier, [string]$etat, [string]$message) {
    [IO.File]::WriteAllText((Join-Path $dossier 'status.js'), ('window.IFC_STATUS=' + (ConvertTo-Json -InputObject @{ state = $etat; at = (Get-Date).ToString('o'); message = $message } -Depth 12 -Compress) + ';'), $utf8)
}
function Sortie-Pilotage($conn, $infoCopie, [string]$dossier) {
    function Read-Rows([string]$sql) {
        foreach ($r in @(Lire-Brut $conn $sql)) {
            $row = [ordered]@{}
            foreach ($k in $r.Keys) {
                $v = $r[$k]
                if ($v -is [DateTime]) { $v = $v.ToString('yyyy-MM-ddTHH:mm:ss') }
                if ($v -is [string] -and $k -match '^(id|studentId|groupId|classId|sectionId|courseId|teacherId)$') { $v = $v.Trim() }
                $row[$k] = $v
            }
            [pscustomobject]$row
        }
    }
    function Assert-Links($children, $childKey, $parents, $parentKey, $label) {
        $ids = @{}; foreach ($p in $parents) { $ids[[string]$p.$parentKey] = $true }
        foreach ($c in $children) { if (-not $ids.ContainsKey([string]$c.$childKey)) { throw "Lien manquant : $label. Publication annulee." } }
    }
    function Assert-Unique($rows, $key, $label) {
        $ids = @{}
        foreach ($r in $rows) { $id = [string]$r.$key; if ([string]::IsNullOrWhiteSpace($id) -or $ids.ContainsKey($id)) { throw "Identifiant absent ou duplique : $label." }; $ids[$id] = $true }
    }
    function Check-Catalog($children, $childKey, $parents, $parentKey, $label) {
        $ids = @{}; foreach ($p in $parents) { $ids[[string]$p.$parentKey] = $true }
        $missing = @($children | Where-Object { -not $ids.ContainsKey([string]$_.$childKey) })
        if ($missing.Count) { $note = ('{0} : {1} référence(s) absente(s).' -f $label, $missing.Count); $d.meta.warnings += $note; Write-Host $note }
    }
    $d = [ordered]@{
        schemaVersion = 1
        meta = @{ capturedAt = $infoCopie.Debut.ToString('o'); generatedAt = ''; source = $infoCopie.Source.Name; sourceModified = $infoCopie.Source.LastWriteTime.ToString('o'); year = ''; version = '2.0'; profileVersion = 2; warnings = @() }
        students = @(Read-Rows 'SELECT [Id_Etud] AS id, [NomEtud] AS lastName, [PréEtud] AS firstName, [DosEnOrdre] AS complete, [TélEtud] AS phone, [GSMEtud] AS mobile, [AdrN°Bte] AS legacyAddress, [AdrRue] AS street, [AdrNum] AS streetNumber, [AdrBoite] AS box, [CP] AS postalCode, [Loc] AS city, [DatNais] AS birthDate, [EmailEcole] AS schoolEmail, [Internet] AS email FROM [T Etudiants]')
        registrations = @(Read-Rows 'SELECT [Id_Etud] AS studentId, [OrgClasGrp] AS groupId, [DatIns] AS registeredAt, [Date de sortie] AS leftAt FROM [T Inscription]')
        groups = @(Read-Rows 'SELECT [OrgClasGrp-Grp] AS id, [Clas-Grp] AS classId, [DatDéb-Grp] AS startsAt, [DatFin-Grp] AS endsAt, [NbEtMax] AS capacity FROM [T Groupes]')
        classes = @(Read-Rows 'SELECT [No-Cl] AS id, [Lib-Cl] AS label, [PérAn-Cl] AS periods, [PérAuto-Cl] AS autonomy FROM [T Classes]')
        sections = @(Read-Rows 'SELECT [No-Sect] AS id, [Intit-Sect] AS label FROM [T Sections]')
        units = @(Read-Rows 'SELECT [Clas-Un] AS classId, [Section-Un] AS sectionId, [Numéro-Un] AS sequence FROM [T Unités]')
        courses = @(Read-Rows 'SELECT [Id-OCGC] AS id, [OrgClasGrp-OCGC] AS groupId, [Cours-OCGC] AS courseId, [NbPér-OCGC] AS periods, [PartAuto-OCGC] AS autonomy, [PartSupp-OCGC] AS additional FROM [T OrgClasGrp Cours]')
        classCourses = @(Read-Rows 'SELECT [Clas-CC] AS classId, [Cours-CC] AS courseId, [NbPér-CC] AS periods, [Fonctions-CC] AS functionLabel FROM [T Classes Cours]')
        courseLabels = @(Read-Rows 'SELECT [No-Cours] AS id, [Lib-Cours] AS label FROM [T Cours]')
        teachers = @(Read-Rows 'SELECT [Id_Prof] AS id, [NomProf] AS lastName, [PréProf] AS firstName, [TélPriv] AS phone, [TélGSM] AS mobile, [TélBur] AS workPhone, [AdrN°Bte] AS legacyAddress, [AdrRue] AS street, [AdrNum] AS streetNumber, [AdrBoite] AS box, [CP] AS postalCode, [Loc] AS city, [DatNais] AS birthDate, [EmailEcole] AS schoolEmail, [Internet] AS email, [Dip1] AS diploma1, [DatDip1] AS diplomaDate1, [EcolDip1] AS diplomaSchool1, [Dip2] AS diploma2, [DatDip2] AS diplomaDate2, [EcolDip2] AS diplomaSchool2, [Dip3] AS diploma3, [DatDip3] AS diplomaDate3, [EcolDip3] AS diplomaSchool3, [TitPeda] AS teachingTitle, [Fonction/Qualité] AS roleLabel, [FoncPrinc] AS principal, [FoncAcces] AS accessory FROM [T Professeurs]')
        assignments = @(Read-Rows 'SELECT [No_Att] AS id, [Id_Prof] AS teacherId, [Id_OCGC] AS courseId, [NbPér] AS periods, [NbPérAuto] AS autonomy, [NbPérSupp] AS additional, [Fonctions] AS functionLabel, [DbPérOccup] AS startsAt, [FinPérOccup] AS endsAt FROM [T Attributions]')
    }
    $year = @(Read-Rows 'SELECT [Année scolaire] AS label FROM [TA Année scolaire]')
    if ($year.Count -ne 1) { throw 'Annee scolaire non determinee.' }
    $d.meta.year = $year[0].label
    foreach ($entity in @('students', 'groups', 'classes', 'sections', 'courses', 'courseLabels', 'teachers', 'assignments')) { Assert-Unique $d[$entity] 'id' $entity }
    if ($d.students.Count -eq 0 -or $d.groups.Count -eq 0) { throw 'Extraction vide : publication annulee.' }
    Assert-Links $d.registrations 'studentId' $d.students 'id' 'inscription / etudiant'
    Assert-Links $d.registrations 'groupId' $d.groups 'id' 'inscription / groupe'
    Check-Catalog $d.groups 'classId' $d.classes 'id' 'Groupe / UE'
    Check-Catalog $d.units 'classId' $d.classes 'id' 'Unite / UE'
    Check-Catalog $d.units 'sectionId' $d.sections 'id' 'Unite / section'
    Check-Catalog $d.courses 'groupId' $d.groups 'id' 'Cours / groupe'
    Check-Catalog $d.courses 'courseId' $d.courseLabels 'id' 'Cours / libelle'
    Check-Catalog $d.assignments 'teacherId' $d.teachers 'id' 'Attribution / professeur'
    Check-Catalog $d.assignments 'courseId' $d.courses 'id' 'Attribution / cours'
    $d.meta.generatedAt = (Get-Date).ToString('o')
    $stage = Join-Path $dossier ('_publication_' + [guid]::NewGuid().ToString('N') + '.js')
    try {
        [IO.File]::WriteAllText($stage, ('window.DATA=' + (ConvertTo-Json -InputObject $d -Depth 12 -Compress) + ';'), $utf8)
        $roundtrip = ([IO.File]::ReadAllText($stage)).Substring(12).TrimEnd(';') | ConvertFrom-Json
        if (@($roundtrip.registrations).Count -ne $d.registrations.Count) { throw 'Controle du fichier genere non concluant.' }
        $target = Join-Path $dossier 'data.js'
        if (Test-Path -LiteralPath $target) { [IO.File]::Replace($stage, $target, [NullString]::Value) } else { [IO.File]::Move($stage, $target) }
    } finally { if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Force -ErrorAction SilentlyContinue } }
    Statut-Pilotage $dossier 'ok' 'Actualisation terminee.'
    Write-Host ('Pilotage : {0} fiches, {1} inscriptions, {2} groupes.' -f $d.students.Count, $d.registrations.Count, $d.groups.Count)
}

# ---------------------------------------------------------------- sortie « evaluation » (anciens lire-gips.js + preparer_organisation_gips.py)
# Conversions identiques à Nashorn/Jackcess : String(v).trim(), Number(v), date locale AAAA-MM-JJ.
function JsTexte($v) {
    if ($null -eq $v) { return '' }
    if ($v -is [bool]) { if ($v) { return 'true' } else { return 'false' } }
    if ($v -is [string]) { return ($v -replace '^[\s﻿]+|[\s﻿]+$', '') }
    if ($v -is [double] -or $v -is [single] -or $v -is [decimal]) { $x = [double]$v; if ([math]::Floor($x) -eq $x -and [math]::Abs($x) -lt 1e15) { return ([long]$x).ToString($Inv) }; return $x.ToString('R', $Inv) }
    if ($v -is [datetime]) { throw 'Date inattendue dans un champ texte GIPS.' }
    return ([string]$v).Trim()
}
function JsNombre($v) { if ($null -eq $v) { return $null }; return [double]$v }
function JsDate($v) { if ($null -eq $v) { return $null }; return ([datetime]$v).ToString('yyyy-MM-dd', $Inv) }
function Nouveau-Registre { return (New-Object 'System.Collections.Generic.Dictionary[string,object]' ($Ord)) }
function Trier-Par([System.Collections.Generic.List[object]]$liste, [string]$cle) { $liste.Sort([Comparison[object]] ({ param($a, $b) [string]::CompareOrdinal([string]$a[$cle], [string]$b[$cle]) }.GetNewClosure())) }
function Indexer($liste, [string]$libelle) {
    $index = Nouveau-Registre
    foreach ($item in $liste) { $id = [string]$item['id']; if (-not $id -or $index.ContainsKey($id)) { throw ('Clé manquante ou dupliquée : ' + $libelle + '.') }; $index[$id] = $item }
    return , $index
}
# JSON identique à Python json.dump(ensure_ascii=True, separators=(",", ":")).
function JsonPy-Chaine([Text.StringBuilder]$sb, [string]$s) {
    [void]$sb.Append('"')
    if ([regex]::IsMatch($s, '^[\x20\x21\x23-\x5B\x5D-\x7E]*\z')) { [void]$sb.Append($s) }
    else {
        foreach ($ch in $s.ToCharArray()) {
            $n = [int]$ch
            if ($n -eq 34) { [void]$sb.Append('\"') } elseif ($n -eq 92) { [void]$sb.Append('\\') } elseif ($n -eq 10) { [void]$sb.Append('\n') }
            elseif ($n -eq 13) { [void]$sb.Append('\r') } elseif ($n -eq 9) { [void]$sb.Append('\t') } elseif ($n -eq 8) { [void]$sb.Append('\b') } elseif ($n -eq 12) { [void]$sb.Append('\f') }
            elseif ($n -lt 32 -or $n -gt 126) { [void]$sb.Append('\u' + $n.ToString('x4')) } else { [void]$sb.Append($ch) }
        }
    }
    [void]$sb.Append('"')
}
function JsonPy-Ecrire([Text.StringBuilder]$sb, $v) {
    if ($null -eq $v) { [void]$sb.Append('null'); return }
    if ($v -is [string]) { JsonPy-Chaine $sb $v; return }
    if ($v -is [bool]) { if ($v) { [void]$sb.Append('true') } else { [void]$sb.Append('false') }; return }
    if ($v -is [int] -or $v -is [long] -or $v -is [int16] -or $v -is [byte]) { [void]$sb.Append(([long]$v).ToString($Inv)); return }
    if ($v -is [double] -or $v -is [single] -or $v -is [decimal]) {
        $x = [double]$v
        if ([math]::Floor($x) -eq $x -and [math]::Abs($x) -lt 1e15) { [void]$sb.Append(([long]$x).ToString($Inv)) } else { [void]$sb.Append($x.ToString('R', $Inv).Replace('E', 'e')) }
        return
    }
    if ($v -is [Collections.IDictionary]) {
        [void]$sb.Append('{'); $premier = $true
        foreach ($k in $v.Keys) { if (-not $premier) { [void]$sb.Append(',') }; $premier = $false; JsonPy-Chaine $sb ([string]$k); [void]$sb.Append(':'); JsonPy-Ecrire $sb $v[$k] }
        [void]$sb.Append('}'); return
    }
    if ($v -is [Collections.IEnumerable]) {
        [void]$sb.Append('['); $premier = $true
        foreach ($x in $v) { if (-not $premier) { [void]$sb.Append(',') }; $premier = $false; JsonPy-Ecrire $sb $x }
        [void]$sb.Append(']'); return
    }
    throw ('Type non prévu pour le JSON : ' + $v.GetType().FullName)
}
function JsonPy($v) { $sb = New-Object Text.StringBuilder; JsonPy-Ecrire $sb $v; return $sb.ToString() }
# preparer_organisation_gips.py : promotions(), couvre_groupe()
function Promotions-Py([string]$texte) {
    $codes = New-Object 'System.Collections.Generic.List[object]'
    if ($null -eq $texte) { $texte = '' }
    if ($texte.Trim().Length -gt 20) { return , $codes }
    foreach ($morceau in [regex]::Split($texte.ToUpperInvariant(), '&|\+|,|/|;|\bET\b')) {
        $code = (@($morceau -split '\s+' | Where-Object { $_ }) -join ' ')
        $code = [regex]::Replace($code, '\s*-\s*', '-')
        $code = [regex]::Replace($code, ' (?=\d|BF\b|OLD)', '')
        if ([regex]::IsMatch($code, '^[A-Z0-9][A-Z0-9 .-]{0,11}\z') -and -not $codes.Contains($code)) { $codes.Add($code) }
    }
    if ($codes.Count -gt 4) { $codes.RemoveRange(4, $codes.Count - 4) }
    return , $codes
}
function Couvre-Groupe($a, $g) {
    $debut = $a['debut']; $fin = $a['fin']
    return ((-not $debut -or -not $g['fin'] -or [string]::CompareOrdinal($debut, $g['fin']) -le 0) -and (-not $fin -or -not $g['debut'] -or [string]::CompareOrdinal($fin, $g['debut']) -ge 0))
}
function Trie-Unique($ensemble) { $l = New-Object 'System.Collections.Generic.List[string]'; foreach ($x in $ensemble) { if (-not $l.Contains($x)) { $l.Add($x) } }; $l.Sort($Ord); return , $l }

function Sortie-Evaluation($conn, [string]$nomBase, [string]$annee, [string]$dossier) {
    $v = [regex]::Match($annee, '^(20\d{2})-(20\d{2})$')
    if (-not $v.Success -or [int]$v.Groups[2].Value -ne ([int]$v.Groups[1].Value + 1)) { throw 'Année scolaire invalide (AAAA-AAAA).' }
    $maintenant = (Get-Date).ToUniversalTime().ToString('yyyy-MM-dd', $Inv)

    # --- extrait (extraire-gips.js)
    $classes = Indexer @(foreach ($r in @(Lire-Brut $conn 'SELECT [No-Cl], [Form-Cl], [Lib-Cl], [CodeUF-Cl] FROM [T Classes]')) {
            [ordered]@{ id = (JsTexte $r['No-Cl']); formation = (JsTexte $r['Form-Cl']); intitule = (JsTexte $r['Lib-Cl']); codePedagogique = (JsTexte $r['CodeUF-Cl']) } }) 'classes GIPS'
    $promotions = Nouveau-Registre
    foreach ($r in @(Lire-Brut $conn 'SELECT [NoFormOrg-Org], [Comment-Org] FROM [T Organisations]')) { $t = JsTexte $r['Comment-Org']; if ($t.Length -le 20) { $promotions[(JsTexte $r['NoFormOrg-Org'])] = $t } else { $promotions[(JsTexte $r['NoFormOrg-Org'])] = '' } }
    $groupes = New-Object 'System.Collections.Generic.List[object]'
    foreach ($r in @(Lire-Brut $conn 'SELECT [OrgClasGrp-Grp], [Clas-Grp], [FormOrg-Grp], [DatDéb-Grp], [DatFin-Grp] FROM [T Groupes]')) {
        $classe = JsTexte $r['Clas-Grp']; $org = JsTexte $r['FormOrg-Grp']
        $desc = $null; if ($classes.ContainsKey($classe)) { $desc = $classes[$classe] }
        $promo = ''; if ($promotions.ContainsKey($org) -and $promotions[$org]) { $promo = $promotions[$org] }
        $groupes.Add([ordered]@{ id = (JsTexte $r['OrgClasGrp-Grp']); classe = $classe; organisation = $org; promotion = $promo
                intitule = $(if ($desc) { $desc['intitule'] } else { '' }); formation = $(if ($desc) { $desc['formation'] } else { '' })
                codePedagogique = $(if ($desc) { $desc['codePedagogique'] } else { '' }); debut = (JsDate $r['DatDéb-Grp']); fin = (JsDate $r['DatFin-Grp']) })
    }
    $indexGroupes = Indexer $groupes 'groupes GIPS'
    $libellesCours = Indexer @(foreach ($r in @(Lire-Brut $conn 'SELECT [No-Cours], [Lib-Cours] FROM [T Cours]')) { [ordered]@{ id = (JsTexte $r['No-Cours']); intitule = (JsTexte $r['Lib-Cours']) } }) 'cours GIPS'
    $cours = New-Object 'System.Collections.Generic.List[object]'
    foreach ($r in @(Lire-Brut $conn 'SELECT [Id-OCGC], [OrgClasGrp-OCGC], [Cours-OCGC] FROM [T OrgClasGrp Cours]')) {
        $code = JsTexte $r['Cours-OCGC']; $lib = ''; if ($libellesCours.ContainsKey($code)) { $lib = $libellesCours[$code]['intitule'] }
        $cours.Add([ordered]@{ id = (JsTexte $r['Id-OCGC']); groupe = (JsTexte $r['OrgClasGrp-OCGC']); code = $code; intitule = $lib })
    }
    $indexCours = Indexer $cours 'cours organisés'
    $elevesAttendus = Nouveau-Registre; $profsAttendus = Nouveau-Registre
    $inscriptions = New-Object 'System.Collections.Generic.List[object]'
    foreach ($r in @(Lire-Brut $conn 'SELECT [OrgClasGrp], [Id_Etud], [DatIns], [Date de sortie], [Statut] FROM [T Inscription]')) {
        $id = JsTexte $r['Id_Etud']; if ($id) { $elevesAttendus[$id] = $true }
        $statut = JsTexte $r['Statut']; if (-not [regex]::IsMatch($statut, '^[A-Za-z0-9_ .-]{0,24}\z')) { $statut = '' }
        $inscriptions.Add([ordered]@{ etudiant = $id; groupe = (JsTexte $r['OrgClasGrp']); inscrit = (JsDate $r['DatIns']); sorti = (JsDate $r['Date de sortie']); statut = $statut })
    }
    $attributions = New-Object 'System.Collections.Generic.List[object]'
    foreach ($r in @(Lire-Brut $conn 'SELECT [No_Att], [Id_OCGC], [Id_Prof], [DbPérOccup], [FinPérOccup], [Presté], [Remplacement] FROM [T Attributions]')) {
        $id = JsTexte $r['Id_Prof']; if ($id) { $profsAttendus[$id] = $true }
        $attributions.Add([ordered]@{ id = (JsTexte $r['No_Att']); cours = (JsTexte $r['Id_OCGC']); enseignant = $id; debut = (JsDate $r['DbPérOccup']); fin = (JsDate $r['FinPérOccup'])
                preste = ($r['Presté'] -is [bool] -and $r['Presté']); remplacement = [bool](JsTexte $r['Remplacement']) })
    }
    [void](Indexer $attributions 'attributions')
    $etudiants = New-Object 'System.Collections.Generic.List[object]'
    foreach ($r in @(Lire-Brut $conn 'SELECT [Id_Etud], [NomEtud], [PréEtud] FROM [T Etudiants]')) { $id = JsTexte $r['Id_Etud']; if ($elevesAttendus.ContainsKey($id)) { $etudiants.Add([ordered]@{ id = $id; nom = (JsTexte $r['NomEtud']); prenom = (JsTexte $r['PréEtud']) }) } }
    $profs = Lire-Brut $conn 'SELECT [Id_Prof], [NomProf], [PréProf], [EmailEcole] FROM [T Professeurs]'
    $enseignants = New-Object 'System.Collections.Generic.List[object]'
    foreach ($r in @($profs)) { $id = JsTexte $r['Id_Prof']; if ($profsAttendus.ContainsKey($id)) { $enseignants.Add([ordered]@{ id = $id; nom = (JsTexte $r['NomProf']); prenom = (JsTexte $r['PréProf']) }) } }
    $indexEleves = Indexer $etudiants 'étudiants présents dans les inscriptions'
    $indexProfs = Indexer $enseignants 'enseignants présents dans les attributions'
    $controle = [ordered]@{ groupes = $groupes.Count; cours = $cours.Count; etudiants = $etudiants.Count; enseignants = $enseignants.Count; inscriptions = $inscriptions.Count; attributions = $attributions.Count
        groupesSansClasse = @($groupes | Where-Object { -not $classes.ContainsKey($_['classe']) }).Count
        coursSansGroupe = @($cours | Where-Object { -not $indexGroupes.ContainsKey($_['groupe']) }).Count
        coursSansIntitule = @($cours | Where-Object { -not $_['intitule'] }).Count
        inscriptionsSansGroupe = @($inscriptions | Where-Object { -not $indexGroupes.ContainsKey($_['groupe']) }).Count
        inscriptionsSansFiche = @($inscriptions | Where-Object { -not $indexEleves.ContainsKey($_['etudiant']) }).Count
        attributionsSansCours = @($attributions | Where-Object { -not $indexCours.ContainsKey($_['cours']) }).Count
        attributionsSansFiche = @($attributions | Where-Object { -not $indexProfs.ContainsKey($_['enseignant']) }).Count }
    Trier-Par $groupes 'id'; Trier-Par $cours 'id'; Trier-Par $etudiants 'id'; Trier-Par $enseignants 'id'; Trier-Par $attributions 'id'

    # --- contacts (contacts-enseignants-gips.js)
    $idsAttribues = Nouveau-Registre
    foreach ($a in $attributions) { if ($a['enseignant']) { $idsAttribues[$a['enseignant']] = $true } }
    $contacts = New-Object 'System.Collections.Generic.List[object]'
    foreach ($r in @($profs)) {
        $id = JsTexte $r['Id_Prof']; if (-not $idsAttribues.ContainsKey($id)) { continue }
        $mail = (JsTexte $r['EmailEcole']).ToLowerInvariant()
        $contacts.Add([ordered]@{ id = $id; nom = (JsTexte $r['NomProf']); prenom = (JsTexte $r['PréProf']); adresse = $(if ([regex]::IsMatch($mail, '^[^\s@]+@[^\s@]+\.[^\s@]+\z')) { $mail } else { '' }) })
    }
    Trier-Par $contacts 'id'
    for ($i = 1; $i -lt $contacts.Count; $i++) { if ($contacts[$i - 1]['id'] -ceq $contacts[$i]['id']) { throw 'Les attributions doivent être rapprochées avant la génération des contacts.' } }
    if ($contacts.Count -ne $idsAttribues.Count) { throw 'Les attributions doivent être rapprochées avant la génération des contacts.' }

    # --- catalogue (catalogue-ue-gips.js)
    $nomsCours = Nouveau-Registre; $sections = Nouveau-Registre; $classSect = Nouveau-Registre; $institut = Nouveau-Registre; $bibli = Nouveau-Registre
    foreach ($r in @(Lire-Brut $conn 'SELECT [No-Cours], [Lib-Cours] FROM [T Cours]')) { $id = JsTexte $r['No-Cours']; if ($id) { $nomsCours[$id] = (JsTexte $r['Lib-Cours']) } }
    foreach ($r in @(Lire-Brut $conn 'SELECT [No-Sect], [Intit-Sect] FROM [T Sections]')) { $sections[(JsTexte $r['No-Sect'])] = (JsTexte $r['Intit-Sect']) }
    foreach ($r in @(Lire-Brut $conn 'SELECT [Section-Un], [Clas-Un] FROM [T Unités]')) {
        $s = JsTexte $r['Section-Un']; $titre = $null; if ($sections.ContainsKey($s)) { $titre = $sections[$s] }
        $cl = JsTexte $r['Clas-Un']
        if ($cl -and $titre) { if (-not $classSect.ContainsKey($cl)) { $classSect[$cl] = New-Object 'System.Collections.Generic.List[object]' }; $classSect[$cl].Add($titre) }
    }
    foreach ($r in @(Lire-Brut $conn 'SELECT [No-BF], [NoAdm-BF], [Code-BF] FROM [T Bibli Form]')) { $id = JsTexte $r['No-BF']; if ($id) { $bibli[$id] = @{ officiel = ((JsTexte $r['Code-BF']) -replace '\s+', '').ToUpperInvariant(); adm = (JsNombre $r['NoAdm-BF']) } } }
    foreach ($r in @(Lire-Brut $conn 'SELECT [No-Cl], [Form-Cl], [Lib-Cl], [CodeUF-Cl], [PérAn-Cl], [PérAuto-Cl] FROM [T Classes]')) {
        $code = JsTexte $r['No-Cl']; if (-not $code) { continue }
        if ($institut.ContainsKey($code)) { throw 'Deux fiches catalogue portent le même code GIPS.' }
        $formation = JsTexte $r['Form-Cl']; $libelle = JsTexte $r['Lib-Cl']
        $intitules = New-Object 'System.Collections.Generic.List[object]'
        if ($classSect.ContainsKey($code)) { foreach ($t in $classSect[$code]) { if (-not $intitules.Contains($t)) { $intitules.Add($t) } } }
        $b = $null; if ($bibli.ContainsKey($formation)) { $b = $bibli[$formation] }
        $institut[$code] = [ordered]@{ code = $code; formation = $formation; sections = $intitules; titre = $(if ($libelle) { $libelle } else { $code }); pedagogique = (JsTexte $r['CodeUF-Cl'])
            codeOfficiel = $(if ($b -and $b.officiel) { $b.officiel } else { '' }); adm = $(if ($b) { $b.adm } else { $null })
            periodesGips = (JsNombre $r['PérAn-Cl']); autonomie = (JsNombre $r['PérAuto-Cl']); cours = (New-Object 'System.Collections.Generic.List[object]'); groupes = (New-Object 'System.Collections.Generic.List[object]') }
    }
    foreach ($r in @(Lire-Brut $conn 'SELECT [Clas-CC], [Cours-CC], [NbPér-CC] FROM [T Classes Cours]')) {
        $cl = JsTexte $r['Clas-CC']; if (-not $institut.ContainsKey($cl)) { continue }
        $code = JsTexte $r['Cours-CC']; $t = $code; if ($nomsCours.ContainsKey($code) -and $nomsCours[$code]) { $t = $nomsCours[$code] }
        $institut[$cl]['cours'].Add([ordered]@{ code = $code; titre = $t; periodes = (JsNombre $r['NbPér-CC']) })
    }
    $groupesCat = Nouveau-Registre
    foreach ($r in @(Lire-Brut $conn 'SELECT [OrgClasGrp-Grp], [Clas-Grp] FROM [T Groupes]')) {
        $cl = JsTexte $r['Clas-Grp']; $code = JsTexte $r['OrgClasGrp-Grp']
        if (-not $code -or -not $institut.ContainsKey($cl)) { continue }
        $g = [ordered]@{ code = $code; cours = (New-Object 'System.Collections.Generic.List[object]') }
        $groupesCat[$code] = $g; $institut[$cl]['groupes'].Add($g)
    }
    $periodesParCours = Nouveau-Registre
    foreach ($r in @(Lire-Brut $conn 'SELECT [OrgClasGrp-OCGC], [Cours-OCGC], [NbPér-OCGC], [Id-OCGC] FROM [T OrgClasGrp Cours]')) {
        $gc = JsTexte $r['OrgClasGrp-OCGC']; if (-not $groupesCat.ContainsKey($gc)) { continue }
        $code = JsTexte $r['Cours-OCGC']; $t = $code; if ($nomsCours.ContainsKey($code) -and $nomsCours[$code]) { $t = $nomsCours[$code] }
        $ligne = [ordered]@{ code = $code; titre = $t; periodes = (JsNombre $r['NbPér-OCGC']); autonomieAttribuee = $null; lignesAttribution = 0 }
        $periodesParCours[(JsTexte $r['Id-OCGC'])] = $ligne; $groupesCat[$gc]['cours'].Add($ligne)
    }
    foreach ($r in @(Lire-Brut $conn 'SELECT [Id_OCGC], [NbPérAuto] FROM [T Attributions]')) {
        $k = JsTexte $r['Id_OCGC']; if (-not $periodesParCours.ContainsKey($k)) { continue }
        $c = $periodesParCours[$k]; $c['lignesAttribution'] = $c['lignesAttribution'] + 1
        $p = JsNombre $r['NbPérAuto']
        if ($null -ne $p) { if ($null -eq $c['autonomieAttribuee']) { $c['autonomieAttribuee'] = 0.0 + $p } else { $c['autonomieAttribuee'] = $c['autonomieAttribuee'] + $p } }
    }
    $ues = New-Object 'System.Collections.Generic.List[object]'; foreach ($u in $institut.Values) { $ues.Add($u) }; Trier-Par $ues 'code'
    $catalogue = [ordered]@{ format = 'ifce-catalogue-gips/1'; annee = $annee; source = $nomBase; date = $maintenant; ues = $ues }

    # --- organisation (preparer_organisation_gips.py)
    $codes4AESC = @{ COMM = 'com'; PDDE = 'psy'; MSSSHA = 'san'; MSOGE = 'org'; ACEC = 'art'; DLOS = 'deo' }
    $contactsIdx = Indexer $contacts 'contacts'
    $professeurs = New-Object 'System.Collections.Specialized.OrderedDictionary'
    foreach ($p in $enseignants) { if ($professeurs.Contains($p['id'])) { throw 'Des identifiants se répètent dans la source.' }; $professeurs[$p['id']] = $p }
    if ($contactsIdx.Count -ne $professeurs.Count -or @($professeurs.Keys | Where-Object { -not $contactsIdx.ContainsKey($_) }).Count) { throw 'Les contacts et les attributions proviennent de deux extractions différentes.' }
    foreach ($id in @($professeurs.Keys)) { $professeurs[$id]['adresse'] = $contactsIdx[$id]['adresse'] }
    $vides = Nouveau-Registre
    foreach ($id in @($professeurs.Keys)) { $p = $professeurs[$id]; if (-not $p['nom'].Trim() -and -not $p['prenom'].Trim()) { $vides[$id] = $true } }
    foreach ($id in @($vides.Keys)) { $professeurs.Remove($id) }
    $sectionsUe = Nouveau-Registre; $volumes = Nouveau-Registre
    foreach ($u in $ues) {
        $listeSections = $u['sections']; $sectionsUe[[string]$u['code']] = [string]::Join(' / ', $listeSections.ToArray())
        foreach ($g in $u['groupes']) { foreach ($c in $g['cours']) { $volumes[$g['code'] + $Sep + $c['code'].ToUpperInvariant()] = $c } }
    }
    $coursParGroupe = Nouveau-Registre; foreach ($c in $cours) { if (-not $coursParGroupe.ContainsKey($c['groupe'])) { $coursParGroupe[$c['groupe']] = New-Object 'System.Collections.Generic.List[object]' }; $coursParGroupe[$c['groupe']].Add($c) }
    $attrParCours = Nouveau-Registre; foreach ($a in $attributions) { if (-not $attrParCours.ContainsKey($a['cours'])) { $attrParCours[$a['cours']] = New-Object 'System.Collections.Generic.List[object]' }; $attrParCours[$a['cours']].Add($a) }
    $inscParGroupe = Nouveau-Registre; foreach ($i in $inscriptions) { if (-not $inscParGroupe.ContainsKey($i['groupe'])) { $inscParGroupe[$i['groupe']] = New-Object 'System.Collections.Generic.List[object]' }; $inscParGroupe[$i['groupe']].Add($i) }
    $vide = New-Object 'System.Collections.Generic.List[object]'
    $sortieGroupes = New-Object 'System.Collections.Generic.List[object]'
    foreach ($g in $groupes) {
        $classe = $g['classe']
        $enseignements = New-Object 'System.Collections.Generic.List[object]'
        $lesCours = $vide; if ($coursParGroupe.ContainsKey($g['id'])) { $lesCours = $coursParGroupe[$g['id']] }
        foreach ($c in $lesCours) {
            $code = $c['code'].ToUpperInvariant()
            $cleVol = $g['id'] + $Sep + $code
            $periodes = $null; $autonomie = $null
            if ($volumes.ContainsKey($cleVol)) { $periodes = $volumes[$cleVol]['periodes']; $autonomie = $volumes[$cleVol]['autonomieAttribuee'] }
            $lesAttr = $vide; if ($attrParCours.ContainsKey($c['id'])) { $lesAttr = $attrParCours[$c['id']] }
            $actives = @($lesAttr | Where-Object { (Couvre-Groupe $_ $g) -and -not $vides.ContainsKey($_['enseignant']) })
            $ens = Trie-Unique @($actives | ForEach-Object { $_['enseignant'] })
            $titulaires = @($actives | Where-Object { -not $_['remplacement'] } | ForEach-Object { $_['enseignant'] })
            $remp = Trie-Unique @($actives | Where-Object { $_['remplacement'] -and $titulaires -cnotcontains $_['enseignant'] } | ForEach-Object { $_['enseignant'] })
            $idCours = $code; if ($classe -ceq '4AESC' -and $codes4AESC.ContainsKey($code)) { $idCours = $codes4AESC[$code] }
            $enseignements.Add([ordered]@{ id = $idCours; nom = $(if ($c['intitule']) { $c['intitule'] } else { $code }); enseignants = $ens; remplacants = $remp; periodes = $periodes; autonomie = $autonomie })
        }
        $inscrits = New-Object 'System.Collections.Generic.List[object]'
        if ($inscParGroupe.ContainsKey($g['id'])) { foreach ($i in $inscParGroupe[$g['id']]) { $inscrits.Add([ordered]@{ id = $i['etudiant']; statut = $i['statut']; inscrit = $i['inscrit']; sorti = $i['sorti'] }) } }
        $sectionTxt = ''; if ($sectionsUe.ContainsKey($classe)) { $sectionTxt = $sectionsUe[$classe] }
        $sortieGroupes.Add([ordered]@{ id = $g['id']; classe = $classe; titre = $(if ($g['intitule']) { $g['intitule'] } else { 'Groupe ' + $g['id'] }); section = $sectionTxt; dossier = $g['codePedagogique']
                promotions = (Promotions-Py $g['promotion']); debut = $g['debut']; fin = $g['fin']; cours = $enseignements; inscrits = $inscrits })
    }
    $listeProfs = New-Object 'System.Collections.Generic.List[object]'; foreach ($p in $professeurs.Values) { $listeProfs.Add($p) }
    $organisation = [ordered]@{ format = 'ifce-organisation/1'; annee = $annee; date = $maintenant; enseignants = $listeProfs; etudiants = $etudiants; groupes = $sortieGroupes }

    $revision = [guid]::NewGuid().ToString('N')
    New-Item -ItemType Directory -Path $dossier -Force | Out-Null
    Ecrire-Atomique (Join-Path $dossier 'actif.js') ('window.IFCGipsActif = ' + (JsonPy ([ordered]@{ revision = $revision; organisation = $organisation; catalogue = $catalogue })) + ";`n")
    Write-Host ('Évaluation : {0} : {1} groupes, {2} étudiants, {3} enseignants ({4} fiches catalogue).' -f $annee, $sortieGroupes.Count, $etudiants.Count, $listeProfs.Count, $ues.Count)
    Write-Host ('  contrôle : ' + (($controle.GetEnumerator() | ForEach-Object { $_.Key + '=' + $_.Value }) -join ', '))
}

# ---------------------------------------------------------------- sortie « suivi » (ancien extraire_gips.ps1 du Suivi des élèves)
function Sortie-Suivi([string]$dossierBases, [string]$dataDir, [int]$annees, [string]$tmpDir) {
    $basesDir = Join-Path $dataDir 'bases'; $archDir = Join-Path $dataDir 'archives'
    function Normaliser([string]$t) {
        if (-not $t) { return '' }
        $n = $t.Normalize([Text.NormalizationForm]::FormD); $sb = New-Object Text.StringBuilder
        foreach ($c in $n.ToCharArray()) { if ([Globalization.CharUnicodeInfo]::GetUnicodeCategory($c) -ne 'NonSpacingMark') { [void]$sb.Append($c) } }
        return (($sb.ToString().ToUpperInvariant()) -replace '[^A-Z0-9]+', ' ').Trim()
    }
    function Texte($v) { if ($v -is [DBNull] -or $null -eq $v) { return $null }; if ($v -is [DateTime]) { return $v.ToString('yyyy-MM-dd') }; if ($v -is [string]) { return $v.Trim() }; return $v }
    function Lire($conn, [string]$sql) { foreach ($r in @(Lire-Brut $conn $sql)) { $o = [ordered]@{}; foreach ($k in $r.Keys) { $o[$k] = Texte $r[$k] }; $o } }
    function Select-Existantes($colonnes, [string]$table, [string[][]]$champs) {
        $ok = @($colonnes | Where-Object { $_.TABLE_NAME -eq $table } | ForEach-Object { $_.COLUMN_NAME })
        if (-not $ok.Count) { return $null }
        $l = @($champs | Where-Object { $ok -contains $_[0] } | ForEach-Object { '[' + $_[0] + '] AS [' + $_[1] + ']' })
        if (-not $l.Count) { return $null }
        return 'SELECT ' + ($l -join ', ') + ' FROM [' + $table + ']'
    }
    function Ecrire([string]$chemin, [string]$texte) { $tmp = $chemin + '.tmp'; [IO.File]::WriteAllText($tmp, $texte, $utf8); Move-Item -LiteralPath $tmp -Destination $chemin -Force }
    function Json($v) { return (ConvertTo-Json -InputObject $v -Depth 6 -Compress) }
    function Extraire-Base($b, [scriptblock]$garder) {
        $info = [ordered]@{ fichier = $b.Name; modifiee = $b.LastWriteTime.ToString('yyyy-MM-ddTHH:mm:ss'); extraite = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss'); annee = $null; erreur = $null
            etudiants = @(); inscriptions = @(); anterieures = @(); acquis = @(); groupes = @(); classes = @(); motifs = @() }
        $conn = $null; $copie = $null
        try {
            $copie = (Copier-Base $b.FullName $tmpDir).Copie
            $conn = Ouvrir-Base $copie
            $cols = $conn.GetSchema('Columns')
            try { $an = @(Lire $conn 'SELECT [Année scolaire] AS a FROM [TA Année scolaire]'); if ($an.Count) { $info.annee = $an[0].a } } catch {}
            if (-not $info.annee) { $f = [int]$b.Name.Substring(4, 4); $info.annee = ('{0}-{1}' -f ($f - 1), $f) }
            $sqlE = Select-Existantes $cols 'T Etudiants' @(@('Id_Etud', 'id'), @('NoInit', 'noInit'), @('NomEtud', 'nom'), @('PréEtud', 'prenom'), @('DatNais', 'naissance'), @('GSMEtud', 'gsm'), @('TélEtud', 'telephone'), @('Internet', 'emailPrive'), @('EmailEcole', 'emailEcole'), @('AdrRue', 'rue'), @('AdrNum', 'numero'), @('AdrBoite', 'boite'), @('AdrN°Bte', 'numeroBoite'), @('CP', 'cp'), @('Loc', 'localite'), @('Diplôme', 'diplomeEntree'))
            $info.etudiants = @(Lire $conn $sqlE | Where-Object $garder)
            $ids = @{}; foreach ($e in $info.etudiants) { $ids[[string]$e.id] = $true }
            if ($ids.Count) {
                $sqlI = Select-Existantes $cols 'T Inscription' @(@('Id_Etud', 'etudiant'), @('OrgClasGrp', 'groupe'), @('DatIns', 'inscrit'), @('Date de sortie', 'sortie'), @('Pourcent1', 'p1'), @('1Session', 's1'), @('Délibéré', 'd1'), @('Pourcent2', 'p2'), @('2Session', 's2'), @('Délibéré2', 'd2'), @('Valorisation', 'valorisation'), @('MotifAbandon_ID', 'motif'), @('Diplôme', 'diplomeSignale'), @('TitreDelivre', 'titreCode'))
                $info.inscriptions = @(Lire $conn $sqlI | Where-Object { $ids.ContainsKey([string]$_.etudiant) })
                $sqlA = Select-Existantes $cols 'T Etudes antérieures' @(@('Id_Etud', 'etudiant'), @('An_scol', 'annee'), @('Id_Clas', 'classe'), @('Org', 'org'), @('Grp', 'grp'), @('Pourcent', 'p'), @('1Session', 's1'), @('2Session', 's2'), @('Réussite', 'reussite'), @('Etablissement', 'ici'), @('Valorisation', 'valorisation'))
                if ($sqlA) { $info.anterieures = @(Lire $conn $sqlA | Where-Object { $ids.ContainsKey([string]$_.etudiant) }) }
                $sqlP = Select-Existantes $cols 'T Points Acquis' @(@('Etud-PtsAcq', 'etudiant'), @('OrgClasGrp-PtsAcq', 'groupe'), @('1SesANA-PtsAcq', 'ana1'), @('1Sess-PtsAcq', 'p1'), @('2SesANA-PtsAcq', 'ana2'), @('2Sess-PtsAcq', 'p2'), @('Abandon-PtsAcq', 'abandon'))
                if ($sqlP) { $info.acquis = @(Lire $conn $sqlP | Where-Object { $ids.ContainsKey([string]$_.etudiant) }) }
                $grp = @{}; foreach ($i in $info.inscriptions) { $grp[[string]$i.groupe] = $true }
                $sqlG = Select-Existantes $cols 'T Groupes' @(@('OrgClasGrp-Grp', 'id'), @('Clas-Grp', 'classe'), @('DatDéb-Grp', 'debut'), @('DatFin-Grp', 'fin'))
                $info.groupes = @(Lire $conn $sqlG | Where-Object { $grp.ContainsKey([string]$_.id) })
                $cls = @{}; foreach ($g in $info.groupes) { $cls[[string]$g.classe] = $true }; foreach ($a in $info.anterieures) { $cls[[string]$a.classe] = $true }
                try { $info.classes = @(Lire $conn 'SELECT c.[No-Cl] AS id, c.[Lib-Cl] AS nom, b.[Code-BF] AS code, b.[NoAdm-BF] AS adm FROM [T Classes] c LEFT JOIN [T Bibli Form] b ON b.[No-BF]=c.[Form-Cl]' | Where-Object { $cls.ContainsKey([string]$_.id) }) }
                catch { $info.classes = @(Lire $conn 'SELECT [No-Cl] AS id, [Lib-Cl] AS nom FROM [T Classes]' | Where-Object { $cls.ContainsKey([string]$_.id) }) }
                try { $info.motifs = @(Lire $conn 'SELECT [Id_MotifAbandon] AS id, [Type] AS libelle FROM [TA Motif Abandon]') } catch {}
            }
        } catch {
            $info.erreur = $_.Exception.Message
        } finally {
            [void](Fermer-Base $conn $copie)
        }
        return $info
    }
    try {
        if (-not (Test-Path -LiteralPath $dossierBases)) { throw "Dossier des bases Gips inaccessible : $dossierBases" }
        foreach ($d in @($dataDir, $basesDir, $archDir)) { New-Item -ItemType Directory -Path $d -Force | Out-Null }
        $toutes = @(Get-ChildItem -LiteralPath $dossierBases -File | Where-Object { $_.Name -match '^ec\d{6}\.mdb$' } | Sort-Object { [int]$_.Name.Substring(4, 4) })
        if (-not $toutes.Count) { throw "Aucune base ecAAAAAA.mdb dans $dossierBases" }
        $fenetre = @($toutes | Select-Object -Last $annees)
        $nomsFenetre = @($fenetre | ForEach-Object { $_.Name })
        $anciennes = @($toutes | Where-Object { $nomsFenetre -notcontains $_.Name })
        if (-not $Archive) {
            $etatFichier = Join-Path $basesDir 'etat.json'
            $etat = @{}
            if (Test-Path -LiteralPath $etatFichier) { (Get-Content -LiteralPath $etatFichier -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $etat[$_.Name] = $_.Value } }
            $echecs = @()
            foreach ($b in $fenetre) {
                $signature = 'admin1|{0}|{1}' -f $b.Length, $b.LastWriteTimeUtc.Ticks
                $cible = Join-Path $basesDir ($b.BaseName + '.js')
                if (-not $Tout -and $etat[$b.Name] -eq $signature -and (Test-Path -LiteralPath $cible)) { Write-Host ('Suivi : {0} inchangée, gardée telle quelle' -f $b.Name); continue }
                Write-Host ('Suivi : {0} lecture...' -f $b.Name)
                $info = Extraire-Base $b { $true }
                if ($info.erreur) { $echecs += [ordered]@{ fichier = $b.Name; erreur = $info.erreur }; Write-Host ('Suivi : {0} illisible ({1}). Les données précédentes sont gardées.' -f $b.Name, $info.erreur); continue }
                Ecrire $cible ('window.GIPS.bases.push(' + (Json $info) + ');')
                $etat[$b.Name] = $signature
                Write-Host ('Suivi : {0} ({1}) : {2} fiches, {3} inscriptions, {4} lignes d''historique' -f $b.Name, $info.annee, $info.etudiants.Count, $info.inscriptions.Count, $info.anterieures.Count)
            }
            Ecrire $etatFichier (Json $etat)
            $lignes = @('// Généré par extraire_gips.ps1. Ne pas modifier à la main.',
                ('window.GIPS = {genere:"' + (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss') + '", dossier:' + (Json $dossierBases) + ', fenetre:' + (Json $nomsFenetre) + ', actualisation:' + (Json ([ordered]@{ terminee = $true; echecs = @($echecs) })) + ', bases:[], archives:[]};'))
            foreach ($b in $fenetre) { if (Test-Path -LiteralPath (Join-Path $basesDir ($b.BaseName + '.js'))) { $lignes += ('document.write(''<script src="Donnees/data/bases/' + $b.BaseName + '.js"><\/script>'');') } }
            if (-not (Test-Path -LiteralPath (Join-Path $archDir 'liste.js'))) { Ecrire (Join-Path $archDir 'liste.js') '// Aucun ancien étudiant ajouté depuis les archives.' }
            $lignes += 'document.write(''<script src="Donnees/data/archives/liste.js"><\/script>'');'
            Ecrire (Join-Path $dataDir 'eleves.js') ($lignes -join "`r`n")
            [IO.File]::WriteAllText((Join-Path $dataDir 'actualisation.js'), 'window.GIPS_ECHEC = null;', $utf8)
            Write-Host ('Suivi : terminé, années {0} à {1}.' -f $fenetre[0].Name, $fenetre[-1].Name)
        } else {
            $nomCherche = $Nom; $noCherche = $NoInit
            if (-not $nomCherche -and -not $noCherche) {
                Write-Host ('Recherche d''un ancien étudiant dans les bases Gips antérieures à {0}.' -f $fenetre[0].Name)
                $nomCherche = Read-Host 'Nom et/ou prénom (laisser vide pour chercher par numéro)'
                if (-not $nomCherche) { $noCherche = Read-Host 'N° de première inscription (ex. 12-00345)' }
            }
            $mots = @((Normaliser $nomCherche) -split ' ' | Where-Object { $_ })
            $no = $noCherche.Trim()
            if (-not $mots.Count -and -not $no) { throw 'Rien à chercher.' }
            $garder = { $n = ' ' + (Normaliser ([string]$_.nom + ' ' + [string]$_.prenom)) + ' '; ($no -and [string]$_.noInit -eq $no) -or ($mots.Count -and -not @($mots | Where-Object { -not $n.Contains($_) }).Count) }
            $personnes = [ordered]@{}
            foreach ($b in ($anciennes | Sort-Object { [int]$_.Name.Substring(4, 4) } -Descending)) {
                Write-Host ('{0} : recherche...' -f $b.Name) -NoNewline
                $info = Extraire-Base $b $garder
                if ($info.erreur) { Write-Host ' illisible (ancien format)'; continue }
                Write-Host (' {0} fiche(s)' -f $info.etudiants.Count)
                foreach ($e in $info.etudiants) {
                    $cle = if ($e.noInit) { [string]$e.noInit } else { (Normaliser ([string]$e.nom + ' ' + [string]$e.prenom)) + '|' + $e.naissance }
                    if (-not $personnes.Contains($cle)) { $personnes[$cle] = [ordered]@{ cle = $cle; nom = $e.nom; prenom = $e.prenom; naissance = $e.naissance; recherche = ($nomCherche + ' ' + $noCherche).Trim(); ajoutee = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss'); bases = @() } }
                    $id = [string]$e.id
                    $copieBase = [ordered]@{}
                    foreach ($k in @($info.Keys)) { $copieBase[$k] = $info[$k] }
                    $copieBase.etudiants = @($e)
                    foreach ($k in @('inscriptions', 'anterieures', 'acquis')) { $copieBase[$k] = @($info[$k] | Where-Object { [string]$_.etudiant -eq $id }) }
                    $personnes[$cle].bases += $copieBase
                }
            }
            Write-Host ''
            if (-not $personnes.Count) { Write-Host 'Aucun étudiant trouvé dans les archives Gips.' }
            foreach ($p in $personnes.Values) {
                $fichier = 'archive_' + (($p.cle -replace '[^A-Za-z0-9]+', '_').Trim('_')) + '.js'
                Ecrire (Join-Path $archDir $fichier) ('window.GIPS.archives.push(' + (Json $p) + ');')
                $ans = @($p.bases | ForEach-Object { $_.annee }) -join ', '
                $naiss = if ($p.naissance -match '^(\d{4})-(\d{2})-(\d{2})$') { $Matches[3] + '/' + $Matches[2] + '/' + $Matches[1] } else { '?' }
                Write-Host ('Ajouté à l''appli (Archives) : {0} {1}, n° {2}, né(e) le {3}. Années : {4}' -f $p.nom, $p.prenom, $p.cle, $naiss, $ans)
            }
            $liste = @('// Généré par extraire_gips.ps1 -Archive. Ne pas modifier à la main.')
            Get-ChildItem -LiteralPath $archDir -Filter 'archive_*.js' | Sort-Object Name | ForEach-Object { $liste += ('document.write(''<script src="Donnees/data/archives/' + $_.Name + '"><\/script>'');') }
            Ecrire (Join-Path $archDir 'liste.js') ($liste -join "`r`n")
            if ($personnes.Count) { Write-Host 'Recharger la page Suivi des élèves (touche F5) pour voir le résultat.' }
        }
    } catch {
        $incident = $_
        if (-not $Archive -and (Test-Path -LiteralPath $dataDir)) {
            $bilan = [ordered]@{ date = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss'); erreur = $incident.Exception.Message }
            [IO.File]::WriteAllText((Join-Path $dataDir 'actualisation.js'), ('window.GIPS_ECHEC = ' + (ConvertTo-Json -InputObject $bilan -Compress) + ';'), $utf8)
        }
        throw $incident
    }
}

# ---------------------------------------------------------------- programme principal
$code = 0; $verrou = $null; $tmpDir = $null
try {
    if ([IntPtr]::Size -ne 4) { throw 'Lancer avec un des fichiers .bat de Donnees\gips : le moteur Access installé fonctionne en 32 bits.' }
    $Sorties = @($Sorties | ForEach-Object { $_ -split '[\s,]+' } | ForEach-Object { $_.Trim().ToLowerInvariant() } | Where-Object { $_ })
    foreach ($s in $Sorties) { if (@('evaluation', 'suivi', 'pilotage', 'hub') -notcontains $s) { throw ('Sortie inconnue : ' + $s + ' (evaluation, suivi, pilotage, hub).') } }
    $fichierConfig = Join-Path $Ici 'config.json'
    $config = Get-Content -LiteralPath $fichierConfig -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($Configurer) {
        $lire = { param($question) $r = Read-Host $question; if ($null -eq $r) { $r = [Console]::In.ReadLine() }; if ($null -eq $r) { '' } else { ([string]$r).Trim() } }
        $nouvelle = (& $lire ('Chemin de la nouvelle base GIPS (actuelle : ' + $config.base + ')')).Trim('"')
        if (-not $nouvelle) { throw 'Aucun chemin donné : rien n''a été changé.' }
        $proposee = ''; $vn = [regex]::Match([IO.Path]::GetFileNameWithoutExtension($nouvelle), '(\d{2})(20\d{2})$')
        if ($vn.Success) { $proposee = ('20' + $vn.Groups[1].Value) + '-' + $vn.Groups[2].Value }
        $nouvelleAnnee = & $lire ('Année scolaire (AAAA-AAAA)' + $(if ($proposee) { ', Entrée pour ' + $proposee } else { '' }))
        if (-not $nouvelleAnnee) { $nouvelleAnnee = $proposee }
        $va = [regex]::Match($nouvelleAnnee, '^(20\d{2})-(20\d{2})$')
        if (-not $va.Success -or [int]$va.Groups[2].Value -ne ([int]$va.Groups[1].Value + 1)) { throw 'Année scolaire invalide (AAAA-AAAA).' }
        if (-not (Test-Path -LiteralPath $nouvelle -PathType Leaf) -or [IO.Path]::GetExtension($nouvelle) -ne '.mdb') { throw 'Base MDB introuvable.' }
        $archiveConfig = Join-Path $Campus ('_archives\' + (Get-Date -Format 'yyyy-MM-dd') + '_config-gips-' + (Get-Date -Format 'HHmmss'))
        New-Item -ItemType Directory -Path $archiveConfig -Force | Out-Null
        Copy-Item -LiteralPath $fichierConfig -Destination (Join-Path $archiveConfig 'config.json')
        [IO.File]::WriteAllText((Join-Path $archiveConfig 'LISEZ-MOI.md'), ('# Ancienne configuration GIPS' + "`r`n`r`n" + 'Remplacée le ' + (Get-Date -Format 'dd/MM/yyyy à HH:mm') + ' par « Changer la base GIPS ». Base active : ' + $nouvelle + ' (' + $nouvelleAnnee + '), dans Donnees\gips\config.json.' + "`r`n"), $utf8)
        $config.base = $nouvelle; $config.annee = $nouvelleAnnee
        Ecrire-Atomique $fichierConfig ($config | ConvertTo-Json -Depth 5)
        Write-Host ('Base GIPS enregistrée : ' + $nouvelle + ' (' + $nouvelleAnnee + ').')
    }
    if (-not $Base) { $Base = [string]$config.base }
    if (-not $Annee) { $Annee = [string]$config.annee }
    if (-not $DossierBases) { $DossierBases = [string]$config.dossierBases }
    $cibles = @{
        evaluation = $(if ($CibleEvaluation) { $CibleEvaluation } else { Chemin $config.sorties.evaluation })
        suivi      = $(if ($CibleSuivi) { $CibleSuivi } else { Chemin $config.sorties.suivi })
        pilotage   = $(if ($CiblePilotage) { $CiblePilotage } else { Chemin $config.sorties.pilotage })
        hub        = $(if ($CibleHub) { $CibleHub } else { Chemin $config.sorties.hub })
    }
    try { $verrou = [IO.File]::Open((Join-Path $Ici 'actualisation.lock'), 'OpenOrCreate', 'ReadWrite', 'None') }
    catch { Write-Host 'Une actualisation GIPS est déjà en cours. Réessayez dans quelques instants.'; exit 2 }
    $tmpDir = Join-Path $env:TEMP ('ifc-campus-gips_' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $tmpDir | Out-Null

    $annuelles = @($Sorties | Where-Object { @('evaluation', 'pilotage', 'hub') -contains $_ })
    if ($annuelles.Count) {
        if ($annuelles -contains 'pilotage') {
            try { New-Item -ItemType Directory -Path $cibles.pilotage -Force | Out-Null; Statut-Pilotage $cibles.pilotage 'running' 'Actualisation en cours. Les donnees precedentes restent affichees.' }
            catch { Write-Host ('Pilotage : dossier inaccessible (' + $_.Exception.Message + '). Lancer depuis un poste Direction.'); $annuelles = @($annuelles | Where-Object { $_ -ne 'pilotage' }); $code = 1 }
        }
        $conn = $null; $copie = $null
        try {
            Write-Host ('Copie de ' + $Base + '...')
            $infoCopie = Copier-Base $Base $tmpDir; $copie = $infoCopie.Copie
            $conn = Ouvrir-Base $copie
            foreach ($s in $annuelles) {
                try {
                    switch ($s) {
                        'evaluation' { Sortie-Evaluation $conn ([IO.Path]::GetFileName($Base)) $Annee $cibles.evaluation }
                        'pilotage' { Sortie-Pilotage $conn $infoCopie $cibles.pilotage }
                        'hub' { Sortie-Hub $conn $Base $cibles.hub }
                    }
                } catch {
                    $code = 1; Write-Host ($s + ' : actualisation impossible : ' + $_.Exception.Message + ' Les anciennes données sont gardées.')
                    if ($env:IFC_GIPS_DEBUG) { Write-Host $_.InvocationInfo.PositionMessage; Write-Host $_.ScriptStackTrace }
                    if ($s -eq 'pilotage') { try { Statut-Pilotage $cibles.pilotage 'error' $_.Exception.Message } catch {} }
                }
            }
        } catch {
            $code = 1; Write-Host ('Lecture GIPS impossible : ' + $_.Exception.Message)
            if ($annuelles -contains 'pilotage') { try { Statut-Pilotage $cibles.pilotage 'error' $_.Exception.Message } catch {} }
        } finally {
            if (-not (Fermer-Base $conn $copie)) { $code = 1 }
        }
    }
    if ($Sorties -contains 'suivi') {
        try { Sortie-Suivi $DossierBases $cibles.suivi ([int]$config.anneesSuivi) $tmpDir }
        catch { $code = 1; Write-Host ('Suivi : actualisation impossible : ' + $_.Exception.Message) }
    }
} catch {
    $code = 1; Write-Host ('GIPS : ' + $_.Exception.Message)
} finally {
    if ($tmpDir -and (Test-Path -LiteralPath $tmpDir)) { Remove-Item -LiteralPath $tmpDir -Recurse -Force -ErrorAction SilentlyContinue }
    if ($verrou) { $verrou.Dispose() }
}
if ($code -eq 0) { Write-Host 'GIPS actualisé.' }
exit $code
