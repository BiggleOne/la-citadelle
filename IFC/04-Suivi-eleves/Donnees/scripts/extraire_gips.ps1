# Suivi des élèves : extraction depuis les bases annuelles Gips (W:\ecAAAAAA.mdb), en LECTURE SEULE.
# Chaque base est copiée dans un dossier temporaire, lue (Mode=Read), puis la copie est supprimée.
# À lancer en PowerShell 32 bits (moteur Access installé en 32 bits) : voir les lanceurs .bat.
#
# 1. Actualisation (par défaut) : les $Annees dernières bases, tous les étudiants.
#    Une base déjà lue et inchangée (même taille, même date) n'est pas relue. -Tout force la relecture.
#    Une nouvelle année (ex. ec272028.mdb) est prise automatiquement et la fenêtre glisse.
# 2. Archives (-Archive) : cherche un ancien étudiant dans les bases plus anciennes que la fenêtre,
#    par nom (tous les mots doivent figurer, accents et casse ignorés) ou par n° de première inscription.
#    Chaque personne trouvée est ajoutée à Donnees/data/archives et apparaît dans l'appli, classée « Archives ».
param([int]$Annees = 5, [switch]$Tout, [switch]$Archive, [string]$Nom = '', [string]$NoInit = '', [string]$Dossier = '')
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$donnees = Split-Path $PSScriptRoot -Parent
$dataDir = Join-Path $donnees 'data'
$basesDir = Join-Path $dataDir 'bases'
$archDir = Join-Path $dataDir 'archives'
$utf8 = New-Object System.Text.UTF8Encoding($false)
try {
if ([IntPtr]::Size -ne 4) { throw 'Lancer avec un des fichiers .bat : le moteur Access installé fonctionne en 32 bits.' }
if (-not $Dossier) { $Dossier = (Get-Content -LiteralPath (Join-Path $PSScriptRoot 'source.txt') -Raw).Trim() }
if (-not (Test-Path -LiteralPath $Dossier)) { throw "Dossier des bases Gips inaccessible : $Dossier" }
foreach ($d in @($dataDir, $basesDir, $archDir)) { New-Item -ItemType Directory -Path $d -Force | Out-Null }

function Normaliser([string]$t) {
    if (-not $t) { return '' }
    $n = $t.Normalize([Text.NormalizationForm]::FormD)
    $sb = New-Object Text.StringBuilder
    foreach ($c in $n.ToCharArray()) { if ([Globalization.CharUnicodeInfo]::GetUnicodeCategory($c) -ne 'NonSpacingMark') { [void]$sb.Append($c) } }
    return (($sb.ToString().ToUpperInvariant()) -replace '[^A-Z0-9]+', ' ').Trim()
}
function Texte($v) { if ($v -is [DBNull] -or $null -eq $v) { return $null }; if ($v -is [DateTime]) { return $v.ToString('yyyy-MM-dd') }; if ($v -is [string]) { return $v.Trim() }; return $v }
function Lire($conn, [string]$sql) {
    $cmd = $conn.CreateCommand(); $cmd.CommandText = $sql; $cmd.CommandTimeout = 300
    $out = New-Object 'System.Collections.Generic.List[object]'
    $r = $cmd.ExecuteReader()
    try { while ($r.Read()) { $o = [ordered]@{}; for ($i = 0; $i -lt $r.FieldCount; $i++) { $o[$r.GetName($i)] = Texte $r.GetValue($i) }; $out.Add($o) } }
    finally { $r.Dispose(); $cmd.Dispose() }
    return $out.ToArray()
}
# n'interroge que les colonnes présentes : la structure a évolué depuis 2000
function Select-Existantes($colonnes, [string]$table, [string[][]]$champs) {
    $ok = @($colonnes | Where-Object { $_.TABLE_NAME -eq $table } | ForEach-Object { $_.COLUMN_NAME })
    if (-not $ok.Count) { return $null }
    $l = @($champs | Where-Object { $ok -contains $_[0] } | ForEach-Object { '[' + $_[0] + '] AS [' + $_[1] + ']' })
    if (-not $l.Count) { return $null }
    return 'SELECT ' + ($l -join ', ') + ' FROM [' + $table + ']'
}
function Ouvrir([string]$fichier) {
    foreach ($p in @('Microsoft.ACE.OLEDB.12.0', 'Microsoft.Jet.OLEDB.4.0')) {
        $c = New-Object System.Data.OleDb.OleDbConnection ('Provider=' + $p + ';Data Source=' + $fichier + ';Mode=Read;OLE DB Services=-2;')
        try { $c.Open(); return $c } catch { $c.Dispose(); $derniere = $_.Exception.Message }
    }
    throw $derniere
}
function Ecrire([string]$chemin, [string]$texte) {
    $tmp = $chemin + '.tmp'
    [IO.File]::WriteAllText($tmp, $texte, $utf8)
    Move-Item -LiteralPath $tmp -Destination $chemin -Force
}
# Lit une base (copie temporaire) et garde les étudiants acceptés par $garder (scriptblock sur une fiche).
function Extraire-Base($b, [scriptblock]$garder) {
    $info = [ordered]@{ fichier = $b.Name; modifiee = $b.LastWriteTime.ToString('yyyy-MM-ddTHH:mm:ss'); extraite = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss'); annee = $null; erreur = $null
        etudiants = @(); inscriptions = @(); anterieures = @(); acquis = @(); groupes = @(); classes = @(); motifs = @() }
    $copie = Join-Path $script:tmpDir $b.Name
    $conn = $null
    try {
        $stable = $false
        for ($t = 1; $t -le 3 -and -not $stable; $t++) {
            $avant = Get-Item -LiteralPath $b.FullName
            Copy-Item -LiteralPath $b.FullName -Destination $copie -Force
            $apres = Get-Item -LiteralPath $b.FullName
            $stable = ($avant.Length -eq $apres.Length -and $avant.LastWriteTimeUtc -eq $apres.LastWriteTimeUtc)
        }
        if (-not $stable) { throw 'La base a changé pendant la copie (trois essais).' }
        $conn = Ouvrir $copie
        $cols = $conn.GetSchema('Columns')
        try { $an = @(Lire $conn 'SELECT [Année scolaire] AS a FROM [TA Année scolaire]'); if ($an.Count) { $info.annee = $an[0].a } } catch {}
        if (-not $info.annee) { $f = [int]$b.Name.Substring(4, 4); $info.annee = ('{0}-{1}' -f ($f - 1), $f) }
        $sqlE = Select-Existantes $cols 'T Etudiants' @(@('Id_Etud','id'), @('NoInit','noInit'), @('NomEtud','nom'), @('PréEtud','prenom'), @('DatNais','naissance'), @('GSMEtud','gsm'), @('TélEtud','telephone'), @('Internet','emailPrive'), @('EmailEcole','emailEcole'), @('AdrRue','rue'), @('AdrNum','numero'), @('AdrBoite','boite'), @('AdrN°Bte','numeroBoite'), @('CP','cp'), @('Loc','localite'), @('Diplôme','diplomeEntree'))
        $info.etudiants = @(Lire $conn $sqlE | Where-Object $garder)
        $ids = @{}; foreach ($e in $info.etudiants) { $ids[[string]$e.id] = $true }
        if ($ids.Count) {
            $sqlI = Select-Existantes $cols 'T Inscription' @(@('Id_Etud','etudiant'), @('OrgClasGrp','groupe'), @('DatIns','inscrit'), @('Date de sortie','sortie'), @('Pourcent1','p1'), @('1Session','s1'), @('Délibéré','d1'), @('Pourcent2','p2'), @('2Session','s2'), @('Délibéré2','d2'), @('Valorisation','valorisation'), @('MotifAbandon_ID','motif'), @('Diplôme','diplomeSignale'), @('TitreDelivre','titreCode'))
            $info.inscriptions = @(Lire $conn $sqlI | Where-Object { $ids.ContainsKey([string]$_.etudiant) })
            $sqlA = Select-Existantes $cols 'T Etudes antérieures' @(@('Id_Etud','etudiant'), @('An_scol','annee'), @('Id_Clas','classe'), @('Org','org'), @('Grp','grp'), @('Pourcent','p'), @('1Session','s1'), @('2Session','s2'), @('Réussite','reussite'), @('Etablissement','ici'), @('Valorisation','valorisation'))
            if ($sqlA) { $info.anterieures = @(Lire $conn $sqlA | Where-Object { $ids.ContainsKey([string]$_.etudiant) }) }
            $sqlP = Select-Existantes $cols 'T Points Acquis' @(@('Etud-PtsAcq','etudiant'), @('OrgClasGrp-PtsAcq','groupe'), @('1SesANA-PtsAcq','ana1'), @('1Sess-PtsAcq','p1'), @('2SesANA-PtsAcq','ana2'), @('2Sess-PtsAcq','p2'), @('Abandon-PtsAcq','abandon'))
            if ($sqlP) { $info.acquis = @(Lire $conn $sqlP | Where-Object { $ids.ContainsKey([string]$_.etudiant) }) }
            $grp = @{}; foreach ($i in $info.inscriptions) { $grp[[string]$i.groupe] = $true }
            $sqlG = Select-Existantes $cols 'T Groupes' @(@('OrgClasGrp-Grp','id'), @('Clas-Grp','classe'), @('DatDéb-Grp','debut'), @('DatFin-Grp','fin'))
            $info.groupes = @(Lire $conn $sqlG | Where-Object { $grp.ContainsKey([string]$_.id) })
            $cls = @{}; foreach ($g in $info.groupes) { $cls[[string]$g.classe] = $true }; foreach ($a in $info.anterieures) { $cls[[string]$a.classe] = $true }
            try { $info.classes = @(Lire $conn 'SELECT c.[No-Cl] AS id, c.[Lib-Cl] AS nom, b.[Code-BF] AS code, b.[NoAdm-BF] AS adm FROM [T Classes] c LEFT JOIN [T Bibli Form] b ON b.[No-BF]=c.[Form-Cl]' | Where-Object { $cls.ContainsKey([string]$_.id) }) }
            catch { $info.classes = @(Lire $conn 'SELECT [No-Cl] AS id, [Lib-Cl] AS nom FROM [T Classes]' | Where-Object { $cls.ContainsKey([string]$_.id) }) }
            try { $info.motifs = @(Lire $conn 'SELECT [Id_MotifAbandon] AS id, [Type] AS libelle FROM [TA Motif Abandon]') } catch {}
        }
    } catch {
        $info.erreur = $_.Exception.Message
    } finally {
        if ($conn) { $conn.Close(); $conn.Dispose() }
        [System.Data.OleDb.OleDbConnection]::ReleaseObjectPool(); [GC]::Collect(); [GC]::WaitForPendingFinalizers()
        if (Test-Path -LiteralPath $copie) { Remove-Item -LiteralPath $copie -Force }
    }
    return $info
}
function Json($v) { return (ConvertTo-Json -InputObject $v -Depth 6 -Compress) }

# bases annuelles, triées par année de fin (ec262027 = 2026-2027)
$toutes = @(Get-ChildItem -LiteralPath $Dossier -File | Where-Object { $_.Name -match '^ec\d{6}\.mdb$' } | Sort-Object { [int]$_.Name.Substring(4, 4) })
if (-not $toutes.Count) { throw "Aucune base ecAAAAAA.mdb dans $Dossier" }
$fenetre = @($toutes | Select-Object -Last $Annees)
$nomsFenetre = @($fenetre | ForEach-Object { $_.Name })
$anciennes = @($toutes | Where-Object { $nomsFenetre -notcontains $_.Name })
$script:tmpDir = Join-Path $env:TEMP ('suivi_eleves_' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $script:tmpDir | Out-Null
try {
    if (-not $Archive) {
        # ---------- 1. Actualisation des dernières années ----------
        $etatFichier = Join-Path $basesDir 'etat.json'
        $etat = @{}
        if (Test-Path -LiteralPath $etatFichier) { (Get-Content -LiteralPath $etatFichier -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $etat[$_.Name] = $_.Value } }
        $echecs = @()
        foreach ($b in $fenetre) {
            $signature = 'admin1|{0}|{1}' -f $b.Length, $b.LastWriteTimeUtc.Ticks
            $cible = Join-Path $basesDir ($b.BaseName + '.js')
            if (-not $Tout -and $etat[$b.Name] -eq $signature -and (Test-Path -LiteralPath $cible)) { Write-Host ('{0} : inchangée, gardée telle quelle' -f $b.Name); continue }
            Write-Host ('{0} : lecture...' -f $b.Name)
            $info = Extraire-Base $b { $true }
            if ($info.erreur) { $echecs += [ordered]@{ fichier = $b.Name; erreur = $info.erreur }; Write-Host ('{0} : illisible ({1}). Les données précédentes sont gardées.' -f $b.Name, $info.erreur); continue }
            Ecrire $cible ('window.GIPS.bases.push(' + (Json $info) + ');')
            $etat[$b.Name] = $signature
            Write-Host ('{0} ({1}) : {2} fiches, {3} inscriptions, {4} lignes d''historique' -f $b.Name, $info.annee, $info.etudiants.Count, $info.inscriptions.Count, $info.anterieures.Count)
        }
        Ecrire $etatFichier (Json $etat)
        $lignes = @('// Généré par extraire_gips.ps1. Ne pas modifier à la main.',
            ('window.GIPS = {genere:"' + (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss') + '", dossier:' + (Json $Dossier) + ', fenetre:' + (Json $nomsFenetre) + ', actualisation:' + (Json ([ordered]@{ terminee = $true; echecs = @($echecs) })) + ', bases:[], archives:[]};'))
        foreach ($b in $fenetre) { if (Test-Path -LiteralPath (Join-Path $basesDir ($b.BaseName + '.js'))) { $lignes += ('document.write(''<script src="Donnees/data/bases/' + $b.BaseName + '.js"><\/script>'');') } }
        if (-not (Test-Path -LiteralPath (Join-Path $archDir 'liste.js'))) { Ecrire (Join-Path $archDir 'liste.js') '// Aucun ancien étudiant ajouté depuis les archives.' }
        $lignes += 'document.write(''<script src="Donnees/data/archives/liste.js"><\/script>'');'
        Ecrire (Join-Path $dataDir 'eleves.js') ($lignes -join "`r`n")
        Write-Host ('Terminé : années {0} à {1}.' -f $fenetre[0].Name, $fenetre[-1].Name)
    } else {
        # ---------- 2. Recherche d'un ancien étudiant dans les archives ----------
        if (-not $Nom -and -not $NoInit) {
            Write-Host ('Recherche d''un ancien étudiant dans les bases Gips antérieures à {0}.' -f $fenetre[0].Name)
            $Nom = Read-Host 'Nom et/ou prénom (laisser vide pour chercher par numéro)'
            if (-not $Nom) { $NoInit = Read-Host 'N° de première inscription (ex. 12-00345)' }
        }
        $mots = @((Normaliser $Nom) -split ' ' | Where-Object { $_ })
        $no = $NoInit.Trim()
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
                if (-not $personnes.Contains($cle)) { $personnes[$cle] = [ordered]@{ cle = $cle; nom = $e.nom; prenom = $e.prenom; naissance = $e.naissance; recherche = ($Nom + ' ' + $NoInit).Trim(); ajoutee = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss'); bases = @() } }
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
} finally {
    Remove-Item -LiteralPath $script:tmpDir -Recurse -Force -ErrorAction SilentlyContinue
}

    if (-not $Archive) {
        [IO.File]::WriteAllText((Join-Path $dataDir 'actualisation.js'), 'window.GIPS_ECHEC = null;', $utf8)
    }
} catch {
    $incident = $_
    if (-not $Archive -and (Test-Path -LiteralPath $dataDir)) {
        $bilan = [ordered]@{ date = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss'); erreur = $incident.Exception.Message }
        $texte = 'window.GIPS_ECHEC = ' + (ConvertTo-Json -InputObject $bilan -Compress) + ';'
        [IO.File]::WriteAllText((Join-Path $dataDir 'actualisation.js'), $texte, $utf8)
    }
    throw $incident
}
