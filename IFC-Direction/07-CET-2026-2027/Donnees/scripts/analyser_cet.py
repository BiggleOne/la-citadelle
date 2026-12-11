# -*- coding: utf-8 -*-
"""Proposition des CET 2026-2027 : croise GIPS, l'Horaire et la proposition du secrétariat.

Lecture seule de toutes les sources. Seuls fichiers écrits :
  - ../data/analyse_cet.json, ../data/excel_cet.json  (résultats intermédiaires)
  - ../../CET 2026-2027.html                          (le livrable)

Lancer (après extraire_gips_cet.ps1) :  python analyser_cet.py
"""
import collections
import datetime as dt
import html
import json
import os
import re
import xml.etree.ElementTree as ET
import zipfile
from urllib.parse import quote

ICI = os.path.dirname(os.path.abspath(__file__))
PROJET = os.path.normpath(os.path.join(ICI, "..", ".."))
DATA = os.path.join(PROJET, "Donnees", "data")
IP_ECOLES = os.path.normpath(os.path.join(PROJET, "..", ".."))
HORAIRE = os.path.join(IP_ECOLES, "Ecole_IFC", "02. Horaire", "Prive", "donnees.js")
EXCEL = os.path.normpath(os.path.join(PROJET, "..", "Horaire CET 2026-2027.xlsx"))
GIPS = os.path.join(DATA, "gips_cet.json")
SORTIE = os.path.join(PROJET, "CET 2026-2027.html")

FENETRE = 5  # jours ouvrables après la 2e session (choix du Directeur, 03/12/2026)
ECART_SUIVI = 5  # un CET de suivi doit être à 5 jours ouvrables au moins d'un CET d'UE de la section

# Ordre d'affichage demandé par le Directeur (03/12/2026)
SECTIONS_QUALIF = ["AUXI 4", "AUXI BF", "Educ 1A", "Educ BF", "Educ 2", "TBJ1A", "TBJ2", "CESI",
                   "CESS 1 & 2", "CESS 1 Soir", "Neerl CESS UE2"]
EXCEL_SECTION = {"AUXI BF": "AUXI BF", "AUXI 4": "AUXI 4", "Educ. 1 BF": "Educ BF", "Educ. 1 Gr A": "Educ 1A",
                 "Educ. 2": "Educ 2", "CESS 1": "CESS 1 & 2", "CESS 2": "CESS 1 & 2", "CESS Soir": "CESS 1 Soir",
                 "CESS": "Neerl CESS UE2", "TbJ 1A": "TBJ1A", "TbJ 2": "TBJ2"}
EXCLUS = {"4CALF": "Aide à la réussite", "4GOE": "Orientation / guidance", "4GO2": "Orientation / guidance"}
ALIAS_EDUC = {"C1": "4EAC1", "C2": "4EAC2", "C3": "4EAC3", "M1": "4EAM1", "M2": "4EAM2", "M3": "4EAM3", "DM": "4EDDM"}
ALIAS_AUXI = {"BM": "4AESC", "AT": "4AEAT", "AM": "4AEDC", "TL": "4AETL", "DM": "4AEDM", "DM12": "4AEDM",
              "DEONTO": "4AEDP", "DÉONTO": "4AEDP"}
ALIAS_AUTRES = {"4CDA": "4ICDA"}
MOIS = {"janvier": 1, "février": 2, "fevrier": 2, "mars": 3, "avril": 4, "mai": 5, "juin": 6, "juillet": 7,
        "août": 8, "aout": 8, "septembre": 9, "octobre": 10, "novembre": 11, "décembre": 12, "decembre": 12}
JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]
NOMS_MOIS = ["", "janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre",
             "octobre", "novembre", "décembre"]


# ------------------------------------------------------------------ outils
def D(s):
    return dt.date.fromisoformat(s[:10]) if s else None


def fr(d, jour=True):
    if not d:
        return ""
    t = f"{d.day:02d}/{d.month:02d}/{d.year}"
    return f"{JOURS[d.weekday()][:3]}. {t}" if jour else t


def fr_long(d):
    return f"{JOURS[d.weekday()]} {d.day} {NOMS_MOIS[d.month]} {d.year}"


def e(s):
    return html.escape(str(s if s is not None else ""))


def lire_js(p):
    s = open(p, encoding="utf-8-sig").read()
    return json.loads(s[s.index("{"):s.rindex("}") + 1])


def norm_code(c):
    m = re.match(r"^\s*([0-9A-Za-z]+)[\s-]+(\d+)[\s-]*([A-Za-z])\s*$", c or "")
    return f"{m.group(1).upper()}-{m.group(2)}-{m.group(3).upper()}" if m else None


def classe(code):
    return code.split("-")[0]


def gips_id(code):
    cl, n, l = code.split("-")
    return f"0{n}{cl}{l}"


def moment(debut):
    h = int(debut[:2]) * 60 + int(debut[3:5])
    return "matin" if h < 12 * 60 + 45 else ("après-midi" if h < 17 * 60 + 30 else "soir")


# ------------------------------------------------------------------ sources
h = lire_js(HORAIRE)
g = json.load(open(GIPS, encoding="utf-8"))

conges = set()
for c in h["conges"]:
    d = D(c["du"])
    while d <= D(c["au"]):
        conges.add(d)
        d += dt.timedelta(days=1)
nom_conge = {}
for c in h["conges"]:
    d = D(c["du"])
    while d <= D(c["au"]):
        nom_conge[d] = c["label"]
        d += dt.timedelta(days=1)


def ouvrable(d):
    return d.weekday() < 5 and d not in conges


def apres(d, n):
    out, x = [], d
    while len(out) < n:
        x += dt.timedelta(days=1)
        if ouvrable(x):
            out.append(x)
    return out


def ecart_ouvrable(a, b):
    """Nombre de jours ouvrables entre a et b (signe : b après a = positif)."""
    if a == b:
        return 0
    s = 1 if b > a else -1
    n, x = 0, a
    while x != b:
        x += dt.timedelta(days=s)
        if ouvrable(x):
            n += 1
    return n * s


# Absences des profs (Horaire)
absences = collections.defaultdict(list)
for a in h.get("absences", []):
    absences[a["prof"]].append((D(a["du"]), D(a["au"])))


def absent(prof, d):
    return any(x <= d <= y for x, y in absences.get(prof, []))


# Présence des profs et des sections par jour (Horaire)
presence = collections.defaultdict(lambda: collections.defaultdict(list))  # date -> prof -> [(debut, fin, section)]
section_jour = collections.defaultdict(lambda: collections.defaultdict(list))  # section -> date -> [(debut, fin, type)]
for s in h["seances"]:
    d = D(s["date"])
    for sec in s["sections"]:
        section_jour[sec][d].append((s["debut"], s["fin"], s["type"]))
    if s["type"] == "stage":
        continue
    for p in s["profs"] or []:
        if p:
            presence[d][p].append((s["debut"], s["fin"], s["sections"][0]))

# GIPS
gid = {x["id"]: x for x in g["groupes"]}
org = {o["formOrg"]: (o["commentaire"] or "").strip() for o in g["organisations"]}
gclasses = {c["id"]: c for c in g["classes"]}
gcours = {c["id"]: c["libelle"] for c in g["cours"]}
gprofs = {p["id"]: f"{(p['nom'] or '').strip()} {(p['prenom'] or '').split(',')[0].strip()}".strip() for p in g["profs"]}
ginscrits = {x["groupe"]: x["n"] for x in g["inscrits"]}
attrib = collections.defaultdict(list)
for a in g["attributions"]:
    attrib[a["ocgc"]].append(a)
cours_groupe = collections.defaultdict(list)
for c in g["coursOrganises"]:
    profs = []
    for a in attrib.get(c["id"], []):
        n = gprofs.get(a["prof"], a["prof"])
        if n and n not in profs:
            profs.append(n)
    cours_groupe[c["groupe"]].append({"cours": gcours.get(c["cours"], c["cours"]), "periodes": c["periodes"], "profs": profs})


# ------------------------------------------------------------------ UE de l'Horaire
ordre_sections = [s["id"] for s in h["sections"]]
ues = collections.OrderedDict()
cours_vers_ue = {}
ues_exclues = []
for c in h["ues"]:
    code = norm_code(c["code"])
    if not code:
        ues_exclues.append((c["section"], c["code"], c["nom"], "sans code UE"))
        continue
    if classe(code) in EXCLUS:
        ues_exclues.append((c["section"], code, c["nom"], EXCLUS[classe(code)]))
        continue
    k = (c["section"], code)
    u = ues.setdefault(k, {"section": c["section"], "code": code, "code_brut": c["code"], "cours": [], "seances": [],
                           "s2": [], "notes": []})
    u["cours"].append(c)
    cours_vers_ue[c["id"]] = k

for s in h["seances"]:
    if s["type"] == "2e session":
        continue
    k = cours_vers_ue.get(s["ue"])
    if k:
        ues[k]["seances"].append(s)

for k, u in ues.items():
    code = u["code"]
    gg = gid.get(gips_id(code))
    u["gips"] = gg
    cl = gclasses.get(classe(code), {})
    u["titre"] = (cl.get("libelle") or u["cours"][0]["nom"] or "").replace("\r\n", " ").replace("\n", " ").strip()
    u["officiel"] = cl.get("codeOfficiel")
    u["gips_cours"] = cours_groupe.get(gips_id(code), []) if gg else []
    u["inscrits"] = ginscrits.get(gips_id(code)) if gg else None
    u["promotion"] = org.get(gg["formOrg"]) if gg else None
    titre = u["titre"].lower()
    types = {s["type"] for s in u["seances"]}
    u["nature"] = "stage" if ("stage" in titre or types == {"stage"}) else ("ei" if "preuve int" in titre or "épreuve intégrée" in types else "cours")
    dates = sorted(D(s["date"]) for s in u["seances"])
    u["debut_h"] = dates[0] if dates else None
    u["fin_h"] = dates[-1] if dates else None
    dc = sorted(D(s["date"]) for s in u["seances"] if s["type"] == "cours")
    u["s1"] = dc[-1] if dc else u["fin_h"]
    u["profs"] = sorted({p for s in u["seances"] if s["type"] != "stage" for p in (s["profs"] or []) if p})
    if not u["profs"]:  # stage : les profs référents du stage
        u["profs"] = sorted({p for s in u["seances"] for p in (s["profs"] or []) if p})
    # cours de l'Horaire, avec première et dernière séance
    u["cours_h"] = []
    for c in u["cours"]:
        ds = sorted(D(s["date"]) for s in u["seances"] if s["ue"] == c["id"])
        u["cours_h"].append({"nom": c["nom"], "profs": c.get("profs") or [], "n": len(ds),
                             "debut": ds[0] if ds else None, "fin": ds[-1] if ds else None})


# ------------------------------------------------------------------ 2e sessions : rattachement aux UE
def jetons(texte):
    return [t for t in re.split(r"[\s\-+&/,.]+", (texte or "").upper()) if t]


NOM_COURS = {c["id"]: c["nom"] for c in h["ues"]}


def classes_visees(s):
    sec = s["sections"][0]
    out = set()
    k = cours_vers_ue.get(s["ue"]) if s["ue"] else None
    if k:
        out.add(classe(k[1]))
    table = ALIAS_EDUC if sec.startswith("Educ") else (ALIAS_AUXI if sec.startswith("AUXI") else {})
    classes_section = {classe(c) for (ss, c) in ues if ss == sec}
    # cours de l'Horaire sans code UE (ex. cours « EAM1 » créé pour une 2e session) : on lit son nom
    nom_libre = NOM_COURS.get(s["ue"], "") if s["ue"] and not k else ""
    for t in jetons(s["code"]) + jetons(s["objet"]) + jetons(nom_libre):
        if t in table:
            out.add(table[t])
        elif t in ALIAS_AUTRES:
            out.add(ALIAS_AUTRES[t])
        elif t in classes_section:
            out.add(t)
        elif "4" + t in classes_section:
            out.add("4" + t)
    return out


s2_orphelines = []
s2_regles = collections.OrderedDict()
for s in sorted((x for x in h["seances"] if x["type"] == "2e session"), key=lambda x: (x["date"], x["debut"])):
    sec, d = s["sections"][0], D(s["date"])
    cls = classes_visees(s)
    lib = " / ".join(x for x in [s["code"], s["objet"]] if x)
    s2_regles.setdefault((sec, lib), set()).update(cls)
    if not cls:
        s2_orphelines.append((sec, d, lib, "libellé non reconnu"))
        continue
    for cl in cls:
        cand = [u for (ss, c), u in ues.items() if ss == sec and classe(c) == cl and u["s1"]]
        avant = [u for u in cand if u["s1"] <= d]
        if not avant:
            if cand:
                u0 = min(cand, key=lambda u: u["s1"])
                s2_orphelines.append((sec, d, lib, f"2e session avant la fin des cours de {u0['code']} (dernier cours le {fr(u0['s1'], False)})"))
            else:
                s2_orphelines.append((sec, d, lib, f"aucune UE {cl} dans la section"))
            continue
        u = max(avant, key=lambda u: u["s1"])
        u["s2"].append(d)

# ------------------------------------------------------------------ fenêtre de CET par UE
for k, u in ues.items():
    u["s2"] = sorted(set(u["s2"]))
    if u["s2"]:
        u["ref"], u["statut"] = u["s2"][-1], "définitif"
        u["base"] = f"fin de la 2e session le {fr(u['ref'])}"
    else:
        ref = u["s1"]
        gf = D(u["gips"]["fin"]) if u["gips"] else None
        if u["nature"] == "ei" and gf and ref and gf > ref:
            ref = gf
            u["notes"].append("Épreuve intégrée : date de fin prise dans GIPS (la défense n'est pas encodée dans l'Horaire).")
        if u["nature"] == "stage" and gf and ref and gf > ref + dt.timedelta(days=7):
            u["notes"].append(f"Stage : fin GIPS le {fr(gf, False)}, mais dernière journée de stage dans l'Horaire le {fr(ref, False)} (date retenue).")
        if not ref and gf:
            ref = gf
            u["notes"].append("Aucune séance dans l'Horaire : date de fin GIPS utilisée.")
        u["ref"], u["statut"] = ref, "provisoire"
        quoi = {"stage": "fin du stage", "ei": "fin de l'épreuve intégrée"}.get(u["nature"], "dernier cours (1re session)")
        u["base"] = f"{quoi} le {fr(ref)}, pas de 2e session dans l'Horaire" if ref else "aucune date connue"
    u["fenetre"] = apres(u["ref"], FENETRE) if u["ref"] else []


# ------------------------------------------------------------------ proposition du secrétariat (Excel)
def lire_excel(p):
    z = zipfile.ZipFile(p)
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    ss = []
    if "xl/sharedStrings.xml" in z.namelist():
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", ns):
            ss.append("".join(t.text or "" for t in si.iter("{%s}t" % ns["m"])))
    wb = ET.fromstring(z.read("xl/workbook.xml"))
    rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
    feuille = wb.find("m:sheets", ns)[0]  # onglet « Date CET »
    t = rels[feuille.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id")]
    t = t if t.startswith("xl/") else "xl/" + t.lstrip("/")
    lignes = []
    for row in ET.fromstring(z.read(t)).iter("{%s}row" % ns["m"]):
        cel = {}
        for c in row.findall("m:c", ns):
            col = re.match(r"[A-Z]+", c.get("r")).group(0)
            v, ty = c.find("m:v", ns), c.get("t")
            if ty == "inlineStr":
                val = "".join(x.text or "" for x in c.iter("{%s}t" % ns["m"]))
            elif v is None:
                continue
            elif ty == "s":
                val = ss[int(v.text)]
            else:
                val = v.text
                if col in "PQRSTU":
                    try:
                        f = float(val)
                        if 40000 < f < 60000:
                            val = (dt.date(1899, 12, 30) + dt.timedelta(days=int(f))).strftime("%d/%m/%Y")
                    except ValueError:
                        pass
            val = (val or "").strip()
            if val and val != "0":
                cel[col] = val
        lignes.append((int(row.get("r")), cel))
    return feuille.get("name"), lignes


onglet, lignes_xl = lire_excel(EXCEL)
excel_ues = collections.OrderedDict()
section_xl, ue_xl = None, None
for num, cel in lignes_xl:
    if num <= 5:
        continue
    if "A" in cel:
        section_xl = cel["A"]
    if "B" in cel:
        ue_xl = (section_xl, cel["B"])
    if not ue_xl or not any(c in cel for c in "BCEFGPQRSTU"):
        continue
    x = excel_ues.setdefault(ue_xl, {"section_xl": ue_xl[0], "code_brut": ue_xl[1], "code": norm_code(ue_xl[1]),
                                     "titre": cel.get("C", ""), "lignes": [], "Q": [], "R": [], "S": [], "T": [], "U": []})
    x["lignes"].append(num)
    for col in "QRSTU":
        if col in cel and cel[col] not in x[col]:
            x[col].append(cel[col])
json.dump({"onglet": onglet, "ues": [dict(v, cle=list(k)) for k, v in excel_ues.items()]},
          open(os.path.join(DATA, "excel_cet.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def annee_scolaire(m):
    return 2026 if m >= 8 else 2027


def lire_dates(texte):
    """Texte libre du secrétariat -> (liste de dates, est_une_plage, moment)."""
    t = (texte or "").lower().replace("\xa0", " ")
    mom = "matin" if re.search(r"\bam\b", t) else ("après-midi" if re.search(r"\bpm\b", t) else None)
    motif = re.compile(r"(\d{1,2})(?:\s*/\s*(\d{1,2}))?(?:\s*/\s*(\d{2,4}))?(?:\s+(%s))?(?:\s+(\d{4}))?" % "|".join(MOIS))
    brut = []
    for m in motif.finditer(t):
        j = int(m.group(1))
        mo = int(m.group(2)) if m.group(2) else (MOIS[m.group(4)] if m.group(4) else None)
        an = m.group(3) or m.group(5)
        an = (2000 + int(an) if len(an) == 2 else int(an)) if an else None
        if mo is None and an is None and j > 31:
            continue
        brut.append([j, mo, an])
    if not brut:
        return [], False, mom
    for i in range(len(brut) - 2, -1, -1):  # le mois et l'année se lisent souvent à droite
        if brut[i][1] is None:
            brut[i][1] = brut[i + 1][1]
        if brut[i][2] is None and brut[i][1] == brut[i + 1][1]:
            brut[i][2] = brut[i + 1][2]
    dates = []
    for j, mo, an in brut:
        if not mo:
            continue
        an = an or annee_scolaire(mo)
        try:
            dates.append(dt.date(an, mo, j))
        except ValueError:
            pass
    plage = bool(re.search(r"\bau\b|semaine|\d\s+-\s+\d", t)) and len(dates) == 2
    if plage:
        a, b = sorted(dates)
        dates, x = [], a
        while x <= b:
            if x.weekday() < 5:
                dates.append(x)
            x += dt.timedelta(days=1)
    return sorted(set(dates)), plage, mom


def verdict(textes, u):
    """Compare la date du secrétariat à la fenêtre de l'UE."""
    if not textes:
        return "absent", "Pas de date proposée", []
    dates = []
    for t in textes:
        dates += lire_dates(t)[0]
    if not dates:
        return "illisible", "Date à préciser (texte non daté)", []
    if not u or not u["fenetre"]:
        return "illisible", "Fenêtre inconnue", dates
    deb, fin = u["fenetre"][0], u["fenetre"][-1]
    ferme = [d for d in dates if not ouvrable(d)]
    if ferme and len(ferme) == len(dates):
        quoi = ", ".join(f"{fr(d, False)} ({nom_conge.get(d, JOURS[d.weekday()])})" for d in ferme)
        return "illisible", f"Tombe un jour sans cours : {quoi}", dates
    dates = [d for d in dates if ouvrable(d)] or dates
    tot = [d for d in dates if d < deb]
    dedans = [d for d in dates if deb <= d <= fin]
    tard = [d for d in dates if d > fin]
    if dedans and not tot:
        return "conforme", "Dans la fenêtre", dates
    if dedans and tot:
        return "partiel", "Une des options tombe avant la fin de la 2e session" if u["statut"] == "définitif" else "Une des options tombe trop tôt", dates
    if tot:
        if u["s2"] and max(tot) <= u["ref"]:
            return "trop_tot", "Avant ou pendant la 2e session", dates
        return "trop_tot", "Trop tôt", dates
    return "tardif", f"Plus de {FENETRE} jours ouvrables après", dates


# Rapprochement Excel -> UE Horaire
for k, u in ues.items():
    u["xl"] = None
xl_orphelines = []
index_code = collections.defaultdict(list)
for k, u in ues.items():
    index_code[u["code"]].append(k)
for kx, x in excel_ues.items():
    sec_h = EXCEL_SECTION.get(x["section_xl"])
    cands = [k for k in index_code.get(x["code"], []) if not sec_h or k[0] == sec_h] or index_code.get(x["code"], [])
    if x["code"] and classe(x["code"]) in EXCLUS:
        continue
    if cands and ues[cands[0]]["xl"] is None:
        ues[cands[0]]["xl"] = x
    elif cands:
        ues[cands[0]]["notes"].append(f"Ce code figure aussi dans l'Excel sous « {x['section_xl']} » (ligne {x['lignes'][0]}).")
    else:
        vide = not any(x[c] for c in "QRS")
        xl_orphelines.append((x["section_xl"], x["code_brut"], x["titre"], x["lignes"][0],
                              "ligne vide (section non organisée ?)" if vide else "UE introuvable dans l'Horaire"))

for k, u in ues.items():
    x = u["xl"]
    u["v_code"], u["v_texte"], u["v_dates"] = verdict(x["S"] if x else [], u) if x else ("hors_excel", "Section absente de la proposition", [])
    if x and x["R"] and u["s2"]:
        d_xl = []
        for t in x["R"]:
            d_xl += lire_dates(t)[0]
        if d_xl and max(d_xl) != u["s2"][-1]:
            u["notes"].append(f"2e session dans l'Excel : {', '.join(x['R'])} ; dans l'Horaire : {', '.join(fr(d, False) for d in u['s2'])}.")
    if x and x["R"] and not u["s2"]:
        u["notes"].append(f"L'Excel annonce une 2e session ({', '.join(x['R'])}) qui n'est pas encodée dans l'Horaire.")


# ------------------------------------------------------------------ créneau : jour et heure où les profs sont là
DUREE_CET = 30        # durée supposée d'un CET d'UE, en minutes
# Décision du Directeur (03/12/2026) : les CET de SUIVI DES ÉLÈVES à 12h30 (12h30 - 13h15), pendant la pause de midi,
# pour ne pas perdre d'heures de cours. Les CET d'UE gardent l'heure calculée (dates et heures déjà réglées avec le Directeur).
HEURE_FIXE = 12 * 60 + 30
DUREE_SUIVI = 45
DEBUT_COURS = 8 * 60 + 45      # Directeur (04/12/2026) : aucun CET d'UE avant le début des cours
HEURE_MIDI_CET = 12 * 60 + 45  # Directeur (04/12/2026) : « un 12h45, c'est très bien » ; préféré à présence égale
PROCHE = 75           # un prof est « sur place » si le CET est à moins de 75 min de l'un de ses cours
MARGE_SUIVI = 21      # profs d'une section = ceux qui y donnent cours à 21 jours près


def h2m(s):
    return int(s[:2]) * 60 + int(s[3:5])


def m2h(m):
    return f"{m // 60}h{m % 60:02d}"


def moment_m(t):
    return "matin" if t < 12 * 60 + 45 else ("midi" if t < 13 * 60 + 15 else ("après-midi" if t < 17 * 60 + 15 else "soir"))


def creneau(d, profs, pris=None, fixe=False, force=None, debut=None):
    """Meilleur créneau de DUREE_CET minutes, le jour d, pour ces profs (horaires de l'Horaire, absences comprises).
    pris : {prof: [(début, fin) en minutes]} réunions déjà prévues ce jour-là (le prof n'est pas libre).
    fixe : CET de suivi, à 12h30 pendant DUREE_SUIVI minutes (ou à l'heure debut, fixée par le Directeur).
    force : heure de début imposée par le Directeur (minutes), pour un CET d'UE."""
    pris = pris or {}
    occ = {}
    for p in profs:
        if absent(p, d):
            continue
        v = sorted((h2m(a), h2m(b)) for a, b, _ in presence[d].get(p, []))
        if v:
            occ[p] = v
    res = {"jour": d, "heure": None, "fin": None, "dispo": [], "en_cours": [], "avant": [], "en_reunion": [], "loin": [],
           "pas_la": [p for p in profs if p not in occ], "absents": [p for p in profs if absent(p, d)], "total": len(profs)}
    if fixe:
        t = HEURE_FIXE if debut is None else debut
        f = t + DUREE_SUIVI
        libres =sorted(p for p, v in occ.items() if all(f <= a or t >= b for a, b in v + pris.get(p, []))
                        and any(0 <= a - f <= PROCHE or 0 <= t - b <= PROCHE for a, b in v))
        cours = sorted(p for p, v in occ.items() if not all(f <= a or t >= b for a, b in v))
        reunion = sorted(p for p in occ if p not in libres and p not in cours and not all(f <= a or t >= b for a, b in pris.get(p, [])))
        res.update(heure=t, fin=f, dispo=libres, en_cours=cours, en_reunion=reunion,
                   avant=sorted(p for p in libres if any(0 <= a - f <= 5 for a, b in occ[p])),
                   loin=sorted(p for p in occ if p not in libres and p not in cours and p not in reunion))
        return res
    if not occ and force is None:
        return res
    if not occ:
        res.update(heure=force, fin=force + DUREE_CET)
        return res
    cands = set()
    for v in occ.values():
        for a, b in v:
            cands.add(a - DUREE_CET)   # juste avant le cours (13h15 -> 12h45)
            cands.add(b + 5)           # juste après le cours
    cands.add(HEURE_MIDI_CET)
    for v in pris.values():          # juste après une autre réunion du prof (ex. après un CET de suivi)
        for a, b in v:
            cands.add(b)
    # Directeur (04/12/2026) : pas de CET avant le début des cours (« 8h15, les cours n'ont même pas commencé »)
    cands = sorted({c - c % 5 for c in cands if c >= DEBUT_COURS and c + DUREE_CET <= 21 * 60})
    if force is not None:  # heure fixée par le Directeur dans decisions_directeur.json
        cands = [force]
    best = None
    for t in cands:
        f = t + DUREE_CET
        libres = [p for p, v in occ.items()
                  if all(f <= a or t >= b for a, b in v + pris.get(p, []))
                  and any(0 <= a - f <= PROCHE or 0 <= t - b <= PROCHE for a, b in v)]
        avant = [p for p in libres if any(0 <= a - f <= 5 for a, b in occ[p])]       # le CET finit au début de son cours
        apres_c = [p for p in libres if any(0 <= t - b <= 15 for a, b in occ[p])]    # ou commence juste après
        sc = (len(libres), t == HEURE_MIDI_CET, len(avant), len(apres_c), -t)   # à présence égale, 12h45
        if best is None or sc > best[0]:
            best = (sc, t, libres, avant)
    _, t, libres, avant = best
    f = t + DUREE_CET
    en_reunion = sorted(p for p in occ if p not in libres and all(f <= a or t >= b for a, b in occ[p])
                        and not all(f <= a or t >= b for a, b in pris.get(p, [])))
    res.update(heure=t, fin=f, dispo=sorted(libres), avant=sorted(avant), en_reunion=en_reunion,
               en_cours=sorted(p for p in occ if p not in libres and p not in en_reunion))
    return res


def score(r, sec):
    return (len(r["dispo"]), r["total"] - len(r["pas_la"]), bool(section_jour[sec].get(r["jour"])))


def meilleur_jour(jours, profs, sec):
    best = None
    for i, d in enumerate(jours):
        r = creneau(d, profs)
        sc = score(r, sec) + (-i,)
        if best is None or sc > best[0]:
            best = (sc, r)
    return best[1]


def heure_txt(r):
    return f"{m2h(r['heure'])} - {m2h(r['fin'])}" if r and r.get("heure") is not None else "heure à fixer"


# ------------------------------------------------------------------ regroupement par section et choix du jour
cets = []
for sec in ordre_sections:
    liste = sorted((u for (s, c), u in ues.items() if s == sec and u["fenetre"]), key=lambda u: u["ref"])
    groupe = []
    for u in liste + [None]:
        if u is not None:
            inter = set(groupe[0]["fenetre"]) if groupe else None
            for v in groupe[1:]:
                inter &= set(v["fenetre"])
            if groupe and inter & set(u["fenetre"]):
                groupe.append(u)
                continue
        if groupe:
            jours = sorted(set.intersection(*[set(v["fenetre"]) for v in groupe]))
            profs = sorted({p for v in groupe for p in v["profs"]})
            r = meilleur_jour(jours, profs, sec)
            statut = "définitif" if all(v["statut"] == "définitif" for v in groupe) else ("provisoire" if all(v["statut"] == "provisoire" for v in groupe) else "mixte")
            cet = {"id": "", "section": sec, "date": r["jour"], "creneau": r, "jours": jours,
                   "moment": moment_m(r["heure"]) if r["heure"] is not None else "à fixer",
                   "ues": groupe, "profs": profs, "presents": r["dispo"], "statut": statut,
                   "ete": r["jour"] > dt.date(2027, 6, 30)}
            cets.append(cet)
            for v in groupe:
                v["cet"] = cet
        groupe = [u] if u is not None else []
cets.sort(key=lambda c: (c["date"], ordre_sections.index(c["section"])))
for i, c in enumerate(cets):
    c["id"] = f"CET {i + 1:02d}"

# Si peu de profs sont là dans la fenêtre, je cherche aussi le meilleur jour dans les 10 jours ouvrables suivants (second choix).
for c in cets:
    r = c["creneau"]
    c["alt"] = None
    if r["total"] and len(r["dispo"]) < max(1, (r["total"] + 1) // 2):
        alt = meilleur_jour(apres(c["jours"][-1], 10), c["profs"], c["section"])
        if len(alt["dispo"]) > len(r["dispo"]):
            c["alt"] = alt

# ------------------------------------------------------------------ CET de suivi des élèves
seances_section = collections.defaultdict(list)
for s in h["seances"]:
    if s["type"] == "stage":
        continue
    for sec in s["sections"]:
        seances_section[sec].append((D(s["date"]), [p for p in (s["profs"] or []) if p]))


def profs_section(sec, d):
    return sorted({p for x, ps in seances_section[sec] if abs((x - d).days) <= MARGE_SUIVI for p in ps})


jours_examen = collections.defaultdict(set)
for (s, c), u in ues.items():
    if u["s1"] and u["nature"] == "cours":
        jours_examen[s].add(u["s1"])
    for d in u["s2"]:
        jours_examen[s].add(d)


def contraintes_suivi(sec, d):
    pb = []
    if d.weekday() >= 5:
        pb.append("week-end")
    if d in conges:
        pb.append(nom_conge[d])
    if not section_jour[sec].get(d):
        pb.append("la section n'a pas cours")
    if d in jours_examen[sec]:
        pb.append("jour d'examen ou de 2e session")
    proches = [c for c in cets if c["section"] == sec and abs(ecart_ouvrable(c["date"], d)) < ECART_SUIVI]
    if proches:
        pb.append(f"trop près du {proches[0]['id']} ({fr(proches[0]['date'], False)})")
    return pb


def classer_jours(sec, jours):
    """Jours possibles pour un CET de suivi, du meilleur au moins bon : (créneau, problèmes)."""
    out = []
    for d in jours:
        pb = contraintes_suivi(sec, d)
        r = creneau(d, profs_section(sec, d))
        out.append((r, pb))
    return sorted(out, key=lambda x: (not x[1], ) + score(x[0], sec) + (-x[0]["jour"].toordinal(),), reverse=True)


def semaine(d):
    lundi = d - dt.timedelta(days=d.weekday())
    return [lundi + dt.timedelta(days=i) for i in range(5)]


par_section_suivi = collections.OrderedDict()
for kx, x in excel_ues.items():
    sec = EXCEL_SECTION.get(x["section_xl"])
    if not sec:
        continue
    for col in "TU":
        for t in x[col]:
            par_section_suivi.setdefault((sec, x["section_xl"], t), []).append(x["code_brut"])

suivis = []
for (sec, sec_xl, texte), codes in par_section_suivi.items():
    dates, plage, mom = lire_dates(texte)
    res = {"section": sec, "section_xl": sec_xl, "texte": texte, "codes": codes, "dates": dates, "options": []}
    if not dates:
        res.update(verdict="illisible", proposition=None, creneau=None, detail="Texte non daté")
        suivis.append(res)
        continue
    sec_eval = [(d, contraintes_suivi(sec, d)) for d in dates]
    bons_sec = [d for d, pb in sec_eval if not pb]
    motifs = "; ".join(sorted({m for _, pb in sec_eval for m in pb}))
    # ma proposition : le meilleur jour de la (des) semaine(s) proposée(s) par le secrétariat
    jours = sorted({j for d in dates for j in semaine(d)})
    classes = [x for x in classer_jours(sec, jours) if not x[1]]
    if not classes:  # rien de correct cette semaine : on élargit à 10 jours de part et d'autre
        jours = sorted({dates[0] + dt.timedelta(days=k) for k in range(-10, 11)})
        classes = [x for x in classer_jours(sec, jours) if not x[1]]
    r = classes[0][0] if classes else None
    res.update(verdict="conforme" if bons_sec else "a_deplacer",
               detail=("Date correcte" if bons_sec else motifs),
               proposition=r["jour"] if r else None, creneau=r, presents=r["dispo"] if r else [],
               options=[x[0] for x in classes[1:4]])
    avant = [c for c in cets if c["section"] == sec and r and c["date"] < r["jour"]]
    apres_ = [c for c in cets if c["section"] == sec and r and c["date"] > r["jour"]]
    res["entre"] = (avant[-1] if avant else None, apres_[0] if apres_ else None)
    suivis.append(res)

# ------------------------------------------------------------------ mes propositions de CET de suivi
# Un CET de suivi au milieu de chaque période de 30 jours ouvrables ou plus sans CET d'UE dans la section.
PERIODE_MIN = 30
mes_suivis = []
for sec in SECTIONS_QUALIF:
    liste = [u for (s, c), u in ues.items() if s == sec and u["debut_h"]]
    if not liste:
        continue
    debut = min(u["debut_h"] for u in liste)
    fin = min(max(u["fin_h"] for u in liste), dt.date(2027, 6, 30))
    bornes = sorted({debut} | {c["date"] for c in cets if c["section"] == sec and debut < c["date"] < fin} | {fin})
    for a, b in zip(bornes, bornes[1:]):
        n = ecart_ouvrable(a, b)
        if n < PERIODE_MIN:
            continue
        milieu = apres(a, n // 2)[-1]
        jours = [milieu + dt.timedelta(days=k) for k in range(-7, 8) if a < milieu + dt.timedelta(days=k) < b]
        classes = [x for x in classer_jours(sec, jours) if not x[1]]
        if not classes:
            continue
        r = classes[0][0]
        if r["jour"] < dt.date.today():
            continue
        sec_dates = [s for s in suivis if s["section"] == sec and s.get("proposition") and a < s["proposition"] < b]
        mes_suivis.append({"section": sec, "date": r["jour"], "de": a, "a": b, "n": n, "creneau": r,
                           "presents": r["dispo"], "moment": moment_m(r["heure"]) if r["heure"] is not None else "à fixer",
                           "options": [x[0] for x in classes[1:4]],
                           "secretariat": ", ".join(s["texte"] for s in sec_dates)})

# ------------------------------------------------------------------ écarts GIPS / Horaire
ecarts = []
for k, u in ues.items():
    if not u["gips"]:
        ecarts.append((u["section"], u["code"], u["titre"], "UE absente de GIPS (groupe " + gips_id(u["code"]) + " introuvable)", 3))
        continue
    gd, gf = D(u["gips"]["debut"]), D(u["gips"]["fin"])
    if not u["seances"]:
        ecarts.append((u["section"], u["code"], u["titre"], f"Aucune séance dans l'Horaire (GIPS : {fr(gd, False)} au {fr(gf, False)})", 2))
        continue
    if gd and u["debut_h"] and gd != u["debut_h"]:
        n = (u["debut_h"] - gd).days
        ecarts.append((u["section"], u["code"], u["titre"], f"Début : GIPS {fr(gd, False)}, Horaire {fr(u['debut_h'], False)} ({n:+d} j)", 2 if abs(n) > 7 else 1))
    if gf and u["fin_h"] and gf != u["fin_h"]:
        n = (u["fin_h"] - gf).days
        ecarts.append((u["section"], u["code"], u["titre"], f"Fin : GIPS {fr(gf, False)}, dernière séance Horaire {fr(u['fin_h'], False)} ({n:+d} j)", 2 if abs(n) > 7 else 1))
    if u["s2"] and gf and u["s2"][-1] > gf:
        ecarts.append((u["section"], u["code"], u["titre"], f"2e session ({fr(u['s2'][-1], False)}) après la fin de l'UE dans GIPS ({fr(gf, False)})", 1))
gips_utilises = {gips_id(u["code"]) for u in ues.values()}
gips_seuls = []
for x in g["groupes"]:
    if x["id"] in gips_utilises or x["classe"] in EXCLUS:
        continue
    if not x["fin"] or D(x["fin"]) < dt.date(2026, 8, 24):
        continue
    cl = gclasses.get(x["classe"], {})
    gips_seuls.append((x["id"], x["classe"], (cl.get("libelle") or "").replace("\r\n", " "), org.get(x["formOrg"]) or "",
                       x["debut"], x["fin"], ginscrits.get(x["id"])))

# ------------------------------------------------------------------ sortie JSON (contrôle)
def ser(o):
    if isinstance(o, dt.date):
        return o.isoformat()
    if isinstance(o, set):
        return sorted(o)
    return str(o)


json.dump({
    "genere": dt.datetime.now().isoformat(timespec="minutes"),
    "sources": {"horaire_maj": h.get("maj"), "gips": g["meta"], "excel": EXCEL},
    "cets": [{"id": c["id"], "section": c["section"], "date": c["date"], "moment": c["moment"], "statut": c["statut"],
              "ues": [v["code"] for v in c["ues"]], "jours": c["jours"], "presents": c["presents"]} for c in cets],
    "ues": [{"section": u["section"], "code": u["code"], "titre": u["titre"], "s1": u["s1"], "s2": u["s2"], "ref": u["ref"],
             "statut": u["statut"], "fenetre": u["fenetre"], "secretariat": (u["xl"] or {}).get("S"), "verdict": u["v_code"],
             "cet": u.get("cet", {}).get("id") if u.get("cet") else None, "notes": u["notes"]} for u in ues.values()],
    "s2_orphelines": s2_orphelines, "excel_orphelines": xl_orphelines,
}, open(os.path.join(DATA, "analyse_cet.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1, default=ser)

# ------------------------------------------------------------------ contrôles
erreurs = []
for c in cets:
    if not ouvrable(c["date"]):
        erreurs.append(f"{c['id']} tombe un jour non ouvrable")
    for v in c["ues"]:
        if c["date"] <= v["ref"]:
            erreurs.append(f"{c['id']} avant la fin de {v['code']}")
        if c["date"] not in v["fenetre"]:
            erreurs.append(f"{c['id']} hors fenêtre pour {v['code']}")
if erreurs:
    raise SystemExit("Contrôles en échec :\n" + "\n".join(erreurs))


# ------------------------------------------------------------------ décisions du Directeur (03/12/2026)
# Fichier Donnees/data/decisions_directeur.json : dates retenues par le Directeur. Les UE non citées
# (un seul cours, un seul prof) font l'objet d'un entretien avec le Directeur une fois l'UE terminée.
DECISIONS = os.path.join(DATA, "decisions_directeur.json")
dec = json.load(open(DECISIONS, encoding="utf-8")) if os.path.exists(DECISIONS) else {"cet": []}
JURY_EI = {(x["section"], x["code"]) for x in dec.get("jury_ei", [])}
NON_ORG = {(x["section"], x["code"]) for x in dec.get("non_organisees", [])}


def groupe_cess(u):
    x = u.get("xl")
    if x and x["section_xl"] in ("CESS 1", "CESS 2"):
        return x["section_xl"]
    return None


def fin_txt(u):
    if not u["ref"]:
        return "aucune séance dans l'Horaire"
    if u["s2"]:
        return f"2e session le {fr(u['ref'], False)}"
    if u["nature"] == "stage":
        return f"fin du stage le {fr(u['ref'], False)}"
    if u["nature"] == "ei":
        return f"épreuve intégrée le {fr(u['ref'], False)}"
    return f"dernier cours le {fr(u['ref'], False)} (2e session pas encodée)"


NOMS_HORAIRE = sorted({p for jour in presence.values() for p in jour})


def nom_horaire(p):
    """Nom GIPS (« PARIS Natacha Pierre ») -> nom de l'Horaire (« PARIS N. ») quand il n'y a qu'une correspondance."""
    if p in NOMS_HORAIRE:
        return p
    mots = p.split()
    nom = re.split(r"[- ]", mots[0])[0].upper()
    prenom = next((m for m in mots[1:] if m[:1].isupper() and m[1:2].islower()), "")
    cands = [q for q in NOMS_HORAIRE if re.split(r"[- .]", q)[0].upper() == nom]
    if len(cands) > 1 and prenom:
        cands = [q for q in cands if re.search(r"[ -]" + re.escape(prenom[0]) + r"[.\s]", q + " ")] or cands
    return cands[0] if len(cands) == 1 else p


def profs_ue(u):
    if u["profs"]:
        return list(u["profs"])
    return sorted({p for c in (u.get("gips_cours") or []) for p in c["profs"]})


decisions = []
couvre = {}
for d in dec["cet"]:
    jour = D(d["date"])
    liste = [u for (s, c), u in ues.items() if s == d["section"]]
    if d.get("groupe_xl"):
        liste = [u for u in liste if groupe_cess(u) == d["groupe_xl"]]
    introuvables = []
    if d["classes"] != ["*"]:
        trouve = {classe(u["code"]) for u in liste}
        introuvables = [c for c in d["classes"] if c not in trouve]
        liste = [u for u in liste if classe(u["code"]) in d["classes"]]
    if d.get("sauf"):  # Directeur (04/12/2026) : UE retirées d'un CET « toutes les UE » parce qu'elles ont leur propre CET
        liste = [u for u in liste if classe(u["code"]) not in d["sauf"]]
    force = h2m(d["heure"]) if d.get("heure") else None
    ctl = []
    if not ouvrable(jour):
        ctl.append(("ko", f"jour non ouvrable ({nom_conge.get(jour, 'week-end')})"))
    for c in introuvables:
        ctl.append(("ko", f"{c} : UE introuvable dans cette section"))
    for u in sorted(liste, key=lambda u: (u["ref"] or dt.date(2100, 1, 1))):
        cu = classe(u["code"])
        if not u["ref"]:
            ctl.append(("warn", f"{cu} : aucune séance dans l'Horaire"))
            continue
        # le jour même est accepté si l'heure fixée vient après tout ce que le prof de l'UE a commencé avant elle (la 2e session)
        meme_jour_apres = (jour == u["ref"] and force is not None
                           and all(h2m(fin) <= force for p in profs_ue(u)
                                   for deb, fin, _ in presence[jour].get(nom_horaire(p), []) if h2m(deb) < force))
        if meme_jour_apres:  # Directeur (04/12/2026) : CET le jour même, à une heure fixée après la 2e session
            ctl.append(("info", f"{cu} : CET le jour même, juste après la 2e session"))
        elif jour <= u["ref"]:
            if u["nature"] == "ei" and d.get("ei_a_part"):
                ctl.append(("info", f"{cu} : épreuve intégrée le {fr(u['ref'], False)}, délibérée à part par son jury le jour de l'épreuve"))
            elif u["nature"] == "ei":
                ctl.append(("ko", f"{cu} : le CET tombe avant l'épreuve intégrée ({fr(u['ref'], False)}). À vérifier : CET après l'épreuve, ou délibération de l'épreuve à part."))
            else:
                ctl.append(("ko", f"{cu} : le CET tombe avant la fin de l'UE ({fin_txt(u)})"))
            continue
        n = ecart_ouvrable(u["ref"], jour)
        if n > FENETRE:
            ctl.append(("info", f"{cu} : {n} jours ouvrables après la fin ({fin_txt(u)})"))
        if u["nature"] == "cours" and not u["s2"]:
            ctl.append(("warn", f"{cu} : 2e session pas encore encodée dans l'Horaire, date à confirmer"))
    profs = sorted({p for u in liste for p in profs_ue(u)})
    x = {"section": d["section"], "groupe": d.get("groupe_xl"), "date": jour, "ues": liste, "profs": profs,
         "commun": d.get("commun"), "ei_a_part": d.get("ei_a_part", False), "libelle": d.get("libelle"), "controles": ctl, "creneau": creneau(jour, profs, force=force),
         "heure_fixee": force is not None, "avec_suivi": d.get("avec_suivi", False)}
    decisions.append(x)
    for u in liste:
        couvre[(u["section"], u["code"])] = x

# Réunions communes à deux sections : même créneau, profs réunis
for cle in {x["commun"] for x in decisions if x["commun"]}:
    membres = [x for x in decisions if x["commun"] == cle]
    profs = sorted({p for x in membres for p in x["profs"]})
    r = creneau(membres[0]["date"], profs)
    for x in membres:
        x["creneau"] = r
        x["avec"] = [y["section"] for y in membres if y is not x]

# UE traitée pendant un CET de suivi : même horaire que le suivi (12h30 - 13h15)
for x in decisions:
    if x.get("avec_suivi"):
        x["creneau"].update(heure=HEURE_FIXE, fin=HEURE_FIXE + DUREE_SUIVI)

# Directeur (04/12/2026) : si aucun prof du CET n'a cours ce jour-là (pas d'heure trouvée), le CET se tient à 11h.
HEURE_SANS_COURS = 11 * 60
for x in decisions:
    r = x["creneau"]
    if r.get("heure") is None and not r.get("sans_cours_ce_jour"):
        r.update(heure=HEURE_SANS_COURS, fin=HEURE_SANS_COURS + DUREE_CET, sans_cours_ce_jour=True)
        print("   CET à 11h (aucun prof n'a cours ce jour-là) :", x["section"], fr(x["date"], False), x["profs"])


def chevauche(r1, r2):
    return (r1.get("heure") is not None and r2.get("heure") is not None and r1["jour"] == r2["jour"]
            and r1["heure"] < r2["fin"] and r2["heure"] < r1["fin"])



# UE non citées : entretien avec le Directeur
entretiens = []
for k, u in ues.items():
    if k in couvre or k in JURY_EI or k in NON_ORG:
        continue
    profs = profs_ue(u)
    entretiens.append({"u": u, "profs": profs, "des": apres(u["ref"], 1)[0] if u["ref"] else None})

print("Décisions du Directeur :", len(decisions), "| UE couvertes :", len(couvre), "| entretiens :", len(entretiens))
for x in decisions:
    for niv, m in x["controles"]:
        if niv in ("ko", "warn"):
            print("  ", x["section"], x["groupe"] or "", fr(x["date"], False), niv, m)


# ------------------------------------------------------------------ CET de suivi : avant carnaval et avant Pâques (décision du 03/12/2026)
# Pour chaque section, je cherche dans les trois semaines avant les vacances le jour où le plus de profs sont là à 12h30.
# Réunion à part : les CET d'UE du Directeur (decisions_directeur.json) ne sont pas modifiés, ils servent seulement
# à éviter qu'un prof soit convoqué à deux réunions à la même heure, et à garder l'écart de ECART_SUIVI jours.
# Profs concernés : ceux qui donnent cours à la section ET ceux qui supervisent ses stages (ils connaissent les élèves).
seances_section_suivi = collections.defaultdict(list)
for s in h["seances"]:
    for sec in s["sections"]:
        seances_section_suivi[sec].append((D(s["date"]), [p for p in (s["profs"] or []) if p], s["type"] == "stage"))

# CESS 2 (Directeur, 08/12/2026) : dans l'Horaire, CESS 1 et CESS 2 forment une seule section « CESS 1 & 2 ».
# Pour le CET de suivi, l'équipe de CESS 2 = les séances des groupes « -3-A » (CESS 2 commence le 08/02/2027),
# plus les 2e sessions à code court encodées à partir de février.
DEBUT_CESS2 = dt.date(2027, 2, 8)
for s in h["seances"]:
    if "CESS 1 & 2" not in s["sections"]:
        continue
    code, d = s.get("code") or "", D(s["date"])
    if code.endswith("-3-A") or (d >= DEBUT_CESS2 and not re.search(r"-\d-A$", code)):
        section_jour["CESS 2"][d].append((s["debut"], s["fin"], s["type"]))
        seances_section_suivi["CESS 2"].append((d, [p for p in (s["profs"] or []) if p], s["type"] == "stage"))
for (s, c), u in ues.items():
    if s == "CESS 1 & 2" and groupe_cess(u) == "CESS 2":
        if u["s1"] and u["nature"] == "cours":
            jours_examen["CESS 2"].add(u["s1"])
        jours_examen["CESS 2"].update(u["s2"])


def profs_suivi(sec, d):
    """(profs, dont superviseurs de stage) de la section à MARGE_SUIVI jours près."""
    proches = [(ps, st) for x, ps, st in seances_section_suivi[sec] if abs((x - d).days) <= MARGE_SUIVI]
    cours = {p for ps, st in proches if not st for p in ps}
    stage = {p for ps, st in proches if st for p in ps} - cours
    return sorted(cours | stage), sorted(stage)


# Décision du Directeur (03/12/2026) : l'équipe se voit déjà au CET d'UE ; un CET de suivi deux semaines après n'a pas de sens.
# Un CET de suivi doit donc être à 3 semaines au moins (15 jours ouvrables) de tout CET d'UE de la section.
ECART_UE_SUIVI = 15
ECART_EFF = [ECART_UE_SUIVI]


def contraintes_suivi_dir(sec, d):
    pb = []
    if d.weekday() >= 5:
        pb.append("week-end")
    if d in conges:
        pb.append(nom_conge[d])
    if not section_jour[sec].get(d):
        pb.append("la section n'a pas cours")
    if d in jours_examen[sec]:
        pb.append("jour d'examen ou de 2e session")
    # écart complet avec un CET d'UE qui réunit l'équipe ; pas la même semaine qu'un CET d'UE avec peu de profs de la section
    proches = [x for x in decisions if x["section"] == sec
               and abs(ecart_ouvrable(x["date"], d)) < (ECART_EFF[0] if ue_equipe(sec, x["date"]) else ECART_PETIT_UE)]
    if proches:
        pb.append(f"trop près du CET du {fr(proches[0]['date'], False)}")
    return pb


PREAVIS = 3   # jours ouvrables au moins entre aujourd'hui et le CET, le temps de convoquer
SUIVI_DES = dt.date(2027, 1, 1)   # décision du Directeur (03/12/2026) : aucun CET de suivi avant janvier
DES_LE = max(apres(dt.date.today(), PREAVIS)[-1], SUIVI_DES)

# Décision du Directeur (03/12/2026) : se voir deux fois en CET de suivi sur les six mois qui restent, à intervalles réguliers :
# un autour des vacances de carnaval, un autour des vacances de Pâques (de préférence juste avant, sinon quelques semaines
# avant ou après), pour chaque section qualifiante (TBJ1A comprise). Noms des congés tels qu'ils sont dans l'Horaire.
VACANCES_SUIVI = [("carnaval", "Vacances de détente"), ("Pâques", "Vacances de printemps")]
AVANT_VAC = 20       # jours ouvrables avant les vacances (quatre semaines)
APRES_VAC = 20       # jours ouvrables après les vacances (quatre semaines)
ECART_ENTRE = 30     # les deux CET de suivi d'une section à 6 semaines au moins l'un de l'autre (deux fois en six mois)
# Directeur (08/12/2026) : CESS 2 et CESS 1 Soir ont aussi leurs CET de suivi (pas CESS 1, fini en janvier, ni TBJ2 ni CESI).
SECTIONS_SUIVI = ["AUXI 4", "AUXI BF", "Educ 1A", "Educ BF", "Educ 2", "TBJ1A", "CESS 2", "CESS 1 Soir"]
FILIERES = [("AUXI 4", "AUXI BF"), ("Educ 1A", "Educ BF")]


def debut_conge(label):
    for c in h["conges"]:
        if c["label"] == label:
            return D(c["du"])
    return None


def fin_conge(label):
    for c in h["conges"]:
        if c["label"] == label:
            return D(c["au"])
    return None


def avant(d, n):
    """Les n jours ouvrables qui précèdent d, dans l'ordre."""
    out, x = [], d
    while len(out) < n:
        x -= dt.timedelta(days=1)
        if ouvrable(x):
            out.append(x)
    return out[::-1]


# Réunions déjà prévues : les CET d'UE du Directeur (à leur heure), puis les CET de suivi au fur et à mesure qu'ils sont placés.
# Un prof convoqué à une réunion n'est pas libre pour une autre à la même heure. Les CET d'UE ne sont pas modifiés.
reserve = [{"jour": x["date"], "heure": x["creneau"]["heure"], "fin": x["creneau"]["fin"], "profs": set(x["profs"]),
            "cle": id(x), "nom": f"CET d'UE {x['section']}"} for x in decisions
           if x["creneau"].get("heure") is not None and not x.get("avec_suivi")]  # une UE traitée au CET de suivi n'est pas une autre réunion


def pris_jour(d, sauf=()):
    out = collections.defaultdict(list)
    for z in reserve:
        if z["jour"] == d and z["cle"] not in sauf:
            for p in z["profs"]:
                out[p].append((z["heure"], z["fin"]))
    return out


def vrais_profs(liste):
    return [p for p in liste if "signer" not in p.lower() and "session" not in p.lower()]


POIDS_SEMAINE = 0.3   # s'éloigner d'une semaine de la date idéale « coûte » 0,3 prof : on ne bouge que pour gagner du monde


def chercher_suivi(secs, jours, profs, sauf=(), cible=None, eviter=()):
    """Jours possibles de la fenêtre, à 12h30, du meilleur au moins bon (sauf : réunions à ne pas compter comme prises).
    cible : date idéale (dernier jour avant les vacances) ; eviter : autres CET de suivi de la section (écart ECART_ENTRE)."""
    cand = []
    for d in jours:
        if d < DES_LE:
            continue
        tout_pb = [m for s in secs for m in contraintes_suivi_dir(s, d)]
        for x in eviter:
            if abs(ecart_ouvrable(x, d)) < ECART_ENTRE:
                tout_pb.append(f"à moins de 6 semaines de l'autre CET de suivi ({fr(x, False)})")
        # Une réunion de profs peut se tenir un jour où la section n'a pas cours (stage) : simple remarque.
        pb = [m for m in tout_pb if m != "la section n'a pas cours"]
        sans_cours = [s for s in secs if "la section n'a pas cours" in contraintes_suivi_dir(s, d)]
        cand.append({"r": creneau(d, profs, pris_jour(d, sauf), fixe=True), "pb": pb, "sans_cours": sans_cours})
    ok = [c for c in cand if not c["pb"] and c["r"]["dispo"]]
    for c in cand:
        c["semaines"] = abs(ecart_ouvrable(cible, c["r"]["jour"])) / 5 if cible else 0
    # le plus de profs, en restant près de la date idéale ; à égalité, personne en cours ni en réunion, un jour où la section a cours
    ok.sort(key=lambda c: (len(c["r"]["dispo"]) - POIDS_SEMAINE * c["semaines"], -len(c["r"]["en_cours"]) - len(c["r"]["en_reunion"]),
                           not c["sans_cours"], -c["semaines"]), reverse=True)
    return ok, cand


def note(c):
    return len(c["r"]["dispo"]) - POIDS_SEMAINE * c["semaines"]


# Les deux périodes (autour de carnaval, autour de Pâques)
periodes = []
for nom_vac, label in VACANCES_SUIVI:
    debut = debut_conge(label)
    if not debut:
        print("   Congé introuvable dans l'Horaire :", label)
        continue
    jours_avant = avant(debut, AVANT_VAC)
    periodes.append({"vac": nom_vac, "label": label, "debut_vac": debut, "fin_vac": fin_conge(label), "cible": jours_avant[-1],
                     "jours": jours_avant + apres(fin_conge(label), APRES_VAC)})

# Décision du Directeur (03/12/2026) : « deux semaines entre deux CET, c'est pas utile ». On compte, pour chaque section,
# les semaines d'école (vacances non comptées) entre ses réunions de janvier à juin : CET d'UE (non modifiés) et CET de suivi.
# Un CET de suivi n'est ajouté que là où il reste un vrai trou : au moins ECART_MIN semaines d'école de chaque côté.
# Il est placé au milieu du trou, pour que ce soit équilibré. S'il n'y a de la place que pour un, on n'en fait qu'un.
ECART_MIN = int(os.environ.get("ECART_MIN", 15))   # jours ouvrables = 3 semaines d'école
MAX_SUIVI = 2
FIN_ANNEE = dt.date(2027, 6, 30)
TOUS_JOURS = []
_d = DES_LE
while _d <= FIN_ANNEE:
    if ouvrable(_d):
        TOUS_JOURS.append(_d)
    _d += dt.timedelta(days=1)


def sem(a, b):
    """Semaines d'école entre deux dates (vacances non comptées)."""
    return ecart_ouvrable(a, b) / 5


# Remarque du Directeur (03/12/2026) : un CET de suivi concerne tous les profs de la section, un CET d'UE seulement les profs
# de l'UE. Un CET d'UE ne compte donc comme réunion de l'équipe que s'il réunit au moins la moitié des profs de la section
# (PART_EQUIPE). Équipe = profs qui donnent cours à la section de janvier à juin (hors superviseurs de stage).
PART_EQUIPE = 0.5
ECART_PETIT_UE = 5   # CET d'UE avec peu de profs de la section : le CET de suivi n'est pas dans la même semaine
EQUIPE = {sec: sorted(set(vrais_profs([p for d, ps, st in seances_section_suivi[sec] if not st and DES_LE <= d <= FIN_ANNEE for p in ps])))
          for sec in SECTIONS_SUIVI}


def part_ue(sec, d):
    """(profs de l'équipe convoqués, taille de l'équipe) pour les CET d'UE de la section ce jour-là."""
    ue_p = {nom_horaire(p) for x in decisions if x["section"] == sec and x["date"] == d for p in x["profs"]}
    eq = EQUIPE.get(sec, [])
    return len([p for p in eq if p in ue_p]), len(eq)


# Directeur (04/12/2026) : un CET d'UE ne chevauche jamais un CET de suivi retenu (12h30 - 13h15) d'un de ses profs.
# S'il le faut, l'heure du CET d'UE est recalculée en tenant compte du CET de suivi (souvent : juste après, à 13h15).
def heure_suivi(s):
    """Heure de début d'un CET de suivi retenu : 12h30, sauf heure fixée par le Directeur (clé « heure », ex. 12:15)."""
    return h2m(s["heure"]) if s.get("heure") else HEURE_FIXE


suivis_retenus = [(D(s["date"]), set(EQUIPE.get(s["section"], [])), heure_suivi(s)) for s in dec.get("suivi_eleves", []) if s.get("section")]
groupes_ue, deplaces_ue = {}, []
for x in decisions:
    groupes_ue.setdefault(id(x["creneau"]), []).append(x)
for grp in groupes_ue.values():
    r, d = grp[0]["creneau"], grp[0]["date"]
    if r.get("heure") is None or grp[0].get("heure_fixee"):
        continue
    profs = sorted({p for x in grp for p in x["profs"]})
    pris = {}
    for dj, eq, hs in suivis_retenus:
        if dj == d:
            for p in profs:
                if nom_horaire(p) in eq or p in eq:
                    pris.setdefault(p, []).append((hs, hs + DUREE_SUIVI))
    if not any(r["heure"] < b and a < r["fin"] for v in pris.values() for a, b in v):
        continue
    r2 = creneau(d, profs, pris)
    deplaces_ue.append((grp, r["heure"], r2["heure"]))
    cles = {id(x) for x in grp}
    for x in grp:
        x["creneau"] = r2
    for z in reserve:
        if z["cle"] in cles:
            z["heure"], z["fin"] = r2["heure"], r2["fin"]
for grp, h1, h2 in deplaces_ue:
    print("   CET d'UE déplacé pour ne pas chevaucher un CET de suivi :", ", ".join(x["section"] for x in grp),
          fr(grp[0]["date"], False), m2h(h1), "->", m2h(h2) if h2 is not None else "?", grp[0]["creneau"]["dispo"])


_ue_eq = {}


def ue_equipe(sec, d):
    if (sec, d) not in _ue_eq:
        n, t = part_ue(sec, d)
        _ue_eq[(sec, d)] = bool(t) and n >= PART_EQUIPE * t
    return _ue_eq[(sec, d)]


def jalons_section(sec):
    """Réunions de l'équipe qui bornent les trous : dernier CET d'UE d'équipe avant janvier (ou début janvier),
    CET d'UE d'équipe jusqu'à fin juin, fin juin."""
    ue = sorted({x["date"] for x in decisions if x["section"] == sec and ue_equipe(sec, x["date"])})
    avant_ = [d for d in ue if d < DES_LE]
    out = [(avant_[-1], "CET d'UE") if avant_ else (DES_LE, "début janvier")]
    out += [(d, "CET d'UE") for d in ue if DES_LE <= d <= FIN_ANNEE]
    if out[-1][0] < FIN_ANNEE:
        out.append((FIN_ANNEE, "fin juin"))
    return out


POIDS_EQUILIBRE = 0.5   # s'éloigner d'une semaine du point d'équilibre « coûte » 0,5 prof


def score_suivi(c, cible):
    return len(c["r"]["dispo"]) - POIDS_EQUILIBRE * abs(sem(cible, c["r"]["jour"]))


def candidats_trou(sec, t, cible):
    # le CET de suivi concerne toute l'équipe de la section (remarque du Directeur, 03/12/2026)
    profs = EQUIPE.get(sec) or vrais_profs(profs_suivi(sec, cible)[0])
    ok, _ = chercher_suivi([sec], [d for d in TOUS_JOURS if t["a"] < d < t["b"]], profs, cible=cible)
    ok = [c for c in ok if ecart_ouvrable(t["a"], c["r"]["jour"]) >= ECART_MIN and ecart_ouvrable(c["r"]["jour"], t["b"]) >= ECART_MIN
          and len(c["r"]["dispo"]) * 2 >= len(profs)]   # moins de la moitié de l'équipe : ça ne vaut pas la peine
    return cible, profs, ok


def placer_trou(sec, t, k):
    """k CET de suivi dans le trou t, aux points d'équilibre ; renvoie [(cible, profs, ok, choisi)]."""
    if k == 0:
        return []
    listes = [candidats_trou(sec, t, apres(t["a"], round(t["g"] * j / (k + 1)))[-1]) for j in range(1, k + 1)]
    if k == 1:
        return [listes[0] + (listes[0][2][0],)] if listes[0][2] else []
    paires = [(score_suivi(c1, listes[0][0]) + score_suivi(c2, listes[1][0]), c1, c2) for c1 in listes[0][2] for c2 in listes[1][2]
              if ecart_ouvrable(c1["r"]["jour"], c2["r"]["jour"]) >= ECART_MIN]
    if not paires:
        return []
    _, c1, c2 = max(paires, key=lambda x: x[0])
    return [listes[0] + (c1,), listes[1] + (c2,)]


suivi_vac, sans_suivi, trous_section = [], [], {}
for sec in SECTIONS_SUIVI:
    jal = jalons_section(sec)
    der = max([x for x, ps, st in seances_section_suivi[sec] if not st], default=None)   # dernier cours (hors stage)
    if not der or der < apres(DES_LE, ECART_MIN)[-1]:
        sans_suivi.append((sec, f"la section n'a plus cours après le {fr(der or DES_LE, False)}"))
        continue
    cours = [d for d in TOUS_JOURS if section_jour[sec].get(d)]
    trous = [{"a": jal[i][0], "b": jal[i + 1][0], "g": ecart_ouvrable(jal[i][0], jal[i + 1][0]), "cap": MAX_SUIVI}
             for i in range(len(jal) - 1)]
    ECART_EFF[0] = ECART_MIN
    # Répartition équilibrée : chaque CET de suivi va dans le trou qui reste le plus long, s'il y laisse ECART_MIN de chaque côté.
    # Si un trou ne donne aucun jour possible (personne à midi : stages, examens), il est écarté et on recommence.
    while True:
        for t in trous:
            t["k"] = 0
        for _ in range(MAX_SUIVI):
            possibles = [t for t in trous if t["k"] < t["cap"] and t["g"] / (t["k"] + 2) >= ECART_MIN]
            if not possibles:
                break
            max(possibles, key=lambda t: t["g"] / (t["k"] + 1))["k"] += 1
        res = {id(t): placer_trou(sec, t, t["k"]) for t in trous}
        rate = [t for t in trous if len(res[id(t)]) < t["k"]]
        if not rate:
            break
        for t in rate:
            t["cap"] = t["k"] - 1
            if t["cap"] == 0:
                t["vide"] = True
    ECART_EFF[0] = ECART_UE_SUIVI
    places = []
    for t in trous:
        pl = res[id(t)]
        for cible, profs, ok, c in pl:
            autres = [x for x in ok if x is not c and all(abs(ecart_ouvrable(o[3]["r"]["jour"], x["r"]["jour"])) >= ECART_MIN
                                                          for o in pl if o[3] is not c)][:2]
            places.append({"section": sec, "best": c, "profs": profs, "stage": [], "autres": autres, "cible": cible,
                           "trou": t, "commun": None})
    # Dates retenues par le Directeur (04/12/2026, decisions_directeur.json « suivi_eleves ») : elles remplacent le calcul.
    # Le calcul reste fait pour information, mais on ne bouge plus les dates retenues ; on vérifie seulement qui est là.
    fixes = sorted((D(x["date"]), x) for x in dec.get("suivi_eleves", []) if x.get("section") == sec)
    if fixes:
        profs = EQUIPE.get(sec) or []
        calcul = {s["best"]["r"]["jour"]: s for s in places}
        places = []
        for d, x in fixes:
            r = creneau(d, profs, pris_jour(d), fixe=True, debut=heure_suivi(x))
            places.append({"section": sec, "best": {"r": r, "sans_cours": [] if section_jour[sec].get(d) else [sec]},
                           "profs": profs, "stage": [], "autres": [], "cible": d, "trou": None, "commun": None, "retenu": True,
                           "retenu_le": x.get("retenu_le", "04/12/2026"), "ecart_calcul": d not in calcul})
    places.sort(key=lambda s: s["best"]["r"]["jour"])
    for i, s in enumerate(places):
        s["rang"], s["nb"] = i + 1, len(places)
        reserve.append({"jour": s["best"]["r"]["jour"], "heure": s["best"]["r"]["heure"], "fin": s["best"]["r"]["fin"],
                        "profs": set(s["profs"]), "cle": f"suivi {sec} {i + 1}", "nom": f"CET de suivi {sec}"})
    suivi_vac += places
    # frise de la section : toutes les réunions, avec les semaines d'école entre elles
    ev = sorted([(d, l) for d, l in jal] + [(s["best"]["r"]["jour"], "CET de suivi") for s in places])
    trous_section[sec] = {"frise": ev, "nb": len(places), "vides": [t for t in trous if t.get("vide")],
                          "petits": [(d,) + part_ue(sec, d) for d in sorted({x["date"] for x in decisions if x["section"] == sec})
                                     if DES_LE <= d <= FIN_ANNEE and not ue_equipe(sec, d)]}
    if os.environ.get("DEBUG_SUIVI"):
        print("DEBUG", sec, " | ".join(f"{fr(d, False)[:5]} {l}" + (f" -{sem(d, ev[i + 1][0]):.1f}-" if i + 1 < len(ev) else "")
                                       for i, (d, l) in enumerate(ev)))
    if not places:
        der = max([x for x, ps, st in seances_section_suivi[sec] if not st], default=None)   # dernier cours (hors stage)
        grands = [t for t in trous if t["g"] >= 2 * ECART_MIN]
        if not der or all(der < apres(t["a"], ECART_MIN)[-1] for t in grands):
            pourquoi = f"la section n'a plus cours après le {fr(der, False) if der else fr(DES_LE, False)}"
        else:
            plus_long = max((sem(ev[i][0], ev[i + 1][0]) for i in range(len(ev) - 1)), default=0)
            pourquoi = f"l'équipe se voit déjà en CET d'UE, jamais plus de {plus_long:.0f} semaines d'école sans réunion"
            if trous_section[sec]["vides"]:
                pourquoi += " ; le trou du " + ", du ".join(f"{fr(t['a'], False)[:5]} au {fr(t['b'], False)[:5]}" for t in trous_section[sec]["vides"]) \
                            + " tombe pendant les stages et examens : personne à l'IFC à midi"
        sans_suivi.append((sec, pourquoi))

print(f"CET de suivi à 12h30, équilibrés (au moins {ECART_MIN // 5} semaines d'école de chaque côté) :")
for s in suivi_vac:
    r = s["best"]["r"]
    print(f"   {s['section']:8} {s['rang']}/{s['nb']} {fr(r['jour'], False)} {len(r['dispo'])}/{len(s['profs'])}"
          f" | manquent : {', '.join(p for p in s['profs'] if p not in r['dispo'])}")
for sec, pourquoi in sans_suivi:
    print(f"   {sec:8} pas de CET de suivi : {pourquoi}")


# ------------------------------------------------------------------ CET de suivi : ce qui bloque (demande du 03/12/2026)
# Uniquement les CET de suivi des élèves (les CET d'UE sont réglés avec le Directeur et ne sont pas revus ici).


def qui_reunion(d, p, sauf, t=HEURE_FIXE):
    for z in reserve:
        if z["jour"] == d and z["cle"] != sauf and p in z["profs"] and z["heure"] < t + DUREE_SUIVI and t < z["fin"]:
            return f"{z['nom']} à {m2h(z['heure'])}"
    return "une autre réunion"


problemes = []
for s in suivi_vac:
    b, cle = s["best"], f"suivi {s['section']} {s['rang']}"
    nom = f"CET de suivi {s['section']}" + (f" ({'1er' if s['rang'] == 1 else str(s['rang']) + 'e'})" if s["nb"] > 1 else "")
    quoi, gravite, solutions = [], None, []
    if True:
        r, n, tot = b["r"], len(b["r"]["dispo"]), len(s["profs"])
        for p in r["en_reunion"]:
            quoi.append(f"{p} est déjà convoqué ce jour-là : {qui_reunion(r['jour'], p, cle, r['heure'])}")
            gravite = "bloque"
        if r["en_cours"]:
            quoi.append(f"{', '.join(r['en_cours'])} {'donne' if len(r['en_cours']) == 1 else 'donnent'} cours entre {m2h(r['heure'])} et {m2h(r['fin'])}")
            gravite = "bloque"
        if r["absents"]:
            quoi.append(f"{', '.join(r['absents'])} {'est absent' if len(r['absents']) == 1 else 'sont absents'} ce jour-là (Horaire)")
            gravite = "bloque"
        pas_la = sorted([p for p in r["pas_la"] if p not in r["absents"]] + r["loin"])
        if n * 2 < tot:
            quoi.append(f"seulement {n} prof{'s' if n > 1 else ''} sur {tot} à l'IFC à midi" + (f" (pas là : {', '.join(pas_la)})" if pas_la else ""))
            gravite = "bloque"
        elif pas_la:
            quoi.append(f"{', '.join(pas_la)} {'doit' if len(pas_la) == 1 else 'doivent'} venir exprès ({n}/{tot} sur place)")
            gravite = gravite or "prevenir"
    if not gravite:
        continue
    if gravite == "bloque":
        # 1) une réunion commune avec la section sœur, si elle fait mieux
        if s["commun"]:
            rc_ = s["commun"]["c"]["r"]
            autre = [x for x in s["commun"]["avec"] if x != s["section"]][0]
            if len(rc_["dispo"]) / len(s["commun"]["profs"]) > (n / tot if tot else 0):
                solutions.append(f"un CET de suivi commun avec {autre} le {fr(rc_['jour'])} : {len(rc_['dispo'])}/{len(s['commun']['profs'])} profs des deux sections")
        if not solutions:
            solutions.append("pas de meilleur jour à 12h30 : garder ce jour et convoquer les autres exprès")
    problemes.append({"jour": r["jour"], "nom": nom, "gravite": gravite, "quoi": quoi, "solutions": solutions})

print(f"CET de suivi qui bloquent : {sum(p['gravite'] == 'bloque' for p in problemes)} | à prévenir : {sum(p['gravite'] == 'prevenir' for p in problemes)}")
for p in problemes:
    print(f"   {({'bloque': 'BLOQUE ', 'prevenir': 'PREVENIR', 'info': 'PAS DE CET'})[p['gravite']]} {fr(p['jour'], False)} {p['nom']}")
    for q in p["quoi"]:
        print("            -", q)
    for q in p["solutions"]:
        print("            =>", q)

# ------------------------------------------------------------------ HTML
BADGE = {"conforme": ("ok", "Conforme"), "partiel": ("warn", "À préciser"), "trop_tot": ("ko", "Trop tôt"),
         "tardif": ("warn", "Tardive"), "absent": ("na", "Pas de date"), "illisible": ("na", "À vérifier"),
         "hors_excel": ("na", "Hors proposition"), "a_deplacer": ("ko", "À déplacer")}


def badge(code):
    cls, txt = BADGE[code]
    return f'<span class="b b-{cls}">{txt}</span>'


AUJOURDHUI = dt.date.today()


def passe(d):
    return ' <span class="b b-na">Passé</span>' if d < AUJOURDHUI else ""


def statut_badge(s):
    return {"définitif": '<span class="b b-def">Définitif</span>', "provisoire": '<span class="b b-prov">Provisoire</span>',
            "mixte": '<span class="b b-prov">En partie provisoire</span>'}[s]


def quand(r):
    """Ma proposition : jour + heure."""
    if not r:
        return "-"
    return f"<span class='cet-date'>{fr(r['jour'])}</span><div class='heure'>{heure_txt(r)}</div>"


def profs_txt(r):
    if not r:
        return "-"
    n, parts = r["total"], []
    if r["dispo"]:
        parts.append(f"<strong class='ok-t'>{len(r['dispo'])}/{n} disponibles</strong> : {e(', '.join(r['dispo']))}")
        if r["avant"]:
            parts.append(f"<span class='muted'>juste avant leur cours : {e(', '.join(r['avant']))}</span>")
    else:
        parts.append(f"<strong class='ko-t'>0/{n} : aucun n'a cours ce jour-là</strong>")
    if r["en_cours"]:
        parts.append(f"<span class='muted'>en cours à cette heure : {e(', '.join(r['en_cours']))}</span>")
    if r.get("en_reunion"):
        parts.append(f"<span class='muted'>dans une autre réunion à cette heure : {e(', '.join(r['en_reunion']))}</span>")
    if r.get("loin"):
        parts.append(f"<span class='muted'>à l'IFC ce jour-là, mais pas autour de midi : {e(', '.join(r['loin']))}</span>")
    pas_la = [p for p in r["pas_la"] if p not in r["absents"]]
    if pas_la:
        parts.append(f"<span class='muted'>pas à l'IFC ce jour-là : {e(', '.join(pas_la))}</span>")
    if r["absents"]:
        parts.append(f"<span class='muted'>absents (Horaire) : {e(', '.join(r['absents']))}</span>")
    return "<br>".join(parts)


def alt_txt(c):
    a = c.get("alt")
    if not a:
        return ""
    return (f"<div class='note'>Second choix, hors fenêtre de {FENETRE} jours : {fr(a['jour'])} {heure_txt(a)} "
            f"({len(a['dispo'])}/{a['total']} profs : {e(', '.join(a['dispo']))})</div>")


def alt_court(c):
    a = c.get("alt")
    if not a:
        return ""
    return f" · 2e choix : {fr(a['jour'], False)} {heure_txt(a)} ({len(a['dispo'])}/{a['total']})"


def options_txt(opts):
    if not opts:
        return '<span class="muted">-</span>'
    return "<br>".join(f"{fr(r['jour'])} {heure_txt(r) if r['heure'] is not None else ''} <span class='muted'>({len(r['dispo'])}/{r['total']})</span>" for r in opts)


qualif = [s for s in SECTIONS_QUALIF if any(k[0] == s for k in ues)]
autres = [s for s in ordre_sections if s not in qualif and any(k[0] == s for k in ues)]
compte = collections.Counter(u["v_code"] for u in ues.values() if u["section"] in qualif)
n_ue_q = sum(1 for u in ues.values() if u["section"] in qualif)
cets_q = [c for c in cets if c["section"] in qualif]

o = []
w = o.append
w("""<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CET 2026-2027 - proposition de calendrier</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Expletus+Sans:wght@400;700&family=Montserrat:ital,wght@0,300;0,400;0,600;1,300&display=swap" rel="stylesheet">
<style>
:root{--teal:#00928E;--profond:#006B68;--nuit:#004A47;--pale:#E0F4F3;--fond:#F7F5F2;--texte:#2C2C2C;--gris:#6B6B6B;--sable:#E8DCC8;
--ok:#1E7F4F;--okf:#E3F3EA;--ko:#B3261E;--kof:#FBE6E4;--warn:#8A5A00;--warnf:#FFF1D6;}
*{box-sizing:border-box}
body{margin:0;background:var(--fond);color:var(--texte);font:14px/1.5 Montserrat,Segoe UI,Arial,sans-serif}
h1,h2,h3{font-family:"Expletus Sans",Montserrat,sans-serif;color:var(--nuit);margin:0}
h1{font-weight:700;font-size:28px}
h2{font-weight:700;font-size:20px;margin:36px 0 12px;padding-bottom:6px;border-bottom:3px solid var(--teal)}
h3{font-weight:400;font-size:17px;margin:0 0 8px}
header{background:var(--nuit);color:#fff;padding:28px 40px 22px}
header h1{color:#fff}
header p{margin:6px 0 0;color:#cfe9e7;font-weight:300}
main{max-width:1500px;margin:0 auto;padding:10px 40px 60px}
.cartes{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-top:18px}
.carte{background:#fff;border-radius:10px;padding:14px 16px;border-left:5px solid var(--teal)}
.carte .n{font:700 28px "Expletus Sans",sans-serif;color:var(--profond)}
.carte .l{font-weight:600;font-size:12px;color:var(--gris);text-transform:uppercase;letter-spacing:.03em}
.carte.ko{border-left-color:var(--ko)} .carte.ko .n{color:var(--ko)}
.carte.warn{border-left-color:#D99A00} .carte.ok{border-left-color:var(--ok)} .carte.ok .n{color:var(--ok)}
.regles{background:var(--pale);border-radius:10px;padding:14px 18px;margin-top:16px}
.regles ul{margin:6px 0 0;padding-left:18px}
.filtres{position:sticky;top:0;z-index:5;background:var(--fond);padding:10px 0;display:flex;gap:14px;flex-wrap:wrap;align-items:center;border-bottom:1px solid var(--sable)}
.filtres label{font-weight:600;font-size:12px;color:var(--gris)}
select,button{font:inherit;padding:5px 10px;border:1px solid #c9c4bb;border-radius:6px;background:#fff}
button{cursor:pointer;background:var(--teal);color:#fff;border-color:var(--teal);font-weight:600}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:10px;overflow:hidden;margin-bottom:8px}
th{background:var(--profond);color:#fff;font-weight:600;font-size:12px;text-align:left;padding:8px 10px;vertical-align:bottom}
td{padding:8px 10px;border-top:1px solid #ece8e1;vertical-align:top}
tr.sep td{background:var(--pale);font-weight:600;color:var(--nuit)}
.muted{color:var(--gris);font-size:12px}
.leg{font-weight:300;font-style:italic;color:var(--gris);font-size:12px}
.b{display:inline-block;padding:2px 8px;border-radius:999px;font-weight:600;font-size:11.5px;white-space:nowrap}
.b-ok{background:var(--okf);color:var(--ok)} .b-ko{background:var(--kof);color:var(--ko)}
.b-warn{background:var(--warnf);color:var(--warn)} .b-na{background:#EEEBE6;color:var(--gris)}
.b-def{background:var(--teal);color:#fff} .b-prov{background:var(--sable);color:var(--nuit)}
.date{font-weight:600;white-space:nowrap}
.cet-date{font:700 15px "Expletus Sans",sans-serif;color:var(--profond);white-space:nowrap}
.section{background:#fff;border-radius:12px;padding:18px 20px;margin:18px 0;box-shadow:0 1px 0 #e6e1d8}
.section table{border:1px solid #ece8e1}
.cours{margin:4px 0 0;padding-left:16px;font-size:12px;color:var(--gris)}
.note{font-size:12px;color:var(--warn);margin-top:4px}
.code{font-weight:600;color:var(--nuit);white-space:nowrap}
.heure{font-weight:600;color:var(--nuit);white-space:nowrap}
.ok-t{color:var(--ok)} .ko-t{color:var(--ko)}
td.moi{background:#F1FAF9}
th.moi{background:var(--teal)}
.cetbloc{border-left:4px solid var(--teal);padding:8px 12px;margin:10px 0;background:var(--pale);border-radius:0 8px 8px 0}
.cetbloc.prov{border-left-color:#C9A96E;background:#F6F0E5}
footer{color:var(--gris);font-size:12px;margin-top:40px}
@media print{@page{size:A4 landscape;margin:10mm} body{background:#fff;font-size:11px} header{padding:12px 16px}
.filtres{display:none} main{padding:0 8px} .section{box-shadow:none;border:1px solid #ddd;page-break-inside:avoid} h2{page-break-after:avoid}
th{background:#006B68 !important;color:#fff !important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.b{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>""")
w(f"""<header><h1>Conseils des études 2026-2027</h1>
<p>Proposition de calendrier, établie le {fr_long(dt.date.today())} à partir de GIPS (base modifiée le {fr(D(g['meta']['baseModifieeLe']), False)} à {g['meta']['baseModifieeLe'][11:16]}) et de l'Horaire (mis à jour le {fr(D(h.get('maj')), False)} à {(h.get('maj') or '')[11:16]}). Comparée à la proposition du secrétariat (« {e(os.path.basename(EXCEL))} »).</p></header><main>""")

# Synthèse
tot_q = [u for u in ues.values() if u["section"] in qualif and u["v_code"] == "trop_tot"]
entre = [u for u in tot_q if u["s2"] and u["s1"] and all(u["s1"] <= d <= u["s2"][-1] for d in u["v_dates"] if ouvrable(d))]
exemples = []
for code_ex, sec_ex in (("4EAC1-2-A", "Educ BF"), ("4EDDM-1-A", "Educ 1A"), ("4EAC1-1-A", "Educ 1A")):
    u = ues.get((sec_ex, code_ex))
    if u and u.get("cet") and u["xl"]:
        exemples.append(f"<li>{e(sec_ex)}, {e(code_ex)} : proposé le {e(', '.join(u['xl']['S']))}, 2e session le "
                        f"{', '.join(fr(d, False) for d in u['s2'])}. CET possible à partir du {fr(u['fenetre'][0], False)} ; proposé : {fr(u['cet']['date'])}.</li>")
constat = (f"""<div class="regles" style="background:#FBE6E4"><strong>Ce qui ne va pas dans la proposition du secrétariat</strong>
<p style="margin:6px 0">{len(tot_q)} dates sur {n_ue_q - compte['hors_excel']} tombent trop tôt. Pour {len(entre)} d'entre elles, la date est placée entre le dernier cours (1re session) et la 2e session : le CET a été calé sur la 1re session, alors qu'il doit suivre la 2e. Exemples :</p>
<ul>{''.join(exemples)}</ul></div>""")

w(f"""<h2>En bref</h2>
<div class="cartes">
<div class="carte"><div class="n">{n_ue_q}</div><div class="l">UE analysées (sections qualifiantes)</div></div>
<div class="carte ok"><div class="n">{compte['conforme']}</div><div class="l">Dates du secrétariat conformes</div></div>
<div class="carte ko"><div class="n">{compte['trop_tot']}</div><div class="l">Dates trop tôt</div></div>
<div class="carte warn"><div class="n">{compte['tardif'] + compte['partiel']}</div><div class="l">Tardives ou à préciser</div></div>
<div class="carte"><div class="n">{compte['absent'] + compte['illisible']}</div><div class="l">Sans date ou illisibles</div></div>
<div class="carte"><div class="n">{len(cets_q)}</div><div class="l">CET proposés (dont {sum(1 for c in cets_q if c['statut'] != 'définitif')} provisoires)</div></div>
</div>
{constat}
<div class="regles"><strong>Règles appliquées</strong>
<ul>
<li>Un CET d'UE se tient après la 2e session de l'UE, dans les {FENETRE} jours ouvrables qui suivent (week-ends et congés de l'Horaire exclus).</li>
<li>La 1re session est la dernière séance de cours de l'UE dans l'Horaire. La 2e session est la dernière séance « 2e session » rattachée à l'UE.</li>
<li>Si aucune 2e session n'est encodée, la date est provisoire : elle suit la 1re session (ou la fin du stage) et devra être revue quand la 2e session sera fixée.</li>
<li>Les UE d'une même section dont les fenêtres se recoupent partagent un seul CET.</li>
<li>Jour et heure : je lis l'horaire de chaque prof concerné (absences comprises) et je cherche un créneau de {DUREE_CET} minutes où il est sur place sans être en cours, de préférence juste avant son cours (cours à 13h15, CET à 12h45) ou juste après. Je garde le jour et l'heure où le plus de profs sont disponibles.</li>
<li>CET de suivi : les profs concernés sont ceux qui donnent cours à la section dans les {MARGE_SUIVI} jours autour de la date. Je cherche le meilleur jour dans la semaine proposée par le secrétariat (ou autour du milieu de la période), hors examen et à l'écart des CET d'UE.</li>
<li>Dates et cours : l'Horaire fait foi. GIPS donne la composition des UE et sert de contrôle.</li>
<li>Les CET dont la date est déjà passée au {fr(AUJOURDHUI, False)} sont marqués « Passé » : ils servent de contrôle (le conseil a-t-il bien eu lieu après la 2e session ?).</li>
</ul></div>""")

# Filtres
w("""<div class="filtres"><label>Section <select id="fSection"><option value="">Toutes</option>""")
for s in qualif + autres:
    w(f'<option value="{e(s)}">{e(s)}</option>')
w("""</select></label><label>Verdict <select id="fVerdict"><option value="">Tous</option>
<option value="trop_tot">Trop tôt</option><option value="tardif">Tardive</option><option value="partiel">À préciser</option>
<option value="conforme">Conforme</option><option value="absent">Pas de date</option><option value="illisible">À vérifier</option><option value="hors_excel">Hors proposition</option></select></label>
<label><input type="checkbox" id="fAutres"> afficher les autres sections (langues, alpha, Actiris, BAPA)</label>
<button onclick="window.print()">Imprimer</button></div>""")

# Mes propositions, section par section (écrites à part, placées en tête de page)
o_principal = o
o = []
w = o.append
w(f"""<h2 id="propositions">Ma proposition de calendrier des CET</h2>
<p class="leg">CET d'UE (après la 2e session) et CET de suivi des élèves, à partir d'aujourd'hui ({fr(AUJOURDHUI, False)}), avec le jour et l'heure où les profs concernés sont là. Vue d'ensemble, puis détail par section avec la date du secrétariat en regard. Les CET passés sont dans le calendrier complet plus bas.</p>
<table><thead><tr><th>Section</th><th class="moi">CET d'UE : ma proposition</th><th class="moi">CET de suivi : ma proposition</th></tr></thead><tbody>""")


def suivis_section(sec):
    """Mes CET de suivi d'une section : ceux calés sur la semaine du secrétariat, puis ceux que j'ajoute."""
    out = [("sec", r) for r in suivis if r["section"] == sec and r.get("creneau") and r["proposition"] >= AUJOURDHUI]
    out += [("moi", r) for r in mes_suivis if r["section"] == sec and not r["secretariat"]]
    return sorted(out, key=lambda x: x[1]["creneau"]["jour"])


for sec in qualif:
    ue_d = [c for c in cets if c["section"] == sec and c["date"] >= AUJOURDHUI]
    ue_txt = "<br>".join(f"<span class='date'>{fr(c['date'])}</span> <span class='heure'>{heure_txt(c['creneau'])}</span> <span class='muted'>({e(', '.join(v['code'].split('-')[0] for v in c['ues']))}){' provisoire' if c['statut'] != 'définitif' else ''} · {len(c['creneau']['dispo'])}/{c['creneau']['total']} profs{alt_court(c)}</span>" for c in ue_d) or '<span class="muted">aucun</span>'
    su = suivis_section(sec)
    su_txt = "<br>".join(f"<span class='date'>{fr(r['creneau']['jour'])}</span> <span class='heure'>{heure_txt(r['creneau'])}</span> <span class='muted'>· {len(r['creneau']['dispo'])}/{r['creneau']['total']} profs{' (au lieu de : ' + e(r['texte']) + ')' if k == 'sec' else ' (ajout)'}</span>" for k, r in su) or '<span class="muted">aucun (CET d\'UE assez rapprochés)</span>'
    w(f"<tr data-section='{e(sec)}' data-q='1'><td><strong>{e(sec)}</strong></td><td class='moi'>{ue_txt}</td><td class='moi'>{su_txt}</td></tr>")
w("</tbody></table>")

for sec in qualif:
    lignes = []
    for c in cets:
        if c["section"] != sec or c["date"] < AUJOURDHUI:
            continue
        sec_d = []
        for v in c["ues"]:
            if v["xl"] and v["xl"]["S"]:
                sec_d.append(f"{e(', '.join(v['xl']['S']))} {badge(v['v_code'])}")
        apres_txt = "<br>".join(f"{e(v['code'].split('-')[0])} : {'2e session' if v['s2'] else ('fin du stage' if v['nature'] == 'stage' else ('fin de l’épreuve' if v['nature'] == 'ei' else 'dernier cours'))} {fr(v['ref'], False)}" for v in c["ues"])
        ete = '<div class="note">En été : vérifier la présence des profs.</div>' if c['ete'] else ''
        lignes.append((c["date"], f"""<tr><td><span class="b b-def" style="background:var(--profond)">CET d'UE</span></td>
<td>{'<br>'.join(f"<span class='code'>{e(v['code'])}</span> {e(v['titre'])}" for v in c['ues'])}</td><td class="muted">{apres_txt}</td>
<td>{'<br>'.join(sec_d) or '<span class="muted">-</span>'}</td><td class="moi">{quand(c['creneau'])}{alt_txt(c)}{ete}</td><td>{profs_txt(c['creneau'])}</td><td>{statut_badge(c['statut'])}</td></tr>"""))
    for k, r in suivis_section(sec):
        if k == "sec":
            sec_cell = f"{e(r['texte'])}<br>{badge(r['verdict'])}" + (f"<div class='muted'>{e(r['detail'])}</div>" if r['verdict'] != 'conforme' else '')
            apres_txt = "meilleur jour de la semaine proposée"
        else:
            sec_cell = '<span class="muted">aucune date dans cette période</span>'
            apres_txt = f"milieu de la période du {fr(r['de'], False)} au {fr(r['a'], False)}"
        autres_html = f"<div class='muted' style='margin-top:4px'>Autres jours possibles :<br>{options_txt(r['options'])}</div>" if r.get("options") else ""
        lignes.append((r["creneau"]["jour"], f"""<tr><td><span class="b b-prov">CET de suivi</span></td><td>Suivi des élèves</td><td class="muted">{apres_txt}</td>
<td>{sec_cell}</td><td class="moi">{quand(r['creneau'])}{autres_html}</td><td>{profs_txt(r['creneau'])}</td><td></td></tr>"""))
    if not lignes:
        w(f'<div class="section" data-section="{e(sec)}" data-q="1"><h3>{e(sec)}</h3><p class="muted">Plus aucun CET à venir (toutes les UE sont terminées).</p></div>')
        continue
    w(f"""<div class="section" data-section="{e(sec)}" data-q="1"><h3>{e(sec)}</h3>
<table><thead><tr><th>Type</th><th>UE</th><th>Après</th><th>Date du secrétariat</th><th class="moi">Ma proposition (jour et heure)</th><th>Profs concernés</th><th>Statut</th></tr></thead><tbody>
{''.join(x for _, x in sorted(lignes, key=lambda t: t[0]))}</tbody></table></div>""")

bloc_propositions = "\n".join(o)
o = o_principal
w = o.append

# Calendrier proposé
w(f"""<h2>Calendrier complet des CET d'UE (ordre chronologique)</h2>
<p class="leg">Ordre chronologique, y compris les CET déjà passés. « Définitif » : toutes les 2e sessions concernées sont encodées dans l'Horaire.</p>
<table><thead><tr><th>N°</th><th>Section</th><th>UE concernées</th><th>Après</th><th>Date du secrétariat</th><th class="moi">Ma proposition (jour et heure)</th><th>Profs de ces UE</th><th>Statut</th></tr></thead><tbody>""")
mois_prec = None
for c in cets:
    q = c["section"] in qualif
    m = (c["date"].year, c["date"].month)
    if m != mois_prec:
        w(f'<tr class="sep" data-mois="1"><td colspan="8">{NOMS_MOIS[m[1]].capitalize()} {m[0]}</td></tr>')
        mois_prec = m
    ues_txt = "<br>".join(f"<span class='code'>{e(v['code'])}</span> {e(v['titre'])}" for v in c["ues"])
    base = "<br>".join(f"{'2e session' if v['s2'] else ('fin du stage' if v['nature'] == 'stage' else 'dernier cours')} {fr(v['ref'], False)}" for v in c["ues"])
    sec_txt = []
    for v in c["ues"]:
        if v["xl"] and v["xl"]["S"]:
            sec_txt.append(f"{e(', '.join(v['xl']['S']))} {badge(v['v_code'])}")
        elif v["xl"]:
            sec_txt.append(badge("absent"))
        else:
            sec_txt.append(badge("hors_excel"))
    ete = '<div class="note">En été : vérifier la présence des profs.</div>' if c["ete"] else ""
    autres_j = ", ".join(fr(d, False) for d in c["jours"] if d != c["date"])
    w(f"""<tr data-section="{e(c['section'])}" data-q="{1 if q else 0}" data-verdicts="{' '.join(v['v_code'] for v in c['ues'])}">
<td class="code">{c['id']}</td><td><strong>{e(c['section'])}</strong></td><td>{ues_txt}</td><td class="muted">{base}</td>
<td>{'<br>'.join(sec_txt)}</td><td class="moi">{quand(c['creneau'])}<div class="muted">autres jours possibles : {autres_j or '-'}</div>{alt_txt(c)}{ete}</td>
<td>{profs_txt(c['creneau'])}</td><td>{statut_badge(c['statut'])}{passe(c['date'])}</td></tr>""")
w("</tbody></table>")

# Fiches par section
w("""<h2>Détail par section et par UE</h2>
<p class="leg">Pour chaque UE : les cours (GIPS), les dates réelles (Horaire), la date du secrétariat et ma proposition.</p>""")
for sec in qualif + autres:
    q = sec in qualif
    liste = [u for (s, c), u in ues.items() if s == sec]
    if not liste:
        continue
    secxl = sorted({u["xl"]["section_xl"] for u in liste if u["xl"]})
    w(f"""<div class="section" data-section="{e(sec)}" data-q="{1 if q else 0}"><h3>{e(sec)}</h3>
<div class="muted">{'Dans l\'Excel : ' + e(', '.join(secxl)) if secxl else 'Section absente de la proposition du secrétariat'}</div>""")
    for c in [c for c in cets if c["section"] == sec]:
        w(f"""<div class="cetbloc{' prov' if c['statut'] != 'définitif' else ''}"><strong>{c['id']} : {fr_long(c['date'])}, {heure_txt(c['creneau'])}</strong> {statut_badge(c['statut'])}{passe(c['date'])}
<span class="muted"> · UE : {', '.join(e(v['code']) for v in c['ues'])} · {len(c['creneau']['dispo'])}/{c['creneau']['total']} profs disponibles{' : ' + e(', '.join(c['creneau']['dispo'])) if c['creneau']['dispo'] else ''}</span></div>""")
    w("""<table><thead><tr><th>UE</th><th>Cours (GIPS) et profs</th><th>GIPS début / fin</th><th>Horaire 1re / dernière séance</th><th>1re session<br>(dernier cours)</th><th>2e session<br>(Horaire)</th><th>Fenêtre du CET</th><th>Secrétariat</th><th class="moi">Ma proposition</th></tr></thead><tbody>""")
    for u in sorted(liste, key=lambda u: (u["ref"] or dt.date(2100, 1, 1), u["code"])):
        cours = u["gips_cours"]
        if cours:
            ct = "".join(f"<li>{e(c['cours'])} <span class='muted'>({c['periodes']} p.{', ' + e(', '.join(c['profs'])) if c['profs'] else ''})</span></li>" for c in cours)
        else:
            ct = "".join(f"<li>{e(c['nom'])} <span class='muted'>({e(', '.join(c['profs']))})</span></li>" for c in u["cours_h"])
        gdates = f"{fr(D(u['gips']['debut']), False)}<br>{fr(D(u['gips']['fin']), False)}" if u["gips"] else '<span class="b b-ko">Absente de GIPS</span>'
        hdates = f"{fr(u['debut_h'], False)}<br>{fr(u['fin_h'], False)}" if u["debut_h"] else '<span class="muted">aucune séance</span>'
        s2 = "<br>".join(fr(d) for d in u["s2"]) if u["s2"] else '<span class="muted">non encodée</span>'
        fen = f"{fr(u['fenetre'][0], False)} au {fr(u['fenetre'][-1], False)}" if u["fenetre"] else "-"
        sec_cell = (f"{e(', '.join(u['xl']['S']))}<br>{badge(u['v_code'])}<div class='muted'>{e(u['v_texte'])}</div>" if u["xl"] and u["xl"]["S"]
                    else badge(u["v_code"]))
        cet = u.get("cet")
        prop = f"{quand(cet['creneau'])}<div class='muted'>{cet['id']} · {len(cet['creneau']['dispo'])}/{cet['creneau']['total']} profs</div>{alt_txt(cet)}{statut_badge(u['statut'])}" if cet else "-"
        notes = "".join(f"<div class='note'>{e(n)}</div>" for n in u["notes"])
        ins = f" · {u['inscrits']} inscrits" if u.get("inscrits") else ""
        w(f"""<tr data-verdict="{u['v_code']}"><td><span class="code">{e(u['code'])}</span><div>{e(u['titre'])}</div><div class="muted">{e(u['officiel'] or '')}{ins}</div>{notes}</td>
<td><ul class="cours">{ct}</ul></td><td class="date">{gdates}</td><td class="date">{hdates}</td><td class="date">{fr(u['s1']) if u['s1'] else '-'}</td>
<td class="date">{s2}</td><td class="date">{fen}</td><td>{sec_cell}</td><td class="moi">{prop}</td></tr>""")
    w("</tbody></table></div>")

# Suivi des élèves
w(f"""<h2>CET de suivi des élèves</h2>
<p class="leg">Ces CET ne dépendent d'aucune UE. Pour chaque date du secrétariat, je vérifie qu'elle est possible, puis je cherche dans la même semaine le jour et l'heure où le plus de profs de la section sont là (profs qui donnent cours à la section dans les {MARGE_SUIVI} jours autour). Contraintes : la section a cours, pas d'examen, au moins {ECART_SUIVI} jours ouvrables d'écart avec un CET d'UE.</p>
<table><thead><tr><th>Section</th><th>Date du secrétariat</th><th>Contrôle</th><th class="moi">Ma proposition (jour et heure)</th><th>Profs de la section</th><th>Autres jours possibles</th><th>Place dans la période</th></tr></thead><tbody>""")
for r in sorted(suivis, key=lambda r: (SECTIONS_QUALIF.index(r["section"]) if r["section"] in SECTIONS_QUALIF else 99, r["dates"][0] if r["dates"] else dt.date(2100, 1, 1))):
    cr = r.get("creneau")
    p = cr["jour"] if cr else None
    av, ap = r.get("entre", (None, None))
    place = []
    if p and av:
        place.append(f"{ecart_ouvrable(av['date'], p)} j. ouvrables après le {av['id']} ({fr(av['date'], False)})")
    if p and ap:
        place.append(f"{ecart_ouvrable(p, ap['date'])} j. ouvrables avant le {ap['id']} ({fr(ap['date'], False)})")
    w(f"""<tr data-section="{e(r['section'])}" data-q="1"><td><strong>{e(r['section'])}</strong><div class="muted">{e(r['section_xl'])}</div></td>
<td>{e(r['texte'])}</td><td>{badge(r['verdict'])}<div class="muted">{e(r['detail'])}</div></td>
<td class="moi">{quand(cr)}{passe(p) if p else ''}</td><td>{profs_txt(cr)}</td><td>{options_txt(r.get('options'))}</td><td class="muted">{'<br>'.join(place) or '-'}</td></tr>""")
w("</tbody></table>")

w(f"""<h3 style="margin-top:22px">CET de suivi que j'ajoute</h3>
<p class="leg">Périodes d'au moins {PERIODE_MIN} jours ouvrables sans CET d'UE dans la section : un CET de suivi vers le milieu, au jour et à l'heure où le plus de profs de la section sont là.</p>
<table><thead><tr><th>Section</th><th>Période couverte</th><th>Date du secrétariat dans cette période</th><th class="moi">Ma proposition (jour et heure)</th><th>Profs de la section</th><th>Autres jours possibles</th></tr></thead><tbody>""")
for r in mes_suivis:
    w(f"""<tr data-section="{e(r['section'])}" data-q="1"><td><strong>{e(r['section'])}</strong></td>
<td class="muted">du {fr(r['de'], False)} au {fr(r['a'], False)} ({r['n']} j. ouvrables)</td><td>{e(r['secretariat']) or '<span class="muted">aucune</span>'}</td>
<td class="moi">{quand(r['creneau'])}</td><td>{profs_txt(r['creneau'])}</td><td>{options_txt(r.get('options'))}</td></tr>""")
w("</tbody></table>")

# Écarts
w("""<h2>Écarts entre GIPS et l'Horaire</h2>
<p class="leg">À corriger dans l'un ou l'autre. Les écarts de plus de 7 jours sont en rouge.</p>
<table><thead><tr><th>Section</th><th>UE</th><th>Écart</th></tr></thead><tbody>""")
for sec, code, titre, txt, niv in sorted(ecarts, key=lambda x: (-x[4], ordre_sections.index(x[0]) if x[0] in ordre_sections else 99, x[1])):
    q = sec in qualif
    w(f"""<tr data-section="{e(sec)}" data-q="{1 if q else 0}"><td>{e(sec)}</td><td><span class="code">{e(code)}</span> <span class="muted">{e(titre)}</span></td>
<td>{'<span class="b b-ko">' if niv >= 2 else ''}{e(txt)}{'</span>' if niv >= 2 else ''}</td></tr>""")
w("</tbody></table>")
if gips_seuls:
    w("""<h3 style="margin-top:18px">UE organisées dans GIPS mais absentes de l'Horaire</h3><table><thead><tr><th>Groupe GIPS</th><th>UE</th><th>Promotion</th><th>Début</th><th>Fin</th><th>Inscrits</th></tr></thead><tbody>""")
    for gi, cl, lib, pr, de, fi, ins in gips_seuls:
        w(f"<tr><td class='code'>{e(gi)}</td><td><span class='code'>{e(cl)}</span> {e(lib)}</td><td>{e(pr)}</td><td class='date'>{fr(D(de), False)}</td><td class='date'>{fr(D(fi), False)}</td><td>{e(ins or '')}</td></tr>")
    w("</tbody></table>")

# Points à vérifier
w("""<h2>Points à vérifier</h2><table><thead><tr><th>Où</th><th>Quoi</th></tr></thead><tbody>""")
for sec, d, lib, motif in s2_orphelines:
    w(f"<tr data-section='{e(sec)}' data-q='{1 if sec in qualif else 0}'><td>Horaire, {e(sec)}</td><td>Séance « 2e session » du {fr(d)} ({e(lib)}) non rattachée : {e(motif)}.</td></tr>")
for secx, code, titre, ligne, motif in xl_orphelines:
    w(f"<tr><td>Excel, ligne {ligne}</td><td>{e(secx)} · <span class='code'>{e(code)}</span> {e(titre)} : {e(motif)}.</td></tr>")
for (s, c), u in ues.items():
    if s in qualif and not u["xl"]:
        w(f"<tr data-section='{e(s)}' data-q='1'><td>Excel</td><td>{e(s)} · <span class='code'>{e(c)}</span> {e(u['titre'])} : UE de l'Horaire absente de la proposition du secrétariat.</td></tr>")
w("</tbody></table>")

w("""<h3 style="margin-top:18px">Rattachement des 2e sessions encodées sans UE</h3><p class="leg">Libellé de la séance dans l'Horaire et UE retenues.</p>
<table><thead><tr><th>Section</th><th>Libellé dans l'Horaire</th><th>UE</th></tr></thead><tbody>""")
for (sec, lib), cls in s2_regles.items():
    w(f"<tr data-section='{e(sec)}' data-q='{1 if sec in qualif else 0}'><td>{e(sec)}</td><td>{e(lib)}</td><td>{e(', '.join(sorted(cls)) or 'non reconnu')}</td></tr>")
w("</tbody></table>")
if ues_exclues:
    w("<p class='leg'>Non concernés par un CET d'UE : " + e("; ".join(sorted({f'{c} ({m})' for s, c, n, m in ues_exclues}))) + ".</p>")

w(f"""<footer>Généré par <code>Donnees\\scripts\\analyser_cet.py</code>. Sources lues sans modification : GIPS ({e(os.path.basename(g['meta']['base']))}), Horaire (02. Horaire\\Prive\\donnees.js), {e(os.path.basename(EXCEL))}.</footer></main>
<script>
const fS=document.getElementById('fSection'),fV=document.getElementById('fVerdict'),fA=document.getElementById('fAutres');
function filtrer(){{
  const s=fS.value,v=fV.value,a=fA.checked;
  document.querySelectorAll('[data-section]').forEach(el=>{{
    let ok=(!s||el.dataset.section===s)&&(a||s||el.dataset.q!=='0');
    if(ok&&v){{ if(el.classList.contains('section')) ok=!!el.querySelector('tr[data-verdict="'+v+'"]');
      else if(el.dataset.verdicts!==undefined) ok=el.dataset.verdicts.split(' ').includes(v); }}
    el.style.display=ok?'':'none';
  }});
  document.querySelectorAll('.section tr[data-verdict]').forEach(tr=>{{tr.style.display=(!v||tr.dataset.verdict===v)?'':'none';}});
}}
[fS,fV,fA].forEach(x=>x.addEventListener('change',filtrer));filtrer();
</script></body></html>""")

# ------------------------------------------------------------------ calendrier du Directeur (en tête) et récapitulatif par UE
RECAP = os.path.join(PROJET, "Récapitulatif CET par UE 2026-2027.html")
NIV = {"ko": '<span class="b b-ko">À revoir</span>', "warn": '<span class="b b-warn">À confirmer</span>',
       "info": '<span class="b b-na">Info</span>'}


def ordre_sec(s):
    return SECTIONS_QUALIF.index(s) if s in SECTIONS_QUALIF else 50 + (ordre_sections.index(s) if s in ordre_sections else 0)


def fin_detail(u):
    s2 = sorted(set(u["s2"]))
    if len(s2) > 1:
        return "2e session les " + ", ".join(fr(d, False) for d in s2)
    return fin_txt(u)


def ctl_html(x):
    if not [c for c in x["controles"] if c[0] != "info"]:
        ok = '<span class="b b-ok">Après la fin de toutes les UE</span>' if not any("épreuve intégrée" in m for _, m in x["controles"]) else '<span class="b b-ok">Après la fin des UE, hors épreuve intégrée</span>'
        return ok + ("<br>" + "<br>".join(f"{NIV[n]} {e(m)}" for n, m in x["controles"]) if x["controles"] else "")
    return "<br>".join(f"{NIV[n]} {e(m)}" for n, m in x["controles"])


def ues_html(x, court=False):
    tete = f"<div><strong>{e(x['libelle'])}</strong></div>" if x["libelle"] else ""
    if court and x["libelle"]:
        return tete + "<div class='muted'>" + e(", ".join(u["code"] for u in x["ues"])) + "</div>"
    return tete + "<br>".join(f"<span class='code'>{e(u['code'])}</span> {e(u['titre'])} <span class='muted'>({e(fin_detail(u))})</span>" for u in x["ues"])


def quand_dir(x):
    r = x["creneau"]
    avec = f"<div class='muted'>avec {e(', '.join(x['avec']))}</div>" if x.get("avec") else ""
    grp = f"<div class='muted'>{e(x['groupe'])}</div>" if x["groupe"] else ""
    return f"<span class='cet-date'>{fr(x['date'])}</span><div class='heure'>{heure_txt(r)}</div>{grp}{avec}"


dec_tri = sorted(decisions, key=lambda x: (ordre_sec(x["section"]), x["date"]))
n_ko = sum(1 for x in decisions for n, _ in x["controles"] if n == "ko")
od = []
od.append(f"""<h2 id="directeur">Calendrier des CET retenu par le Directeur</h2>
<p class="leg">Dates fixées le {fr(D(dec['decide_le']), False)}. Pour chaque date, je contrôle qu'elle tombe après la fin réelle de chaque UE (Horaire mis à jour le {e((h.get('maj') or '')[:10])}) et je propose l'heure où le plus de profs concernés sont là. Les UE non citées font l'objet d'un entretien avec le Directeur : voir le <a href="{quote(os.path.basename(RECAP))}">récapitulatif par UE</a> (à imprimer).</p>""")
if n_ko:
    od.append(f'<div class="constat"><strong>{n_ko} point{"s" if n_ko > 1 else ""} à revoir</strong> : date avant la fin d\'une UE ou avant une épreuve intégrée. Détail dans la colonne Contrôle.</div>')
od.append("""<table><thead><tr><th>Section</th><th class="moi">Date et heure</th><th>UE couvertes</th><th>Profs à convoquer</th><th>Contrôle</th></tr></thead><tbody>""")
for x in dec_tri:
    od.append(f"""<tr data-section="{e(x['section'])}" data-q="1"><td><strong>{e(x['section'])}</strong></td><td class="moi">{quand_dir(x)}</td>
<td>{ues_html(x, court=True)}</td><td>{profs_txt(x['creneau'])}</td><td>{ctl_html(x)}</td></tr>""")
od.append("</tbody></table>")
if NON_ORG:
    od.append("<p class='muted'>UE non organisées cette année (décision du Directeur, 03/12/2026) : " + e(", ".join(f"{s} {c}" for s, c in sorted(NON_ORG))) + ".</p>")
bloc_directeur = "\n".join(od)

# CET de suivi des élèves (décisions du 03/12/2026) : en tête de page, c'est le travail en cours
def nsem(a, b):
    x = sem(a, b)
    return "moins d'1 sem." if x < 0.75 else f"{int(x + 0.5)} sem."


os_ = [f"""<h2 id="suivi3">CET de suivi des élèves{' : dates retenues par le Directeur le 04/12/2026' if suivi_vac and all(s.get('retenu') for s in suivi_vac) else " : là où l'équipe ne se voit pas assez"}</h2>
<p class="leg">Règles du Directeur : aucun CET de suivi avant janvier ; toujours à 12h30 (12h30 - 13h15), pendant la pause, pour ne pas perdre d'heures de cours. Un CET de suivi concerne tous les profs de la section, un CET d'UE seulement les profs de l'UE : un CET d'UE (non modifié) ne compte comme réunion de l'équipe que s'il réunit au moins la moitié des profs qui donnent cours à la section de janvier à juin. Un CET de suivi est à {ECART_MIN // 5} semaines au moins d'un tel CET d'UE, et jamais dans la même semaine qu'un autre CET d'UE de la section. Pour chaque section, je compte les semaines d'école (vacances non comptées) entre ses réunions de janvier à juin. Un CET de suivi n'est ajouté que là où il reste un vrai trou, avec au moins {ECART_MIN // 5} semaines d'école de chaque côté : deux semaines entre deux réunions, ça ne sert à rien. Il est placé au milieu du trou, pour que ce soit équilibré, le jour où le plus de profs de la section sont à l'IFC à midi (cours le matin jusqu'à 12h30 ou l'après-midi dès 13h15). Au plus {MAX_SUIVI} CET de suivi par section ; s'il n'y a de la place que pour un, il n'y en a qu'un. Profs convoqués : toute l'équipe, c'est-à-dire tous ceux qui donnent cours à la section de janvier à juin. Un jour où moins de la moitié de l'équipe est à l'IFC à midi n'est pas proposé. Jours écartés : congé, examen ou 2e session de la section. Un prof convoqué à une autre réunion à la même heure n'est pas compté libre. Après les vacances de Pâques, il n'y a presque plus de cours à midi (stages, examens).</p>"""]

# Frise par section : toutes les réunions et les semaines d'école entre elles
os_.append("<h3 style='margin-top:14px'>Réunions de chaque équipe, de janvier à juin</h3><table><thead><tr><th>Section</th><th>Réunions et semaines d'école entre elles</th><th class='moi'>CET de suivi</th></tr></thead><tbody>")
pourquoi_sans = dict(sans_suivi)
for sec in SECTIONS_SUIVI:
    if sec not in trous_section:
        continue
    ev = trous_section[sec]["frise"]
    morceaux = []
    for i, (d, l) in enumerate(ev):
        if l == "CET de suivi":
            morceaux.append(f"<strong style='color:#00928E'>CET de suivi {fr(d, False)[:5]}</strong>")
        elif l == "CET d'UE":
            n_, t_ = part_ue(sec, d)
            morceaux.append(f"CET d'UE {fr(d, False)[:5]} <span class='muted'>({n_}/{t_} profs)</span>")
        else:
            morceaux.append(f"<span class='muted'>{e(l)}</span>")
        if i + 1 < len(ev):
            morceaux.append(f"<span class='muted'>&nbsp;— {nsem(d, ev[i + 1][0])} —&nbsp;</span>")
    petits = trous_section[sec]["petits"]
    if petits:
        morceaux.append("<div class='note'>CET d'UE qui ne réunissent pas l'équipe (pas comptés) : "
                        + ", ".join(f"{fr(d, False)[:5]} ({n_}/{t_} profs)" for d, n_, t_ in petits) + "</div>")
    nb = trous_section[sec]["nb"]
    cell = (f"<strong>{nb}</strong>" if nb else "<strong class='ko-t'>aucun</strong>") \
        + (f"<div class='note'>{e(pourquoi_sans[sec])}</div>" if sec in pourquoi_sans else "")
    os_.append(f"<tr><td><strong>{e(sec)}</strong><div class='muted'>{len(EQUIPE.get(sec, []))} profs</div></td><td>{''.join(morceaux)}</td><td class='moi'>{cell}</td></tr>")
os_.append("</tbody></table>")
for sec, pq in sans_suivi:
    if sec not in trous_section:
        os_.append(f"<p class='muted'>Pas de CET de suivi pour {e(sec)} : {e(pq)}.</p>")

bl = [p for p in problemes if p["gravite"] == "bloque"]
pv = [p for p in problemes if p["gravite"] == "prevenir"]
if bl:
    os_.append(f"<div class='constat'><strong>Ce qui bloque : {len(bl)} CET de suivi</strong></div>")
    os_.append("<table><thead><tr><th>Date proposée</th><th>CET de suivi</th><th>Problème</th><th class='moi'>Solution possible</th></tr></thead><tbody>")
    for p in bl:
        os_.append(f"<tr><td class='date'>{fr(p['jour'])}</td><td><strong>{e(p['nom'])}</strong></td><td>{'<br>'.join(e(q) for q in p['quoi'])}</td>"
                   f"<td class='moi'>{'<br>'.join(e(q) for q in p['solutions'])}</td></tr>")
    os_.append("</tbody></table>")
if pv:
    os_.append("<h3 style='margin-top:14px'>À prévenir : profs qui doivent venir exprès</h3><table><thead><tr><th>Date proposée</th><th>CET de suivi</th><th>Qui</th></tr></thead><tbody>")
    for p in pv:
        os_.append(f"<tr><td class='date'>{fr(p['jour'])}</td><td>{e(p['nom'])}</td><td>{'<br>'.join(e(q) for q in p['quoi'])}</td></tr>")
    os_.append("</tbody></table>")


def n_sur(liste, s):
    return f"{len(liste)}/{len(s['profs'])}"


tous_retenus = suivi_vac and all(s.get("retenu") for s in suivi_vac)
os_.append(f"""<h3 style="margin-top:18px">Détail des CET de suivi {'retenus par le Directeur' if tous_retenus else 'proposés'}</h3>
<table><thead><tr><th>Section</th><th class="moi">{'Date retenue' if tous_retenus else 'Ma proposition'}</th><th>Profs</th><th>Autres possibilités</th></tr></thead><tbody>""")
for s in sorted(suivi_vac, key=lambda s: (SECTIONS_SUIVI.index(s["section"]), s["rang"])):
    b, r, t = s["best"], s["best"]["r"], s["trou"]
    ev = [d for d, _ in trous_section[s["section"]]["frise"]]
    i = ev.index(r["jour"])
    tout = '<span class="b b-ok">Tout le monde</span> ' if len(r["dispo"]) == len(s["profs"]) else ""
    if s.get("retenu"):
        tout = f'<span class="b b-ok">Retenu le {s.get("retenu_le", "04/12/2026")}</span> ' + tout
        if s.get("ecart_calcul"):
            tout += "<div class='note'>L'Horaire a changé : avec les données d'aujourd'hui, le calcul proposerait un autre jour. La date retenue est gardée.</div>"
    prop = (f"<span class='cet-date'>{fr(r['jour'])}</span><div class='heure'>{m2h(r['heure'])} - {m2h(r['fin'])}</div><div>{tout}</div>"
            f"<div class='note'>{nsem(ev[i - 1], r['jour'])} après la réunion d'avant, {nsem(r['jour'], ev[i + 1])} avant la suivante.</div>"
            + (f"<div class='note'>{e(s['section'])} sans cours ce jour-là (stage ?) : les profs viennent pour d'autres sections.</div>" if b["sans_cours"] else ""))
    autres = [f"{fr(c['r']['jour'])} ({n_sur(c['r']['dispo'], s)}" + (", section sans cours" if c["sans_cours"] else "") + ")" for c in s["autres"]]
    num = f" <span class='muted'>({s['rang']}/{s['nb']})</span>" if s["nb"] > 1 else ""
    os_.append(f"""<tr data-section="{e(s['section'])}" data-q="1"><td><strong>{e(s['section'])}</strong>{num}</td>
<td class="moi">{prop}</td><td>{profs_txt(r)}</td><td>{'<br>'.join(autres) or '<span class="muted">-</span>'}</td></tr>""")
os_.append("</tbody></table>")
bloc_directeur = "\n".join(os_) + "\n" + bloc_directeur

# Récapitulatif par UE (document à imprimer)
def suivi_ue(u):
    x = couvre.get((u["section"], u["code"]))
    if (u["section"], u["code"]) in JURY_EI:
        return ('<span class="b b-def">Jury de l\'épreuve</span>', (f"le jour de l'épreuve, {fr(u['ref'])}" if u["ref"] else "le jour de l'épreuve") + "<div class='muted'>délibération par le jury de l'épreuve intégrée</div>", None)
    if x and x["ei_a_part"] and u["nature"] == "ei" and u["ref"] and x["date"] <= u["ref"]:
        return ('<span class="b b-def">Jury de l\'épreuve</span>', f"le jour de l'épreuve, {fr(u['ref'])}<div class='muted'>délibération à part, en dehors du CET du {fr(x['date'], False)}</div>", None)
    if x:
        return ('<span class="b b-def">CET</span>', f"{fr(x['date'])}<div class='heure'>{heure_txt(x['creneau'])}</div>", x)
    return ('<span class="b b-prov">Entretien</span>', None, None)


en_des = {(en["u"]["section"], en["u"]["code"]): en["des"] for en in entretiens}
rc = []
rw = rc.append
rw(f"""<header><div class="wrap"><h1>CET 2026-2027 · récapitulatif par UE</h1>
<div class="sub">IFC · décisions du Directeur du {fr(D(dec['decide_le']), False)} · Horaire mis à jour le {e((h.get('maj') or '')[:10])}</div></div></header>
<main class="wrap">
<div class="regles"><p>Chaque UE est suivie de l'une de ces deux façons :</p>
<ul><li><strong>CET</strong> : réunion du conseil des études, à la date indiquée, après la 2e session de l'UE.</li>
<li><strong>Entretien</strong> : l'UE compte un seul cours, donné par un seul professeur. Une fois l'UE terminée, le professeur vient voir le Directeur pour faire le point et lui donner les informations utiles au suivi des élèves.</li></ul></div>""")

# points à régler
pts = []
for x in dec_tri:
    for n, m in x["controles"]:
        if n in ("ko", "warn"):
            pts.append(f"<li>{NIV[n]} <strong>{e(x['section'])}{' (' + e(x['groupe']) + ')' if x['groupe'] else ''}, CET du {fr(x['date'], False)}</strong> : {e(m)}</li>")
for en in sorted(entretiens, key=lambda en: (ordre_sec(en["u"]["section"]), en["u"]["ref"] or dt.date(2100, 1, 1))):
    u, profs = en["u"], en["profs"]
    if u["section"] not in SECTIONS_QUALIF or (u["ref"] and u["ref"] < AUJOURDHUI):
        continue
    vrais = [p for p in profs if "signer" not in p.lower()]
    if len(vrais) > 1:
        pts.append(f"<li>{NIV['warn']} <strong>{e(u['section'])}, {e(u['code'])}</strong> : entretien prévu, mais {len(vrais)} profs ({e(', '.join(vrais))}). Les voir ensemble, ou prévoir un CET.</li>")
    elif len(vrais) < len(profs) or not vrais:
        pts.append(f"<li>{NIV['warn']} <strong>{e(u['section'])}, {e(u['code'])}</strong> : professeur encore à désigner dans l'Horaire.</li>")
if pts:
    rw(f"<h2>Points à régler</h2><ul class='points'>{''.join(pts)}</ul>")

for sec in sorted({u["section"] for u in ues.values()}, key=ordre_sec):
    liste = sorted((u for u in ues.values() if u["section"] == sec and (u["section"], u["code"]) not in NON_ORG), key=lambda u: (u["ref"] or dt.date(2100, 1, 1), u["code"]))
    reunions = [x for x in dec_tri if x["section"] == sec]
    rw(f'<div class="section"><h3>{e(sec)}</h3>')
    if reunions:
        rw("<div class='reunions'>" + "".join(
            f"<div class='cetbloc'><strong>CET du {fr_long(x['date'])}, {heure_txt(x['creneau'])}</strong>"
            f"{' (' + e(x['groupe']) + ')' if x['groupe'] else ''}{' · avec ' + e(', '.join(x['avec'])) if x.get('avec') else ''}"
            f"<span class='muted'> · profs : {e(', '.join(x['profs']) or '-')}</span></div>" for x in reunions) + "</div>")
    else:
        rw("<p class='muted'>Pas de CET prévu : entretien avec le Directeur pour chaque UE.</p>")
    rw("<table><thead><tr><th>UE</th><th>Professeur(s)</th><th>Fin de l'UE</th><th>Suivi</th><th>Quand</th></tr></thead><tbody>")
    for u in liste:
        b, q, x = suivi_ue(u)
        profs = profs_ue(u)
        if q is None:
            if not u["ref"]:
                q = "<span class='muted'>UE sans séance dans l'Horaire : à vérifier</span>"
            elif u["ref"] < AUJOURDHUI:
                q = f"UE terminée le {fr(u['ref'], False)}<div class='muted'>entretien s'il n'a pas encore eu lieu</div>"
            else:
                q = f"dès le {fr(en_des[(u['section'], u['code'])])}<div class='muted'>le professeur prend contact avec le Directeur</div>"
            vrais = [p for p in profs if "signer" not in p.lower()]
            if len(vrais) > 1:
                q += "<div class='note'>Plusieurs profs : les voir ensemble.</div>"
        elif x and any(n == "ko" and m.startswith(classe(u["code"]) + " ") for n, m in x["controles"]):
            q += "<div class='note'>Date à revoir pour cette UE (voir les points à régler).</div>"
        rw(f"""<tr><td><span class="code">{e(u['code'])}</span><div>{e(u['titre'])}</div></td><td>{e(', '.join(profs) or '-')}</td>
<td class="date">{e(fin_detail(u))}</td><td>{b}</td><td>{q}</td></tr>""")
    rw("</tbody></table></div>")
if NON_ORG:
    rw("<p class='muted'>UE non organisées cette année (décision du Directeur, 03/12/2026) : " + e(", ".join(f"{s} {c}" for s, c in sorted(NON_ORG))) + ".</p>")
rw(f"""<footer>Généré par <code>Donnees\\scripts\\analyser_cet.py</code> le {fr(AUJOURDHUI, False)}. Dates du Directeur : <code>Donnees\\data\\decisions_directeur.json</code>. Sources lues sans modification : GIPS, Horaire, {e(os.path.basename(EXCEL))}.</footer></main>""")

page = "\n".join(o)
# Ordre de la page : filtres, MA PROPOSITION, puis le contrôle de la proposition du secrétariat.
i_f = page.index('<div class="filtres">')
j_f = page.index("</div>", page.index("<button", i_f)) + len("</div>")
filtres = page[i_f:j_f]
page = page[:i_f] + page[j_f:]
nav = ('<nav class="muted" style="margin:14px 0 0">Aller à : <a href="#suivi3">CET de suivi des élèves</a> · <a href="#directeur">Calendrier du Directeur</a> ·<a href="' + quote(os.path.basename(RECAP)) + '">Récapitulatif par UE</a> · <a href="#propositions">Ma proposition</a> · <a href="#controle">Contrôle de la proposition du secrétariat</a>'
       ' · <a href="#calendrier">Calendrier complet</a> · <a href="#detail">Détail par UE</a> · <a href="#suivi">CET de suivi</a> · <a href="#ecarts">Écarts GIPS / Horaire</a></nav>')
page = page.replace("<h2>En bref</h2>", nav + filtres + bloc_directeur + "\n" + bloc_propositions + '\n<h2 id="controle">Contrôle de la proposition du secrétariat</h2>', 1)
for ancien, ancre in (("<h2>Calendrier complet", "calendrier"), ("<h2>Détail par section", "detail"), ("<h2>CET de suivi des élèves", "suivi"), ("<h2>Écarts entre", "ecarts")):
    page = page.replace(ancien, ancien.replace("<h2>", f'<h2 id="{ancre}">'), 1)
open(SORTIE, "w", encoding="utf-8").write(page)

style = page[page.index("<style>"):page.index("</style>")]
style += """.regles{background:#fff;border-left:4px solid var(--teal);padding:10px 16px;margin:18px 0;border-radius:6px}
.regles ul{margin:6px 0 4px 18px;padding:0}.points{background:#fff;border-radius:6px;padding:10px 16px 10px 34px}
.points li{margin:4px 0}.reunions{margin:6px 0 10px}
@page{size:A4 portrait;margin:12mm}
@media print{header{padding:8px 0}.section{break-inside:auto;box-shadow:none}tr{break-inside:avoid}h3{break-after:avoid}}
</style>"""
open(RECAP, "w", encoding="utf-8").write(f"""<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>CET 2026-2027 - récapitulatif par UE</title>
<link href="https://fonts.googleapis.com/css2?family=Expletus+Sans:wght@400;700&family=Montserrat:ital,wght@0,300;0,400;0,600;1,300&display=swap" rel="stylesheet">
{style}</head><body>
{chr(10).join(rc)}
</body></html>""")
print("Ecrit :", RECAP)

# ------------------------------------------------------------------ épreuves intégrées (tableau du secrétariat, lu sans modification)
EI_XL = os.path.normpath(os.path.join(PROJET, "..", "Horaires des épreuves intégrées 2026 - 2027.xlsx"))
EI_FICHE = os.path.join(PROJET, "Épreuves intégrées 2026-2027 - professeurs.html")
EI_SECTION = {"TbJ 2": "TBJ2", "Educ. 2": "Educ 2", "CESS 1": "CESS 1 & 2", "CESS 2": "CESS 1 & 2", "CESS Soir": "CESS 1 Soir"}
EI_AFFICHE = {"TbJ 2": "TBJ2", "Educ. 2": "Educ 2", "CESS Soir": "CESS 1 Soir"}  # noms de la feuille des CET
COL_EI = {c: (1, i) for i, c in enumerate("FGHIJ")}
COL_EI.update({c: (2, i) for i, c in enumerate("LMNOP")})  # 1re session F-J, 2e session L-P, du lundi au vendredi
INITIALES_EI = {k: v for k, v in dec.get("initiales_ei", {}).items() if not k.startswith("_")}
# dates corrigées par le Directeur ; « en » peut être une date ou une liste de dates (08/12/2026 : un jour du tableau -> deux jours)
CORR_EI = {(x["code"], D(x["de"])): [D(y) for y in (x["en"] if isinstance(x["en"], list) else [x["en"]])]
           for x in dec.get("corrections_ei", [])}
FIN_ANNEE = dt.date(2027, 8, 31)  # épreuves après cette date : prévues l'an prochain, normalement absentes de l'Horaire


def lire_feuille_brute(p):
    z = zipfile.ZipFile(p)
    m = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    ss = ["".join(t.text or "" for t in si.iter(m + "t")) for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall(m + "si")] \
        if "xl/sharedStrings.xml" in z.namelist() else []
    wb = ET.fromstring(z.read("xl/workbook.xml"))
    rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
    t = rels[wb.find(m + "sheets")[0].get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id")]
    t = t if t.startswith("xl/") else "xl/" + t.lstrip("/")
    lignes = []
    for row in ET.fromstring(z.read(t)).iter(m + "row"):
        cel = {}
        for c in row.findall(m + "c"):
            v, ty = c.find(m + "v"), c.get("t")
            if ty == "inlineStr":
                val = "".join(x.text or "" for x in c.iter(m + "t"))
            elif v is None:
                continue
            else:
                val = ss[int(v.text)] if ty == "s" else v.text
            if (val or "").strip():
                cel[re.match(r"[A-Z]+", c.get("r")).group(0)] = val
        lignes.append((int(row.get("r")), cel))
    return lignes


def nom_propre(s):
    return " ".join(w.capitalize() if w.isupper() and len(w.rstrip(".")) > 1 and not re.search(r"\d", w) else w for w in s.split())


def personnes(s):
    out = []
    for x in re.split(r"[\n/]", s or ""):
        x = x.strip()
        if x:
            mm = re.match(r"(.*?)\s+(\d[A-Z0-9]+)$", x)
            out.append(f"{nom_propre(mm.group(1))} ({mm.group(2)})" if mm else nom_propre(x))
    return out


def creneau_ei(val):
    """Cellule du tableau : numéro de date Excel, ou texte « 03/02/2027 / V.H. ». Renvoie (date, note)."""
    try:
        f = float(val)
        if 40000 < f < 60000:
            return dt.date(1899, 12, 30) + dt.timedelta(days=int(f)), ""
    except ValueError:
        pass
    mm = re.search(r"(\d{1,2})/(\d{1,2})/(\d{4})", val)
    if not mm:
        return None, val.strip()
    note = (val[:mm.start()] + val[mm.end():]).replace("\n", " ").strip(" /")
    if re.fullmatch(r"(?:[A-Z]\.)+[A-Z]", note):
        note += "."  # « M.L » -> « M.L. »
    note = INITIALES_EI.get(note, note)
    return dt.date(int(mm.group(3)), int(mm.group(2)), int(mm.group(1))), note


def libelle_ei(t):
    t = re.sub(r"^\s*[ÉE]preuve int[ée]gr[ée]e de la sec\w*\s*:\s*", "", t or "", flags=re.I).strip().strip('"« »').strip()
    t = t.replace("apprentissaged'", "apprentissage d'").replace("certificat d'enseignement secondaire supérieur", "CESS")
    t = t.replace(" en vue de l'obtention du certificat correspondant au CESS", " (CESS)")
    return t[:1].upper() + t[1:]


def jour_txt(d, court=False):
    j = JOURS[d.weekday()]
    return f"{j[:3] + '.' if court else j} {'1er' if d.day == 1 else d.day}"


def plage(dates, court=False):
    dates = sorted(set(dates))
    if not dates:
        return ""
    blocs, cur = [], [dates[0]]
    for d in dates[1:]:
        if (d - cur[-1]).days == 1:
            cur.append(d)
        else:
            blocs.append(cur)
            cur = [d]
    blocs.append(cur)
    txt = []
    for b in blocs:
        a, z = b[0], b[-1]
        if a == z:
            txt.append(f"{jour_txt(a, court)} {NOMS_MOIS[a.month]} {a.year}")
        elif a.month == z.month:
            txt.append(f"du {jour_txt(a, court)} au {jour_txt(z, court)} {NOMS_MOIS[z.month]} {z.year}")
        else:
            txt.append(f"du {jour_txt(a, court)} {NOMS_MOIS[a.month]} au {jour_txt(z, court)} {NOMS_MOIS[z.month]} {z.year}")
    return ", ".join(txt[:-1]) + (" et " if len(txt) > 1 else "") + txt[-1]


epreuves = collections.OrderedDict()
ei_alertes = []
if os.path.exists(EI_XL):
    sec_xl = ue_xl = prof_xl = None
    for num, cel in lire_feuille_brute(EI_XL):
        if num <= 5:
            continue
        if "A" in cel:
            sec_xl = cel["A"].strip()
        if "B" in cel:
            ue_xl, prof_xl = cel["B"].strip(), None
        if "D" in cel:
            prof_xl = nom_propre(cel["D"].strip())
        if "E" not in cel or not ue_xl:
            continue
        sec = EI_SECTION.get(sec_xl, sec_xl)
        u = ues.get((sec, ue_xl))
        ep = epreuves.setdefault((sec_xl, ue_xl), {
            "section_xl": sec_xl, "section": sec, "affiche": EI_AFFICHE.get(sec_xl, sec_xl), "code": ue_xl,
            "libelle": libelle_ei(u["titre"] if u else cel.get("C", "")), "profs": collections.OrderedDict(),
            "determinants": [], "jury_ext": [], "horaire": u["fin_h"] if u else None})  # dernière séance réellement encodée dans l'Horaire (pas la date GIPS)
        for col, cle in (("Q", "determinants"), ("R", "jury_ext")):
            for x in personnes(cel.get(col)):
                if x not in ep[cle]:
                    ep[cle].append(x)
        cr = ep["profs"].setdefault(prof_xl or "professeur à préciser", [])
        moment = cel["E"].strip().lower()
        for col, (sess, i) in COL_EI.items():
            if col not in cel:
                continue
            d, note = creneau_ei(cel[col])
            dates = [(d, d is not None and d.weekday() == i)]
            if (ue_xl, d) in CORR_EI:
                print(f"    {sec_xl} {ue_xl} : {fr(d, False)} corrigé en {', '.join(fr(y, False) for y in CORR_EI[(ue_xl, d)])}"
                      " (décision du Directeur, à corriger aussi dans le tableau)")
                dates = [(y, y.weekday() < 5) for y in CORR_EI[(ue_xl, d)]]   # date du Directeur : pas de contrôle de colonne
            for d, ok in dates:
                if d is None:
                    ei_alertes.append(f"{sec_xl} {ue_xl} : cellule {col}{num} illisible ({cel[col]!r})")
                elif not ok:
                    ei_alertes.append(f"{sec_xl} {ue_xl} : {fr(d)} inscrit dans la colonne {JOURS[i]} ({col}{num}), date à confirmer")
                cr.append({"session": sess, "date": d, "moment": moment, "note": note, "ok": ok})
    for ep in epreuves.values():
        tous = [c for cr in ep["profs"].values() for c in cr]
        s1 = [c["date"] for c in tous if c["session"] == 1 and c["ok"]]
        s2 = [c["date"] for c in tous if c["session"] == 2 and c["ok"]]
        ep["s1"], ep["s2"] = sorted(set(s1)), sorted(set(s2))
        ep["s2_doute"] = any(c["session"] == 2 and not c["ok"] for c in tous)
        ep["s1_doute"] = any(c["session"] == 1 and not c["ok"] for c in tous)
        if s1 and s2 and min(s2) <= max(s1):
            ei_alertes.append(f"{ep['section_xl']} {ep['code']} : 2e session ({fr(min(s2), False)}) avant la fin de la 1re ({fr(max(s1), False)})")
        # L'Horaire n'encode souvent que la préparation, pas les jours de défense : seul un écart dans l'autre sens est suspect.
        if s1 and ep["horaire"] and ep["horaire"] > max(s1):
            ei_alertes.append(f"{ep['section_xl']} {ep['code']} : séance le {fr(ep['horaire'], False)} dans l'Horaire, après le dernier jour du tableau ({fr(max(s1), False)})")
        if not ep["horaire"] and (ep["section"], ep["code"]) not in ues and not (s1 and min(s1) > FIN_ANNEE):
            ei_alertes.append(f"{ep['section_xl']} {ep['code']} : épreuve absente de l'Horaire")
        # délibération : décision du Directeur du 03/12/2026
        x = couvre.get((ep["section"], ep["code"]))
        ep["jury_jour"] = (ep["section"], ep["code"]) in JURY_EI or bool(x and x["ei_a_part"])
    print("Épreuves intégrées :", len(epreuves), "| points à vérifier :", len(ei_alertes))
    for a in ei_alertes:
        print("   ", a)
else:
    print("Tableau des épreuves intégrées introuvable :", EI_XL)

ei_tri = sorted(epreuves.values(), key=lambda ep: (ep["s1"][0] if ep["s1"] else dt.date(2100, 1, 1), ep["affiche"], ep["code"]))
par_aff = collections.OrderedDict()
for ep in ei_tri:
    par_aff.setdefault(ep["affiche"], []).append(ep)


def session_txt(eps, n, court=False):
    dates = sorted({d for ep in eps for d in ep["s%d" % n]})
    doute = any(ep["s%d_doute" % n] for ep in eps)
    if not dates:
        return "date à confirmer" if doute else "pas encore fixée"
    return plage(dates, court) + (" (une date à confirmer)" if doute else "")


# ------------------------------------------------------------------ feuille A4 pour le personnel : sections et dates (demande du 03/12/2026)
FEUILLE = os.path.join(PROJET, "Calendrier CET 2026-2027 - personnel.html")
par_sec = {}
avec_suivi = {}   # Directeur (04/12/2026) : UE traitée pendant le CET de suivi de la section, le même jour (une seule ligne)
for x in dec_tri:
    if x.get("avec_suivi"):
        avec_suivi.setdefault((x["section"], x["date"]), []).append(x)
        continue
    par_sec.setdefault(x["groupe"] or x["section"], []).append(x)
# CET de suivi des élèves retenus par le Directeur (04/12/2026) : toute l'équipe de la section, 12h30 - 13h15
for s in suivi_vac:
    if s.get("retenu"):
        dj = s["best"]["r"]["jour"]
        par_sec.setdefault(s["section"], []).append({"date": dj, "creneau": {"heure": s["best"]["r"]["heure"]}, "suivi": True,
                                                     "ues": [u for y in avec_suivi.pop((s["section"], dj), []) for u in y["ues"]]})
for (sec_, dj), xs in avec_suivi.items():   # pas de CET de suivi ce jour-là : la ligne reste un CET d'UE
    par_sec.setdefault(sec_, []).extend(xs)
for liste in par_sec.values():
    liste.sort(key=lambda x: x["date"])
def nom_ue_court(u):
    """« Educateur : découverte du métier » (4EDDM-1-A) -> « découverte du métier (EDDM) » (demande du Directeur, 04/12/2026)."""
    titre = u["titre"]
    if re.match(r"(Auxiliaire de l'enfance|Educateur)\s*:", titre):
        titre = titre.split(":", 1)[1].strip()
    titre = titre.replace(" - approfondissement méthodologique", "")
    return f"{titre} ({re.sub(r'^[0-9]', '', u['code'].split('-')[0])})"


def ues_feuille(x):
    if x.get("libelle"):   # un seul CET pour toute la section
        autres = any(y is not x and y["section"] == x["section"] and not y.get("libelle") for y in decisions)
        return ("Toutes les autres UE" if autres else "Toutes les UE") + (f" de {x['groupe']}" if x.get("groupe") else " de la section")
    noms = [nom_ue_court(u) for u in x["ues"]]
    txt = noms[0] if len(noms) == 1 else ", ".join(noms[:-1]) + " et " + noms[-1]
    return txt[:1].upper() + txt[1:]


lignes = []
for sec, liste in par_sec.items():
    for i, x in enumerate(liste):
        r = x["creneau"]
        heure = m2h(r["heure"]) if r and r.get("heure") is not None else "à préciser"
        if x.get("suivi"):
            rq = "<span class='suivi'>Suivi des élèves (toute la section)</span>"
            if x.get("ues"):
                noms = [nom_ue_court(u) for u in x["ues"]]
                rq += " et " + e(noms[0] if len(noms) == 1 else ", ".join(noms[:-1]) + " et " + noms[-1])
        else:
            rq = e(ues_feuille(x)) + (f"<span class='avec'> · commun avec {e(', '.join(x['avec']))}</span>" if x.get("avec") else "")
        tete = f'<td class="sec" rowspan="{len(liste)}">{e(sec)}</td>' if i == 0 else ""
        lignes.append(f'<tr class="{"debut" if i == 0 else ""}">{tete}<td class="jour">{e(fr_long(x["date"]).rsplit(" ", 1)[0])}</td>'
                      f'<td class="h">{e(heure)}</td><td class="rq">{rq}</td></tr>')
ei_lignes = "\n".join(f'<tr class="debut"><td class="sec">{e(aff)}</td><td class="jour">{e(session_txt(eps, 1))}</td>'
                      f'<td class="s2">{e(session_txt(eps, 2))}</td></tr>' for aff, eps in par_aff.items())
bloc_ei = (f"""<h2 class="ei">Épreuves intégrées</h2>
<table><thead><tr><th>Section</th><th>1re session</th><th>2e session</th></tr></thead><tbody>
{ei_lignes}
</tbody></table>""" if ei_lignes else "")
open(FEUILLE, "w", encoding="utf-8").write(f"""<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Calendrier des CET 2026-2027</title>
<link href="https://fonts.googleapis.com/css2?family=Expletus+Sans:wght@400;700&family=Montserrat:ital,wght@0,300;0,400;0,600;1,300&display=swap" rel="stylesheet">
<style>
@page{{size:A4 portrait;margin:10mm 15mm}}
*{{box-sizing:border-box}}
html{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
body{{margin:0;background:#F7F5F2;color:#2C2C2C;font:10pt/1.3 Montserrat,Arial,sans-serif}}
.page{{width:210mm;min-height:297mm;margin:16px auto;background:#fff;padding:14mm 16mm;box-shadow:0 2px 12px rgba(0,0,0,.08)}}
h1{{font:700 20pt/1.1 'Expletus Sans',Arial,sans-serif;color:#006B68;margin:0}}
h2{{font:700 14pt 'Expletus Sans',Arial,sans-serif;color:#006B68;margin:0 0 8px}}
h2.ei{{break-before:page;page-break-before:always}}
.sub{{font:400 11pt 'Expletus Sans',Arial,sans-serif;color:#00928E;margin:4px 0 0}}
.bande{{height:4px;background:#00928E;border-radius:2px;margin:10px 0 12px;width:60mm}}
table{{width:100%;border-collapse:collapse}}
th{{text-align:left;font:600 8pt Montserrat,Arial,sans-serif;text-transform:uppercase;letter-spacing:.06em;color:#6B6B6B;padding:0 8px 5px;border-bottom:2px solid #006B68}}
td{{padding:1px 8px;vertical-align:top;border-bottom:1px solid #E0F4F3}}
td.s2{{color:#006B68;font-weight:600}}
td.s2::first-letter{{text-transform:uppercase}}
tr.debut td{{border-top:1.5px solid #00928E}}
tbody tr:first-child td{{border-top:0}}
td.sec{{font:700 11.5pt 'Expletus Sans',Arial,sans-serif;color:#004A47;background:#E0F4F3;width:27mm;white-space:nowrap;border-bottom:0}}
td.jour{{font-weight:600;white-space:nowrap}}
td.jour::first-letter{{text-transform:uppercase}}
td.h{{white-space:nowrap;color:#006B68;font-weight:600;width:18mm}}
td.rq{{color:#2C2C2C;font:400 9pt/1.25 Montserrat,Arial,sans-serif}}
td.rq .avec{{color:#6B6B6B;font-weight:300;font-style:italic}}
td.rq .suivi{{color:#00928E;font-weight:600}}
.pied{{margin-top:8px;color:#6B6B6B;font:300 italic 8.5pt Montserrat,Arial,sans-serif}}
@media print{{body{{background:#fff}}.page{{margin:0;padding:0;width:auto;min-height:0;box-shadow:none}}}}
</style></head><body><div class="page">
<h1>Conseils des études 2026-2027</h1>
<div class="sub">Calendrier par section</div>
<div class="bande"></div>
<table><thead><tr><th>Section</th><th>Date</th><th>Heure</th><th>UE concernées</th></tr></thead><tbody>
{chr(10).join(lignes)}
</tbody></table>
</div></body></html>""")
print("Ecrit :", FEUILLE)


# ------------------------------------------------------------------ fiche des épreuves intégrées pour les professeurs (demande du 03/12/2026)
def detail_session(cr, n):
    """Texte d'une session pour un professeur : plage de dates si journées complètes, sinon demi-journée par demi-journée."""
    sl = [c for c in cr if c["session"] == n]
    if not sl:
        return "pas encore fixée"
    par_jour = collections.OrderedDict()
    for c in sorted((c for c in sl if c["ok"]), key=lambda c: (c["date"], c["moment"] != "matin")):
        par_jour.setdefault(c["date"], []).append(c)
    doute = "date à confirmer" if any(not c["ok"] for c in sl) else ""
    if not par_jour:
        return doute
    if all({c["moment"] for c in v} >= {"matin", "après-midi"} and not any(c["note"] for c in v) for v in par_jour.values()):
        return plage(par_jour) + ", matin et après-midi" + (f" ({doute})" if doute else "")
    lig = [f"{jour_txt(d, True)} {NOMS_MOIS[d.month]} : " + ", ".join(c["moment"] + (f" ({c['note']})" if c["note"] else "") for c in v)
           for d, v in par_jour.items()]
    return "<br>".join(e(x) for x in lig) + (f"<br>{doute}" if doute else "")


cartes = []
for aff, eps in par_aff.items():
    ues_txt = "".join(f"<div class='ue'><span class='code'>{e(ep['code'])}</span> {e(ep['libelle'])}"
                      f" <span class='prof'>· {e(', '.join(ep['profs']) or 'professeur à préciser')}</span></div>" for ep in eps)
    rangs = []
    for n, titre in ((1, "1re session"), (2, "2e session")):
        tx = collections.OrderedDict()
        for ep in eps:
            for p, cr in ep["profs"].items():
                tx.setdefault(detail_session(cr, n), []).append(p)
        if len(tx) == 1:
            val = next(iter(tx))
        else:
            val = "".join(f"<div class='qui'><strong>{e(', '.join(ps))}</strong><br>{t}</div>" for t, ps in tx.items())
        rangs.append((titre, val))
    det = []
    for ep in eps:
        det += [x for x in ep["determinants"] if x not in det]
    if det:
        # Directeur (04/12/2026) : les profs d'une UE déterminante peuvent être membres du jury
        rangs.append(("UE déterminantes<br><span class='th-sous'>membres potentiels du jury</span>", e(", ".join(det))))
    ext = []
    for ep in eps:
        ext += [x for x in ep["jury_ext"] if x not in ext]
    if ext:
        rangs.append(("Jury extérieur", e(", ".join(ext))))
    # ligne « Délibération : par le jury de l'épreuve, le jour de l'épreuve » retirée à la demande du Directeur (04/12/2026)
    cartes.append(f"<section class='carte'><h2>{e(aff)}</h2>{ues_txt}<table>"
                  + "".join(f"<tr><th>{t}</th><td>{v}</td></tr>" for t, v in rangs) + "</table></section>")

if cartes:
    open(EI_FICHE, "w", encoding="utf-8").write(f"""<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Épreuves intégrées 2026-2027</title>
<link href="https://fonts.googleapis.com/css2?family=Expletus+Sans:wght@400;700&family=Montserrat:ital,wght@0,300;0,400;0,600;1,300&display=swap" rel="stylesheet">
<style>
@page{{size:A4 portrait;margin:10mm 13mm}}
*{{box-sizing:border-box}}
html{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
body{{margin:0;background:#F7F5F2;color:#2C2C2C;font:9pt/1.28 Montserrat,Arial,sans-serif}}
.page{{width:210mm;min-height:297mm;margin:16px auto;background:#fff;padding:12mm 14mm;box-shadow:0 2px 12px rgba(0,0,0,.08)}}
h1{{font:700 19pt/1.1 'Expletus Sans',Arial,sans-serif;color:#006B68;margin:0}}
.sub{{font:400 10.5pt 'Expletus Sans',Arial,sans-serif;color:#00928E;margin:3px 0 0}}
.bande{{height:4px;background:#00928E;border-radius:2px;margin:9px 0 10px;width:60mm}}
.carte{{border-left:4px solid #00928E;background:#fff;padding:2px 0 3px 10px;margin:0 0 5px;break-inside:avoid}}
.carte h2{{font:700 11.5pt 'Expletus Sans',Arial,sans-serif;color:#004A47;margin:0 0 1px}}
.ue{{margin:1px 0 2px}}
.code{{font-weight:600;color:#006B68;background:#E0F4F3;border-radius:3px;padding:0 5px;margin-right:3px}}
.prof{{color:#006B68;font-weight:600}}
table{{border-collapse:collapse;width:100%}}
th{{text-align:left;vertical-align:top;font-weight:600;color:#6B6B6B;width:32mm;white-space:nowrap;padding:1.5px 8px 1.5px 0;font-size:8.5pt}}
td{{padding:1.5px 0;vertical-align:top}}
.th-sous{{font:300 italic 7.5pt Montserrat,Arial,sans-serif;color:#6B6B6B}}
.qui{{display:inline-block;vertical-align:top;width:49%;margin:0 0 2px}}
.pied{{margin-top:8px;color:#6B6B6B;font:300 italic 8pt Montserrat,Arial,sans-serif}}
@media print{{body{{background:#fff}}.page{{margin:0;padding:0;width:auto;min-height:0;box-shadow:none}}}}
</style></head><body><div class="page">
<h1>Épreuves intégrées 2026-2027</h1>
<div class="bande"></div>
{chr(10).join(cartes)}
</div></body></html>""")
    print("Ecrit :", EI_FICHE)
print("UE :", len(ues), "| CET :", len(cets), "| 2e sessions non rattachées :", len(s2_orphelines), "| lignes Excel non rattachées :", len(xl_orphelines))
print("Verdicts (sections qualifiantes) :", dict(compte))
print("Ecrit :", SORTIE)
