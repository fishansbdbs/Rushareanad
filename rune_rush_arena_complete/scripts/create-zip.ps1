$ErrorActionPreference = "Stop"

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$workspaceRoot = Split-Path $projectRoot -Parent
$zipPath = Join-Path $workspaceRoot "rune_rush_arena_complete.zip"
$tempRoot = Join-Path ([System.IO.Path]::GetTempPath()) "rune-rush-arena-package"
$tempRootFull = [System.IO.Path]::GetFullPath($tempRoot)
$tempBaseFull = [System.IO.Path]::GetFullPath([System.IO.Path]::GetTempPath())

if (-not $tempRootFull.StartsWith($tempBaseFull, [System.StringComparison]::OrdinalIgnoreCase)) {
  throw "Refusing to delete a temp path outside the system temp directory: $tempRootFull"
}

if (Test-Path -LiteralPath $tempRootFull) {
  Remove-Item -LiteralPath $tempRootFull -Recurse -Force
}

$target = Join-Path $tempRootFull "rune-rush-arena"
New-Item -ItemType Directory -Force -Path $target | Out-Null

$excludeNames = @(
  "node_modules",
  "dist",
  ".git",
  ".vite",
  "coverage",
  "rune_rush_arena_complete.zip"
)

$projectRootFull = [System.IO.Path]::GetFullPath($projectRoot)
$projectRootPrefix = $projectRootFull.TrimEnd('\', '/') + [System.IO.Path]::DirectorySeparatorChar

Get-ChildItem -LiteralPath $projectRoot -Force -Recurse -File | Where-Object {
  $fullName = [System.IO.Path]::GetFullPath($_.FullName)
  $relative = $fullName.Substring($projectRootPrefix.Length)
  $parts = $relative -split '[\\/]'
  -not ($parts | Where-Object { $excludeNames -contains $_ })
} | ForEach-Object {
  $fullName = [System.IO.Path]::GetFullPath($_.FullName)
  $relative = $fullName.Substring($projectRootPrefix.Length)
  $destination = Join-Path $target $relative
  $destinationDirectory = Split-Path $destination -Parent
  New-Item -ItemType Directory -Force -Path $destinationDirectory | Out-Null
  Copy-Item -LiteralPath $_.FullName -Destination $destination -Force
}

if (Test-Path -LiteralPath $zipPath) {
  Remove-Item -LiteralPath $zipPath -Force
}

Compress-Archive -Path (Join-Path $target "*") -DestinationPath $zipPath -Force
Write-Host "Created $zipPath"
