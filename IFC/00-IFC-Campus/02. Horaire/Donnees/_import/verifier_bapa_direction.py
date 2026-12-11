"""Compare les créneaux BAPA des deux tableaux Direction, en lecture seule."""
import datetime as dt
import json
import sys
from pathlib import Path
import openpyxl

codes = {'2FR1-3-A', '2FR1-5-A', '2FR2-1-A', '2FR2-4-A'}
resultats = {}
for fichier in Path(sys.argv[1]).glob('*.xlsx'):
    wb = openpyxl.load_workbook(fichier, read_only=True, data_only=True)
    seances = []
    for ws in wb:
        if ws.title.strip() not in {'Actiris 26 27', 'DIEU J.', 'MUSEUR S.'}:
            continue
        rows = list(ws.values)
        colonnes = [i for i, v in enumerate(rows[7]) if v == 'UF']
        lundi = None
        for numero, row in enumerate(rows[8:], 9):
            if row[0] == 'LEGENDE' or row[1] == 'UE':
                break
            if isinstance(row[1], dt.datetime):
                lundi = row[1].date()
            for jour, col in enumerate(colonnes):
                code = str(row[col]).strip().upper()
                if code in codes and lundi:
                    seances.append({'date': str(lundi + dt.timedelta(days=jour)), 'debut': str(row[2]), 'fin': str(row[3]), 'code': code, 'prof': row[col + 1], 'cellule': f'{ws.title}!{openpyxl.utils.get_column_letter(col + 1)}{numero}'})
    wb.close()
    resultats[fichier.name] = seances
    print(fichier.name)
    for code in sorted(codes):
        s = sorted([s for s in seances if s['code'] == code], key=lambda s:s['date'])
        print(json.dumps({'code':code,'nombre':len(s),'premiere':s[0] if s else None,'derniere':s[-1] if s else None}, ensure_ascii=False))
    paires = [(a,b) for i,a in enumerate(seances) for b in seances[i+1:] if a['date']==b['date'] and a['debut']<b['fin'] and b['debut']<a['fin']]
    print('Chevauchements:', len(paires), json.dumps(paires[:1],ensure_ascii=False))
valeurs = list(resultats.values())
cle = lambda s:(s['date'],s['debut'],s['fin'],s['code'],s['prof'])
print('Deux sources identiques:', {cle(s) for s in valeurs[0]} == {cle(s) for s in valeurs[1]})
