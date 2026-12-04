# Cria um ponto seguro (tag Git) para poder voltar depois.
# Uso: .\scripts\checkpoint.ps1 "descrição do checkpoint"
param([Parameter(Mandatory = $true)][string]$Descricao)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

$pendentes = git status --porcelain
if ($pendentes) {
    Write-Host "Há alterações sem commit. Commitando antes do checkpoint..." -ForegroundColor Yellow
    git add -A
    git commit -m "chore: alterações pendentes antes do checkpoint '$Descricao'"
}
$tag = "checkpoint-" + (Get-Date -Format 'yyyyMMdd-HHmm')
git tag -a $tag -m $Descricao
Write-Host "Checkpoint criado: $tag" -ForegroundColor Green
if (git remote) {
    git push origin $tag
    Write-Host "Checkpoint enviado para o repositório remoto." -ForegroundColor Green
}
