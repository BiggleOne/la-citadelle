@echo off
rem IFC Campus : relit GIPS pour toutes les applis, Direction comprise (Pilotage, Hub). A lancer depuis un poste Direction.
chcp 65001 >nul
title IFC Campus - Actualiser GIPS (Direction)
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Actualiser-GIPS.ps1" -Sorties evaluation,suivi,pilotage,hub
echo.
pause
