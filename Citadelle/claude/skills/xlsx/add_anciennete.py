# -*- coding: utf-8 -*-
"""
Insère une colonne Ancienneté en colonne B (après le nom) dans chaque onglet.
Utilise insert_cols(2) — décale tout vers la droite sans toucher aux données.
"""
import os
from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

NIGHT = "004A47"; TEXT = "2C2C2C"; WHITE = "FFFFFF"
PALE  = "E0F4F3"; SAND = "E8DCC8"; LGREY = "F2F2F2"

thin = Side(border_style="thin", color="C0C0C0")
bdr  = Border(left=thin, right=thin, top=thin, bottom=thin)

def fp(c): return PatternFill("solid", fgColor=c)
def ff(c, bold=False, sz=9): return Font(name="Arial", color=c, bold=bold, size=sz)
def fa(h="center", wrap=False, v="center"):
    return Alignment(horizontal=h, vertical=v, wrap_text=wrap)

ANCIENNETE = {
    "Puffet Michèle":              10372,
    "Loos Laurence":                9881,
    "Soos Mélusine":                8794,
    "Viglione Claudio":             8654,
    "Amnad Meriem":                 8444,
    "Pirenne Barbara":              8282,
    "El Amrani Aïcha":              8282,
    "Coulon Sophie":                8057,
    "Liegeois Catherine":           7800,
    "De Leus Henri":                7784,
    "Rouissi Leyla":                6532,
    "Roger France Marie-Isabelle":  6325,
    "Di Berardino Natacha":         6081,
    "Godet Claire":                 6396,
    "Ullens De Schooten Catherine": 5970,
    "Baqloul Abderrahime":          5964,
    "Bensalah Asmaa":               5964,
    "Chapelle Jérôme":              5951,
    "Quinet Cécile":                5726,
    "Couloubaritsis Daphni":        5688,
    "Drappier Grégory":             5472,
    "Nouhi Mouncef":                5456,
    "Druart Serge":                 5370,
    "Pasqualino Anna":              5586,
    "Couvreur Morgane":             5111,
    "Herbet Henri":                 5097,
    "Kechiche Jessica":             5100,
    "Mesfioui Raja Mohamed":        5089,
    "Mvuesa-Mbala Cédric":          4917,
    "Martinez Fornas Noemi":        4800,
    "Walbrecq Ingrid":              4422,
    "El Bied Chadia":               4873,
    "Chahed Sabah":                 4115,
    "Outers Simon":                 3829,
    "Rensonnet Charlotte":          3741,
    "Rashidi-Shabani":              3900,
    "Tanner Léa":                   3600,
    "Bajati Fatima":                3134,
    "Fellah Soraya":                3018,
    "Hanchi Youssef":               3457,
}

ROW_HEADER = 3
ROW_DISPO  = 4
ROW_START  = 5
ROW_END    = 19
ROW_ATTR   = 21
ROW_RESTE  = 22


def run():
    path = os.path.join(
        os.path.expanduser("~"), "Documents",
        "Organisation année scolaire 26.27",
        "Construction logique horaire",
        "Choix_heures_26-27.xlsx",
    )
    wb = load_workbook(path)

    for tab in wb.sheetnames:
        ws = wb[tab]

        # ── Insertion de la colonne en position 2 ──────────────────
        ws.insert_cols(2)
        ws.column_dimensions["B"].width = 11

        # ── Mise à jour du freeze_panes (A figé → A+B figés) ───────
        ws.freeze_panes = "C5"

        # ── Row 1 : fond NIGHT (fait partie du titre fusionné) ──────
        c = ws.cell(1, 2)
        c.fill = fp(NIGHT)
        c.font = ff(WHITE, sz=13)
        c.border = bdr

        # ── Row 2 : fond NIGHT ──────────────────────────────────────
        c = ws.cell(2, 2)
        c.fill = fp(NIGHT)
        c.border = bdr

        # ── Row 3 : en-tête ─────────────────────────────────────────
        c = ws.cell(ROW_HEADER, 2)
        c.value = "Ancienneté"
        c.fill = fp(NIGHT)
        c.font = ff(WHITE, bold=True, sz=9)
        c.alignment = fa("center", wrap=True)
        c.border = bdr

        # ── Row 4 : Postes disponibles — vide ───────────────────────
        c = ws.cell(ROW_DISPO, 2)
        c.fill = fp(NIGHT)
        c.border = bdr

        # ── Rows 5-19 : ancienneté par prof ─────────────────────────
        for row_i in range(ROW_START, ROW_END + 1):
            bg = LGREY if (row_i - ROW_START) % 2 else WHITE
            name = (ws.cell(row_i, 1).value or "").strip()
            val = ANCIENNETE.get(name)

            c = ws.cell(row_i, 2)
            c.value = val
            c.fill = fp(bg)
            c.font = ff(TEXT, bold=False, sz=9)
            c.alignment = fa("center")
            c.border = bdr

        # ── Row 20 : spacer ─────────────────────────────────────────
        ws.cell(20, 2).border = bdr

        # ── Row 21 : heures attribuées ──────────────────────────────
        c = ws.cell(ROW_ATTR, 2)
        c.fill = fp(PALE)
        c.border = bdr

        # ── Row 22 : reste à attribuer ──────────────────────────────
        c = ws.cell(ROW_RESTE, 2)
        c.fill = fp(SAND)
        c.border = bdr

        print(f"  {tab}")

    wb.save(path)
    print(f"\nFichier sauvegardé : {path}")


if __name__ == "__main__":
    run()
