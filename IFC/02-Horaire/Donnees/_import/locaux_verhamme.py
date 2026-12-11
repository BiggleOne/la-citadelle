"""Affectations TBJ de VERHAMME confirmées le 12/10/2026."""
import datetime as dt
import json
from pathlib import Path

def affecter(d):
    changements = []
    for s in d['seances']:
        if (s['statut'] != 'annulee' and s['date'] >= '2026-10-14'
                and 'VERHAMME P.' in s['profs'] and 'Neerl CESS UE2' in s['sections']
                and s['code'].strip().upper() == '2LNE2-1-A' and s['local'] == '105'):
            assert not any(t['id'] != s['id'] and t['statut'] != 'annulee' and t['type'] != 'stage'
                           and t['local'] == '110' and t['date'] == s['date']
                           and t['debut'] < s['fin'] and s['debut'] < t['fin'] for t in d['seances']), f"Local 110 occupé le {s['date']}"
            changements.append((s, '110'))
    for s in d['seances']:
        if (s['statut'] == 'annulee' or s['date'] < '2026-10-12'
                or 'TBJ1A' not in s['sections'] or 'VERHAMME P.' not in s['profs']
                or s['code'].strip().upper() != '2LN1-1-A'
                or dt.date.fromisoformat(s['date']).weekday() not in (2, 4)):
            continue
        local = '301'
        if s['date'] == '2026-10-14' or (s['date'] == '2027-01-06' and s['debut'] < '12:30'):
            local = '312'
        elif s['date'] == '2026-10-16':
            local = '112'
        assert not any(t['id'] != s['id'] and t['statut'] != 'annulee' and t['type'] != 'stage'
                       and t['local'] == local and t['date'] == s['date']
                       and t['debut'] < s['fin'] and s['debut'] < t['fin'] for t in d['seances']), f"Local {local} occupé le {s['date']}"
        if s['local'] != local:
            changements.append((s, local))
    for s, local in changements:
        s['local'] = local
    return len(changements)

if __name__ == '__main__':
    root = Path(__file__).resolve().parent.parent
    fichier = root / 'app' / 'donnees.js'
    texte = fichier.read_text(encoding='utf-8')
    d = json.loads(texte.split('=', 1)[1].strip().rstrip(';'))
    n = affecter(d)
    if n:
        sauvegarde = root / 'app' / 'sauvegardes' / ('avant-locaux-verhamme-' + dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f') + '.js')
        sauvegarde.write_text(texte, encoding='utf-8')
        d['maj'] = dt.datetime.now().isoformat(timespec='minutes')
        d['journal'].insert(0, {'quand': d['maj'], 'quoi': f'VERHAMME : {n} séances déplacées selon les affectations confirmées. CESS UE2 au 110 à partir du 14/10/2026 ; TBJ1A au 301 avec exceptions au 312 et au 112.'})
        fichier.write_text('window.DONNEES = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(f'{n} séances modifiées.')
