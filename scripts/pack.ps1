# Makes what a version publishes, in release\: the installer and the portable zip.
# scripts\build.ps1 -Release calls it. The release workflow calls it by itself, between
# signing the program and signing the installer.
#   -Source  the folder with Pipa.exe
#   -Sums    only writes SHA256SUMS.txt, for files that are already in release\
param([string]$Source = 'Pipa', [switch]$Sums)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
Set-Location $root
$files = 'Pipa-Setup.exe', 'Pipa-windows-x64.zip'

if (-not $Sums) {
  $Source = (Resolve-Path $Source).Path
  $package = Join-Path $env:TEMP 'pipa-build\package'
  if (Test-Path $package) { Remove-Item $package -Recurse -Force -Confirm:$false }
  New-Item -ItemType Directory "$package\data" | Out-Null
  Copy-Item $Source "$package\Pipa" -Recurse
  Copy-Item LICENSE $package
  Set-Content "$package\data\README.txt" 'The history, rules and permissions of the TVs are kept here. Do not share this folder.' -Encoding utf8
  New-Item -ItemType Directory -Force release | Out-Null
  Compress-Archive "$package\*" release\Pipa-windows-x64.zip -Force

  $version = (Get-Content apps\desktop\package.json -Raw | ConvertFrom-Json).version
  & node_modules\innosetup\bin\ISCC.exe /Q "/DVersion=$version" "/DSource=$Source" "/O$root\release" apps\desktop\installer\pipa.iss
  if ($LASTEXITCODE -ne 0) { throw 'The installer was not made.' }
}

$files | ForEach-Object { "$((Get-FileHash "release\$_" -Algorithm SHA256).Hash.ToLower())  $_" } | Set-Content release\SHA256SUMS.txt -Encoding ascii
$files | ForEach-Object { "Done: release\$_" }
