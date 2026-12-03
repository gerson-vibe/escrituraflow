@echo off
chcp 65001 >nul
title EscrituraFlow - Controle Fiscal
pushd "%~dp0"

echo.
echo ========================================================
echo   EscrituraFlow - Controle Fiscal (Execucao Local)
echo ========================================================
echo.

where node >nul 2>nul
if errorlevel 1 goto :NO_NODE

if not exist "node_modules" goto :INSTALL_DEPS
goto :CHECK_BUILD

:INSTALL_DEPS
echo [1/3] Primeira execucao: instalando dependencias...
echo       Isso pode levar cerca de 1 minuto. Aguarde...
echo.
call npm install
if errorlevel 1 goto :INSTALL_ERR
echo.

:CHECK_BUILD
if not exist "dist\index.html" goto :BUILD_APP
goto :CHECK_PORT

:BUILD_APP
echo [2/3] Preparando versao otimizada do EscrituraFlow...
echo.
call npm run build
if errorlevel 1 goto :BUILD_ERR
echo.

:CHECK_PORT
netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul 2>nul
if not errorlevel 1 goto :ALREADY_RUNNING

echo [3/3] Iniciando servidor local em http://localhost:3000 ...
echo.
echo   * O navegador abrira automaticamente em instantes.
echo   * Mantenha esta janela aberta enquanto usar o programa.
echo   * Para encerrar o programa, basta fechar esta janela.
echo.

start "" /b cmd /c "timeout /t 2 /nobreak >nul & start "" http://localhost:3000"
call npm run preview
if errorlevel 1 goto :SERVER_ERR
goto :END

:ALREADY_RUNNING
echo O EscrituraFlow ja esta em execucao na porta 3000.
echo Abrindo http://localhost:3000 no navegador...
start "" http://localhost:3000
timeout /t 2 /nobreak >nul
goto :END

:NO_NODE
echo [AVISO] O Node.js nao foi encontrado neste computador.
echo.
echo Para usar o EscrituraFlow localmente no Windows, siga estes passos:
echo   1. Acesse https://nodejs.org e baixe a versao LTS (recomendada).
echo   2. Execute o instalador clicando em Avancar/Next ate concluir.
echo   3. Feche esta janela e abra "Iniciar-EscrituraFlow.bat" novamente.
echo.
pause
goto :END

:INSTALL_ERR
echo.
echo [ERRO] Nao foi possivel instalar as dependencias.
echo Verifique sua conexao com a internet na primeira instalacao e tente novamente.
echo.
pause
goto :END

:BUILD_ERR
echo.
echo [ERRO] Falha ao preparar a versao otimizada do sistema.
echo Execute "Atualizar-Build.bat" para verificar os detalhes.
echo.
pause
goto :END

:SERVER_ERR
echo.
echo [ERRO] Nao foi possivel iniciar o servidor local na porta 3000.
echo Verifique se outro programa esta usando a porta 3000.
echo.
pause

:END
popd
