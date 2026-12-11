@echo off
title IFC Evaluations
echo.
echo   IFC EVALUATIONS
echo   Lecture de la base GIPS, quelques secondes...
echo.
rem Depuis le 02/12/2026 : lecteur GIPS commun IFC Campus (Donnees\gips\Actualiser-GIPS.ps1). Plus besoin de Java ni de Python.
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0..\..\..\Donnees\gips\Actualiser-GIPS.ps1" -Sorties evaluation -CibleEvaluation "%~dp0..\GIPS"
set "resultat=%errorlevel%"
start "" "%~dp0..\..\IFC Evaluations.html"
if not "%resultat%"=="0" (
  echo.
  echo   L'actualisation a echoue. La page s'ouvre avec le dernier extrait GIPS.
  pause
)
exit /b %resultat%
