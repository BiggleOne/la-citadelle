# Desactive le compte d'un ou plusieurs eleves (ne supprime rien, reversible).
# Exemple : .\3_Desactiver_eleve.ps1 -Adresses "salwa.abdallah@ifcxl.com"
# Pour reactiver : Update-MgUser -UserId "adresse" -AccountEnabled:$true

param([Parameter(Mandatory)][string[]]$Adresses)
. (Join-Path $PSScriptRoot "_commun.ps1")
Connexion

$Adresses | ForEach-Object { "  $_" }
if ((Read-Host "Tapez OUI pour desactiver ces comptes") -ne "OUI") { "Annule"; return }

$reg = [Collections.ArrayList]@(LireRegistre)
$journal = foreach ($a in $Adresses) {
  $a = $a.Trim()
  try {
    Update-MgUser -UserId $a -AccountEnabled:$false -ErrorAction Stop
    $reg | Where-Object { $_.Adresse -eq $a } | ForEach-Object { $_.Historique = "Desactive le $(Get-Date -Format dd/MM/yyyy)" }
    $r = "Desactive"
  } catch { $r = "ERREUR : $($_.Exception.Message)" }
  [pscustomobject]@{ Adresse=$a; Resultat=$r }
}
EcrireRegistre $reg
$journal | Format-Table -AutoSize
Journal "desactivation" $journal
& (Join-Path $PSScriptRoot "Generer_fiches.ps1")
