$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$source = Join-Path $root "Plateforme-v2.html"
$previewDir = Join-Path $root "_previews"
$target = Join-Path $previewDir "Plateforme-v2-preview.html"

if (-not (Test-Path -LiteralPath $source)) {
  throw "Fichier source introuvable: $source"
}

if (-not (Test-Path -LiteralPath $previewDir)) {
  New-Item -ItemType Directory -Path $previewDir | Out-Null
}

$html = [System.IO.File]::ReadAllText($source, [System.Text.Encoding]::UTF8)
$marker = '<script type="text/babel" data-presets="react" data-cookieconsent="ignore">'
$index = $html.IndexOf($marker)

if ($index -lt 0) {
  throw "Point d'injection introuvable dans Plateforme-v2.html"
}

$flag = @"
<script>
window.EPEP_PREVIEW_MODE = true;
</script>
"@

$preview = $html.Insert($index, $flag + "`r`n")
[System.IO.File]::WriteAllText($target, $preview, [System.Text.Encoding]::UTF8)

Write-Host "Preview generee: $target"
