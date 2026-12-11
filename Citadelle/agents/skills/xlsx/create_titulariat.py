# -*- coding: utf-8 -*-
import os, sys
sys.stdout.reconfigure(encoding='utf-8')
from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

NIGHT = "004A47"; DEEP  = "006B68"; TEAL  = "00928E"
PALE  = "E0F4F3"; SAND  = "E8DCC8"; BG    = "F7F5F2"
TEXT  = "2C2C2C"; GREY  = "6B6B6B"; WHITE = "FFFFFF"

_thin  = Side(border_style="thin",   color="C0C0C0")
_med   = Side(border_style="medium", color=NIGHT)
_bdr   = Border(left=_thin, right=_thin, top=_thin,  bottom=_thin)
_bdr_b = Border(left=_thin, right=_thin, top=_thin,  bottom=_med)
_bdr_t = Border(left=_thin, right=_thin, top=_med,   bottom=_thin)

def fp(c): return PatternFill("solid", fgColor=c)
def ff(c, bold=False, sz=10, italic=False):
    return Font(name="Arial", color=c, bold=bold, size=sz, italic=italic)
def fa(h="center", v="center", wrap=False):
    return Alignment(horizontal=h, vertical=v, wrap_text=wrap)

# ── 14 classes organisées par phase ──────────────────────────────────────────
PHASES = [
    ("OBSERVATION",  DEEP,  ["OBSa", "OBSb"]),
    ("ORIENTATION",  TEAL,  ["ORa",  "ORb"]),
    ("PHASE 2",      "005C59", ["P2A", "P2B", "P2C", "P2D", "P2E"]),
    ("PHASE 3",      "007A76", ["P3A", "P3B", "P3C", "P3D", "P3E"]),
]


def create_titulariat(wb):
    if "TITULARIAT" in wb.sheetnames:
        del wb["TITULARIAT"]

    # Insérer après DASHBOARD (position 1)
    ws = wb.create_sheet("TITULARIAT", 1)
    ws.sheet_view.showGridLines = False

    # ── Largeurs ──────────────────────────────────────────────────────
    ws.column_dimensions["A"].width = 3    # marge
    ws.column_dimensions["B"].width = 16   # Classe
    ws.column_dimensions["C"].width = 34   # Titulaire
    ws.column_dimensions["D"].width = 30   # Remarque (optionnel)
    ws.column_dimensions["E"].width = 3    # marge

    # ── Ligne 1 : titre ───────────────────────────────────────────────
    ws.merge_cells("A1:E1")
    c = ws.cell(1, 1)
    c.value     = "TITULARIAT — CLASSES 2026-2027"
    c.fill      = fp(NIGHT)
    c.font      = ff(WHITE, bold=True, sz=14)
    c.alignment = fa("center")
    ws.row_dimensions[1].height = 36

    # ── Ligne 2 : sous-titre ──────────────────────────────────────────
    ws.merge_cells("A2:E2")
    c = ws.cell(2, 1)
    c.value     = "EPEP Ixelles — Rue du Viaduc 97"
    c.fill      = fp(DEEP)
    c.font      = ff(WHITE, sz=10, italic=True)
    c.alignment = fa("center")
    ws.row_dimensions[2].height = 20

    # ── Ligne 3 : en-têtes ────────────────────────────────────────────
    ws.row_dimensions[3].height = 28
    for col, val, bg in [
        (1, "",          BG),
        (2, "Classe",    NIGHT),
        (3, "Titulaire", NIGHT),
        (4, "Remarque",  NIGHT),
        (5, "",          BG),
    ]:
        c = ws.cell(3, col)
        c.value     = val
        c.fill      = fp(bg)
        c.font      = ff(WHITE, bold=True, sz=10)
        c.alignment = fa("center")
        c.border    = _bdr

    # ── Données : phases et classes ───────────────────────────────────
    row = 4
    for phase_label, phase_color, classes in PHASES:

        # En-tête de phase
        ws.merge_cells(f"B{row}:D{row}")
        ws.cell(row, 1).fill = fp(BG)
        c = ws.cell(row, 2)
        c.value     = phase_label
        c.fill      = fp(phase_color)
        c.font      = ff(WHITE, bold=True, sz=10)
        c.alignment = fa("left")
        c.border    = _bdr
        for col in [3, 4]:
            ws.cell(row, col).fill   = fp(phase_color)
            ws.cell(row, col).border = _bdr
        ws.cell(row, 5).fill = fp(BG)
        ws.row_dimensions[row].height = 18
        row += 1

        for i, classe in enumerate(classes):
            bg = PALE if i % 2 == 0 else WHITE
            ws.row_dimensions[row].height = 24

            ws.cell(row, 1).fill = fp(BG)

            # Nom de la classe
            c = ws.cell(row, 2)
            c.value     = classe
            c.fill      = fp(bg)
            c.font      = ff(TEXT, bold=True, sz=11)
            c.alignment = fa("center")
            c.border    = _bdr

            # Titulaire (à remplir)
            c = ws.cell(row, 3)
            c.value     = None
            c.fill      = fp(bg)
            c.font      = ff(TEXT, sz=11)
            c.alignment = fa("left")
            c.border    = _bdr

            # Remarque (à remplir)
            c = ws.cell(row, 4)
            c.value     = None
            c.fill      = fp(bg)
            c.font      = ff(GREY, sz=9, italic=True)
            c.alignment = fa("left")
            c.border    = _bdr

            ws.cell(row, 5).fill = fp(BG)
            row += 1

        # Séparation entre phases
        for col in range(1, 6):
            ws.cell(row, col).fill = fp(BG)
        ws.row_dimensions[row].height = 5
        row += 1

    # ── Total classes ─────────────────────────────────────────────────
    ws.row_dimensions[row].height = 22
    ws.merge_cells(f"B{row}:D{row}")
    ws.cell(row, 1).fill = fp(BG)
    c = ws.cell(row, 2)
    c.value     = "14 classes au total"
    c.fill      = fp(SAND)
    c.font      = ff(TEXT, bold=True, sz=10, italic=True)
    c.alignment = fa("center")
    c.border    = _bdr
    for col in [3, 4]:
        ws.cell(row, col).fill   = fp(SAND)
        ws.cell(row, col).border = _bdr
    ws.cell(row, 5).fill = fp(BG)

    # Fond général marges
    for r in range(1, row + 2):
        ws.cell(r, 1).fill = fp(BG)
        ws.cell(r, 5).fill = fp(BG)

    print(f"  Onglet TITULARIAT créé — 14 classes en 4 phases")


def run():
    path = os.path.join(os.path.expanduser("~"), "Documents",
        "Organisation année scolaire 26.27", "Construction logique horaire",
        "Choix_heures_26-27.xlsx")
    wb = load_workbook(path)
    create_titulariat(wb)
    wb.save(path)
    print(f"  Sauvegardé : {path}")


if __name__ == "__main__":
    run()
