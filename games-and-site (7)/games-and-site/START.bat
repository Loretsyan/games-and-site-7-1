@echo off
chcp 65001 >nul
title Զատիկի Խաղեր
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Node.js-ը տեղադրված չէ։ Ներբեռնիր՝ https://nodejs.org
  echo.
  pause
  exit /b 1
)

node server.js --open
pause
