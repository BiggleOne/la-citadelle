# Cree un compte pour chaque eleve de _data\nouveaux_eleves.csv (colonnes Nom;Prenom).
# Adresse : prenom.nom@ifcxl.com (premier prenom, sans accents ni espaces). Chiffre ajoute si deja prise.
# Mot de passe aleatoire, sans changement obligatoire. Licence etudiant. Pays BE.
# A la fin : registre mis a jour, liste videe, fiches HTML regenerees.

. (Join-Path $PSScriptRoot "_commun.ps1")
Connexion

$liste = @(LireNouveaux)
if (!$liste.Count) { "Aucun eleve dans $Nouveaux"; return }
"Eleves a creer : $($liste.Count)"
$liste | Format-Table Nom, Prenom -AutoSize
if ((Read-Host "Tapez OUI pour creer ces comptes") -ne "OUI") { "Annule"; return }

$sku = SkuEtudiant
$reg = [Collections.ArrayList]@(LireRegistre)
$prises = @{}; $reg | ForEach-Object { $prises[$_.Adresse.ToLower()] = 1 }

$journal = foreach ($e in $liste) {
  $nom = $e.Nom.Trim(); $prenom = PremierPrenom $e.Prenom
  $p = (SansAccents $prenom) -replace '[^a-z-]',''
  $n = (SansAccents $nom) -replace '[^a-z-]',''
  $base = if ($p) { "$p.$n" } else { $n }
  $upn = "$base@$Domaine"; $k = 2
  while ($prises[$upn] -or (Get-MgUser -UserId $upn -ErrorAction SilentlyContinue)) { $upn = "$base$k@$Domaine"; $k++ }
  $prises[$upn] = 1
  $mdp = MotDePasse
  $aff = if ($prenom) { "$prenom $nom" } else { $nom }
  try {
    $param = @{ UserPrincipalName=$upn; DisplayName=$aff; Surname=$nom; MailNickname=($upn -split '@')[0]
                AccountEnabled=$true; UsageLocation="BE"
                PasswordProfile=@{ Password=$mdp; ForceChangePasswordNextSignIn=$false } }
    if ($prenom) { $param.GivenName = $prenom }
    New-MgUser @param -ErrorAction Stop | Out-Null
    Set-MgUserLicense -UserId $upn -AddLicenses @(@{ SkuId = $sku }) -RemoveLicenses @() -ErrorAction Stop | Out-Null
    [void]$reg.Add([pscustomobject]@{ Nom=$nom; Prenom=$prenom; Adresse=$upn; MotDePasse=$mdp
                                           Historique="Cree le $(Get-Date -Format dd/MM/yyyy)" })
    $r = "Cree"
  } catch { $r = "ERREUR : $($_.Exception.Message)" }
  [pscustomobject]@{ Nom=$nom; Prenom=$prenom; Adresse=$upn; Resultat=$r }
}

EcrireRegistre $reg
$journal | Format-Table -AutoSize
Journal "creation" $journal
$restants = @($liste | Where-Object { $x = $_; -not ($journal | Where-Object { $_.Nom -eq $x.Nom.Trim() -and $_.Resultat -eq "Cree" }) })
if ($restants.Count) { $restants | Export-Csv $Nouveaux -NoTypeInformation -Encoding UTF8 -Delimiter ";"; "Les eleves en erreur restent dans la liste." }
else { Set-Content $Nouveaux "Nom;Prenom" -Encoding UTF8 }
& (Join-Path $PSScriptRoot "Generer_fiches.ps1")
