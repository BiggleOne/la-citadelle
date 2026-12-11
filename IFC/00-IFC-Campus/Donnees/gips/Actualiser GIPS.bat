@echo off
rem IFC Campus : relit GIPS (lecture seule) pour l'Evaluation et le Suivi des eleves.
chcp 65001 >nul
title IFC Campus - Actualiser GIPS
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Actualiser-GIPS.ps1" -Sorties evaluation,suivi
echo.
pause
