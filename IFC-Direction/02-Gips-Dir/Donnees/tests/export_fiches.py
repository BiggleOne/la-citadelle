from pathlib import Path
import json,sys
from openpyxl import load_workbook
root=Path(sys.argv[1])
raw=(root/'data'/'data.js').read_text(encoding='utf-8-sig')
d=json.loads(raw[len('window.DATA='):].rstrip(';'))
w=load_workbook(root/'Donnees'/'tests'/'fiche-enseignant.xlsx')
meta=dict(w['Repères'].values)
t=next(t for t in d['teachers'] if str(t['id'])==str(meta['Filtre']))
rows=list(w['Liste'].values)
values=dict(rows)
assert values['Nom']==t['lastName']
assert values['Prénom']==t['firstName']
assert values['GSM']==t['mobile']
assert values['Diplôme 1']==t['diploma1']
assert sum(1 for k,v in rows if k=='Attribution')==sum(1 for a in d['assignments'] if str(a['teacherId'])==str(t['id']))
assert w['Liste'].freeze_panes=='A2'
assert not any(c.data_type=='f' for row in w['Liste'] for c in row)
for collection in ('teachers','students'):
    for person in d[collection]:
        assert not set(person)&{'password','PasswordEmail','N°National','N°CptBanc','Handicap','SDF','OrigineEtrangere'}
print('OK : export fiche enseignant conforme aux coordonnees, diplome et attributions ; aucun champ exclu extrait.')
calendar=load_workbook(root/'Donnees'/'tests'/'ue-calendrier.xlsx')['Liste']
assert calendar.max_row==len(d['groups'])+1
headers=[c.value for c in calendar[1]]
for label in ('Périodes de cours','Part autonomie','Total organisé','Durée calendaire (jours)','Enseignants'):
    assert label in headers
byid={str(row[0]):dict(zip(headers,row)) for row in list(calendar.values)[1:]}
for group in d['groups']:
    courses=[c for c in d['courses'] if str(c['groupId'])==str(group['id'])]
    if courses and all(all(c.get(k) is not None for k in ('periods','autonomy','additional')) for c in courses):
        assert byid[str(group['id'])]['Total organisé']==sum(c['periods']+c['autonomy']+c['additional'] for c in courses)
print('OK : export UE complet, toutes les lignes, periodes et totaux verifies.')
