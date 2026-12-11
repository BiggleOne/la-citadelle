# -*- coding: utf-8 -*-
import os, sys
sys.stdout.reconfigure(encoding='utf-8')
from openpyxl import load_workbook

path = os.path.join(os.path.expanduser("~"), "Documents",
    "Organisation année scolaire 26.27", "Construction logique horaire",
    "Choix_heures_26-27.xlsx")
wb = load_workbook(path)

for tab in wb.sheetnames:
    ws = wb[tab]
    print(f"\n=== {tab} ===")
    for m in sorted(ws.merged_cells.ranges, key=lambda x: (x.min_row, x.min_col)):
        if m.min_row == 2:
            v = ws.cell(m.min_row, m.min_col).value
            print(f"  {m}: {repr(v)}")
    # Noms profs et ancienneté
    for r in range(5, 8):
        a = ws.cell(r, 1).value
        b = ws.cell(r, 2).value
        if a:
            print(f"  R{r}: nom={a!r}  anc={b!r}")
