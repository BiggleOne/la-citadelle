"""
Attribution par fonction 2026-2027 — mise en page en blocs visuels
Structure : section > groupe > ligne d'entetes > ligne de valeurs
"""
import os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

NIGHT = "004A47"; DEEP = "006B68"; TEAL = "00928E"
PALE  = "E0F4F3"; SAND = "E8DCC8"; WHITE = "FFFFFF"; TEXT = "2C2C2C"
LIGHT_GREY = "F0F0F0"

thin = Side(border_style="thin", color="CCCCCC")
bdr  = Border(left=thin, right=thin, top=thin, bottom=thin)

def fp(c): return PatternFill("solid", fgColor=c)
def ff(c, bold=False, sz=9): return Font(name="Arial", color=c, bold=bold, size=sz)
def fa(h="center", wrap=False): return Alignment(horizontal=h, vertical="center", wrap_text=wrap)

def sc(cell, v, bg=WHITE, fg=TEXT, bold=False, h="center", sz=9, wrap=False):
    cell.value = v; cell.fill = fp(bg); cell.font = ff(fg, bold, sz)
    cell.alignment = fa(h, wrap); cell.border = bdr

def w(ws, col): return ws.column_dimensions[get_column_letter(col)].width

NC = 5   # cols A-D (data) + E (TOTAL)
COL_WIDTHS = [18, 18, 22, 20, 10]   # A B C D E

def init_sheet(wb, name, title):
    ws = wb.create_sheet(name)
    for i, ww in enumerate(COL_WIDTHS, 1):
        ws.column_dimensions[get_column_letter(i)].width = ww
    # titre
    ws.row_dimensions[1].height = 28
    for c in range(1, NC+1):
        sc(ws.cell(1,c), title if c==1 else "", NIGHT, WHITE, True, "left", 13)
    ws.merge_cells("A1:E1")
    ws.freeze_panes = "A3"
    return ws, 2   # start at row 2

def blank_row(ws, r, h=6):
    ws.row_dimensions[r].height = h
    return r+1

def section_hdr(ws, r, text):
    ws.row_dimensions[r].height = 20
    for c in range(1, NC+1):
        sc(ws.cell(r,c), text if c==1 else "", DEEP, WHITE, True, "left", 11, True)
    ws.merge_cells(f"A{r}:E{r}")
    return r+1

def group_hdr(ws, r, text):
    ws.row_dimensions[r].height = 16
    for c in range(1, NC+1):
        sc(ws.cell(r,c), text if c==1 else "", TEAL, WHITE, True, "left", 9)
    ws.merge_cells(f"A{r}:E{r}")
    return r+1

def col_hdr_row(ws, r, labels):
    """labels : liste de 4 strings (vide = colonne standard/sans label special)"""
    ws.row_dimensions[r].height = 30
    for i, lbl in enumerate(labels, 1):
        if lbl:
            # colonne avec label special : co-ens = bleu pale, sectoriel/histoire = sable
            if any(k in lbl.lower() for k in ["co-ens","coens","coe"]):
                bg = PALE
            elif any(k in lbl.lower() for k in ["hist","sect","++","t8","suppl"]):
                bg = SAND
            else:
                bg = LIGHT_GREY
            sc(ws.cell(r,i), lbl, bg, TEXT, True, "center", 8, True)
        else:
            sc(ws.cell(r,i), "", LIGHT_GREY, TEXT)
    sc(ws.cell(r,5), "TOTAL", NIGHT, WHITE, True, "center", 9)
    return r+1

def data_row(ws, r, values):
    """values : liste de 4 ints (0 = vide)"""
    ws.row_dimensions[r].height = 22
    for i, v in enumerate(values, 1):
        sc(ws.cell(r,i), v if v else None, WHITE, NIGHT, True, "center", 12)
    # formule TOTAL
    ws.cell(r,5).value = f"=SUM(A{r}:D{r})"
    ws.cell(r,5).fill = fp(PALE); ws.cell(r,5).font = ff(NIGHT, True, 11)
    ws.cell(r,5).alignment = fa(); ws.cell(r,5).border = bdr
    return r+1, r   # retourne nouveau r et le numero de la ligne de donnees

def grand_total(ws, r, data_rows):
    ws.row_dimensions[r].height = 6; r += 1
    ws.row_dimensions[r].height = 22
    for c in range(1, NC+1):
        sc(ws.cell(r,c), "" if c>1 else "TOTAL GENERAL", NIGHT, WHITE, True, "left" if c==1 else "center", 10)
    refs = "+".join(f"E{dr}" for dr in data_rows)
    ws.cell(r,5).value = f"={refs}"
    ws.cell(r,5).fill = fp(NIGHT); ws.cell(r,5).font = ff(WHITE, True, 12)
    ws.cell(r,5).alignment = fa(); ws.cell(r,5).border = bdr

def block(ws, r, dr_list, sec=None, grp=None, hdrs=None, vals=None):
    """Ecrit un bloc complet et retourne (r, dr_list mis a jour)"""
    if sec:
        r = blank_row(ws, r); r = section_hdr(ws, r, sec)
    if grp:
        r = group_hdr(ws, r, grp)
    if hdrs:
        r = col_hdr_row(ws, r, hdrs)
    if vals:
        r, dr = data_row(ws, r, vals)
        dr_list.append(dr)
    r = blank_row(ws, r, 8)
    return r, dr_list

# ═══════════════════════════════════════════════════════════════
# FRANÇAIS
# ═══════════════════════════════════════════════════════════════
wb = Workbook(); wb.remove(wb.active)
ws, r = init_sheet(wb, "FRANÇAIS", "FRANÇAIS — Attribution des heures 2026-2027")
dr = []

r,dr = block(ws,r,dr, sec="OBSERVATION",
    hdrs=["OBSa","OBSb","Co-ens Français",""], vals=[6,6,6,0])

r,dr = block(ws,r,dr, sec="ORIENTATION",
    hdrs=["ORa","ORb","Co-ens Français",""], vals=[5,5,5,0])

r,dr = block(ws,r,dr,
    hdrs=["ORa — T8 (supplément)","ORb — T8 (supplément)","",""], vals=[1,1,0,0])

r,dr = block(ws,r,dr, sec="PHASE 2",
    grp="Groupe 1 — P2A + P2B  (Bois)",
    hdrs=["P2A","P2B","Co-ens  (5P commun)","Histoire  sect. A"], vals=[4,4,5,1])

r,dr = block(ws,r,dr,
    grp="Groupe 2 — P2C + P2D  (Magasin / Arts ménager)",
    hdrs=["P2C","P2D","Co-ens  (5P commun)","Histoire  sect. A"], vals=[4,4,5,1])

r,dr = block(ws,r,dr,
    grp="Groupe 3 — P2E  (Services)",
    hdrs=["P2E","","Co-ens  (5P commun)",""], vals=[4,0,5,0])

r,dr = block(ws,r,dr, sec="PHASE 3",
    grp="Groupe 1 — P3A",
    hdrs=["P3A","","Co-ens",""], vals=[4,0,4,0])

r,dr = block(ws,r,dr,
    grp="Groupe 2 — P3B + P3C",
    hdrs=["","","Co-ens",""], vals=[4,4,4,0])

r,dr = block(ws,r,dr,
    grp="Groupe 3 — P3D + P3E",
    hdrs=["","","Co-ens",""], vals=[4,4,4,0])

grand_total(ws, r, dr)

# ═══════════════════════════════════════════════════════════════
# MATHÉMATIQUES
# ═══════════════════════════════════════════════════════════════
ws, r = init_sheet(wb, "MATHÉMATIQUES", "MATHÉMATIQUES — Attribution des heures 2026-2027")
dr = []

r,dr = block(ws,r,dr, sec="OBSERVATION",
    hdrs=["OBSa","OBSb","Co-ens Maths",""], vals=[6,6,6,0])

r,dr = block(ws,r,dr, sec="ORIENTATION",
    hdrs=["ORa","ORb","Co-ens Maths",""], vals=[5,5,5,0])

r,dr = block(ws,r,dr,
    hdrs=["ORa — T8","ORb — T8","",""], vals=[1,1,0,0])

r,dr = block(ws,r,dr, sec="PHASE 2",
    grp="Groupe 1 — P2A + P2B",
    hdrs=["","","Co-ens  (4P commun)","Maths++  sectoriel"], vals=[4,4,4,1])

r,dr = block(ws,r,dr,
    grp="Groupe 2 — P2C + P2D",
    hdrs=["","","Co-ens  (4P commun)","Maths++  sectoriel"], vals=[4,4,4,1])

r,dr = block(ws,r,dr,
    grp="Groupe 3 — P2E",
    hdrs=["P2E","","Co-ens  (4P commun)",""], vals=[4,0,4,0])

r,dr = block(ws,r,dr, sec="PHASE 3",
    grp="Groupe 1 — P3A  (co-ens renforcé)",
    hdrs=["P3A","","Co-ens",""], vals=[4,0,4,0])

r,dr = block(ws,r,dr,
    grp="Groupe 2 — P3B + P3C",
    hdrs=["","","Co-ens",""], vals=[4,4,4,0])

r,dr = block(ws,r,dr,
    grp="Groupe 3 — P3D + P3E",
    hdrs=["P3D","P3E","Co-ens  (P3E)",""], vals=[4,4,4,0])

grand_total(ws, r, dr)

# ═══════════════════════════════════════════════════════════════
# INFORMATIQUE
# ═══════════════════════════════════════════════════════════════
ws, r = init_sheet(wb, "INFORMATIQUE", "INFORMATIQUE — Attribution des heures 2026-2027")
dr = []

r,dr = block(ws,r,dr, sec="OBSERVATION",
    hdrs=["OBSa","OBSb","",""], vals=[2,2,0,0])

r,dr = block(ws,r,dr, sec="ORIENTATION",
    hdrs=["ORa","ORb","",""], vals=[2,1,0,0])

r,dr = block(ws,r,dr, sec="PHASE 2",
    grp="Groupe 1 — P2A + P2B",
    hdrs=["","","","Info++  sect. A + E"], vals=[1,1,0,1])

r,dr = block(ws,r,dr,
    grp="Groupe 2 — P2C + P2D",
    hdrs=["","","","Info++  sect. A + E"], vals=[1,1,0,1])

r,dr = block(ws,r,dr,
    grp="Groupe 3 — P2E",
    hdrs=["","","","Info++  sect. A"], vals=[1,1,0,1])

r,dr = block(ws,r,dr, sec="PHASE 3",
    grp="Groupe 1 — P3A",
    hdrs=["","","Co-ens",""], vals=[2,2,2,0])

r,dr = block(ws,r,dr,
    grp="Groupe 2 — P3B + P3C",
    hdrs=["P3B","P3C","",""], vals=[1,1,0,0])

r,dr = block(ws,r,dr,
    grp="Groupe 3 — P3D + P3E",
    hdrs=["P3D","P3E","",""], vals=[1,1,0,0])

grand_total(ws, r, dr)

# ═══════════════════════════════════════════════════════════════
# EPS & NATATION
# ═══════════════════════════════════════════════════════════════
ws, r = init_sheet(wb, "EPS & NATATION", "EPS & NATATION — Attribution des heures 2026-2027")
dr = []

r,dr = block(ws,r,dr, sec="OBSERVATION",
    hdrs=["OBSa","OBSb","Co-ens EPS  (OBSa)",""], vals=[2,2,2,0])

r,dr = block(ws,r,dr, sec="ORIENTATION  (+ Natation)",
    hdrs=["ORa","ORb","Co-ens EPS  (ORa)","Co-ens Natation  (ORa)"], vals=[2,2,2,2])

r,dr = block(ws,r,dr,
    hdrs=["ORa — Natation","ORb — Natation","",""], vals=[2,2,0,0])

r,dr = block(ws,r,dr, sec="PHASE 2",
    grp="Groupe 1 — P2A + P2B",
    hdrs=["","","Co-ens EPS  (P2A)",""], vals=[2,2,2,0])

r,dr = block(ws,r,dr,
    grp="Groupe 2 — P2C + P2D",
    hdrs=["","","Co-ens EPS  (P2C)",""], vals=[2,2,2,0])

r,dr = block(ws,r,dr,
    grp="Groupe 3 — P2E",
    hdrs=["","","Co-ens EPS  (P2E)",""], vals=[2,2,2,0])

r,dr = block(ws,r,dr, sec="PHASE 3",
    grp="Groupe 1 — P3A",
    hdrs=["","","",""], vals=[2,2,0,0])

r,dr = block(ws,r,dr,
    grp="Groupe 2 — P3B + P3C",
    hdrs=["","","Co-ens EPS  (P3B)",""], vals=[2,2,2,0])

r,dr = block(ws,r,dr,
    grp="Groupe 3 — P3D + P3E",
    hdrs=["","","Co-ens EPS  (P3D)",""], vals=[2,2,2,0])

grand_total(ws, r, dr)

# ═══════════════════════════════════════════════════════════════
# GÉNÉRAL
# ═══════════════════════════════════════════════════════════════
ws, r = init_sheet(wb, "GÉNÉRAL", "GÉNÉRAL (CPC, Éducations) — Attribution 2026-2027")
dr = []

r,dr = block(ws,r,dr, sec="OBSERVATION  (OBSa + OBSb — 2 classes)",
    hdrs=["CPC","Éd. musicale","Éd. plastique","Éd. sociale"], vals=[2,2,2,2])

r,dr = block(ws,r,dr, sec="ORIENTATION  (ORa + ORb — 2 classes)",
    hdrs=["CPC","Éd. musicale","Éd. plastique","Éd. sociale"], vals=[2,3,2,2])

r,dr = block(ws,r,dr, sec="PHASE 2  (5 classes × 1P CPC + 1P Éd. sociale = 10P)",
    hdrs=["CPC","Éd. sociale","",""], vals=[5,5,0,0])

r,dr = block(ws,r,dr, sec="PHASE 3  (5 classes × 1P CPC + 1P Éd. sociale = 10P)",
    hdrs=["CPC","Éd. sociale","",""], vals=[5,5,0,0])

grand_total(ws, r, dr)

# ═══════════════════════════════════════════════════════════════
# TP BOIS
# ═══════════════════════════════════════════════════════════════
ws, r = init_sheet(wb, "TP BOIS", "TP BOIS — Attribution des heures 2026-2027")
dr = []

r,dr = block(ws,r,dr, sec="OBSERVATION",
    hdrs=["OBSa","OBSb","Co-ens  (OBSa)",""], vals=[5,5,5,0])

r,dr = block(ws,r,dr, sec="ORIENTATION",
    hdrs=["ORb  (Bois OR)","TP LP  (ORb)","TP THS  (ORb)",""], vals=[13,1,2,0])

r,dr = block(ws,r,dr, sec="PHASE 2 — Bois",
    grp="P2A  (Bois 1)",
    hdrs=["TP Bois","TP LP","TP THS",""], vals=[17,1,2,0])

r,dr = block(ws,r,dr,
    grp="P2B  (Bois 2) + Co-ens",
    hdrs=["TP Bois","Co-ens Bois","TP LP","TP THS"], vals=[17,17,1,2])

r,dr = block(ws,r,dr, sec="PHASE 3 — Bois",
    grp="P3D + P3E",
    hdrs=["P3D  TP Bois","P3E  TP Bois","TP LP (1P × 2)","TP THS (2P × 2)"], vals=[17,17,2,4])

grand_total(ws, r, dr)

# ═══════════════════════════════════════════════════════════════
# TP ARTS MÉNAGER
# ═══════════════════════════════════════════════════════════════
ws, r = init_sheet(wb, "TP ARTS MÉNAGER", "TP ARTS MÉNAGER — Attribution 2026-2027")
dr = []

r,dr = block(ws,r,dr, sec="OBSERVATION",
    hdrs=["OBSa  TP AM","OBSb  TP AM","Co-ens AM  (OBSa)","Co-ens EFS  (OBSa)"], vals=[5,5,5,5])

r,dr = block(ws,r,dr, sec="ORIENTATION",
    hdrs=["ORa  TP AM","ORa  Habillement","",""], vals=[12,3,0,0])

r,dr = block(ws,r,dr, sec="PHASE 2",
    grp="P2D  (Arts ménager)",
    hdrs=["TP AM","Habillement","Éd. fam. san.  sect.","Co-ens EFS"], vals=[15,5,1,1])

r,dr = block(ws,r,dr,
    grp="P2E  (Services aux personnes)",
    hdrs=["TP AM","Habillement","",""], vals=[17,3,0,0])

r,dr = block(ws,r,dr, sec="PHASE 3",
    grp="P3A",
    hdrs=["TP AM","Habillement","",""], vals=[17,5,0,0])

grand_total(ws, r, dr)

# ═══════════════════════════════════════════════════════════════
# TP MAGASIN
# ═══════════════════════════════════════════════════════════════
ws, r = init_sheet(wb, "TP MAGASIN", "TP MAGASIN — Attribution des heures 2026-2027")
dr = []

r,dr = block(ws,r,dr, sec="OBSERVATION",
    hdrs=["OBSa","OBSb","Co-ens Mag  (OBSa)",""], vals=[5,5,5,0])

r,dr = block(ws,r,dr, sec="ORIENTATION",
    hdrs=["ORa  TP Mag","Sciences éco.  (ORa)","Néerlandais  (ORa)",""], vals=[12,2,1,0])

r,dr = block(ws,r,dr, sec="PHASE 2",
    grp="P2C  (Magasin) + Co-ens",
    hdrs=["TP Magasin","Co-ens Magasin","Sciences éco.","Néerlandais"], vals=[17,17,2,1])

r,dr = block(ws,r,dr, sec="PHASE 3",
    grp="P3C",
    hdrs=["TP Magasin","Sciences éco.","",""], vals=[17,2,0,0])

r,dr = block(ws,r,dr,
    grp="P3D + Co-ens",
    hdrs=["TP Magasin","Co-ens Magasin","Sciences éco.",""], vals=[17,17,2,0])

grand_total(ws, r, dr)

# ═══════════════════════════════════════════════════════════════
# TP SÉRIGRAPHIE
# ═══════════════════════════════════════════════════════════════
ws, r = init_sheet(wb, "TP SÉRIGRAPHIE", "TP SÉRIGRAPHIE — Attribution 2026-2027")
dr = []

r,dr = block(ws,r,dr, sec="PHASE 3",
    grp="P3B + P3C  (Sérigraphie 1)",
    hdrs=["P3B  TP Séri","P3C  TP Séri","P3B  TP Séri TM","P3C  TP Séri TM"], vals=[16,16,4,4])

r,dr = block(ws,r,dr,
    grp="P3D  (Sérigraphie 2)",
    hdrs=["TP Sérigraphie","TP Sérigraphie TM","",""], vals=[16,4,0,0])

grand_total(ws, r, dr)

# ═══════════════════════════════════════════════════════════════
# GESTION DE PROJET
# ═══════════════════════════════════════════════════════════════
ws, r = init_sheet(wb, "GESTION DE PROJET", "GESTION DE PROJET — Attribution 2026-2027")
dr = []

r,dr = block(ws,r,dr, sec="PHASE 3  (toutes classes P3 : 2P/classe)",
    hdrs=["P3A","P3B","P3C",""], vals=[2,2,2,0])

r,dr = block(ws,r,dr,
    hdrs=["P3D","P3E","",""], vals=[2,2,0,0])

grand_total(ws, r, dr)

# ═══════════════════════════════════════════════════════════════
# SAUVEGARDE
# ═══════════════════════════════════════════════════════════════
out = os.path.join(os.path.expanduser("~"), "Documents",
    "Organisation année scolaire 26.27",
    "Construction logique horaire",
    "Attribution_par_fonction_26-27.xlsx")
wb.save(out)
print("Saved:", out)
