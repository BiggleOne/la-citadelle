"""Met à jour uniquement les deux pages HTML, après sauvegarde et contrôles."""
import hashlib
import sys
from datetime import datetime
from pathlib import Path
from shutil import copy2
from preparer_installation import html_livrable

root = Path(__file__).resolve().parent.parent
destination = Path(sys.argv[1]).resolve(strict=True)
expected = html_livrable()
pages = [destination / version / 'index.html' for version in ('Prive', 'Public')]
sources = [root / '_installation' / version / 'index.html' for version in ('Prive', 'Public')]
protected = [destination / version / name for version in ('Prive', 'Public') for name in ('donnees.js', 'etudiants.js')]
protected.append(destination / 'horaire.html')
digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
for source, page in zip(sources, pages):
    assert page.is_file(), f'Page absente : {page}'
    assert source.read_text(encoding='utf-8') == expected, 'Livrable différent du code validé'
before = {p: digest(p) for p in protected}
archive = root / '_archives' / ('avant-deploiement-' + datetime.now().strftime('%Y%m%d-%H%M%S'))
archive.mkdir()
for page in pages:
    backup = archive / (page.parent.name + '-index.html')
    copy2(page, backup)
    assert digest(page) == digest(backup), 'Sauvegarde non conforme'
for source, page in zip(sources, pages):
    copy2(source, page)
    assert digest(source) == digest(page), f'Copie non conforme : {page}'
    print(f'Page installée et vérifiée : {page}')
assert all(digest(p) == h for p, h in before.items()), 'Un fichier de données a changé pendant la mise à jour'
print('Données, étudiants et raccourci inchangés (SHA-256).')
print(f'Sauvegarde : {archive}')
