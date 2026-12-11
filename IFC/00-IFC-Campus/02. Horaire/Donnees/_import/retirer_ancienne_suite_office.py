"""Retrait de l'ancienne section manuelle, autorisé le 12/10/2026."""
import datetime as dt
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
fichier = root / 'app' / 'donnees.js'
texte = fichier.read_text(encoding='utf-8')
d = json.loads(texte.split('=', 1)[1].strip().rstrip(';'))
sid = 'S1790860252590'
ancienne = next((s for s in d['sections'] if s['id'] == sid), None)
if ancienne is None:
    print('Ancienne section déjà retirée.')
    raise SystemExit(0)
assert ancienne['nom'] == 'Suite Office Actiris'
ues = {u['id'] for u in d['ues'] if u['section'] == sid}
seances = [s for s in d['seances'] if sid in s['sections'] or s['ue'] in ues]
assert all(s['sections'] == [sid] and s['ue'] in ues for s in seances), 'Séance partagée : retrait interrompu'
gardees = {s['id'] for s in seances}
sauvegarde = root / 'app' / 'sauvegardes' / ('avant-retrait-suite-office-' + dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f') + '.js')
sauvegarde.parent.mkdir(exist_ok=True)
sauvegarde.write_text(texte, encoding='utf-8')
d['sections'] = [s for s in d['sections'] if s['id'] != sid]
d['ues'] = [u for u in d['ues'] if u['id'] not in ues]
d['seances'] = [s for s in d['seances'] if s['id'] not in gardees]
d['maj'] = dt.datetime.now().isoformat(timespec='minutes')
d['journal'].insert(0, {'quand': d['maj'], 'quoi': f'Suppression demandée de l’ancienne Suite Office : {len(ues)} UE et {len(seances)} séances retirées. Act S. O. 1 et 2 conservées. Sauvegarde préalable : {sauvegarde.name}.'})
fichier.write_text('window.DONNEES = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
print(f'Ancienne section retirée : {len(ues)} UE, {len(seances)} séances. Sauvegarde : {sauvegarde.name}')
