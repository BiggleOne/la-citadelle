@echo off
rem Actualise le suivi des eleves : les 5 dernieres annees Gips, tous les etudiants (lecture seule).
rem Seules les bases modifiees depuis la derniere fois sont relues.
rem Depuis le 02/12/2026 : lecteur GIPS commun IFC Campus (Donnees\gips\Actualiser-GIPS.ps1, reglages config.json).
chcp 65001 >nul
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0..\..\..\Donnees\gips\Actualiser-GIPS.ps1" -Sorties suivi -CibleSuivi "%~dp0..\data"
echo.
pause
