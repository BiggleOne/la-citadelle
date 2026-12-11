"""Import de l'horaire 2026-2027 vers les données de l'application.

Lit (sans modifier) :
  - la référence : cours, dates, heures, profs, légende (UE, périodes), congés ;
  - la version publication : colonne « Loc » (locaux attribués), même structure.
Produit : donnees-2026-2027.json et rapport-import.md dans ce dossier.
"""
import datetime as dt
import json
import re
import sys
import warnings
from collections import Counter, defaultdict
from pathlib import Path

import openpyxl

warnings.filterwarnings('ignore')
ICI = Path(__file__).parent
T = Path(r'T:\Ecole_IFC\Mes documents Aland\DOSSIER 2026 - 2027')
REF = next(T.glob('horaire 2026-2027SECTION*.xlsx'))
PUB = T / 'Publication site internet' / 'horaire 2026-2027 SECTION secretariat - version publication.xlsx'

JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi']
CONGE_SEMAINE = re.compile(r'vacances', re.I)
CONGE_JOUR = re.compile(r'f[êë]te des morts|armistice|mardi gras|lundi de|p[âa]ques|pentec', re.I)
STAGE = re.compile(r'^(st|stage)\b', re.I)
SESSION = re.compile(r'session', re.I)


def heure(v):
    """Renvoie 'HH:MM' depuis un time Excel ou un texte du type '12::35'."""
    if isinstance(v, dt.time):
        return f'{v.hour:02d}:{v.minute:02d}'
    if isinstance(v, dt.datetime):
        return f'{v.hour:02d}:{v.minute:02d}'
    if isinstance(v, str):
        m = re.match(r'\s*(\d{1,2})\s*:+\s*(\d{2})', v)
        if m:
            return f'{int(m[1]):02d}:{m[2]}'
    return None


def minutes(h):
    a, b = h.split(':')
    return int(a) * 60 + int(b)


def texte(v):
    return '' if v is None else str(v).strip()


A_DESIGNER = 'À désigner'


def profs_de(brut, connus):
    """Découpe « PLA N. / PAR N. », « NDJ/PAR », « M. Ndjo & J. Mon » en noms complets connus."""
    brut = re.sub(r'\s+', ' ', brut).strip()
    if not brut:
        return []
    if brut.upper() == 'XXX':
        return [A_DESIGNER]
    for c in connus:  # même nom, autre casse (Reghis N. / REGHIS N.)
        if c.lower() == brut.lower():
            return [c]
    morceaux = [m.strip() for m in re.split(r'\s*(?:/|&)\s*', brut) if m.strip()]
    out = []
    for m in morceaux:
        m2 = re.sub(r'^[A-Z]\.\s*', '', m)            # « M. Ndjo » -> « Ndjo »
        cle = re.sub(r'[^a-z]', '', m2.lower().split(' ')[0])[:3]
        cand = [c for c in connus if re.sub(r'[^a-z]', '', c.lower()).startswith(cle)] if len(cle) == 3 else []
        out.append(cand[0] if len(cand) == 1 else m)
    return out


def lire():
    ref = openpyxl.load_workbook(REF, data_only=True)
    pub = openpyxl.load_workbook(PUB, data_only=True)
    sections, ues, seances, conges = [], [], [], {}
    anomalies = defaultdict(list)

    for ws in ref.worksheets:
        wp = pub[ws.title]
        sid = ws.title.strip()
        nom = texte(ws['D4'].value) or sid
        hdr = {c.column: texte(c.value) for c in ws[8] if texte(c.value)}
        uf_cols = sorted(c for c, v in hdr.items() if v == 'UF')
        # fin de grille : ligne « LEGENDE » ou en-tête de légende (Prof en G)
        fin = ws.max_row + 1
        for r in range(9, ws.max_row + 1):
            if texte(ws.cell(r, 1).value) == 'LEGENDE' or (texte(ws.cell(r, 7).value) == 'Prof' and texte(ws.cell(r, 2).value) == 'UE'):
                fin = r
                break
        # légende : UE, libellé, cours, code cours, prof, périodes
        leg_hdr = next((r for r in range(fin, ws.max_row + 1) if texte(ws.cell(r, 2).value) == 'UE'), None)
        leg = []
        if leg_hdr:
            for r in range(leg_hdr + 1, ws.max_row + 1):
                code = texte(ws.cell(r, 2).value)
                if texte(ws.cell(r, 2).value) == 'UE':
                    continue
                if not code:
                    continue
                per = ws.cell(r, 11).value
                leg.append({
                    'ligne': r, 'section_libre': texte(ws.cell(r, 1).value), 'code': code,
                    'libelle': texte(ws.cell(r, 3).value), 'cours': texte(ws.cell(r, 5).value),
                    'code_cours': texte(ws.cell(r, 6).value), 'prof': texte(ws.cell(r, 7).value),
                    'periodes': per if isinstance(per, (int, float)) else None,
                })
        for i, l in enumerate(leg):
            l['id'] = f'{sid}#{i + 1}'
            ues.append({'id': l['id'], 'section': sid, 'code': l['code'], 'libelle': l['libelle'],
                        'cours': l['cours'], 'code_cours': l['code_cours'], 'prof': l['prof'],
                        'periodes': l['periodes'], 'groupe': l['section_libre']})
        sections.append({'id': sid, 'nom': nom, 'court': sid})

        def trouver_ue(uf, prof):
            u = uf.strip().lower()
            if u == 'a à la r':
                cands = [l for l in leg if 'aide à la réussite' in l['libelle'].lower()]
            else:
                cands = [l for l in leg if u and (u == l['code_cours'].lower() or u == l['code'].lower())]
                if not cands:  # tolérance : code sans suffixe (4CFHG pour 4CFHG-1-A)
                    cands = [l for l in leg if u and (l['code'].lower().startswith(u) or l['code_cours'].lower().startswith(u))]
            if len(cands) > 1 and prof:  # même code UE sur plusieurs lignes : départager par le prof
                p = [l for l in cands if l['prof'] and l['prof'].lower().replace(' ', '') == prof.lower().replace(' ', '')]
                if p:
                    return p[0]
            return cands[0] if cands else None

        lundi = None
        for r in range(9, fin):
            b = ws.cell(r, 2).value
            if isinstance(b, dt.datetime):
                lundi = b.date()
            deb, fn = heure(ws.cell(r, 3).value), heure(ws.cell(r, 4).value)
            if lundi is None or deb is None:
                continue
            if fn is None or minutes(fn) <= minutes(deb):
                anomalies['Heure de fin absente ou incohérente'].append(f'{sid} ligne {r} : {texte(ws.cell(r, 3).value)} – {texte(ws.cell(r, 4).value)}')
                fn = None
            for j, uc in enumerate(uf_cols):
                date = lundi + dt.timedelta(days=j)
                bloc = [c for c in hdr if uc - 1 <= c <= uc + 3]
                col = {hdr[c]: c for c in bloc}
                pc, lc, sc = col.get('Prof'), col.get('Loc'), col.get('Section')
                uf = texte(ws.cell(r, uc).value)
                prof = texte(ws.cell(r, pc).value) if pc else ''
                loc_ref = texte(ws.cell(r, lc).value) if lc else ''
                loc = texte(wp.cell(r, lc).value) if lc else ''
                groupe = texte(ws.cell(r, sc).value) if sc else ''
                # congés : libellé écrit dans une des colonnes du jour
                libelles = [texte(ws.cell(r, c).value) for c in bloc]
                for t in libelles:
                    if CONGE_SEMAINE.search(t):
                        for k in range(5):
                            conges.setdefault(str(lundi + dt.timedelta(days=k)), t.capitalize())
                    elif CONGE_JOUR.search(t) and not uf:
                        conges.setdefault(str(date), t.capitalize())
                if not uf or CONGE_SEMAINE.search(uf) or CONGE_JOUR.search(uf) or re.fullmatch(r'\d+', uf):
                    if uf and re.fullmatch(r'\d+', uf):
                        anomalies['Code de cours purement numérique ignoré'].append(f'{sid} {JOURS[j]} {date:%d/%m/%Y} : « {uf} »')
                    continue
                # type d'activité
                typ = 'cours'
                if STAGE.search(uf):
                    typ = 'stage'
                elif SESSION.search(loc_ref) or SESSION.search(prof):
                    typ = '2e session'
                elif re.search(r'remise', loc_ref + prof, re.I):
                    typ = 'remise TFE'
                elif re.search(r'd[ée]fense orale', uf + prof, re.I):
                    typ = 'défense orale'
                elif re.search(r'^ep\.? ?int|[ée]preuve int', uf + ' ' + prof, re.I):
                    typ = 'épreuve intégrée'
                l = trouver_ue(uf, prof)
                if l and re.match(r'stage', l['libelle'], re.I):
                    typ = 'stage'
                if l is None and typ == 'cours':
                    anomalies['Cours absent de la légende'].append(f'{sid} {JOURS[j]} {date:%d/%m/%Y} {deb} : « {uf} »')
                objet = ''
                if typ == '2e session':  # la colonne Prof indique la matière repassée
                    objet, prof = prof, ''
                if typ in ('remise TFE', 'épreuve intégrée', 'défense orale') and re.search(r'session|remise|[ée]preuve|d[ée]fense', prof, re.I):
                    prof = ''
                if not re.search(r'\d{3}|IRSA|INFOR', loc):
                    loc_final = '' if typ == 'stage' else None
                else:
                    loc_final = loc
                seances.append({
                    'section': sid, 'date': str(date), 'debut': deb, 'fin': fn, 'uf': uf,
                    'ue': l['id'] if l else None, 'prof': prof, 'local': loc_final, 'groupe': groupe,
                    'type': typ, 'objet': objet, 'ref': f'{ws.title}!{ws.cell(r, uc).coordinate}',
                })
                if loc_final is None and typ == 'cours':
                    anomalies['Cours sans local'].append(f'{sid} {JOURS[j]} {date:%d/%m/%Y} {deb} : {uf}')
                if typ == 'cours' and not prof:
                    anomalies['Cours sans prof'].append(f'{sid} {JOURS[j]} {date:%d/%m/%Y} {deb} : {uf}')
    return sections, ues, seances, conges, anomalies


def main():
    sections, ues, seances, conges, anomalies = lire()
    # profs : graphies brutes, puis noms complets (duos découpés, casse unifiée)
    brutes = Counter(s['prof'] for s in seances if s['prof']) + Counter(u['prof'] for u in ues if u['prof'])
    connus = sorted({g for g in brutes if re.fullmatch(r"[A-ZÉÈÀÂÎÔÛÇ' \-]{2,}[ .]*[A-Za-zÉé\-]*\.?", g) and not re.search(r'[/&]', g) and g.upper() != 'XXX'})
    connus = sorted({c for c in connus if not any(o != c and o.lower() == c.lower() and o.isupper() for o in connus) or c.isupper()})
    for s in seances:
        s['profs'] = profs_de(s['prof'], connus)
    for u in ues:
        u['profs'] = profs_de(u['prof'], connus)
    # remplissage des locaux manquants par le local habituel de la section
    for sc in sections:
        l = Counter(s['local'] for s in seances if s['section'] == sc['id'] and s['local'])
        sc['local'] = l.most_common(1)[0][0] if l else ''
    for s in seances:
        if s['local'] is None and s['type'] == 'cours':
            s['local'] = next(sc['local'] for sc in sections if sc['id'] == s['section'])
            anomalies['Local complété par le local habituel de la section'].append(f"{s['section']} {s['date']} {s['debut']} : {s['uf']} → {s['local']}")
    anomalies.pop('Cours sans local', None)
    graphies = Counter(p for s in seances for p in s['profs']) + Counter(p for u in ues for p in u['profs'])
    non_resolus = sorted(g for g in graphies if g not in connus and g != A_DESIGNER)
    if non_resolus:
        anomalies['Noms de profs non reconnus'] = non_resolus
    anomalies['Duos de profs découpés'] = sorted({f"{s['prof']} → {' + '.join(s['profs'])}" for s in seances if len(s['profs']) > 1})
    par_cle = defaultdict(set)
    for g in graphies:
        par_cle[re.sub(r'[^a-z]', '', g.lower())].add(g)
    variantes = [sorted(v) for v in par_cle.values() if len(v) > 1]
    # périodes prévues par UE (durée / 50 min) comparées à la légende
    prevu = defaultdict(float)
    for s in seances:
        if s['ue'] and s['fin'] and s['type'] == 'cours':
            prevu[s['ue']] += (minutes(s['fin']) - minutes(s['debut'])) / 50
    bilan = []
    for u in ues:
        p = round(prevu.get(u['id'], 0), 1)
        if u['periodes']:
            bilan.append((u['section'], u['code'], u['cours'] or u['libelle'][:40], u['periodes'], p, round(p - u['periodes'], 1)))
    donnees = {
        'annee': '2026-2027', 'importe_le': dt.datetime.now().isoformat(timespec='minutes'),
        'sources': {'reference': str(REF), 'locaux': str(PUB)},
        'sections': sections, 'ues': ues, 'seances': seances,
        'conges': [{'date': d, 'label': l} for d, l in sorted(conges.items())],
        'profs': sorted(g for g in graphies if g != A_DESIGNER),
    }
    (ICI / 'donnees-2026-2027.json').write_text(json.dumps(donnees, ensure_ascii=False, indent=1), encoding='utf-8')

    L = [f'# Rapport d\'import — {dt.date.today():%d/%m/%Y}', '',
         f'- Sections : {len(sections)}', f'- Cours de la légende (UE) : {len(ues)}',
         f'- Séances : {len(seances)} (' + ', '.join(f'{k} {v}' for k, v in Counter(s["type"] for s in seances).most_common()) + ')',
         f'- Profs (graphies distinctes) : {len(graphies)}', f'- Jours de congé : {len(conges)}', '']
    L += ['## Séances par section', '', '| Section | Séances | Avec local | Sans prof |', '|---|---|---|---|']
    for sc in sections:
        l = [s for s in seances if s['section'] == sc['id']]
        L.append(f"| {sc['id']} | {len(l)} | {sum(1 for s in l if s['local'])} | {sum(1 for s in l if s['type'] == 'cours' and not s['profs'])} |")
    L += ['', '## Graphies de profs à unifier', '']
    L += [f'- {" / ".join(v)}' for v in variantes] or ['Aucune.']
    L += ['', '## Tous les noms de profs rencontrés', '', ', '.join(f'{g} ({n})' for g, n in sorted(graphies.items()))]
    L += ['', '## Périodes prévues (durée / 50 min) comparées à la légende', '',
          '| Section | UE | Cours | À donner | Prévues | Écart |', '|---|---|---|---|---|---|']
    L += [f'| {a} | {b} | {c} | {d} | {e} | {f:+} |' for a, b, c, d, e, f in bilan]
    for titre, l in anomalies.items():
        L += ['', f'## {titre} ({len(l)})', ''] + [f'- {x}' for x in l[:60]] + ([f'- … et {len(l) - 60} autres'] if len(l) > 60 else [])
    (ICI / 'rapport-import.md').write_text('\n'.join(L), encoding='utf-8')
    print('\n'.join(L[:8]))
    print('Anomalies :', {k: len(v) for k, v in anomalies.items()})
    print('Variantes de noms :', len(variantes))


if __name__ == '__main__':
    sys.exit(main())
