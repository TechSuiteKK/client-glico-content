@echo off
rem Web search feature setup (Windows). Double-click THIS file to run it.
rem (.claude\setup\do-not-open-setup-web-search.js is the actual logic this file calls - do not open it directly.)
chcp 65001 >nul

where node >nul 2>nul
if errorlevel 1 goto :node_missing

node "%~dp0.claude\setup\do-not-open-setup-web-search.js"
echo.
pause
exit /b 0

:node_missing
echo Node.js is not installed.
echo Please install the LTS version from https://nodejs.org/ and double-click this file again.
echo.
pause
exit /b 1
