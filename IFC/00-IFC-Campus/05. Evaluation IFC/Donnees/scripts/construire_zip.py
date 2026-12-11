"""Construit le ZIP WordPress du pilote à partir des sources actives."""
import argparse
import json
import re
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "Donnees"


def fixture():
    # L’UE et les étudiants fictifs proviennent de la même source que la maquette.
    script = """
const fs = require('node:fs');
const vm = require('node:vm');
const box = {window:{}};
for (const file of process.argv.slice(1)) vm.runInNewContext(fs.readFileSync(file,'utf8'),box);
const {IFCReferentiel,IFCDemonstration} = box.window;
console.log(JSON.stringify({referentiel:IFCReferentiel,etudiants:IFCDemonstration.etudiants}));
"""
    files = [DATA / "data" / name for name in ("referentiel.js", "demonstration.js")]
    output = subprocess.check_output(["node", "-e", script, *map(str, files)])
    return json.loads(output.decode("utf-8"))


def version():
    return re.search(r"^ \* Version: ([\d.]+)$", (DATA / "wordpress" / "ifc-evaluations.php").read_text(encoding="utf-8"), re.M)[1]


def contenu():
    """Fichiers de l’extension, chemins relatifs au dossier ifc-evaluations/. Repris par IFC Campus."""
    source = DATA / "wordpress"
    payload = {
        file.relative_to(source).as_posix(): file.read_bytes()
        for file in source.rglob("*") if file.is_file()
    }
    for name in ("tokens.css", "interface.js", "interface.css", "evaluation.js", "data/referentiel.js", "catalogue-gips.css", "catalogue-gips.js", "connexion-ms.js", "grilles.css"):
        payload["app/Donnees/" + name] = (DATA / name).read_bytes()
    # Polices embarquées, appelées en relatif par tokens.css.
    for police in sorted((DATA / "assets" / "fonts").iterdir()):
        if police.is_file():
            payload["app/Donnees/assets/fonts/" + police.name] = police.read_bytes()
    # La maquette vit dans Donnees : l’extension attend des chemins préfixés par Donnees/.
    html = (DATA / "Maquette.html").read_text(encoding="utf-8")
    html = re.sub(r'(src|href)="(?!https?:|#|\.\./|/)([^"]+)"', r'\1="Donnees/\2"', html)
    payload["app/page.php"] = "<?php defined('ABSPATH') || exit; ?>" + html
    catalogue = (DATA / "Repertoire GIPS.html").read_text(encoding="utf-8")
    payload["app/repertoire.php"] = "<?php defined('ABSPATH') || exit; ?>" + catalogue
    data = json.dumps(fixture(), ensure_ascii=False, separators=(",", ":"))
    payload["includes/fixture.php"] = (
        "<?php\ndefined('ABSPATH') || exit;\nreturn json_decode(<<<'IFCE'\n"
        + data + "\nIFCE\n, true, 512, JSON_THROW_ON_ERROR);\n"
    )
    return payload


def build(destination, unpack):
    destination.mkdir(parents=True, exist_ok=True)
    zipped = destination / f"ifc-evaluations-{version()}.zip"
    if zipped.exists():
        raise FileExistsError(zipped)
    payload = contenu()
    with zipfile.ZipFile(zipped, "x", compression=zipfile.ZIP_DEFLATED) as zipfile_out:
        for name, content in sorted(payload.items()):
            zipfile_out.writestr("ifc-evaluations/" + name, content)
    with zipfile.ZipFile(zipped) as check:
        if check.testzip() is not None:
            raise ValueError("L’archive produite est invalide.")
        if unpack:
            if (unpack / "ifc-evaluations").exists():
                raise FileExistsError(unpack / "ifc-evaluations")
            check.extractall(unpack)
    return zipped


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--sortie", type=Path, default=DATA / "exports")
    parser.add_argument("--deplier", type=Path)
    args = parser.parse_args()
    print(build(args.sortie, args.deplier))
