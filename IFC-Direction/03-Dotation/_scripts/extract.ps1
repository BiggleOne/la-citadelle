# Extraction Gips -> data\gips_AAAA-AAAA.json (lecture seule, la base n'est jamais modifiee)
param([string]$Root = (Split-Path -Parent $PSScriptRoot), [string]$Base = '', [switch]$NoDialog)
$ErrorActionPreference = 'Stop'
$cfg = Join-Path $Root '_scripts\base.txt'
$last = if (Test-Path $cfg) { (Get-Content $cfg -Raw).Trim() } else { 'W:\ec262027.mdb' }

if (-not $Base) {
  if ($NoDialog) { $Base = $last } else {
    Add-Type -AssemblyName System.Windows.Forms
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.Title = 'Choisir la base Gips de l''annee scolaire'
    $dlg.Filter = 'Base Gips (*.mdb;*.accdb)|*.mdb;*.accdb'
    if (Test-Path $last) { $dlg.InitialDirectory = Split-Path $last; $dlg.FileName = Split-Path $last -Leaf }
    elseif (Test-Path 'W:\') { $dlg.InitialDirectory = 'W:\' }
    $owner = New-Object System.Windows.Forms.Form -Property @{TopMost=$true}
    if ($dlg.ShowDialog($owner) -ne 'OK') { Write-Host 'Aucune base choisie. Rien n''a change.'; exit 2 }
    $Base = $dlg.FileName
  }
}
if (-not (Test-Path $Base)) { throw "Base introuvable : $Base" }

$c = New-Object System.Data.OleDb.OleDbConnection("Provider=Microsoft.ACE.OLEDB.12.0;Data Source=$Base;Mode=Read")
$c.Open()
function Rows($q) { $a = New-Object System.Data.OleDb.OleDbDataAdapter($q, $c); $t = New-Object System.Data.DataTable; [void]$a.Fill($t); ,$t }
$q = @'
SELECT g.[OrgClasGrp-Grp] AS grp, g.[Clas-Grp] AS classe, g.[No-Grp] AS lettre, g.[DatDéb-Grp] AS debut, g.[DatFin-Grp] AS fin,
 cl.[Lib-Cl] AS libCl, b.[Lib-BF] AS libBF, b.[NoAdm-BF] AS adm, b.[Code-BF] AS code, n.[Lib-Niv] AS niv, n.[Cat-Niv] AS cat,
 b.[NbPérBAS-BF] AS bas, b.[NbPérAUT-BF] AS aut, b.[NbPérSTP-BF] AS stp, b.[NbPérSTE-BF] AS ste
FROM (([T Groupes] g LEFT JOIN [T Classes] cl ON g.[Clas-Grp]=cl.[No-Cl])
 LEFT JOIN [T Bibli Form] b ON cl.[Form-Cl]=b.[No-BF])
 LEFT JOIN [TA Niveaux] n ON b.[Niv-BF]=n.[No-Niv]
'@
$t = Rows $q
$secRows = Rows 'SELECT un.[Clas-Un] AS classe, se.[Intit-Sect] AS sect FROM [T Unités] AS un INNER JOIN [T Sections] AS se ON un.[Section-Un]=se.[No-Sect]'
$c.Close()
$sec = @{}
foreach ($r in $secRows) { $k = ([string]$r.classe).Trim(); $l = ([string]$r.sect).Trim() -replace '\s+', ' '; if (-not $sec.ContainsKey($k)) { $sec[$k] = New-Object System.Collections.ArrayList }; if ($l -and -not $sec[$k].Contains($l)) { [void]$sec[$k].Add($l) } }

function S($v) { if ($v -is [DBNull] -or $null -eq $v) { '' } else { ([string]$v).Trim() -replace '\s+', ' ' } }
function N($v) { if ($v -is [DBNull] -or $null -eq $v) { $null } else { [double]$v } }
function Dt($v) { if ($v -is [DBNull] -or $null -eq $v) { '' } else { ([datetime]$v).ToString('yyyy-MM-dd') } }
$ue = foreach ($r in $t) {
  $cat = N $r.cat
  [ordered]@{
    id = S $r.grp; classe = S $r.classe; groupe = S $r.lettre
    intitule = $(if ((S $r.libBF) -ne '') { S $r.libBF } else { S $r.libCl })
    admin = $(if ($r.adm -is [DBNull]) { '' } else { S $r.adm }); code = S $r.code
    niveau = $(if ($cat -eq 2) { 'SS' } elseif ($cat -eq 3) { 'SI' } elseif ($cat -eq 1) { 'SU' } else { '' })
    niveauDetail = S $r.niv
    cours = N $r.bas; autonomie = N $r.aut; encadrement = N $r.stp; stageEtudiant = N $r.ste
    debut = Dt $r.debut; fin = Dt $r.fin
    sections = @($(if ($sec.ContainsKey((S $r.classe))) { $sec[(S $r.classe)] | Sort-Object } else { @() }))
  }
}
$ue = @($ue | Sort-Object { $_.debut }, { $_.id })

$leaf = Split-Path $Base -Leaf
if ($leaf -match '(\d{2})(20\d{2})') { $annee = "20$($Matches[1])-$($Matches[2])" }
else {
  $d = @($ue | ? { $_.debut } | % { [datetime]$_.debut } | Sort-Object)
  if (-not $d) { throw 'Annee scolaire impossible a determiner.' }
  $y = $d[[int]($d.Count/2)]; $y0 = if ($y.Month -ge 8) { $y.Year } else { $y.Year - 1 }; $annee = "$y0-$($y0+1)"
}
$out = [ordered]@{ meta = [ordered]@{ annee = $annee; base = $Base; extraitLe = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss'); nb = $ue.Count }; ue = $ue }
$json = $out | ConvertTo-Json -Depth 5
$dir = Join-Path $Root 'data'; if (-not (Test-Path $dir)) { [void](New-Item -ItemType Directory $dir) }
$dest = Join-Path $dir "gips_$annee.json"; $tmp = "$dest.tmp"
[IO.File]::WriteAllText($tmp, $json, (New-Object Text.UTF8Encoding($false)))
Move-Item $tmp $dest -Force
[IO.File]::WriteAllText($cfg, $Base, (New-Object Text.UTF8Encoding($false)))
Write-Host "Annee $annee : $($ue.Count) groupes extraits depuis $Base"
