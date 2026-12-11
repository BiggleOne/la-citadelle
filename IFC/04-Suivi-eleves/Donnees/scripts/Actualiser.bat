@echo off
rem Actualise le suivi des eleves : les 5 dernieres annees Gips, tous les etudiants (lecture seule).
rem Seules les bases modifiees depuis la derniere fois sont relues.
chcp 65001 >nul
"%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0extraire_gips.ps1"
echo.
pause
