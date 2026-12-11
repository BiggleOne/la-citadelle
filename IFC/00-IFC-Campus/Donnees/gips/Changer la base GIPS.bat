@echo off
rem Nouvelle annee scolaire : enregistre la nouvelle base GIPS dans config.json, puis relit GIPS.
chcp 65001 >nul
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Actualiser-GIPS.ps1" -Configurer -Sorties evaluation,suivi
echo.
pause
