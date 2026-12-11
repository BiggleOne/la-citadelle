# -*- coding: utf-8 -*-
"""
Crée l'onglet DASHBOARD avec les heures par matière/fonction.
Toutes les valeurs numériques sont des formules pointant vers les onglets sources.
"""
import os, sys
sys.stdout.reconfigure(encoding='utf-8')
from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

# ── Palette EPEP ──────────────────────────────────────────────────────────────
NIGHT = "004A47"; DEEP  = "006B68"; TEAL  = "00928E"
PALE  = "E0F4F3"; SAND  = "E8DCC8"; BG    = "F7F5F2"
TEXT  = "2C2C2C"; GREY  = "6B6B6B"; WHITE = "FFFFFF"
AMBER = "F0C040"; RED   = "C0392B"; GREEN = "1E8449"

_thin  = Side(border_style="thin",   color="C0C0C0")
_thick = Side(border_style="medium", color=NIGHT)
_bdr   = Border(left=_thin, right=_thin, top=_thin, bottom=_thin)
_bdr_t = Border(left=_thin, right=_thin, top=_thick, bottom=_thick)

def fp(c): return PatternFill("solid", fgColor=c)
def ff(c, bold=False, sz=10, italic=False):
    return Font(name="Arial", color=c, bold=bold, size=sz, italic=italic)
def fa(h="center", v="center", wrap=False):
    return Alignment(horizontal=h, vertical=v, wrap_text=wrap)

# ── Colonnes SOUS-TOTAL vérifiées par diagnostic direct (ne pas modifier) ────
TAB_ST = {
    "FRANCAIS":          "AD",
    "MATHEMATIQUES":     "AF",
    "INFORMATIQUE":      "Z",
    "EPS & NATATION":    "AD",
    "CPC":               "T",
    "ED MUSICALE":       "J",
    "ED PLASTIQUE":      "J",
    "ED SOCIALE":        "T",
    "TP BOIS":           "W",
    "TP ARTS MENAGER":   "S",
    "TP MAGASIN":        "U",
    "TP SERIGRAPHIE":    "L",
    "GESTION DE PROJET": "K",
}

# ── Groupes par type de fonction ──────────────────────────────────────────────
GROUPS = [
    ("FOGB — Polyvalents", DEEP, [
        "FRANCAIS",
        "MATHEMATIQUES",
        "EPS & NATATION",
    ]),
    ("Chargés de cours généraux", TEAL, [
        "INFORMATIQUE",
        "CPC",
        "ED MUSICALE",
        "ED PLASTIQUE",
        "ED SOCIALE",
        "GESTION DE PROJET",
    ]),
    ("TP — Ateliers techniques", "005C59", [
        "TP BOIS",
        "TP ARTS MENAGER",
        "TP MAGASIN",
        "TP SERIGRAPHIE",
    ]),
]

LABELS = {
    "FRANCAIS":          "Français",
    "MATHEMATIQUES":     "Mathématiques",
    "EPS & NATATION":    "EPS & Natation",
    "INFORMATIQUE":      "Informatique",
    "CPC":               "CPC",
    "ED MUSICALE":       "Éducation musicale",
    "ED PLASTIQUE":      "Éducation plastique",
    "ED SOCIALE":        "Éducation sociale",
    "GESTION DE PROJET": "Gestion de projet",
    "TP BOIS":           "TP Bois",
    "TP ARTS MENAGER":   "TP Arts ménagers",
    "TP MAGASIN":        "TP Magasin",
    "TP SERIGRAPHIE":    "TP Sérigraphie",
}


def tab_formula(tab, row):
    """Retourne (dispo_formula, attr_formula, reste_formula) pour l'onglet."""
    L = TAB_ST[tab]
    safe = f"'{tab}'" if " " in tab or "&" in tab else tab
    return (
        f"={safe}!{L}4",
        f"={safe}!{L}21",
        f"={safe}!{L}22",
    )


def sc(ws, row, col, value=None, fill=None, font=None, align=None,
       border=None, number_format=None):
    """Écriture sécurisée d'une cellule — jamais de MergedCell comme destination."""
    c = ws.cell(row, col)
    if value is not None:
        c.value = value
    if fill:
        c.fill = fill
    if font:
        c.font = font
    if align:
        c.alignment = align
    if border:
        c.border = border
    if number_format:
        c.number_format = number_format
    return c


def create_dashboard(wb):
    if "DASHBOARD" in wb.sheetnames:
        del wb["DASHBOARD"]

    ws = wb.create_sheet("DASHBOARD", 0)
    ws.sheet_view.showGridLines = False
    ws.freeze_panes = "A4"

    # ── Largeurs ──────────────────────────────────────────────────────────────
    ws.column_dimensions["A"].width = 2    # marge gauche
    ws.column_dimensions["B"].width = 30   # Matière (plus large)
    ws.column_dimensions["C"].width = 14   # Postes dispo
    ws.column_dimensions["D"].width = 18   # Heures attribuées (mise en avant)
    ws.column_dimensions["E"].width = 14   # Reste
    ws.column_dimensions["F"].width = 11   # %
    ws.column_dimensions["G"].width = 2    # marge droite

    # ── Hauteurs fixes ────────────────────────────────────────────────────────
    ws.row_dimensions[1].height = 36
    ws.row_dimensions[2].height = 20
    ws.row_dimensions[3].height = 32

    # ── Ligne 1 : titre ───────────────────────────────────────────────────────
    ws.merge_cells("A1:G1")
    sc(ws, 1, 1,
       value="TABLEAU DE BORD — CHOIX DES HEURES 2026-2027",
       fill=fp(NIGHT), font=ff(WHITE, bold=True, sz=14), align=fa("center"))

    # ── Ligne 2 : sous-titre ──────────────────────────────────────────────────
    ws.merge_cells("A2:G2")
    sc(ws, 2, 1,
       value="EPEP Ixelles — Heures attribuées par matière",
       fill=fp(DEEP), font=ff(WHITE, sz=10, italic=True), align=fa("center"))

    # ── Ligne 3 : en-têtes colonnes ───────────────────────────────────────────
    headers = [
        (1, "",                   BG,    TEXT,  False),
        (2, "Matière",            NIGHT, WHITE, True),
        (3, "Postes\ndispo.",     NIGHT, WHITE, True),
        (4, "Heures\nattribuées", NIGHT, WHITE, True),
        (5, "Reste à\nattribuer", NIGHT, WHITE, True),
        (6, "% attribué",         NIGHT, WHITE, True),
        (7, "",                   BG,    TEXT,  False),
    ]
    for col, val, bg, fg, bld in headers:
        sc(ws, 3, col,
           value=val, fill=fp(bg), font=ff(fg, bold=bld, sz=10),
           align=fa("center", wrap=True), border=_bdr)

    # ── Données ───────────────────────────────────────────────────────────────
    row = 4
    group_subtotal_rows = []

    for grp_label, grp_color, tabs in GROUPS:

        # En-tête de groupe
        ws.row_dimensions[row].height = 18
        sc(ws, row, 1, fill=fp(BG))
        ws.merge_cells(f"B{row}:F{row}")
        sc(ws, row, 2,
           value=grp_label, fill=fp(grp_color),
           font=ff(WHITE, bold=True, sz=9), align=fa("left"), border=_bdr)
        for col in [3, 4, 5, 6]:
            sc(ws, row, col, fill=fp(grp_color), border=_bdr)
        sc(ws, row, 7, fill=fp(BG))
        row += 1
        grp_start = row

        for i, tab in enumerate(tabs):
            if tab not in TAB_ST:
                continue
            f_dispo, f_attr, f_reste = tab_formula(tab, row)
            bg = PALE if i % 2 == 0 else WHITE

            ws.row_dimensions[row].height = 22
            sc(ws, row, 1, fill=fp(BG))
            sc(ws, row, 2,
               value=LABELS.get(tab, tab), fill=fp(bg),
               font=ff(TEXT, sz=10), align=fa("left"), border=_bdr)
            # DISPO — formule vers {tab}!{ST}4
            sc(ws, row, 3,
               value=f_dispo, fill=fp(bg),
               font=ff(GREY, sz=10), align=fa("center"),
               border=_bdr, number_format="#,##0")
            # ATTR — formule vers {tab}!{ST}21
            sc(ws, row, 4,
               value=f_attr, fill=fp(bg),
               font=ff(NIGHT, bold=True, sz=11), align=fa("center"),
               border=_bdr, number_format="#,##0")
            # RESTE — formule vers {tab}!{ST}22
            sc(ws, row, 5,
               value=f_reste, fill=fp(bg),
               font=ff(GREY, sz=10), align=fa("center"),
               border=_bdr, number_format="#,##0")
            # %
            sc(ws, row, 6,
               value=f"=IF(C{row}=0,\"\",D{row}/C{row})",
               fill=fp(bg), font=ff(DEEP, bold=True, sz=10),
               align=fa("center"), border=_bdr, number_format="0%")
            sc(ws, row, 7, fill=fp(BG))
            row += 1

        grp_end = row - 1

        # Sous-total du groupe
        ws.row_dimensions[row].height = 20
        sc(ws, row, 1, fill=fp(BG))
        st_label = grp_label.split("—")[0].strip()
        sc(ws, row, 2,
           value=f"Sous-total {st_label}",
           fill=fp(grp_color), font=ff(WHITE, bold=True, sz=9),
           align=fa("left"), border=_bdr_t)
        for col, L in [(3, "C"), (4, "D"), (5, "E")]:
            sc(ws, row, col,
               value=f"=SUM({L}{grp_start}:{L}{grp_end})",
               fill=fp(grp_color), font=ff(WHITE, bold=True, sz=10),
               align=fa("center"), border=_bdr_t, number_format="#,##0")
        sc(ws, row, 6,
           value=f"=IF(C{row}=0,\"\",D{row}/C{row})",
           fill=fp(grp_color), font=ff(WHITE, bold=True, sz=10),
           align=fa("center"), border=_bdr_t, number_format="0%")
        sc(ws, row, 7, fill=fp(BG))
        group_subtotal_rows.append(row)
        row += 1

        # Séparation
        ws.row_dimensions[row].height = 6
        for col in range(1, 8):
            sc(ws, row, col, fill=fp(BG))
        row += 1

    # ── TOTAL GÉNÉRAL ─────────────────────────────────────────────────────────
    ws.row_dimensions[row].height = 28
    sc(ws, row, 1, fill=fp(BG))
    sc(ws, row, 2,
       value="TOTAL GÉNÉRAL",
       fill=fp(NIGHT), font=ff(WHITE, bold=True, sz=11),
       align=fa("left"), border=_bdr_t)
    for col, L in [(3, "C"), (4, "D"), (5, "E")]:
        expr = "+".join([f"{L}{r}" for r in group_subtotal_rows])
        sc(ws, row, col,
           value=f"={expr}",
           fill=fp(NIGHT), font=ff(WHITE, bold=True, sz=12),
           align=fa("center"), border=_bdr_t, number_format="#,##0")
    sc(ws, row, 6,
       value=f"=IF(C{row}=0,\"\",D{row}/C{row})",
       fill=fp(AMBER), font=ff(TEXT, bold=True, sz=11),
       align=fa("center"), border=_bdr_t, number_format="0%")
    sc(ws, row, 7, fill=fp(BG))

    # Fond marges
    for r in range(1, row + 2):
        ws.cell(r, 1).fill = fp(BG)
        ws.cell(r, 7).fill = fp(BG)

    total_row = row

    # ── Vérification immédiate des formules écrites ───────────────────────────
    errors = []
    for r in range(4, total_row + 1):
        c3 = ws.cell(r, 3)
        if c3.value and not str(c3.value).startswith("=") and c3.value not in ("", None):
            errors.append(f"  ATTENTION L{r} C3={c3.value!r} (pas une formule!)")
    if errors:
        for e in errors: print(e)
    else:
        print(f"  Dashboard créé — {total_row - 4} lignes — toutes formules C vérifiées OK")


def run():
    path = os.path.join(os.path.expanduser("~"), "Documents",
        "Organisation année scolaire 26.27", "Construction logique horaire",
        "Choix_heures_26-27.xlsx")
    wb = load_workbook(path)
    create_dashboard(wb)
    wb.save(path)
    print(f"  Sauvegardé : {path}")


if __name__ == "__main__":
    run()
