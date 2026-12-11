# -*- coding: utf-8 -*-
"""
Remplit la colonne Nomination dans chaque onglet de Choix_heures_26-27.xlsx.
Valeurs issues de Synthese_attributions_26-27.xlsx (colonne Périodes nommées).
Pour les profs multi-fonctions, la nomination correspond à la fonction du tab.
"""
import os
from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

# ── Nominations par onglet ────────────────────────────────────────────────────
# Source : Synthese_attributions_26-27.xlsx — colonne "Périodes nommées"
# Multi-fonctions → nomination totale (1 seule ligne dans le Synthèse)

NOMINATIONS = {
    "FRANCAIS": {
        "Loos Laurence":               19,
        "Soos Mélusine":               19,
        "Rouissi Leyla":               19,
        "Roger France Marie-Isabelle": 19,
        "Quinet Cécile":               19,
        "Couloubaritsis Daphni":       19,
        "Puffet Michèle":              19,
        "Kechiche Jessica":            19,
    },
    "MATHEMATIQUES": {
        "Baqloul Abderrahime":   19,
        "Bensalah Asmaa":        19,
        "Coulon Sophie":         19,
        "De Leus Henri":         19,   # CG Mathématique / CG Sciences éco
        "Martinez Fornas Noemi": 19,
        "Kechiche Jessica":      19,
    },
    "INFORMATIQUE": {
        "Bajati Fatima":  21,   # CT Secrétariat Bureautique (11p) + Sciences éco (10p)
        "Fellah Soraya":  22,   # CT Secrétariat Bureautique
    },
    "EPS & NATATION": {
        "Viglione Claudio":  19,
        "Couvreur Morgane":  19,
        "Hanchi Youssef":     4,
    },
    "CPC": {
        "Rashidi-Shabani": 19,
    },
    "ED MUSICALE": {
        "Ullens De Schooten Catherine": 19,
    },
    "ED PLASTIQUE": {
        "Godet Claire": 19,
    },
    "ED SOCIALE": {
        "Puffet Michèle":              19,
        "Coulon Sophie":               19,
        "Kechiche Jessica":            19,
        "Bensalah Asmaa":              19,
        "Roger France Marie-Isabelle": 19,
    },
    "TP BOIS": {
        "Chapelle Jérôme":    22,
        "Drappier Grégory":   22,
        "Nouhi Mouncef":      22,
        "Druart Serge":       22,
        "Herbet Henri":       22,
        "Mvuesa-Mbala Cédric":22,
    },
    "TP ARTS MENAGER": {
        "Pirenne Barbara":    22,   # TP AM (21p) + CT ESF (1p)
        "Liegeois Catherine": 22,
        "Chahed Sabah":       22,
        "El Amrani Aïcha":    22,   # TP Habillement
        "Amnad Meriem":       22,   # TP Magasin (19p) + TP Habillement (3p)
    },
    "TP MAGASIN": {
        "Amnad Meriem":            22,
        "Di Berardino Natacha":    22,
        "Mesfioui Raja Mohamed":   22,
        "El Bied Chadia":          22,
        "Walbrecq Ingrid":         22,
        "Rensonnet Charlotte":     22,   # TP Sérigraphie (19p) + TP Magasin (3p)
        "De Leus Henri":           19,   # CG Math (9p) + CG Sciences éco (10p)
    },
    "TP SERIGRAPHIE": {
        "Outers Simon":        14,
        "Rensonnet Charlotte": 22,
        "Pasqualino Anna":     21,   # TP Sérigraphie (9p) + Éd. plastique (12p)
        "Tanner Léa":          22,
    },
    "GESTION DE PROJET": {},
}

ROW_START = 5
ROW_END   = 19


# ── Congés connus ─────────────────────────────────────────────────────────────
# Source : Synthèse attributions — Congé déduit de la nomination (CG Français)
CONGES = {
    "FRANCAIS": {
        "Loos Laurence": 5,   # 19p nomination − 14p attribués = 5p congé DPPR
    },
}


def find_col(ws, label):
    """Trouve une colonne par son label en ligne 3."""
    for col in range(1, ws.max_column + 1):
        val = ws.cell(3, col).value
        if val and label in str(val):
            return col
    return None


def run():
    path = os.path.join(
        os.path.expanduser("~"), "Documents",
        "Organisation année scolaire 26.27",
        "Construction logique horaire",
        "Choix_heures_26-27.xlsx",
    )
    wb = load_workbook(path)

    for tab, noms in NOMINATIONS.items():
        if tab not in wb.sheetnames:
            print(f"  [MANQUANT] {tab}")
            continue
        ws = wb[tab]
        col_nom = find_col(ws, "Nomination")
        col_cng = find_col(ws, "Congé")
        if col_nom is None:
            print(f"  [ERREUR] colonne Nomination introuvable dans {tab}")
            continue

        placed = 0
        for row_i in range(ROW_START, ROW_END + 1):
            name = (ws.cell(row_i, 1).value or "").strip()
            if name in noms:
                ws.cell(row_i, col_nom).value = noms[name]
                placed += 1
            # Congés
            if col_cng and tab in CONGES and name in CONGES[tab]:
                ws.cell(row_i, col_cng).value = CONGES[tab][name]

        print(f"  {tab:20s}: {placed} nomination(s) placée(s)")

    wb.save(path)
    print(f"\nFichier sauvegardé : {path}")


if __name__ == "__main__":
    run()
