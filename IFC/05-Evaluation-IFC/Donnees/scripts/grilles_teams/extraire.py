"""Lit une « Grille évaluation critériée » IFC (Excel) et en tire la structure : en-tête, acquis, critères, maîtrise.
Ne garde aucune donnée d'étudiant : seules les cellules de structure sont lues (en-tête, tableau des acquis, maîtrise)."""
import io, re, zipfile, unicodedata
import openpyxl

def propre(v):
    if v is None: return ''
    s = str(v).replace('\xa0', ' ').replace('\r', '')
    s = '\n'.join(l.strip() for l in s.split('\n'))
    return re.sub(r'[ \t]+', ' ', s).strip()

def norm(s):
    return unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()

RE_A = re.compile(r'^A\s?(\d+)\b\.?\s*', re.I)
RE_C = re.compile(r'^C\s?(\d+)\s*[.,]\s*(\d+)\b\.?\s*:?\s*', re.I)

def lire(contenu):
    # Toutes les feuilles sont essayées : certains classeurs ont une feuille de grille par étudiant. On garde la plus complète.
    wb = openpyxl.load_workbook(io.BytesIO(contenu), data_only=True, read_only=True)
    feuilles = [lire_feuille(ws) for ws in wb.worksheets[:40]]
    # Sur une feuille individuelle, chaque texte note combien de feuilles du classeur le répètent (« rep ») : l’inventaire
    # ne garde que les textes répétés (un critère du modèle revient d’un étudiant à l’autre, un commentaire d’évaluation non).
    from collections import Counter
    vus_c = Counter((c['id'], c['texte']) for g in feuilles for c in g['criteres'] if c['texte'])
    vus_m = Counter(m['texte'] for g in feuilles for m in g['maitrise'])
    vus_a = Counter((a['id'], a['texte']) for g in feuilles for a in g['acquis'])
    for g in feuilles:
        if not g['nominatif']: continue
        for c in g['criteres']: c['rep'] = vus_c[(c['id'], c['texte'])]
        for m in g['maitrise']: m['rep'] = vus_m[m['texte']]
        for a in g['acquis']: a['rep'] = vus_a[(a['id'], a['texte'])]
    meilleure = None
    for g in feuilles:
        # Feuille avec critères, puis la plus riche en textes ; à égalité, la feuille modèle (sans étudiant nommé) passe avant une feuille individuelle.
        score = (bool(g['criteres']), sum(1 for c in g['criteres'] if c['texte']), not g['nominatif'], len(g['criteres']), len(g['maitrise']))
        if meilleure is None or score > meilleure[0]: meilleure = (score, g)
    return meilleure[1]

COMMENTAIRE = re.compile(r'^[A-Z]{1,2}\s?:\s|\bnon fait|\bà revoir\b|\bmanque\b', re.I)

def lire_feuille(ws):
    lignes = [[propre(v) for v in row] for row in ws.iter_rows(min_row=1, max_row=min(ws.max_row or 200, 200), max_col=12, values_only=True)]
    g = {'feuille': ws.title, 'section': '', 'ue': '', 'codeDP': '', 'introduction': '', 'acquis': [], 'criteres': [],
         'maitrise': [], 'cours': [], 'remarques': [], 'nominatif': ws.title.strip().isdigit()}
    etape = 'entete'
    acquis = None
    for row in lignes:
        cells = [c for c in row if c]
        if not cells: continue
        txt = ' | '.join(cells); n = norm(txt)
        if etape == 'entete':
            # « Nom et prénom de l’étudiant(e) » suivi d’un nom : feuille individuelle.
            if 'nom et prenom' in n and (len(cells) > 1 or re.search(r'nom et pr[ée]nom[^:]*:\s*\S', cells[0], re.I)):
                g['nominatif'] = True
            for c in cells:
                m = re.match(r'(section|ue|code\s*dp|cours)\s*:\s*(.+)', c, re.I | re.S)
                if m:
                    cle = norm(m.group(1)).replace(' ', '')
                    val = m.group(2).strip()
                    if cle == 'section': g['section'] = val
                    elif cle == 'ue': g['ue'] = val
                    elif cle == 'codedp': g['codeDP'] = val
                    elif cle == 'cours': g['cours'].append(val)
            if "acquis d'apprentissage" in n or 'acquis d’apprentissage' in txt.lower():
                etape = 'tableau'
            continue
        if etape == 'tableau':
            if 'degre' in n and 'maitrise' in n:
                etape = 'maitrise'; continue
            if re.match(r'^=>|^\+$|si tout a', n): continue
            if 'pour atteindre le seuil' in n and not RE_A.match(cells[0]):
                g['introduction'] = cells[0]; continue
            premier = cells[0]
            ma = RE_A.match(premier)
            reste = cells[1:]
            if ma:
                texte_a = RE_A.sub('', premier).strip()
                if not texte_a and reste and not RE_C.match(reste[0]):
                    texte_a = reste.pop(0)
                acquis = {'id': 'A' + ma.group(1), 'texte': texte_a}
                g['acquis'].append(acquis)
            dernier = None
            for c in (reste if ma else cells):
                mc = RE_C.match(c)
                if mc:
                    dernier = {'id': f'C{mc.group(1)}.{mc.group(2)}', 'acquis': acquis['id'] if acquis else '',
                               'texte': RE_C.sub('', c).strip()}
                    g['criteres'].append(dernier)
                elif c in ('A', 'NA', 'A/NA', 'X', 'x') or re.fullmatch(r'[\d.,/ %]+', c):
                    continue
                elif dernier is not None and not dernier['texte']:
                    dernier['texte'] = c  # texte du critère dans la cellule voisine de son code
                elif c not in ('A', 'NA', 'A/NA') and not re.fullmatch(r'[\d.,/ ]+', c) and acquis and not ma and not g['criteres']:
                    acquis['texte'] = (acquis['texte'] + '\n' + c).strip()
            continue
        if etape == 'maitrise':
            if 'note finale' in n: etape = 'fin'; continue
            if 'pour determiner le degre' in n: continue
            libelle = cells[0].lstrip('¨•-–·* ').strip()
            poids = next((c for c in cells[1:] if re.fullmatch(r'/?\s*\d+(?:[.,]\d+)?\s*(?:pts?|points?)?', c, re.I)), '')
            m = re.search(r'/\s*(\d+(?:[.,]\d+)?)\s*$', libelle)
            if m and not poids: poids = m.group(1); libelle = libelle[:m.start()].strip()
            libelle = re.sub(r'^[>uüØ§q]\s+', '', libelle)  # puces (« > », Wingdings lue comme une lettre)
            if libelle and not re.fullmatch(r'pond[ée]ration.*', libelle, re.I) and not COMMENTAIRE.search(libelle):
                g['maitrise'].append({'texte': libelle, 'poids': poids.strip('/ ').replace(',', '.')})
    return g

if __name__ == '__main__':
    import sys, json
    z = zipfile.ZipFile(sys.argv[1])
    for nom in sys.argv[2:]:
        print('###', nom)
        print(json.dumps(lire(z.read(nom)), ensure_ascii=False, indent=1))
