# -*- coding: utf-8 -*-
import os, sys
sys.stdout.reconfigure(encoding='utf-8')
from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

path = os.path.join(os.path.expanduser("~"), "Documents",
    "Organisation année scolaire 26.27", "Construction logique horaire",
    "Choix_heures_26-27.xlsx")
wb = load_workbook(path)

for tab in wb.sheetnames:
    ws = wb[tab]
    print(f"\n{'='*60}")
    print(f"  {tab}")
    print(f"{'='*60}")

    # Ligne 3 : tous les headers
    print("  COLONNES (ligne 3) :")
    for col in range(1, ws.max_column + 1):
        v = ws.cell(3, col).value
        if v:
            print(f"    {get_column_letter(col):3s} ({col:2d}) : {repr(v)}")

    # Formules ligne 4 (DISPO), 21 (ATTR), 22 (RESTE)
    print("  FORMULES clés :")
    for row_label, row_i in [("L4 DISPO", 4), ("L21 ATTR", 21), ("L22 RESTE", 22)]:
        for col in range(1, ws.max_column + 1):
            v = ws.cell(row_i, col).value
            if v and str(v).startswith("="):
                print(f"    {row_label} {get_column_letter(col)}: {v}")

    # Formules lignes 5-19 : SOUS-TOTAL, TOTAL, ÉCART (col avec formule)
    # On prend la ligne 5 comme représentative
    print("  FORMULES ligne 5 :")
    for col in range(1, ws.max_column + 1):
        v = ws.cell(5, col).value
        if v and str(v).startswith("="):
            print(f"    {get_column_letter(col):3s} ({col:2d}) : {v}")
