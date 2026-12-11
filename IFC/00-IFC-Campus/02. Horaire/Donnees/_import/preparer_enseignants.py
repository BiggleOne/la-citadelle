"""Prépare la version « enseignants » des données, destinée à l'extension WordPress Horaires IFC :
   _exports\\wordpress\\donnees-enseignants.json

Base : la même copie allégée que le dossier Public (préparer_installation.copie_publique),
puis on retire en plus ce qui n'a rien à faire sur un site internet, même réservé :
   - étudiants : jamais (ils ne sont de toute façon pas dans donnees.js) ;
   - absences des profs : jamais (décision du 12/10/2026), ni dans les données ni dans les derniers changements.
Le résultat est vérifié par une liste blanche : toute clé inattendue arrête le script.
Lecture seule de app\\donnees.js : rien n'est modifié dans app\\.
"""
import json
import re
import sys
from pathlib import Path

from preparer_installation import copie_publique

RACINE = Path(__file__).parent.parent
SRC = RACINE / 'app' / 'donnees.js'
DEST = RACINE / '_exports' / 'wordpress' / 'donnees-enseignants.json'
DEST_PUBLIC = RACINE / '_exports' / 'wordpress' / 'donnees-public.json'

# mêmes listes que dans l'extension (horaires-ifc.php) : à garder identiques
CLES_AUTORISEES = {'version', 'annee', 'maj', 'sections', 'ues', 'profs', 'locaux', 'conges',
                   'seances', 'absences', 'changements', 'publique'}
CLES_PROF = {'nom'}


def version_enseignants(texte):
    d = json.loads(re.match(r'window\.DONNEES = (.*);\s*$', copie_publique(texte), re.S)[1])
    d['absences'] = []
    d['changements'] = []   # ni « Derniers changements » pour les profs (14/10/2026)
    d['enseignants'] = True
    return d


# version publique (page « Horaires des sections », sans connexion) : liste blanche, aucun nom de prof.
# Même règle que hifc_version_publique() dans horaires-ifc.php : à garder identiques.
# « objet » exclu : pour les 2e sessions il contient souvent le nom du prof (colonne Prof de l'Excel)
PUB_SEANCE = ('id', 'date', 'debut', 'fin', 'ue', 'sections', 'local', 'type', 'code', 'statut', 'groupe')
PUB_UE = ('id', 'section', 'code', 'nom', 'libelle', 'periodes')


# « absent » (01/12/2026) : vrai quand aucun prof n'est disponible, sans nom ni motif ; seul True est gardé
def version_publique(d):
    return {
        'version': d.get('version'), 'annee': d.get('annee'), 'maj': d.get('maj'),
        'sections': d.get('sections', []), 'conges': d.get('conges', []),
        'locaux': [{k: L.get(k) for k in ('id', 'info', 'cap')} for L in d.get('locaux', [])],
        'ues': [{**{k: u.get(k) for k in PUB_UE}, 'profs': []} for u in d.get('ues', [])],
        'seances': [{**{k: s.get(k) for k in PUB_SEANCE}, 'profs': [], 'adesigner': False, **({'absent': True} if s.get('absent') is True else {})}
                    for s in d.get('seances', [])],
        'profs': [], 'changements': [], 'absences': [], 'publique': True, 'site': True,
    }


def noms_trouves(pub, profs):
    """Noms de famille des profs retrouvés dans la version publique (doit être vide)."""
    brut = json.dumps(pub, ensure_ascii=False).upper()
    noms = {p['nom'].split()[0].upper().strip('.') for p in profs if p.get('nom') and p['nom'].split()[0].upper() not in ('XXX',)}
    return sorted(n for n in noms if len(n) > 2 and re.search(r'(?<![A-ZÀ-Ü])' + re.escape(n) + r'(?![A-ZÀ-Ü])', brut))


def verifier(d):
    erreurs = []
    inconnues = set(d) - CLES_AUTORISEES - {'enseignants'}
    if inconnues:
        erreurs.append(f'clés non prévues : {", ".join(sorted(inconnues))}')
    for p in d.get('profs', []):
        if set(p) - CLES_PROF:
            erreurs.append(f'prof {p.get("nom")} : champs en trop {sorted(set(p) - CLES_PROF)}')
            break
    if d.get('absences') or any(str(c.get('quoi', '')).startswith('Absence') for c in d.get('changements', [])):
        erreurs.append('des absences sont présentes')
    if any('note' in s for s in d.get('seances', [])):
        erreurs.append('des séances contiennent encore une note')
    brut = json.dumps(d, ensure_ascii=False)
    if re.search(r'\b\d{2}\.\d{2}\.\d{2}-\d{3}\.\d{2}\b', brut):
        erreurs.append('un numéro national semble présent')
    return erreurs


def main():
    d = version_enseignants(SRC.read_text(encoding='utf-8'))
    erreurs = verifier(d)
    if erreurs:
        sys.exit('ERREUR, rien n\'est écrit :\n  ' + '\n  '.join(erreurs))
    DEST.parent.mkdir(parents=True, exist_ok=True)
    DEST.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'Prêt : {DEST.relative_to(RACINE)} ({DEST.stat().st_size // 1024} Ko)')
    pub = version_publique(d)
    trouves = noms_trouves(pub, d['profs'])
    if trouves:
        sys.exit('ERREUR : noms de profs dans la version publique : ' + ', '.join(trouves))
    DEST_PUBLIC.write_text(json.dumps(pub, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'Prêt : {DEST_PUBLIC.relative_to(RACINE)} ({DEST_PUBLIC.stat().st_size // 1024} Ko, aucun nom de prof)')
    print(f'  {len(d["sections"])} sections, {len(d["profs"])} profs, {len(d["seances"])} séances, '
          f'{len(d["absences"])} absence(s), {len(d["changements"])} changements')


if __name__ == '__main__':
    main()
