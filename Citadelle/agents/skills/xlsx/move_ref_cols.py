# -*- coding: utf-8 -*-
"""
Déplace les colonnes Nomination / Congé / Écart de la fin vers la position C, D, E
(juste après Nom et Ancienneté), dans chaque onglet.

Préserve TOUTES les valeurs saisies manuellement et les fusions de classes.
Réécrit les formules après le glissement.
"""
import os, sys, copy
sys.stdout.reconfigure(encoding='utf-8')
from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

AMBER = "F0C040"; NIGHT = "004A47"; WHITE = "FFFFFF"; TEXT = "2C2C2C"
_thin = Side(border_style="thin", color="C0C0C0")
_bdr  = Border(left=_thin, right=_thin, top=_thin, bottom=_thin)

ROW_DISPO = 4
ROW_START = 5
ROW_END   = 19
ROW_ATTR  = 21
ROW_RESTE = 22
NEW_NOM_COL = 3   # C
NEW_CNG_COL = 4   # D
NEW_ECA_COL = 5   # E
NEW_FIRST_SLOT = 6  # F


def find_col(ws, label, row=3):
    for col in range(1, ws.max_column + 2):
        v = ws.cell(row, col).value
        if v and label.lower() in str(v).lower():
            return col
    return None


def copy_cell_data(src):
    """Retourne un dict avec les propriétés de la cellule (safe pour MergedCell)."""
    try:
        val = src.value
    except Exception:
        val = None
    try:
        fill = copy.copy(src.fill)
        font = copy.copy(src.font)
        aln  = copy.copy(src.alignment)
        bdr  = copy.copy(src.border)
        nf   = src.number_format
    except Exception:
        fill = PatternFill()
        font = Font()
        aln  = Alignment()
        bdr  = Border()
        nf   = "General"
    return dict(value=val, fill=fill, font=font, alignment=aln, border=bdr, number_format=nf)


def paste_cell_data(dst, data):
    dst.value        = data['value']
    dst.fill         = data['fill']
    dst.font         = data['font']
    dst.alignment    = data['alignment']
    dst.border       = data['border']
    dst.number_format = data['number_format']


def move_tab(ws):
    col_nom = find_col(ws, "Nomination")
    col_cng = find_col(ws, "Congé")
    col_eca = find_col(ws, "Écart")

    if not col_nom:
        return "SKIP — Nomination introuvable"

    # Vérification consécutivité
    if col_cng != col_nom + 1 or col_eca != col_nom + 2:
        return f"SKIP — colonnes non consécutives ({col_nom},{col_cng},{col_eca})"

    max_row = max(ws.max_row, ROW_RESTE)

    # ── 1. Sauvegarder les données des 3 colonnes (toutes lignes) ────────
    saved = {}
    for key, col in [("nom", col_nom), ("cng", col_cng), ("eca", col_eca)]:
        saved[key] = [copy_cell_data(ws.cell(r, col)) for r in range(1, max_row + 1)]
        L = get_column_letter(col)
        saved[key + "_w"] = ws.column_dimensions[L].width

    # ── 2. Sauvegarder la ligne 2 (groupes + RÉFÉRENCE) ──────────────────
    row2 = []
    for m in list(ws.merged_cells.ranges):
        if m.min_row == 2 and m.max_row == 2:
            anchor = ws.cell(2, m.min_col)
            row2.append(dict(
                min_col=m.min_col, max_col=m.max_col,
                value=anchor.value,
                fill=copy.copy(anchor.fill),
                font=copy.copy(anchor.font),
                align=copy.copy(anchor.alignment),
            ))

    # ── 3. Supprimer TOUTES les fusions ligne 2 (pour éviter corruption) ─
    for rng in [str(m) for m in list(ws.merged_cells.ranges)
                if m.min_row == 2 and m.max_row == 2]:
        ws.unmerge_cells(rng)

    # ── 4. Sauvegarder ligne 1 (titre fusionné) ──────────────────────────
    row1 = []
    for m in list(ws.merged_cells.ranges):
        if m.min_row == 1 and m.max_row == 1:
            anchor = ws.cell(1, m.min_col)
            row1.append(dict(
                min_col=m.min_col, max_col=m.max_col,
                value=anchor.value,
                fill=copy.copy(anchor.fill),
                font=copy.copy(anchor.font),
            ))
    for rng in [str(m) for m in list(ws.merged_cells.ranges)
                if m.min_row == 1 and m.max_row == 1]:
        ws.unmerge_cells(rng)

    # ── 5. Insérer 3 colonnes à la position 3 ────────────────────────────
    ws.insert_cols(3, 3)

    # ── 6. Écrire les 3 colonnes à leurs nouvelles positions (C, D, E) ───
    for new_col, key in [(NEW_NOM_COL, "nom"), (NEW_CNG_COL, "cng"), (NEW_ECA_COL, "eca")]:
        L = get_column_letter(new_col)
        ws.column_dimensions[L].width = saved[key + "_w"]
        for r_i, cdata in enumerate(saved[key], start=1):
            paste_cell_data(ws.cell(r_i, new_col), cdata)

    # ── 7. Supprimer les anciennes colonnes (décalées de +3) ─────────────
    ws.delete_cols(col_nom + 3, 3)

    # ── 8. Restaurer la ligne 2 (groupes de classes, décalés de +3) ──────
    for grp in row2:
        old_min = grp['min_col']
        # Les colonnes référence (>= col_nom) ne sont PAS restaurées ici
        # (elles seront recréées comme RÉFÉRENCE à C:E)
        if old_min >= col_nom:
            continue
        new_min = old_min + 3   # décalage dû à l'insertion
        new_max = grp['max_col'] + 3
        for col in range(new_min, new_max + 1):
            c = ws.cell(2, col)
            c.value     = grp['value'] if col == new_min else ""
            c.fill      = grp['fill']
            c.font      = grp['font']
            c.alignment = grp['align']
            c.border    = _bdr
        if new_max > new_min:
            ws.merge_cells(start_row=2, start_column=new_min,
                           end_row=2, end_column=new_max)

    # ── 9. Créer l'en-tête RÉFÉRENCE en C2:E2 ────────────────────────────
    for col in [NEW_NOM_COL, NEW_CNG_COL, NEW_ECA_COL]:
        c = ws.cell(2, col)
        c.value     = "RÉFÉRENCE" if col == NEW_NOM_COL else ""
        c.fill      = PatternFill("solid", fgColor=AMBER)
        c.font      = Font(name="Arial", color=TEXT, bold=True, size=8)
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border    = _bdr
    ws.merge_cells(start_row=2, start_column=NEW_NOM_COL,
                   end_row=2, end_column=NEW_ECA_COL)

    # ── 10. Restaurer la ligne 1 (titre) avec la bonne largeur ───────────
    if row1:
        new_max_col = ws.max_column
        for r1 in row1:
            ws.merge_cells(start_row=1, start_column=1,
                           end_row=1, end_column=new_max_col)
            c = ws.cell(1, 1)
            c.value = r1['value']
            c.fill  = r1['fill']
            c.font  = r1['font']
            break   # une seule fusion en ligne 1

    # ── 11. Cols A2 et B2 (Nom + Ancienneté) : fond NIGHT ────────────────
    for col in [1, 2]:
        c = ws.cell(2, col)
        c.fill   = PatternFill("solid", fgColor=NIGHT)
        c.border = _bdr

    # ── 12. Réécrire toutes les formules ─────────────────────────────────
    rewrite_formulas(ws)

    return f"NOM→C | CONGÉ→D | ÉCART→E | slots→F… | max_col={ws.max_column}"


def rewrite_formulas(ws):
    """
    Reécrit TOUTES les formules calculées (ne touche pas aux valeurs saisies).
    Structure après déplacement :
      A=Nom | B=Anc. | C=Nom | D=Congé | E=Écart | F…=slots | ST | funcs | TOTAL | REM
    """
    col_nom = NEW_NOM_COL   # C = 3
    col_cng = NEW_CNG_COL   # D = 4
    col_eca = NEW_ECA_COL   # E = 5
    col_st  = find_col(ws, "SOUS-TOTAL")
    col_tot = find_col(ws, "GÉNÉRAL")
    if not col_st or not col_tot:
        return

    last_slot = col_st - 1
    last_func = col_tot - 1
    L_first = get_column_letter(NEW_FIRST_SLOT)
    L_last  = get_column_letter(last_slot)
    L_st    = get_column_letter(col_st)
    L_lf    = get_column_letter(last_func)
    L_tot   = get_column_letter(col_tot)
    L_nom   = get_column_letter(col_nom)
    L_cng   = get_column_letter(col_cng)
    L_eca   = get_column_letter(col_eca)

    # Ligne 4 : SOUS-TOTAL DISPO et TOTAL GÉNÉRAL DISPO
    ws.cell(ROW_DISPO, col_st).value  = f"=SUM({L_first}{ROW_DISPO}:{L_last}{ROW_DISPO})"
    ws.cell(ROW_DISPO, col_tot).value = f"=SUM({L_st}{ROW_DISPO}:{L_lf}{ROW_DISPO})"

    # Lignes 5-19 : SOUS-TOTAL, TOTAL GÉNÉRAL, ÉCART
    for row in range(ROW_START, ROW_END + 1):
        ws.cell(row, col_st).value  = f"=SUM({L_first}{row}:{L_last}{row})"
        ws.cell(row, col_tot).value = f"=SUM({L_st}{row}:{L_lf}{row})"
        ws.cell(row, col_eca).value = (
            f'=IF({L_tot}{row}="","",{L_tot}{row}-'
            f'({L_nom}{row}-IF({L_cng}{row}="",0,{L_cng}{row})))'
        )

    # Ligne 21 ATTR : chaque colonne de F à TOTAL
    for col in range(NEW_FIRST_SLOT, col_tot + 1):
        L = get_column_letter(col)
        ws.cell(ROW_ATTR, col).value = f"=SUM({L}{ROW_START}:{L}{ROW_END})"

    # Ligne 22 RESTE : chaque colonne de F à TOTAL
    for col in range(NEW_FIRST_SLOT, col_tot + 1):
        L = get_column_letter(col)
        ws.cell(ROW_RESTE, col).value = f"={L}{ROW_DISPO}-{L}{ROW_ATTR}"


def run():
    path = os.path.join(os.path.expanduser("~"), "Documents",
        "Organisation année scolaire 26.27", "Construction logique horaire",
        "Choix_heures_26-27.xlsx")
    wb = load_workbook(path)

    for tab in wb.sheetnames:
        result = move_tab(wb[tab])
        print(f"  {tab:25s}: {result}")

    wb.save(path)
    print(f"\nSauvegardé : {path}")


if __name__ == "__main__":
    run()
