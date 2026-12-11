param([switch]$Configurer)

$ErrorActionPreference = 'Stop'
$DossierDonnees = Split-Path -Parent $PSScriptRoot
$DossierGips = Join-Path $DossierDonnees 'GIPS'
$Configuration = Join-Path $DossierGips 'source.json'
$Organisation = Join-Path $DossierGips 'actif.js'
$VerrouGips = [IO.File]::Open((Join-Path $DossierGips 'actualisation.lock'), 'OpenOrCreate', 'Write', 'None')
try {
    if ($Configurer) {
        $SourceGips = (Read-Host 'Chemin de la nouvelle base GIPS MDB').Trim().Trim('"')
        $AnneeGips = (Read-Host 'Annee scolaire (AAAA-AAAA)').Trim()
    } else {
        $Source = Get-Content -LiteralPath $Configuration -Raw -Encoding UTF8 | ConvertFrom-Json
        $SourceGips = [string]$Source.base
        $AnneeGips = [string]$Source.annee
    }
    $VerifAnnee = [regex]::Match($AnneeGips,'^(20\d{2})-(20\d{2})$')
    if (!$VerifAnnee.Success -or [int]$VerifAnnee.Groups[2].Value -ne ([int]$VerifAnnee.Groups[1].Value+1)) {
        throw 'Annee scolaire invalide.'
    }
    if (!(Test-Path -LiteralPath $SourceGips -PathType Leaf) -or [IO.Path]::GetExtension($SourceGips) -ne '.mdb') {
        throw 'Base MDB introuvable. Ouvre Changer la base GIPS si la source a change.'
    }
    $Librairies = Join-Path $DossierDonnees 'outils\gips'
    $ClasspathGips = (Get-ChildItem -LiteralPath $Librairies -File -Filter '*.jar' | Select-Object -ExpandProperty FullName) -join ';'
    if (!$ClasspathGips) { throw 'Les bibliotheques GIPS sont introuvables.' }
    # Prerequis : Java 8 (le moteur Nashorn n'existe plus a partir de Java 15) et Python 3.
    if (!(Get-Command java -ErrorAction SilentlyContinue)) { throw 'Java 8 est introuvable sur ce poste.' }
    $VersionJava = (& cmd /c 'java -version 2>&1' | Select-Object -First 1)
    if ($VersionJava -notmatch '"1\.8\.') { throw ('Java 8 est requis. Version trouvee : ' + $VersionJava) }
    # Python : le raccourci du Microsoft Store (WindowsApps) ne lance rien ; on prend une vraie installation (gestionnaire Python ou python.org).
    $Python = @((Join-Path $env:LOCALAPPDATA 'Python\bin\python.exe'), (Get-Command python -All -ErrorAction SilentlyContinue | ForEach-Object Source)) |
        Where-Object { $_ -and $_ -notlike '*\WindowsApps\*' -and (Test-Path $_) } | Select-Object -First 1
    if (!$Python) { throw 'Python 3 est introuvable sur ce poste.' }
    $Espace = Join-Path $env:LOCALAPPDATA 'IFC-Evaluations\imports-gips'
    New-Item -Path $Espace -ItemType Directory -Force | Out-Null
    $Identifiant = $AnneeGips + '-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff')
    $Extrait = Join-Path $Espace ('IFC-GIPS-' + $Identifiant + '.json')
    $Contacts = Join-Path $Espace ('IFC-CONTACTS-ENSEIGNANTS-GIPS-' + $Identifiant + '.json')
    $Catalogue = Join-Path $Espace ('IFC-CATALOGUE-' + $Identifiant + '.js')
    # Une seule machine Java enchaine les trois lectures (organisation, contacts, catalogue).
    $ArgumentsGips = @($SourceGips, $AnneeGips, $Extrait, $Contacts, $Catalogue)
    & java '-Dfile.encoding=UTF-8' -cp $ClasspathGips jdk.nashorn.tools.Shell (Join-Path $PSScriptRoot 'lire-gips.js') -- @ArgumentsGips
    if ($LASTEXITCODE -ne 0) { throw 'Echec de la lecture GIPS.' }
    & $Python (Join-Path $PSScriptRoot 'preparer_organisation_gips.py') $Extrait $Contacts $Catalogue $Organisation
    if ($LASTEXITCODE -ne 0) { throw 'Preparation interrompue.' }
    if ($Configurer) {
        $Parametres = @{base=$SourceGips;annee=$AnneeGips} | ConvertTo-Json
        $Temporaire = Join-Path $DossierGips ('source-' + $Identifiant + '.tmp')
        [IO.File]::WriteAllText($Temporaire, $Parametres, [Text.UTF8Encoding]::new($false))
        if (Test-Path -LiteralPath $Configuration -PathType Leaf) {
            $Racine = Split-Path -Parent $DossierDonnees
            $Archive = Join-Path $Racine ('_archives\' + (Get-Date -Format 'yyyy-MM-dd') + '_source-gips-' + $Identifiant)
            New-Item -Path $Archive -ItemType Directory | Out-Null
            [IO.File]::WriteAllText((Join-Path $Archive 'LISEZ-MOI.md'), '# Ancienne source GIPS. La source active est dans Donnees/GIPS/source.json.')
            [IO.File]::Replace($Temporaire, $Configuration, (Join-Path $Archive 'source.json'))
        } else {
            [IO.File]::Move($Temporaire, $Configuration)
        }
    }
    Write-Host 'GIPS actualise.'
} finally {
    # Les extraits intermediaires contiennent des donnees nominatives : seul actif.js est garde.
    foreach ($Intermediaire in @($Extrait, $Contacts, $Catalogue)) {
        if ($Intermediaire -and (Test-Path -LiteralPath $Intermediaire -PathType Leaf)) {
            Remove-Item -LiteralPath $Intermediaire -Force
        }
    }
    $VerrouGips.Dispose()
}

