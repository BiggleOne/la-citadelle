"""Transforme donnees-2026-2027.json (import brut) en app/donnees.js (format de l'application)."""
import datetime as dt
import json
import re
import warnings
from collections import Counter
from pathlib import Path

import openpyxl
from repartir_actiris import repartir
from corriger_locaux_actiris import corriger
from locaux_verhamme import affecter

warnings.filterwarnings('ignore')
ICI = Path(__file__).parent
APP = ICI.parent / 'app'
REP = Path.home() / 'Documents' / 'IFC' / 'Attributions' / 'Horaire' / 'Repartition des locaux - Effectifs 29.09.2026.xlsx'
COULEURS = [('#DDF1EF', '#00928E'), ('#ECE5F5', '#6F55A3'), ('#F6ECDA', '#B08840'), ('#E4EDF8', '#3D6FA8'), ('#E8F3E1', '#5A8A3C'),
            ('#FBE8E1', '#B2553A'), ('#E6F0EE', '#3F7D74'), ('#FFF3D6', '#9A7419'), ('#E5EAF3', '#4A5F8C'), ('#F3E6EE', '#9A4A77'),
            ('#E9F1F7', '#2F6F95'), ('#F2EEE4', '#7D6A3A')]


def cle(t):
    return re.sub(r'[^a-z0-9]', '', t.lower())


def main():
    brut = json.loads((ICI / 'donnees-2026-2027.json').read_text(encoding='utf-8'))

    # locaux : équipement repris du plan d'occupation, puis tous les locaux vus dans l'horaire
    locaux = {}
    try:  # liste des locaux et équipement : colonnes A et B de la répartition des locaux
        ws = openpyxl.load_workbook(REP, data_only=True).worksheets[0]
        for r in range(6, ws.max_row + 1):
            a, b = ws.cell(r, 1).value, ws.cell(r, 2).value
            if a is None or not re.fullmatch(r'\s*(\d{3}|INFOR\s*\d\s*/\s*\d{3})\s*', str(a)):
                continue
            nom = re.sub(r'\s+', '', str(a))  # « INFOR 2 / 107 » -> « INFOR2/107 »
            locaux[nom] = {'id': nom, 'info': '' if str(b).strip() in ('—', 'None') else str(b).strip(), 'cap': None}
    except Exception as e:  # complément seulement
        print('Répartition des locaux non lue :', e)
    for s in brut['seances']:
        if s['local'] and s['local'] not in locaux:
            locaux[s['local']] = {'id': s['local'], 'info': 'Extérieur' if s['local'] == 'IRSA' else '', 'cap': None}

    sections = []
    for i, sc in enumerate(brut['sections']):
        c = COULEURS[i % len(COULEURS)]
        sections.append({'id': sc['id'], 'court': sc['id'], 'nom': sc['nom'], 'local': sc.get('local', ''),
                         'effectif': None, 'coul': c[0], 'bord': c[1]})

    ues = []
    for u in brut['ues']:
        ues.append({'id': u['id'], 'section': u['section'], 'code': u['code'],
                    'nom': (u['cours'] if u['cours'] and not u['cours'].strip().isdigit() else u['libelle'] or u['code']).strip(), 'libelle': u['libelle'],
                    'periodes': u['periodes'], 'profs': u['profs']})
    # lignes de légende en double (même section, code, intitulé et profs) : une seule UE, périodes additionnées
    # (ex. FRDA - FRDB : UEDA sur 2 lignes de 60 ; décision utilisateur du 01/10 : DA puis DB, même groupe)
    fusion, gardees, fusionnees = {}, {}, []
    for u in ues:
        k = (u['section'], re.sub(r'\s', '', u['code'].lower()), u['nom'].lower(), tuple(u['profs']))
        if k in gardees and u['code']:
            g = gardees[k]
            g['periodes'] = (g['periodes'] or 0) + (u['periodes'] or 0) if (g['periodes'] or u['periodes']) else None
            fusion[u['id']] = g['id']
            fusionnees.append(f"{u['section']} : {u['code']} « {u['nom'][:50]} » ({g['periodes']} pér. au total)")
        else:
            gardees[k] = u
    ues = [u for u in ues if u['id'] not in fusion]
    for s in brut['seances']:
        s['ue'] = fusion.get(s['ue'], s['ue'])
    if fusionnees:
        print('Lignes de légende fusionnées :', *sorted(set(fusionnees)), sep='\n  ')
    # activités sans ligne de légende (ex. Aide à la réussite) : une UE « hors légende » par section et intitulé
    hors = {}
    for s in brut['seances']:
        if s['ue'] is None and s['type'] == 'cours':
            k = (s['section'], s['uf'])
            if k not in hors:
                hors[k] = f"{s['section']}#hl{len(hors) + 1}"
                ues.append({'id': hors[k], 'section': s['section'], 'code': '', 'periodes': None, 'profs': [],
                            'nom': 'Aide à la réussite' if s['uf'].lower() == 'a à la r' else s['uf'], 'libelle': 'Hors légende'})
            s['ue'] = hors[k]

    # Actiris : une même session (colonne « Section ») contient souvent deux classes en parallèle (niveaux et profs
    # différents). Chaque cours de la session devient son propre sous-groupe, pour ne pas les confondre.
    for s in brut['seances']:
        if s['section'].startswith('Actiris') and s['uf']:
            s['groupe'] = ' · '.join(x for x in (s['groupe'], re.sub(r'\s', '', s['uf'])) if x)
    seances = []
    for i, s in enumerate(brut['seances'], 1):
        seances.append({'id': i, 'date': s['date'], 'debut': s['debut'], 'fin': s['fin'] or s['debut'],
                        'ue': s['ue'], 'sections': [s['section']], 'profs': [p for p in s['profs'] if p != 'À désigner'],
                        'adesigner': 'À désigner' in s['profs'], 'local': s['local'] or '', 'type': s['type'],
                        'objet': s.get('objet', ''), 'code': s['uf'], 'statut': 'prevue', 'groupe': s['groupe']})

    # congés : un jour « congé » où d'autres sections ont cours est une erreur de saisie (ex. FR1 - FR2 ligne 34, détente au 15/02)
    par_jour = Counter(s['date'] for s in seances)
    ecartes = [c for c in brut['conges'] if par_jour[c['date']] >= 10]
    if ecartes:
        print('Congés écartés (cours prévus ce jour-là) :', ', '.join(f"{c['date']} {c['label']} ({par_jour[c['date']]} séances)" for c in ecartes))
    conges = []
    for c in (c for c in brut['conges'] if par_jour[c['date']] < 10):
        d = dt.date.fromisoformat(c['date'])
        if conges and conges[-1]['label'] == c['label'] and (d - dt.date.fromisoformat(conges[-1]['au'])).days <= 3:
            conges[-1]['au'] = c['date']
        else:
            conges.append({'du': c['date'], 'au': c['date'], 'label': c['label']})

    profs = [{'nom': p, 'dispo': ''} for p in brut['profs']]

    # points en suspens : décisions métier à prendre plus tard (visibles par l'admin)
    def sid(section, date):
        return [s['id'] for s in seances if s['sections'] == [section] and s['date'] == date]
    pendant_conges = [s for s in seances if any(c['du'] <= s['date'] <= c['au'] for c in conges) and s['type'] != 'stage']
    suspens = [
        {'id': 'duo-pla-par', 'titre': 'Duo « PLA N. / PAR N. » : ensemble ou l’un ou l’autre ?',
         'detail': 'L’Excel indique « PLA N. / PAR N. » (et « NDJ/PAR ») sur certains cours. L’import les a traités comme deux profs présents ensemble, '
                   'ce qui crée des conflits pour PARIS N. et PLATEAU N. (08/10, 15/10, 11/01). Si c’est « l’un ou l’autre », ces conflits disparaissent.',
         'quand': '2026-10-01'},
        {'id': 'fr12-detente', 'titre': 'FR1 - FR2 : cours prévus pendant les vacances de détente',
         'detail': 'Séances des ' + ', '.join(sorted({s["date"][8:10] + '/' + s["date"][5:7] for s in pendant_conges})) + ' (' + ', '.join(sorted({s["sections"][0] for s in pendant_conges})) + '). '
                   'Dans l’Excel, le même onglet annonce la détente une semaine trop tôt (ligne 34, semaine du 15/02) : sa colonne de dates est peut-être décalée. '
                   'Elles restent comptées mais n’apparaissent pas dans les grilles (le congé les recouvre). À vérifier dans l’Excel.',
         'seances': [s['id'] for s in pendant_conges], 'quand': '2026-10-01'},
        {'id': 'actiris-2e-local', 'titre': 'Actiris : un deuxième local pour les classes en parallèle',
         'detail': 'Actiris donne souvent deux cours en même temps (niveaux et profs différents, ex. 03/09 après-midi : QUIBUS I. et DEFACQZ Th.), '
                   'soit 205 demi-journées (75 matins, 130 après-midi). Les deux classes sont au 113 : il faut un deuxième local. '
                   'Le plan d’occupation prévoyait le 112 l’après-midi ; le matin, le 112 est pris par Alpha 3 le mardi et le vendredi.',
         'quand': '2026-10-01'},
        {'id': 'ueda-udb', 'titre': 'FRDA - FRDB : 120 périodes par niveau ?',
         'detail': 'La légende contient deux lignes identiques de 60 périodes pour le niveau A (2FRA-1-A) et deux pour le niveau B (2FRB-4-A). '
                   'Elles ont été fusionnées : 120 périodes par niveau (l’horaire en prévoit environ 129 pour A). Même traitement pour les lignes en double du stage '
                   'et de l’épreuve intégrée d’Educ 2. À confirmer.', 'quand': '2026-10-01'},
    ]
    donnees = {'version': 1, 'annee': brut['annee'], 'maj': dt.datetime.now().isoformat(timespec='minutes'),
               'origine': brut['sources'], 'sections': sections, 'ues': ues, 'profs': profs,
               'locaux': sorted(locaux.values(), key=lambda l: (not l['id'][0].isdigit() and not l['id'].startswith('INFOR'), l['id'])),
               'conges': conges, 'seances': seances, 'suspens': suspens, 'journal': [
                   {'quand': dt.datetime.now().isoformat(timespec='minutes'), 'quoi': f"Import de l'horaire 2026-2027 ({len(seances)} séances)"}]}
    repartir(donnees)
    corriger(donnees)
    affecter(donnees)
    APP.mkdir(exist_ok=True)
    (APP / 'donnees.js').write_text('window.DONNEES = ' + json.dumps(donnees, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(f"donnees.js : {len(sections)} sections, {len(ues)} UE, {len(profs)} profs, {len(donnees['locaux'])} locaux, "
          f"{len(conges)} congés, {len(seances)} séances, {(APP / 'donnees.js').stat().st_size // 1024} Ko")
    print('Locaux :', ', '.join(l['id'] + (f" ({l['info']})" if l['info'] else '') for l in donnees['locaux']))
    print('Congés :', '; '.join(f"{c['label']} {c['du']}→{c['au']}" for c in conges))


if __name__ == '__main__':
    main()
