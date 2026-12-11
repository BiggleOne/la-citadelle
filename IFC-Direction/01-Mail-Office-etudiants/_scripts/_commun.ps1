# Fonctions partagees par les scripts du dossier. Ne pas lancer directement.

$Racine    = Split-Path $PSScriptRoot -Parent
$FichierRegistre  = Join-Path $Racine "_data\registre_comptes.csv"
$Nouveaux  = Join-Path $Racine "_data\nouveaux_eleves.csv"
$Journaux  = Join-Path $Racine "_archives\journaux"
$Domaine   = "ifcxl.com"

# Dossier partage avec le secretariat : il ne recoit QUE le fichier HTML des fiches.
# Chemin reseau utilise si le lecteur T: n'est pas visible (PowerShell lance en administrateur).
$Publication = foreach ($base in "T:", "\\xlsvfil01.ixelles.lan\Dept\03_Education_Culture_et_Sport\IP_Ecoles") {
  Resolve-Path "$base\Ecole_IFC\01. Mail *tudiants" -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Path
}
$Publication = @($Publication)[0]
if (!$Publication) { throw "Dossier du secretariat introuvable (T:\Ecole_IFC\01. Mail etudiants). Rien n'a ete genere." }

function Connexion {
  if (-not (Get-MgContext)) {
    Connect-MgGraph -Scopes "User.ReadWrite.All","Directory.ReadWrite.All","User-PasswordProfile.ReadWrite.All" -NoWelcome
  }
  "Connecte en tant que : $((Get-MgContext).Account)"
}

function MotDePasse {
  $c = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"
  "Ifc" + (-join (1..6 | ForEach-Object { $c[(Get-Random -Max $c.Length)] })) + (Get-Random -Min 10 -Max 99) + "!"
}

function SansAccents($s) {
  if (!$s) { return "" }
  ($s.Normalize([Text.NormalizationForm]::FormD) -replace '\p{Mn}','').ToLower()
}

function PremierPrenom($p) { (("$p").Trim() -split '[ ,]')[0] }

# Lit nouveaux_eleves.csv quel que soit le format choisi dans Excel
# (point-virgule, virgule ou tabulation ; UTF-8 ou Windows). Colonnes : Nom, Prenom (ou Prénom).
function LireNouveaux {
  $o = [IO.File]::ReadAllBytes($Nouveaux)
  $txt = if ($o.Length -ge 3 -and $o[0] -eq 0xEF -and $o[1] -eq 0xBB -and $o[2] -eq 0xBF) { [Text.Encoding]::UTF8.GetString($o, 3, $o.Length - 3) }
         elseif ($o.Length -ge 2 -and $o[0] -eq 0xFF -and $o[1] -eq 0xFE) { [Text.Encoding]::Unicode.GetString($o, 2, $o.Length - 2) }
         else { [Text.Encoding]::Default.GetString($o) }
  $lignes = @($txt -split "`r?`n" | Where-Object { $_.Trim() })
  if ($lignes.Count -lt 2) { return @() }
  $sep = if ($lignes[0] -match "`t") { "`t" } elseif ($lignes[0] -match ";") { ";" } else { "," }
  $lignes | Select-Object -Skip 1 | ConvertFrom-Csv -Delimiter $sep -Header Nom, Prenom |
    Where-Object { $_.Nom -and $_.Nom.Trim() }
}

function LireRegistre { @(Import-Csv $FichierRegistre -Delimiter ";" -Encoding UTF8) }

function EcrireRegistre($lignes) {
  $lignes | Sort-Object Nom, Prenom |
    Export-Csv $FichierRegistre -NoTypeInformation -Encoding UTF8 -Delimiter ";"
}

function SkuEtudiant {
  foreach ($r in LireRegistre) {
    $s = Get-MgUserLicenseDetail -UserId $r.Adresse -ErrorAction SilentlyContinue |
      Where-Object SkuPartNumber -eq "STANDARDWOFFPACK_STUDENT"
    if ($s) { return $s.SkuId }
  }
  throw "Licence etudiant introuvable."
}

function Journal($nom, $lignes) {
  if (!(Test-Path $Journaux)) { New-Item -ItemType Directory $Journaux | Out-Null }
  $f = Join-Path $Journaux ("{0}_{1}.csv" -f (Get-Date -Format "yyyy-MM-dd_HHmm"), $nom)
  $lignes | Export-Csv $f -NoTypeInformation -Encoding UTF8 -Delimiter ";"
  "Journal : $f"
}
