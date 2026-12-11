"""Export local du catalogue organisé IFC. Données et livrable sur le réseau."""
import json, sys
from pathlib import Path
from datetime import datetime, time
from collections import defaultdict
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.table import Table, TableStyleInfo
from openpyxl.utils import get_column_letter
from openpyxl.formatting.rule import FormulaRule
from openpyxl.comments import Comment

root=Path(sys.argv[1])
d=json.loads((root/'data/excel_ue.json').read_text(encoding='utf-8-sig'))
key=lambda v: '' if v is None else str(v).strip()
idx=lambda name: {key(x['id']):x for x in d[name]}
classes,sections,labels,teachers,schedules=map(idx,['classes','sections','labels','teachers','schedules'])
def group_by(name,field):
    result=defaultdict(list)
    for x in d[name]: result[key(x[field])].append(x)
    return result
units=group_by('units','classId');courses=group_by('courses','groupId')
assignments=group_by('assignments','courseId');slots=group_by('slots','scheduleId')
def date(v): return datetime.fromisoformat(v).replace(hour=0,minute=0,second=0) if v else None
def clock(v):
    if not v: return None
    if 'T' in str(v): return datetime.fromisoformat(v).time()
    try:return time.fromisoformat(str(v))
    except ValueError:return str(v)
def joined(values):return '\n'.join(sorted(set(str(v) for v in values if v not in (None,''))))
def day(v):return {1:'Lundi',2:'Mardi',3:'Mercredi',4:'Jeudi',5:'Vendredi',6:'Samedi',7:'Dimanche'}.get(v,v)
def names(c):
    return joined(' '.join(filter(None,[teachers.get(key(a['teacherId']),{}).get('lastName'),teachers.get(key(a['teacherId']),{}).get('firstName')])) or ('Référence '+key(a['teacherId'])) for a in assignments[key(c['id'])])
def section(g):return joined(sections.get(key(u['sectionId']),{}).get('label',key(u['sectionId'])) for u in units[key(g['classId'])]) or 'Non renseignée'

wb=Workbook();ue=wb.active;ue.title='UE';detail=wb.create_sheet('Cours');help=wb.create_sheet('Repères')
ue.append(['Section(s)','Groupe','Code UE','Intitulé de l’UE','Début','Fin','Cours composant l’UE','Enseignant(s)','Cours (p)','Autonomie (p)','Supplément (p)','Total (p)','Contrôle'])
detail.append(['Section(s)','Groupe','UE','Cours','Début UE','Fin UE','Enseignant(s)','Cours (p)','Autonomie (p)','Supplément (p)','ID cours'])
missing_schedules=0
for g in sorted(d['groups'],key=lambda g:(section(g),g['startsAt'] or '',key(g['id']))):
    cs=courses[key(g['id'])];label=classes.get(key(g['classId']),{}).get('label','Référence UE absente')
    excerpts=[];notes=[]
    for c in cs:
        course_label=labels.get(key(c['courseId']),{}).get('label',key(c['courseId']))
        excerpts.append(course_label)
        detail.append([section(g),key(g['id']),label,course_label,date(g['startsAt']),date(g['endsAt']),names(c) or 'Non renseigné',c['periods'],c['autonomy'],c['additional'],key(c['id'])])
    if not cs:notes.append('Aucun cours organisé')
    if not g['classId']:notes.append('Référence UE absente')
    if not g['startsAt'] or not g['endsAt']:notes.append('Date manquante')
    if g['startsAt'] and g['endsAt'] and g['startsAt']>g['endsAt']:notes.append('Dates inversées')
    # Les sommes portent sur les cours uniques, jamais sur les répétitions de plages.
    totals=[]
    for field in ['periods','autonomy','additional']:
        vals=[c[field] for c in cs]
        totals.append(sum(vals) if vals and all(isinstance(v,(float,int)) for v in vals) else None)
    r=ue.max_row+1
    ue.append([section(g),key(g['id']),key(g['classId']),label,date(g['startsAt']),date(g['endsAt']),joined(excerpts) or 'Non renseigné',joined(names(c) for c in cs) or 'Non renseigné',*totals,f'=IF(COUNT(I{r}:K{r})=3,SUM(I{r}:K{r}),"")',' ; '.join(notes)])

# Source unique des périodes sans répéter les sommes par plage horaire.
raw=wb.create_sheet('Périodes cours')
raw.append(['Groupe','ID cours','Cours (p)','Autonomie (p)','Supplément (p)'])
for c in d['courses']:raw.append([key(c['groupId']),key(c['id']),c['periods'],c['autonomy'],c['additional']])
last=raw.max_row
for r in range(2,ue.max_row+1):
    for col,source in [(9,'C'),(10,'D'),(11,'E')]:
        # Ne pas convertir les données manquantes en zéro.
        ue.cell(r,col,f'=IF(OR(COUNTIF(\'Périodes cours\'!$A$2:$A${last},B{r})=0,COUNTIFS(\'Périodes cours\'!$A$2:$A${last},B{r},\'Périodes cours\'!${source}$2:${source}${last},"=")>0),"",SUMIF(\'Périodes cours\'!$A$2:$A${last},B{r},\'Périodes cours\'!${source}$2:${source}${last}))')

help.append(['REPÈRES','UE organisées · IFC'])
for row in [
 ('Photographie',datetime.fromisoformat(d['capturedAt'])),('Source',d['source']),
 ('Filtrer les dates','Dans UE : flèche Début ou Fin → Filtres chronologiques → Entre, Avant ou Après. Les deux filtres se cumulent.'),
 ('Exemple : UE commençant en novembre','Début : entre le 01/11/2026 et le 30/11/2026.'),
 ('Exemple : UE active sur une période','Début : antérieur ou égal à la fin de votre période ; Fin : postérieur ou égal au début de votre période.'),
 ('Périmètre','Toutes les UE organisées, passées, en cours et à venir. Ce tableau ne certifie pas les places disponibles ni l’ouverture des inscriptions.'),
 ('Lecture','Une ligne par groupe organisé. Plusieurs sections peuvent être rattachées à la même UE ; filtre de section : Filtres textuels → Contient.'),
 ('Jours et heures','Non inclus : la liaison fiable entre les plages horaires et les cours n’a pas été établie. Les dates Début et Fin proviennent directement des groupes organisés.'),
 ('Enseignants','Tous les enseignants attribués au cours, remplacements compris ; leur liste ne désigne pas un enseignant pour une séance précise.'),
 ('Périodes','Cours, autonomie et supplément sont distincts. Total = somme des trois composantes. Pas de conversion en heures de 60 minutes. Cellule vide si une composante est absente.'),
 ('Détail des cours','L’onglet Cours contient une ligne par cours organisé. Les totaux UE utilisent Périodes cours, une ligne par cours organisé ; les rattachements multiples aux sections ne multiplient pas les totaux.'),
 ('Actualisation','Photographie indépendante de Gips : les modifications ultérieures ne sont pas reprises automatiquement.'),
 ('Confidentialité','Fichier de gestion interne à conserver sur le réseau de l’école.'),
 ('Modèle de présentation','https://www.isfce.org/public/pdf/UE_disponibles.pdf'),
 ]:help.append(row)
help['B2'].number_format='dd/mm/yyyy hh:mm'

widths={ue.title:[28,10,12,44,13,13,40,26,11,13,13,11,35],detail.title:[28,12,44,44,13,13,30,13,15,15,13],raw.title:[14,14,16,16,16],help.title:[35,110]}
for ws in wb:
    ws.sheet_view.showGridLines=False;ws.freeze_panes='C2' if ws==ue else 'A2'
    for cell in ws[1]:cell.fill=PatternFill('solid',fgColor='17243B');cell.font=Font(name='Calibri',size=11,bold=True,color='FFFFFF');cell.alignment=Alignment(vertical='center',wrap_text=True)
    ws.row_dimensions[1].height=34
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.font=Font(name='Calibri',size=11,color='26354A');c.alignment=Alignment(vertical='top',wrap_text=True)
            if isinstance(c.value,str) and not c.value.startswith('='):c.data_type='s'
            if isinstance(c.value,datetime):c.number_format='dd/mm/yyyy'
            if isinstance(c.value,time):c.number_format='hh:mm'
        lines=max((len(str(c.value or '').splitlines()) for c in row),default=1)
        ws.row_dimensions[row[0].row].height=min(180,max(34,lines*15+10)) if ws!=help else 48
    for i,width in enumerate(widths[ws.title],1):ws.column_dimensions[get_column_letter(i)].width=width
    if ws!=help:
        t=Table(displayName={'UE':'TableUE','Cours':'TableCours','Périodes cours':'TablePeriodes'}[ws.title],ref=ws.dimensions)
        t.tableStyleInfo=TableStyleInfo(name='TableStyleMedium2',showRowStripes=True)
        ws.add_table(t);ws.print_title_rows='1:1';ws.sheet_properties.pageSetUpPr.fitToPage=True
        ws.page_setup.orientation='landscape';ws.page_setup.paperSize=ws.PAPERSIZE_A3;ws.page_setup.fitToWidth=1;ws.page_setup.fitToHeight=0
        ws.oddFooter.center.text='IFC · Usage interne · Page &P / &N'
    ws.sheet_view.zoomScale=85
help['B2'].number_format='dd/mm/yyyy hh:mm'
ue['G1'].comment=Comment('Composition de l’UE. Voir Cours pour les périodes et enseignants de chaque cours.','IFC')
outdir=root/'exports';outdir.mkdir(exist_ok=True)
out=outdir/('UE_IFC_'+datetime.fromisoformat(d['capturedAt']).strftime('%Y-%m-%d_%H%M%S')+'.xlsx')
wb.save(out)
check=load_workbook(out)
assert check['UE'].max_row-1==len(d['groups'])
assert len({check['UE'].cell(r,2).value for r in range(2,check['UE'].max_row+1)})==len(d['groups'])
assert all(check['UE'].cell(r,c).data_type=='d' for r in range(2,check['UE'].max_row+1) for c in (5,6) if check['UE'].cell(r,c).value)
print(json.dumps({'path':str(out),'groupes':len(d['groups']),'cours':detail.max_row-1},ensure_ascii=False))
