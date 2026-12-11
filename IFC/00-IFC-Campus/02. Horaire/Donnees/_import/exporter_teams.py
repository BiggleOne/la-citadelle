"""Produit une copie HTML autonome pour téléchargement depuis Teams."""
import re
from datetime import datetime
from pathlib import Path
from preparer_installation import copie_publique, html_livrable

racine = Path(__file__).resolve().parent.parent
maintenant = datetime.now()
html = html_livrable()
donnees = copie_publique((racine / 'app/donnees.js').read_text(encoding='utf-8'))
etudiants = (racine / 'app/etudiants.js').read_text(encoding='utf-8')
for nom, contenu in [('donnees.js', donnees), ('etudiants.js', etudiants)]:
    # Empêche une valeur importée de fermer la balise script HTML.
    contenu = re.sub(r'</script', r'<\\/script', contenu, flags=re.I)
    balise = f'<script src="{nom}"></script>'
    assert html.count(balise) == 1
    html = html.replace(balise, '<script>\n' + contenu + '\n</script>')
# Les polices de repli déjà définies permettent une ouverture hors connexion.
html = re.sub(r'<link[^>]+href="https://fonts\.googleapis\.com[^>]*>\s*', '', html)
ancien = 'Appuyez sur F5 pour voir les dernières modifications.'
assert ancien in html
html = html.replace(ancien, 'Copie de consultation exportée le ' + maintenant.strftime('%d/%m/%Y à %H:%M') + '. Pour une version plus récente, téléchargez le nouveau fichier dans Teams.')
html = html.replace('<title>Horaires IFC</title>', '<title>Horaires IFC - consultation Teams</title>')
assert not re.search(r'<script[^>]+src=', html)
destination = racine / '_exports' / 'Teams'
destination.mkdir(parents=True, exist_ok=True)
fichier = destination / ('Horaires-IFC-Consultation-' + maintenant.strftime('%Y-%m-%d-%H%M%S') + '.html')
fichier.write_text(html, encoding='utf-8')
print(fichier)
print(f'{fichier.stat().st_size / 1024:.0f} Ko')
