$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$releaseRoot = Join-Path $repoRoot 'src-tauri/target/release'
$bundleRoot = Join-Path $releaseRoot 'bundle'
$downloadRoot = Join-Path $repoRoot 'download'

if (-not (Test-Path $releaseRoot)) {
    throw "Release output not found: $releaseRoot"
}

New-Item -ItemType Directory -Path $downloadRoot -Force | Out-Null

Get-ChildItem -Path $downloadRoot -File | Remove-Item -Force

$patterns = @('*.exe', '*.msi', '*.zip', '*.msix', '*.appimage', '*.deb', '*.rpm', '*.dmg')
$artifacts = @()

foreach ($pattern in $patterns) {
    $artifacts += Get-ChildItem -Path $bundleRoot -Filter $pattern -Recurse -File -ErrorAction SilentlyContinue
}

if (Test-Path (Join-Path $releaseRoot 'sitzplan-app.exe')) {
    $artifacts += Get-Item (Join-Path $releaseRoot 'sitzplan-app.exe')
}

$artifacts = $artifacts | Sort-Object FullName -Unique

if (-not $artifacts) {
    throw 'No distributable artifacts found in src-tauri/target/release or bundle output.'
}

foreach ($artifact in $artifacts) {
    Copy-Item -Path $artifact.FullName -Destination (Join-Path $downloadRoot $artifact.Name) -Force
}

Write-Host "Exported $($artifacts.Count) artifact(s) to $downloadRoot"
