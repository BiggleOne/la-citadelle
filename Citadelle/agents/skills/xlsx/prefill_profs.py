# -*- coding: utf-8 -*-
"""
Pré-remplit les noms des professeurs dans Choix_heures_26-27.xlsx
à partir des données extraites de synthese_attributions_26-27.html.
"""
import os
from openpyxl import load_workbook

PROFS = {
    "FRANCAIS": [
        "Loos Laurence",
        "Soos Mélusine",
        "Rouissi Leyla",
        "Roger France Marie-Isabelle",
        "Quinet Cécile",
        "Couloubaritsis Daphni",
        "Puffet Michèle",
        "Kechiche Jessica",
    ],
    "MATHEMATIQUES": [
        "Baqloul Abderrahime",
        "Bensalah Asmaa",
        "Coulon Sophie",
        "De Leus Henri",
        "Martinez Fornas Noemi",
    ],
    "INFORMATIQUE": [
        "Bajati Fatima",
        "Fellah Soraya",
    ],
    "EPS & NATATION": [
        "Viglione Claudio",
        "Couvreur Morgane",
        "Hanchi Youssef",
    ],
    "CPC": [
        "Rashidi-Shabani",
    ],
    "ED MUSICALE": [
        "Ullens De Schooten Catherine",
    ],
    "ED PLASTIQUE": [
        "Godet Claire",
    ],
    "ED SOCIALE": [
        "Puffet Michèle",
        "Coulon Sophie",
        "Kechiche Jessica",
        "Bensalah Asmaa",
        "Roger France Marie-Isabelle",
    ],
    "TP BOIS": [
        "Chapelle Jérôme",
        "Drappier Grégory",
        "Nouhi Mouncef",
        "Druart Serge",
        "Herbet Henri",
        "Mvuesa-Mbala Cédric",
    ],
    "TP ARTS MENAGER": [
        "Pirenne Barbara",
        "Liegeois Catherine",
        "Chahed Sabah",
        "El Amrani Aïcha",
        "Amnad Meriem",
    ],
    "TP MAGASIN": [
        "Amnad Meriem",
        "Di Berardino Natacha",
        "Mesfioui Raja Mohamed",
        "El Bied Chadia",
        "Walbrecq Ingrid",
        "Rensonnet Charlotte",
        "De Leus Henri",
    ],
    "TP SERIGRAPHIE": [
        "Outers Simon",
        "Rensonnet Charlotte",
        "Pasqualino Anna",
        "Tanner Léa",
    ],
    "GESTION DE PROJET": [],
}

ROW_START = 5
ROW_END   = 19


def run():
    path = os.path.join(
        os.path.expanduser("~"), "Documents",
        "Organisation année scolaire 26.27",
        "Construction logique horaire",
        "Choix_heures_26-27.xlsx",
    )
    wb = load_workbook(path)

    for tab, names in PROFS.items():
        if tab not in wb.sheetnames:
            print(f"  [MANQUANT] onglet '{tab}' introuvable")
            continue
        ws = wb[tab]
        available = ROW_END - ROW_START + 1
        if len(names) > available:
            print(f"  [ATTENTION] {tab}: {len(names)} profs > {available} lignes dispo")

        for i, name in enumerate(names):
            row = ROW_START + i
            if row > ROW_END:
                break
            ws.cell(row=row, column=1).value = name

        # Vide le reste si des lignes ont été écrasées
        for row in range(ROW_START + len(names), ROW_END + 1):
            if ws.cell(row=row, column=1).value:
                ws.cell(row=row, column=1).value = None

        print(f"  {tab:20s}: {len(names)} prof(s) placé(s)")

    wb.save(path)
    print(f"\nFichier sauvegardé : {path}")


if __name__ == "__main__":
    run()
