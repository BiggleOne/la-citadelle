"""Prépare les deux dossiers de mise en service (même index.html dans les deux) :
   _installation\\Prive\\   index.html + donnees.js (original : journal, mot de passe, disponibilités, notes)
   _installation\\Public\\  index.html + donnees.js (copie allégée, marquée « publique » : consultation seule)
Les raccourcis de test (/*TEST*/ … /*FIN-TEST*/) sont retirés et leur absence est vérifiée.
Aucun fichier n'est supprimé : d'anciens dossiers éventuels sont seulement signalés.
Option --sans-donnees : ne recopie que index.html (mise à jour de l'application sans toucher aux données).
"""
import json
import re
import sys
from pathlib import Path

RACINE = Path(__file__).parent.parent
SRC = RACINE / 'app'
DEST = RACINE / '_installation'


def copie_publique(texte):
    d = json.loads(re.match(r'window\.DONNEES = (.*);\s*$', texte, re.S)[1])
    d['changements'] = [j for j in d.get('journal', []) if not j.get('prive')][:60]  # « Derniers changements » de l'accueil
    for k in ('journal', 'parametres', 'suspens', 'origine'):
        d.pop(k, None)
    d['profs'] = [{'nom': p['nom']} for p in d['profs']]
    for s in d['seances']:
        s.pop('note', None)
    d['publique'] = True
    return 'window.DONNEES = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n'


def html_livrable():
    html = (SRC / 'index.html').read_text(encoding='utf-8')
    html, n = re.subn(r'/\*TEST\*/.*?/\*FIN-TEST\*/', '', html, flags=re.S)
    for motif in ('test-admin', 'test-ajout', '/*TEST*/'):
        if motif in html:
            sys.exit(f'ERREUR : « {motif} » est encore présent dans la version livrable.')
    print(f'{n} raccourci(s) de test retiré(s).')
    return html


def main():
    for ancien in ('Horaire', 'Horaire Admin'):
        if (DEST / ancien).exists():
            print(f'Note : ancien dossier « {DEST / ancien} » présent (non supprimé, à retirer manuellement si inutile).')
    html = html_livrable()
    prive, public = DEST / 'Prive', DEST / 'Public'
    for d in (prive, public):
        d.mkdir(parents=True, exist_ok=True)
        (d / 'index.html').write_text(html, encoding='utf-8')
    if '--sans-donnees' not in sys.argv:
        texte = (SRC / 'donnees.js').read_text(encoding='utf-8')
        (prive / 'donnees.js').write_text(texte, encoding='utf-8')
        (public / 'donnees.js').write_text(copie_publique(texte), encoding='utf-8')
    # étudiants : consultables par tout le staff (décision du 02/10), donc dans les deux dossiers
    if (SRC / 'etudiants.js').exists():
        for d in (prive, public):
            (d / 'etudiants.js').write_text((SRC / 'etudiants.js').read_text(encoding='utf-8'), encoding='utf-8')
    print('Prêt dans', DEST)
    for f in sorted(p for p in (prive, public) for p in p.iterdir()):
        print(' ', f.relative_to(DEST), f'{f.stat().st_size // 1024} Ko')


if __name__ == '__main__':
    main()
