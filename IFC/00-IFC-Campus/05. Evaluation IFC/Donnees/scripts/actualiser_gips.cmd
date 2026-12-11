@echo off
rem Depuis le 02/12/2026 : lecteur GIPS commun IFC Campus. -Configurer change la base GIPS commune (config.json).
chcp 65001 >nul
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0..\..\..\Donnees\gips\Actualiser-GIPS.ps1" -Sorties evaluation -CibleEvaluation "%~dp0..\GIPS" %*
if errorlevel 1 pause
