# Crée ou met à jour le dossier de test « T:\Ecole_IFC_Direction\04 - App IFC TEST ».
#   python _scripts\creer_test.py
# - Hub de test : « Hub IFC (TEST).html », même code que le vrai hub, mémoire du dossier séparée,
#   couleur et bandeau TEST, ne s'ouvre que sur un dossier qui contient « DOSSIER DE TEST.txt ».
# - Données copiées depuis le vrai dossier (horaire, Gips, enveloppes Dotation).
# - Les essais déjà faits dans le dossier de test (préparations, saisies) ne sont jamais touchés.
import shutil
from pathlib import Path
import construire_hub as ch

SRC = ch.RACINE                                   # ...\04 - App IFC\Fichiers du hub
TEST = SRC.parent.parent / '04 - App IFC TEST'    # dossier frère du vrai projet
DEST = TEST / SRC.name                            # ...\04 - App IFC TEST\Fichiers du hub


def copier_dossier(nom):
    (DEST / nom).mkdir(parents=True, exist_ok=True)
    for f in (SRC / nom).iterdir():
        if f.is_file():
            shutil.copy2(f, DEST / nom / f.name)


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    copier_dossier('assets')
    copier_dossier('data')
    (DEST / '_scripts').mkdir(exist_ok=True)
    shutil.copy2(SRC / '_scripts' / 'extraire_gips.ps1', DEST / '_scripts' / 'extraire_gips.ps1')
    if (SRC / '_scripts' / 'base.txt').exists():
        shutil.copy2(SRC / '_scripts' / 'base.txt', DEST / '_scripts' / 'base.txt')
    bat = (SRC / 'Mettre à jour les données.bat').read_text(encoding='utf-8')
    bat = bat.replace('%~dp0..\\Hub IFC.html', '%~dp0..\\Hub IFC (TEST).html').replace('App IFC - mise a jour', 'App IFC TEST - mise a jour')
    (DEST / 'Mettre à jour les données.bat').write_text(bat, encoding='utf-8')
    (DEST / 'DOSSIER DE TEST.txt').write_text(
        "Ce dossier est un bac à sable pour essayer le hub.\r\n"
        "Tout ce qui est fait ici (préparations, saisies, exports) reste ici et ne touche pas le vrai dossier « 04 - App IFC ».\r\n"
        "Ne pas supprimer ce fichier : il permet au hub de test de reconnaître ce dossier.\r\n", encoding='utf-8')
    (DEST / 'Remettre le test à zéro.bat').write_text('''@echo off
chcp 65001 >nul
echo.
echo  Remettre le dossier de TEST a zero
echo  Seront effaces, dans ce dossier de test uniquement : App_IFC.xlsx, Preparation_*.xlsx, _archives, _exports.
echo  Le vrai dossier « 04 - App IFC » n'est pas concerne.
echo.
if not exist "%~dp0DOSSIER DE TEST.txt" (
  echo Ce n'est pas le dossier de test. Rien n'a ete fait.
  pause
  exit /b
)
choice /C ON /M "Confirmer (O = oui, N = non)"
if errorlevel 2 (
  echo Annule. Rien n'a ete efface.
  pause
  exit /b
)
del /Q "%~dp0App_IFC.xlsx" 2>nul
del /Q "%~dp0Preparation_*.xlsx" 2>nul
rmdir /S /Q "%~dp0_archives" 2>nul
rmdir /S /Q "%~dp0_exports" 2>nul
echo Dossier de test remis a zero.
pause
''', encoding='utf-8')
    ch.construire(TEST / 'Hub IFC (TEST).html', test=True)
    print(f'Dossier de test prêt : {TEST}')


if __name__ == '__main__':
    main()
