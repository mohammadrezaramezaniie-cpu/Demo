@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Download it from https://nodejs.org/ and then run this file again.
  pause
  exit /b 1
)

echo Starting Arzipay at http://localhost:3000 ...
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"
node server.mjs

if errorlevel 1 (
  echo.
  echo The server could not start. Make sure port 3000 is available.
  pause
)
