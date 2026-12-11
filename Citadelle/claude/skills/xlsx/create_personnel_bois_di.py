from openpyxl import Workbook
from openpyxl.styles import (
    Font, PatternFill, Alignment, Border, Side
)
from openpyxl.utils import get_column_letter

OUTPUT = r"C:\Users\bbenissa\Downloads\PP Bois DI\Personnel_2025-2026_2026-2027.xlsx"

TEAL       = "00928E"
TEAL_DARK  = "006B68"
TEAL_PALE  = "E0F4F3"
SAND       = "E8DCC8"
PAGE_BG    = "F7F5F2"
TEXT_DARK  = "2C2C2C"
WHITE      = "FFFFFF"
ORANGE_LT  = "FFE0B2"
YELLOW_LT  = "FFF9C4"

def thin_border():
    s = Side(style="thin", color="CCCCCC")
    return Border(left=s, right=s, top=s, bottom=s)

def header_fill():
    return PatternFill("solid", fgColor=TEAL)

def pale_fill():
    return PatternFill("solid", fgColor=TEAL_PALE)

def cell_style(ws, row, col, value, bold=False, italic=False,
               bg=None, fg=TEXT_DARK, border=True,
               align="left", font_size=10, wrap=False):
    c = ws.cell(row=row, column=col, value=value)
    c.font = Font(name="Arial", bold=bold, italic=italic,
                  color=fg, size=font_size)
    if bg:
        c.fill = PatternFill("solid", fgColor=bg)
    c.alignment = Alignment(horizontal=align, vertical="center",
                            wrap_text=wrap)
    if border:
        c.border = thin_border()
    return c


# ──────────────────────────────────────────────
#  ONGLET 1 : 2025-2026
# ──────────────────────────────────────────────
def build_2025_2026(wb):
    ws = wb.active
    ws.title = "2025-2026"
    ws.sheet_view.showGridLines = False

    # Titre
    ws.merge_cells("A1:E1")
    c = ws["A1"]
    c.value = "Personnel éducatif — 2025-2026"
    c.font = Font(name="Arial", bold=True, size=14, color=WHITE)
    c.fill = PatternFill("solid", fgColor=TEAL_DARK)
    c.alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 28

    # Sous-titre
    ws.merge_cells("A2:E2")
    c = ws["A2"]
    c.value = "Entrée en fonction : 25/08/2026"
    c.font = Font(name="Arial", italic=True, size=10, color=TEAL_DARK)
    c.alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[2].height = 18

    # Ligne vide
    ws.row_dimensions[3].height = 6

    # En-têtes (ligne 4)
    headers = ["Nom", "Statut", "Régime", "Entrée en fonction", "Remarques"]
    for col, h in enumerate(headers, 1):
        cell_style(ws, 4, col, h,
                   bold=True, bg=TEAL, fg=WHITE, align="center", font_size=10)
    ws.row_dimensions[4].height = 20

    # Données principales
    staff = [
        ("Chapelle Jérôme",     "Nommé", "Temps plein", "25/08/2026", ""),
        ("Drappier Grégory",    "Nommé", "Temps plein", "25/08/2026", ""),
        ("Nouhi Moncef",        "Nommé", "Temps plein", "25/08/2026", ""),
        ("Druart Serge",        "Nommé", "Temps plein", "25/08/2026", ""),
        ("Herbet Henri",        "Nommé", "Temps plein", "25/08/2026", ""),
    ]

    row = 5
    for name, statut, regime, entree, rem in staff:
        cell_style(ws, row, 1, name,   bold=(name=="Herbet Henri"), bg=PAGE_BG)
        cell_style(ws, row, 2, statut, bg=PAGE_BG)
        cell_style(ws, row, 3, regime, bg=PAGE_BG)
        cell_style(ws, row, 4, entree, bg=PAGE_BG, align="center")
        cell_style(ws, row, 5, rem,    bg=PAGE_BG)
        ws.row_dimensions[row].height = 18
        row += 1

    # ── Haik décalé d'une colonne (col B → col E) ──
    haik_rows = [
        ("Haik Tarik",              "Temporaire",  "Remplacement M. Herbet", "Prolongations au fil des CM"),
        ("",  "05/02/2026 → 13/02/2026",  "Temps plein",                   ""),
        ("",  "02/03/2026 → 31/03/2026",  "Temps plein (prolongation)",    ""),
        ("",  "01/04/2026 → 24/04/2026",  "Temps plein (prolongation)",    ""),
        ("",  "11/05/2026 → 10/06/2026",  "Mi-temps (réduction d'attributions)", ""),
    ]

    for h_data in haik_rows:
        # col A vide (pas de bordure pour garder l'indent visuel)
        ws.cell(row=row, column=1).fill = PatternFill("solid", fgColor=TEAL_PALE)

        for idx, val in enumerate(h_data):
            col = idx + 2  # décalage : B=2, C=3, D=4, E=5
            c = ws.cell(row=row, column=col, value=val)
            c.font = Font(name="Arial", italic=True, size=9, color="444444")
            c.fill = PatternFill("solid", fgColor=TEAL_PALE)
            c.alignment = Alignment(horizontal="left", vertical="center")
            c.border = thin_border()
        ws.row_dimensions[row].height = 17
        row += 1

    # Suite liste principale
    staff2 = [
        ("Mvuesa-Mbala Cédric",  "Nommé", "Temps plein", "25/08/2026", ""),
        ("Austraet Frédéric",    "Nommé", "Temps plein", "25/08/2026", ""),
    ]
    for name, statut, regime, entree, rem in staff2:
        cell_style(ws, row, 1, name,   bg=PAGE_BG)
        cell_style(ws, row, 2, statut, bg=PAGE_BG)
        cell_style(ws, row, 3, regime, bg=PAGE_BG)
        cell_style(ws, row, 4, entree, bg=PAGE_BG, align="center")
        cell_style(ws, row, 5, rem,    bg=PAGE_BG)
        ws.row_dimensions[row].height = 18
        row += 1

    # Note de bas de tableau
    row += 1
    ws.merge_cells(f"A{row}:E{row}")
    c = ws[f"A{row}"]
    c.value = ("Aucun temporaire en 2025-2026, à l'exception du remplacement "
               "de M. Herbet par M. Haik (prolongations successives).")
    c.font = Font(name="Arial", italic=True, size=9, color="666666")
    c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
    ws.row_dimensions[row].height = 28

    # Freeze et filtres
    ws.freeze_panes = "A5"
    ws.auto_filter.ref = f"A4:E4"

    # Largeurs colonnes
    ws.column_dimensions["A"].width = 26
    ws.column_dimensions["B"].width = 14
    ws.column_dimensions["C"].width = 28
    ws.column_dimensions["D"].width = 20
    ws.column_dimensions["E"].width = 36


# ──────────────────────────────────────────────
#  ONGLET 2 : 2026-2027
# ──────────────────────────────────────────────
def build_2026_2027(wb):
    ws = wb.create_sheet("2026-2027")
    ws.sheet_view.showGridLines = False

    # Titre
    ws.merge_cells("A1:D1")
    c = ws["A1"]
    c.value = "Personnel éducatif — 2026-2027"
    c.font = Font(name="Arial", bold=True, size=14, color=WHITE)
    c.fill = PatternFill("solid", fgColor=TEAL_DARK)
    c.alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 28

    # Sous-titre
    ws.merge_cells("A2:D2")
    c = ws["A2"]
    c.value = "Entrée en fonction : 25/08/2026"
    c.font = Font(name="Arial", italic=True, size=10, color=TEAL_DARK)
    c.alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[2].height = 18

    ws.row_dimensions[3].height = 6

    # En-têtes (ligne 4)
    headers = ["Nom", "Statut", "Régime / Situation", "Remarques"]
    for col, h in enumerate(headers, 1):
        cell_style(ws, 4, col, h,
                   bold=True, bg=TEAL, fg=WHITE, align="center", font_size=10)
    ws.row_dimensions[4].height = 20

    # Données
    staff = [
        ("Chapelle Jérôme",     "Nommé", "Perte complète",  ""),
        ("Drappier Grégory",    "Nommé", "Perte complète",  ""),
        ("Nouhi Moncef",        "Nommé", "Perte complète",  ""),
        ("Druart Serge",        "Nommé", "Perte complète",  ""),
        ("Herbet Henri",        "Nommé", "Perte complète",  ""),
        ("Mvuesa-Mbala Cédric", "Nommé", "Charge partielle",""),
        ("Austraet Frédéric",   "Nommé", "Perte complète",  ""),
    ]

    row = 5
    for name, statut, regime, rem in staff:
        if regime == "Perte complète":
            regime_bg = ORANGE_LT
        elif regime == "Charge partielle":
            regime_bg = YELLOW_LT
        else:
            regime_bg = PAGE_BG

        cell_style(ws, row, 1, name,   bg=PAGE_BG)
        cell_style(ws, row, 2, statut, bg=PAGE_BG)
        cell_style(ws, row, 3, regime, bg=regime_bg, align="center")
        cell_style(ws, row, 4, rem,    bg=PAGE_BG)
        ws.row_dimensions[row].height = 18
        row += 1

    # Légende
    row += 1
    ws.merge_cells(f"A{row}:D{row}")
    c = ws[f"A{row}"]
    c.value = "Légende :"
    c.font = Font(name="Arial", bold=True, size=9, color=TEXT_DARK)
    c.alignment = Alignment(horizontal="left")
    ws.row_dimensions[row].height = 16
    row += 1

    legends = [
        (ORANGE_LT, "Perte complète — enseignant nommé sans attribution horaire complète"),
        (YELLOW_LT, "Charge partielle — attribution réduite"),
    ]
    for bg_hex, label in legends:
        ws.cell(row=row, column=1).fill = PatternFill("solid", fgColor=bg_hex)
        ws.cell(row=row, column=1).border = thin_border()
        ws.merge_cells(f"B{row}:D{row}")
        c = ws.cell(row=row, column=2, value=label)
        c.font = Font(name="Arial", italic=True, size=9, color="555555")
        c.alignment = Alignment(horizontal="left", vertical="center")
        ws.row_dimensions[row].height = 16
        row += 1

    # Note bas
    row += 1
    ws.merge_cells(f"A{row}:D{row}")
    c = ws[f"A{row}"]
    c.value = "Aucun temporaire prévu en 2026-2027. Certains enseignants nommés en perte d'heures."
    c.font = Font(name="Arial", italic=True, size=9, color="666666")
    c.alignment = Alignment(horizontal="left", vertical="center")
    ws.row_dimensions[row].height = 20

    ws.freeze_panes = "A5"
    ws.auto_filter.ref = "A4:D4"

    ws.column_dimensions["A"].width = 26
    ws.column_dimensions["B"].width = 14
    ws.column_dimensions["C"].width = 22
    ws.column_dimensions["D"].width = 40


# ──────────────────────────────────────────────
def main():
    wb = Workbook()
    build_2025_2026(wb)
    build_2026_2027(wb)
    wb.save(OUTPUT)
    print(f"Fichier créé : {OUTPUT}")

if __name__ == "__main__":
    main()
