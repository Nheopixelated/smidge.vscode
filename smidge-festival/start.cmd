@echo off
rem Starts Smidge Festival and opens it in your browser. Close this window to stop it.
for /d %%d in ("%USERPROFILE%\nodejs-portable\node-*") do set "PATH=%%d;%PATH%"
cd /d "%~dp0"
where node >nul 2>nul || (echo This needs Node.js. Get it from https://nodejs.org & pause & exit /b 1)
if not exist node_modules call npm install
call npm run dev
pause
