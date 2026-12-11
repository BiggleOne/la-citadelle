"""Prépare le fichier annuel à publier à partir des extraits GIPS."""
import argparse
import json
import os
import re
from collections import defaultdict
from pathlib import Path
from uuid import uuid4


CODES_4AESC = {"COMM": "com", "PDDE": "psy", "MSSSHA": "san", "MSOGE": "org", "ACEC": "art", "DLOS": "deo"}


def indexer(lignes, cle):
    index = {element[cle]: element for element in lignes}
    if len(index) != len(lignes):
        raise ValueError("Des identifiants se répètent dans la source.")
    return index


def par_champ(lignes, champ):
    groupes = defaultdict(list)
    for ligne in lignes:
        groupes[ligne[champ]].append(ligne)
    return groupes


def promotions(texte):
    """Codes de promotion lus dans le commentaire GIPS de l’organisation : « TB1 & AUXI4 » donne ["TB1", "AUXI4"].

    La saisie varie dans GIPS (« auxi 4 », « Educ BF », « LDS8 - 9 ») : majuscules, espaces retirés devant un chiffre
    ou devant BF et OLD. Un morceau qui ne ressemble pas à un code est ignoré. Un commentaire de plus de 20 caractères est du\n    texte libre (par exemple une note sur un remplacement, avec un prénom) : il n’est jamais repris.
    """
    if len((texte or "").strip()) > 20:
        return []
    codes = []
    for morceau in re.split(r"&|\+|,|/|;|\bET\b", (texte or "").upper()):
        code = re.sub(r"\s*-\s*", "-", " ".join(morceau.split()))
        code = re.sub(r" (?=\d|BF\b|OLD)", "", code)
        if re.fullmatch(r"[A-Z0-9][A-Z0-9 .-]{0,11}", code) and code not in codes:
            codes.append(code)
    return codes[:4]


def couvre_groupe(attribution, groupe):
    """Garde l’attribution si sa période croise celle du groupe. Une date absente ne limite pas."""
    debut, fin = attribution["debut"], attribution["fin"]
    return (not debut or not groupe["fin"] or debut <= groupe["fin"]) and (
        not fin or not groupe["debut"] or fin >= groupe["debut"])


def preparer(extrait, contacts, catalogue):
    annee = extrait["annee"]
    if extrait.get("format") != "ifc-gips/1" or contacts.get("format") != "ifce-contacts-gips/1" or catalogue.get("annee") != annee:
        raise ValueError("Utilisez les trois extraits de la même base annuelle.")
    contacts = indexer(contacts["enseignants"], "id")
    professeurs = indexer(extrait["enseignants"], "id")
    if contacts.keys() != professeurs.keys():
        raise ValueError("Les contacts et les attributions proviennent de deux extractions différentes.")
    for identifiant, personne in professeurs.items():
        contact = contacts[identifiant]
        if any(personne[cle].strip().casefold() != contact[cle].strip().casefold() for cle in ("prenom", "nom")):
            raise ValueError("Une fiche enseignant a changé entre les extraits.")
        personne["adresse"] = contact["adresse"]
    # Une fiche enseignant sans nom ni prénom sert de place vide dans GIPS : le cours n’a pas d’enseignant.
    vides = {i for i, p in professeurs.items() if not p["nom"].strip() and not p["prenom"].strip()}
    for identifiant in vides:
        del professeurs[identifiant]
    sections = {u["code"]: " / ".join(u["sections"]) for u in catalogue["ues"]}
    volumes = {(g["code"], c["code"].upper()): c for u in catalogue["ues"] for g in u["groupes"] for c in g["cours"]}
    cours = par_champ(extrait["cours"], "groupe")
    attributions = par_champ(extrait["attributions"], "cours")
    inscriptions = par_champ(extrait["inscriptions"], "groupe")
    groupes = []
    for g in extrait["groupes"]:
        enseignements = []
        classe = g["classe"]
        for c in cours[g["id"]]:
            code = c["code"].upper()
            periodes = volumes.get((g["id"], code), {})
            # Titulaires et remplaçants actifs sur la période du groupe peuvent tous encoder.
            actives = [a for a in attributions[c["id"]] if couvre_groupe(a, g) and a["enseignant"] not in vides]
            enseignants = sorted({a["enseignant"] for a in actives})
            titulaires = {a["enseignant"] for a in actives if not a["remplacement"]}
            remplacants = sorted({a["enseignant"] for a in actives if a["remplacement"]} - titulaires)
            enseignements.append({
                "id": CODES_4AESC.get(code, code) if classe == "4AESC" else code,
                "nom": c["intitule"] or code, "enseignants": enseignants, "remplacants": remplacants,
                "periodes": periodes.get("periodes"), "autonomie": periodes.get("autonomieAttribuee"),
            })
        groupes.append({
            "id": g["id"], "classe": classe, "titre": g["intitule"] or ("Groupe " + g["id"]),
            "section": sections.get(classe, ""), "dossier": g["codePedagogique"],
            "promotions": promotions(g.get("promotion", "")),
            "debut": g["debut"], "fin": g["fin"], "cours": enseignements,
            "inscrits": [
                {"id": i["etudiant"], "statut": i["statut"], "inscrit": i["inscrit"], "sorti": i["sorti"]}
                for i in inscriptions[g["id"]]
            ],
        })
    return {
        "format": "ifce-organisation/1", "annee": annee, "date": extrait["extraitLe"][:10],
        "enseignants": list(professeurs.values()), "etudiants": extrait["etudiants"], "groupes": groupes,
    }


def publier_actif(sortie, organisation, catalogue):
    revision = uuid4().hex
    paquet = {"revision": revision, "organisation": organisation, "catalogue": catalogue}
    temporaire = sortie.with_name(".actualisation-" + revision + ".tmp")
    with temporaire.open("x", encoding="utf-8") as fichier:
        fichier.write("window.IFCGipsActif = ")
        json.dump(paquet, fichier, ensure_ascii=True, separators=(",", ":"))
        fichier.write(";\n")
    # Décision de la direction du 24/11/2026 : l’extrait nominatif précédent n’est pas archivé.
    temporaire.replace(sortie)


def main():
    parser = argparse.ArgumentParser()
    for nom in ("extrait", "contacts", "catalogue", "sortie"):
        parser.add_argument(nom, type=Path)
    args = parser.parse_args()
    espace = Path(os.environ["LOCALAPPDATA"]).joinpath("IFC-Evaluations", "imports-gips").resolve()
    entrees = [args.extrait.resolve(), args.contacts.resolve()]
    if any(f.parent != espace or f.suffix.lower() != ".json" for f in entrees):
        raise ValueError("Les extraits GIPS de préparation doivent se trouver dans le dossier local imports-gips.")
    sortie = args.sortie.resolve()
    dossier_projet = (Path(__file__).resolve().parents[1] / "GIPS").resolve()
    est_actif = sortie == dossier_projet / "actif.js"
    if not est_actif and (sortie.parent not in {espace, dossier_projet} or sortie.suffix.lower() != ".json"):
        raise ValueError("Choisissez le dossier Donnees/GIPS du projet pour le fichier annuel.")
    texte = args.catalogue.read_text(encoding="utf-8-sig").strip()
    _, _, charge = texte.partition("=")
    catalogue = json.loads(charge.strip().removesuffix(";"))
    organisation = preparer(
        json.loads(entrees[0].read_text(encoding="utf-8")),
        json.loads(entrees[1].read_text(encoding="utf-8")), catalogue,
    )
    sortie.parent.mkdir(exist_ok=True)
    if est_actif:
        publier_actif(sortie, organisation, catalogue)
    else:
        with sortie.open("x", encoding="utf-8") as fichier:
            json.dump(organisation, fichier, ensure_ascii=False, separators=(",", ":"))
    print(f"{organisation['annee']} : {len(organisation['groupes'])} groupes, "
          f"{len(organisation['etudiants'])} étudiants, {len(organisation['enseignants'])} enseignants.")


if __name__ == "__main__":
    main()
