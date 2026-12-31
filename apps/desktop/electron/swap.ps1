# Swaps Pipa's folder for the new version, already checked and waiting beside it.
# It only renames: either the whole swap happens or the current version stays.
param([string]$Program, [int]$WaitFor, [string]$Argument = '')
$ErrorActionPreference = 'Stop'
$new = "$Program.new"
$previous = "$Program.previous"
function Move-Folder($from, $to) {
  # The engine and the antivirus may hold a file for a little longer.
  for ($i = 0; ; $i++) {
    try { [IO.Directory]::Move($from, $to); return } catch { if ($i -ge 40) { throw }; Start-Sleep -Milliseconds 500 }
  }
}
$open = @()
if ($Argument) { $open += $Argument }
try {
  try { Wait-Process -Id $WaitFor -Timeout 60 } catch [Microsoft.PowerShell.Commands.ProcessCommandException] { }
  if (-not (Test-Path -LiteralPath "$new\Pipa\Pipa.exe")) { throw 'no new version' }
  if (Test-Path -LiteralPath $previous) { Remove-Item -LiteralPath $previous -Recurse -Force -Confirm:$false }
  Move-Folder $Program $previous
  try { Move-Folder "$new\Pipa" $Program } catch { Move-Folder $previous $Program; throw }
  $open += '--updated'
  # Installed programs, in Windows, shows the version the installer wrote.
  Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\{A2C6E0B4-6B0D-4E53-9C1B-5B0F0D3E7A91}_is1' -ErrorAction SilentlyContinue |
    Where-Object { "$($_.InstallLocation)".TrimEnd('\') -eq (Split-Path $Program) } |
    ForEach-Object { Set-ItemProperty $_.PSPath DisplayVersion (Get-Item -LiteralPath "$Program\Pipa.exe").VersionInfo.ProductVersion }
} catch { }
$folder = Split-Path $Program
if ($open) { Start-Process "$Program\Pipa.exe" -ArgumentList $open -WorkingDirectory $folder }
else { Start-Process "$Program\Pipa.exe" -WorkingDirectory $folder }
