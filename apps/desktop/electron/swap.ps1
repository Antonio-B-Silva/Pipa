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
} catch { }
$folder = Split-Path $Program
if ($open) { Start-Process "$Program\Pipa.exe" -ArgumentList $open -WorkingDirectory $folder }
else { Start-Process "$Program\Pipa.exe" -WorkingDirectory $folder }
