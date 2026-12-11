@echo off
rem Cherche un ancien etudiant (plus de 5 ans) dans les anciennes bases Gips et l'ajoute a l'appli, classe Archives.
chcp 65001 >nul
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0extraire_gips.ps1" -Archive
echo.
pause
