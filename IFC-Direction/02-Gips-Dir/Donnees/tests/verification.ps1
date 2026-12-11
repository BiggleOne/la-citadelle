param([Parameter(Mandatory=$true)][string]$Root)
$ErrorActionPreference='Stop'
$target=Join-Path $Root 'Donnees\data\data.js'
$statusPath=Join-Path $Root 'Donnees\data\status.js'
$statusBytes=[IO.File]::ReadAllBytes($statusPath)
$before=(Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash
try {
    & "$env:windir\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Root 'Donnees\scripts\extract.ps1') -Source (Join-Path $Root 'Donnees\tests\source_inexistante.mdb')
    if($LASTEXITCODE -ne 1){throw 'Code erreur inattendu'}
    if((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -ne $before){throw 'Donnees modifiees apres echec'}
    if([IO.File]::ReadAllText($statusPath) -notmatch '"state":"error"'){throw 'Etat erreur absent'}
    Write-Output 'OK : echec signale, photographie precedente inchangee.'
} finally { [IO.File]::WriteAllBytes($statusPath,$statusBytes) }
$lock=[IO.File]::Open((Join-Path $Root 'Donnees\data\actualisation.lock'),'OpenOrCreate','ReadWrite','None')
try {
    & "$env:windir\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Root 'Donnees\scripts\extract.ps1')
    if($LASTEXITCODE -ne 2){throw 'Verrou simultane non respecte'}
    if((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -ne $before){throw 'Photographie modifiee malgre verrou'}
    if([Convert]::ToBase64String([IO.File]::ReadAllBytes($statusPath)) -ne [Convert]::ToBase64String($statusBytes)){throw 'Statut modifie malgre verrou'}
    Write-Output 'OK : actualisation simultanee refusee sans modifier les fichiers.'
} finally { $lock.Dispose() }
$remaining=@(Get-ChildItem -LiteralPath (Join-Path $Root 'Donnees\data') -File | Where-Object Name -Match '^_(travail|publication)_')
if($remaining.Count){throw 'Fichiers temporaires encore presents'}
Write-Output 'OK : aucune copie temporaire restante.'
