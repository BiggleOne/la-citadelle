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
    print(f"\n=== {tab} ===")
    # Spot-check : DISPO (L4), formule L5 (TOTAL + ÉCART), ATTR L21 premières cols
    for col in range(1, ws.max_column + 1):
        h = ws.cell(3, col).value
        if h in ("SOUS-TOTAL\nens.", "TOTAL\nGÉNÉRAL", "Écart"):
            L = get_column_letter(col)
            v4  = ws.cell(4, col).value
            v5  = ws.cell(5, col).value
            v21 = ws.cell(21, col).value
            v22 = ws.cell(22, col).value
            print(f"  {L} {str(h)[:12]:12s}  L4={v4}  L5={v5}  L21={v21}  L22={v22}")
    # Vérif L21/L22 premier slot (C)
    v21c = ws.cell(21, 3).value
    v22c = ws.cell(22, 3).value
    print(f"  C (1er slot)             L21={v21c}  L22={v22c}")
