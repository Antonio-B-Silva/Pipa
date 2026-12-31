# Builds the Pipa\ folder, with Pipa.exe ready to open.
#   npm run build               or: powershell -ExecutionPolicy Bypass -File scripts\build.ps1
#   -Test     checks and tests everything first
#   -Release  also makes what a version publishes, in release\: the installer and the zip
param([switch]$Test, [switch]$Release)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
Set-Location $root
$env:Path = "$env:Path;$env:USERPROFILE\.blood\bin;C:\Program Files\LLVM\bin"
function Invoke-Step([scriptblock]$step) { & $step; if ($LASTEXITCODE -ne 0) { throw "Failed: $step" } }

if (-not (Test-Path node_modules)) { Invoke-Step { npm ci } }
if ($Test) {
  Invoke-Step { npm run check }
  Invoke-Step { npm test }
}

# Blood's linker fails when the output path is long: build in a short one and copy.
$short = Join-Path $env:TEMP 'pipa-build'
New-Item -ItemType Directory -Force $short | Out-Null
Invoke-Step { blood build engine.main -o (Join-Path $short 'Engine.exe') --release }
# "npm run dev" uses the Engine.exe at the root.
Copy-Item (Join-Path $short 'Engine.exe') Engine.exe -Force
Invoke-Step { npm run build -w '@pipa/desktop' }
Invoke-Step { node apps\desktop\scripts\package.mjs $short $short }
$made = Join-Path $short 'Pipa-win32-x64'

if ($Release) {
  $package = Join-Path $short 'package'
  if (Test-Path $package) { Remove-Item $package -Recurse -Force -Confirm:$false }
  New-Item -ItemType Directory "$package\data" | Out-Null
  Copy-Item $made "$package\Pipa" -Recurse
  Copy-Item LICENSE $package
  Set-Content "$package\data\README.txt" 'The history, rules and permissions of the TVs are kept here. Do not share this folder.' -Encoding utf8
  New-Item -ItemType Directory -Force release | Out-Null
  Compress-Archive "$package\*" release\Pipa-windows-x64.zip -Force
  $version = (Get-Content apps\desktop\package.json -Raw | ConvertFrom-Json).version
  Invoke-Step { & node_modules\innosetup\bin\ISCC.exe /Q "/DVersion=$version" "/DSource=$made" "/O$root\release" apps\desktop\installer\pipa.iss }
  $files = 'Pipa-Setup.exe', 'Pipa-windows-x64.zip'
  $files | ForEach-Object { "$((Get-FileHash "release\$_" -Algorithm SHA256).Hash.ToLower())  $_" } | Set-Content release\SHA256SUMS.txt -Encoding ascii
  $files | ForEach-Object { "Done: release\$_" }
}

# With Pipa open the copy would stop halfway: check before touching the folder.
if (Test-Path Pipa\Pipa.exe) {
  try { [IO.File]::Open((Resolve-Path Pipa\Pipa.exe), 'Open', 'ReadWrite', 'None').Close() }
  catch { throw 'The program was built, but Pipa is open. Quit it from the icon beside the clock and build again.' }
}
# /MIR makes the folder equal to the built one. The data stays out of it, in data\.
robocopy $made (Join-Path $root 'Pipa') /MIR /NFL /NDL /NJH /NJS /NP /R:1 /W:1 | Out-Null
if ($LASTEXITCODE -ge 8) { throw 'Could not copy to Pipa\.' }
'Done: Pipa\Pipa.exe'
exit 0
