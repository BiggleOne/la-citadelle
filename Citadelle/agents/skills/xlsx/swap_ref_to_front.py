# -*- coding: utf-8 -*-
"""
Déplace Nomination/Congé/Écart de C/D/E → A/B/C
et pousse Nom/Ancienneté de A/B → D/E.
Les slots (F+) ne bougent pas du tout.
"""
import os, sys, copy
sys.stdout.reconfigure(encoding='utf-8')
from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

AMBER = "F0C040"; NIGHT = "004A47"; WHITE = "FFFFFF"; TEXT = "2C2C2C"
_thin = Side(border_style="thin", color="C0C0C0")
_bdr  = Border(left=_thin, right=_thin, top=_thin, bottom=_thin)

ROW_START = 5
ROW_END   = 19

# Ordre actuel → nouvel ordre (colonnes 1-5 seulement)
# Actuel : 1=Nom  2=Anc  3=Nomination  4=Congé  5=Écart
# Cible  : 1=Nom  2=Congé  3=Écart  4=Nom  5=Anc
NEW_ORDER = [3, 4, 5, 1, 2]   # new_col i+1 ← old_col NEW_ORDER[i]


def copy_cell_data(cell):
    try:
        val = cell.value
    except Exception:
        val = None
    try:
        return dict(
            value=val,
            fill=copy.copy(cell.fill),
            font=copy.copy(cell.font),
            alignment=copy.copy(cell.alignment),
            border=copy.copy(cell.border),
            number_format=cell.number_format,
        )
    except Exception:
        return dict(value=val, fill=PatternFill(), font=Font(),
                    alignment=Alignment(), border=Border(), number_format="General")


def paste_cell_data(cell, data):
    cell.value         = data['value']
    cell.fill          = data['fill']
    cell.font          = data['font']
    cell.alignment     = data['alignment']
    cell.border        = data['border']
    cell.number_format = data['number_format']


def find_col(ws, label, row=3):
    for col in range(1, ws.max_column + 2):
        v = ws.cell(row, col).value
        if v and label.lower() in str(v).lower():
            return col
    return None


def swap_tab(ws):
    # ── 0. Supprimer la fusion RÉFÉRENCE (C2:E2) ──────────────────────
    for rng in [str(m) for m in list(ws.merged_cells.ranges)
                if m.min_row == 2 and m.max_row == 2
                and m.min_col <= 5 and m.max_col <= 5]:
        ws.unmerge_cells(rng)

    max_row = max(ws.max_row, 22)

    # ── 1. Lire les 5 colonnes (lignes 3 à max, on IGNORE ligne 1 et 2) ─
    saved = {}
    widths = {}
    for col in range(1, 6):
        saved[col] = {}
        for row in range(3, max_row + 1):   # début à 3, pas à 1 ni 2
            saved[col][row] = copy_cell_data(ws.cell(row, col))
        widths[col] = ws.column_dimensions[get_column_letter(col)].width

    # ── 2. Écrire dans le nouvel ordre ────────────────────────────────
    for new_col, old_col in enumerate(NEW_ORDER, start=1):
        L = get_column_letter(new_col)
        ws.column_dimensions[L].width = widths[old_col]
        for row in range(3, max_row + 1):
            paste_cell_data(ws.cell(row, new_col), saved[old_col][row])

    # ── 3. Reconstruire la ligne 2 pour les 5 premières colonnes ──────
    # A2:C2 = RÉFÉRENCE (ambre)
    for col in [1, 2, 3]:
        c = ws.cell(2, col)
        c.value     = "RÉFÉRENCE" if col == 1 else ""
        c.fill      = PatternFill("solid", fgColor=AMBER)
        c.font      = Font(name="Arial", color=TEXT, bold=True, size=8)
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border    = _bdr
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=3)

    # D2 = NIGHT (Nom)
    c = ws.cell(2, 4)
    c.value = ""; c.fill = PatternFill("solid", fgColor=NIGHT); c.border = _bdr

    # E2 = NIGHT (Ancienneté)
    c = ws.cell(2, 5)
    c.value = ""; c.fill = PatternFill("solid", fgColor=NIGHT); c.border = _bdr

    # ── 4. Corriger la formule ÉCART (maintenant en col C = 3) ────────
    # Nomination = col A (1), Congé = col B (2), TOTAL = inchangé
    col_tot = find_col(ws, "GÉNÉRAL")
    if col_tot:
        L_tot = get_column_letter(col_tot)
        for row in range(ROW_START, ROW_END + 1):
            ws.cell(row, 3).value = (
                f'=IF({L_tot}{row}="","",{L_tot}{row}-'
                f'(A{row}-IF(B{row}="",0,B{row})))'
            )

    # ── 5. Mettre à jour le freeze_panes ──────────────────────────────
    ws.freeze_panes = "F5"

    return f"Nomination→A | Congé→B | Écart→C | Nom→D | Anc→E"


def run():
    path = os.path.join(os.path.expanduser("~"), "Documents",
        "Organisation année scolaire 26.27", "Construction logique horaire",
        "Choix_heures_26-27.xlsx")
    wb = load_workbook(path)

    for tab in wb.sheetnames:
        result = swap_tab(wb[tab])
        print(f"  {tab:25s}: {result}")

    wb.save(path)
    print(f"\nSauvegardé : {path}")


if __name__ == "__main__":
    run()
