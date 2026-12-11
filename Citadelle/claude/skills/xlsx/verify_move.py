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

    # Vérif colonnes C, D, E (doivent être Nomination, Congé, Écart)
    for col, expected in [(3, "Nom"), (4, "Con"), (5, "Éca")]:
        h = ws.cell(3, col).value or ""
        ok = "✓" if expected[:3].lower() in h[:3].lower() else "✗"
        print(f"  {ok} Col {get_column_letter(col)} L3 = {repr(h)}")

    # Vérif colonne F (1er slot)
    h6 = ws.cell(3, 6).value or ""
    print(f"  Col F L3 (1er slot) = {repr(h6)}")

    # Formule ÉCART ligne 5 (doit être en col E)
    eca_val = ws.cell(5, 5).value
    print(f"  Écart L5 (E5) = {eca_val}")

    # Formule SOUS-TOTAL ligne 5
    for col in range(6, ws.max_column):
        h = ws.cell(3, col).value or ""
        if "SOUS-TOTAL" in str(h):
            st_f = ws.cell(5, col).value
            print(f"  SOUS-TOTAL ({get_column_letter(col)}) L5 = {st_f}")
            break

    # Données profs préservées
    for r in range(5, 8):
        nom = ws.cell(r, 1).value
        anc = ws.cell(r, 2).value
        nom_v = ws.cell(r, 3).value
        if nom:
            print(f"  R{r}: {nom!r}  anc={anc}  nomination={nom_v}")
