@echo off
setlocal
title Pilotage IFC - Actualisation
echo.
echo   PILOTAGE IFC
echo   Actualisation des donnees depuis la base officielle...
echo.
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "T:\Ecole_IFC\00. IFC Campus\Donnees\gips\Actualiser-GIPS.ps1" -Sorties pilotage -CiblePilotage "%~dp0Donnees\data"
set "result=%errorlevel%"
if "%result%"=="2" (
  pause
  exit /b 2
)
start "" "%~dp0Pilotage_IFC.html"
if not "%result%"=="0" (
  echo.
  echo L'actualisation a echoue. Les dernieres donnees disponibles sont conservees.
  pause
)
exit /b %result%
