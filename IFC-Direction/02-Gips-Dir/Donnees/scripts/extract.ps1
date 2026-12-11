param([string]$Source = '')
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = Split-Path $PSScriptRoot -Parent
$dataDir = Join-Path $root 'data'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$conn = $null; $lock = $null; $copy = $null; $stage = $null; $exitCode = 0
function Write-Js($path, $prefix, $value) {
    [IO.File]::WriteAllText($path, ($prefix + (ConvertTo-Json -InputObject $value -Depth 12 -Compress) + ';'), $utf8)
}
function Read-Rows([string]$sql) {
    $cmd = $conn.CreateCommand(); $cmd.CommandText = $sql; $cmd.CommandTimeout = 60
    $rows = New-Object 'System.Collections.Generic.List[object]'
    try {
        $reader = $cmd.ExecuteReader()
        try {
            while ($reader.Read()) {
                $row = [ordered]@{}
                for ($i=0; $i -lt $reader.FieldCount; $i++) {
                    $v = $reader.GetValue($i)
                    if ($v -is [DBNull]) { $v = $null }
                    elseif ($v -is [DateTime]) { $v = $v.ToString('yyyy-MM-ddTHH:mm:ss') }
                    if ($v -is [string] -and $reader.GetName($i) -match '^(id|studentId|groupId|classId|sectionId|courseId|teacherId)$') { $v=$v.Trim() }
                    $row[$reader.GetName($i)] = $v
                }
                $rows.Add([pscustomobject]$row)
            }
        } finally { if ($reader) { $reader.Dispose() } }
    } finally { $cmd.Dispose() }
    return $rows.ToArray()
}
function Assert-Links($children, $childKey, $parents, $parentKey, $label) {
    $ids = @{}
    foreach ($p in $parents) { $ids[[string]$p.$parentKey] = $true }
    foreach ($c in $children) { if (-not $ids.ContainsKey([string]$c.$childKey)) { throw "Lien manquant : $label. Publication annulee." } }
}
function Assert-Unique($rows, $key, $label) {
    $ids = @{}
    foreach ($r in $rows) {
        $id = [string]$r.$key
        if ([string]::IsNullOrWhiteSpace($id) -or $ids.ContainsKey($id)) { throw "Identifiant absent ou duplique : $label." }
        $ids[$id] = $true
    }
}
function Check-Catalog($children, $childKey, $parents, $parentKey, $label) {
    $ids=@{}; foreach($p in $parents){$ids[[string]$p.$parentKey]=$true}
    $missing=@($children | Where-Object { -not $ids.ContainsKey([string]$_.$childKey) })
    if($missing.Count){
        $note=('{0} : {1} référence(s) absente(s).' -f $label,$missing.Count)
        $d.meta.warnings += $note
        Write-Host $note
    }
}
try {
    if ([IntPtr]::Size -ne 4) { throw 'Utiliser le lanceur : le moteur Access installe fonctionne en 32 bits.' }
    New-Item -ItemType Directory -Path $dataDir -Force | Out-Null
    try { $lock = [IO.File]::Open((Join-Path $dataDir 'actualisation.lock'), 'OpenOrCreate', 'ReadWrite', 'None') }
    catch { Write-Host 'Une actualisation est deja en cours. Reessayez dans quelques instants.'; exit 2 }
    Write-Js (Join-Path $dataDir 'status.js') 'window.IFC_STATUS=' @{ state='running'; at=(Get-Date).ToString('o'); message='Actualisation en cours. Les donnees precedentes restent affichees.' }
    if (-not $Source) { $Source = (Get-Content -LiteralPath (Join-Path $PSScriptRoot 'source.txt') -Raw).Trim() }
    if (-not (Test-Path -LiteralPath $Source -PathType Leaf)) { throw 'Base source inaccessible. Verifiez votre connexion au lecteur W:.' }
    $copy = Join-Path $dataDir ('_travail_' + [guid]::NewGuid().ToString('N') + '.mdb')
    $stable = $false
    for ($attempt=1; $attempt -le 3; $attempt++) {
        Write-Host "Copie de la base officielle (tentative $attempt/3)..."
        $before = Get-Item -LiteralPath $Source
        $beforeLength = $before.Length; $beforeTicks = $before.LastWriteTimeUtc.Ticks; $started = Get-Date
        Copy-Item -LiteralPath $Source -Destination $copy -Force
        $after = Get-Item -LiteralPath $Source
        if ($after.Length -eq $beforeLength -and $after.LastWriteTimeUtc.Ticks -eq $beforeTicks -and (Get-Item -LiteralPath $copy).Length -eq $beforeLength) { $stable = $true; break }
    }
    if (-not $stable) { throw 'La base a change pendant les trois tentatives. Les anciennes donnees sont conservees. Relancez plus tard.' }
    Write-Host 'Lecture des champs autorises et verification des liens...'
    $conn = New-Object System.Data.OleDb.OleDbConnection ('Provider=Microsoft.ACE.OLEDB.12.0;Data Source=' + $copy + ';Mode=Read;OLE DB Services=-2;Persist Security Info=False;')
    $conn.Open()
    $d = [ordered]@{
        schemaVersion=1
        meta=@{ capturedAt=$started.ToString('o'); generatedAt=''; source=(Split-Path $Source -Leaf); sourceModified=$after.LastWriteTime.ToString('o'); year=''; version='2.0'; profileVersion=2; warnings=@() }
        students=@(Read-Rows 'SELECT [Id_Etud] AS id, [NomEtud] AS lastName, [PréEtud] AS firstName, [DosEnOrdre] AS complete, [TélEtud] AS phone, [GSMEtud] AS mobile, [AdrN°Bte] AS legacyAddress, [AdrRue] AS street, [AdrNum] AS streetNumber, [AdrBoite] AS box, [CP] AS postalCode, [Loc] AS city, [DatNais] AS birthDate, [EmailEcole] AS schoolEmail, [Internet] AS email FROM [T Etudiants]')
        registrations=@(Read-Rows 'SELECT [Id_Etud] AS studentId, [OrgClasGrp] AS groupId, [DatIns] AS registeredAt, [Date de sortie] AS leftAt FROM [T Inscription]')
        groups=@(Read-Rows 'SELECT [OrgClasGrp-Grp] AS id, [Clas-Grp] AS classId, [DatDéb-Grp] AS startsAt, [DatFin-Grp] AS endsAt, [NbEtMax] AS capacity FROM [T Groupes]')
        classes=@(Read-Rows 'SELECT [No-Cl] AS id, [Lib-Cl] AS label, [PérAn-Cl] AS periods, [PérAuto-Cl] AS autonomy FROM [T Classes]')
        sections=@(Read-Rows 'SELECT [No-Sect] AS id, [Intit-Sect] AS label FROM [T Sections]')
        units=@(Read-Rows 'SELECT [Clas-Un] AS classId, [Section-Un] AS sectionId, [Numéro-Un] AS sequence FROM [T Unités]')
        courses=@(Read-Rows 'SELECT [Id-OCGC] AS id, [OrgClasGrp-OCGC] AS groupId, [Cours-OCGC] AS courseId, [NbPér-OCGC] AS periods, [PartAuto-OCGC] AS autonomy, [PartSupp-OCGC] AS additional FROM [T OrgClasGrp Cours]')
        classCourses=@(Read-Rows 'SELECT [Clas-CC] AS classId, [Cours-CC] AS courseId, [NbPér-CC] AS periods, [Fonctions-CC] AS functionLabel FROM [T Classes Cours]')
        courseLabels=@(Read-Rows 'SELECT [No-Cours] AS id, [Lib-Cours] AS label FROM [T Cours]')
        teachers=@(Read-Rows 'SELECT [Id_Prof] AS id, [NomProf] AS lastName, [PréProf] AS firstName, [TélPriv] AS phone, [TélGSM] AS mobile, [TélBur] AS workPhone, [AdrN°Bte] AS legacyAddress, [AdrRue] AS street, [AdrNum] AS streetNumber, [AdrBoite] AS box, [CP] AS postalCode, [Loc] AS city, [DatNais] AS birthDate, [EmailEcole] AS schoolEmail, [Internet] AS email, [Dip1] AS diploma1, [DatDip1] AS diplomaDate1, [EcolDip1] AS diplomaSchool1, [Dip2] AS diploma2, [DatDip2] AS diplomaDate2, [EcolDip2] AS diplomaSchool2, [Dip3] AS diploma3, [DatDip3] AS diplomaDate3, [EcolDip3] AS diplomaSchool3, [TitPeda] AS teachingTitle, [Fonction/Qualité] AS roleLabel, [FoncPrinc] AS principal, [FoncAcces] AS accessory FROM [T Professeurs]')
        assignments=@(Read-Rows 'SELECT [No_Att] AS id, [Id_Prof] AS teacherId, [Id_OCGC] AS courseId, [NbPér] AS periods, [NbPérAuto] AS autonomy, [NbPérSupp] AS additional, [Fonctions] AS functionLabel, [DbPérOccup] AS startsAt, [FinPérOccup] AS endsAt FROM [T Attributions]')
    }
    $year = @(Read-Rows 'SELECT [Année scolaire] AS label FROM [TA Année scolaire]')
    if ($year.Count -ne 1) { throw 'Annee scolaire non determinee.' }
    $d.meta.year = $year[0].label
    foreach ($entity in @('students','groups','classes','sections','courses','courseLabels','teachers','assignments')) { Assert-Unique $d[$entity] 'id' $entity }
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
    $stage = Join-Path $dataDir ('_publication_' + [guid]::NewGuid().ToString('N') + '.js')
    Write-Js $stage 'window.DATA=' $d
    $roundtrip = ([IO.File]::ReadAllText($stage)).Substring(12).TrimEnd(';') | ConvertFrom-Json
    if (@($roundtrip.registrations).Count -ne $d.registrations.Count) { throw 'Controle du fichier genere non concluant.' }
    $target = Join-Path $dataDir 'data.js'
    if (Test-Path -LiteralPath $target) { [IO.File]::Replace($stage, $target, [NullString]::Value) } else { [IO.File]::Move($stage, $target) }
    Write-Js (Join-Path $dataDir 'status.js') 'window.IFC_STATUS=' @{ state='ok'; at=(Get-Date).ToString('o'); message='Actualisation terminee.' }
    Write-Host ('Actualisation terminee : {0} fiches, {1} inscriptions, {2} groupes.' -f $d.students.Count,$d.registrations.Count,$d.groups.Count)
} catch {
    $exitCode=1; $message=$_.Exception.Message
    Write-Host ('Actualisation impossible : '+$message)
    if ($lock) { Write-Js (Join-Path $dataDir 'status.js') 'window.IFC_STATUS=' @{ state='error'; at=(Get-Date).ToString('o'); message=$message } }
} finally {
    if ($conn) { $conn.Close(); $conn.Dispose(); [System.Data.OleDb.OleDbConnection]::ReleaseObjectPool() }
    [GC]::Collect(); [GC]::WaitForPendingFinalizers()
    foreach ($temporary in @($copy,$stage)) {
        if ($temporary -and (Test-Path -LiteralPath $temporary)) {
            $removed=$false
            for ($try=0; $try -lt 5; $try++) { try { Remove-Item -LiteralPath $temporary -Force; $removed=$true; break } catch { Start-Sleep -Milliseconds 500 } }
            if (-not $removed) {
                Write-Host ('Nettoyage a verifier : '+$temporary); $exitCode=1
                if($lock){ Write-Js (Join-Path $dataDir 'status.js') 'window.IFC_STATUS=' @{state='error';at=(Get-Date).ToString('o');message="La copie temporaire n'a pas pu être supprimée. Vérifiez le dossier data avant une nouvelle utilisation."} }
            }
        }
    }
    if ($lock) { $lock.Dispose() }
}
exit $exitCode
