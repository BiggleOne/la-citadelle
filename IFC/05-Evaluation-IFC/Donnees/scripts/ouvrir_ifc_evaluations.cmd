@echo off
title IFC Evaluations
echo.
echo   IFC EVALUATIONS
echo   Lecture de la base GIPS, une dizaine de secondes...
echo.
powershell.exe -NoProfile -File "%~dp0actualiser_gips.ps1"
set "resultat=%errorlevel%"
start "" "%~dp0..\..\IFC Evaluations.html"
if not "%resultat%"=="0" (
  echo.
  echo   L'actualisation a echoue. La page s'ouvre avec le dernier extrait GIPS.
  pause
)
exit /b %resultat%
