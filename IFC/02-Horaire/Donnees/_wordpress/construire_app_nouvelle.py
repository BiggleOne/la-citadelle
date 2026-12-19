"""Construit les pages du site dans la NOUVELLE DA, à côté des pages actuelles (qui ne changent pas) :
   _wordpress\\horaires-ifc\\app\\nouvelle.html          profs : connexion Microsoft, puis horaires sans absences ni élèves
   _wordpress\\horaires-ifc\\app\\nouvelle-public.html   élèves et public : sans connexion, sections seulement, aucun nom de prof

Source : _installation\\nouvelle-da\\index.html (la version installée sur T:, sans simulation).
Les données ne viennent plus de donnees.js / etudiants.js mais de l'extension (mêmes adresses et mêmes règles de tri
que les pages actuelles). Même dossier que les pages actuelles : la connexion Microsoft revient sur app\\redirection.html,
l'adresse déjà déclarée chez Microsoft, rien à changer dans Entra.
Affichage dans WordPress : [horaires_ifc da="nouvelle"] et [horaires_ifc_public da="nouvelle"] (à essayer sur une page
brouillon), les codes courts sans da="nouvelle" restent sur les pages actuelles.
À relancer après chaque nouvelle version installée : python _wordpress\\construire_app_nouvelle.py
"""
import sys
from pathlib import Path

RACINE = Path(__file__).parent.parent
SOURCE = RACINE / '_installation' / 'nouvelle-da' / 'index.html'
DEST = Path(__file__).parent / 'horaires-ifc' / 'app'
sys.path.insert(0, str(Path(__file__).parent))
from construire_app import CHARGEUR, CHARGEUR_PUBLIC  # noqa: E402  même connexion et même lecture que les pages actuelles

# porte d'entrée aux couleurs de la nouvelle DA (les variables --fond, --encre... sont celles de la page)
STYLE_PORTE = """<style>
#hifc-porte{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;background:var(--fond,#F2F0EA);color:var(--encre,#0E0E0E);font:15px/1.5 "Bricolage Grotesque",system-ui,sans-serif}
#hifc-porte .boite{background:var(--surface,#FFFFFF);border:1.5px solid var(--encre,#0E0E0E);border-radius:12px;padding:32px 36px;max-width:420px;width:100%}
#hifc-porte h1{font:800 32px/1.1 "Bricolage Grotesque",system-ui,sans-serif;letter-spacing:-.02em;margin:0 0 8px}
#hifc-porte p{margin:0 0 22px;color:var(--gris,#5B564C)}
#hifc-porte button{font:600 15px "Bricolage Grotesque",system-ui,sans-serif;background:var(--encre,#0E0E0E);color:var(--surface,#FFFFFF);border:0;border-radius:999px;padding:12px 18px;cursor:pointer;width:100%}
#hifc-porte button.clair{background:transparent;color:var(--encre,#0E0E0E);border:1.5px solid var(--encre,#0E0E0E);margin-top:10px}
#hifc-porte .msg{font-size:14px;color:#C4291D;margin-top:14px;min-height:1em}
#hifc-porte>p{margin:0;color:var(--gris,#5B564C)}
</style>"""

PORTE = """<div id="hifc-porte"><div class="boite">
  <h1>Horaires IFC</h1>
  <p id="hifc-texte">Accès réservé au personnel de l’IFC.</p>
  <button id="hifc-connexion" hidden>Se connecter avec Microsoft</button>
  <button id="hifc-autre" class="clair" hidden>Changer de compte</button>
  <div class="msg" id="hifc-msg"></div>
</div></div>"""

PORTE_PUBLIC = '<div id="hifc-porte"><p id="hifc-texte">Chargement des horaires…</p></div>'


def assembler(html, porte, chargeur):
    ancien = '<script src="donnees.js"></script>\n<script src="etudiants.js"></script>\n<script>'
    if html.count(ancien) != 1:
        sys.exit('ERREUR : chargement de donnees.js / etudiants.js introuvable (structure changée ?).')
    html = html.replace(ancien, porte + '\n' + chargeur + '\n<script type="text/plain" id="hifc-app">')
    if html.count('</head>') != 1:
        sys.exit('ERREUR : </head> introuvable.')
    html = html.replace('</head>', STYLE_PORTE + '\n</head>')
    for interdit in ('src="donnees.js"', 'src="etudiants.js"', 'MAQUETTE', 'ixDossierMemoire', 'Simulation uniquement'):
        if interdit in html:
            sys.exit(f'ERREUR : « {interdit} » encore présent.')
    return html


def construire():
    if not SOURCE.is_file():
        sys.exit(f'ERREUR : {SOURCE} introuvable (construire d’abord la version réelle).')
    brut = SOURCE.read_text(encoding='utf-8')
    crlf = '\r\n' in brut
    html = brut.replace('\r\n', '\n')
    statut_absence = "if(!aa.length)return s.absent?{label:'Prof absent',cancel:true}:null;"
    if html.count(statut_absence) != 1:
        sys.exit("ERREUR : statut d'absence introuvable ou ambigu.")
    html_public = html.replace(statut_absence, statut_absence.replace('Prof absent', 'Pas cours'))
    sortie = {'nouvelle.html': assembler(html, PORTE, CHARGEUR), 'nouvelle-public.html': assembler(html_public, PORTE_PUBLIC, CHARGEUR_PUBLIC)}
    if not (DEST / 'msal-browser.min.js').exists() or not (DEST / 'redirection.html').exists():
        sys.exit('ERREUR : msal-browser.min.js ou redirection.html manquant dans ' + str(DEST))
    for nom, texte in sortie.items():
        (DEST / nom).write_text(texte.replace('\n', '\r\n') if crlf else texte, encoding='utf-8', newline='')
    print('Prêt :', DEST.relative_to(RACINE))
    for nom in sortie:
        print(f'  {nom}  {(DEST / nom).stat().st_size // 1024} Ko')


if __name__ == '__main__':
    construire()
