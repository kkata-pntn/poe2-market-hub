# Backup .zip do projeto inteiro (inclui o histórico Git), fora do controle de versão.
# Uso: .\scripts\backup.ps1 [-Destino "D:\Backups"]
param([string]$Destino)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
if (-not $Destino) { $Destino = Join-Path $raiz 'backups' }
New-Item -ItemType Directory -Force $Destino | Out-Null

$nome = "poe2-market-hub-" + (Get-Date -Format 'yyyyMMdd-HHmmss') + ".zip"
$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("hub-backup-" + [guid]::NewGuid())
New-Item -ItemType Directory $tmp | Out-Null
try {
    # Copia tudo menos cache/backups/config local (que tem dados pessoais).
    robocopy $raiz $tmp /E /XD (Join-Path $raiz 'backups') (Join-Path $raiz 'cache') (Join-Path $raiz 'node_modules') /XF config.local.json /NFL /NDL /NJH /NJS /NP | Out-Null
    Compress-Archive -Path (Join-Path $tmp '*') -DestinationPath (Join-Path $Destino $nome)
    Write-Host "Backup criado: $(Join-Path $Destino $nome)" -ForegroundColor Green
} finally {
    Remove-Item -Recurse -Force $tmp
}
