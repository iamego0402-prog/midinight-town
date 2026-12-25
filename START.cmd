@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js 24 or newer from nodejs.org & pause & exit /b 1)
node dev/server.cjs --open
if errorlevel 1 pause
