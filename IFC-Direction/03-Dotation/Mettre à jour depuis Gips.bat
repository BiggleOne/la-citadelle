@echo off
echo Choisissez la base Gips de l'annee scolaire dans la fenetre qui s'ouvre.
"%SystemRoot%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -STA -File "%~dp0_scripts\extract.ps1" -Root "%~dp0."
if errorlevel 1 (
  echo.
  echo Extraction non faite. La page garde les donnees precedentes.
  pause
  exit /b
)
start "" msedge "%~dp0Dotation IFC.html"
