@echo off
chcp 65001 >nul
echo.
echo  App IFC - mise a jour des donnees (lecture seule)
echo  1. Copie de l'horaire en service
echo  2. Copie des enveloppes de l'outil Dotation
echo  3. Extraction de la base Gips choisie
echo.
copy /Y "T:\Ecole_IFC\02. Horaire\Prive\donnees.js" "%~dp0data\horaire_donnees.js" >nul
if errorlevel 1 (
  echo Horaire introuvable : T:\Ecole_IFC\02. Horaire\Prive\donnees.js
  echo La page garde l'horaire precedent.
) else (
  echo Horaire copie.
)
copy /Y "T:\Ecole_IFC_Direction\03 - Dotation\Dotation_IFC.xlsx" "%~dp0data\dotation_ifc_copie.xlsx" >nul 2>nul
if errorlevel 1 (echo Enveloppes de l'outil Dotation non copiees.) else (echo Enveloppes de l'outil Dotation copiees.)
echo Lecture de la base Gips de l'annee (reglage commun IFC Campus : Donnees\gips\config.json).
"%SystemRoot%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "T:\Ecole_IFC\00. IFC Campus\Donnees\gips\Actualiser-GIPS.ps1" -Sorties hub -CibleHub "%~dp0data"
if errorlevel 1 (
  echo.
  echo Extraction Gips non faite. La page garde les donnees precedentes.
  pause
  exit /b
)
start "" msedge "%~dp0..\Hub IFC.html"
