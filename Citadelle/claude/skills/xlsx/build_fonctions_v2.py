"""
Attribution par fonction 2026-2027 v2
- Groupes G1=P2A+P2B, G2=P2C+P2D, G3=P2E / G1=P3A, G2=P3B+P3C, G3=P3D+P3E
- Colonnes sectorielles labelisees par section (A+E, A seul, etc.)
- Double en-tete : COMMUNS | SECTORIELS
- Formules =SUM() - aucun sous-total
"""
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

# Palette EPEP
NIGHT = "004A47"
DEEP  = "006B68"
TEAL  = "00928E"
PALE  = "E0F4F3"
BG    = "F7F5F2"
WHITE = "FFFFFF"
SAND  = "E8DCC8"
TEXT  = "2C2C2C"
AMBER = "F5E6C8"   # fond sous-en-tete sectoriel

thin = Side(border_style="thin", color="CCCCCC")
bdr  = Border(left=thin, right=thin, top=thin, bottom=thin)

def _f(color, bold=False, size=9):
    return Font(name="Arial", color=color, bold=bold, size=size)

def _p(color):
    return PatternFill("solid", fgColor=color)

def _a(h="center", wrap=False):
    return Alignment(horizontal=h, vertical="center", wrap_text=wrap)

def sc(cell, value, bg=WHITE, fg=TEXT, bold=False, h="center", size=9, wrap=False):
    cell.value = value
    cell.fill  = _p(bg)
    cell.font  = _f(fg, bold, size)
    cell.alignment = _a(h, wrap)
    cell.border = bdr

def disp(v):
    return "- " if isinstance(v, (int, float)) and v == 0 else v

def set_widths(ws, widths):
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w

# ── Lignes types ──────────────────────────────────────────────────────

def row_title(ws, r, text, nc):
    ws.row_dimensions[r].height = 26
    for c in range(1, nc+1):
        sc(ws.cell(r,c), text if c==1 else "", NIGHT, WHITE, True, "left", 13)
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=nc)

def row_section(ws, r, text, nc):
    ws.row_dimensions[r].height = 18
    for c in range(1, nc+1):
        sc(ws.cell(r,c), text if c==1 else "", DEEP, WHITE, True, "left", 10)
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=nc)

def row_subhdr(ws, r, labels, n_commun, n_sect, nc):
    """
    Double en-tete : col1-2 vides, puis n_commun colonnes COMMUNS, n_sect colonnes SECTORIELS, TOTAL
    labels = liste de textes par colonne (len = nc)
    """
    ws.row_dimensions[r].height = 14
    for c, lbl in enumerate(labels, 1):
        bg = PALE if c <= 2+n_commun else (AMBER if c <= 2+n_commun+n_sect else NIGHT)
        fg = NIGHT if bg != NIGHT else WHITE
        sc(ws.cell(r,c), lbl, bg, fg, True, "center", 8)

def row_hdr(ws, r, headers):
    ws.row_dimensions[r].height = 36
    for c, h in enumerate(headers, 1):
        bg = NIGHT
        sc(ws.cell(r,c), h, bg, WHITE, True, "center", 9, wrap=True)

def row_data(ws, r, classe, classes_str, values, col_total, even=False):
    ws.row_dimensions[r].height = 15
    bg = PALE if even else WHITE
    sc(ws.cell(r,1), classe,      bg, TEXT, False, "left")
    sc(ws.cell(r,2), classes_str, bg, TEXT, False, "left", 8)
    first = 3
    for i, v in enumerate(values):
        sc(ws.cell(r, first+i), disp(v), bg, TEXT)
    last = first + len(values) - 1
    ws.cell(r, col_total).value = f"=SUM({get_column_letter(first)}{r}:{get_column_letter(last)}{r})"
    ws.cell(r, col_total).fill      = _p(bg)
    ws.cell(r, col_total).font      = _f(NIGHT, True)
    ws.cell(r, col_total).alignment = _a()
    ws.cell(r, col_total).border    = bdr

def row_total(ws, r, data_rows, n_data_cols, col_total):
    ws.row_dimensions[r].height = 20
    nc = col_total
    sc(ws.cell(r,1), "TOTAL GENERAL", NIGHT, WHITE, True, "left", 10)
    sc(ws.cell(r,2), "",              NIGHT, WHITE)
    for ci in range(3, 3+n_data_cols):
        cl = get_column_letter(ci)
        refs = "+".join(f"{cl}{dr}" for dr in data_rows)
        ws.cell(r, ci).value     = f"={refs}" if refs else "=0"
        ws.cell(r, ci).fill      = _p(NIGHT)
        ws.cell(r, ci).font      = _f(WHITE, True, 10)
        ws.cell(r, ci).alignment = _a()
        ws.cell(r, ci).border    = bdr
    ldc = 2 + n_data_cols
    ws.cell(r, col_total).value     = f"=SUM({get_column_letter(3)}{r}:{get_column_letter(ldc)}{r})"
    ws.cell(r, col_total).fill      = _p(NIGHT)
    ws.cell(r, col_total).font      = _f(WHITE, True, 10)
    ws.cell(r, col_total).alignment = _a()
    ws.cell(r, col_total).border    = bdr

# ── Groupes enseignement (col 2) ──────────────────────────────────────

GROUPS = {
    "OBSa": "OBSa + OBSb",
    "OBSb": "OBSa + OBSb",
    "ORa":  "ORa",
    "ORb":  "ORb",
    "P2A":  "G1 : P2A + P2B  (Bois)",
    "P2B":  "G1 : P2A + P2B  (Bois)",
    "P2C":  "G2 : P2C + P2D  (Mag / AM)",
    "P2D":  "G2 : P2C + P2D  (Mag / AM)",
    "P2E":  "G3 : P2E  (Services)",
    "P3A":  "G1 : P3A",
    "P3B":  "G2 : P3B + P3C",
    "P3C":  "G2 : P3B + P3C",
    "P3D":  "G3 : P3D + P3E",
    "P3E":  "G3 : P3D + P3E",
}

SECTIONS_LIST = [
    ("OBSERVATION",              ["OBSa","OBSb"]),
    ("ORIENTATION",              ["ORa","ORb"]),
    ("PHASE 2 - Groupe 1 (P2A + P2B)", ["P2A","P2B"]),
    ("PHASE 2 - Groupe 2 (P2C + P2D)", ["P2C","P2D"]),
    ("PHASE 2 - Groupe 3 (P2E)",        ["P2E"]),
    ("PHASE 3 - Groupe 1 (P3A)",        ["P3A"]),
    ("PHASE 3 - Groupe 2 (P3B + P3C)", ["P3B","P3C"]),
    ("PHASE 3 - Groupe 3 (P3D + P3E)", ["P3D","P3E"]),
]

# ── Donnees ───────────────────────────────────────────────────────────

# FRANCAIS : [Fr_commun, Co-ens, Fr+++ sect., Fr-Histoire sect., T8]
FR = {
    "OBSa": [6, 6, 0, 0, 0],
    "OBSb": [6, 0, 0, 0, 0],
    "ORa":  [5, 5, 0, 0, 1],
    "ORb":  [5, 0, 0, 0, 1],
    "P2A":  [4, 5, 1, 1, 0],
    "P2B":  [4, 0, 0, 0, 0],
    "P2C":  [4, 5, 1, 1, 0],
    "P2D":  [4, 0, 1, 0, 0],
    "P2E":  [4, 5, 1, 0, 0],
    "P3A":  [4, 4, 0, 0, 0],
    "P3B":  [4, 4, 0, 0, 0],
    "P3C":  [4, 0, 0, 0, 0],
    "P3D":  [4, 4, 0, 0, 0],
    "P3E":  [4, 0, 0, 0, 0],
}
# n_commun=2 (Fr+co-ens), n_sect=3 (Fr+++, hist, T8)
FR_SUBHDR = ["", "", "COMMUNS", "COMMUNS", "SECTORIELS", "SECTORIELS", "SECTORIELS", ""]
FR_HDR    = ["Classe", "Groupe / Classes enseignees",
             "Francais\n(toutes sect.)", "Co-enseignement\n(classes P2A/P2C/P2E)",
             "Francais+++\n(sectoriel - sect. C/E/S)",
             "Histoire\n(sect. A uniquement)",
             "Francais T8\n(OR uniquement)", "TOTAL"]

# MATHS : [Math, Co-ens, Math++ sect., T8]
MA = {
    "OBSa": [6, 6, 0, 0],
    "OBSb": [6, 0, 0, 0],
    "ORa":  [5, 5, 0, 1],
    "ORb":  [5, 0, 0, 1],
    "P2A":  [4, 4, 1, 0],
    "P2B":  [4, 0, 0, 0],
    "P2C":  [4, 4, 1, 0],
    "P2D":  [4, 0, 0, 0],
    "P2E":  [4, 4, 0, 0],
    "P3A":  [4, 12, 0, 0],
    "P3B":  [4, 0, 0, 0],
    "P3C":  [4, 0, 0, 0],
    "P3D":  [4, 0, 0, 0],
    "P3E":  [4, 0, 0, 0],
}
MA_SUBHDR = ["", "", "COMMUNS", "COMMUNS", "SECTORIELS", "SECTORIELS", ""]
MA_HDR    = ["Classe", "Groupe / Classes enseignees",
             "Maths\n(toutes sect.)", "Co-enseignement\n(P2A/P2C/P2E, P3A)",
             "Maths++\n(sectoriel - sect. A+C)",
             "Maths T8\n(OR uniquement)", "TOTAL"]

# INFO : [Info_commun, Info++ sect.]
INFO = {
    "OBSa": [2, 0],
    "OBSb": [2, 0],
    "ORa":  [2, 0],
    "ORb":  [1, 0],
    "P2A":  [1, 1],
    "P2B":  [1, 1],
    "P2C":  [1, 1],
    "P2D":  [1, 0],
    "P2E":  [1, 0],
    "P3A":  [2, 0],
    "P3B":  [2, 0],
    "P3C":  [1, 0],
    "P3D":  [1, 0],
    "P3E":  [1, 0],
}
INFO_SUBHDR = ["", "", "COMMUN", "SECTORIEL", ""]
INFO_HDR    = ["Classe", "Groupe / Classes enseignees",
               "Informatique\n(toutes sections)",
               "Info++ sectoriel\nSect. A + E uniquement",
               "TOTAL"]

# EPS : [EPS, COE EPS, Natation, COE Nat]
EPS_D = {
    "OBSa": [2, 2, 0, 0],
    "OBSb": [2, 0, 0, 0],
    "ORa":  [2, 2, 2, 2],
    "ORb":  [2, 0, 2, 0],
    "P2A":  [2, 2, 0, 0],
    "P2B":  [2, 0, 0, 0],
    "P2C":  [2, 2, 0, 0],
    "P2D":  [2, 0, 0, 0],
    "P2E":  [2, 2, 0, 0],
    "P3A":  [2, 0, 0, 0],
    "P3B":  [2, 2, 0, 0],
    "P3C":  [2, 0, 0, 0],
    "P3D":  [2, 2, 0, 0],
    "P3E":  [2, 0, 0, 0],
}
EPS_SUBHDR = ["", "", "COMMUNS", "COMMUNS", "COMMUNS (OR)", "COMMUNS (OR)", ""]
EPS_HDR    = ["Classe", "Groupe / Classes enseignees",
              "EPS\n(toutes sect.)", "Co-enseignement EPS\n(P2A/P2C/P2E, P3B/P3D)",
              "Natation\n(OR uniquement)", "Co-ens. Natation\n(ORa uniquement)", "TOTAL"]

# GENERAL : [CPC, Mus, Plast, Sociale]
GEN = {
    "OBSa": [1, 1, 1, 1],
    "OBSb": [1, 1, 1, 1],
    "ORa":  [1, 2, 1, 1],
    "ORb":  [1, 1, 1, 1],
    "P2A":  [1, 0, 0, 1],
    "P2B":  [1, 0, 0, 1],
    "P2C":  [1, 0, 0, 1],
    "P2D":  [1, 0, 0, 1],
    "P2E":  [1, 0, 0, 1],
    "P3A":  [1, 0, 0, 1],
    "P3B":  [1, 0, 0, 1],
    "P3C":  [1, 0, 0, 1],
    "P3D":  [1, 0, 0, 1],
    "P3E":  [1, 0, 0, 1],
}
GEN_SUBHDR = ["", "", "COMMUNS", "COMMUNS (OBS/OR)", "COMMUNS (OBS/OR)", "COMMUNS", ""]
GEN_HDR    = ["Classe", "Groupe / Classes enseignees",
              "CPC commun", "Ed. musicale\n(OBS + OR uniqu.)",
              "Ed. plastique\n(OBS + OR uniqu.)", "Ed. sociale", "TOTAL"]

# ── Generateur onglet generique ───────────────────────────────────────

def build_tab(wb, sheet_name, title, hdr, subhdr, col_widths, data_dict):
    ws  = wb.create_sheet(sheet_name)
    nc  = len(hdr)
    n_d = nc - 3  # nb colonnes de donnees (sans Classe, Groupe, TOTAL)
    col_total = nc
    set_widths(ws, col_widths)

    r = 1
    row_title(ws, r, title, nc); r += 1
    ws.row_dimensions[r].height = 4; r += 1

    # Double en-tete
    row_subhdr(ws, r, subhdr,
               sum(1 for x in subhdr if x == "COMMUNS" or x.startswith("COMMUN")),
               sum(1 for x in subhdr if x.startswith("SECTORIEL")),
               nc)
    r += 1
    row_hdr(ws, r, hdr); r += 1
    ws.freeze_panes = f"A{r}"

    data_rows = []
    even = False

    for sec_label, classes in SECTIONS_LIST:
        has = any(any(v != 0 for v in data_dict.get(cl, [])) for cl in classes)
        if not has:
            continue
        row_section(ws, r, sec_label, nc); r += 1
        for cl in classes:
            vals = data_dict.get(cl, [0]*n_d)
            if not any(v != 0 for v in vals):
                continue
            row_data(ws, r, cl, GROUPS[cl], vals, col_total, even)
            data_rows.append(r)
            even = not even
            r += 1

    ws.row_dimensions[r].height = 4; r += 1
    row_total(ws, r, data_rows, n_d, col_total)


wb = Workbook()
wb.remove(wb.active)

build_tab(wb, "FRANCAIS",
          "FRANCAIS - Attribution des heures 2026-2027",
          FR_HDR, FR_SUBHDR,
          [13, 28, 14, 16, 18, 18, 13, 8],
          FR)

build_tab(wb, "MATHEMATIQUES",
          "MATHEMATIQUES - Attribution des heures 2026-2027",
          MA_HDR, MA_SUBHDR,
          [13, 28, 12, 18, 16, 13, 8],
          MA)

build_tab(wb, "INFORMATIQUE",
          "INFORMATIQUE - Attribution des heures 2026-2027",
          INFO_HDR, INFO_SUBHDR,
          [13, 28, 18, 22, 8],
          INFO)

build_tab(wb, "EPS & NATATION",
          "EPS & NATATION - Attribution des heures 2026-2027",
          EPS_HDR, EPS_SUBHDR,
          [13, 28, 12, 20, 16, 18, 8],
          EPS_D)

build_tab(wb, "GENERAL",
          "GENERAL (CPC, Educations) - Attribution 2026-2027",
          GEN_HDR, GEN_SUBHDR,
          [13, 28, 12, 17, 17, 14, 8],
          GEN)

# ── TP avec groupes specifiques ───────────────────────────────────────

def build_tp(wb, sheet_name, title, hdr, subhdr, col_widths,
             data_dict, groups_dict, sections):
    ws  = wb.create_sheet(sheet_name)
    nc  = len(hdr)
    n_d = nc - 3
    col_total = nc
    set_widths(ws, col_widths)

    r = 1
    row_title(ws, r, title, nc); r += 1
    ws.row_dimensions[r].height = 4; r += 1
    row_subhdr(ws, r, subhdr, 0, 0, nc); r += 1
    row_hdr(ws, r, hdr); r += 1
    ws.freeze_panes = f"A{r}"

    data_rows = []
    even = False
    for sec_label, classes in sections:
        has = any(any(v != 0 for v in data_dict.get(cl, [])) for cl in classes)
        if not has:
            continue
        row_section(ws, r, sec_label, nc); r += 1
        for cl in classes:
            vals = data_dict.get(cl, [0]*n_d)
            if not any(v != 0 for v in vals):
                continue
            row_data(ws, r, cl, groups_dict.get(cl, cl), vals, col_total, even)
            data_rows.append(r)
            even = not even
            r += 1
    ws.row_dimensions[r].height = 4; r += 1
    row_total(ws, r, data_rows, n_d, col_total)

# TP BOIS
TP_BOIS_D = {
    "OBSa": [5, 5, 0, 0],
    "OBSb": [5, 0, 0, 0],
    "ORb":  [13, 0, 1, 2],
    "P2A":  [17, 0, 1, 2],
    "P2B":  [17, 17, 1, 2],
    "P3D":  [17, 0, 1, 2],
    "P3E":  [17, 0, 1, 2],
}
GRP_TB = {
    "OBSa":"OBSa + OBSb", "OBSb":"OBSa + OBSb",
    "ORb":"ORb",
    "P2A":"G1 : P2A  (Bois 1)",
    "P2B":"G1 : P2B  (Bois 2) + Co-ens.",
    "P3D":"G3 : P3D  (Bois P3)", "P3E":"G3 : P3E  (Bois P3)",
}
SECTS_TB = [
    ("OBSERVATION",        ["OBSa","OBSb"]),
    ("ORIENTATION - ORb",  ["ORb"]),
    ("PHASE 2 - Bois",     ["P2A","P2B"]),
    ("PHASE 3 - Bois",     ["P3D","P3E"]),
]
build_tp(wb, "TP BOIS",
         "TP BOIS - Attribution des heures 2026-2027",
         ["Classe","Specialite / Groupe","TP Bois","Co-ens. Bois","TP LP","TP THS","TOTAL"],
         ["","","TP BOIS","CO-ENS","COMPLEMENTAIRES","COMPLEMENTAIRES",""],
         [13,28,10,13,8,9,8], TP_BOIS_D, GRP_TB, SECTS_TB)

# TP ARTS MENAGER
TP_AM_D = {
    "OBSa": [5, 5, 0, 0, 5],
    "OBSb": [5, 0, 0, 0, 0],
    "ORa":  [12, 0, 3, 0, 0],
    "P2D":  [15, 0, 5, 1, 1],
    "P2E":  [17, 0, 3, 0, 0],
    "P3A":  [17, 0, 5, 0, 0],
}
GRP_AM = {
    "OBSa":"OBSa + OBSb","OBSb":"OBSa + OBSb",
    "ORa":"ORa",
    "P2D":"G2 : P2D  (Arts menager)","P2E":"G3 : P2E  (Services / SP)",
    "P3A":"G1 : P3A",
}
SECTS_AM = [
    ("OBSERVATION",            ["OBSa","OBSb"]),
    ("ORIENTATION - ORa",      ["ORa"]),
    ("PHASE 2 - Arts menager", ["P2D","P2E"]),
    ("PHASE 3 - Arts menager", ["P3A"]),
]
build_tp(wb, "TP ARTS MENAGER",
         "TP ARTS MENAGER - Attribution des heures 2026-2027",
         ["Classe","Specialite / Groupe","TP Arts men.","Co-ens. AM","Habillement","Ed. fam. san.","COE EFS","TOTAL"],
         ["","","TP AM","CO-ENS","COMPLEMENTAIRE","SECTORIEL","CO-ENS SECT",""],
         [13,28,13,13,13,14,12,8], TP_AM_D, GRP_AM, SECTS_AM)

# TP MAGASIN
TP_MAG_D = {
    "OBSa": [5, 5, 0, 0],
    "OBSb": [5, 0, 0, 0],
    "ORa":  [12, 0, 2, 1],
    "P2C":  [17, 17, 2, 1],
    "P3C":  [17, 0, 2, 0],
    "P3D":  [17, 17, 2, 0],
}
GRP_MG = {
    "OBSa":"OBSa + OBSb","OBSb":"OBSa + OBSb",
    "ORa":"ORa",
    "P2C":"G2 : P2C  (Magasin) + Co-ens.",
    "P3C":"P3C  (Magasin P3)",
    "P3D":"P3D  (Magasin P3) + Co-ens.",
}
SECTS_MG = [
    ("OBSERVATION",       ["OBSa","OBSb"]),
    ("ORIENTATION - ORa", ["ORa"]),
    ("PHASE 2 - Magasin", ["P2C"]),
    ("PHASE 3 - Magasin", ["P3C","P3D"]),
]
build_tp(wb, "TP MAGASIN",
         "TP MAGASIN - Attribution des heures 2026-2027",
         ["Classe","Specialite / Groupe","TP Magasin","Co-ens. Mag","Sciences eco.","Neerlandais","TOTAL"],
         ["","","TP MAG","CO-ENS","SECTORIEL","SECTORIEL",""],
         [13,28,12,13,14,12,8], TP_MAG_D, GRP_MG, SECTS_MG)

# TP SERIGRAPHIE
TP_SR_D = {"P3B":[16,4],"P3C":[16,4],"P3D":[16,4]}
GRP_SR  = {"P3B":"P3B (Seri 1)","P3C":"P3C (Seri 1)","P3D":"P3D (Seri 2)"}
SECTS_SR = [("PHASE 3 - Serigraphie", ["P3B","P3C","P3D"])]
build_tp(wb, "TP SERIGRAPHIE",
         "TP SERIGRAPHIE - Attribution des heures 2026-2027",
         ["Classe","Specialite / Groupe","TP Serigraphie","TP Serigraphie TM","TOTAL"],
         ["","","TP SERI","COMPLEMENTAIRE",""],
         [13,28,16,20,8], TP_SR_D, GRP_SR, SECTS_SR)

# GESTION DE PROJET (simple)
ws = wb.create_sheet("GESTION DE PROJET")
set_widths(ws, [13, 28, 20, 8])
r = 1
row_title(ws, r, "GESTION DE PROJET - Attribution 2026-2027", 4); r += 1
ws.row_dimensions[r].height = 4; r += 1
row_hdr(ws, r, ["Classe", "Groupe", "Gestion de projet\n(P3 uniquement - 2P/classe)", "TOTAL"]); r += 1
ws.freeze_panes = f"A{r}"
drows = []
row_section(ws, r, "PHASE 3", 4); r += 1
for i, cl in enumerate(["P3A","P3B","P3C","P3D","P3E"]):
    bg = PALE if i%2 else WHITE
    sc(ws.cell(r,1), cl, bg, TEXT, False, "left")
    sc(ws.cell(r,2), GROUPS[cl], bg, TEXT, False, "left", 8)
    sc(ws.cell(r,3), 2, bg, TEXT)
    ws.cell(r,4).value = f"=C{r}"; ws.cell(r,4).fill = _p(bg)
    ws.cell(r,4).font = _f(NIGHT, True); ws.cell(r,4).alignment = _a()
    ws.cell(r,4).border = bdr
    drows.append(r); r += 1
ws.row_dimensions[r].height = 4; r += 1
row_total(ws, r, drows, 1, 4)

# ── Sauvegarde ────────────────────────────────────────────────────────
import os
out = os.path.join(os.path.expanduser("~"), "Documents",
    "Organisation année scolaire 26.27",
    "Construction logique horaire",
    "Attribution_par_fonction_26-27.xlsx")
wb.save(out)
print("OK ->", out)
print("Onglets:", wb.sheetnames)
