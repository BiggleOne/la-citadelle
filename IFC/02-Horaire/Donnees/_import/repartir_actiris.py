"""Répartit les UE Actiris sans réimporter ni remplacer les saisies."""
import copy
import datetime as dt
import json
from pathlib import Path

ANCIENNE = 'Actiris 26 27'
SECTIONS = [
    ('BAPA Soir', 'BAPA Soir', ['2FR1-3-A', '2FR1-5-A', '2FR2-1-A', '2FR2-4-A']),
    ('Act. FR Sept', 'Actiris FR Septembre', ['2FRA-2-A', '2FRB-1-A', '2FR1-2-A']),
    ('Act. FR Nov', 'Actiris FR Novembre', ['2FRA-3-A', '2FRB-2-A', '2FR1-4-A']),
    ('Act. FR Janv', 'Actiris FR Janvier', ['2FRB-3-A', '2FR1-6-A', '2FR2-2-A', '2FRA-4-A']),
    ('Act. FR Mars', 'Actiris FR Mars', ['2FRA-5-A', '2FR1-9-A', '2FR2-7-A', '2FRB-6-A']),
    ('Act. FR Mai', 'Actiris FR Mai', ['2FRB-5-A', '2FR1-10-A', '2FR2-9-A', '2FRA-6-A']),
    ('Act S. O. 1', 'Actiris Suite Office 1', ['4III-3-A', '4EA1-1-A', '4TA-1-A', '4IUO-1-A', '4IIP-1-A']),
    ('Act S. O. 2', 'Actiris Suite Office 2', ['4III-4-A', '4EA1-2-A', '4TA-2-A', '4IUO-2-A', '4IIP-2-A']),
]


def repartir(d):
    cibles = {code: sid for sid, _, codes in SECTIONS for code in codes}
    ids = {s['id'] for s in d['sections']}
    modele = next((s for s in d['sections'] if s['id'] == ANCIENNE), None)
    if modele is None:
        assert not any(u['section'] == ANCIENNE for u in d['ues'])
        assert not any(ANCIENNE in s['sections'] for s in d['seances'])
        return 0
    ues = {u['id']: u for u in d['ues'] if u['section'] == ANCIENNE and u['code'].upper() in cibles}
    assert {u['code'].upper() for u in d['ues'] if u['section'] == ANCIENNE or u['section'] in {x[0] for x in SECTIONS}} >= set(cibles), 'Codes attendus manquants'
    for sid, nom, _ in SECTIONS:
        if sid not in ids:
            d['sections'].append({**modele, 'id': sid, 'court': sid, 'nom': nom, 'local': '', 'effectif': None})
    for u in ues.values():
        u['section'] = cibles[u['code'].upper()]
    n = 0
    for s in d['seances']:
        if s['ue'] in ues:
            assert ANCIENNE in s['sections'], f"Section inattendue : {s['id']}"
            s['sections'] = [ues[s['ue']]['section'] if x == ANCIENNE else x for x in s['sections']]
            n += 1
    # Local habituel uniquement lorsqu'il est unique dans les séances existantes.
    for sid, _, _ in SECTIONS:
        locaux = {s['local'] for s in d['seances'] if sid in s['sections'] and s['local']}
        next(s for s in d['sections'] if s['id'] == sid)['local'] = next(iter(locaux)) if len(locaux) == 1 else ''
    assert not any(u['section'] == ANCIENNE for u in d['ues']), 'UE restante dans la section ancienne'
    assert not any(ANCIENNE in s['sections'] for s in d['seances']), 'Séance restante dans la section ancienne'
    d['sections'] = [s for s in d['sections'] if s['id'] != ANCIENNE]
    return n


def main():
    root = Path(__file__).resolve().parent.parent
    fichier = root / 'app' / 'donnees.js'
    texte = fichier.read_text(encoding='utf-8')
    d = json.loads(texte.split('=', 1)[1].strip().rstrip(';'))
    avant = copy.deepcopy(d)
    n = repartir(d)
    if d == avant:
        print('Répartition déjà appliquée.')
        return
    # Seuls les rattachements changent ; identifiants, profs, heures et locaux conservés.
    for a, b in zip(avant['seances'], d['seances']):
        assert {k: v for k, v in a.items() if k != 'sections'} == {k: v for k, v in b.items() if k != 'sections'}
    sauvegarde = root / 'app' / 'sauvegardes' / ('avant-sections-actiris-' + dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f') + '.js')
    sauvegarde.parent.mkdir(exist_ok=True)
    sauvegarde.write_text(texte, encoding='utf-8')
    d['maj'] = dt.datetime.now().isoformat(timespec='minutes')
    d['journal'].insert(0, {'quand': d['maj'], 'quoi': f'Répartition Actiris : {n} séances reclassées selon les sections confirmées (BAPA Soir, FR par session, Suite Office 1 et 2). Ancienne section Actiris 26 27 retirée après transfert de toutes ses UE.'})
    fichier.write_text('window.DONNEES = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    lignes = ['# Répartition Actiris 2026-2027', '', '| Section | Code UE | Enseignant attribué | Séances |', '|---|---|---|---|']
    for sid, _, codes in SECTIONS:
        for code in codes:
            u = next(u for u in d['ues'] if u['section'] == sid and u['code'].upper() == code)
            ss = [s for s in d['seances'] if s['ue'] == u['id']]
            lignes.append(f"| {sid} | {code} | {', '.join(u['profs'])} | {len(ss)} |")
    total = sum(1 for s in d['seances'] if any(sid in s['sections'] for sid, _, _ in SECTIONS))
    lignes += ['', 'Les dix UE informatiques sont réparties entre Suite Office 1 et 2, avec enseignants à désigner. Ancienne section Actiris 26 27 retirée.', '', f'{total} séances dans les sections reclassées ; dates, horaires, profs, locaux et identifiants conservés.']
    (root / '_import' / 'repartition-actiris.md').write_text('\n'.join(lignes) + '\n', encoding='utf-8')
    print(f'{n} séances réparties. Sauvegarde : {sauvegarde.name}')


if __name__ == '__main__':
    main()
