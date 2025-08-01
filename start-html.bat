@echo off
cd /d %~dp0
where serve >nul 2>nul
if errorlevel 1 (
  echo Das Node.js-Tool "serve" ist nicht installiert. Bitte installiere es mit:
  echo   npm install -g serve
  pause
  exit /b
)
start "Server" serve -l 3000 .
timeout /t 2 >nul
start "" chrome --start-fullscreen http://localhost:3000/index.html