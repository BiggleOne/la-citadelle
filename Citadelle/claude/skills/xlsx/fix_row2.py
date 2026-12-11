# -*- coding: utf-8 -*-
"""
Corrige uniquement la ligne 2 (noms des groupes/classes) dans chaque onglet.
Ne touche à AUCUNE autre ligne.
Après insert_cols(2), les fusions n'ont pas suivi le décalage :
  → Ce script supprime les fusions cassées et les recrée correctement
    en partant de la colonne 3 (C) au lieu de 2 (B).
"""
import os
from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

NIGHT = "004A47"; DEEP = "006B68"; TEAL = "00928E"
WHITE = "FFFFFF"; TEXT = "2C2C2C"; AMBER = "F0C040"

thin = Side(border_style="thin", color="C0C0C0")
bdr  = Border(left=thin, right=thin, top=thin, bottom=thin)

def fp(c): return PatternFill("solid", fgColor=c)
def ff(c, bold=False, sz=8): return Font(name="Arial", color=c, bold=bold, size=sz)
def fa(): return Alignment(horizontal="center", vertical="center", wrap_text=True)

GRP_COLORS = [NIGHT, DEEP, TEAL, "005C59", "007A76", "009A95",
              NIGHT, DEEP, TEAL, "005C59"]

def S(g, l, h, t="std"): return (g, l, h, t)

# ── Définitions des slots (identiques au script de génération) ────────────────

FRANCAIS = [
    S("OBSERVATION",          "OBSa\n(6P)",         6),
    S("OBSERVATION",          "OBSb\n(6P)",         6),
    S("OBSERVATION",          "Co-ens OBS\n(6P)",   6, "coe"),
    S("ORIENTATION",          "ORa\n(5P)",          5),
    S("ORIENTATION",          "ORb\n(5P)",          5),
    S("ORIENTATION",          "Co-ens OR\n(5P)",    5, "coe"),
    S("OR — Supplément T8",   "ORa T8\n(1P)",       1, "sect"),
    S("OR — Supplément T8",   "ORb T8\n(1P)",       1, "sect"),
    S("P2 — Gr.1\nP2A + P2B", "P2A\n(4P)",         4),
    S("P2 — Gr.1\nP2A + P2B", "P2B\n(4P)",         4),
    S("P2 — Gr.1\nP2A + P2B", "Co-ens G1\n(5P)",   5, "coe"),
    S("P2 — Gr.1\nP2A + P2B", "Histoire\nsect.A (1P)", 1, "sect"),
    S("P2 — Gr.2\nP2C + P2D", "P2C\n(4P)",         4),
    S("P2 — Gr.2\nP2C + P2D", "P2D\n(4P)",         4),
    S("P2 — Gr.2\nP2C + P2D", "Co-ens G2\n(5P)",   5, "coe"),
    S("P2 — Gr.2\nP2C + P2D", "Histoire\nsect.A (1P)", 1, "sect"),
    S("P2 — Gr.3\nP2E",       "P2E\n(4P)",          4),
    S("P2 — Gr.3\nP2E",       "Co-ens G3\n(5P)",    5, "coe"),
    S("P3 — Gr.1\nP3A",       "P3A\n(4P)",          4),
    S("P3 — Gr.1\nP3A",       "Co-ens\n(4P)",       4, "coe"),
    S("P3 — Gr.2\nP3B + P3C", "P3B\n(4P)",          4),
    S("P3 — Gr.2\nP3B + P3C", "P3C\n(4P)",          4),
    S("P3 — Gr.2\nP3B + P3C", "Co-ens\n(4P)",       4, "coe"),
    S("P3 — Gr.3\nP3D + P3E", "P3D\n(4P)",          4),
    S("P3 — Gr.3\nP3D + P3E", "P3E\n(4P)",          4),
    S("P3 — Gr.3\nP3D + P3E", "Co-ens\n(4P)",       4, "coe"),
]

MATHS = [
    S("OBSERVATION",          "OBSa\n(6P)",         6),
    S("OBSERVATION",          "OBSb\n(6P)",         6),
    S("OBSERVATION",          "Co-ens OBS\n(6P)",   6, "coe"),
    S("ORIENTATION",          "ORa\n(5P)",          5),
    S("ORIENTATION",          "ORb\n(5P)",          5),
    S("ORIENTATION",          "Co-ens OR\n(5P)",    5, "coe"),
    S("OR — Supplément T8",   "ORa T8\n(1P)",       1, "sect"),
    S("OR — Supplément T8",   "ORb T8\n(1P)",       1, "sect"),
    S("P2 — Gr.1\nP2A + P2B", "Slot A\n(4P)",      4),
    S("P2 — Gr.1\nP2A + P2B", "Slot B\n(4P)",      4),
    S("P2 — Gr.1\nP2A + P2B", "Co-ens G1\n(4P)",   4, "coe"),
    S("P2 — Gr.1\nP2A + P2B", "Math++\nsect. (Bois)", 1, "sect"),
    S("P2 — Gr.2\nP2C + P2D", "Slot A\n(4P)",      4),
    S("P2 — Gr.2\nP2C + P2D", "Slot B\n(4P)",      4),
    S("P2 — Gr.2\nP2C + P2D", "Co-ens G2\n(4P)",   4, "coe"),
    S("P2 — Gr.2\nP2C + P2D", "Math++\nsect. (Bois)", 1, "sect"),
    S("P2 — Gr.3\nP2E",       "P2E\n(4P)",          4),
    S("P2 — Gr.3\nP2E",       "Co-ens G3\n(4P)",    4, "coe"),
    S("P3 — Gr.1\nP3A",       "P3A\n(4P)",          4),
    S("P3 — Gr.1\nP3A",       "Co-ens\n(4P)",       4, "coe"),
    S("P3 — Gr.2\nP3B + P3C", "P3B\n(4P)",          4),
    S("P3 — Gr.2\nP3B + P3C", "P3C\n(4P)",          4),
    S("P3 — Gr.2\nP3B + P3C", "Co-ens P3C\n(4P)",   4, "coe"),
    S("P3 — Gr.3\nP3D + P3E", "P3D\n(4P)",          4),
    S("P3 — Gr.3\nP3D + P3E", "P3E\n(4P)",          4),
    S("P3 — Gr.3\nP3D + P3E", "Co-ens P3E\n(4P)",   4, "coe"),
]

INFORMATIQUE = [
    S("OBSERVATION",          "OBSa\n(2P)",         2),
    S("OBSERVATION",          "OBSb\n(2P)",         2),
    S("ORIENTATION",          "ORa\n(2P)",          2),
    S("ORIENTATION",          "ORb\n(1P)",          1),
    S("P2 — Gr.1\nP2A + P2B", "Slot A\n(1P)",      1),
    S("P2 — Gr.1\nP2A + P2B", "Slot B\n(1P)",      1),
    S("P2 — Gr.1\nP2A + P2B", "Info++ A+E\n(1P)",  1, "sect"),
    S("P2 — Gr.2\nP2C + P2D", "Slot A\n(1P)",      1),
    S("P2 — Gr.2\nP2C + P2D", "Slot B\n(1P)",      1),
    S("P2 — Gr.2\nP2C + P2D", "Info++ A+E\n(1P)",  1, "sect"),
    S("P2 — Gr.3\nP2E",       "Slot A\n(1P)",       1),
    S("P2 — Gr.3\nP2E",       "Slot B\n(1P)",       1),
    S("P2 — Gr.3\nP2E",       "Info++ A\n(1P)",     1, "sect"),
    S("P3 — Gr.1\nP3A",       "Slot A\n(2P)",       2),
    S("P3 — Gr.1\nP3A",       "Slot B\n(2P)",       2),
    S("P3 — Gr.1\nP3A",       "Co-ens\n(2P)",       2, "coe"),
    S("P3 — Gr.2\nP3B + P3C", "P3B\n(1P)",          1),
    S("P3 — Gr.2\nP3B + P3C", "P3C\n(1P)",          1),
    S("P3 — Gr.3\nP3D + P3E", "P3D\n(1P)",          1),
    S("P3 — Gr.3\nP3D + P3E", "P3E\n(1P)",          1),
]

EPS = [
    S("OBSERVATION",              "OBSa\n(2P)",          2),
    S("OBSERVATION",              "OBSb\n(2P)",          2),
    S("OBSERVATION",              "Co-ens OBS\n(2P)",    2, "coe"),
    S("ORIENTATION\n(+Natation)", "ORa EPS\n(2P)",       2),
    S("ORIENTATION\n(+Natation)", "ORb EPS\n(2P)",       2),
    S("ORIENTATION\n(+Natation)", "Co-ens EPS\n(2P)",    2, "coe"),
    S("ORIENTATION\n(+Natation)", "ORa Natation\n(2P)",  2, "sect"),
    S("ORIENTATION\n(+Natation)", "ORb Natation\n(2P)",  2, "sect"),
    S("ORIENTATION\n(+Natation)", "Co-ens Nat.\n(2P)",   2, "coe"),
    S("P2 — Gr.1\nP2A + P2B",    "Slot A\n(2P)",        2),
    S("P2 — Gr.1\nP2A + P2B",    "Slot B\n(2P)",        2),
    S("P2 — Gr.1\nP2A + P2B",    "Co-ens\n(2P)",        2, "coe"),
    S("P2 — Gr.2\nP2C + P2D",    "Slot A\n(2P)",        2),
    S("P2 — Gr.2\nP2C + P2D",    "Slot B\n(2P)",        2),
    S("P2 — Gr.2\nP2C + P2D",    "Co-ens\n(2P)",        2, "coe"),
    S("P2 — Gr.3\nP2E",          "Slot A\n(2P)",        2),
    S("P2 — Gr.3\nP2E",          "Slot B\n(2P)",        2),
    S("P2 — Gr.3\nP2E",          "Co-ens\n(2P)",        2, "coe"),
    S("P3 — Gr.1\nP3A",          "Slot A\n(2P)",        2),
    S("P3 — Gr.1\nP3A",          "Slot B\n(2P)",        2),
    S("P3 — Gr.2\nP3B + P3C",    "P3B\n(2P)",           2),
    S("P3 — Gr.2\nP3B + P3C",    "P3C\n(2P)",           2),
    S("P3 — Gr.2\nP3B + P3C",    "Co-ens\n(2P)",        2, "coe"),
    S("P3 — Gr.3\nP3D + P3E",    "P3D\n(2P)",           2),
    S("P3 — Gr.3\nP3D + P3E",    "P3E\n(2P)",           2),
    S("P3 — Gr.3\nP3D + P3E",    "Co-ens\n(2P)",        2, "coe"),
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
    S("OBSERVATION",       "OBSa\n(5P)",        5),
    S("OBSERVATION",       "OBSb\n(5P)",        5),
    S("OBSERVATION",       "Co-ens OBSa\n(5P)", 5, "coe"),
    S("OR",                "ORb\n(13P)",        13),
    S("OR",                "LP ORb\n(1P)",       1, "sect"),
    S("OR",                "THS ORb\n(2P)",      2, "sect"),
    S("P2 — P2A\n(Bois 1)","TP Bois\n(17P)",    17),
    S("P2 — P2A\n(Bois 1)","LP\n(1P)",           1, "sect"),
    S("P2 — P2A\n(Bois 1)","THS\n(2P)",          2, "sect"),
    S("P2 — P2B\n(Bois 2)","TP Bois\n(17P)",    17),
    S("P2 — P2B\n(Bois 2)","Co-ens\n(17P)",     17, "coe"),
    S("P2 — P2B\n(Bois 2)","LP\n(1P)",           1, "sect"),
    S("P2 — P2B\n(Bois 2)","THS\n(2P)",          2, "sect"),
    S("P3 — P3D + P3E",    "P3D TP\n(17P)",     17),
    S("P3 — P3D + P3E",    "P3E TP\n(17P)",     17),
    S("P3 — P3D + P3E",    "LP\n(1P chac.)",     2, "sect"),
    S("P3 — P3D + P3E",    "THS\n(2P chac.)",    4, "sect"),
]

TP_AM = [
    S("OBSERVATION",           "OBSa\n(5P)",       5),
    S("OBSERVATION",           "OBSb\n(5P)",       5),
    S("OBSERVATION",           "Co-ens OBSa\n(5P)",5, "coe"),
    S("OBSERVATION",           "Co-ens EFS\n(5P)", 5, "coe"),
    S("ORIENTATION",           "ORa TP\n(12P)",   12),
    S("ORIENTATION",           "ORa Hab.\n(3P)",   3, "sect"),
    S("P2 — P2D\n(Arts men.)", "TP AM\n(15P)",    15),
    S("P2 — P2D\n(Arts men.)", "Hab.\n(5P)",       5, "sect"),
    S("P2 — P2D\n(Arts men.)", "EFS\n(1P)",        1, "sect"),
    S("P2 — P2D\n(Arts men.)", "Co-ens EFS\n(1P)", 1, "coe"),
    S("P2 — P2E\n(Services)",  "TP AM\n(17P)",    17),
    S("P2 — P2E\n(Services)",  "Hab.\n(3P)",       3, "sect"),
    S("P3 — P3A",              "TP AM\n(17P)",    17),
    S("P3 — P3A",              "Hab.\n(5P)",       5, "sect"),
]

TP_MAG = [
    S("OBSERVATION",  "OBSa\n(5P)",       5),
    S("OBSERVATION",  "OBSb\n(5P)",       5),
    S("OBSERVATION",  "Co-ens OBSa\n(5P)",5, "coe"),
    S("ORIENTATION",  "ORa TP\n(12P)",   12),
    S("ORIENTATION",  "ORa Sc.eco\n(2P)", 2, "sect"),
    S("ORIENTATION",  "ORa Neerl.\n(1P)", 1, "sect"),
    S("P2 — P2C",     "TP Mag.\n(17P)",  17),
    S("P2 — P2C",     "Co-ens\n(17P)",   17, "coe"),
    S("P2 — P2C",     "Sc.eco\n(2P)",     2, "sect"),
    S("P2 — P2C",     "Neerl.\n(1P)",     1, "sect"),
    S("P3 — P3C",     "TP Mag.\n(17P)",  17),
    S("P3 — P3C",     "Sc.eco\n(2P)",     2, "sect"),
    S("P3 — P3D",     "TP Mag.\n(17P)",  17),
    S("P3 — P3D",     "Co-ens\n(17P)",   17, "coe"),
    S("P3 — P3D",     "Sc.eco\n(2P)",     2, "sect"),
]

TP_SERI = [
    S("P3B + P3C\n(Serigraphie 1)", "P3B TP\n(16P)", 16),
    S("P3B + P3C\n(Serigraphie 1)", "P3C TP\n(16P)", 16),
    S("P3B + P3C\n(Serigraphie 1)", "P3B TM\n(4P)",   4, "sect"),
    S("P3B + P3C\n(Serigraphie 1)", "P3C TM\n(4P)",   4, "sect"),
    S("P3D\n(Serigraphie 2)",        "P3D TP\n(16P)", 16),
    S("P3D\n(Serigraphie 2)",        "P3D TM\n(4P)",   4, "sect"),
]

GDP = [
    S("PHASE 3 — Gestion de projet\n(2P par classe)", "P3A\n(2P)", 2),
    S("PHASE 3 — Gestion de projet\n(2P par classe)", "P3B\n(2P)", 2),
    S("PHASE 3 — Gestion de projet\n(2P par classe)", "P3C\n(2P)", 2),
    S("PHASE 3 — Gestion de projet\n(2P par classe)", "P3D\n(2P)", 2),
    S("PHASE 3 — Gestion de projet\n(2P par classe)", "P3E\n(2P)", 2),
]

TAB_SLOTS = {
    "FRANCAIS":         FRANCAIS,
    "MATHEMATIQUES":    MATHS,
    "INFORMATIQUE":     INFORMATIQUE,
    "EPS & NATATION":   EPS,
    "CPC":              CPC,
    "ED MUSICALE":      ED_MUS,
    "ED PLASTIQUE":     ED_PLAS,
    "ED SOCIALE":       ED_SOC,
    "TP BOIS":          TP_BOIS,
    "TP ARTS MENAGER":  TP_AM,
    "TP MAGASIN":       TP_MAG,
    "TP SERIGRAPHIE":   TP_SERI,
    "GESTION DE PROJET":GDP,
}


def fix_row2(ws, slots):
    n_slots = len(slots)
    # Après insert_cols(2) : col A=1, col B=2 (Ancienneté), slots débutent col 3
    COL_S_START  = 3
    COL_S_END    = 2 + n_slots
    COL_SUBTOTAL = 3 + n_slots
    COL_TITU     = 4 + n_slots
    COL_COORD    = 7 + n_slots
    COL_TOTAL    = 8 + n_slots
    COL_NOMIN    = 9 + n_slots
    COL_DIFF     = 11 + n_slots   # Nomination + Congé + Écart

    # 1. Supprimer toutes les fusions de la ligne 2
    to_remove = [str(m) for m in list(ws.merged_cells.ranges)
                 if m.min_row == 2 and m.max_row == 2]
    for rng in to_remove:
        ws.unmerge_cells(rng)

    # 2. Reconstruire les groupes de slots
    groups = []
    cur_grp, g_start = None, COL_S_START
    for i, (grp, lbl, hrs, typ) in enumerate(slots):
        col_i = COL_S_START + i
        if grp != cur_grp:
            if cur_grp is not None:
                groups.append((cur_grp, g_start, col_i - 1))
            cur_grp, g_start = grp, col_i
    groups.append((cur_grp, g_start, COL_S_END))

    # 3. Cellule A2 : fond NIGHT (inchangé)
    c = ws.cell(2, 1)
    c.fill = fp(NIGHT); c.border = bdr

    # 4. Cellule B2 (Ancienneté) : fond NIGHT
    c = ws.cell(2, 2)
    c.fill = fp(NIGHT); c.border = bdr

    # 5. Groupes slots
    for gi, (glbl, gs, ge) in enumerate(groups):
        color = GRP_COLORS[gi % len(GRP_COLORS)]
        for col in range(gs, ge + 1):
            c = ws.cell(2, col)
            c.value = glbl if col == gs else ""
            c.fill = fp(color)
            c.font = ff(WHITE, bold=True)
            c.alignment = fa()
            c.border = bdr
        if ge > gs:
            ws.merge_cells(start_row=2, start_column=gs,
                           end_row=2, end_column=ge)

    # 6. SOUS-TOTAL
    c = ws.cell(2, COL_SUBTOTAL)
    c.value = "SOUS-TOTAL\nens."
    c.fill = fp(NIGHT); c.font = ff(WHITE, True); c.alignment = fa(); c.border = bdr

    # 7. FONCTIONS (fusionnées)
    for col in range(COL_TITU, COL_COORD + 1):
        c = ws.cell(2, col)
        c.value = "FONCTIONS" if col == COL_TITU else ""
        c.fill = fp("5B4A8A"); c.font = ff(WHITE, True)
        c.alignment = fa(); c.border = bdr
    ws.merge_cells(start_row=2, start_column=COL_TITU,
                   end_row=2, end_column=COL_COORD)

    # 8. TOTAL GÉNÉRAL
    c = ws.cell(2, COL_TOTAL)
    c.value = "TOTAL\nGÉNÉRAL"
    c.fill = fp(NIGHT); c.font = ff(WHITE, True); c.alignment = fa(); c.border = bdr

    # 9. RÉFÉRENCE (Nomination + Congé + Écart fusionnés)
    for col in range(COL_NOMIN, COL_DIFF + 1):
        c = ws.cell(2, col)
        c.value = "RÉFÉRENCE" if col == COL_NOMIN else ""
        c.fill = fp(AMBER); c.font = ff(TEXT, True)
        c.alignment = fa(); c.border = bdr
    ws.merge_cells(start_row=2, start_column=COL_NOMIN,
                   end_row=2, end_column=COL_DIFF)


def run():
    path = os.path.join(
        os.path.expanduser("~"), "Documents",
        "Organisation année scolaire 26.27",
        "Construction logique horaire",
        "Choix_heures_26-27.xlsx",
    )
    wb = load_workbook(path)

    for tab, slots in TAB_SLOTS.items():
        if tab not in wb.sheetnames:
            print(f"  [MANQUANT] {tab}")
            continue
        fix_row2(wb[tab], slots)
        print(f"  {tab}")

    wb.save(path)
    print(f"\nFichier sauvegardé : {path}")


if __name__ == "__main__":
    run()
