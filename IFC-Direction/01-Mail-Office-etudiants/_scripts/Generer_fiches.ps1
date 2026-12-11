# Regenere Fiches_comptes_eleves.html a partir de _data\registre_comptes.csv.
# Pas besoin de connexion Office 365.

. (Join-Path $PSScriptRoot "_commun.ps1")

$modele = Get-Content (Join-Path $PSScriptRoot "modeles\modele_fiches.html") -Raw -Encoding UTF8
$page   = Get-Content (Join-Path $PSScriptRoot "modeles\modele_page.html") -Raw -Encoding UTF8
$enc    = { param($t) [System.Net.WebUtility]::HtmlEncode("$t") }

$lignes = LireRegistre | Where-Object { $_.MotDePasse -and $_.Historique -notlike "Desactive*" } | Sort-Object Nom, Prenom
$fiches = foreach ($l in $lignes) {
  $q = "$($l.Prenom) $($l.Nom) $($l.Nom) $($l.Prenom) $($l.Adresse)".ToLower()
  $page.Replace("{{Q}}", (& $enc $q)).Replace("{{PRENOM}}", (& $enc $l.Prenom)).Replace("{{NOM}}", (& $enc $l.Nom)).
        Replace("{{ADRESSE}}", (& $enc $l.Adresse)).Replace("{{MDP}}", (& $enc $l.MotDePasse))
}

$sortie = Join-Path $Publication "Fiches_comptes_eleves.html"
$html = $modele.Replace("<!--FICHES-->", ($fiches -join ""))
# Ancienne version mise de cote lors d'un precedent remplacement : on essaie de la supprimer.
Get-ChildItem $Publication -Filter "~ancien_*.html" -Force -ErrorAction SilentlyContinue |
  ForEach-Object { Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue }

$tmp = Join-Path $Publication "~nouveau_fiches.tmp"
[IO.File]::WriteAllText($tmp, $html, [Text.UTF8Encoding]::new($true))
try {
  if (Test-Path $sortie) {
    # On renomme d'abord l'ancienne version (possible meme si elle est ouverte dans un navigateur),
    # on la cache, et on la supprime au prochain passage.
    $ancien = "~ancien_{0}.html" -f (Get-Date -Format "yyyyMMddHHmmss")
    Rename-Item $sortie $ancien -Force -ErrorAction Stop
    $a = Get-Item (Join-Path $Publication $ancien) -Force -ErrorAction SilentlyContinue
    if ($a) { $a.Attributes = 'Hidden' }
  }
  Rename-Item $tmp "Fiches_comptes_eleves.html" -ErrorAction Stop
  # Copie provisoire d'un passage precedent devenue inutile.
  Remove-Item (Join-Path $Publication "Fiches_comptes_eleves_maj.html") -Force -ErrorAction SilentlyContinue
  "Fiches generees : $(@($lignes).Count) -> $sortie"
} catch {
  # Fichier principal bloque : version a jour publiee sous un autre nom en attendant.
  $maj = Join-Path $Publication "Fiches_comptes_eleves_maj.html"
  Move-Item $tmp $maj -Force -ErrorAction SilentlyContinue
  Write-Warning "Fiches principales bloquees (ouvertes quelque part). Version a jour : $maj"
  Write-Warning "Quand le fichier principal sera ferme partout, relancez : .\Generer_fiches.ps1"
}
