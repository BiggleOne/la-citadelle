# Construit « Hub IFC.html » : une seule page qui réunit le contrôle de l'année, la dotation,
# la préparation de l'année et le suivi du projet, avec un menu et un tableau de bord.
# Les pages d'origine (dossier _pages) restent la source : après une modification de l'une d'elles, relancer
#   python _scripts\construire_hub.py
# Chaque page devient un module isolé : identifiants préfixés, styles limités au module, script dans sa propre portée.
import re
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
MODULES = [
    # (préfixe, fichier source, titre du module)
    ('ctrl', "App IFC.html", "Contrôle de l'année"),
    ('prep', "Préparation de l'année.html", "Préparation de l'année"),
]
SUIVI = "Suivi du projet.html"
PAGES = RACINE / '_pages'  # pages sources des modules
SORTIE = RACINE.parent / 'Hub IFC.html'  # à la racine du projet, à côté du dossier « Fichiers du hub »
DOSSIER = RACINE.name  # « Fichiers du hub »


def lire(nom):
    return (PAGES / nom).read_text(encoding='utf-8')


def bloc(html, debut, fin):
    i = html.index(debut) + len(debut)
    return html[i:html.index(fin, i)]


def scoper_css(css, P):
    """Limite chaque règle au module #mod-P et préfixe les identifiants. Supprime :root, *, body, html."""
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out, i, n = [], 0, len(css)
    while i < n:
        j = css.find('{', i)
        if j < 0:
            break
        sel = css[i:j].strip()
        if sel.startswith('@media'):
            prof, k = 1, j + 1
            while prof:
                prof += {'{': 1, '}': -1}.get(css[k], 0)
                k += 1
            out.append(sel + '{' + scoper_css(css[j + 1:k - 1], P) + '}')
            i = k
            continue
        k = css.index('}', j)
        corps = css[j + 1:k]
        i = k + 1
        sels = []
        for s in sel.split(','):
            s = s.strip()
            if not s or s.startswith(':root') or s in ('*', 'body', 'html', '[hidden]'):
                continue
            s = re.sub(r'#([A-Za-z][\w-]*)', lambda m: f'#{P}-{m.group(1)}', s)
            sels.append(f'#mod-{P} {s}')
        if sels:
            out.append(','.join(sels) + '{' + corps + '}')
    return '\n'.join(out)


def prefixer_ids(texte, P):
    # id="x" -> id="P-x" (sans toucher data-id="...")
    return re.sub(r'(?<![\w-])id="([^"$]+)"', lambda m: f'id="{P}-{m.group(1)}"', texte)


def module(P, fichier, titre):
    html = lire(fichier)
    css = bloc(html, '<style>', '</style>')
    corps = bloc(html, '<body>', '<script>')
    js = bloc(html, "<script>\n'use strict';", '</script>')
    # en-tête du module : titre, pas de champ nom (le hub le gère)
    corps = re.sub(r'<div class="brand">.*?</div>', f'<div class="brand">{titre}</div>', corps, count=1, flags=re.S)
    corps = corps.replace('<label class="hsel">Votre nom <input id="who" placeholder="Prénom"></label>', '<input id="who" type="hidden">')
    corps = prefixer_ids(corps, P)
    # script : $ et sélecteurs vers les identifiants préfixés
    js = js.replace('const $=id=>document.getElementById(id);', f"const $=id=>document.getElementById('{P}-'+id);")
    js = re.sub(r'(querySelector(?:All)?\(\s*[`\'"])([^`\'"]*)',
                lambda m: m.group(1) + re.sub(r'#([A-Za-z][\w-]*)', lambda k: f'#{P}-{k.group(1)}', m.group(2)), js)
    js = js.replace("document.querySelectorAll('.tab')", f"document.querySelectorAll('#mod-{P} .tab')")
    js = prefixer_ids(js, P)
    js = js.replace("if(S.tab!=='grille'||$('ov').classList.contains('on'))return;",
                    "if(S.tab!=='grille'||$('ov').classList.contains('on')||document.getElementById('mod-prep').hidden)return;")
    expo = {
        'ctrl': "HUBX.ctrl={S,setView,render,renderDot,chargerSource,calc,ventilerTout,sommes,partAnnee,STL,openDir};",
        'prep': "HUBX.prep={S,showTab,controles,compteLines,listAnnees,openDir,calcOrg};",
    }[P]
    js = "(()=>{'use strict';" + js + "\n" + expo + "\n})();"
    return f'<section class="mod" id="mod-{P}" hidden>{corps}</section>', scoper_css(css, P), js


def suivi():
    html = lire(SUIVI)
    css = bloc(html, '<style>', '</style>')
    corps = bloc(html, '<body>', '</body>')
    return f'<section class="mod" id="mod-suivi" hidden>{corps}</section>', scoper_css(css, 'suivi')


def construire(sortie=SORTIE, test=False):
    parts, styles, scripts = [], [], []
    for P, f, t in MODULES:
        h, c, j = module(P, f, t)
        parts.append(h); styles.append(c); scripts.append(j)
    h, c = suivi()
    parts.append(h); styles.append(c)
    gabarit = (RACINE / '_scripts' / 'hub_gabarit.html').read_text(encoding='utf-8')
    page = (gabarit.replace('__DOSSIER__', DOSSIER).replace('__TEST__', 'true' if test else 'false').replace('/*STYLES_MODULES*/', '\n'.join(styles))
                   .replace('<!--MODULES-->', '\n'.join(parts))
                   .replace('/*SCRIPTS_MODULES*/', '\n'.join(scripts)))
    if test:  # hub de test : mémoire du dossier séparée, titre et couleur distincts
        page = (page.replace("indexedDB.open('app-ifc',1)", "indexedDB.open('app-ifc-test',1)")
                    .replace("id:'app-ifc'", "id:'app-ifc-test'")
                    .replace('<title>Hub IFC</title>', '<title>Hub IFC (TEST)</title>'))
    try:
        sortie.write_text(page, encoding='utf-8')
    except PermissionError:
        raise SystemExit(f'{sortie.name} est ouvert ou verrouillé (Edge, éditeur). Fermez-le, puis relancez ce script.')
    print(f'{sortie} : {len(page)//1024} Ko')


if __name__ == '__main__':
    import sys
    # option : python construire_hub.py "<autre fichier de sortie>" (tests)
    construire(Path(sys.argv[1]) if len(sys.argv) > 1 else SORTIE)
