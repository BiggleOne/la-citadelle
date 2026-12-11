"""
Classeur "Choix des heures" 2026-2027
Chaque onglet = 1 matiere
Colonnes = postes disponibles
Ligne 1 (col A) = Nom du professeur
Dernieres lignes = Heures disponibles / Attribuees / Reste
"""
import os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

# Palette
NIGHT = "004A47"; DEEP = "006B68"; TEAL = "00928E"
PALE  = "E0F4F3"; SAND = "E8DCC8"; WHITE = "FFFFFF"
TEXT  = "2C2C2C"; LGREY = "F2F2F2"; RED = "C0392B"
AMBER = "F0C040"

thin = Side(border_style="thin", color="C0C0C0")
bdr  = Border(left=thin, right=thin, top=thin, bottom=thin)

def fp(c): return PatternFill("solid", fgColor=c)
def ff(c, bold=False, sz=9): return Font(name="Arial", color=c, bold=bold, size=sz)
def fa(h="center", wrap=False, v="center"):
    return Alignment(horizontal=h, vertical=v, wrap_text=wrap)

def sc(cell, v, bg=WHITE, fg=TEXT, bold=False, h="center", sz=9, wrap=False):
    cell.value = v; cell.fill = fp(bg); cell.font = ff(fg, bold, sz)
    cell.alignment = fa(h, wrap); cell.border = bdr

N_PROFS = 15  # lignes vides pour les profs

# Couleurs groupe (alternance)
GRP_COLORS = [NIGHT, DEEP, TEAL, "005C59", "007A76", "009A95",
              NIGHT, DEEP, TEAL, "005C59"]

def col_bg(typ):
    return {"std": WHITE, "coe": PALE, "sect": SAND, "info": "E8F4E8"}.get(typ, WHITE)

def build_sheet(wb, name, title, slots):
    """
    slots : list de (group_label, slot_label, hours, type)
    type  : 'std' | 'coe' | 'sect'
    """
    ws = wb.create_sheet(name)
    n_slots = len(slots)

    # Indices de colonnes (1-based)
    COL_S_START  = 2
    COL_S_END    = 1 + n_slots
    COL_SUBTOTAL = 2 + n_slots
    COL_TITU     = 3 + n_slots
    COL_TC       = 4 + n_slots
    COL_GUID     = 5 + n_slots
    COL_COORD    = 6 + n_slots
    COL_TOTAL    = 7 + n_slots
    COL_NOMIN    = 8 + n_slots
    COL_CONGE    = 9 + n_slots
    COL_DIFF     = 10 + n_slots
    nc           = COL_DIFF

    # Lettres utiles
    LS = get_column_letter(COL_S_START)
    LE = get_column_letter(COL_S_END)
    LST = get_column_letter(COL_SUBTOTAL)
    LTI = get_column_letter(COL_TITU)
    LTC = get_column_letter(COL_TC)
    LGU = get_column_letter(COL_GUID)
    LCO = get_column_letter(COL_COORD)
    LTO = get_column_letter(COL_TOTAL)
    LNO = get_column_letter(COL_NOMIN)
    LCG = get_column_letter(COL_CONGE)
    LDI = get_column_letter(COL_DIFF)

    # Numéros de lignes
    ROW_DISPO  = 4
    data_start = 5
    data_end   = data_start + N_PROFS - 1   # 19
    ROW_SPACER = data_end + 1               # 20
    ROW_ATTR   = data_end + 2               # 21
    ROW_RESTE  = data_end + 3               # 22

    # ── Largeurs colonnes ─────────────────────────────────────────
    ws.column_dimensions["A"].width = 22
    for i in range(COL_S_START, COL_SUBTOTAL):
        ws.column_dimensions[get_column_letter(i)].width = 9
    ws.column_dimensions[LST].width = 10
    ws.column_dimensions[LTI].width = 11
    ws.column_dimensions[LTC].width = 9
    ws.column_dimensions[LGU].width = 11
    ws.column_dimensions[LCO].width = 10
    ws.column_dimensions[LTO].width = 12
    ws.column_dimensions[LNO].width = 11
    ws.column_dimensions[LCG].width = 9
    ws.column_dimensions[LDI].width = 9

    # ── ROW 1 : Titre ────────────────────────────────────────────
    ws.row_dimensions[1].height = 26
    for c in range(1, nc+1):
        sc(ws.cell(1,c), title if c==1 else "", NIGHT, WHITE, True, "left", 13)
    ws.merge_cells(f"A1:{LDI}1")

    # ── ROW 2 : En-tetes de groupe (fusionnes) ───────────────────
    ws.row_dimensions[2].height = 26

    # Groupes des postes d'enseignement
    groups = []
    cur_grp, g_start = None, COL_S_START
    for i, (grp, lbl, hrs, typ) in enumerate(slots):
        col_i = COL_S_START + i
        if grp != cur_grp:
            if cur_grp is not None:
                groups.append((cur_grp, g_start, col_i - 1))
            cur_grp, g_start = grp, col_i
    groups.append((cur_grp, g_start, COL_S_END))

    sc(ws.cell(2,1), "", NIGHT, WHITE)
    for gi, (glbl, gs, ge) in enumerate(groups):
        color = GRP_COLORS[gi % len(GRP_COLORS)]
        for c in range(gs, ge+1):
            sc(ws.cell(2,c), glbl if c==gs else "", color, WHITE, True, "center", 8, True)
        if ge > gs:
            ws.merge_cells(start_row=2, start_column=gs, end_row=2, end_column=ge)

    # En-tetes des colonnes de fonctions et totaux
    sc(ws.cell(2, COL_SUBTOTAL), "SOUS-TOTAL\nens.", NIGHT, WHITE, True, "center", 8, True)
    for c in range(COL_TITU, COL_COORD+1):
        sc(ws.cell(2,c), "FONCTIONS" if c==COL_TITU else "", "5B4A8A", WHITE, True, "center", 8, True)
    ws.merge_cells(start_row=2, start_column=COL_TITU, end_row=2, end_column=COL_COORD)
    sc(ws.cell(2, COL_TOTAL), "TOTAL\nGÉNÉRAL", NIGHT, WHITE, True, "center", 8, True)
    for c in range(COL_NOMIN, COL_DIFF+1):
        sc(ws.cell(2,c), "RÉFÉRENCE" if c==COL_NOMIN else "", AMBER, TEXT, True, "center", 8, True)
    ws.merge_cells(start_row=2, start_column=COL_NOMIN, end_row=2, end_column=COL_DIFF)


    # ── ROW 3 : Labels des postes ─────────────────────────────────
    ws.row_dimensions[3].height = 44
    sc(ws.cell(3,1), "Nom du professeur", NIGHT, WHITE, True, "left", 9, True)
    for i, (grp, lbl, hrs, typ) in enumerate(slots):
        sc(ws.cell(3, COL_S_START+i), lbl, col_bg(typ), TEXT, True, "center", 8, True)
    sc(ws.cell(3, COL_SUBTOTAL), "SOUS-TOTAL\nens.", NIGHT, WHITE, True, "center", 8, True)
    sc(ws.cell(3, COL_TITU),     "Titulariat",       "EDE8F5", TEXT,  True, "center", 8, True)
    sc(ws.cell(3, COL_TC),       "TC",               "EDE8F5", TEXT,  True, "center", 8, True)
    sc(ws.cell(3, COL_GUID),     "Guidance",         "EDE8F5", TEXT,  True, "center", 8, True)
    sc(ws.cell(3, COL_COORD),    "Coord.",            "EDE8F5", TEXT,  True, "center", 8, True)
    sc(ws.cell(3, COL_TOTAL),    "TOTAL\nGÉNÉRAL",   NIGHT,    WHITE, True, "center", 8, True)
    sc(ws.cell(3, COL_NOMIN),   "Nomination",       AMBER,    TEXT,  True, "center", 8, True)
    sc(ws.cell(3, COL_CONGE),   "Congé",            AMBER,    TEXT,  True, "center", 8, True)
    sc(ws.cell(3, COL_DIFF),    "Écart",            AMBER,    TEXT,  True, "center", 8, True)

    # ── ROW 4 : HEURES DISPONIBLES ───────────────────────────────
    ws.row_dimensions[ROW_DISPO].height = 22
    sc(ws.cell(ROW_DISPO,1), "Postes disponibles", NIGHT, WHITE, True, "left", 9, True)
    for i, (grp, lbl, hrs, typ) in enumerate(slots):
        sc(ws.cell(ROW_DISPO, COL_S_START+i), hrs, NIGHT, WHITE, True, "center", 10)
    sc(ws.cell(ROW_DISPO, COL_SUBTOTAL),
       f"=SUM({LS}{ROW_DISPO}:{LE}{ROW_DISPO})", NIGHT, WHITE, True, "center", 10)
    # Titulariat / TC / Guidance / Coord. : vides (a remplir manuellement)
    for c in range(COL_TITU, COL_COORD+1):
        sc(ws.cell(ROW_DISPO, c), None, "D5CDEF", TEXT, False, "center", 10)
    sc(ws.cell(ROW_DISPO, COL_TOTAL),
       f"=SUM({LST}{ROW_DISPO}:{LCO}{ROW_DISPO})", NIGHT, WHITE, True, "center", 10)
    sc(ws.cell(ROW_DISPO, COL_NOMIN),  None, NIGHT, WHITE, False, "center", 10)
    sc(ws.cell(ROW_DISPO, COL_CONGE),  None, NIGHT, WHITE, False, "center", 10)
    sc(ws.cell(ROW_DISPO, COL_DIFF),   None, NIGHT, WHITE, False, "center", 10)

    ws.freeze_panes = "B5"

    # ── ROWS 5-19 : Lignes professeurs ───────────────────────────
    for row_i in range(data_start, data_end+1):
        ws.row_dimensions[row_i].height = 18
        bg = LGREY if (row_i - data_start) % 2 else WHITE
        sc(ws.cell(row_i, 1), "", bg, TEXT, False, "left")
        for ci in range(COL_S_START, COL_S_END+1):
            sc(ws.cell(row_i, ci), None, bg, TEXT)
        # SOUS-TOTAL enseignement
        ws.cell(row_i, COL_SUBTOTAL).value = f"=SUM({LS}{row_i}:{LE}{row_i})"
        ws.cell(row_i, COL_SUBTOTAL).fill = fp(PALE)
        ws.cell(row_i, COL_SUBTOTAL).font = ff(DEEP, True, 9)
        ws.cell(row_i, COL_SUBTOTAL).alignment = fa()
        ws.cell(row_i, COL_SUBTOTAL).border = bdr
        # Fonctions : vides
        for c in range(COL_TITU, COL_COORD+1):
            sc(ws.cell(row_i, c), None, "EDE8F5", TEXT, False, "center")
        # TOTAL GÉNÉRAL
        ws.cell(row_i, COL_TOTAL).value = f"=SUM({LST}{row_i}:{LCO}{row_i})"
        ws.cell(row_i, COL_TOTAL).fill = fp(NIGHT)
        ws.cell(row_i, COL_TOTAL).font = ff(WHITE, True, 9)
        ws.cell(row_i, COL_TOTAL).alignment = fa()
        ws.cell(row_i, COL_TOTAL).border = bdr
        # NOMINATION : vide (rempli par fill_nominations.py)
        sc(ws.cell(row_i, COL_NOMIN), None, "FFF3CD", TEXT, False, "center")
        # CONGÉ : vide (saisie manuelle)
        sc(ws.cell(row_i, COL_CONGE), None, "FFF3CD", TEXT, False, "center")
        # ÉCART = TOTAL GÉNÉRAL - (NOMINATION - CONGÉ)
        ws.cell(row_i, COL_DIFF).value = (
            f"=IF({LNO}{row_i}=\"\",\"\","
            f"{LTO}{row_i}-({LNO}{row_i}-IF({LCG}{row_i}=\"\",0,{LCG}{row_i})))"
        )
        ws.cell(row_i, COL_DIFF).fill = fp("FFF3CD")
        ws.cell(row_i, COL_DIFF).font = ff(TEXT, True, 9)
        ws.cell(row_i, COL_DIFF).alignment = fa()
        ws.cell(row_i, COL_DIFF).border = bdr

    # ── ROW 20 : Spacer ──────────────────────────────────────────
    ws.row_dimensions[ROW_SPACER].height = 6

    # ── ROW 21 : HEURES ATTRIBUÉES ───────────────────────────────
    ws.row_dimensions[ROW_ATTR].height = 18
    sc(ws.cell(ROW_ATTR,1), "Heures attribuées", PALE, DEEP, True, "left", 9)
    for i in range(n_slots):
        cl = get_column_letter(COL_S_START+i)
        ws.cell(ROW_ATTR, COL_S_START+i).value = f"=SUM({cl}{data_start}:{cl}{data_end})"
        ws.cell(ROW_ATTR, COL_S_START+i).fill = fp(PALE)
        ws.cell(ROW_ATTR, COL_S_START+i).font = ff(DEEP, True, 9)
        ws.cell(ROW_ATTR, COL_S_START+i).alignment = fa()
        ws.cell(ROW_ATTR, COL_S_START+i).border = bdr
    for col_l in [LST, LTI, LTC, LGU, LCO, LTO]:
        ws.cell(ROW_ATTR, COL_SUBTOTAL + [LST,LTI,LTC,LGU,LCO,LTO].index(col_l)).value = \
            f"=SUM({col_l}{data_start}:{col_l}{data_end})"
        c = COL_SUBTOTAL + [LST,LTI,LTC,LGU,LCO,LTO].index(col_l)
        ws.cell(ROW_ATTR, c).fill = fp(PALE)
        ws.cell(ROW_ATTR, c).font = ff(DEEP, True, 9)
        ws.cell(ROW_ATTR, c).alignment = fa()
        ws.cell(ROW_ATTR, c).border = bdr
    sc(ws.cell(ROW_ATTR, COL_NOMIN),  None, PALE, DEEP, False, "center", 9)
    sc(ws.cell(ROW_ATTR, COL_CONGE),  None, PALE, DEEP, False, "center", 9)
    sc(ws.cell(ROW_ATTR, COL_DIFF),   None, PALE, DEEP, False, "center", 9)

    # ── ROW 22 : RESTE À ATTRIBUER ───────────────────────────────
    ws.row_dimensions[ROW_RESTE].height = 18
    sc(ws.cell(ROW_RESTE,1), "Reste à attribuer", SAND, TEXT, True, "left", 9)
    for i in range(n_slots):
        cl = get_column_letter(COL_S_START+i)
        ws.cell(ROW_RESTE, COL_S_START+i).value = f"={cl}{ROW_DISPO}-{cl}{ROW_ATTR}"
        ws.cell(ROW_RESTE, COL_S_START+i).fill = fp(SAND)
        ws.cell(ROW_RESTE, COL_S_START+i).font = ff(TEXT, True, 9)
        ws.cell(ROW_RESTE, COL_S_START+i).alignment = fa()
        ws.cell(ROW_RESTE, COL_S_START+i).border = bdr
    for col_l in [LST, LTI, LTC, LGU, LCO, LTO]:
        c = COL_SUBTOTAL + [LST,LTI,LTC,LGU,LCO,LTO].index(col_l)
        ws.cell(ROW_RESTE, c).value = f"={col_l}{ROW_DISPO}-{col_l}{ROW_ATTR}"
        ws.cell(ROW_RESTE, c).fill = fp(SAND)
        ws.cell(ROW_RESTE, c).font = ff(TEXT, True, 9)
        ws.cell(ROW_RESTE, c).alignment = fa()
        ws.cell(ROW_RESTE, c).border = bdr
    sc(ws.cell(ROW_RESTE, COL_NOMIN),  None, SAND, TEXT, False, "center", 9)
    sc(ws.cell(ROW_RESTE, COL_CONGE),  None, SAND, TEXT, False, "center", 9)
    sc(ws.cell(ROW_RESTE, COL_DIFF),   None, SAND, TEXT, False, "center", 9)

    return ws


# ═══════════════════════════════════════════════════════════════
# DÉFINITION DES POSTES PAR MATIÈRE
# (group_label, slot_label, hours, type)
# type: std=cours normal | coe=co-enseignement | sect=sectoriel/specifique
# ═══════════════════════════════════════════════════════════════

def S(g, l, h, t="std"): return (g, l, h, t)

FRANCAIS = [
    S("OBSERVATION",        "OBSa\n(6P)",        6),
    S("OBSERVATION",        "OBSb\n(6P)",        6),
    S("OBSERVATION",        "Co-ens OBS\n(6P)",  6, "coe"),
    S("ORIENTATION",        "ORa\n(5P)",         5),
    S("ORIENTATION",        "ORb\n(5P)",         5),
    S("ORIENTATION",        "Co-ens OR\n(5P)",   5, "coe"),
    S("OR — Supplément T8", "ORa T8\n(1P)",      1, "sect"),
    S("OR — Supplément T8", "ORb T8\n(1P)",      1, "sect"),
    S("P2 — Gr.1\nP2A + P2B", "P2A\n(4P)",        4),
    S("P2 — Gr.1\nP2A + P2B", "P2B\n(4P)",        4),
    S("P2 — Gr.1\nP2A + P2B", "Co-ens G1\n(5P)", 5, "coe"),
    S("P2 — Gr.1\nP2A + P2B", "Histoire\nsect.A (1P)", 1, "sect"),
    S("P2 — Gr.2\nP2C + P2D", "P2C\n(4P)",        4),
    S("P2 — Gr.2\nP2C + P2D", "P2D\n(4P)",        4),
    S("P2 — Gr.2\nP2C + P2D", "Co-ens G2\n(5P)", 5, "coe"),
    S("P2 — Gr.2\nP2C + P2D", "Histoire\nsect.A (1P)", 1, "sect"),
    S("P2 — Gr.3\nP2E",        "P2E\n(4P)",       4),
    S("P2 — Gr.3\nP2E",        "Co-ens G3\n(5P)", 5, "coe"),
    S("P3 — Gr.1\nP3A",        "P3A\n(4P)",       4),
    S("P3 — Gr.1\nP3A",        "Co-ens\n(4P)",    4, "coe"),
    S("P3 — Gr.2\nP3B + P3C",  "P3B\n(4P)",     4),
    S("P3 — Gr.2\nP3B + P3C",  "P3C\n(4P)",     4),
    S("P3 — Gr.2\nP3B + P3C",  "Co-ens\n(4P)",  4, "coe"),
    S("P3 — Gr.3\nP3D + P3E",  "P3D\n(4P)",     4),
    S("P3 — Gr.3\nP3D + P3E",  "P3E\n(4P)",     4),
    S("P3 — Gr.3\nP3D + P3E",  "Co-ens\n(4P)",  4, "coe"),
]

MATHS = [
    S("OBSERVATION",        "OBSa\n(6P)",        6),
    S("OBSERVATION",        "OBSb\n(6P)",        6),
    S("OBSERVATION",        "Co-ens OBS\n(6P)",  6, "coe"),
    S("ORIENTATION",        "ORa\n(5P)",         5),
    S("ORIENTATION",        "ORb\n(5P)",         5),
    S("ORIENTATION",        "Co-ens OR\n(5P)",   5, "coe"),
    S("OR — Supplément T8", "ORa T8\n(1P)",      1, "sect"),
    S("OR — Supplément T8", "ORb T8\n(1P)",      1, "sect"),
    S("P2 — Gr.1\nP2A + P2B", "Slot A\n(4P)",   4),
    S("P2 — Gr.1\nP2A + P2B", "Slot B\n(4P)",   4),
    S("P2 — Gr.1\nP2A + P2B", "Co-ens G1\n(4P)",4, "coe"),
    S("P2 — Gr.1\nP2A + P2B", "Math++\nsect. (1P)", 1, "sect"),
    S("P2 — Gr.2\nP2C + P2D", "Slot A\n(4P)",   4),
    S("P2 — Gr.2\nP2C + P2D", "Slot B\n(4P)",   4),
    S("P2 — Gr.2\nP2C + P2D", "Co-ens G2\n(4P)",4, "coe"),
    S("P2 — Gr.2\nP2C + P2D", "Math++\nsect. (1P)", 1, "sect"),
    S("P2 — Gr.3\nP2E",        "P2E\n(4P)",       4),
    S("P2 — Gr.3\nP2E",        "Co-ens G3\n(4P)", 4, "coe"),
    S("P3 — Gr.1\nP3A",        "P3A\n(4P)",       4),
    S("P3 — Gr.1\nP3A",        "Co-ens\n(4P)",    4, "coe"),
    S("P3 — Gr.2\nP3B + P3C",  "P3B\n(4P)",       4),
    S("P3 — Gr.2\nP3B + P3C",  "P3C\n(4P)",       4),
    S("P3 — Gr.2\nP3B + P3C",  "Co-ens P3C\n(4P)",4, "coe"),
    S("P3 — Gr.3\nP3D + P3E",  "P3D\n(4P)",       4),
    S("P3 — Gr.3\nP3D + P3E",  "P3E\n(4P)",       4),
    S("P3 — Gr.3\nP3D + P3E",  "Co-ens P3E\n(4P)",4, "coe"),
]

INFORMATIQUE = [
    S("OBSERVATION",        "OBSa\n(2P)",        2),
    S("OBSERVATION",        "OBSb\n(2P)",        2),
    S("ORIENTATION",        "ORa\n(2P)",         2),
    S("ORIENTATION",        "ORb\n(1P)",         1),
    S("P2 — Gr.1\nP2A + P2B", "Slot A\n(1P)",   1),
    S("P2 — Gr.1\nP2A + P2B", "Slot B\n(1P)",   1),
    S("P2 — Gr.1\nP2A + P2B", "Info++ A+E\n(1P)",1,"sect"),
    S("P2 — Gr.2\nP2C + P2D", "Slot A\n(1P)",   1),
    S("P2 — Gr.2\nP2C + P2D", "Slot B\n(1P)",   1),
    S("P2 — Gr.2\nP2C + P2D", "Info++ A+E\n(1P)",1,"sect"),
    S("P2 — Gr.3\nP2E",        "Slot A\n(1P)",  1),
    S("P2 — Gr.3\nP2E",        "Slot B\n(1P)",  1),
    S("P2 — Gr.3\nP2E",        "Info++ A\n(1P)",1,"sect"),
    S("P3 — Gr.1\nP3A",        "Slot A\n(2P)",  2),
    S("P3 — Gr.1\nP3A",        "Slot B\n(2P)",  2),
    S("P3 — Gr.1\nP3A",        "Co-ens\n(2P)",  2,"coe"),
    S("P3 — Gr.2\nP3B + P3C",  "P3B\n(1P)",     1),
    S("P3 — Gr.2\nP3B + P3C",  "P3C\n(1P)",     1),
    S("P3 — Gr.3\nP3D + P3E",  "P3D\n(1P)",     1),
    S("P3 — Gr.3\nP3D + P3E",  "P3E\n(1P)",     1),
]

EPS = [
    S("OBSERVATION",        "OBSa\n(2P)",        2),
    S("OBSERVATION",        "OBSb\n(2P)",        2),
    S("OBSERVATION",        "Co-ens OBS\n(2P)",  2,"coe"),
    S("ORIENTATION\n(+Natation)", "ORa EPS\n(2P)",    2),
    S("ORIENTATION\n(+Natation)", "ORb EPS\n(2P)",    2),
    S("ORIENTATION\n(+Natation)", "Co-ens EPS\n(2P)", 2,"coe"),
    S("ORIENTATION\n(+Natation)", "ORa Natation\n(2P)",2,"sect"),
    S("ORIENTATION\n(+Natation)", "ORb Natation\n(2P)",2,"sect"),
    S("ORIENTATION\n(+Natation)", "Co-ens Nat.\n(2P)", 2,"coe"),
    S("P2 — Gr.1\nP2A + P2B", "Slot A\n(2P)",   2),
    S("P2 — Gr.1\nP2A + P2B", "Slot B\n(2P)",   2),
    S("P2 — Gr.1\nP2A + P2B", "Co-ens\n(2P)",   2,"coe"),
    S("P2 — Gr.2\nP2C + P2D", "Slot A\n(2P)",   2),
    S("P2 — Gr.2\nP2C + P2D", "Slot B\n(2P)",   2),
    S("P2 — Gr.2\nP2C + P2D", "Co-ens\n(2P)",   2,"coe"),
    S("P2 — Gr.3\nP2E",        "Slot A\n(2P)",  2),
    S("P2 — Gr.3\nP2E",        "Slot B\n(2P)",  2),
    S("P2 — Gr.3\nP2E",        "Co-ens\n(2P)",  2,"coe"),
    S("P3 — Gr.1\nP3A",        "Slot A\n(2P)",  2),
    S("P3 — Gr.1\nP3A",        "Slot B\n(2P)",  2),
    S("P3 — Gr.2\nP3B + P3C",  "P3B\n(2P)",     2),
    S("P3 — Gr.2\nP3B + P3C",  "P3C\n(2P)",     2),
    S("P3 — Gr.2\nP3B + P3C",  "Co-ens\n(2P)",  2,"coe"),
    S("P3 — Gr.3\nP3D + P3E",  "P3D\n(2P)",     2),
    S("P3 — Gr.3\nP3D + P3E",  "P3E\n(2P)",     2),
    S("P3 — Gr.3\nP3D + P3E",  "Co-ens\n(2P)",  2,"coe"),
]

CPC = [
    S("OBSERVATION",          "OBSa\n(1P)",  1),
    S("OBSERVATION",          "OBSb\n(1P)",  1),
    S("ORIENTATION",          "ORa\n(1P)",   1),
    S("ORIENTATION",          "ORb\n(1P)",   1),
    S("PHASE 2\n(5 classes)", "P2A\n(1P)",   1),
    S("PHASE 2\n(5 classes)", "P2B\n(1P)",   1),
    S("PHASE 2\n(5 classes)", "P2C\n(1P)",   1),
    S("PHASE 2\n(5 classes)", "P2D\n(1P)",   1),
    S("PHASE 2\n(5 classes)", "P2E\n(1P)",   1),
    S("PHASE 3\n(5 classes)", "P3A\n(1P)",   1),
    S("PHASE 3\n(5 classes)", "P3B\n(1P)",   1),
    S("PHASE 3\n(5 classes)", "P3C\n(1P)",   1),
    S("PHASE 3\n(5 classes)", "P3D\n(1P)",   1),
    S("PHASE 3\n(5 classes)", "P3E\n(1P)",   1),
]

ED_MUS = [
    S("OBSERVATION", "OBSa\n(1P)", 1),
    S("OBSERVATION", "OBSb\n(1P)", 1),
    S("ORIENTATION", "ORa\n(2P)",  2),
    S("ORIENTATION", "ORb\n(1P)",  1),
]

ED_PLAS = [
    S("OBSERVATION", "OBSa\n(1P)", 1),
    S("OBSERVATION", "OBSb\n(1P)", 1),
    S("ORIENTATION", "ORa\n(1P)",  1),
    S("ORIENTATION", "ORb\n(1P)",  1),
]

ED_SOC = [
    S("OBSERVATION",          "OBSa\n(1P)",  1),
    S("OBSERVATION",          "OBSb\n(1P)",  1),
    S("ORIENTATION",          "ORa\n(1P)",   1),
    S("ORIENTATION",          "ORb\n(1P)",   1),
    S("PHASE 2\n(5 classes)", "P2A\n(1P)",   1),
    S("PHASE 2\n(5 classes)", "P2B\n(1P)",   1),
    S("PHASE 2\n(5 classes)", "P2C\n(1P)",   1),
    S("PHASE 2\n(5 classes)", "P2D\n(1P)",   1),
    S("PHASE 2\n(5 classes)", "P2E\n(1P)",   1),
    S("PHASE 3\n(5 classes)", "P3A\n(1P)",   1),
    S("PHASE 3\n(5 classes)", "P3B\n(1P)",   1),
    S("PHASE 3\n(5 classes)", "P3C\n(1P)",   1),
    S("PHASE 3\n(5 classes)", "P3D\n(1P)",   1),
    S("PHASE 3\n(5 classes)", "P3E\n(1P)",   1),
]

TP_BOIS = [
    S("OBSERVATION",    "OBSa\n(5P)",        5),
    S("OBSERVATION",    "OBSb\n(5P)",        5),
    S("OBSERVATION",    "Co-ens OBSa\n(5P)", 5, "coe"),
    S("OR",             "ORb\n(13P)",         13),
    S("OR",             "LP ORb\n(1P)",        1, "sect"),
    S("OR",             "THS ORb\n(2P)",       2, "sect"),
    S("P2 — P2A\n(Bois 1)", "TP Bois\n(17P)", 17),
    S("P2 — P2A\n(Bois 1)", "LP\n(1P)",        1, "sect"),
    S("P2 — P2A\n(Bois 1)", "THS\n(2P)",       2, "sect"),
    S("P2 — P2B\n(Bois 2)", "TP Bois\n(17P)", 17),
    S("P2 — P2B\n(Bois 2)", "Co-ens\n(17P)",  17,"coe"),
    S("P2 — P2B\n(Bois 2)", "LP\n(1P)",       1,"sect"),
    S("P2 — P2B\n(Bois 2)", "THS\n(2P)",      2,"sect"),
    S("P3 — P3D + P3E",     "P3D TP\n(17P)",  17),
    S("P3 — P3D + P3E",     "P3E TP\n(17P)",  17),
    S("P3 — P3D + P3E",     "LP\n(1P chac.)", 2,"sect"),
    S("P3 — P3D + P3E",     "THS\n(2P chac.)",4,"sect"),
]

TP_AM = [
    S("OBSERVATION",    "OBSa\n(5P)",       5),
    S("OBSERVATION",    "OBSb\n(5P)",       5),
    S("OBSERVATION",    "Co-ens OBSa\n(5P)",5,"coe"),
    S("OBSERVATION",    "Co-ens EFS\n(5P)", 5,"coe"),
    S("ORIENTATION",    "ORa TP\n(12P)",    12),
    S("ORIENTATION",    "ORa Hab.\n(3P)",   3,"sect"),
    S("P2 — P2D\n(Arts men.)", "TP AM\n(15P)",  15),
    S("P2 — P2D\n(Arts men.)", "Hab.\n(5P)",    5,"sect"),
    S("P2 — P2D\n(Arts men.)", "EFS\n(1P)",     1,"sect"),
    S("P2 — P2D\n(Arts men.)", "Co-ens EFS\n(1P)",1,"coe"),
    S("P2 — P2E\n(Services)",  "TP AM\n(17P)",  17),
    S("P2 — P2E\n(Services)",  "Hab.\n(3P)",    3,"sect"),
    S("P3 — P3A",              "TP AM\n(17P)",  17),
    S("P3 — P3A",              "Hab.\n(5P)",    5,"sect"),
]

TP_MAG = [
    S("OBSERVATION",    "OBSa\n(5P)",       5),
    S("OBSERVATION",    "OBSb\n(5P)",       5),
    S("OBSERVATION",    "Co-ens OBSa\n(5P)",5,"coe"),
    S("ORIENTATION",    "ORa TP\n(12P)",    12),
    S("ORIENTATION",    "ORa Sc.eco\n(2P)", 2,"sect"),
    S("ORIENTATION",    "ORa Neerl.\n(1P)", 1,"sect"),
    S("P2 — P2C",       "TP Mag.\n(17P)",   17),
    S("P2 — P2C",       "Co-ens\n(17P)",    17,"coe"),
    S("P2 — P2C",       "Sc.eco\n(2P)",     2,"sect"),
    S("P2 — P2C",       "Neerl.\n(1P)",     1,"sect"),
    S("P3 — P3C",       "TP Mag.\n(17P)",   17),
    S("P3 — P3C",       "Sc.eco\n(2P)",     2,"sect"),
    S("P3 — P3D",       "TP Mag.\n(17P)",   17),
    S("P3 — P3D",       "Co-ens\n(17P)",    17,"coe"),
    S("P3 — P3D",       "Sc.eco\n(2P)",     2,"sect"),
]

TP_SERI = [
    S("P3B + P3C\n(Serigraphie 1)", "P3B TP\n(16P)", 16),
    S("P3B + P3C\n(Serigraphie 1)", "P3C TP\n(16P)", 16),
    S("P3B + P3C\n(Serigraphie 1)", "P3B TM\n(4P)",  4,"sect"),
    S("P3B + P3C\n(Serigraphie 1)", "P3C TM\n(4P)",  4,"sect"),
    S("P3D\n(Serigraphie 2)",        "P3D TP\n(16P)", 16),
    S("P3D\n(Serigraphie 2)",        "P3D TM\n(4P)",  4,"sect"),
]

GDP = [
    S("PHASE 3 — Gestion de projet\n(2P par classe)", "P3A\n(2P)", 2),
    S("PHASE 3 — Gestion de projet\n(2P par classe)", "P3B\n(2P)", 2),
    S("PHASE 3 — Gestion de projet\n(2P par classe)", "P3C\n(2P)", 2),
    S("PHASE 3 — Gestion de projet\n(2P par classe)", "P3D\n(2P)", 2),
    S("PHASE 3 — Gestion de projet\n(2P par classe)", "P3E\n(2P)", 2),
]

# ═══════════════════════════════════════════════════════════════
# CONSTRUCTION DU CLASSEUR
# ═══════════════════════════════════════════════════════════════
wb = Workbook()
wb.remove(wb.active)

build_sheet(wb, "FRANCAIS",         "FRANCAIS — Choix des heures 2026-2027",        FRANCAIS)
build_sheet(wb, "MATHEMATIQUES",    "MATHEMATIQUES — Choix des heures 2026-2027",   MATHS)
build_sheet(wb, "INFORMATIQUE",     "INFORMATIQUE — Choix des heures 2026-2027",    INFORMATIQUE)
build_sheet(wb, "EPS & NATATION",   "EPS & NATATION — Choix des heures 2026-2027",  EPS)
build_sheet(wb, "CPC",              "CPC — Choix des heures 2026-2027",                CPC)
build_sheet(wb, "ED MUSICALE",      "ÉDUCATION MUSICALE — Choix des heures 2026-2027", ED_MUS)
build_sheet(wb, "ED PLASTIQUE",     "ÉDUCATION PLASTIQUE — Choix des heures 2026-2027",ED_PLAS)
build_sheet(wb, "ED SOCIALE",       "ÉDUCATION SOCIALE — Choix des heures 2026-2027",  ED_SOC)
build_sheet(wb, "TP BOIS",          "TP BOIS — Choix des heures 2026-2027",         TP_BOIS)
build_sheet(wb, "TP ARTS MENAGER",  "TP ARTS MENAGER — Choix des heures 2026-2027", TP_AM)
build_sheet(wb, "TP MAGASIN",       "TP MAGASIN — Choix des heures 2026-2027",      TP_MAG)
build_sheet(wb, "TP SERIGRAPHIE",   "TP SERIGRAPHIE — Choix des heures 2026-2027",  TP_SERI)
build_sheet(wb, "GESTION DE PROJET","GESTION DE PROJET — Choix des heures 2026-2027", GDP)

out = os.path.join(os.path.expanduser("~"), "Documents",
    "Organisation année scolaire 26.27",
    "Construction logique horaire",
    "Choix_heures_26-27.xlsx")
wb.save(out)
print("Saved:", out)
print("Onglets:", wb.sheetnames)
