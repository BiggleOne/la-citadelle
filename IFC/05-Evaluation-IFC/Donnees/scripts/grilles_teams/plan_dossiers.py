"""Prépare les brouillons des UE sans grille à partir des « capacités terminales » de leur dossier pédagogique (ancien format UF) :
introduction, acquis et critères de maîtrise mot pour mot ; un critère vide par cours concerné, à formuler par les enseignants.
Usage : python Donnees/scripts/grilles_teams/plan_dossiers.py <dossier des .txt convertis> <plan.json>
Les .txt viennent des .DOC du dossier « Dossier pédagogique » des archives Teams (conversion Word en lecture seule)."""
import json, re, sys
from pathlib import Path

# Code DP -> code GIPS de la classe, et pour chaque acquis la liste des cours à qui un critère vide est préparé.
UES = {
    '983023U21D1': ('4EAC3', {'A1': ['SESP'], 'A2': ['SDES'], 'A3': ['LETR'], 'A4': ['PSYCHO', 'PHILO']}),
    '983024U21D1': ('4EAM3', {'A1': ['MSAITE', 'MEAE', 'ETHI', 'COPR'], 'A2': ['DDAAE']}),
    '983025U21D1': ('4ESD', {'*': ['ENST']}),
    '983015U22D1': ('4EISE', {'*': ['EISE']}),
}


def propre(t):
    return re.sub(r'\s+', ' ', t.replace('’', '’')).strip()


plan = []
for fichier in sorted(Path(sys.argv[1]).glob('*.txt')):
    code = re.search(r'(\d{6}U\d{2}D\d)', fichier.name).group(1)
    if code not in UES:
        continue
    gips, cours_par_acquis = UES[code]
    t = fichier.read_text(encoding='cp1252', errors='replace').replace('\r', '\n')
    bloc = t[list(re.finditer(r'CAPACIT.S TERMINALES', t))[-1].end():]
    seuil, _, maitrise = bloc.partition('Pour déterminer le degré de maîtrise')
    maitrise = re.split(r'\n\s*\d\.\s+[A-Z]|\n\s*[A-Z]{4,}', maitrise)[0]
    morceaux = [propre(x) for x in re.split(r'\n\s*\*', seuil)]
    introduction, puces = morceaux[0], [m for m in morceaux[1:] if m]
    # Une puce qui se termine par « : » annonce des sous-puces : elles forment ensemble un seul acquis.
    acquis_textes = []
    for p in puces:
        if acquis_textes and acquis_textes[-1].endswith(':') or (acquis_textes and acquis_textes[-1].startswith('§')):
            acquis_textes[-1] = ('§' if not acquis_textes[-1].startswith('§') else '') + acquis_textes[-1] + '\n- ' + p
            if p.endswith(';') or p.endswith('.'):
                acquis_textes[-1] = acquis_textes[-1].lstrip('§')
        else:
            acquis_textes.append(p)
    acquis_textes = [a.lstrip('§') for a in acquis_textes]
    acquis, criteres = [], []
    for i, texte in enumerate(acquis_textes, 1):
        aid = f'A{i}'
        court = re.sub(r"^(de |d['’])", '', texte.split('\n')[0]).strip(' :;,.')
        court = re.split(r'\s*[;:]\s*|,\s+(?:en|dans)\b', court)[0]
        court = court if len(court) <= 80 else court[:77].rsplit(' ', 1)[0] + '…'
        acquis.append({'id': aid, 'titre': court[:1].upper() + court[1:], 'texte': texte})
        for j, cours in enumerate(cours_par_acquis.get(aid) or cours_par_acquis.get('*'), 1):
            criteres.append({'id': f'C{i}.{j}', 'acquis': aid, 'texte': '', 'cours': cours,
                             'origine': f'Dossier pédagogique {code} : critère à formuler'})
    dims = [re.sub(r'[\s,;.]+$', '', propre(x)) for x in re.split(r'\n\s*\*', maitrise)[1:]]
    plan.append({'code': code, 'codeGips': gips, 'titre': fichier.stem, 'introduction': introduction.replace(' :', ' :'),
                 'acquis': acquis, 'criteres': criteres, 'dimensions': [d for d in dims if d], 'source': 'Dossier pédagogique ' + code})
Path(sys.argv[2]).write_text(json.dumps({'plan': plan}, ensure_ascii=False, indent=1), encoding='utf-8')
for u in plan:
    print(u['codeGips'], len(u['acquis']), 'acquis ·', len(u['criteres']), 'critères vides ·', len(u['dimensions']), 'maîtrise')
    for a in u['acquis']:
        print('   ', a['id'], '|', a['titre'], '|', a['texte'][:90].replace('\n', ' / '))
