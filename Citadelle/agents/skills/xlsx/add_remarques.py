# -*- coding: utf-8 -*-
"""
Ajoute une colonne "Remarque" dans chaque onglet de Choix_heures_26-27.xlsx.
Contenu : charge (si pas temps plein) + cours/phases demandés + remarques cours.
"""
import os
from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

NIGHT = "004A47"; PALE = "E0F4F3"; SAND = "E8DCC8"
WHITE = "FFFFFF"; TEXT = "2C2C2C"; LGREY = "F2F2F2"

thin = Side(border_style="thin", color="C0C0C0")
bdr  = Border(left=thin, right=thin, top=thin, bottom=thin)

def fp(c): return PatternFill("solid", fgColor=c)
def ff(c, bold=False, sz=9): return Font(name="Arial", color=c, bold=bold, size=sz)
def fa(h="left", wrap=True, v="top"):
    return Alignment(horizontal=h, vertical=v, wrap_text=wrap)


# ── Données issues du TXT Récap désidératas ──────────────────────────────────
# Format : Charge (si partiel) + Cours/phases demandés + Remarques sur les cours
# Les lignes vides = prof présent mais aucune info pertinente dans le TXT

REMARKS = {
    # FRANCAIS ──────────────────────────────────────────────────────
    "Loos Laurence":
        "Charge : 3/4 temps DPPR\n"
        "Demande : P1 Français, P2 Français, T8, P1 Français prof",

    "Soos Mélusine":
        "Demande : P3 et P2 Français, P2 Histoire, Français prof",

    "Rouissi Leyla":
        "Demande : Phase 3 Français\n"
        "Note : Collaboration avec Soos",

    "Roger France Marie-Isabelle":
        "Demande : P1-P2-P3 Français, P2 Français prof, P2 Éd. sociale\n"
        "Note : Co-enseignement FLE et alphabétisation (toutes phases)",

    "Quinet Cécile":
        "Note : Ne désire pas revenir à l'EPEP (pas de poste actuel)",

    "Couloubaritsis Daphni":
        "Demande : Morale + P3 Français",

    "Puffet Michèle":
        "Charge : 1/2\n"
        "Demande : P3 Français, P3 Éd. sociale\n"
        "Note : Disponible pour co-enseignement",

    "Kechiche Jessica":
        "Demande : P1-P2 Français, P1 Éd. sociale, P1 Français T8",

    # MATHEMATIQUES ─────────────────────────────────────────────────
    "Baqloul Abderrahime": "",

    "Bensalah Asmaa":
        "Demande : P1-P2 Maths + P1-P3 Éd. sociale",

    "Coulon Sophie":
        "Demande : P1 Maths, P2-P3 co-enseignement\n"
        "Note : Co-ens avec De Leus — blocs de 2P par classe",

    "De Leus Henri":
        "Demande : P2-P3 Maths + P2-P3 Sciences éco",

    "Martinez Fornas Noemi":
        "Demande : P1-P2-P3 Maths + Maths prof",

    # INFORMATIQUE ──────────────────────────────────────────────────
    "Bajati Fatima":
        "Charge : 1/2\n"
        "Demande : P2-P3 Informatique AM, P2 Sciences éco",

    "Fellah Soraya":
        "Charge : 1/2\n"
        "Demande : P1-P3 Informatique",

    # EPS & NATATION ────────────────────────────────────────────────
    "Viglione Claudio":
        "Demande : EPS P2-P3",

    "Couvreur Morgane": "",
    "Hanchi Youssef": "",

    # CPC ───────────────────────────────────────────────────────────
    "Rashidi-Shabani": "",

    # ED MUSICALE ───────────────────────────────────────────────────
    "Ullens De Schooten Catherine": "",

    # ED PLASTIQUE ──────────────────────────────────────────────────
    "Godet Claire":
        "Charge : 4/5e — congé parental\n"
        "Demande : 4p Éd. plastique + 8p co-enseignement Sérigraphie",

    # ED SOCIALE — même profs que ci-dessus, même texte ────────────
    # (Puffet, Coulon, Kechiche, Bensalah, Roger France → déjà dans REMARKS)

    # TP BOIS ───────────────────────────────────────────────────────
    "Chapelle Jérôme": "",
    "Drappier Grégory": "",
    "Nouhi Mouncef": "",

    "Druart Serge":
        "Demande : Phase 1 et Phase 3 PP Bois",

    "Herbet Henri":
        "Demande : Phase 2 TP Bois (22p)",

    "Mvuesa-Mbala Cédric":
        "Demande : P2-P3 TP Bois + P1-P2 Lecture de plan\n"
        "Note : Blocs de 5h P2 et 7h P3",

    # TP ARTS MENAGER ───────────────────────────────────────────────
    "Pirenne Barbara":
        "Demande : P2-P3 Arts ménager",

    "Liegeois Catherine":
        "Demande : TP Arts ménagers P1-P2-P3",

    "Chahed Sabah": "",

    "El Amrani Aïcha":
        "Demande : P1-P2-P3 TP Habillement\n"
        "Note : Éviter les blocs d'1P pour les cours PP",

    "Amnad Meriem":
        "Charge : Temps plein (possibilité passage à 4/5e en cours d'année)\n"
        "Demande : P1-P2 TP Magasin",

    # TP MAGASIN ────────────────────────────────────────────────────
    "Di Berardino Natacha":
        "Charge : Temps plein ou mi-temps selon avis médical\n"
        "Demande : P1-P2 vente",

    "Mesfioui Raja Mohamed":
        "Demande : P2-P3 PP Vente",

    "El Bied Chadia":
        "Demande : P2-P3 PP Vente",

    "Walbrecq Ingrid": "",

    "Rensonnet Charlotte":
        "Charge : Temps plein (si pas de pôle)\n"
        "Demande : P3 Sérigraphie",

    # TP SERIGRAPHIE ────────────────────────────────────────────────
    "Outers Simon":
        "Charge : 16/24e\n"
        "Demande : P2 TP Sérigraphie, P2-P3 Sérigraphie Malibran",

    "Pasqualino Anna":
        "Demande : P2 TP Sérigraphie, P3 Gestion de projet",

    "Tanner Léa": "",
}

# ─────────────────────────────────────────────────────────────────────────────

ROW_HEADER = 3
ROW_DISPO  = 4
ROW_START  = 5
ROW_END    = 19
ROW_ATTR   = 21
ROW_RESTE  = 22


def add_remarques(wb):
    for tab in wb.sheetnames:
        ws = wb[tab]
        col_rem = ws.max_column + 1
        ltr = get_column_letter(col_rem)
        ws.column_dimensions[ltr].width = 50

        # Rows 1 et 2 : fond NIGHT, pas de texte
        for r in (1, 2):
            c = ws.cell(r, col_rem)
            c.fill = fp(NIGHT); c.border = bdr

        # Row 3 : en-tête
        c = ws.cell(ROW_HEADER, col_rem)
        c.value = "Remarque"
        c.fill = fp(NIGHT)
        c.font = ff(WHITE, bold=True, sz=9)
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = bdr

        # Row 4 : postes disponibles — vide
        c = ws.cell(ROW_DISPO, col_rem)
        c.fill = fp(NIGHT); c.border = bdr

        # Rows 5-19 : profs
        for row_i in range(ROW_START, ROW_END + 1):
            bg = LGREY if (row_i - ROW_START) % 2 else WHITE
            name = (ws.cell(row_i, 1).value or "").strip()
            text = REMARKS.get(name, "")

            c = ws.cell(row_i, col_rem)
            c.value = text or None
            c.fill = fp(bg)
            c.font = ff(TEXT, bold=False, sz=8)
            c.alignment = fa()
            c.border = bdr

            if text:
                lines = text.count("\n") + 1
                ws.row_dimensions[row_i].height = max(18, lines * 15)

        # Row 20 spacer
        ws.cell(20, col_rem).border = bdr

        # Row 21 heures attribuées
        c = ws.cell(ROW_ATTR, col_rem)
        c.fill = fp(PALE); c.border = bdr

        # Row 22 reste
        c = ws.cell(ROW_RESTE, col_rem)
        c.fill = fp(SAND); c.border = bdr

        print(f"  {tab}")


def run():
    path = os.path.join(
        os.path.expanduser("~"), "Documents",
        "Organisation année scolaire 26.27",
        "Construction logique horaire",
        "Choix_heures_26-27.xlsx",
    )
    wb = load_workbook(path)
    add_remarques(wb)
    wb.save(path)
    print(f"\nFichier sauvegardé : {path}")


if __name__ == "__main__":
    run()
