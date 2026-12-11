# Copie les données de la cartographie des formations (grille officielle) dans Donnees/carto.
# Source par défaut : réglage « cartographie » de IFC Campus (Donnees/config/ifc-campus.json, dans un dossier parent),
# sinon le dossier voisin « Ecole_IFC_Direction/06 - Cartographie formations/Donnees/data » (lecture seule).
# Usage (depuis n'importe où) : python -I "Donnees/scripts/synchro_carto.py" [dossier_source_data]
import sys, re, shutil, pathlib, datetime, json

projet = pathlib.Path(__file__).resolve().parents[2]

def cartographie_par_defaut():
    for d in projet.parents:
        conf = d / 'Donnees' / 'config' / 'ifc-campus.json'
        if conf.exists():
            return pathlib.Path(json.loads(conf.read_text(encoding='utf-8'))['cartographie']) / 'Donnees' / 'data'
    return projet.parents[1] / 'Ecole_IFC_Direction' / '06 - Cartographie formations' / 'Donnees' / 'data'

source = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else cartographie_par_defaut()
cible = projet / 'Donnees' / 'carto'
index = source / 'index.js'
if not index.exists():
    sys.exit('Cartographie introuvable : ' + str(source))

texte = index.read_text(encoding='utf-8')
bloc = re.search(r'CARTO_FICHIERS\s*=\s*\[(.*?)\]', texte, re.S)
fichiers = re.findall(r"'([^']+\.js)'", bloc.group(1)) if bloc else []
if not fichiers:
    sys.exit('Liste CARTO_FICHIERS absente de index.js')

cible.mkdir(parents=True, exist_ok=True)
for f in ['numeros-admin.js'] + fichiers:
    shutil.copy2(source / f, cible / f)

# chargeur propre au suivi : même objet CARTO que la cartographie, chemins vers Donnees/carto
ajouter = re.search(r'ajouter:\s*function.*?\n  \}', texte, re.S).group(0)
chargeur = ('// Genere par Donnees/scripts/synchro_carto.py le ' + datetime.date.today().strftime('%d/%m/%Y') +
            ' depuis la cartographie des formations. Ne pas modifier a la main.\n'
            'window.CARTO = {\n  ue: {}, sections: [], familles: [], aFaire: [],\n  ' + ajouter + '\n};\n'
            "window.CARTO_ADM = {source: '', date: '', n: {}};\n"
            'window.CARTO_SYNCHRO = ' + repr(datetime.date.today().strftime('%d/%m/%Y')) + ';\n'
            'window.CARTO_FICHIERS = ' + repr(fichiers).replace("'", '"') + ';\n'
            "document.write('<script src=\"Donnees/carto/numeros-admin.js\"><\\/script>');\n"
            "window.CARTO_FICHIERS.forEach(f => document.write('<script src=\"Donnees/carto/' + f + '\"><\\/script>'));\n")
(cible / 'chargeur.js').write_text(chargeur, encoding='utf-8')
print(len(fichiers) + 1, 'fichiers copies depuis', source)
