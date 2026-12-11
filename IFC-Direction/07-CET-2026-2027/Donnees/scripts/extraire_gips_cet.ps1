# Extrait de GIPS ce qu'il faut pour les CET : UE organisées (groupes), dates, cours, profs.
# LECTURE SEULE : la base est copiée dans un dossier temporaire, la copie est ouverte en Mode=Read puis supprimée.
# La base d'origine n'est jamais ouverte. Aucune donnée d'étudiant n'est lue, sauf le nombre d'inscrits par groupe.
# A lancer avec PowerShell 32 bits (moteur ACE 32 bits) :
#   C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe -NoProfile -ExecutionPolicy Bypass -File extraire_gips_cet.ps1
param(
    [string]$Base = '\\rx17svapp02.ixelles.lan\Data_Gips\ec262027.mdb',
    [string]$Sortie = (Join-Path $PSScriptRoot '..\data\gips_cet.json')
)
$ErrorActionPreference = 'Stop'
$temp = Join-Path $env:TEMP ('cet_gips_' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $temp | Out-Null
$copie = Join-Path $temp 'base.mdb'
$ok = $false
for ($t = 1; $t -le 3 -and -not $ok; $t++) {
    $avant = Get-Item -LiteralPath $Base
    Copy-Item -LiteralPath $Base -Destination $copie -Force
    $apres = Get-Item -LiteralPath $Base
    $ok = ($avant.Length -eq $apres.Length -and $avant.LastWriteTimeUtc -eq $apres.LastWriteTimeUtc -and (Get-Item $copie).Length -eq $avant.Length)
}
if (-not $ok) { throw 'La base a changé pendant la copie. Relancer plus tard.' }

$conn = $null
foreach ($p in 'Microsoft.ACE.OLEDB.12.0', 'Microsoft.Jet.OLEDB.4.0') {
    $c = New-Object System.Data.OleDb.OleDbConnection ("Provider=$p;Data Source=$copie;Mode=Read;OLE DB Services=-2;")
    try { $c.Open(); $conn = $c; break } catch { $c.Dispose() }
}
if (-not $conn) { throw 'Impossible d''ouvrir la copie de la base (moteur ACE 32 bits ?).' }

function Lire([string]$sql) {
    $cmd = $conn.CreateCommand(); $cmd.CommandText = $sql
    $r = $cmd.ExecuteReader(); $out = New-Object System.Collections.Generic.List[object]
    while ($r.Read()) {
        $o = [ordered]@{}
        for ($i = 0; $i -lt $r.FieldCount; $i++) {
            $v = $r.GetValue($i)
            if ($v -is [DBNull]) { $v = $null } elseif ($v -is [datetime]) { $v = $v.ToString('yyyy-MM-dd') }
            $o[$r.GetName($i)] = $v
        }
        $out.Add([pscustomobject]$o)
    }
    $r.Dispose(); $cmd.Dispose()
    return , $out.ToArray()
}

try {
    $d = [ordered]@{
        meta           = [ordered]@{ base = $Base; baseModifieeLe = (Get-Item -LiteralPath $Base).LastWriteTime.ToString('yyyy-MM-ddTHH:mm'); extraitLe = (Get-Date).ToString('yyyy-MM-ddTHH:mm') }
        groupes        = Lire 'SELECT [OrgClasGrp-Grp] AS id, [Clas-Grp] AS classe, [No-Grp] AS lettre, [DatDéb-Grp] AS debut, [DatFin-Grp] AS fin, [FormOrg-Grp] AS formOrg FROM [T Groupes]'
        organisations  = Lire 'SELECT [NoFormOrg-Org] AS formOrg, [Comment-Org] AS commentaire FROM [T Organisations]'
        classes        = Lire 'SELECT c.[No-Cl] AS id, c.[Lib-Cl] AS libelle, c.[CodeUF-Cl] AS codeUF, b.[Code-BF] AS codeOfficiel, b.[NoAdm-BF] AS adm FROM [T Classes] c LEFT JOIN [T Bibli Form] b ON b.[No-BF] = c.[Form-Cl]'
        cours          = Lire 'SELECT [No-Cours] AS id, [Lib-Cours] AS libelle FROM [T Cours]'
        coursOrganises = Lire 'SELECT [Id-OCGC] AS id, [OrgClasGrp-OCGC] AS groupe, [Cours-OCGC] AS cours, [NbPér-OCGC] AS periodes FROM [T OrgClasGrp Cours]'
        attributions   = Lire 'SELECT [Id_OCGC] AS ocgc, [Id_Prof] AS prof, [DbPérOccup] AS debut, [FinPérOccup] AS fin, [Remplacement] AS remplacement FROM [T Attributions]'
        profs          = Lire 'SELECT [Id_Prof] AS id, [NomProf] AS nom, [PréProf] AS prenom FROM [T Professeurs]'
        inscrits       = Lire 'SELECT [OrgClasGrp] AS groupe, COUNT(*) AS n FROM [T Inscription] WHERE [Date de sortie] IS NULL GROUP BY [OrgClasGrp]'
    }
} finally {
    $conn.Close(); $conn.Dispose()
    [System.Data.OleDb.OleDbConnection]::ReleaseObjectPool(); [GC]::Collect(); [GC]::WaitForPendingFinalizers()
    Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue
}
$json = $d | ConvertTo-Json -Depth 6
[IO.File]::WriteAllText([IO.Path]::GetFullPath($Sortie), $json, (New-Object System.Text.UTF8Encoding $false))
foreach ($k in 'groupes', 'organisations', 'classes', 'cours', 'coursOrganises', 'attributions', 'profs', 'inscrits') { Write-Host ("$k : " + $d[$k].Count) }
Write-Host "Ecrit : $Sortie"
