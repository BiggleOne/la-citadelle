# Produit Donnees/data/numeros-admin.js : code UE officiel -> numero administratif IFC (Gips).
# Lit, en lecture seule, le catalogue Gips extrait par l'App IFC (dossier voisin « 04 - App IFC »).
# Usage (depuis la racine du projet) : python -I Donnees/scripts/numeros_admin.py [dossier_des_json_gips]
import sys, json, glob, os, datetime, pathlib

projet = pathlib.Path(__file__).resolve().parents[2]
dossier = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else projet.parent / '04 - App IFC' / 'Fichiers du hub' / 'data'
fichiers = sorted(glob.glob(str(dossier / 'gips_*.json')))
if not fichiers:
    sys.exit('Aucun gips_*.json dans ' + str(dossier))
source = fichiers[-1]  # annee la plus recente
data = json.load(open(source, encoding='utf-8-sig'))

trouves = {}
def parcourir(x):
    if isinstance(x, dict):
        if 'code' in x and 'adm' in x and isinstance(x['code'], str) and x['adm'] not in (None, ''):
            trouves.setdefault(x['code'].replace(' ', ''), x['adm'])
        for v in x.values(): parcourir(v)
    elif isinstance(x, list):
        for v in x: parcourir(v)
parcourir(data)

sortie = projet / 'Donnees' / 'data' / 'numeros-admin.js'
entete = ('// Genere par Donnees/scripts/numeros_admin.py le ' + datetime.date.today().strftime('%d/%m/%Y') +
          '. Ne pas modifier a la main.\n// Numero administratif = numero de l\'UE dans le catalogue de l\'IFC (Gips), pas une donnee des dossiers pedagogiques.\n')
corps = 'window.CARTO_ADM = ' + json.dumps({'source': os.path.basename(source), 'date': datetime.date.today().strftime('%d/%m/%Y'),
                                           'n': dict(sorted(trouves.items()))}, ensure_ascii=False, indent=1) + ';\n'
sortie.write_text(entete + corps, encoding='utf-8')
print(len(trouves), 'numeros lus dans', os.path.basename(source), '->', sortie)
