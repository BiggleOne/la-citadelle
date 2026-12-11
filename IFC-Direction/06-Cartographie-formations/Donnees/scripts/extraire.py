# Extrait en texte les dossiers pedagogiques d'une ou plusieurs sections (lecture seule).
# Usage : python extraire.py <dossier_source> <dossier_sortie> [sous-dossiers...]
import sys, os, pathlib
import fitz
import win32com.client as w32

src = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2]); subs = sys.argv[3:]
out.mkdir(parents=True, exist_ok=True)
files = []
for s in subs:
    for f in (src / s).rglob('*'):
        if f.is_file() and not f.name.startswith('~$') and f.suffix.lower() in ('.pdf', '.doc', '.docx', '.rtf'):
            files.append(f)

word = None
for f in files:
    rel = f.relative_to(src)
    dest = out / (str(rel).replace(os.sep, '__') + '.txt')
    if dest.exists():
        continue
    try:
        if f.suffix.lower() == '.pdf':
            with fitz.open(f) as d:
                txt = '\n'.join(p.get_text() for p in d)
            dest.write_text(txt, encoding='utf-8')
        else:
            if word is None:
                word = w32.DispatchEx('Word.Application'); word.Visible = False; word.DisplayAlerts = 0
            doc = word.Documents.Open(str(f), ConfirmConversions=False, ReadOnly=True, AddToRecentFiles=False, Visible=False)
            txt = doc.Content.Text.replace('\r', '\n').replace('\x07', ' | ')
            doc.Close(SaveChanges=False)
            dest.write_text(txt, encoding='utf-8')
        print('OK', rel, len(txt))
    except Exception as e:
        print('ERREUR', rel, e)
if word is not None:
    word.Quit()
