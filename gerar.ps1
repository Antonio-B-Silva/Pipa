# Gera a pasta Pipa\, com o Pipa.exe pronto para abrir com dois cliques.
#   powershell -ExecutionPolicy Bypass -File gerar.ps1
#   -Testar  confere e testa tudo antes
#   -Zip     monta também saida\Pipa-windows-x64.zip, o pacote de uma versão
param([switch]$Testar, [switch]$Zip)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$env:Path = "$env:Path;$env:USERPROFILE\.blood\bin;C:\Program Files\LLVM\bin"
function Invoke-Passo([scriptblock]$passo) { & $passo; if ($LASTEXITCODE -ne 0) { throw "Falhou: $passo" } }

if (-not (Test-Path tela\node_modules)) { Push-Location tela; Invoke-Passo { npm ci }; Pop-Location }
if ($Testar) {
  Invoke-Passo { blood check }
  Invoke-Passo { blood test }
  Push-Location tela; Invoke-Passo { npm run check }; Invoke-Passo { npm test }; Pop-Location
}

# O ligador da Blood falha quando o caminho de saida e longo: gera em um curto e copia.
$curto = Join-Path $env:TEMP 'pipa-build'
New-Item -ItemType Directory -Force $curto | Out-Null
Invoke-Passo { blood build motor.main -o (Join-Path $curto 'Motor.exe') --release }
# O Motor.exe da raiz e o que "npm start" usa durante o desenvolvimento.
Copy-Item (Join-Path $curto 'Motor.exe') Motor.exe -Force
Push-Location tela
Invoke-Passo { npm run build }
Invoke-Passo { node empacotar.mjs $curto $curto }
Pop-Location
$feito = Join-Path $curto 'Pipa-win32-x64'

if ($Zip) {
  # Vincular a TV ainda e pelo terminal: os dois programas dividem a pasta dados\.
  Invoke-Passo { blood build pipa.main -o (Join-Path $curto 'pipa-terminal.exe') --release }
  $pacote = Join-Path $curto 'pacote'
  if (Test-Path $pacote) { Remove-Item $pacote -Recurse -Force -Confirm:$false }
  New-Item -ItemType Directory "$pacote\dados", "$pacote\linha" | Out-Null
  Copy-Item $feito "$pacote\Pipa" -Recurse
  Copy-Item (Join-Path $curto 'pipa-terminal.exe') $pacote
  Copy-Item linha\controle.ps1 "$pacote\linha"
  Copy-Item LICENSE $pacote
  Copy-Item docs\PRIMEIROS-PASSOS.txt $pacote
  Set-Content "$pacote\dados\LEIA-ME.txt" 'Aqui ficam o historico, as regras e as autorizacoes das TVs. Nao compartilhe esta pasta.' -Encoding utf8
  New-Item -ItemType Directory -Force saida | Out-Null
  Compress-Archive "$pacote\*" saida\Pipa-windows-x64.zip -Force
  $sha = (Get-FileHash saida\Pipa-windows-x64.zip -Algorithm SHA256).Hash.ToLower()
  Set-Content saida\SHA256SUMS.txt "$sha  Pipa-windows-x64.zip" -Encoding ascii
  'Pronto: saida\Pipa-windows-x64.zip'
}

# Com o Pipa aberto a copia ficaria pela metade: confere antes de mexer na pasta.
if (Test-Path Pipa\Pipa.exe) {
  try { [IO.File]::Open((Resolve-Path Pipa\Pipa.exe), 'Open', 'ReadWrite', 'None').Close() }
  catch { throw 'O programa foi gerado, mas o Pipa esta aberto. Saia dele pelo icone ao lado do relogio e gere de novo.' }
}
# /MIR deixa a pasta igual a gerada. Os dados ficam fora dela, em dados\.
robocopy $feito (Join-Path $PSScriptRoot 'Pipa') /MIR /NFL /NDL /NJH /NJS /NP /R:1 /W:1 | Out-Null
if ($LASTEXITCODE -ge 8) { throw 'Nao consegui copiar para Pipa\.' }
'Pronto: Pipa\Pipa.exe'
exit 0
