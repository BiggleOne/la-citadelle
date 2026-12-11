# Affiche les passages cles d'un dossier pedagogique extrait en texte :
# en-tete (intitule, code, niveau, approbation), capacites prealables, horaire minimum / charges de cours.
import sys, re, pathlib, glob

def compact(s):
    s = re.sub(r'[ \t ]+', ' ', s)
    s = re.sub(r'\n\s*\n+', '\n', s)
    return s.strip()

for path in [p for a in sys.argv[1:] for p in (glob.glob(a) or [a])]:
    t = compact(pathlib.Path(path).read_text(encoding='utf-8'))
    print('#' * 100); print(pathlib.Path(path).name)
    head = t[:1500]
    m = re.search(r'(CODE ?:?.{0,40})', head, re.I)
    print('--- EN-TETE'); print(head[:700])
    caps = [x for x in re.finditer(r'CAPACIT[EÉ]S PR[EÉ]ALABLES REQUISES', t)]
    m = None
    if caps:
        m = re.search(r'(.{0,1800}?)(ACQUIS D.APPRENTISSAGE|\n3\.\s*\n?[A-Z]{4}|PROGRAMME|CAPACIT[EÉ]S TERMINALES)', t[caps[-1].end():], re.S)
    print('--- CAPACITES'); print(m.group(1).strip()[:1800] if m else '(non trouve)')
    m = re.search(r'(HORAIRE MINIMUM|CHARGE\(S\) DE COURS|CONSTITUTION DES GROUPES)', t, re.I)
    if m:
        i = m.start()
        # derniere occurrence de HORAIRE MINIMUM (evite la table des matieres)
        allm = [x.start() for x in re.finditer(r'HORAIRE MINIMUM|CHARGE\(S\) DE COURS', t, re.I)]
        i = allm[-1] if allm else i
        print('--- HORAIRE'); print(t[i:i+1600])
    else:
        print('--- HORAIRE (non trouve)')
