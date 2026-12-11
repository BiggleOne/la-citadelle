# Extraction Gips en lecture seule pour l'App IFC -> data\gips_AAAA-AAAA.json
# Lancé par « Mettre à jour les données.bat » (PowerShell 32 bits obligatoire pour le pilote ACE).
# Travaille sur une copie temporaire de la base, supprimée à la fin. Aucune table de personnes n'est lue.
param(
  [string]$Root = (Split-Path -Parent $PSScriptRoot),
  [string]$Base = '',
  [switch]$NoDialog
)
$ErrorActionPreference = 'Stop'
$cfg = Join-Path $Root '_scripts\base.txt'
$last = if (Test-Path $cfg) { (Get-Content $cfg -Raw).Trim() } else { 'W:\ec262027.mdb' }

if (-not $Base) {
  if ($NoDialog) { $Base = $last } else {
    Add-Type -AssemblyName System.Windows.Forms
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.Title = 'Choisir la base Gips de l''année scolaire'
    $dlg.Filter = 'Base Gips (*.mdb;*.accdb)|*.mdb;*.accdb'
    if (Test-Path $last) { $dlg.InitialDirectory = Split-Path $last; $dlg.FileName = Split-Path $last -Leaf }
    elseif (Test-Path 'W:\') { $dlg.InitialDirectory = 'W:\' }
    $owner = New-Object System.Windows.Forms.Form -Property @{TopMost = $true}
    if ($dlg.ShowDialog($owner) -ne 'OK') { Write-Output 'Aucune base choisie. Rien n''a changé.'; exit 2 }
    $Base = $dlg.FileName
  }
}
if (-not (Test-Path -LiteralPath $Base)) { throw "Base introuvable : $Base" }
$m = [regex]::Match([IO.Path]::GetFileNameWithoutExtension($Base), '(?i)ec(\d{2})(20\d{2})')
if (-not $m.Success) { throw "Année scolaire introuvable dans le nom de la base (attendu par ex. ec262027.mdb) : $Base" }
$annee = "20$($m.Groups[1].Value)-$($m.Groups[2].Value)"
$Sortie = Join-Path $Root "data\gips_$annee.json"

$copie = Join-Path $env:TEMP ('appifc_gips_' + [guid]::NewGuid().ToString('N') + '.mdb')
Copy-Item -LiteralPath $Base -Destination $copie
try {
  $c = New-Object System.Data.OleDb.OleDbConnection("Provider=Microsoft.ACE.OLEDB.12.0;Data Source=$copie;Mode=Read")
  $c.Open()
  function Lignes($sql) {
    $a = New-Object System.Data.OleDb.OleDbDataAdapter($sql, $c)
    $t = New-Object System.Data.DataTable
    [void]$a.Fill($t)
    foreach ($r in $t.Rows) {
      $o = [ordered]@{}
      foreach ($col in $t.Columns) {
        $v = $r[$col]
        if ($v -is [DBNull]) { $v = $null }
        elseif ($v -is [datetime]) { $v = $v.ToString('yyyy-MM-dd') }
        $o[$col.ColumnName] = $v
      }
      [pscustomobject]$o
    }
  }
  $d = [ordered]@{
    meta = [ordered]@{ annee = $annee; base = $Base; extraitLe = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss') }
    groupes = @(Lignes 'SELECT [OrgClasGrp-Grp] AS id, [Clas-Grp] AS classe, [No-Grp] AS lettre, [DatDéb-Grp] AS debut, [DatFin-Grp] AS fin, [FormOrg-Grp] AS formOrg FROM [T Groupes]')
    organisations = @(Lignes 'SELECT [NoFormOrg-Org] AS formOrg, [No-Org] AS noOrg, [Form-Org] AS form, [Financ-Org] AS financement, [Pourcent-Org] AS pourcent, [Comment-Org] AS commentaire FROM [T Organisations]')
    classes = @(Lignes 'SELECT [No-Cl] AS id, [Lib-Cl] AS libelle, [PérAn-Cl] AS periodes, [PérAuto-Cl] AS autonomie, [Form-Cl] AS form FROM [T Classes]')
    ues = @(Lignes 'SELECT [No-BF] AS id, [NoAdm-BF] AS adm, [Code-BF] AS code, [Niv-BF] AS niveau FROM [T Bibli Form]')
    niveaux = @(Lignes 'SELECT [No-Niv] AS id, [Lib-Niv] AS libelle, [Cat-Niv] AS cat FROM [TA Niveaux]')
    classesCours = @(Lignes 'SELECT [Clas-CC] AS classe, [Cours-CC] AS cours, [NbPér-CC] AS periodes FROM [T Classes Cours]')
    cours = @(Lignes 'SELECT [No-Cours] AS id, [AbrLib-Cours] AS abrege, [Lib-Cours] AS libelle FROM [T Cours]')
    coursOrganises = @(Lignes 'SELECT [Id-OCGC] AS id, [OrgClasGrp-OCGC] AS groupe, [Cours-OCGC] AS cours, [NbPér-OCGC] AS periodes, [PartAuto-OCGC] AS autonomie, [PartSupp-OCGC] AS supplement, VPSD, VPJJ, VPASD, VPAJJ, VPSSD, VPSJJ, VCESD, VCEJJ FROM [T OrgClasGrp Cours]')
  }
  $c.Close()
  $json = $d | ConvertTo-Json -Depth 5
  [IO.File]::WriteAllText($Sortie, $json, (New-Object Text.UTF8Encoding($false)))
  Set-Content -LiteralPath $cfg -Value $Base -Encoding UTF8
  Write-Output "Gips $annee extrait : $Sortie"
  foreach ($k in 'groupes', 'organisations', 'classes', 'ues', 'niveaux', 'classesCours', 'cours', 'coursOrganises') { Write-Output ("  $k : " + $d[$k].Count) }
}
finally {
  # Libérer la connexion (le pilote ACE garde le fichier ouvert sinon), puis supprimer la copie
  if ($c) { $c.Close(); $c.Dispose() }
  [System.Data.OleDb.OleDbConnection]::ReleaseObjectPool()
  [GC]::Collect(); [GC]::WaitForPendingFinalizers()
  foreach ($essai in 1..10) {
    Remove-Item -LiteralPath $copie -Force -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath ([IO.Path]::ChangeExtension($copie, '.ldb')) -Force -ErrorAction SilentlyContinue
    if (-not (Test-Path -LiteralPath $copie)) { break }
    Start-Sleep -Milliseconds 500
  }
  if (Test-Path -LiteralPath $copie) { Write-Warning "Copie temporaire non supprimée : $copie" } else { Write-Output 'Copie temporaire supprimée.' }
}
