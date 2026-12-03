@echo off
chcp 65001 >nul
title Atualizar Build - EscrituraFlow
pushd "%~dp0"

echo.
echo Atualizando dependencias e recompilando o EscrituraFlow...
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [AVISO] Node.js nao encontrado. Instale a versao LTS em https://nodejs.org
  pause
  popd
  exit /b 1
)

call npm install
if errorlevel 1 (
  echo [ERRO] Falha ao atualizar dependencias.
  pause
  popd
  exit /b 1
)

call npm run build
if errorlevel 1 (
  echo [ERRO] Falha ao compilar o projeto.
  pause
  popd
  exit /b 1
)

echo.
echo [OK] Build atualizado com sucesso! Voce ja pode abrir "Iniciar-EscrituraFlow.bat".
echo.
pause
popd
