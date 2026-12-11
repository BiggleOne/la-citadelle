"""Propose des rapprochements exacts et uniques entre l’adresse GIPS et Entra."""
import argparse
import csv
import json
import os
import re
from collections import defaultdict
from pathlib import Path
from unicodedata import normalize
from uuid import UUID


def chemin_prive(chemin):
    racine = Path(os.environ["LOCALAPPDATA"]).joinpath("IFC-Evaluations", "imports-gips").resolve()
    chemin = chemin.resolve()
    if chemin.parent != racine:
        raise ValueError("Placez la liste Microsoft et les fichiers GIPS dans le dossier local imports-gips.")
    return chemin


def entete(texte):
    return re.sub(r"[^a-z0-9]", "", normalize("NFKD", (texte or "").casefold()))


def adresse(texte):
    email = (texte or "").strip().casefold()
    return email if re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email) else ""


def lire_entra(source):
    if source.startswith("\ufeff"):
        source = source.lstrip("\ufeff")
    lignes = source.splitlines()
    # Le téléchargement Entra peut être précédé d’une ligne de version.
    lecteur = None
    for debut, ligne in enumerate(lignes[:12]):
        for delimiteur in (",", ";", "\t"):
            champs = next(csv.reader([ligne], delimiter=delimiteur))
            keys = {entete(k.split("[", 1)[0]): k for k in champs}
            upn = next((keys[k] for k in ("userprincipalname", "nomdutilisateurprincipal", "upn") if k in keys), None)
            oid = next((keys[k] for k in ("objectid", "iddelobjet", "idobjet", "id") if k in keys), None)
            if upn and oid:
                lecteur = csv.DictReader(lignes[debut:], delimiter=delimiteur)
                break
        if lecteur is not None:
            break
    if lecteur is None:
        raise ValueError("Le CSV doit contenir le nom d’utilisateur principal et l’ID de l’objet de chaque membre.")
    adresses = defaultdict(list)
    for row in lecteur:
        email = adresse(row.get(upn))
        if not email:
            continue
        type_user = (row.get(keys.get("usertype", "")) or "").strip().casefold()
        actif = (row.get(keys.get("accountenabled", "")) or "").strip().casefold()
        if type_user == "guest" or actif in {"false", "0", "no"}:
            continue
        try:
            identifiant = str(UUID((row.get(oid) or "").strip()))
        except ValueError:
            identifiant = ""
        # Conserver même une ligne incomplète pour signaler les correspondances ambiguës.
        adresses[email].append(identifiant)
    return adresses


def rapprocher(gips, microsoft):
    if gips.get("format") != "ifce-contacts-gips/1" or not isinstance(gips.get("enseignants"), list):
        raise ValueError("Fichier des contacts GIPS non reconnu.")
    liste = gips["enseignants"]
    ids_gips = [p["id"] for p in liste]
    if len(ids_gips) != len(set(ids_gips)):
        raise ValueError("Le fichier GIPS contient un identifiant en double.")
    occurrences = defaultdict(int)
    for p in liste:
        occurrences[adresse(p.get("adresse"))] += 1
    match, verifier = [], []
    for p in liste:
        mail = adresse(p.get("adresse"))
        trouve = microsoft.get(mail, [])
        base = {k:p.get(k, "") for k in ("id", "nom", "prenom")}
        if not mail:
            verifier.append(dict(base, motif="Adresse d’école à renseigner"))
        elif occurrences[mail] != 1 or len(trouve) > 1:
            verifier.append(dict(base, motif="Adresse partagée ou doublon"))
        elif len(trouve) != 1 or not trouve[0]:
            verifier.append(dict(base, motif="Aucun compte Entra correspondant"))
        else:
            match.append(dict(base, adresse=mail, oid=trouve[0]))
    oids = defaultdict(int)
    for p in match:
        oids[p["oid"]] += 1
    verifier.extend(dict(p, motif="Compte Entra proposé plusieurs fois") for p in match if oids[p["oid"]] > 1)
    return {"format": "ifce-rapprochement-entra/1", "propositions": [p for p in match if oids[p["oid"]]==1], "a_verifier": verifier}


def main():
    p = argparse.ArgumentParser()
    for nom in ("gips", "annuaire", "sortie"):
        p.add_argument(nom, type=Path)
    args = p.parse_args()
    entree, annuaire, sortie = map(chemin_prive, (args.gips, args.annuaire, args.sortie))
    if sortie.suffix.lower() != ".json":
        raise ValueError("La sortie doit être un nouveau fichier JSON.")
    brut = annuaire.read_bytes()
    texte = brut.decode("utf-16" if brut.startswith((b"\xff\xfe", b"\xfe\xff")) else "utf-8-sig")
    lot = rapprocher(json.loads(entree.read_text(encoding="utf-8")), lire_entra(texte))
    with sortie.open("x", encoding="utf-8") as file:
        json.dump(lot, file, ensure_ascii=False, indent=2)
    print(f"{len(lot['propositions'])} correspondances proposées, {len(lot['a_verifier'])} à vérifier.")
    print("Les propositions doivent être validées par la direction avant toute association.")


if __name__ == "__main__":
    main()
