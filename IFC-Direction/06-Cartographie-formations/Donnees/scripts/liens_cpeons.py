# Produit Donnees/data/cpeons.js : code officiel (UE ou section) -> numero de la fiche du dossier pedagogique sur cpeons.be.
# Le lien affiche dans la page est la fiche (https://www.cpeons.be/dossiers-pedagogiques/unite-enseignement/<n>
# ou .../section/<n>), pas le fichier Word : la fiche donne le fichier, les dates et les periodes.
#
# Une recherche par racine du code (ex. 983016U21 pour 983016U21D1) ramene toutes les versions :
# une version plus recente de la meme famille de code (meme lettre, chiffre plus grand, ex. D1 -> D2)
# est signalee dans « nouvelles ». Rien n'est remplace automatiquement : le Directeur valide, puis on
# met a jour la cartographie de l'UE (periodes, cours, intitules) et on relance ce script.
#
# Usage (depuis la racine du projet) :
#   python -I Donnees/scripts/liens_cpeons.py                    tous les fichiers de donnees
#   python -I Donnees/scripts/liens_cpeons.py educateur.js       seulement ces fichiers (les autres liens sont gardes)
# Le site coupe les connexions trop rapprochees : une requete toutes les 4 secondes, une seule fois par racine.
# Les codes sont lus comme la page les voit (node Donnees/scripts/codes.cjs) : Node.js est necessaire.
import sys, re, json, time, html, datetime, pathlib, subprocess, urllib.request, urllib.parse

projet = pathlib.Path(__file__).resolve().parents[2]
data = projet / 'Donnees' / 'data'
sortie = data / 'cpeons.js'
BASE = 'https://www.cpeons.be'
PAUSE = 4
CODE = re.compile(r'\b\d{6}[US]\d{2}[A-Z][0-9A-Z]\b')
GENERIQUE = re.compile(r'\b73XX\d{2}[US]\d{2}[A-Z][0-9A-Z]\b')
# langues enseignees a l'IFC (decision du Directeur, 20/11/2026) : 01 neerlandais, 06 francais.
# Ajouter '02' (anglais) ou '03' (allemand) ici si l'ecole les reprend.
LANGUES = ['01', '06']

def fichiers_donnees():
    index = (data / 'index.js').read_text(encoding='utf-8')
    bloc = index[index.index('CARTO_FICHIERS'):]
    return re.findall(r"'([\w-]+\.js)'", bloc[:bloc.index('];')])

def lire_existant():
    if not sortie.exists():
        return {'fiches': {}, 'nouvelles': {}, 'absents': [], 'langues': {}}
    t = sortie.read_text(encoding='utf-8')
    return json.loads(t[t.index('{'):t.rindex('}') + 1])

def chercher(cle):
    """Toutes les lignes du tableau CPEONS pour une cle de recherche (pages suivantes comprises)."""
    lignes, page = [], 0
    while True:
        url = BASE + '/dossiers-pedagogiques?' + urllib.parse.urlencode({'key': cle, 'page': page})
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (cartographie des formations)'})
        for essai in range(3):
            try:
                h = urllib.request.urlopen(req, timeout=40).read().decode('utf-8', 'replace'); break
            except Exception as e:
                if essai == 2: raise
                print('  coupure (' + str(e) + '), nouvel essai dans 30 s'); time.sleep(30)
        time.sleep(PAUSE)
        for id_, typ, code, tds in re.findall(r'<td title="(\d+)">\s*<a href="/dossiers-pedagogiques/([a-z-]+)/\d+">([^<]+)</a>\s*</td>((?:\s*<td>[^<]*</td>)+)', h):
            c = [html.unescape(x).strip() for x in re.findall(r'<td>([^<]*)</td>', tds)]
            # colonnes : type, libelle, niveau, approbation, cloture, periodes eleves, periodes professeur, fichier
            lignes.append({'code': re.sub(r'\s+', '', code), 'id': int(id_), 't': 's' if typ == 'section' else 'u',
                           'appro': '' if c[3] == '/' else c[3], 'cloture': '' if c[4] == '/' else c[4],
                           'pe': int(c[5]) if c[5].isdigit() else None, 'pp': int(c[6]) if c[6].isdigit() else None})
        if ('page=' + str(page + 1)) not in h or page > 20:
            return lignes
        page += 1

def codes_page(fichiers=()):
    """Codes UE et sections tels que la page les voit (Donnees/scripts/codes.cjs lit les fichiers de donnees)."""
    sortie_node = subprocess.run(['node', str(projet / 'Donnees' / 'scripts' / 'codes.cjs'), *fichiers],
                                 capture_output=True, text=True, encoding='utf-8', check=True).stdout
    tous = json.loads(sortie_node)
    return {c for c in tous if CODE.fullmatch(c)}, {c for c in tous if GENERIQUE.fullmatch(c)}

def derives_de(generiques):
    """Dossiers de langue generiques (73XX...) : XX remplace par chaque langue enseignee."""
    return {g: {lg: '73' + lg + g[4:] for lg in LANGUES} for g in sorted(generiques)}

def main():
    codes, generiques = codes_page(sys.argv[1:])
    derives = derives_de(generiques)
    codes_derives = {c for d in derives.values() for c in d.values()}
    codes |= codes_derives
    res = lire_existant()
    res.setdefault('langues', {})
    # on retire ce que la page n'affiche plus (anciens codes, codes cites seulement dans des notes)
    tous_codes, tous_gen = codes_page()
    garder = tous_codes | {c for d in derives_de(tous_gen).values() for c in d.values()}
    res['fiches'] = {k: v for k, v in res['fiches'].items() if k in garder}
    res['nouvelles'] = {k: v for k, v in res['nouvelles'].items() if k in garder}
    res['langues'] = {k: v for k, v in res['langues'].items() if k in tous_gen}
    res['absents'] = [c for c in res.get('absents', []) if c in tous_codes or c in tous_gen]
    for c in codes:   # on recalcule ces codes, les autres sont gardes tels quels
        res['fiches'].pop(c, None); res['nouvelles'].pop(c, None)
    for g in generiques:
        res['langues'].pop(g, None)
    res['absents'] = [c for c in res.get('absents', []) if c not in codes and c not in generiques]
    racines = sorted({c[:9] for c in codes})
    print(len(codes), 'codes,', len(racines), 'recherches (environ', len(racines) * PAUSE // 60 + 1, 'min)')
    for r in racines:
        lignes = chercher(r)
        for c in sorted(x for x in codes if x[:9] == r):
            f = next((l for l in lignes if l['code'] == c), None)
            if not f:
                if c in codes_derives: print('  pas de dossier pour cette langue :', c)
                else: res['absents'].append(c); print('  absent :', c)
                continue
            res['fiches'][c] = {k: f[k] for k in ('id', 't', 'appro', 'cloture', 'pe', 'pp')}
            plus = [l for l in lignes if l['code'][:10] == c[:10] and l['code'][10:].isdigit() and c[10:].isdigit() and int(l['code'][10:]) > int(c[10:])]
            if plus:
                n = max(plus, key=lambda l: int(l['code'][10:]))
                res['nouvelles'][c] = {'code': n['code'], 'id': n['id'], 't': n['t'], 'appro': n['appro']}
                print('  NOUVELLE VERSION :', c, '->', n['code'], '(approuvee le', (n['appro'] or '?') + ')')
    for g, d in derives.items():
        trouves = {lg: c for lg, c in d.items() if c in res['fiches']}
        if trouves: res['langues'][g] = trouves
        else: res['absents'].append(g); print('  aucune langue trouvee :', g)
    res['langues'] = dict(sorted(res['langues'].items()))
    res['absents'] = sorted(set(res['absents']))
    res['date'] = datetime.date.today().strftime('%d/%m/%Y')
    res['fiches'] = dict(sorted(res['fiches'].items())); res['nouvelles'] = dict(sorted(res['nouvelles'].items()))
    entete = ('// Genere par Donnees/scripts/liens_cpeons.py le ' + res['date'] + '. Ne pas modifier a la main.\n'
              '// fiches : code -> fiche du dossier pedagogique sur cpeons.be (t = u : unite-enseignement, s : section).\n'
              '// nouvelles : version plus recente trouvee au CPEONS, a valider avant de mettre la cartographie a jour.\n'
              '// langues : dossier generique 73XX -> code reel par langue enseignee (01 neerlandais, 06 francais).\n')
    sortie.write_text(entete + 'window.CARTO_CPEONS = ' + json.dumps(res, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')
    print(len(res['fiches']), 'fiches,', len(res['nouvelles']), 'nouvelles versions,', len(res['absents']), 'absents ->', sortie)

if __name__ == '__main__':
    main()
