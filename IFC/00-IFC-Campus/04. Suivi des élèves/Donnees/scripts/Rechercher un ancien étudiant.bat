@echo off
rem Cherche un ancien etudiant (plus de 5 ans) dans les anciennes bases Gips et l'ajoute a l'appli, classe Archives.
rem Depuis le 02/12/2026 : lecteur GIPS commun IFC Campus.
chcp 65001 >nul
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0..\..\..\Donnees\gips\Actualiser-GIPS.ps1" -Sorties suivi -CibleSuivi "%~dp0..\data" -Archive
echo.
pause
