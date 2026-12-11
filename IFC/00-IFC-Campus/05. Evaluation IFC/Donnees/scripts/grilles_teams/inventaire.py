"""Inventaire des grilles critériées des archives Teams : extraction de la structure, regroupement par code DP,
choix de la meilleure version, rapprochement avec les UE organisées dans GIPS. Résultat dans le scratchpad uniquement."""
import glob, json, re, sys, zipfile, unicodedata
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from extraire import lire, norm

ARCH = Path(sys.argv[1]); SORTIE = Path(sys.argv[2]); ACTIF = Path(sys.argv[3])
modele = re.compile(r'grille|crit[ée]ri', re.I)
exclus = re.compile(r'acquis-sess|liste r[ée]sultats|vierge', re.I)

def code_dp(s):
    s = re.sub(r'\s+', '', s.upper())
    m = re.search(r'(\d{6})U(\d{2})D(\d)', s)
    return f'{m.group(1)}U{m.group(2)}D{m.group(3)}' if m else ''

def annee(nom):
    m = re.search(r'(2\d)\s*[-_]\s*(2\d)', nom)
    if 'archives' not in nom.lower(): return 99  # dossiers de l’année en cours
    return int(m.group(1)) if m else 0

fiches = []
for z in sorted(ARCH.glob('*.zip')):
    with zipfile.ZipFile(z) as f:
        for i in f.infolist():
            nom = i.filename; base = nom.rsplit('/', 1)[-1]
            if i.is_dir() or not base.lower().endswith('.xlsx') or not modele.search(base) or exclus.search(base): continue
            try:
                g = lire(f.read(nom))
            except Exception as e:
                fiches.append({'zip': z.name, 'fichier': nom, 'erreur': str(e)[:80]}); continue
            g.update({'zip': z.name, 'fichier': nom, 'annee': annee(nom), 'code': code_dp(g['codeDP'])})
            g['avecTexte'] = sum(1 for c in g['criteres'] if c['texte'])
            fiches.append(g)

# Rapprochement avec GIPS (UE organisées cette année)
txt = ACTIF.read_text(encoding='utf-8')
actif = json.loads(txt[txt.index('{'):txt.rindex('}') + 1])
ues = {code_dp(u.get('codeOfficiel') or u.get('pedagogique') or ''): u for u in actif['catalogue']['ues'] if u.get('groupes')}
ues.pop('', None)  # UE GIPS sans code DP : pas de rapprochement possible

import difflib
titres = {c: norm(u['titre']) for c, u in ues.items()}
def rapprocher(g):
    # 1. code DP exact ; 2. même UE, autre version du dossier (D2 / D3) ; 3. intitulé de l’en-tête ou du dossier proche d’une UE GIPS.
    if g['code'] in ues: return g['code'], 'code'
    if g['code']:
        meme = [c for c in ues if c[:9] == g['code'][:9]]
        if len(meme) == 1: return meme[0], 'autre version du dossier (' + g['code'] + ')'
        return g['code'], ''  # un code présent mais inconnu ne se rapproche pas par l’intitulé
    dossier = g['fichier'].split('/')[-2]
    for source in (g['ue'], dossier):
        t = norm(re.sub(r'^(tb|auxi|educ|cess)[^-]*-\s*', '', source, flags=re.I))
        if len(t) < 6: continue
        contenus = [c for c in titres if re.sub(r'\W+', ' ', t).strip() and re.sub(r'\W+', ' ', titres[c]).strip().endswith(re.sub(r'\W+', ' ', t).strip())]
        if len(contenus) == 1: return contenus[0], 'intitulé'
        meilleur = max(titres, key=lambda c: difflib.SequenceMatcher(None, t, titres[c]).ratio(), default=None)
        if meilleur and difflib.SequenceMatcher(None, t, titres[meilleur]).ratio() >= 0.82:
            return meilleur, 'intitulé'
    return (g['code'] or '?' + norm(g['ue'] or dossier)[:40]), ''
par_code = {}
for g in fiches:
    if g.get('erreur') or not g['criteres']: continue
    cle, g['rapprochement'] = rapprocher(g)
    par_code.setdefault(cle, []).append(g)
from collections import Counter
choix = {}
for code, liste in par_code.items():
    # Feuilles individuelles : un texte n’est gardé que s’il revient au moins deux fois pour cette UE (même classeur ou autre fichier).
    vus_c = Counter((c['id'], c['texte']) for g in liste for c in g['criteres'] if c['texte'])
    vus_m = Counter(m['texte'] for g in liste for m in g['maitrise'])
    vus_a = Counter((a['id'], a['texte']) for g in liste for a in g['acquis'])
    for g in liste:
        if g.get('nominatif'):
            for c in g['criteres']:
                if c['texte'] and vus_c[(c['id'], c['texte'])] - 1 + c.get('rep', 1) < 2: c['texte'] = ''
            g['maitrise'] = [m for m in g['maitrise'] if vus_m[m['texte']] - 1 + m.get('rep', 1) >= 2]
            for a in g['acquis']:
                if a['texte'] and vus_a[(a['id'], a['texte'])] - 1 + a.get('rep', 1) < 2: a['texte'] = ''
        for x in g['criteres'] + g['maitrise'] + g['acquis']: x.pop('rep', None)
        g['avecTexte'] = sum(1 for c in g['criteres'] if c['texte'])
    # Grille complète d’abord, puis la plus récente ; à égalité, une feuille modèle plutôt qu’une feuille individuelle.
    liste.sort(key=lambda g: (g['avecTexte'] > 0, g['avecTexte'] == len(g['criteres']) and bool(g['maitrise']), g['annee'],
                              not g.get('nominatif'), g['avecTexte'], len(g['maitrise'])), reverse=True)
    meilleure = liste[0]
    variantes = {json.dumps([(c['id'], c['texte']) for c in g['criteres']] + [m['texte'] for m in g['maitrise']], ensure_ascii=False) for g in liste}
    meilleure.pop('feuille', None)
    nominatif = meilleure.pop('nominatif', False)
    choix[code] = {'grille': meilleure, 'rapprochement': meilleure.get('rapprochement', ''), 'versions': len(liste), 'variantes': len(variantes), 'feuilleIndividuelle': nominatif, 'gips': code in ues,
                   'titreGips': ues[code]['titre'] if code in ues else '', 'codeGips': ues[code]['code'] if code in ues else '',
                   'coursGips': [c['titre'] for c in ues[code]['cours']] if code in ues else []}
SORTIE.write_text(json.dumps({'fiches': len(fiches), 'erreurs': [g for g in fiches if g.get('erreur')],
                              'sansCritere': [g['fichier'] for g in fiches if not g.get('erreur') and not g['criteres']],
                              'choix': choix, 'uesGipsSansGrille': sorted((c, u['titre']) for c, u in ues.items() if c not in choix)},
                             ensure_ascii=False, indent=1), encoding='utf-8')
print('grilles lues', len(fiches), '· codes', len(choix), '· organisées cette année avec grille', sum(v['gips'] for v in choix.values()),
      '· UE organisées sans grille', sum(1 for c in ues if c not in choix), '/', len(ues))
