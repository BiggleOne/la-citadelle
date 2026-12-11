"""Prépare le plan d'encodage des grilles complètes de l'inventaire Teams (structure seulement) :
textes nettoyés de leurs puces, titres courts des acquis, cours responsable de chaque critère, maîtrise.
Usage : python Donnees/scripts/grilles_teams/plan.py Donnees/sources/grilles-existantes/inventaire-teams.json <plan.json>
La répartition des critères entre cours (UE à plusieurs cours) a été proposée le 26 novembre 2026 et acceptée par le directeur ;
elle reste à vérifier par les enseignants. Un cours sans critère (temps de stage ou de travail de l'étudiant) ne note pas."""
import json, re, sys
from pathlib import Path

DEJA = {'035015U21D1', '985213U21D1'}  # déjà sur T: (Bases de communication) ou grille pilote gardée telle quelle

# Cours responsable par critère ou par acquis (clé « A2 » = tous les critères de l'acquis), par UE (code GIPS de la classe).
REPARTITION = {
    '4AEDM': {'*': 'DMAE', 'A3': 'DEON'},
    '4AESI': {'*': 'ENST'}, '4AESD': {'*': 'ENST'}, '4AESV': {'*': 'ENST'}, '4AESO': {'*': 'ESO'}, '4ESI': {'*': 'ENST'},
    '4AEDC': {'C1.2': 'acec', 'C1.5': 'acec', 'C1.3': 'mdte', 'C3.2': 'mdte', 'C3.3': 'mdte',
              'C2.1': 'MSOGE', 'C3.1': 'MSOGE', 'C2.2': 'msgem'},
    '4AETL': {'C1.1': 'MSOGE', 'C1.2': 'MSOGE', 'C1.3': 'MSOGE', 'C3.1': 'MSOGE', 'C3.2': 'MSOGE',
              'C1.4': 'mdte', 'C1.5': 'mdte', 'C1.6': 'mdte', 'C3.3': 'mdte', 'C3.4': 'mdte', 'A2': 'paadtp'},
    '4AEAT': {'C1.1': 'LOS', 'C1.2': 'LOS', 'C2.1': 'LOS', 'C2.2': 'LOS',
              'C1.3': 'PDDDE', 'C1.4': 'PDDDE', 'C1.5': 'PDDDE', 'C1.6': 'PDDDE', 'C2.3': 'PDDDE', 'C2.4': 'PDDDE', 'C2.5': 'PDDDE',
              'C1.7': 'MSES', 'C1.8': 'MSES', 'C1.9': 'MSES', 'C2.9': 'MSES', 'C2.10': 'MSES', 'C2.11': 'MSES',
              'C1.10': 'PA', 'C1.11': 'PA', 'C2.6': 'PA', 'C2.7': 'PA', 'C2.12': 'PA', 'C2.8': 'COMM'},
    '4EICL': {'A1': 'PEICLE', 'A2': 'EISCLE'}, '4EISS': {'A1': 'peiss', 'A2': 'EISS'}, '4EITB': {'A1': 'PEITB', 'A2': 'EPITB'},
    '4CFHG': {'A1': 'HISTOI', 'A2': 'HISTOI', 'A3': 'HISTOI', 'A4': 'GEOG', 'A5': 'GEOG'},
    '4FGF': {'*': 'FEOE', 'A2': 'FAEOE'},
    '4EB1': {'*': 'LBL', 'A2': 'LBT'},
    # Grilles incomplètes : critères sans texte placés d'après leur acquis (26 novembre 2026).
    '4EAC1': {'C1.1': 'DEON', 'C1.2': 'DEON', 'C2.1': 'DEON', 'C2.2': 'DEON', 'C1.3': 'PHILO'},
    '4EAC2': {'A1': 'SOCIO', 'A2': 'LDP', 'A3': 'PHILO', 'A4': 'LEDS', 'A5': 'PSYCHO'},
    '4EAM1': {'A1': 'COAP', 'A2': 'MEAE', 'A3': 'MEAE', 'A4': 'MEAE', 'A5': 'MEAE', 'A6': 'DDAAE'},
    '4EAM2': {'A1': 'DDAAE', 'A2': 'COAP', 'A3': 'ETHI'},
    '4ESIN': {'*': 'ENST'}, '4STB': {'*': 'ESTB'},
    '4CPDB': {'A1': 'LBL', 'A2': 'LBT', 'A3': 'LBT'},
    '4ICA': {'A1': 'BDC', 'A2': 'BDC', 'A3': 'BDC', 'A4': 'LOCO'},
}
# Avec --incomplets : grilles partielles ou sans texte, encodées avec ce qui existe (critères sans texte gardés vides).
INCOMPLETS = '--incomplets' in sys.argv
if INCOMPLETS: sys.argv.remove('--incomplets')

PUCE = re.compile(r'^[\s•♦●▪◦·*\-–¨]+')


def nettoyer(t):
    lignes = [PUCE.sub('', l).strip() for l in (t or '').split('\n')]
    return '\n'.join(l for l in lignes if l)


def titre_court(texte):
    t = nettoyer(texte).split('\n')[0]
    t = re.sub(r"^(de |d['’]|à |en )", '', t, flags=re.I).strip()
    t = re.split(r'\s*[;:]\s*|,\s+(?:en|notamment|tout|dans)\b', t)[0].strip(' ,.;')
    if len(t) > 80:
        t = t[:77].rsplit(' ', 1)[0] + '…'
    return t[:1].upper() + t[1:]


def titres_distincts(acquis):
    # Deux acquis qui commencent pareil (« A l’oral », « en appliquant une démarche historique ») : le titre reprend la suite du texte.
    sortie = [{'id': a['id'], 'titre': titre_court(a['texte']), 'texte': nettoyer(a['texte'])} for a in acquis]
    for a in sortie:
        if sum(1 for b in sortie if b['titre'] == a['titre']) > 1:
            morceaux = [m.strip(' ,;:.') for m in re.split(r'\n|•|♦|,\s*-|:\s', a['texte']) if m.strip(' ,;:.')]
            suite = next((m for m in morceaux[1:] if m), '')
            if suite:
                a['titre_double'] = titre_court(morceaux[0]) + ' : ' + titre_court(suite)[:1].lower() + titre_court(suite)[1:]
    for a in sortie:
        if 'titre_double' in a:
            t = a.pop('titre_double')
            a['titre'] = t if len(t) <= 90 else t[:87].rsplit(' ', 1)[0] + '…'
    # Encore identiques (début commun très long, apostrophes différentes) : le numéro de l’acquis les distingue.
    cle = lambda t: t.replace('’', "'").lower()
    for a in sortie:
        if sum(1 for b in sortie if cle(b['titre']) == cle(a['titre'])) > 1:
            a['titre_n'] = a['titre'] + ' (' + a['id'] + ')'
    for a in sortie:
        if 'titre_n' in a:
            a['titre'] = a.pop('titre_n')
    return sortie


def vide(t):
    return not re.sub(r'[\s\-–•.]+', '', t or '')


inv = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
plan, ecartees = [], []
for e in inv['ues']:
    if e['code'] in DEJA:
        continue
    if INCOMPLETS:
        if e['etat'] not in ('partielle', 'critères sans texte') and e['code'] != '983017U21D1':
            continue
    elif e['etat'] != 'complète':
        continue
    criteres = [dict(c, texte='' if vide(c['texte']) else c['texte']) for c in e['criteres']] if INCOMPLETS else list(e['criteres'])
    if not INCOMPLETS and any(vide(c['texte']) for c in criteres):
        ecartees.append((e['code'], e['titre'], 'critères vides'))
        continue
    plusieurs = len(e['cours']) > 1
    rep = REPARTITION.get(e['codeGips'])
    if plusieurs and not rep:
        ecartees.append((e['code'], e['titre'], 'répartition des cours à faire'))
        continue
    vus, sortie_crit = set(), []
    for c in criteres:
        ident = c['id']
        while ident in vus:
            ident += 'b'
        vus.add(ident)
        cours = ((rep.get(c['id']) or rep.get(c['acquis']) or rep.get('*')) or '').upper() if plusieurs else ''  # codes de cours en majuscules, comme dans la grille
        texte = nettoyer(c['texte'])
        sortie_crit.append({'id': ident, 'acquis': c['acquis'], 'texte': texte, 'cours': cours,
                            'origine': 'Grille IFC ' + e['annee'] + ' (archives Teams)' + ('' if texte else ' : texte à compléter')})
    if plusieurs and not INCOMPLETS and any(not c['cours'] for c in sortie_crit):
        ecartees.append((e['code'], e['titre'], 'critère sans cours'))
        continue
    # Pondération : celle écrite en fin de texte (« …synthèse, /20 ») si elle totalise 50, sinon celle de la colonne si elle est conforme.
    lignes_m = []
    for m in e['maitrise']:
        t = nettoyer(m['texte']).replace('\n', ' ')
        inline = re.search(r'/\s*(\d+(?:[.,]\d+)?)\s*(?:pts?|points?)?\s*$', t)
        if inline:
            t = t[:inline.start()]
        t = re.sub(r'[\s,;.]+$', '', t)
        if t and t not in [x[0] for x in lignes_m]:
            lignes_m.append((t, float(inline.group(1).replace(',', '.')) if inline else None, m['poids']))
    total_inline = sum(x[1] for x in lignes_m if x[1] is not None)
    if lignes_m and all(x[1] is not None for x in lignes_m) and abs(total_inline - 50) < 0.001:
        poids = [x[1] for x in lignes_m]
    elif e['ponderation'] == 'conforme' and all(x[2] for x in lignes_m):
        poids = [float(x[2]) for x in lignes_m]
    else:
        poids = [None] * len(lignes_m)
    dims = [t + (f' /{p:g}' if p is not None else '') for (t, _, _), p in zip(lignes_m, poids)]
    plan.append({'code': e['code'], 'codeGips': e['codeGips'], 'titre': e['titre'], 'introduction': nettoyer(e['introduction']),
                 'acquis': titres_distincts(e['acquis']),
                 'criteres': sortie_crit, 'dimensions': dims, 'source': e['source'], 'annee': e['annee']})
Path(sys.argv[2]).write_text(json.dumps({'plan': plan, 'ecartees': ecartees}, ensure_ascii=False, indent=1), encoding='utf-8')
print(len(plan), 'grilles à encoder ·', len(ecartees), 'écartées :', ecartees)
