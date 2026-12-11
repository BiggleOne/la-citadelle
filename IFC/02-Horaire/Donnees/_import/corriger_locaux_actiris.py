"""Répartition des locaux QUIBUS / DEFACQZ confirmée le 12/10/2026."""
import datetime as dt
import json
from pathlib import Path


def corriger(d):
    actifs = [s for s in d['seances'] if s['statut'] != 'annulee']
    quibus = [s for s in actifs if 'QUIBUS I.' in s['profs']]
    defacqz = [s for s in actifs if 'DEFACQZ Th.' in s['profs']]
    def chevauche(a, b):
        return a['date'] == b['date'] and a['debut'] < b['fin'] and b['debut'] < a['fin']
    changements = {}
    for q in quibus:
        for f in defacqz:
            if q['id'] == f['id'] or not chevauche(q, f) or not q['local'] or q['local'] != f['local']:
                continue
            assert q['debut'] >= '12:00' and f['debut'] >= '12:00', 'Chevauchement hors après-midi à examiner'
            for s, local in [(q, '113'), (f, '112')]:
                if s['local'] != local:
                    assert not any(t['id'] not in (q['id'], f['id']) and t['local'] == local and chevauche(s, t) for t in actifs), f"Local {local} occupé le {s['date']}"
                    changements[s['id']] = local
    # Décision BAPA : MUSEUR (UF1) au 305, DIEU reste au 317.
    for s in actifs:
        if 'BAPA Soir' in s['sections'] and s['code'].strip().upper() == '2FR1-5-A' and 'MUSEUR S.' in s['profs'] and s['local'] != '305':
            assert not any(t['id'] != s['id'] and t['type'] != 'stage' and t['local'] == '305' and chevauche(s, t) for t in actifs), f"Local 305 occupé le {s['date']}"
            changements[s['id']] = '305'
    for s in d['seances']:
        if s['id'] in changements:
            s['local'] = changements[s['id']]
    for section in d['sections']:
        locaux = {s['local'] for s in d['seances'] if section['id'] in s['sections'] and s['local']}
        if any(section['id'] in s['sections'] and s['id'] in changements for s in d['seances']):
            section['local'] = next(iter(locaux)) if len(locaux) == 1 else ''
    if changements:
        for point in d.get('suspens', []):
            if point['id'] == 'actiris-2e-local':
                point['detail'] = 'Répartition QUIBUS I. / DEFACQZ Th. confirmée le 12/10 : en cas de chevauchement l’après-midi, QUIBUS au 113 et DEFACQZ au 112. Les autres conflits Actiris restent à examiner dans les alertes actualisées.'
    return len(changements)


if __name__ == '__main__':
    root = Path(__file__).resolve().parent.parent
    fichier = root / 'app' / 'donnees.js'
    texte = fichier.read_text(encoding='utf-8')
    d = json.loads(texte.split('=', 1)[1].strip().rstrip(';'))
    n = corriger(d)
    if n:
        sauvegarde = root / 'app' / 'sauvegardes' / ('avant-locaux-actiris-' + dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f') + '.js')
        sauvegarde.write_text(texte, encoding='utf-8')
        d['maj'] = dt.datetime.now().isoformat(timespec='minutes')
        d['journal'].insert(0, {'quand': d['maj'], 'quoi': f'Locaux Actiris/BAPA : {n} séances corrigées selon les affectations confirmées. BAPA MUSEUR au 305, DIEU au 317 ; chevauchements QUIBUS/DEFACQZ : QUIBUS au 113, DEFACQZ au 112.'})
        fichier.write_text('window.DONNEES = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(f'{n} séances corrigées.')
