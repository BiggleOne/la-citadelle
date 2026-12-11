"""Prépare, depuis un extrait annuel local, le lot minimal du groupe IFC pilote."""
import argparse
import json
import os
from datetime import date
from pathlib import Path

CODES = {
    "COMM": "com", "PDDE": "psy", "MSSSHA": "san",
    "MSOGE": "org", "ACEC": "art", "DLOS": "deo",
}
ANNEE = "2026-2027"
GROUPE = "024AESCA"
CLASSE = "4AESC"


def verifier(condition, message):
    if not condition:
        raise ValueError(message)


def indexer(lignes, cle):
    result = {r[cle]: r for r in lignes}
    verifier(len(result) == len(lignes) and "" not in result, "Clé vide ou doublon dans l’extrait.")
    return result


def preparer(extrait, jour):
    verifier(extrait.get("format") == "ifc-gips/1" and extrait.get("annee") == ANNEE,
             "L’extrait doit être celui de l’année 2026–2027.")
    groupes = indexer(extrait["groupes"], "id")
    verifier(groupes.get(GROUPE, {}).get("classe") == CLASSE, "Groupe ou classe du pilote absent.")
    inscriptions = [i for i in extrait["inscriptions"] if i["groupe"] == GROUPE]
    candidats = []
    for i in inscriptions:
        inscription = date.fromisoformat(i["inscrit"]) if i["inscrit"] else None
        sortie = date.fromisoformat(i["sorti"]) if i["sorti"] else None
        verifier(inscription is not None, "Une date d’inscription est manquante.")
        verifier(sortie is None or sortie >= inscription, "Une date de sortie est incohérente.")
        if inscription <= jour and (sortie is None or sortie > jour):
            candidats.append(i)
    indexer(candidats, "etudiant")
    verifier(bool(candidats), "Aucune inscription candidate selon les dates.")
    etudiants = indexer(extrait["etudiants"], "id")
    enseignants = indexer(extrait["enseignants"], "id")
    cours = [c for c in extrait["cours"] if c["groupe"] == GROUPE]
    verifier(len(cours) == len(CODES) and {c["code"].upper() for c in cours} == set(CODES),
             "Les six cours GIPS du pilote ne correspondent pas au référentiel.")
    personnes = []
    for i in candidats:
        e = etudiants.get(i["etudiant"])
        verifier(e is not None, "Une fiche étudiant manque.")
        personnes.append({"id": e["id"], "nom": e["nom"], "prenom": e["prenom"], "statut": i["statut"]})
    attributions = {}
    for c in cours:
        lignes = [a for a in extrait["attributions"] if a["cours"] == c["id"]]
        verifier(all(a["debut"] and a["fin"] for a in lignes), "Une attribution n’a pas de période complète.")
        courantes = [a for a in lignes if date.fromisoformat(a["debut"]) <= jour <= date.fromisoformat(a["fin"])]
        verifier(len(courantes) == 1, "Une attribution manque ou plusieurs attributions couvrent la même date.")
        a = courantes[0]
        verifier(not a["remplacement"], "Une attribution de remplacement doit être confirmée.")
        p = enseignants.get(a["enseignant"])
        verifier(p is not None, "Une fiche enseignant manque.")
        attributions[CODES[c["code"].upper()]] = {"id": p["id"], "nom": p["nom"], "prenom": p["prenom"]}
    verifier(len({p["id"] for p in attributions.values()}) == len(CODES),
             "Le pilote attend six enseignants distincts. Vérifier les attributions.")
    return {
        "format": "ifc-gips-pilote/1", "annee": ANNEE, "classe": CLASSE, "groupe": GROUPE,
        "date_reference": jour.isoformat(), "etudiants": personnes, "enseignants": attributions,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("extrait", type=Path)
    parser.add_argument("jour", type=date.fromisoformat)
    parser.add_argument("sortie", type=Path)
    args = parser.parse_args()
    espace = (Path(os.environ["LOCALAPPDATA"]) / "IFC-Evaluations/imports-gips").resolve()
    entree = args.extrait.resolve()
    sortie = args.sortie.resolve()
    verifier(entree.parent == espace and sortie.parent == espace and sortie.suffix == ".json",
             "Utiliser le dossier local Windows IFC-Evaluations/imports-gips pour les deux fichiers.")
    lot = preparer(json.loads(entree.read_text(encoding="utf-8")), args.jour)
    with sortie.open("x", encoding="utf-8") as f:
        json.dump(lot, f, ensure_ascii=False, separators=(",", ":"))
    print(f"Groupe {GROUPE} : {len(lot['etudiants'])} dossiers candidats et {len(lot['enseignants'])} enseignants.")
    print("Le statut administratif reste présenté à la direction pour validation avant reprise.")


if __name__ == "__main__":
    main()
