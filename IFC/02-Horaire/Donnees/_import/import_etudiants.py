"""Étudiants et inscriptions aux UE -> app/etudiants.js (lecture seule de l'Excel).

Mise à jour : déposer le nouvel export dans _sources/etudiants/ sous le nom Etudiants_AAAA-MM-JJ.xls,
puis lancer  python _import/import_etudiants.py  (le fichier le plus récent est pris).
Données personnelles : etudiants.js reste dans le dossier privé, jamais dans le dossier public.
Le numéro de compte bancaire n'est pas repris.
"""
import datetime as dt
import json
import re
import sys
from pathlib import Path

import pandas as pd

ICI = Path(__file__).parent
SOURCES = ICI.parent / '_sources' / 'etudiants'
APP = ICI.parent / 'app'


def txt(v):
    if v is None or (isinstance(v, float) and pd.isna(v)):
        return ''
    return re.sub(r'\s+', ' ', str(v)).strip().replace('—', '-').replace('–', '-')


def main():
    fichiers = sorted(SOURCES.glob('Etudiants_*.xls*'))
    if len(sys.argv) > 1:
        fichiers = [Path(sys.argv[1])]
    if not fichiers:
        sys.exit(f'Aucun fichier Etudiants_*.xls dans {SOURCES}')
    src = fichiers[-1]
    xl = pd.read_excel(src, sheet_name=None, dtype=str)
    fiches = xl.get('R_Etudiants_Excel_Mail', xl['R_Etudiants_Excel'])
    inscr = xl.get('R_Etudiants_Excel_Inscriptions_', xl['R_Etudiants_Excel_Inscriptions'])

    etudiants = {}
    for _, r in fiches.iterrows():
        i = txt(r['Id_Etud'])
        if not i:
            continue
        etudiants[i] = {k: v for k, v in {
            'id': i, 'titre': txt(r.get('TitreMrMme')), 'nom': txt(r.get('NomEtud')), 'prenom': txt(r.get('PréEtud')),
            'naiss': txt(r.get('StrDatNais')), 'lieu': txt(r.get('LieuNais')), 'adresse': txt(r.get('AdrN°Bte')),
            'localite': txt(r.get('Localité')), 'gsm': txt(r.get('GSMEtud')), 'tel': txt(r.get('TélEtud')),
            'email': txt(r.get('Email Perso')), 'emailEcole': txt(r.get('Email Ecole')) or txt(r.get('EmailEcole')),
            'nn': txt(r.get('N°National')), 'employeur': txt(r.get('NomEmp')),
        }.items() if v}
        etudiants[i]['ues'] = []

    classes, sans_fiche = {}, 0
    for _, r in inscr.iterrows():
        i, cog = txt(r['Id_Etud']), txt(r['COG'])
        if not i or not cog:
            continue
        if i not in etudiants:  # inscrit sans fiche : fiche minimale depuis l'onglet inscriptions
            sans_fiche += 1
            etudiants[i] = {'id': i, 'nom': txt(r.get('NomEtud')), 'prenom': txt(r.get('PréEtud')), 'ues': []}
        e = {'code': cog}
        if txt(r.get('LibExonéréDI')):
            e['statut'] = txt(r['LibExonéréDI'])
        etudiants[i]['ues'].append(e)
        classes[cog] = txt(r.get('Classe'))

    liste = sorted(etudiants.values(), key=lambda e: (e['nom'].lower(), e.get('prenom', '').lower()))
    date_src = re.search(r'(\d{4}-\d{2}-\d{2})', src.name)
    sortie = {'source': src.name, 'export': date_src[1] if date_src else '', 'maj': dt.datetime.now().isoformat(timespec='minutes'),
              'classes': classes, 'etudiants': liste}
    (APP / 'etudiants.js').write_text('window.ETUDIANTS = ' + json.dumps(sortie, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(f"{src.name} : {len(liste)} étudiants, {sum(len(e['ues']) for e in liste)} inscriptions, {len(classes)} UE"
          f"{f', {sans_fiche} inscriptions sans fiche' if sans_fiche else ''} -> app/etudiants.js ({(APP / 'etudiants.js').stat().st_size // 1024} Ko)")


if __name__ == '__main__':
    main()
