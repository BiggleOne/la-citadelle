# Sauvegarde des travaux vers GitHub (depot prive BiggleOne/la-citadelle)
#
#   .\sauvegarder.ps1 -Essai               -> montre ce qui partirait, ne copie et n'envoie rien
#   .\sauvegarder.ps1 -Message "Horaire : export PDF profs"
#
# Etapes : copie miroir de chaque ligne de projets.txt vers depot\ (robocopy, avec exclusions),
# controles (taille, fichiers interdits), puis git add / commit / push.
# Fichier volontairement en ASCII (PowerShell 5.1 lit mal l'UTF-8 sans BOM).

param(
    [switch]$Essai,
    [string]$Message = ''
)

$ErrorActionPreference = 'Stop'
$ici     = $PSScriptRoot
$depot   = Join-Path $ici 'depot'
$journal = Join-Path $ici 'journal'
$env:PATH = (Join-Path $env:USERPROFILE 'Citadelle\Travaux\outils-git\PortableGit\cmd') + ';' + $env:PATH
$env:GCM_INTERACTIVE = 'auto'   # permet la fenetre de connexion GitHub si elle est necessaire

# Principe : GitHub garde ce qui permet de tout reinstaller (code, scripts, configs, design, docs).
# Jamais de donnees nominatives (eleves, profs, RH), d'exports recalculables ni de fichiers jetables :
# ils restent sur T: / W:. Meme liste en double barriere dans depot\.gitignore.
$exclDossiers = @(
    '_archives', 'node_modules', '__pycache__', '.git',
    'bases', 'archives',                        # exports GIPS par annee (Donnees\data\bases, \archives)
    'sauvegardes',                              # sauvegardes automatiques de l'horaire
    'output', '.playwright-cli', 'previews'     # artefacts de tests et d'apercus
)
$exclFichiers = @(
    'registre_comptes.csv', '.credentials.json', '*.pyc', '~$*', 'Thumbs.db', 'desktop.ini',
    # Exports GIPS et listes nominatives (recalculables depuis W:)
    'ec??????.js', 'actif.js', 'data.js', 'eleves.js', 'etudiants.js', 'Etudiants_*.xls*', 'nouveaux_eleves.csv',
    # Donnees vivantes (absences nominatives, cle de publication WordPress)
    'donnees.js', 'horaire_donnees.js', 'suivi.json',
    # Documents nominatifs
    'Auxi - Bases m*thodologiques - Motivation*.docx',
    'Fonctions des cours IFC d*id*ratas.xlsx',
    'Liste *l*ves*.txt', 'horaire*Aland*.xls*',
    # Exports avec noms de profs ou d'eleves, recalculables (GIPS, Horaire, CET, tests, audit)
    'UE_IFC_*.xlsx', 'ue-calendrier.xlsx', 'controle-sorties.xlsx', 'excel_ue.json',
    'gips_cet.json', 'analyse_cet.json', 'CET 20??-20??.html', 'R*capitulatif CET par UE*.html', '*preuves int*gr*es*professeurs.html',
    'Points et CET par section *.xlsx', 'CET - Remise des notes - EI.html',
    'donnees-enseignants.json', 'donnees-public.json', 'donnees-20??-20??.json', 'rapport-import.md',
    'parcours-*.json', 'ecrans-*.json',
    # Jetables / reconstructibles (construire_extension.py, construire_zip.py)
    '*.lock', '*.tmp', '*.zip'
)
$limite       = 90MB                                            # GitHub refuse au-dela de 100 Mo

# Vrai si l'element du depot tombe sous une exclusion (lui-meme ou un de ses dossiers parents)
function Test-Exclu([string]$chemin, [bool]$estDossier) {
    $rel  = $chemin.Substring($depot.Length).TrimStart('\')
    $segs = @($rel -split '\\')
    $nbDossiers = if ($estDossier) { $segs.Count } else { $segs.Count - 1 }
    for ($i = 0; $i -lt $nbDossiers; $i++) { if ($exclDossiers -contains $segs[$i]) { return $true } }
    if (-not $estDossier) { foreach ($p in $exclFichiers) { if ($segs[-1] -like $p) { return $true } } }
    return $false
}
function Get-ContenuDepot {
    Get-ChildItem -LiteralPath $depot -Force | Where-Object Name -ne '.git' |
        ForEach-Object { $_; if ($_.PSIsContainer) { Get-ChildItem -LiteralPath $_.FullName -Recurse -Force } }
}

if (-not (Test-Path (Join-Path $depot '.git'))) { throw "Depot introuvable : $depot" }
New-Item -ItemType Directory -Force $journal | Out-Null

$lignes = Get-Content (Join-Path $ici 'projets.txt') -Encoding UTF8 |
    Where-Object { $_.Trim() -and -not $_.Trim().StartsWith('#') }

$bilan = New-Object System.Collections.Generic.List[object]
$trop  = New-Object System.Collections.Generic.List[string]

foreach ($l in $lignes) {
    $parts = $l -split '\|', 2
    $src = [Environment]::ExpandEnvironmentVariables($parts[0].Trim())
    $dst = $parts[1].Trim()
    $cible = Join-Path $depot ($dst -replace '/', '\')

    if (-not (Test-Path -LiteralPath $src)) {
        $bilan.Add([pscustomobject]@{ Dossier = $dst; Source = $src; Etat = 'SOURCE ABSENTE'; Ajouts = 0; Mo = 0; Retraits = 0 })
        continue
    }

    $item = Get-Item -LiteralPath $src
    $log  = Join-Path $journal (($dst -replace '[\\/]', '_') + '_' + $item.Name + '.log')
    $opts = @('/NJH', '/NJS', '/NDL', '/NP', '/BYTES', '/FP', '/R:1', '/W:1', "/UNILOG:$log")
    if ($Essai) { $opts += '/L' }

    if ($item.PSIsContainer) {
        $rargs = @($src, $cible, '/MIR', '/XD') + $exclDossiers + @('/XF') + $exclFichiers + $opts
    } else {
        $rargs = @($item.DirectoryName, $cible, $item.Name) + $opts
    }
    & robocopy @rargs | Out-Null
    $code = $LASTEXITCODE

    $ajouts = 0; $octets = 0; $retraits = 0
    foreach ($ligne in (Get-Content $log -Encoding Unicode)) {
        if ($ligne -match '^\s*(.*?)\s+(\d+)\s+([A-Za-z]:\\.+)$') {
            if ($Matches[1] -match 'EXTRA') { $retraits++ }
            else {
                $ajouts++; $octets += [int64]$Matches[2]
                if ([int64]$Matches[2] -gt $limite) { $trop.Add($Matches[3]) }
            }
        }
    }
    $etat = if ($code -ge 8) { "ERREUR robocopy $code" } else { 'ok' }
    $bilan.Add([pscustomobject]@{ Dossier = $dst; Source = $src; Etat = $etat; Ajouts = $ajouts; Mo = [math]::Round($octets / 1MB, 1); Retraits = $retraits })
}

# robocopy /MIR ne retire pas du depot un fichier exclu qui y est deja : on le fait ici.
# Ne touche que la copie dans depot\, jamais les sources sur T: / E:.
$contenu = @(Get-ContenuDepot)
$exclus  = @($contenu | Where-Object { Test-Exclu $_.FullName $_.PSIsContainer })
$racines = @($exclus | Where-Object {
    $parent = Split-Path $_.FullName -Parent
    -not ($parent.Length -gt $depot.Length -and (Test-Exclu $parent $true))
})
$fichiersExclus = @($exclus | Where-Object { -not $_.PSIsContainer })
$fichiersGardes = @($contenu | Where-Object { -not $_.PSIsContainer -and -not (Test-Exclu $_.FullName $false) })
$listeExclus = Join-Path $journal 'exclusions.txt'
$racines | ForEach-Object {
    $rel = $_.FullName.Substring($depot.Length + 1)
    if ($_.PSIsContainer) {
        $n = @(Get-ChildItem -LiteralPath $_.FullName -Recurse -File -Force)
        "{0,8:N1} Mo  {1,5} fich.  {2}\" -f (($n | Measure-Object Length -Sum).Sum / 1MB), $n.Count, $rel
    } else {
        "{0,8:N1} Mo      1 fich.  {1}" -f ($_.Length / 1MB), $rel
    }
} | Set-Content $listeExclus -Encoding UTF8
if ($fichiersExclus.Count) {
    "EXCLUSIONS : {0} fichiers ({1:N1} Mo) presents dans le depot et exclus desormais. Detail : {2}" -f `
        $fichiersExclus.Count, (($fichiersExclus | Measure-Object Length -Sum).Sum / 1MB), $listeExclus
    if (-not $Essai) { $racines | Sort-Object { $_.FullName.Length } -Descending | ForEach-Object { Remove-Item -LiteralPath $_.FullName -Recurse -Force } }
}
"TAILLE du depot apres exclusions : {0} fichiers, {1:N1} Mo" -f $fichiersGardes.Count, (($fichiersGardes | Measure-Object Length -Sum).Sum / 1MB)

# Regroupe le bilan par dossier du depot (plusieurs fichiers seuls vont dans le meme dossier)
$resume = $bilan | Group-Object Dossier | ForEach-Object {
    [pscustomobject]@{
        Dossier  = $_.Name
        Etat     = (($_.Group.Etat | Sort-Object -Unique) -join ', ')
        Ajouts   = ($_.Group | Measure-Object Ajouts -Sum).Sum
        Mo       = [math]::Round(($_.Group | Measure-Object Mo -Sum).Sum, 1)
        Retraits = ($_.Group | Measure-Object Retraits -Sum).Sum
    }
}
$resume | Format-Table -AutoSize | Out-String -Width 200 | Write-Output
"TOTAL : {0} fichiers nouveaux ou modifies, {1:N1} Mo, {2} retraits" -f `
    ($resume | Measure-Object Ajouts -Sum).Sum, ($resume | Measure-Object Mo -Sum).Sum, ($resume | Measure-Object Retraits -Sum).Sum

$absents = $bilan | Where-Object Etat -eq 'SOURCE ABSENTE'
foreach ($a in $absents) { "ATTENTION source absente (disque non branche ?) : $($a.Source)" }
$erreurs = $bilan | Where-Object Etat -like 'ERREUR*'
foreach ($e in $erreurs) { "ERREUR copie : $($e.Source) ($($e.Etat))" }
foreach ($t in $trop) { "TROP GROS (> 90 Mo, refuse par GitHub) : $t" }

# Beaucoup de fichiers retires d'un coup : dossier vide par erreur, ou reorganisation ?
foreach ($r in ($resume | Where-Object Retraits -ge 20)) { "VERIFIER : $($r.Retraits) fichiers retires dans $($r.Dossier)" }

# Dossiers du depot qui ne correspondent plus a aucune ligne de projets.txt
# (projet renomme, regroupe ou supprime : la derniere copie reste en ligne)
$cibles = $bilan | ForEach-Object { $_.Dossier.TrimEnd('/') }
$orphelins = Get-ChildItem $depot -Directory | Where-Object Name -ne '.git' | ForEach-Object {
    $_; Get-ChildItem $_.FullName -Directory
} | ForEach-Object {
    $rel = $_.FullName.Substring($depot.Length + 1).Replace('\', '/')
    $lie = $cibles | Where-Object { $_ -eq $rel -or $_.StartsWith("$rel/") -or $rel.StartsWith("$_/") }
    if (-not $lie) { $rel }
}
foreach ($o in $orphelins) { "ORPHELIN (plus dans projets.txt, copie figee en ligne) : $o" }

$global:LASTEXITCODE = 0   # robocopy renvoie 1 quand il copie : ce n'est pas une erreur
if ($Essai) { "ESSAI : rien n'a ete copie ni envoye."; return }

# Controles avant envoi
if ($erreurs) { throw 'Copie incomplete : rien n est envoye.' }
$gros = Get-ChildItem $depot -Recurse -File -Force | Where-Object { $_.FullName -notmatch '\\\.git\\' -and $_.Length -gt $limite }
if ($gros) { $gros | ForEach-Object { "TROP GROS : $($_.FullName)" }; throw 'Fichier trop gros dans le depot : rien n est envoye.' }
# Aucun fichier exclu (donnees nominatives, cle, export, jetable) ne doit rester au moment du git add
$mauvais = @(Get-ContenuDepot | Where-Object { -not $_.PSIsContainer -and (Test-Exclu $_.FullName $false) })
if ($mauvais) { $mauvais | ForEach-Object { "INTERDIT : $($_.FullName)" }; throw 'Fichier interdit dans le depot : rien n est envoye.' }

# Git
git -C $depot add -A
$changes = git -C $depot status --porcelain
if (-not $changes) { 'Rien de nouveau depuis la derniere sauvegarde.'; return }

$touches = $changes | ForEach-Object { ($_.Substring(3).Trim('"') -split '/')[0..1] -join '/' } | Sort-Object -Unique
if (-not $Message) { $Message = 'Sauvegarde du ' + (Get-Date -Format 'dd/MM/yyyy HH:mm') }
$corps = "Dossiers touches :`n" + (($touches | ForEach-Object { "- $_" }) -join "`n")
git -C $depot commit -q -m $Message -m $corps
if ($LASTEXITCODE -ne 0) { throw 'Echec du commit.' }
# Le proxy de la commune (XLFIRE) coupe parfois un envoi : 3 essais.
# Il refuse aussi les tres gros envois (erreur 502 vers 400 Mo d'un coup) : pour un gros ajout,
# envoyer en plusieurs fois (premier envoi du 10/12/2026 fait en lots de 40 Mo).
$ok = $false
for ($n = 1; $n -le 3 -and -not $ok; $n++) {
    git -C $depot push -u origin main
    $ok = ($LASTEXITCODE -eq 0)
    if (-not $ok -and $n -lt 3) { "Envoi interrompu, nouvel essai dans 10 s ($n/3)"; Start-Sleep 10 }
}
if (-not $ok) { throw 'Echec de l envoi vers GitHub (la copie locale est faite, relancer SAUVEGARDE plus tard).' }
"ENVOYE : $(@($changes).Count) changements. Dossiers : $($touches -join ', ')"
