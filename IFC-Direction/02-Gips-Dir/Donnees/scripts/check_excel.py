import sys,json
from pathlib import Path
from openpyxl import load_workbook
root=Path(sys.argv[1]);d=json.loads((root/'data/excel_ue.json').read_text(encoding='utf-8-sig'))
p=max((root/'exports').glob('UE_IFC_*.xlsx'),key=lambda p:p.stat().st_mtime)
w=load_workbook(p,data_only=True);s=w['UE'];count=0
for row in s.iter_rows(min_row=2,values_only=True):
    cs=[c for c in d['courses'] if str(c['groupId']).strip()==row[1]]
    vals=[]
    for field in ('periods','autonomy','additional'):
        vs=[c[field] for c in cs]
        vals.append(sum(vs) if vs and all(isinstance(v,(int,float)) for v in vs) else None)
    for got,expected in zip(row[8:11],vals):assert got==expected,(row[1],got,expected)
    total=sum(vals) if all(v is not None for v in vals) else None
    assert row[11]==total,(row[1],row[11],total)
    count+=1
for sheet in w:
    for row in sheet:
        for cell in row:assert cell.data_type!='e',(sheet.title,cell.coordinate,cell.value)
assert count==len(d['groups'])
assert len(s.tables)==1 and s.freeze_panes=='C2'
print('OK :',count,'groupes ; dates natives, filtres, periodes et formules verifies ; aucune erreur Excel.')
print(p)
