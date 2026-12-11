# -*- coding: utf-8 -*-
"""
Corrige toutes les formules cassées par l'insertion de la colonne Ancienneté.
Ne touche PAS aux valeurs saisies par l'utilisateur (lignes 5-19, colonnes slots).
Corrige uniquement : DISPO (L4), TOTAL GÉNÉRAL (L5-19), ÉCART (L5-19),
                     ATTR (L21), RESTE (L22).
"""
import os, sys
sys.stdout.reconfigure(encoding='utf-8')
from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

ROW_DISPO  = 4
ROW_START  = 5
ROW_END    = 19
ROW_ATTR   = 21
ROW_RESTE  = 22

FIRST_SLOT_COL = 3  # C — toujours, après l'Ancienneté en B


def find_col(ws, label, row=3):
    for col in range(1, ws.max_column + 2):
        v = ws.cell(row, col).value
        if v and label.lower() in str(v).lower():
            return col
    return None


def fix_sheet(ws):
    # ── Localiser les colonnes clés via ligne 3 ──────────────────────────
    col_st  = find_col(ws, "SOUS-TOTAL")
    col_tot = find_col(ws, "GÉNÉRAL")        # TOTAL GÉNÉRAL (évite de matcher SOUS-TOTAL)
    col_nom = find_col(ws, "Nomination")
    col_cng = find_col(ws, "Congé")
    col_eca = find_col(ws, "Écart")

    if not all([col_st, col_tot, col_nom]):
        return f"  [SKIP] colonnes clés manquantes"

    last_slot = col_st - 1           # dernière colonne slot
    last_func = col_tot - 1          # dernière colonne fonction (avant TOTAL)

    L_first = get_column_letter(FIRST_SLOT_COL)
    L_last  = get_column_letter(last_slot)
    L_st    = get_column_letter(col_st)
    L_lf    = get_column_letter(last_func)
    L_tot   = get_column_letter(col_tot)
    L_nom   = get_column_letter(col_nom)
    L_cng   = get_column_letter(col_cng) if col_cng else None
    L_eca   = get_column_letter(col_eca) if col_eca else None

    # ── 1. Ligne 4 DISPO : SOUS-TOTAL et TOTAL GÉNÉRAL ──────────────────
    ws.cell(ROW_DISPO, col_st).value  = f"=SUM({L_first}{ROW_DISPO}:{L_last}{ROW_DISPO})"
    ws.cell(ROW_DISPO, col_tot).value = f"=SUM({L_st}{ROW_DISPO}:{L_lf}{ROW_DISPO})"

    # ── 2. Lignes 5-19 : TOTAL GÉNÉRAL et ÉCART ──────────────────────────
    for row in range(ROW_START, ROW_END + 1):
        # SOUS-TOTAL (somme de tous les slots)
        ws.cell(row, col_st).value = f"=SUM({L_first}{row}:{L_last}{row})"
        # TOTAL GÉNÉRAL
        ws.cell(row, col_tot).value = f"=SUM({L_st}{row}:{L_lf}{row})"
        # ÉCART
        if col_eca and col_cng:
            ws.cell(row, col_eca).value = (
                f'=IF({L_tot}{row}="","",{L_tot}{row}-'
                f'({L_nom}{row}-IF({L_cng}{row}="",0,{L_cng}{row})))'
            )
        elif col_eca:
            ws.cell(row, col_eca).value = (
                f'=IF({L_tot}{row}="","",{L_tot}{row}-{L_nom}{row})'
            )

    # ── 3. Ligne 21 ATTR : chaque colonne somme elle-même ────────────────
    for col in range(FIRST_SLOT_COL, col_tot + 1):
        L = get_column_letter(col)
        ws.cell(ROW_ATTR, col).value = f"=SUM({L}{ROW_START}:{L}{ROW_END})"

    # ── 4. Ligne 22 RESTE : chaque colonne = DISPO - ATTR ────────────────
    for col in range(FIRST_SLOT_COL, col_tot + 1):
        L = get_column_letter(col)
        ws.cell(ROW_RESTE, col).value = f"={L}{ROW_DISPO}-{L}{ROW_ATTR}"

    return (f"  slots C→{L_last} | SOUS-TOT {L_st} | TOTAL {L_tot} | "
            f"NOM {L_nom} | CONGÉ {L_cng or '—'} | ÉCART {L_eca or '—'}")


def run():
    path = os.path.join(os.path.expanduser("~"), "Documents",
        "Organisation année scolaire 26.27", "Construction logique horaire",
        "Choix_heures_26-27.xlsx")
    wb = load_workbook(path)

    for tab in wb.sheetnames:
        msg = fix_sheet(wb[tab])
        print(f"{tab}")
        print(msg)

    wb.save(path)
    print(f"\nSauvegardé : {path}")


if __name__ == "__main__":
    run()
