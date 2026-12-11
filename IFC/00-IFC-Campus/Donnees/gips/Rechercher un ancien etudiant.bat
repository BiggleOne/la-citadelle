@echo off
rem Cherche un ancien etudiant (plus de 5 ans) dans les anciennes bases GIPS et l'ajoute au Suivi des eleves, classe Archives.
chcp 65001 >nul
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Actualiser-GIPS.ps1" -Sorties suivi -Archive
echo.
pause
