# Sincroniza com o repositório compartilhado (GitHub privado): baixa o que o outro fez e envia o seu.
# Uso: .\scripts\sync.ps1
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
if (-not (git remote)) { throw "Nenhum repositório remoto configurado ainda. Veja a seção 'Trabalhando em dupla' do README." }

if (git status --porcelain) {
    Write-Host "Você tem alterações sem commit. Faça commit antes (ou peça ao Claude)." -ForegroundColor Yellow
    git status --short
    exit 1
}
git pull --rebase origin main
if ($LASTEXITCODE -ne 0) { Write-Host "Conflito! Resolva (ou peça ao Claude) e rode 'git rebase --continue'." -ForegroundColor Red; exit 1 }
git push origin main --follow-tags
Write-Host "Sincronizado." -ForegroundColor Green
