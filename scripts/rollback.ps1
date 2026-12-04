# Desfaz alterações SEM apagar histórico (cria um commit novo que reverte).
# Uso:
#   .\scripts\rollback.ps1 <hash>                 -> desfaz só aquele commit
#   .\scripts\rollback.ps1 -To checkpoint-XXXX     -> volta todos os arquivos ao estado do checkpoint
param(
    [Parameter(Position = 0)][string]$Commit,
    [string]$To
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

if (git status --porcelain) { throw "Há alterações sem commit. Faça commit (ou um checkpoint) antes do rollback." }

# Checkpoint automático do estado atual, para poder "desfazer o desfazer".
$seguranca = "checkpoint-" + (Get-Date -Format 'yyyyMMdd-HHmmss') + "-pre-rollback"
git tag -a $seguranca -m "Estado antes do rollback"
Write-Host "Estado atual salvo em $seguranca" -ForegroundColor DarkGray

if ($To) {
    git rev-parse --verify $To | Out-Null
    git restore --source $To --staged --worktree -- .
    git commit -m "revert: volta o projeto ao estado de $To"
    Write-Host "Projeto voltou ao estado de $To (novo commit criado)." -ForegroundColor Green
} elseif ($Commit) {
    git revert --no-edit $Commit
    Write-Host "Commit $Commit desfeito (novo commit criado)." -ForegroundColor Green
} else {
    throw "Informe um commit (hash) ou -To <checkpoint>."
}
Write-Host "Revise com 'git log -3' e depois sincronize com .\scripts\sync.ps1"
