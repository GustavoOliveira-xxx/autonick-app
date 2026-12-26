@echo off
rem AutoniCK para auditoria: baixa, roda e se atualiza sozinho a partir da branch "auditoria" do GitHub.
rem
rem Uso: copie este arquivo para a Area de Trabalho e de dois cliques. Deixe a janela aberta enquanto audita.
rem Enquanto estiver aberto, confere a cada minuto se ha versao nova; se houver, atualiza, e o navegador recarrega sozinho.
rem Precisa do Git e de um JDK 21 ou mais novo. Codigo e dados ficam em %LOCALAPPDATA%\AutoniCK\auditoria,
rem separados da demonstracao local de sempre (AutoniCK-local.cmd).
setlocal EnableDelayedExpansion
chcp 65001 >nul
title AutoniCK - auditoria
set "BRANCH=auditoria"
set "REPOSITORIO=https://github.com/GustavoOliveira-xxx/autonick-app.git"
set "PASTA=%LOCALAPPDATA%\AutoniCK\auditoria"
set "CODIGO=%PASTA%\codigo"

where git >nul 2>nul
if errorlevel 1 (
  echo Falta o Git. Instale em https://git-scm.com/download/win e abra este arquivo de novo.
  pause
  exit /b 1
)
if not defined JAVA_HOME call :achar_java
if not exist "%JAVA_HOME%\bin\java.exe" (
  echo Falta o Java. Instale o JDK 21 gratuito em https://adoptium.net e abra este arquivo de novo.
  pause
  exit /b 1
)
set "PATH=%JAVA_HOME%\bin;%PATH%"

if not exist "%CODIGO%\.git" (
  echo [auditoria] primeira vez: baixando o AutoniCK...
  git clone -q -b %BRANCH% --single-branch "%REPOSITORIO%" "%CODIGO%"
  if errorlevel 1 (
    echo [auditoria] nao foi possivel baixar. Confira a internet e tente de novo.
    pause
    exit /b 1
  )
)

set "AUTONICK_LOCAL_PASTA=%PASTA%\dados"
set "AUTONICK_SEGUIR_BRANCH=%BRANCH%"
set "MARCA=%AUTONICK_LOCAL_PASTA%\reiniciar-para-atualizar"

:ciclo
if exist "%MARCA%" del "%MARCA%"
echo [auditoria] buscando a versao mais nova...
git -C "%CODIGO%" fetch -q origin %BRANCH%
if errorlevel 1 (
  echo [auditoria] sem acesso ao GitHub agora; abrindo a versao que ja esta no computador.
) else (
  git -C "%CODIGO%" reset -q --hard FETCH_HEAD
)
git -C "%CODIGO%" log -1 --format="[auditoria] versao: %%h %%s (%%cd)" --date=format:"%%d/%%m %%H:%%M"
pushd "%CODIGO%\java\demo-pwa-local"
call mvnw.cmd -q compile exec:java -Dautonick.main=br.com.ckgroup.autonick.demo.AutonickLocal
popd
if exist "%MARCA%" (
  set "AUTONICK_DEMO_ABRIR_NAVEGADOR=0"
  goto ciclo
)
echo.
echo AutoniCK encerrado. Os dados da auditoria continuam guardados.
pause
exit /b 0

:achar_java
for /d %%d in ("%ProgramFiles%\Eclipse Adoptium\jdk-*" "%ProgramFiles%\Java\jdk-*" "%ProgramFiles%\Microsoft\jdk-*" "%ProgramFiles%\Zulu\zulu-*") do (
  if exist "%%~d\bin\java.exe" set "JAVA_HOME=%%~d"
)
exit /b 0
