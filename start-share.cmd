@echo off
rem Build the web app and start the server, so that other PCs on the same network can open it.
rem Double-click this file. MySQL (port 3307) starts in another window if it is not running yet.
setlocal
cd /d "%~dp0"

rem --- 1. MySQL (port 3307) ---
call :dbready
if errorlevel 1 (
  echo Starting MySQL in another window. Keep that window open.
  start "MySQL 3307 (2D Custom Garage) - do not close" /d "%~dp0server" cmd /k mysql-local.cmd
  set /a WAIT=0
  call :waitdb
  if errorlevel 1 (
    echo [ERROR] MySQL did not start. Read the messages in the MySQL window.
    goto :fail
  )
)

rem --- 2. Build the web app ---
cd /d "%~dp0web"
if not exist node_modules\ (
  call npm install
  if errorlevel 1 goto :fail
)
call npm run build
if errorlevel 1 goto :fail

rem --- 3. Start the server (http://localhost:3000/) ---
cd /d "%~dp0server"
if not exist node_modules\ (
  call npm install
  if errorlevel 1 goto :fail
)
set "OPEN_BROWSER=true"
call npm start
exit /b 0

:fail
echo.
echo Stopped. Read the messages above.
pause
exit /b 1

rem Is MySQL listening on port 3307?
:dbready
netstat -an | findstr /r /c:":3307 .*LISTENING" >nul
exit /b %errorlevel%

rem Wait up to 60 seconds for MySQL.
:waitdb
timeout /t 1 /nobreak >nul
call :dbready
if not errorlevel 1 exit /b 0
set /a WAIT+=1
if %WAIT% lss 60 goto :waitdb
exit /b 1
