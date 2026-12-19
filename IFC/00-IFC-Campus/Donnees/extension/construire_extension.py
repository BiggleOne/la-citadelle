"""Construit le ZIP de l’extension WordPress IFC Campus (dossier horaires-ifc/, identifiant conservé).

Sources, sans copie à entretenir :
- Horaires : 02. Horaire/Donnees/_wordpress/horaires-ifc/ (app/ et uninstall.php tels quels, horaires-ifc.php devient
  modules/horaires/horaires.php) ;
- Évaluations : contenu() de 05. Evaluation IFC/Donnees/scripts/construire_zip.py, placé dans modules/evaluations/ ;
- IFC Campus : Donnees/extension/sources/ (fichier principal, appli modules/campus/, emplacement Présences) ;
- DA IFC de l’appli : tokens.css et composants.css de Donnees/assets/design-systeme/design_system_ifc/ (modules/campus/da/) ;
- polices de la vitrine : 05. Evaluation IFC/Donnees/assets/fonts/ (modules/campus/fonts/).

Usage : python construire_extension.py [--sortie DOSSIER] [--deplier DOSSIER]
"""
import argparse
import importlib.util
import re
import zipfile
from pathlib import Path

ICI = Path(__file__).resolve().parent
CAMPUS = ICI.parents[1]
HORAIRE = CAMPUS / "02. Horaire" / "Donnees" / "_wordpress" / "horaires-ifc"
EVALUATION = CAMPUS / "05. Evaluation IFC" / "Donnees" / "scripts" / "construire_zip.py"
SOURCES = ICI / "sources"
DA = CAMPUS / "Donnees" / "assets" / "design-systeme" / "design_system_ifc"
FONTS = CAMPUS / "05. Evaluation IFC" / "Donnees" / "assets" / "fonts"
POLICES = ("bricolage-grotesque-latin.woff2", "bricolage-grotesque-latin-ext.woff2", "jetbrains-mono-latin.woff2", "jetbrains-mono-latin-ext.woff2")
DOSSIER = "horaires-ifc"


def texte(contenu):
    return contenu.decode("utf-8") if isinstance(contenu, bytes) else contenu


def remplacer_une_fois(source, motif, remplacement, quoi):
    resultat, n = re.subn(motif, remplacement, source, count=1, flags=re.S)
    if n != 1:
        raise ValueError("Motif introuvable : " + quoi)
    return resultat


def module_horaires():
    fichiers = {}
    for f in sorted(HORAIRE.rglob("*")):
        if f.is_file() and f.name != "horaires-ifc.php" and "__pycache__" not in f.parts:
            fichiers[f.relative_to(HORAIRE).as_posix()] = f.read_bytes()
    code = (HORAIRE / "horaires-ifc.php").read_text(encoding="utf-8")
    version = re.search(r"^ \* Version: ([\d.]+)\r?$", code, re.M)[1]
    code = remplacer_une_fois(code, r"\A<\?php\r?\n/\*\*.*?\*/\r?\n",
                              "<?php\n// Module Horaires d’IFC Campus : code de « Horaires IFC » " + version
                              + ", sans changement de comportement.\n// Les adresses app/… restent celles du dossier principal (HIFC_PRINCIPAL).\n",
                              "en-tête de horaires-ifc.php")
    if code.count("__FILE__") == 0:
        raise ValueError("horaires-ifc.php : aucune référence au fichier principal")
    fichiers["modules/horaires/horaires.php"] = code.replace("__FILE__", "HIFC_PRINCIPAL").encode("utf-8")
    return fichiers, version


def module_evaluations():
    spec = importlib.util.spec_from_file_location("construire_zip_evaluations", EVALUATION)
    construire = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(construire)
    contenu = construire.contenu()
    principal = texte(contenu["ifc-evaluations.php"])
    principal = remplacer_une_fois(principal, r"\A<\?php\r?\n/\*\*.*?\*/\r?\n",
                                   "<?php\n// Module Évaluations d’IFC Campus : code de « IFC Évaluations » " + construire.version()
                                   + ". Mêmes tables et mêmes réglages.\n", "en-tête de ifc-evaluations.php")
    principal = remplacer_une_fois(principal, r"register_activation_hook\(__FILE__, 'ifce_install'\);",
                                   "// Activation : rattachée au fichier principal d’IFC Campus.", "activation de ifc-evaluations.php")
    contenu["ifc-evaluations.php"] = principal.encode("utf-8")
    return {"modules/evaluations/" + nom: valeur for nom, valeur in contenu.items()}, construire.version()


def contenu():
    fichiers, v_horaires = module_horaires()
    evaluations, v_evaluations = module_evaluations()
    fichiers.update(evaluations)
    for f in sorted(SOURCES.rglob("*")):
        if f.is_file():
            fichiers[f.relative_to(SOURCES).as_posix()] = f.read_bytes()
    # DA IFC de l’appli : les fichiers du design système, tels quels (une seule source).
    for nom in ("tokens.css", "composants.css"):
        fichiers["modules/campus/da/" + nom] = (DA / nom).read_bytes()
    # Polices de la vitrine, servies par le site (celles du module Évaluations, une seule source).
    for nom in POLICES:
        fichiers["modules/campus/fonts/" + nom] = (FONTS / nom).read_bytes()
    version = re.search(r"^ \* Version: ([\d.]+)\r?$", texte(fichiers["horaires-ifc.php"]), re.M)[1]
    return fichiers, version, v_horaires, v_evaluations


def construire(sortie, deplier=None):
    fichiers, version, v_horaires, v_evaluations = contenu()
    sortie.mkdir(parents=True, exist_ok=True)
    zip_final = sortie / f"ifc-campus-{version}.zip"
    if zip_final.exists():
        raise FileExistsError(f"{zip_final} existe déjà : changer la version dans sources/horaires-ifc.php.")
    with zipfile.ZipFile(zip_final, "x", compression=zipfile.ZIP_DEFLATED) as z:
        for nom, valeur in sorted(fichiers.items()):
            z.writestr(DOSSIER + "/" + nom, valeur)
    with zipfile.ZipFile(zip_final) as z:
        if z.testzip() is not None:
            raise ValueError("L’archive produite est invalide.")
        if deplier:
            if (deplier / DOSSIER).exists():
                raise FileExistsError(deplier / DOSSIER)
            z.extractall(deplier)
    print(f"{zip_final} : IFC Campus {version} (Horaires {v_horaires}, Évaluations {v_evaluations}), {len(fichiers)} fichiers")
    return zip_final


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--sortie", type=Path, default=CAMPUS / "Donnees" / "exports")
    parser.add_argument("--deplier", type=Path)
    args = parser.parse_args()
    construire(args.sortie, args.deplier)
