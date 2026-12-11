"""Produit, à partir de l'inventaire des archives Teams, le récapitulatif par UE organisée (structure des grilles seulement).
Usage : python Donnees/scripts/grilles_teams/recap.py <inventaire.json> <sections.json> Donnees/GIPS/actif.js Donnees/sources/grilles-existantes
Aucune donnée d'élève : seuls l'en-tête, les acquis, les critères et la maîtrise sont repris, avec le dossier d'origine (sans nom de fichier)."""
import collections, itertools, json, re, sys
from pathlib import Path

inventaire, sections, actif_js, sortie = (Path(a) for a in sys.argv[1:5])
d = json.loads(inventaire.read_text(encoding='utf-8'))
sec = json.loads(sections.read_text(encoding='utf-8'))
txt = actif_js.read_text(encoding='utf-8')
actif = json.loads(txt[txt.index('{'):txt.rindex('}') + 1])


def code_dp(s):
    s = re.sub(r'\s+', '', (s or '').upper())
    m = re.search(r'(\d{6})U(\d{2})D(\d)', s)
    return m.group(0) if m else ''


ues = {code_dp(u.get('codeOfficiel') or u.get('pedagogique')): u for u in actif['catalogue']['ues'] if u.get('groupes')}
ues.pop('', None)
res = []
for code, u in ues.items():
    v = d['choix'].get(code)
    e = {'code': code, 'codeGips': u['code'], 'titre': u['titre'].replace('\n', ' '),
         'section': (sec.get(code) or ['Hors cartographie'])[0], 'cours': [c['titre'] for c in u['cours']]}
    if v:
        g = v['grille']
        n = len(g['criteres'])
        t = g['avecTexte']
        poids = [m['poids'] for m in g['maitrise']]
        try:
            total = sum(float(p) for p in poids if p)
        except ValueError:
            total = None
        e.update({
            'etat': 'complète' if t == n and g['maitrise'] else 'critères sans texte' if t == 0 else 'partielle',
            'criteresAvecTexte': t,
            'ponderation': 'parts égales' if not any(poids) else ('conforme' if total == 50 and all(poids) else 'incohérente'),
            'source': g['zip'] + ' › ' + '/'.join(g['fichier'].split('/')[:-1]),
            'annee': '2026-2027' if g['annee'] == 99 else (f"20{g['annee']}-20{g['annee'] + 1}" if g['annee'] else '?'),
            'versions': v['versions'], 'variantes': v['variantes'], 'rapprochement': v['rapprochement'],
            'introduction': g['introduction'], 'acquis': g['acquis'], 'criteres': g['criteres'], 'maitrise': g['maitrise']})
    else:
        e['etat'] = 'pas de grille'
    res.append(e)
res.sort(key=lambda e: (e['section'], e['titre']))
(sortie / 'inventaire-teams.json').write_text(json.dumps({'date': '2026-11-26', 'source': 'T:/Ecole_IFC/xx. Archives Teams (12 ZIP)', 'ues': res},
                                                        ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')

L = ['# Grilles existantes de l’IFC : inventaire du 26 novembre 2026', '',
     'Source : `T:/Ecole_IFC/xx. Archives Teams` (12 ZIP lus sur place, rien d’extrait). Seules les « grilles d’évaluation critériées » Excel sont exploitées. '
     'Les relevés de résultats GIPS (« Acquis-Sess1 ») sont ignorés ; les copies de grille par étudiant ne servent qu’à lire la structure. Aucune donnée d’élève n’est gardée.', '',
     'Détail complet (acquis, critères, maîtrise) : `inventaire-teams.json`. Pour le refaire : `scripts/grilles_teams/` (inventaire.py, puis recap.py).', '',
     'États : **complète** (chaque critère a un texte) · **partielle** · **critères sans texte** (seulement C1.1, C1.2…) · **pas de grille**. '
     'Maîtrise : conforme (total 50), parts égales (aucun point indiqué), incohérente (total différent de 50).', '']
for section, groupe in itertools.groupby(res, key=lambda e: e['section']):
    L += ['## ' + section, '', '| UE | Code DP | Cours | État | Acquis · critères | Maîtrise | Version |', '|---|---|---|---|---|---|---|']
    for e in groupe:
        if e['etat'] == 'pas de grille':
            L.append(f"| {e['titre']} | {e['code']} | {len(e['cours'])} | pas de grille | | | |")
            continue
        etat = e['etat'] + (f" ({e['criteresAvecTexte']}/{len(e['criteres'])})" if e['etat'] == 'partielle' else '')
        note = '' if e['rapprochement'] in ('code', '') else ' · ' + e['rapprochement']
        L.append(f"| {e['titre']} | {e['code']} | {len(e['cours'])} | {etat} | {len(e['acquis'])} · {len(e['criteres'])} | "
                 f"{len(e['maitrise'])} ({e['ponderation']}) | {e['annee']}{note} |")
    L.append('')
(sortie / 'RECAP.md').write_text('\n'.join(L), encoding='utf-8', newline='\n')
print(dict(collections.Counter(e['etat'] for e in res)), len(res), 'UE organisées')
