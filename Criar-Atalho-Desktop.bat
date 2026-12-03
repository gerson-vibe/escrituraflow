@echo off
chcp 65001 >nul
title Criar Atalho - EscrituraFlow
pushd "%~dp0"

echo.
echo Criando atalho "EscrituraFlow" na Area de Trabalho...
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $desktop = [Environment]::GetFolderPath('Desktop'); $lnk = $ws.CreateShortcut((Join-Path $desktop 'EscrituraFlow.lnk')); $lnk.TargetPath = (Join-Path '%CD%' 'Iniciar-EscrituraFlow.bat'); $lnk.WorkingDirectory = '%CD%'; $lnk.Description = 'Abrir EscrituraFlow - Controle Fiscal'; $lnk.WindowStyle = 1; $lnk.Save()"

if errorlevel 1 (
  echo [ERRO] Nao foi possivel criar o atalho automaticamente.
  echo Voce pode clicar com o botao direito em "Iniciar-EscrituraFlow.bat" e escolher "Enviar para -> Area de trabalho".
  echo.
  pause
  popd
  exit /b 1
)

echo [OK] Atalho "EscrituraFlow" criado na sua Area de Trabalho!
echo.
pause
popd
