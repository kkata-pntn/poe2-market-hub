@echo off
rem Inicia o PoE2 Market Hub e abre no navegador. Feche esta janela para desligar o app.
title PoE2 Market Hub
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js nao encontrado. Instale em https://nodejs.org e tente de novo. & pause & exit /b 1)
if not exist node_modules\@anthropic-ai\sdk (echo Instalando dependencias pela primeira vez... & call npm install --no-fund --no-audit)
start "" http://localhost:5173
node server\index.js
pause
