from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

# Palette EPEP Ixelles
NIGHT = "004A47"
DEEP  = "006B68"
TEAL  = "00928E"
PALE  = "E0F4F3"
BG    = "F7F5F2"
SAND  = "E8DCC8"
WHITE = "FFFFFF"
TEXT  = "2C2C2C"
GREY  = "6B6B6B"

def fill(color): return PatternFill("solid", fgColor=color)
def font(color=TEXT, bold=False, size=9): return Font(name="Arial", color=color, bold=bold, size=size)
def align(h="center", v="center", wrap=False): return Alignment(horizontal=h, vertical=v, wrap_text=wrap)

thin = Side(border_style="thin", color="CCCCCC")
border = Border(left=thin, right=thin, top=thin, bottom=thin)

def style(cell, value, fgColor=WHITE, fontColor=TEXT, bold=False, halign="center", size=9, wrap=False):
    cell.value = value
    cell.fill = fill(fgColor)
    cell.font = font(fontColor, bold, size)
    cell.alignment = align(halign, "center", wrap)
    cell.border = border

def title_row(ws, row, text, ncols):
    ws.row_dimensions[row].height = 22
    for c in range(1, ncols+1):
        style(ws.cell(row, c), "" if c > 1 else text, fgColor=NIGHT, fontColor=WHITE, bold=True, size=12, halign="left")
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncols)

def section_row(ws, row, text, ncols):
    ws.row_dimensions[row].height = 18
    for c in range(1, ncols+1):
        style(ws.cell(row, c), "" if c > 1 else text, fgColor=DEEP, fontColor=WHITE, bold=True, size=10, halign="left")
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncols)

def group_row(ws, row, text, ncols):
    ws.row_dimensions[row].height = 16
    for c in range(1, ncols+1):
        style(ws.cell(row, c), "" if c > 1 else text, fgColor=TEAL, fontColor=WHITE, bold=True, size=9, halign="left")
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncols)

def header_row(ws, row, headers):
    ws.row_dimensions[row].height = 30
    for c, h in enumerate(headers, 1):
        style(ws.cell(row, c), h, fgColor=NIGHT, fontColor=WHITE, bold=True, size=9, wrap=True)

def data_row(ws, row, cols_data, even=False):
    ws.row_dimensions[row].height = 15
    bg = PALE if even else WHITE
    for c, v in enumerate(cols_data, 1):
        halign = "left" if c <= 2 else "center"
        display = "—" if (isinstance(v, (int, float)) and v == 0) else v
        style(ws.cell(row, c), display, fgColor=bg, fontColor=TEXT, halign=halign)

def subtotal_row(ws, row, cols_data):
    ws.row_dimensions[row].height = 16
    for c, v in enumerate(cols_data, 1):
        halign = "left" if c <= 2 else "center"
        display = "—" if (isinstance(v, (int, float)) and v == 0) else v
        style(ws.cell(row, c), display, fgColor=PALE, fontColor=NIGHT, bold=True, halign=halign)

def total_row(ws, row, cols_data, ncols):
    ws.row_dimensions[row].height = 18
    for c, v in enumerate(cols_data, 1):
        halign = "left" if c <= 2 else "center"
        display = "—" if (isinstance(v, (int, float)) and v == 0) else v
        style(ws.cell(row, c), display, fgColor=NIGHT, fontColor=WHITE, bold=True, size=10, halign=halign)

def set_col_widths(ws, widths):
    for c, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(c)].width = w

# ─────────────────────────────────────────────────────────────────────
# DONNÉES
# ─────────────────────────────────────────────────────────────────────

# Classe names (cols 1-14 in source)
CLASSES = ["OBSa","OBSb","ORa","ORb","P2A","P2B","P2C","P2D","P2E","P3A","P3B","P3C","P3D","P3E"]

# Raw data from projection (indexed by class position 0-13)
RAW = {
    "CPC commun":        [1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    "EPS":               [2,2,2,2,2,2,2,2,2,2,2,2,2,2],
    "COE EPS":           [2,0,2,0,2,0,2,0,2,0,2,0,2,0],
    "Natation":          [0,0,2,2,0,0,0,0,0,0,0,0,0,0],
    "COE Natation":      [0,0,2,0,0,0,0,0,0,0,0,0,0,0],
    "Educ. musicale":    [1,1,2,1,0,0,0,0,0,0,0,0,0,0],
    "Educ. plastique":   [1,1,1,1,0,0,0,0,0,0,0,0,0,0],
    "Educ. sociale":     [1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    "Français":          [6,6,5,5,4,4,4,4,4,4,4,4,4,4],
    "Français+++":       [0,0,0,0,0,1,1,1,1,0,0,0,0,0],
    "Co-ens. Français":  [6,0,5,0,5,0,5,0,5,12,0,0,0,0],
    "Français T8":       [0,0,1,1,0,0,0,0,0,0,0,0,0,0],
    "Français-Histoire": [0,0,0,0,1,0,1,0,0,0,0,0,0,0],
    "Mathématiques":     [6,6,5,5,4,4,4,4,4,4,4,4,4,4],
    "Mathématiques++":   [0,0,0,0,1,0,1,0,0,0,0,0,0,0],
    "Co-ens. Math":      [6,0,5,0,4,0,4,0,4,12,0,0,0,0],
    "Mathématiques T8":  [0,0,1,1,0,0,0,0,0,0,0,0,0,0],
    "Informatique":      [2,2,2,1,1,1,1,1,1,2,2,1,1,1],
    "Informatique++":    [0,0,0,0,1,1,1,0,0,0,0,0,0,0],
    "Gestion de projet": [0,0,0,0,0,0,0,0,0,2,2,2,2,2],
    "Néerlandais":       [0,0,1,0,0,0,1,0,0,0,0,0,0,0],
    "Sciences éco.":     [0,0,2,0,0,0,2,0,0,0,0,0,0,0],
}

def d(course, classe):
    idx = CLASSES.index(classe)
    return RAW[course][idx]

def total_section(courses, classes):
    return sum(d(c, cl) for c in courses for cl in classes)

def row_total(courses, classe):
    return sum(d(c, classe) for c in courses)

wb = Workbook()
wb.remove(wb.active)

# ═══════════════════════════════════════════════════════════════════════
# ONGLET 1 — FRANÇAIS
# ═══════════════════════════════════════════════════════════════════════
ws = wb.create_sheet("FRANÇAIS")
COLS_FR = ["Groupe", "Classe", "Français", "Co-ens. Fr", "Français+++", "Fr-Histoire", "Fr T8", "TOTAL"]
set_col_widths(ws, [22, 10, 11, 12, 12, 13, 8, 9])
NC = len(COLS_FR)

r = 1
title_row(ws, r, "FRANÇAIS — Projection 2026-2027", NC); r+=1
ws.row_dimensions[r].height = 6; r+=1
header_row(ws, r, COLS_FR); r+=1

courses_fr = ["Français","Co-ens. Français","Français+++","Français-Histoire","Français T8"]

def fr_row(ws, r, classe, even=False):
    fr = d("Français", classe)
    coe = d("Co-ens. Français", classe)
    pp  = d("Français+++", classe)
    fh  = d("Français-Histoire", classe)
    t8  = d("Français T8", classe)
    tot = fr+coe+pp+fh+t8
    data_row(ws, r, ["", classe, fr, coe, pp, fh, t8, tot], even)

def fr_sub(ws, r, label, classes):
    v = [sum(d(c, cl) for cl in classes) for c in ["Français","Co-ens. Français","Français+++","Français-Histoire","Français T8"]]
    subtotal_row(ws, r, [label, "", v[0], v[1], v[2], v[3], v[4], sum(v)])

# OBS
section_row(ws, r, "OBSERVATION", NC); r+=1
group_row(ws, r, "Groupe OBS — OBSa + OBSb", NC); r+=1
fr_row(ws, r, "OBSa"); r+=1
fr_row(ws, r, "OBSb", True); r+=1
fr_sub(ws, r, "Sous-total OBS", ["OBSa","OBSb"]); r+=1

# OR
section_row(ws, r, "ORIENTATION", NC); r+=1
group_row(ws, r, "Groupe OR — ORa + ORb", NC); r+=1
fr_row(ws, r, "ORa"); r+=1
fr_row(ws, r, "ORb", True); r+=1
fr_sub(ws, r, "Sous-total OR", ["ORa","ORb"]); r+=1

# P2
section_row(ws, r, "PHASE 2", NC); r+=1
group_row(ws, r, "Groupe 1 — P2A + P2B", NC); r+=1
fr_row(ws, r, "P2A"); r+=1
fr_row(ws, r, "P2B", True); r+=1
fr_sub(ws, r, "Sous-total Gr.1", ["P2A","P2B"]); r+=1
group_row(ws, r, "Groupe 2 — P2C + P2D", NC); r+=1
fr_row(ws, r, "P2C"); r+=1
fr_row(ws, r, "P2D", True); r+=1
fr_sub(ws, r, "Sous-total Gr.2", ["P2C","P2D"]); r+=1
group_row(ws, r, "Groupe 3 — P2E", NC); r+=1
fr_row(ws, r, "P2E"); r+=1
fr_sub(ws, r, "Sous-total Gr.3", ["P2E"]); r+=1

# P3
section_row(ws, r, "PHASE 3", NC); r+=1
group_row(ws, r, "Groupe 1 — P3A (co-ens. renforcé)", NC); r+=1
fr_row(ws, r, "P3A"); r+=1
fr_sub(ws, r, "Sous-total Gr.1", ["P3A"]); r+=1
group_row(ws, r, "Groupe 2 — P3B + P3C", NC); r+=1
fr_row(ws, r, "P3B"); r+=1
fr_row(ws, r, "P3C", True); r+=1
fr_sub(ws, r, "Sous-total Gr.2", ["P3B","P3C"]); r+=1
group_row(ws, r, "Groupe 3 — P3D + P3E", NC); r+=1
fr_row(ws, r, "P3D"); r+=1
fr_row(ws, r, "P3E", True); r+=1
fr_sub(ws, r, "Sous-total Gr.3", ["P3D","P3E"]); r+=1

# Total
all_cl = CLASSES
v = [sum(d(c, cl) for cl in all_cl) for c in ["Français","Co-ens. Français","Français+++","Français-Histoire","Français T8"]]
total_row(ws, r, ["TOTAL GÉNÉRAL", "", v[0], v[1], v[2], v[3], v[4], sum(v)], NC); r+=1

ws.freeze_panes = "A4"

# ═══════════════════════════════════════════════════════════════════════
# ONGLET 2 — MATHÉMATIQUES
# ═══════════════════════════════════════════════════════════════════════
ws = wb.create_sheet("MATHÉMATIQUES")
COLS_MA = ["Groupe", "Classe", "Maths", "Co-ens. Math", "Maths++", "Maths T8", "TOTAL"]
set_col_widths(ws, [22, 10, 10, 13, 10, 9, 9])
NC = len(COLS_MA)

r = 1
title_row(ws, r, "MATHÉMATIQUES — Projection 2026-2027", NC); r+=1
ws.row_dimensions[r].height = 6; r+=1
header_row(ws, r, COLS_MA); r+=1

def ma_row(ws, r, classe, even=False):
    ma = d("Mathématiques", classe)
    coe = d("Co-ens. Math", classe)
    pp  = d("Mathématiques++", classe)
    t8  = d("Mathématiques T8", classe)
    tot = ma+coe+pp+t8
    data_row(ws, r, ["", classe, ma, coe, pp, t8, tot], even)

def ma_sub(ws, r, label, classes):
    v = [sum(d(c, cl) for cl in classes) for c in ["Mathématiques","Co-ens. Math","Mathématiques++","Mathématiques T8"]]
    subtotal_row(ws, r, [label, "", v[0], v[1], v[2], v[3], sum(v)])

section_row(ws, r, "OBSERVATION", NC); r+=1
group_row(ws, r, "Groupe OBS — OBSa + OBSb", NC); r+=1
ma_row(ws, r, "OBSa"); r+=1
ma_row(ws, r, "OBSb", True); r+=1
ma_sub(ws, r, "Sous-total OBS", ["OBSa","OBSb"]); r+=1

section_row(ws, r, "ORIENTATION", NC); r+=1
group_row(ws, r, "Groupe OR — ORa + ORb", NC); r+=1
ma_row(ws, r, "ORa"); r+=1
ma_row(ws, r, "ORb", True); r+=1
ma_sub(ws, r, "Sous-total OR", ["ORa","ORb"]); r+=1

section_row(ws, r, "PHASE 2", NC); r+=1
group_row(ws, r, "Groupe 1 — P2A + P2B", NC); r+=1
ma_row(ws, r, "P2A"); r+=1
ma_row(ws, r, "P2B", True); r+=1
ma_sub(ws, r, "Sous-total Gr.1", ["P2A","P2B"]); r+=1
group_row(ws, r, "Groupe 2 — P2C + P2D", NC); r+=1
ma_row(ws, r, "P2C"); r+=1
ma_row(ws, r, "P2D", True); r+=1
ma_sub(ws, r, "Sous-total Gr.2", ["P2C","P2D"]); r+=1
group_row(ws, r, "Groupe 3 — P2E", NC); r+=1
ma_row(ws, r, "P2E"); r+=1
ma_sub(ws, r, "Sous-total Gr.3", ["P2E"]); r+=1

section_row(ws, r, "PHASE 3", NC); r+=1
group_row(ws, r, "Groupe 1 — P3A (co-ens. renforcé)", NC); r+=1
ma_row(ws, r, "P3A"); r+=1
ma_sub(ws, r, "Sous-total Gr.1", ["P3A"]); r+=1
group_row(ws, r, "Groupe 2 — P3B + P3C", NC); r+=1
ma_row(ws, r, "P3B"); r+=1
ma_row(ws, r, "P3C", True); r+=1
ma_sub(ws, r, "Sous-total Gr.2", ["P3B","P3C"]); r+=1
group_row(ws, r, "Groupe 3 — P3D + P3E", NC); r+=1
ma_row(ws, r, "P3D"); r+=1
ma_row(ws, r, "P3E", True); r+=1
ma_sub(ws, r, "Sous-total Gr.3", ["P3D","P3E"]); r+=1

v = [sum(d(c, cl) for cl in CLASSES) for c in ["Mathématiques","Co-ens. Math","Mathématiques++","Mathématiques T8"]]
total_row(ws, r, ["TOTAL GÉNÉRAL", "", v[0], v[1], v[2], v[3], sum(v)], NC); r+=1
ws.freeze_panes = "A4"

# ═══════════════════════════════════════════════════════════════════════
# ONGLET 3 — INFORMATIQUE
# ═══════════════════════════════════════════════════════════════════════
ws = wb.create_sheet("INFORMATIQUE")
COLS_IN = ["Groupe", "Classe", "Informatique", "Informatique++", "TOTAL"]
set_col_widths(ws, [22, 10, 14, 15, 9])
NC = len(COLS_IN)

r = 1
title_row(ws, r, "INFORMATIQUE — Projection 2026-2027", NC); r+=1
ws.row_dimensions[r].height = 6; r+=1
header_row(ws, r, COLS_IN); r+=1

def in_row(ws, r, classe, even=False):
    i  = d("Informatique", classe)
    pp = d("Informatique++", classe)
    data_row(ws, r, ["", classe, i, pp, i+pp], even)

def in_sub(ws, r, label, classes):
    v = [sum(d(c, cl) for cl in classes) for c in ["Informatique","Informatique++"]]
    subtotal_row(ws, r, [label, "", v[0], v[1], sum(v)])

section_row(ws, r, "OBSERVATION", NC); r+=1
group_row(ws, r, "Groupe OBS — OBSa + OBSb", NC); r+=1
in_row(ws, r, "OBSa"); r+=1
in_row(ws, r, "OBSb", True); r+=1
in_sub(ws, r, "Sous-total OBS", ["OBSa","OBSb"]); r+=1

section_row(ws, r, "ORIENTATION", NC); r+=1
group_row(ws, r, "Groupe OR — ORa + ORb", NC); r+=1
in_row(ws, r, "ORa"); r+=1
in_row(ws, r, "ORb", True); r+=1
in_sub(ws, r, "Sous-total OR", ["ORa","ORb"]); r+=1

section_row(ws, r, "PHASE 2", NC); r+=1
group_row(ws, r, "Groupe 1 — P2A + P2B", NC); r+=1
in_row(ws, r, "P2A"); r+=1
in_row(ws, r, "P2B", True); r+=1
in_sub(ws, r, "Sous-total Gr.1", ["P2A","P2B"]); r+=1
group_row(ws, r, "Groupe 2 — P2C + P2D", NC); r+=1
in_row(ws, r, "P2C"); r+=1
in_row(ws, r, "P2D", True); r+=1
in_sub(ws, r, "Sous-total Gr.2", ["P2C","P2D"]); r+=1
group_row(ws, r, "Groupe 3 — P2E", NC); r+=1
in_row(ws, r, "P2E"); r+=1
in_sub(ws, r, "Sous-total Gr.3", ["P2E"]); r+=1

section_row(ws, r, "PHASE 3", NC); r+=1
group_row(ws, r, "P3A + P3B + P3C + P3D + P3E", NC); r+=1
for i, cl in enumerate(["P3A","P3B","P3C","P3D","P3E"]):
    in_row(ws, r, cl, i%2==1); r+=1
in_sub(ws, r, "Sous-total P3", ["P3A","P3B","P3C","P3D","P3E"]); r+=1

v = [sum(d(c, cl) for cl in CLASSES) for c in ["Informatique","Informatique++"]]
total_row(ws, r, ["TOTAL GÉNÉRAL", "", v[0], v[1], sum(v)], NC); r+=1
ws.freeze_panes = "A4"

# ═══════════════════════════════════════════════════════════════════════
# ONGLET 4 — EPS & NATATION
# ═══════════════════════════════════════════════════════════════════════
ws = wb.create_sheet("EPS & NATATION")
COLS_EP = ["Groupe", "Classe", "EPS", "Co-ens. EPS", "Natation", "Co-ens. Nat.", "TOTAL"]
set_col_widths(ws, [22, 10, 9, 12, 10, 13, 9])
NC = len(COLS_EP)

r = 1
title_row(ws, r, "EPS & NATATION — Projection 2026-2027", NC); r+=1
ws.row_dimensions[r].height = 6; r+=1
header_row(ws, r, COLS_EP); r+=1

def ep_row(ws, r, classe, even=False):
    e  = d("EPS", classe)
    ce = d("COE EPS", classe)
    n  = d("Natation", classe)
    cn = d("COE Natation", classe)
    data_row(ws, r, ["", classe, e, ce, n, cn, e+ce+n+cn], even)

def ep_sub(ws, r, label, classes):
    v = [sum(d(c, cl) for cl in classes) for c in ["EPS","COE EPS","Natation","COE Natation"]]
    subtotal_row(ws, r, [label, "", v[0], v[1], v[2], v[3], sum(v)])

section_row(ws, r, "OBSERVATION", NC); r+=1
group_row(ws, r, "Groupe OBS — OBSa + OBSb", NC); r+=1
ep_row(ws, r, "OBSa"); r+=1
ep_row(ws, r, "OBSb", True); r+=1
ep_sub(ws, r, "Sous-total OBS", ["OBSa","OBSb"]); r+=1

section_row(ws, r, "ORIENTATION (avec Natation)", NC); r+=1
group_row(ws, r, "Groupe OR — ORa + ORb", NC); r+=1
ep_row(ws, r, "ORa"); r+=1
ep_row(ws, r, "ORb", True); r+=1
ep_sub(ws, r, "Sous-total OR", ["ORa","ORb"]); r+=1

section_row(ws, r, "PHASE 2", NC); r+=1
for i, cl in enumerate(["P2A","P2B","P2C","P2D","P2E"]):
    ep_row(ws, r, cl, i%2==1); r+=1
ep_sub(ws, r, "Sous-total P2", ["P2A","P2B","P2C","P2D","P2E"]); r+=1

section_row(ws, r, "PHASE 3", NC); r+=1
for i, cl in enumerate(["P3A","P3B","P3C","P3D","P3E"]):
    ep_row(ws, r, cl, i%2==1); r+=1
ep_sub(ws, r, "Sous-total P3", ["P3A","P3B","P3C","P3D","P3E"]); r+=1

v = [sum(d(c, cl) for cl in CLASSES) for c in ["EPS","COE EPS","Natation","COE Natation"]]
total_row(ws, r, ["TOTAL GÉNÉRAL", "", v[0], v[1], v[2], v[3], sum(v)], NC); r+=1
ws.freeze_panes = "A4"

# ═══════════════════════════════════════════════════════════════════════
# ONGLET 5 — GÉNÉRAL (CPC, Éducations)
# ═══════════════════════════════════════════════════════════════════════
ws = wb.create_sheet("GÉNÉRAL")
COLS_GE = ["Groupe", "Classe", "CPC", "Éduc. musicale", "Éduc. plastique", "Éduc. sociale", "TOTAL"]
set_col_widths(ws, [22, 10, 8, 15, 16, 14, 9])
NC = len(COLS_GE)

r = 1
title_row(ws, r, "GÉNÉRAL — Projection 2026-2027", NC); r+=1
ws.row_dimensions[r].height = 6; r+=1
header_row(ws, r, COLS_GE); r+=1

def ge_row(ws, r, classe, even=False):
    cpc = d("CPC commun", classe)
    mu  = d("Educ. musicale", classe)
    pl  = d("Educ. plastique", classe)
    so  = d("Educ. sociale", classe)
    data_row(ws, r, ["", classe, cpc, mu, pl, so, cpc+mu+pl+so], even)

def ge_sub(ws, r, label, classes):
    v = [sum(d(c, cl) for cl in classes) for c in ["CPC commun","Educ. musicale","Educ. plastique","Educ. sociale"]]
    subtotal_row(ws, r, [label, "", v[0], v[1], v[2], v[3], sum(v)])

section_row(ws, r, "OBSERVATION", NC); r+=1
ge_row(ws, r, "OBSa"); r+=1
ge_row(ws, r, "OBSb", True); r+=1
ge_sub(ws, r, "Sous-total OBS", ["OBSa","OBSb"]); r+=1

section_row(ws, r, "ORIENTATION", NC); r+=1
ge_row(ws, r, "ORa"); r+=1
ge_row(ws, r, "ORb", True); r+=1
ge_sub(ws, r, "Sous-total OR", ["ORa","ORb"]); r+=1

section_row(ws, r, "PHASE 2", NC); r+=1
for i, cl in enumerate(["P2A","P2B","P2C","P2D","P2E"]):
    ge_row(ws, r, cl, i%2==1); r+=1
ge_sub(ws, r, "Sous-total P2", ["P2A","P2B","P2C","P2D","P2E"]); r+=1

section_row(ws, r, "PHASE 3", NC); r+=1
for i, cl in enumerate(["P3A","P3B","P3C","P3D","P3E"]):
    ge_row(ws, r, cl, i%2==1); r+=1
ge_sub(ws, r, "Sous-total P3", ["P3A","P3B","P3C","P3D","P3E"]); r+=1

v = [sum(d(c, cl) for cl in CLASSES) for c in ["CPC commun","Educ. musicale","Educ. plastique","Educ. sociale"]]
total_row(ws, r, ["TOTAL GÉNÉRAL", "", v[0], v[1], v[2], v[3], sum(v)], NC); r+=1
ws.freeze_panes = "A4"

# ═══════════════════════════════════════════════════════════════════════
# ONGLET 6 — TP BOIS
# ═══════════════════════════════════════════════════════════════════════
# TP Bois data: OBSa=5, OBSb=5, ORb=13, P2A=17, P2B=17, P3A=17, P3B=17 (cols 0-13)
# COE Bois: OBSa=5, P2B=17
# TP Bois LP: ORb=1, P2A=1, P2B=1, P3A=1, P3B=1
# TP Bois THS: ORb=2, P2A=2, P2B=2, P3A=2, P3B=2
TP_BOIS = {
    "OBSa": {"TP Bois":5,"COE Bois":5,"TP Bois L.P.":0,"TP Bois T.H.S.":0},
    "OBSb": {"TP Bois":5,"COE Bois":0,"TP Bois L.P.":0,"TP Bois T.H.S.":0},
    "ORa":  {"TP Bois":0,"COE Bois":0,"TP Bois L.P.":0,"TP Bois T.H.S.":0},
    "ORb":  {"TP Bois":13,"COE Bois":0,"TP Bois L.P.":1,"TP Bois T.H.S.":2},
    "P2A":  {"TP Bois":17,"COE Bois":0,"TP Bois L.P.":1,"TP Bois T.H.S.":2},
    "P2B":  {"TP Bois":17,"COE Bois":17,"TP Bois L.P.":1,"TP Bois T.H.S.":2},
    "P3A":  {"TP Bois":17,"COE Bois":0,"TP Bois L.P.":1,"TP Bois T.H.S.":2},
    "P3B":  {"TP Bois":17,"COE Bois":0,"TP Bois L.P.":1,"TP Bois T.H.S.":2},
}

ws = wb.create_sheet("TP BOIS")
COLS_TB = ["Groupe", "Classe", "TP Bois", "Co-ens. Bois", "TP LP", "TP THS", "TOTAL"]
set_col_widths(ws, [22, 10, 10, 14, 8, 9, 9])
NC = len(COLS_TB)

r = 1
title_row(ws, r, "TP BOIS — Projection 2026-2027", NC); r+=1
ws.row_dimensions[r].height = 6; r+=1
header_row(ws, r, COLS_TB); r+=1

def tb_row(ws, r, classe, even=False):
    if classe not in TP_BOIS: return
    tb = TP_BOIS[classe]["TP Bois"]
    co = TP_BOIS[classe]["COE Bois"]
    lp = TP_BOIS[classe]["TP Bois L.P."]
    th = TP_BOIS[classe]["TP Bois T.H.S."]
    data_row(ws, r, ["", classe, tb, co, lp, th, tb+co+lp+th], even)

section_row(ws, r, "OBSERVATION", NC); r+=1
tb_row(ws, r, "OBSa"); r+=1
tb_row(ws, r, "OBSb", True); r+=1
v = [sum(TP_BOIS.get(cl,{}).get(c,0) for cl in ["OBSa","OBSb"]) for c in ["TP Bois","COE Bois","TP Bois L.P.","TP Bois T.H.S."]]
subtotal_row(ws, r, ["Sous-total OBS","",v[0],v[1],v[2],v[3],sum(v)]); r+=1

section_row(ws, r, "ORIENTATION", NC); r+=1
tb_row(ws, r, "ORb"); r+=1
v = [TP_BOIS.get("ORb",{}).get(c,0) for c in ["TP Bois","COE Bois","TP Bois L.P.","TP Bois T.H.S."]]
subtotal_row(ws, r, ["Sous-total OR","",v[0],v[1],v[2],v[3],sum(v)]); r+=1

section_row(ws, r, "PHASE 2", NC); r+=1
tb_row(ws, r, "P2A"); r+=1
tb_row(ws, r, "P2B", True); r+=1
v = [sum(TP_BOIS.get(cl,{}).get(c,0) for cl in ["P2A","P2B"]) for c in ["TP Bois","COE Bois","TP Bois L.P.","TP Bois T.H.S."]]
subtotal_row(ws, r, ["Sous-total P2","",v[0],v[1],v[2],v[3],sum(v)]); r+=1

section_row(ws, r, "PHASE 3", NC); r+=1
tb_row(ws, r, "P3A"); r+=1
tb_row(ws, r, "P3B", True); r+=1
v = [sum(TP_BOIS.get(cl,{}).get(c,0) for cl in ["P3A","P3B"]) for c in ["TP Bois","COE Bois","TP Bois L.P.","TP Bois T.H.S."]]
subtotal_row(ws, r, ["Sous-total P3","",v[0],v[1],v[2],v[3],sum(v)]); r+=1

all_tb = ["OBSa","OBSb","ORb","P2A","P2B","P3A","P3B"]
v = [sum(TP_BOIS.get(cl,{}).get(c,0) for cl in all_tb) for c in ["TP Bois","COE Bois","TP Bois L.P.","TP Bois T.H.S."]]
total_row(ws, r, ["TOTAL GÉNÉRAL","",v[0],v[1],v[2],v[3],sum(v)], NC); r+=1
ws.freeze_panes = "A4"

# ═══════════════════════════════════════════════════════════════════════
# ONGLET 7 — TP ARTS MÉNAGER
# ═══════════════════════════════════════════════════════════════════════
# TP Arts ménager: OBSa=5, OBSb=5, ORa=12, P2D=15, P2E=17, P3A=17
# CO Arts ménager: OBSa=5
# TP Habillement: ORa=3, P2D=5, P2E=3, P3A=5
# Educ. fam. san.: P2D=1
# COE Educ. fam. san.: OBSa=5, P2D=1
TP_AM = {
    "OBSa": {"TP AM":5,"CO AM":5,"Hab.":0,"EFS":0,"COE EFS":5},
    "OBSb": {"TP AM":5,"CO AM":0,"Hab.":0,"EFS":0,"COE EFS":0},
    "ORa":  {"TP AM":12,"CO AM":0,"Hab.":3,"EFS":0,"COE EFS":0},
    "P2D":  {"TP AM":15,"CO AM":0,"Hab.":5,"EFS":1,"COE EFS":1},
    "P2E":  {"TP AM":17,"CO AM":0,"Hab.":3,"EFS":0,"COE EFS":0},
    "P3A":  {"TP AM":17,"CO AM":0,"Hab.":5,"EFS":0,"COE EFS":0},
}

ws = wb.create_sheet("TP ARTS MÉNAGER")
COLS_AM = ["Groupe", "Classe", "TP Arts mén.", "Co-ens. AM", "Habillement", "Éd. fam. san.", "Co-ens. EFS", "TOTAL"]
set_col_widths(ws, [22, 10, 13, 12, 13, 14, 13, 9])
NC = len(COLS_AM)

r = 1
title_row(ws, r, "TP ARTS MÉNAGER — Projection 2026-2027", NC); r+=1
ws.row_dimensions[r].height = 6; r+=1
header_row(ws, r, COLS_AM); r+=1

def am_row(ws, r, classe, even=False):
    if classe not in TP_AM: return
    am = TP_AM[classe]["TP AM"]
    co = TP_AM[classe]["CO AM"]
    ha = TP_AM[classe]["Hab."]
    ef = TP_AM[classe]["EFS"]
    ce = TP_AM[classe]["COE EFS"]
    data_row(ws, r, ["", classe, am, co, ha, ef, ce, am+co+ha+ef+ce], even)

for sec, cls in [("OBSERVATION",["OBSa","OBSb"]),("ORIENTATION",["ORa"]),("PHASE 2",["P2D","P2E"]),("PHASE 3",["P3A"])]:
    section_row(ws, r, sec, NC); r+=1
    for i, cl in enumerate(cls):
        am_row(ws, r, cl, i%2==1); r+=1
    v = [sum(TP_AM.get(cl,{}).get(c,0) for cl in cls) for c in ["TP AM","CO AM","Hab.","EFS","COE EFS"]]
    subtotal_row(ws, r, [f"Sous-total {sec[:3]}","",v[0],v[1],v[2],v[3],v[4],sum(v)]); r+=1

all_am = list(TP_AM.keys())
v = [sum(TP_AM[cl][c] for cl in all_am) for c in ["TP AM","CO AM","Hab.","EFS","COE EFS"]]
total_row(ws, r, ["TOTAL GÉNÉRAL","",v[0],v[1],v[2],v[3],v[4],sum(v)], NC); r+=1
ws.freeze_panes = "A4"

# ═══════════════════════════════════════════════════════════════════════
# ONGLET 8 — TP MAGASIN
# ═══════════════════════════════════════════════════════════════════════
# TP Trav. Magasin: OBSa=5, OBSb=5, ORa=12, P2C=17, P3C=17, P3D=17
# COE Mag: OBSa=5, P2C=17, P3D=17
# Sciences éco.: ORa=2, P2C=2, P3C=2, P3D=2
# Néerlandais: ORa=1, P2C=1
TP_MAG = {
    "OBSa": {"TP Mag":5,"COE Mag":5,"Sc. éco.":0,"Néerl.":0},
    "OBSb": {"TP Mag":5,"COE Mag":0,"Sc. éco.":0,"Néerl.":0},
    "ORa":  {"TP Mag":12,"COE Mag":0,"Sc. éco.":2,"Néerl.":1},
    "P2C":  {"TP Mag":17,"COE Mag":17,"Sc. éco.":2,"Néerl.":1},
    "P3C":  {"TP Mag":17,"COE Mag":0,"Sc. éco.":2,"Néerl.":0},
    "P3D":  {"TP Mag":17,"COE Mag":17,"Sc. éco.":2,"Néerl.":0},
}

ws = wb.create_sheet("TP MAGASIN")
COLS_MG = ["Groupe", "Classe", "TP Magasin", "Co-ens. Mag", "Sciences éco.", "Néerlandais", "TOTAL"]
set_col_widths(ws, [22, 10, 12, 13, 14, 13, 9])
NC = len(COLS_MG)

r = 1
title_row(ws, r, "TP TRAVAIL EN MAGASIN — Projection 2026-2027", NC); r+=1
ws.row_dimensions[r].height = 6; r+=1
header_row(ws, r, COLS_MG); r+=1

def mg_row(ws, r, classe, even=False):
    if classe not in TP_MAG: return
    mg = TP_MAG[classe]["TP Mag"]
    co = TP_MAG[classe]["COE Mag"]
    sc = TP_MAG[classe]["Sc. éco."]
    nl = TP_MAG[classe]["Néerl."]
    data_row(ws, r, ["", classe, mg, co, sc, nl, mg+co+sc+nl], even)

for sec, cls in [("OBSERVATION",["OBSa","OBSb"]),("ORIENTATION",["ORa"]),("PHASE 2",["P2C"]),("PHASE 3",["P3C","P3D"])]:
    section_row(ws, r, sec, NC); r+=1
    for i, cl in enumerate(cls):
        mg_row(ws, r, cl, i%2==1); r+=1
    v = [sum(TP_MAG.get(cl,{}).get(c,0) for cl in cls) for c in ["TP Mag","COE Mag","Sc. éco.","Néerl."]]
    subtotal_row(ws, r, [f"Sous-total {sec[:3]}","",v[0],v[1],v[2],v[3],sum(v)]); r+=1

all_mg = list(TP_MAG.keys())
v = [sum(TP_MAG[cl][c] for cl in all_mg) for c in ["TP Mag","COE Mag","Sc. éco.","Néerl."]]
total_row(ws, r, ["TOTAL GÉNÉRAL","",v[0],v[1],v[2],v[3],sum(v)], NC); r+=1
ws.freeze_panes = "A4"

# ═══════════════════════════════════════════════════════════════════════
# ONGLET 9 — TP SÉRIGRAPHIE
# ═══════════════════════════════════════════════════════════════════════
# TP Sérigraphie: P3B=16, P3C=16, P3D=16
# TP Sérigraphie TM: P3B=4, P3C=4, P3D=4
TP_SERI = {
    "P3B": {"TP Séri":16,"TP Séri TM":4},
    "P3C": {"TP Séri":16,"TP Séri TM":4},
    "P3D": {"TP Séri":16,"TP Séri TM":4},
}

ws = wb.create_sheet("TP SÉRIGRAPHIE")
COLS_SR = ["Groupe", "Classe", "TP Sérigraphie", "TP Sérigraphie TM", "TOTAL"]
set_col_widths(ws, [22, 10, 16, 19, 9])
NC = len(COLS_SR)

r = 1
title_row(ws, r, "TP SÉRIGRAPHIE — Projection 2026-2027", NC); r+=1
ws.row_dimensions[r].height = 6; r+=1
header_row(ws, r, COLS_SR); r+=1

section_row(ws, r, "PHASE 3", NC); r+=1
for i, cl in enumerate(["P3B","P3C","P3D"]):
    ts = TP_SERI[cl]["TP Séri"]
    tm = TP_SERI[cl]["TP Séri TM"]
    data_row(ws, r, ["", cl, ts, tm, ts+tm], i%2==1); r+=1
v = [sum(TP_SERI[cl][c] for cl in TP_SERI) for c in ["TP Séri","TP Séri TM"]]
subtotal_row(ws, r, ["Sous-total P3","",v[0],v[1],sum(v)]); r+=1

total_row(ws, r, ["TOTAL GÉNÉRAL","",v[0],v[1],sum(v)], NC); r+=1
ws.freeze_panes = "A4"

# ═══════════════════════════════════════════════════════════════════════
# ONGLET 10 — GESTION DE PROJET
# ═══════════════════════════════════════════════════════════════════════
ws = wb.create_sheet("GESTION DE PROJET")
COLS_GP = ["Groupe", "Classe", "Gestion de projet", "TOTAL"]
set_col_widths(ws, [22, 10, 18, 9])
NC = len(COLS_GP)

r = 1
title_row(ws, r, "GESTION DE PROJET — Projection 2026-2027", NC); r+=1
ws.row_dimensions[r].height = 6; r+=1
header_row(ws, r, COLS_GP); r+=1

section_row(ws, r, "PHASE 3", NC); r+=1
for i, cl in enumerate(["P3A","P3B","P3C","P3D","P3E"]):
    gp = d("Gestion de projet", cl)
    data_row(ws, r, ["", cl, gp, gp], i%2==1); r+=1
v = sum(d("Gestion de projet", cl) for cl in ["P3A","P3B","P3C","P3D","P3E"])
subtotal_row(ws, r, ["Sous-total P3","",v,v]); r+=1
total_row(ws, r, ["TOTAL GÉNÉRAL","",v,v], NC); r+=1
ws.freeze_panes = "A4"

# ═══════════════════════════════════════════════════════════════════════
# SAUVEGARDE
# ═══════════════════════════════════════════════════════════════════════
out = r"C:\Users\bbenissa\Documents\Organisation année scolaire 26.27\Construction logique horaire\Attribution_par_fonction_26-27.xlsx"
wb.save(out)
print("Saved:", out)
