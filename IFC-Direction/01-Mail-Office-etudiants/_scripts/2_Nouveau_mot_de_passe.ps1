# Donne un nouveau mot de passe aleatoire a un ou plusieurs eleves (sans changement obligatoire).
# Exemple : .\2_Nouveau_mot_de_passe.ps1 -Adresses "salwa.abdallah@ifcxl.com","toti.aboubacar@ifcxl.com"

param([Parameter(Mandatory)][string[]]$Adresses)
. (Join-Path $PSScriptRoot "_commun.ps1")
Connexion

$reg = [Collections.ArrayList]@(LireRegistre)
$journal = foreach ($a in $Adresses) {
  $a = $a.Trim(); $mdp = MotDePasse
  try {
    $u = Get-MgUser -UserId $a -Property UserPrincipalName,GivenName,Surname,DisplayName -ErrorAction Stop
    Update-MgUser -UserId $a -PasswordProfile @{ Password=$mdp; ForceChangePasswordNextSignIn=$false } -ErrorAction Stop
    $l = $reg | Where-Object { $_.Adresse -eq $u.UserPrincipalName } | Select-Object -First 1
    $h = "Mot de passe reinitialise le $(Get-Date -Format dd/MM/yyyy)"
    if ($l) { $l.MotDePasse = $mdp; $l.Historique = $h }
    else { [void]$reg.Add([pscustomobject]@{ Nom=$(if ($u.Surname) { $u.Surname } else { $u.DisplayName })
             Prenom=$u.GivenName; Adresse=$u.UserPrincipalName; MotDePasse=$mdp; Historique=$h }) }
    $r = "OK"
  } catch { $r = "ERREUR : $($_.Exception.Message)" }
  [pscustomobject]@{ Adresse=$a; Resultat=$r }
}
EcrireRegistre $reg
$journal | Format-Table -AutoSize
Journal "mot_de_passe" $journal
& (Join-Path $PSScriptRoot "Generer_fiches.ps1")
