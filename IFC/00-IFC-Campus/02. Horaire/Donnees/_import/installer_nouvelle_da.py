"""Installe la nouvelle DA sur T: (ou sur une copie pour l'essai) : remplace UNIQUEMENT Prive\\index.html et
Public\\index.html. donnees.js, etudiants.js, sauvegardes et horaire.html ne sont jamais touchés (contrôle SHA-256).

  python _import/installer_nouvelle_da.py "<dossier 02. Horaire>"            installer
  python _import/installer_nouvelle_da.py "<dossier 02. Horaire>" --retour <dossier d'archive>   revenir en arrière

Avant de copier :
- la version réelle est reconstruite depuis app-nouvelle/index.html (node _import/construire-version-reelle.cjs) et doit
  être identique au livrable _installation/nouvelle-da/index.html (le code testé) ;
- les contrôles du fichier (_tests/controles-fichier.cjs) doivent passer ;
- les deux pages en service sont archivées dans _archives/AAAA-MM-JJ_installation-nouvelle-DA[-n]/ avec un LISEZ-MOI.
"""
import hashlib
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from shutil import copy2

# absolute() et non resolve() : resolve() change T: en \\xlsvfil01..., où Node 26 ne charge plus les require() voisins (01/12/2026)
RACINE = Path(__file__).absolute().parent.parent
LIVRABLE = RACINE / '_installation' / 'nouvelle-da' / 'index.html'
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()


def arreter(msg):
    sys.exit('ARRÊT : ' + msg + '\nRien n’a été copié.')


def verifier_destination(dest):
    for v in ('Prive', 'Public'):
        for n in ('index.html', 'donnees.js'):
            if not (dest / v / n).is_file():
                arreter(f'{dest / v / n} introuvable')
    if '"publique":true' in (dest / 'Prive' / 'donnees.js').read_text(encoding='utf-8'):
        arreter('Prive\\donnees.js est marqué « publique » : dossiers inversés ?')
    if '"publique":true' not in (dest / 'Public' / 'donnees.js').read_text(encoding='utf-8'):
        arreter('Public\\donnees.js n’est pas la copie publique : dossiers inversés ?')


def proteges(dest):
    fichiers = [dest / 'horaire.html'] if (dest / 'horaire.html').exists() else []
    for v in ('Prive', 'Public'):
        fichiers += [p for p in (dest / v).rglob('*') if p.is_file() and p != dest / v / 'index.html']
    return {p: sha(p) for p in fichiers}


def dossier_archive(dest):
    # essai sur une copie dans l'atelier : l'archive reste dans la copie, pas dans les archives du projet
    # sur T:, l'atelier est dans 02. Horaire\Donnees : les archives vont dans 02. Horaire\_archives (à côté de Prive et Public)
    commun = RACINE.parent / '_archives' if (RACINE.parent / 'Prive').is_dir() else RACINE / '_archives'
    lieu = dest / '_archives-essai' if RACINE in dest.parents else commun
    base = lieu / (datetime.now().strftime('%Y-%m-%d') + '_installation-nouvelle-DA')
    a, k = base, 2
    while a.exists():
        a, k = Path(f'{base}-{k}'), k + 1
    a.mkdir(parents=True)
    return a


def installer(dest):
    verifier_destination(dest)
    # 1. le livrable est bien le code testé, reconstruit à l'instant depuis la source
    tmp = RACINE / 'output' / 'version-reelle' / 'controle-installation.html'
    r = subprocess.run(['node', str(RACINE / '_import' / 'construire-version-reelle.cjs'), str(RACINE / 'app-nouvelle' / 'index.html'), str(tmp)], capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        arreter('construction de la version réelle impossible :\n' + r.stderr)
    if not LIVRABLE.is_file() or sha(tmp) != sha(LIVRABLE):
        arreter('le livrable _installation/nouvelle-da/index.html ne correspond pas à app-nouvelle/index.html (refaire les tests, puis le livrable)')
    tmp.unlink()
    r = subprocess.run(['node', str(RACINE / '_tests' / 'controles-fichier.cjs'), str(RACINE / 'app-nouvelle' / 'index.html')], capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        arreter('contrôles du fichier en échec :\n' + r.stdout)
    texte = LIVRABLE.read_text(encoding='utf-8')
    for motif in ('MAQUETTE', 'ixDossierMemoire', 'Simulation uniquement', 'horaires-ifc-preview', 'horaires-index-frise'):
        if motif in texte:
            arreter(f'« {motif} » (simulation de la preview) présent dans le livrable')
    # 2. archive des pages en service
    avant = proteges(dest)
    archive = dossier_archive(dest)
    pages = [dest / v / 'index.html' for v in ('Prive', 'Public')]
    for p in pages:
        copie = archive / f'{p.parent.name}-index.html'
        copy2(p, copie)
        if sha(copie) != sha(p):
            arreter(f'archive non conforme : {copie}')
    (archive / 'LISEZ-MOI.md').write_text(
        f'# Installation de la nouvelle DA ({datetime.now():%d/%m/%Y %H:%M})\n\n'
        f'- `Prive-index.html` et `Public-index.html` : les pages en service dans `{dest}` juste avant le remplacement (ancienne DA).\n'
        f'- Remplacées par `_installation/nouvelle-da/index.html` (nouvelle DA, version réelle), le même fichier dans Prive et Public.\n'
        f'- Données (donnees.js, etudiants.js, sauvegardes) et horaire.html non touchés.\n\n'
        f'Revenir en arrière :\n\n    python _import/installer_nouvelle_da.py "{dest}" --retour "{archive}"\n', encoding='utf-8')
    # 3. copie et vérification
    for p in pages:
        copy2(LIVRABLE, p)
        if sha(p) != sha(LIVRABLE):
            arreter(f'copie non conforme : {p} (l’archive est dans {archive})')
        print(f'Page installée et vérifiée : {p}')
    if proteges(dest) != avant:
        sys.exit(f'ATTENTION : un fichier de données a changé pendant l’installation. Archive : {archive}')
    print(f'Données, étudiants, sauvegardes et raccourci inchangés ({len(avant)} fichiers, SHA-256).')
    print(f'Archive des anciennes pages : {archive}')


def retour(dest, archive):
    archive = Path(archive).resolve(strict=True)
    sources = {v: archive / f'{v}-index.html' for v in ('Prive', 'Public')}
    for s in sources.values():
        if not s.is_file():
            arreter(f'{s} introuvable')
    avant = proteges(dest)
    for v, s in sources.items():
        copy2(s, dest / v / 'index.html')
        if sha(dest / v / 'index.html') != sha(s):
            arreter(f'retour non conforme : {dest / v / "index.html"}')
        print(f'Ancienne page remise : {dest / v / "index.html"}')
    if proteges(dest) != avant:
        sys.exit('ATTENTION : un fichier de données a changé pendant le retour.')
    print('Données inchangées (SHA-256).')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    dest = Path(sys.argv[1]).resolve(strict=True)
    if '--retour' in sys.argv:
        retour(dest, sys.argv[sys.argv.index('--retour') + 1])
    else:
        installer(dest)
