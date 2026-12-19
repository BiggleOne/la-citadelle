import json
import os
import re
import zipfile
import xml.etree.ElementTree as ET
from datetime import date, timedelta

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..', '..'))
EXCEL_PATH = os.path.join(BASE_DIR, 'Points et CET par section 2026-2027.xlsx')
CET_HTML_PATH = os.path.join(BASE_DIR, 'CET 2026-2027.html')
EI_HTML_PATH = os.path.join(BASE_DIR, 'Épreuves intégrées 2026-2027 - professeurs.html')
OUTPUT_HTML = os.path.join(BASE_DIR, 'Points et CET 2026-2027.html')

NS = {
    'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
    'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
}
EXCEL_EPOCH = date(1899, 12, 30)

PROF_ALIASES = {
    'NDJOMO NGONTCHA M.': 'NDJOMO M.',
    'PEREDA-BUSTAMANTE V.': 'PEREDA-V.',
    'PEREDA V.': 'PEREDA-V.',
}

SECTION_GROUP = {
    'AUXI 4': ('Qualifiant', "Auxiliaire de l'enfance"),
    'AUXI BF': ('Qualifiant', "Auxiliaire de l'enfance"),
    'Educ 1A': ('Qualifiant', 'Éducateur'),
    'Educ BF': ('Qualifiant', 'Éducateur'),
    'Educ 2': ('Qualifiant', 'Éducateur'),
    'TBJ 1A': ('Qualifiant', 'Technicien de bureau'),
    'TBJ 2': ('Qualifiant', 'Technicien de bureau'),
    'CESS 1': ('CESS', 'CESS jour'),
    'CESS 2': ('CESS', 'CESS jour'),
    'CESS soir': ('CESS', 'CESS soir'),
    'CESS néerlandais': ('CESS', 'CESS néerlandais'),
    'Alpha': ('Langues & Actiris', 'Alphabétisation'),
    'Français soir': ('Langues & Actiris', 'Français soir'),
    'BAPA': ('Langues & Actiris', 'BAPA soir'),
    'Langue des signes': ('Langues & Actiris', 'Langue des signes'),
    'Actiris français': ('Langues & Actiris', 'Actiris français'),
    'Actiris informatique': ('Langues & Actiris', 'Actiris informatique'),
}

SUIVI_SECTION_MAP = {
    'AUXI 4': 'AUXI 4',
    'AUXI BF': 'AUXI BF',
    'Educ 1A': 'Educ 1A',
    'Educ BF': 'Educ BF',
    'TBJ1A': 'TBJ 1A',
    'CESS 2': 'CESS 2',
    'CESS 1 Soir': 'CESS soir',
}

COMMUN_CET_NOTES = {
    ('AUXI 4', '2027-04-15'): 'Commun avec AUXI BF',
    ('AUXI BF', '2027-04-15'): 'Commun avec AUXI 4',
    ('AUXI 4', '2027-06-25'): 'Commun avec AUXI BF',
    ('AUXI BF', '2027-06-25'): 'Commun avec AUXI 4',
    ('Educ 1A', '2027-06-03'): 'Commun avec Educ BF',
    ('Educ BF', '2027-06-03'): 'Commun avec Educ 1A',
}


def norm_prof(p):
    p = re.sub(r'\s+', ' ', p.strip())
    return PROF_ALIASES.get(p, p)


def parse_excel_date(v):
    if v is None:
        return None
    s = str(v).strip()
    if re.fullmatch(r'\d+', s) and 40000 <= int(s) <= 55000:
        return (EXCEL_EPOCH + timedelta(days=int(s))).isoformat()
    return None


def parse_dates_field(v):
    if v is None:
        return {'dates': [], 'note': None, 'raw': ''}
    s = str(v).strip()
    if s in ('', '-'):
        return {'dates': [], 'note': None, 'raw': '-'}
    single = parse_excel_date(s)
    if single:
        return {'dates': [single], 'note': None, 'raw': single}
    dates = []
    for m in re.finditer(r'(\d{2})/(\d{2})/(\d{4})', s):
        dates.append(f'{m.group(3)}-{m.group(2)}-{m.group(1)}')
    note = None
    if 'le matin' in s.lower():
        note = 'le matin'
    elif 'à fixer' in s.lower():
        note = 'à fixer'
    return {'dates': dates, 'note': note, 'raw': s}


def shorten_ue_title(raw_title, section):
    t = re.sub(r'\s+', ' ', raw_title.strip())
    low = t.lower()

    if 'épreuve intégrée' in low or 'epreuve intégrée' in low:
        if 'avec apprentissage' in low:
            return 'Épreuve intégrée CESS (avec langue étrangère)'
        if 'certificat' in low:
            return 'Épreuve intégrée CESS'
        if 'éducateur' in low:
            return 'Épreuve intégrée — Éducateur'
        if 'technicien de bureau' in low:
            return 'Épreuve intégrée — Technicien de bureau'

    if 'REANIMATION CARDIOPULMONAIRE' in t.upper():
        return 'Réanimation cardiopulmonaire et désobstruction (0–3 ans)'
    if t.upper() == 'SECOURISME':
        return 'Secourisme'

    if "PREPARATION A L'APPRENTISSAGE DU FRANÇAIS LANGUE ETRANGERE" in t.upper():
        if 'NIVEAU A' in t.upper():
            return 'Préparation FLE — Niveau A (UEDA)'
        if 'NIVEAU B' in t.upper():
            return 'Préparation FLE — Niveau B (UEDB)'

    if section == 'Langue des signes':
        m_ue = re.search(r'UE\s*(\d+)', t, flags=re.I)
        if m_ue:
            return f'Langue des signes (LSFB) — UE {m_ue.group(1)}'
        m_uf = re.search(r'UF\s*(\d+)', t, flags=re.I)
        if m_uf:
            return f'Langue des signes — UF{m_uf.group(1)} (approfondi)'
        if 'CONVERSATION' in t.upper():
            return 'LSFB — Atelier de conversation (intermédiaire)'

    if section in ('Français soir', 'BAPA', 'Actiris français'):
        m_uf = re.search(r'UF\s*(\d+)\s*-\s*(.+)$', t, flags=re.I)
        if m_uf:
            return f'Français UF{m_uf.group(1)} — {m_uf.group(2).strip().lower()}'

    prefixes = [
        r"^Auxiliaire de l'enfance\s*:\s*",
        r"^Educateur\s*:\s*",
        r"^COMPLEMENT DE FORMATION GENERALE\s*:\s*",
        r"^LANGUE\s*:\s*Français\s*-\s*",
        r"^Langue\s*:\s*",
        r"^Informatique\s*:\s*",
        r"^FORMATION CONTINUE\s*:\s*",
    ]
    clean = t
    for pat in prefixes:
        clean = re.sub(pat, '', clean, flags=re.I).strip()

    letters = [c for c in clean if c.isalpha()]
    if letters and sum(1 for c in letters if c.isupper()) / len(letters) > 0.7:
        clean = clean.lower()
        clean = clean[0].upper() + clean[1:]
        replacements = [
            (r'\bueda\b', 'UEDA'),
            (r'\buedb\b', 'UEDB'),
            (r'\bue\s*([1-9])\b', r'UE \1'),
            (r'\buf([1-9])\b', r'UF\1'),
            (r'\b1 a\b', '1 A'),
            (r'\b1 b\b', '1 B'),
            (r'\bfrancaise\b', 'française'),
            (r'\bfrancais\b', 'français'),
            (r'\beconomique\b', 'économique'),
            (r'\bgeographique\b', 'géographique'),
            (r'\bmathematiques\b', 'mathématiques'),
            (r'\bappliquees\b', 'appliquées'),
            (r'\bappliquee\b', 'appliquée'),
            (r'\bcomptabilite\b', 'comptabilité'),
            (r'\balphabetisation\b', 'Alphabétisation'),
            (r'\bavance\b', 'avancé'),
            (r'\bintermediaire\b', 'intermédiaire'),
            (r'\bnon francophone\b', 'non-francophones'),
            (r'\belements\b', 'Éléments'),
            (r'\bsupport bureautique a la\b', 'Support bureautique à la'),
            (r'\binitiation a la\b', 'Initiation à la'),
            (r'\bintroduction a la\b', 'Introduction à la'),
        ]
        for pat, rep in replacements:
            clean = re.sub(pat, rep, clean, flags=re.I)
        clean = clean[0].upper() + clean[1:]
    else:
        if clean:
            clean = clean[0].upper() + clean[1:]
        clean = clean.replace('Eléments ', 'Éléments ')
        clean = clean.replace(' (convention CF)', '')
        clean = clean.replace(' (convention)', '')

    return clean


def extract_all():
    sections_meta = []
    ues = []
    updated_at = '19 décembre 2026'

    with zipfile.ZipFile(EXCEL_PATH, 'r') as z:
        sst = [''.join(t.text or '' for t in si.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t'))
               for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('main:si', NS)]
        wb = ET.fromstring(z.read('xl/workbook.xml'))
        rel_map = {r.attrib['Id']: r.attrib['Target'].lstrip('/')
                   for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}

        for sh in wb.findall('.//main:sheets/main:sheet', NS):
            sname = sh.attrib['name']
            target = rel_map[sh.attrib['{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id']]
            if not target.startswith('xl/'):
                target = 'xl/' + target
            root = ET.fromstring(z.read(target))

            if sname == 'Accueil':
                for c in root.findall('.//main:sheetData/main:row/main:c', NS):
                    if c.attrib.get('t') == 's':
                        v = c.find('main:v', NS)
                        if v is not None:
                            txt = sst[int(v.text)]
                            m = re.search(r'Dates au (.+?)\.?$', txt)
                            if m:
                                updated_at = m.group(1).strip()
                continue

            rows = {}
            for row in root.findall('.//main:sheetData/main:row', NS):
                rn = int(row.attrib['r'])
                rmap = {}
                for c in row.findall('main:c', NS):
                    col = re.match(r'[A-Z]+', c.attrib['r']).group(0)
                    t = c.attrib.get('t', '')
                    v = c.find('main:v', NS)
                    val = sst[int(v.text)] if t == 's' and v is not None else (v.text if v is not None else None)
                    rmap[col] = val
                rows[rn] = rmap

            title_display = rows.get(2, {}).get('B', sname)
            has_2e = (rows.get(2, {}).get('F') == '2e session')
            pole, famille = SECTION_GROUP.get(sname, ('Autre', sname))
            current_subgroup = None
            sec_ue_count = 0
            only_entretien = True

            for rn in sorted(rows):
                if rn <= 2:
                    continue
                r = rows[rn]
                b = r.get('B')
                if not b:
                    continue
                if r.get('C') is None and r.get('D') is None:
                    current_subgroup = b.strip()
                    continue

                lines = b.split('\n')
                raw_title = lines[0].strip()
                profs = [norm_prof(p) for p in lines[1].split(',') if p.strip()] if len(lines) > 1 else []
                deb = parse_dates_field(r.get('C'))
                fin = parse_dates_field(r.get('D'))
                pt1 = parse_dates_field(r.get('E'))
                if has_2e:
                    s2 = parse_dates_field(r.get('F'))
                    pt2 = parse_dates_field(r.get('G'))
                    cet_raw = (r.get('H') or '').strip()
                else:
                    s2 = {'dates': [], 'note': None, 'raw': '-'}
                    pt2 = {'dates': [], 'note': None, 'raw': '-'}
                    cet_raw = (r.get('F') or '').strip()

                cet_type = 'entretien'
                cet_date = None
                cet_heure = None
                if cet_raw.startswith('Jury'):
                    cet_type = 'jury'
                    m = re.search(r'(\d{2})/(\d{2})/(\d{4})', cet_raw)
                    if m:
                        cet_date = f'{m.group(3)}-{m.group(2)}-{m.group(1)}'
                    only_entretien = False
                elif re.search(r'\d{2}/\d{2}/\d{4}', cet_raw):
                    cet_type = 'cet'
                    m = re.search(r'(\d{2})/(\d{2})/(\d{4})', cet_raw)
                    cet_date = f'{m.group(3)}-{m.group(2)}-{m.group(1)}'
                    mh = re.search(r'(\d{1,2}h\d{2})', cet_raw)
                    cet_heure = mh.group(1) if mh else None
                    only_entretien = False

                sec_ue_count += 1
                ues.append({
                    'id': f'ue-{len(ues) + 1}',
                    'section': sname,
                    'sectionLabel': title_display,
                    'pole': pole,
                    'subgroup': current_subgroup,
                    'title': shorten_ue_title(raw_title, sname),
                    'officialTitle': raw_title,
                    'profs': profs,
                    'debut': deb['dates'][0] if deb['dates'] else None,
                    'fin': fin['dates'][0] if fin['dates'] else None,
                    'pts1': pt1['dates'][0] if pt1['dates'] else None,
                    'pts1Note': pt1['note'],
                    's2': s2['dates'],
                    'pts2': pt2['dates'][0] if pt2['dates'] else None,
                    'pts2Note': pt2['note'],
                    'cetType': cet_type,
                    'cetDate': cet_date,
                    'cetHeure': cet_heure,
                    'cetCommun': COMMUN_CET_NOTES.get((sname, cet_date)),
                })

            sections_meta.append({
                'id': sname,
                'label': title_display,
                'pole': pole,
                'famille': famille,
                'has2e': has_2e,
                'onlyEntretien': only_entretien,
                'ueCount': sec_ue_count,
            })

    suivis = []
    if os.path.exists(CET_HTML_PATH):
        with open(CET_HTML_PATH, encoding='utf-8') as f:
            cet_html = f.read()
        b = cet_html.find('<body>')
        seg = cet_html[b + 11800:b + 21250]
        prof_pat = re.compile(r"[A-ZÉÈÊÀÂÎÔÙÇ][A-ZÉÈÊÀÂÎÔÙÇ\-']+(?:\s+[A-Z][a-zA-Z\-]*\.|-[A-Z]\.)")
        for tr in re.finditer(r'<tr[^>]*>(.*?)</tr>', seg, flags=re.S):
            tds = [re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', td)).strip()
                   for td in re.findall(r'<td[^>]*>(.*?)</td>', tr.group(1), flags=re.S)]
            if len(tds) < 3:
                continue
            sec_raw = re.sub(r'\s*\(\d+/\d+\)\s*$', '', tds[0]).strip()
            sec_id = SUIVI_SECTION_MAP.get(sec_raw, sec_raw)
            md = re.search(r'(\d{2})/(\d{2})/(\d{4})', tds[1])
            mh = re.search(r'(\d{2}h\d{2})\s*-\s*(\d{2}h\d{2})', tds[1])
            if not md:
                continue
            iso = f'{md.group(3)}-{md.group(2)}-{md.group(1)}'
            heure = f'{mh.group(1)} – {mh.group(2)}' if mh else '12h30 – 13h15'
            team = sorted({norm_prof(p) for p in prof_pat.findall(tds[2])})
            note = 'Suivi des élèves (toute la section)'
            if sec_id == 'TBJ 1A' and iso == '2027-05-12':
                note = 'Suivi des élèves + Bases de communication (BCAS)'
            suivis.append({
                'id': f'suivi-{len(suivis) + 1}',
                'section': sec_id,
                'date': iso,
                'heure': heure,
                'label': note,
                'profs': team,
            })

    eis = []
    if os.path.exists(EI_HTML_PATH):
        with open(EI_HTML_PATH, encoding='utf-8') as f:
            ei_html = f.read()
        sec_map = {
            'TBJ2': 'TBJ 2',
            'CESS 1': 'CESS 1',
            'Educ 2': 'Educ 2',
            'CESS 2': 'CESS 2',
            'CESS 1 Soir': 'CESS soir',
            'AUXI OLD 4': 'AUXI OLD 4',
            'AUXI OLD BF': 'AUXI OLD BF',
        }
        for sec_m in re.finditer(r"<section class='carte'>(.*?)</section>", ei_html, flags=re.S):
            blk = sec_m.group(1)
            sec_title = re.search(r'<h2>(.*?)</h2>', blk).group(1).strip()
            ue_items = []
            for um in re.finditer(
                r"<div class='ue'><span class='code'>(.*?)</span>\s*(.*?)\s*<span class='prof'>·\s*(.*?)</span></div>",
                blk,
            ):
                ue_items.append({
                    'code': um.group(1).strip(),
                    'name': re.sub(r'&#x27;', "'", um.group(2).strip()),
                    'profs': [norm_prof(p.strip()) for p in um.group(3).split(',') if p.strip()],
                })
            trs = re.findall(r'<tr><th>(.*?)</th><td>(.*?)</td></tr>', blk, flags=re.S)
            s1_txt = s2_txt = jury_txt = ''
            for th, td in trs:
                th_c = re.sub(r'<[^>]+>', ' ', th).strip()
                td_c = re.sub(r'\s+', ' ', re.sub(r'<br\s*/?>', ' · ', re.sub(r'<(?!br)[^>]+>', ' ', td))).strip()
                if '1re' in th_c:
                    s1_txt = td_c
                elif '2e' in th_c:
                    s2_txt = td_c
                elif 'déterminantes' in th_c:
                    jury_txt = td_c
            eis.append({
                'id': f'ei-{len(eis) + 1}',
                'section': sec_map.get(sec_title, sec_title),
                'sectionLabel': sec_title,
                'ues': ue_items,
                's1': s1_txt,
                's2': s2_txt,
                'jury': jury_txt,
            })

    all_profs = sorted({p for u in ues for p in u['profs']} | {p for s in suivis for p in s['profs']})
    return {
        'updatedAt': updated_at,
        'sections': sections_meta,
        'ues': ues,
        'suivis': suivis,
        'eis': eis,
        'profs': all_profs,
    }


HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Points & CET · 2026–2027</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root {
  /* Apple / iOS Slate & Warm Stone palette */
  --bg: #F5F5F7;
  --surface: #FFFFFF;
  --surface-hover: #FAFAFC;
  --surface-muted: #EFEFF4;
  --glass: rgba(245, 245, 247, 0.78);

  --ink: #1D1D1F;
  --ink-secondary: #6E6E73;
  --ink-tertiary: #8E8E93;

  --slate: #1E293B;
  --slate-hover: #334155;
  --accent: #3B5B8C;
  --accent-soft: #EEF2F8;

  /* Semantic subtle dots */
  --dot-pts: #A37A48;
  --dot-cet: #3B5B8C;
  --dot-suivi: #1E293B;
  --dot-jury: #4B725F;

  --urgent-bg: #FEF6E6;
  --urgent-ink: #9A5B13;

  --hairline: rgba(15, 23, 42, 0.08);
  --hairline-inner: rgba(15, 23, 42, 0.06);

  --radius-sm: 10px;
  --radius-md: 14px;
  --radius-lg: 18px;
  --radius-pill: 999px;

  --shadow-xs: 0 1px 2px rgba(15, 23, 42, 0.04);
  --shadow-popover: 0 12px 36px -6px rgba(15, 23, 42, 0.14), 0 2px 8px -2px rgba(15, 23, 42, 0.06);
  --shadow-sheet: 0 24px 60px -12px rgba(15, 23, 42, 0.22);

  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);

  --font-sans: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', 'Plus Jakarta Sans', 'Segoe UI', sans-serif;
}

*, *::before, *::after { box-sizing: border-box; }

html {
  -webkit-text-size-adjust: 100%;
  scroll-behavior: smooth;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 14.5px;
  line-height: 1.48;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  font-variant-numeric: tabular-nums;
  min-height: 100vh;
}

button, input {
  font-family: inherit;
  color: inherit;
}

button {
  cursor: pointer;
  border: 0;
  background: none;
  padding: 0;
}

button:focus-visible, input:focus-visible, [tabindex="0"]:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* ==================== TOP GLASS NAVBAR ==================== */
.topbar {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--glass);
  backdrop-filter: saturate(180%) blur(20px);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  border-bottom: 1px solid var(--hairline);
}

.topbar-inner {
  max-width: 920px;
  margin: 0 auto;
  padding: 10px 20px;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 12px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--ink);
  justify-self: start;
}

.brand-year {
  color: var(--ink-tertiary);
  font-weight: 500;
}

/* iOS Segmented Control */
.segmented {
  position: relative;
  display: inline-grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  background: rgba(118, 118, 128, 0.12);
  border-radius: 10px;
  padding: 2.5px;
  justify-self: center;
}

.seg-indicator {
  position: absolute;
  top: 2.5px;
  left: 2.5px;
  height: calc(100% - 5px);
  border-radius: 8px;
  background: #FFFFFF;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08), 0 0.5px 1px rgba(0, 0, 0, 0.05);
  transition: transform 220ms var(--ease-out), width 220ms var(--ease-out);
  pointer-events: none;
}

.seg-btn {
  position: relative;
  z-index: 1;
  padding: 6px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--ink-secondary);
  white-space: nowrap;
  transition: color 150ms ease, transform 120ms var(--ease-out);
}

.seg-btn:active { transform: scale(0.97); }
.seg-btn[aria-selected="true"] {
  color: var(--ink);
  font-weight: 600;
}

.top-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  justify-self: end;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 11px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ink-secondary);
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid var(--hairline);
  transition: background-color 140ms ease, color 140ms ease, transform 120ms var(--ease-out);
}

.icon-btn:active { transform: scale(0.96); }
.icon-btn svg { width: 14px; height: 14px; flex-shrink: 0; }

.icon-btn.primary {
  background: var(--slate);
  border-color: var(--slate);
  color: #FFFFFF;
}

@media (hover: hover) and (pointer: fine) {
  .icon-btn:not(.primary):hover { background: #FFFFFF; color: var(--ink); }
  .icon-btn.primary:hover { background: var(--slate-hover); }
}

/* ==================== PAGE CONTAINER ==================== */
.container {
  max-width: 920px;
  margin: 0 auto;
  padding: 28px 20px 88px;
}

/* ==================== LARGE HEADER (iOS STYLE) ==================== */
.page-head {
  margin-bottom: 20px;
}

.title-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.page-title {
  margin: 0;
  font-size: clamp(26px, 4vw, 34px);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.12;
  color: var(--ink);
}

.reset-link {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--accent);
  padding: 4px 2px;
  transition: opacity 140ms ease, transform 120ms var(--ease-out);
}

.reset-link:active { transform: scale(0.97); }
.reset-link[hidden] { display: none; }

@media (hover: hover) and (pointer: fine) {
  .reset-link:hover { opacity: 0.75; }
}

.page-subtitle {
  margin: 6px 0 0;
  font-size: 14px;
  color: var(--ink-secondary);
  line-height: 1.45;
}

.page-subtitle strong {
  color: var(--ink);
  font-weight: 600;
}

/* ==================== SPOTLIGHT SEARCH ==================== */
.search-area {
  position: relative;
  margin-bottom: 16px;
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 14px;
  width: 16px;
  height: 16px;
  color: var(--ink-tertiary);
  pointer-events: none;
}

.search-input {
  width: 100%;
  height: 44px;
  padding: 0 42px 0 40px;
  background: var(--surface);
  border: 1px solid var(--hairline);
  border-radius: 12px;
  box-shadow: var(--shadow-xs);
  font-size: 14.5px;
  color: var(--ink);
  transition: border-color 150ms ease, box-shadow 150ms ease;
}

.search-input::placeholder {
  color: var(--ink-tertiary);
}

.search-input:focus {
  outline: none;
  border-color: rgba(59, 91, 140, 0.45);
  box-shadow: 0 0 0 3.5px rgba(59, 91, 140, 0.12);
}

.search-kbd {
  position: absolute;
  right: 12px;
  font-size: 11px;
  font-weight: 600;
  color: var(--ink-tertiary);
  background: var(--bg);
  border: 1px solid var(--hairline);
  border-radius: 5px;
  padding: 1px 6px;
  pointer-events: none;
}

.search-clear {
  position: absolute;
  right: 10px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #E5E5EA;
  color: var(--ink-secondary);
  display: none;
  place-items: center;
  transition: transform 120ms var(--ease-out), background-color 120ms ease;
}

.search-clear.visible { display: grid; }
.search-clear.visible + .search-kbd { display: none; }
.search-clear:active { transform: scale(0.92); }

/* Dropdown */
.combo-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid var(--hairline);
  border-radius: 14px;
  box-shadow: var(--shadow-popover);
  max-height: 340px;
  overflow-y: auto;
  z-index: 60;
  padding: 6px;
  opacity: 0;
  transform: translateY(-5px) scale(0.985);
  transform-origin: top center;
  pointer-events: none;
  transition: opacity 160ms var(--ease-out), transform 180ms var(--ease-out);
}

.combo-dropdown.open {
  opacity: 1;
  transform: translateY(0) scale(1);
  pointer-events: auto;
}

.combo-heading {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ink-tertiary);
  padding: 8px 10px 4px;
}

.combo-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 10px;
  border-radius: 9px;
  font-size: 14px;
  text-align: left;
  transition: background-color 100ms ease;
}

.combo-item[aria-selected="true"] {
  background: var(--accent-soft);
  color: var(--slate);
}

@media (hover: hover) and (pointer: fine) {
  .combo-item:hover { background: var(--bg); }
  .combo-item[aria-selected="true"]:hover { background: var(--accent-soft); }
}

.combo-name { font-weight: 500; }
.combo-item.is-current .combo-name { font-weight: 600; color: var(--accent); }
.combo-meta { font-size: 12px; color: var(--ink-tertiary); white-space: nowrap; }
.combo-empty { padding: 20px 12px; text-align: center; color: var(--ink-secondary); font-size: 13.5px; }

/* ==================== FILTER ROW ==================== */
.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 24px;
  min-height: 32px;
}

.filter-pills {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  padding: 2px 0;
}
.filter-pills::-webkit-scrollbar { display: none; }

.chip {
  flex-shrink: 0;
  height: 30px;
  padding: 0 12px;
  border-radius: var(--radius-pill);
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ink-secondary);
  background: transparent;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background-color 140ms ease, color 140ms ease, transform 120ms var(--ease-out);
}

.chip:active { transform: scale(0.96); }

.chip.active {
  background: var(--surface);
  border-color: var(--hairline);
  color: var(--ink);
  font-weight: 600;
  box-shadow: var(--shadow-xs);
}

@media (hover: hover) and (pointer: fine) {
  .chip:not(.active):hover { background: rgba(15, 23, 42, 0.04); color: var(--ink); }
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dot-pts { background: var(--dot-pts); }
.dot-cet { background: var(--dot-cet); }
.dot-suivi { background: var(--dot-suivi); }
.dot-jury { background: var(--dot-jury); }

/* iOS Toggle */
.past-toggle {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ink-secondary);
  transition: color 140ms ease;
}

.ios-switch {
  width: 34px;
  height: 20px;
  border-radius: var(--radius-pill);
  background: rgba(120, 120, 128, 0.24);
  position: relative;
  transition: background-color 180ms var(--ease-out);
}

.past-toggle[aria-pressed="true"] .ios-switch {
  background: var(--slate);
}

.ios-knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #FFFFFF;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.18);
  transition: transform 180ms var(--ease-out);
}

.past-toggle[aria-pressed="true"] .ios-knob {
  transform: translateX(14px);
}

/* ==================== INSET GROUPED LISTS (iOS) ==================== */
.group-block {
  margin-bottom: 26px;
}

.group-label {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 0 14px 8px;
}

.group-title {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-secondary);
}

.group-count {
  font-size: 12px;
  color: var(--ink-tertiary);
}

.grouped-card {
  background: var(--surface);
  border-radius: var(--radius-lg);
  border: 1px solid var(--hairline);
  box-shadow: var(--shadow-xs);
  overflow: hidden;
}

/* Agenda Row */
.row-item {
  position: relative;
  width: 100%;
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 13px 16px;
  text-align: left;
  background: var(--surface);
  transition: background-color 120ms ease;
}

.row-item + .row-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 84px;
  right: 0;
  height: 1px;
  background: var(--hairline-inner);
}

.row-item:active { background: var(--surface-muted); }

@media (hover: hover) and (pointer: fine) {
  .row-item:hover { background: var(--surface-hover); }
}

.row-item.is-past { opacity: 0.5; }

.row-date {
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.15;
}

.row-day {
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--ink);
}

.row-dow {
  font-size: 11px;
  font-weight: 500;
  color: var(--ink-tertiary);
  text-transform: lowercase;
}

.row-main { min-width: 0; }

.row-title {
  font-size: 14.5px;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: -0.01em;
  line-height: 1.32;
  margin-bottom: 3px;
}

.row-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--ink-secondary);
}

.meta-sep { color: var(--ink-tertiary); }

.row-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.row-time {
  font-size: 13px;
  font-weight: 500;
  color: var(--ink-secondary);
  white-space: nowrap;
}

.urgent-pill {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--urgent-ink);
  background: var(--urgent-bg);
  padding: 3px 8px;
  border-radius: 6px;
  white-space: nowrap;
}

.chevron {
  width: 15px;
  height: 15px;
  color: #C7C7CC;
  flex-shrink: 0;
}

/* ==================== SECTIONS LIST & TABLE ==================== */
.sec-row {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 18px;
  text-align: left;
  background: var(--surface);
  transition: background-color 120ms ease;
}

.sec-row + .sec-row::before {
  content: '';
  position: absolute;
  top: 0;
  left: 18px;
  right: 0;
  height: 1px;
  background: var(--hairline-inner);
}

.sec-row:active { background: var(--surface-muted); }
@media (hover: hover) and (pointer: fine) {
  .sec-row:hover { background: var(--surface-hover); }
}

.sec-row-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: -0.01em;
}

.sec-row-sub {
  font-size: 12.5px;
  color: var(--ink-secondary);
  margin-top: 1px;
}

.sec-row-right {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12.5px;
  color: var(--ink-secondary);
  white-space: nowrap;
}

/* Info callout above section table */
.quiet-note {
  background: var(--surface);
  border: 1px solid var(--hairline);
  border-radius: var(--radius-md);
  padding: 12px 16px;
  margin-bottom: 14px;
  font-size: 13px;
  color: var(--ink-secondary);
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}

.quiet-note strong { color: var(--ink); font-weight: 600; }

/* Clean Table */
.clean-table {
  width: 100%;
  border-collapse: collapse;
}

.clean-table th {
  text-align: left;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-tertiary);
  padding: 12px 16px;
  border-bottom: 1px solid var(--hairline);
  background: #FBFBFD;
  white-space: nowrap;
}

.clean-table td {
  padding: 13px 16px;
  border-bottom: 1px solid var(--hairline-inner);
  vertical-align: middle;
  font-size: 13.5px;
}

.clean-table tbody tr:last-child td { border-bottom: 0; }

.clean-table tr.sub-tr td {
  background: #F9F9FB;
  font-size: 11.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-secondary);
  padding: 8px 16px;
}

.clean-table tr.ue-tr {
  cursor: pointer;
  transition: background-color 110ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .clean-table tr.ue-tr:hover { background: var(--surface-hover); }
}

.td-title { font-weight: 600; color: var(--ink); line-height: 1.32; }
.td-profs { font-size: 12.5px; color: var(--ink-secondary); margin-top: 2px; }
.td-date { color: var(--ink); font-weight: 500; white-space: nowrap; }
.td-date-strong { color: var(--ink); font-weight: 600; white-space: nowrap; }
.td-muted { color: var(--ink-tertiary); white-space: nowrap; }
.td-cet { color: var(--accent); font-weight: 600; white-space: nowrap; }
.td-jury { color: var(--dot-jury); font-weight: 600; white-space: nowrap; }

.mobile-ue-list { display: none; }

/* ==================== EPREUVES INTEGREES ==================== */
.ei-row {
  position: relative;
  padding: 18px 20px;
}

.ei-row + .ei-row::before {
  content: '';
  position: absolute;
  top: 0;
  left: 20px;
  right: 0;
  height: 1px;
  background: var(--hairline-inner);
}

.ei-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.ei-sec {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--ink);
}

.ei-role {
  font-size: 12px;
  font-weight: 600;
  color: var(--accent);
}

.ei-ues {
  display: grid;
  gap: 4px;
  margin-bottom: 12px;
  font-size: 13.5px;
}

.ei-code {
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-secondary);
  margin-right: 6px;
}

.ei-grid-info {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--hairline-inner);
  font-size: 12.5px;
}

.ei-k {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-tertiary);
  margin-bottom: 3px;
}

.ei-v { color: var(--ink-secondary); line-height: 1.4; }

/* ==================== EMPTY STATE ==================== */
.empty-state {
  background: var(--surface);
  border: 1px solid var(--hairline);
  border-radius: var(--radius-lg);
  padding: 44px 20px;
  text-align: center;
  color: var(--ink-secondary);
}

.empty-state h3 {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
  color: var(--ink);
}

/* ==================== SHEET / DRAWER ==================== */
.backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.24);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  z-index: 90;
  opacity: 0;
  pointer-events: none;
  transition: opacity 220ms var(--ease-out);
}

.backdrop.open { opacity: 1; pointer-events: auto; }

.sheet {
  position: fixed;
  top: 12px;
  right: 12px;
  bottom: 12px;
  width: min(440px, calc(100vw - 24px));
  background: var(--surface);
  border: 1px solid var(--hairline);
  border-radius: 20px;
  box-shadow: var(--shadow-sheet);
  z-index: 100;
  display: flex;
  flex-direction: column;
  transform: translateX(calc(100% + 24px));
  transition: transform 300ms var(--ease-drawer);
  overflow: hidden;
}

.sheet.open { transform: translateX(0); }

.sheet-handle {
  display: none;
  width: 36px;
  height: 4px;
  border-radius: 99px;
  background: #D1D1D6;
  margin: 10px auto 0;
}

.sheet-head {
  padding: 20px 20px 14px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--hairline-inner);
}

.sheet-kicker {
  font-size: 12px;
  font-weight: 600;
  color: var(--accent);
  margin-bottom: 3px;
}

.sheet-title {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.25;
  color: var(--ink);
}

.sheet-close {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--surface-muted);
  color: var(--ink-secondary);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  transition: transform 120ms var(--ease-out), background-color 120ms ease;
}

.sheet-close:active { transform: scale(0.92); }
@media (hover: hover) and (pointer: fine) {
  .sheet-close:hover { background: #E5E5EA; color: var(--ink); }
}

.sheet-body {
  flex: 1;
  overflow-y: auto;
  padding: 18px 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.kv-card {
  background: var(--bg);
  border-radius: 14px;
  padding: 4px 14px;
}

.kv-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--hairline-inner);
  font-size: 13.5px;
}

.kv-row:last-child { border-bottom: 0; }
.kv-k { color: var(--ink-secondary); }
.kv-v { font-weight: 600; color: var(--ink); text-align: right; }
.kv-v.accent { color: var(--accent); }
.kv-v.urgent { color: var(--urgent-ink); }

.sheet-sec-label {
  font-size: 11.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-tertiary);
  margin-bottom: 8px;
}

.prof-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.prof-btn {
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  font-size: 13px;
  font-weight: 500;
  background: var(--bg);
  color: var(--ink);
  border: 1px solid var(--hairline);
  transition: background-color 120ms ease, transform 120ms var(--ease-out);
}

.prof-btn:active { transform: scale(0.96); }
@media (hover: hover) and (pointer: fine) {
  .prof-btn:hover { background: var(--slate); color: #FFFFFF; border-color: var(--slate); }
}

.official-note {
  font-size: 12.5px;
  color: var(--ink-secondary);
  line-height: 1.5;
  padding-top: 12px;
  border-top: 1px solid var(--hairline-inner);
}

.sheet-foot {
  padding: 14px 20px;
  border-top: 1px solid var(--hairline-inner);
  display: flex;
  gap: 8px;
  background: #FBFBFD;
}

.sheet-btn {
  flex: 1;
  height: 40px;
  border-radius: 11px;
  font-size: 13.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: transform 130ms var(--ease-out), background-color 140ms ease;
}

.sheet-btn:active { transform: scale(0.97); }
.sheet-btn.primary { background: var(--slate); color: #FFFFFF; }
.sheet-btn.secondary { background: var(--bg); color: var(--ink); border: 1px solid var(--hairline); }

@media (hover: hover) and (pointer: fine) {
  .sheet-btn.primary:hover { background: var(--slate-hover); }
  .sheet-btn.secondary:hover { background: #EAEAEF; }
}

/* ==================== TOAST ==================== */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translate(-50%, 16px);
  background: rgba(29, 29, 31, 0.92);
  backdrop-filter: blur(12px);
  color: #FFFFFF;
  padding: 10px 16px;
  border-radius: var(--radius-pill);
  font-size: 13px;
  font-weight: 500;
  box-shadow: var(--shadow-popover);
  z-index: 120;
  opacity: 0;
  pointer-events: none;
  transition: transform 200ms var(--ease-out), opacity 180ms var(--ease-out);
  white-space: nowrap;
}

.toast.show {
  opacity: 1;
  transform: translate(-50%, 0);
}

/* ==================== ANIMATIONS ==================== */
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

.reveal { animation: fadeUp 220ms var(--ease-out) both; }

/* ==================== RESPONSIVE ==================== */
@media (max-width: 720px) {
  .topbar-inner {
    grid-template-columns: 1fr auto;
    padding: 10px 14px;
    gap: 10px;
  }
  .segmented {
    grid-column: 1 / -1;
    order: 3;
    width: 100%;
  }
  .seg-btn { padding: 7px 8px; }
  .icon-btn span { display: none; }
  .icon-btn { padding: 0 9px; }

  .container { padding: 18px 14px 72px; }
  .search-kbd { display: none; }

  .filter-bar { flex-wrap: wrap; gap: 8px; }

  .row-item {
    grid-template-columns: 44px minmax(0, 1fr) auto;
    gap: 10px;
    padding: 12px 14px;
  }
  .row-item + .row-item::before { left: 68px; }
  .row-day { font-size: 16px; }
  .row-right { flex-direction: column; align-items: flex-end; gap: 2px; }
  .chevron { display: none; }

  .clean-table { display: none; }
  .mobile-ue-list { display: block; }

  .m-sub {
    padding: 8px 14px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--ink-secondary);
    background: #F9F9FB;
    border-top: 1px solid var(--hairline-inner);
    border-bottom: 1px solid var(--hairline-inner);
  }

  .m-ue {
    position: relative;
    width: 100%;
    text-align: left;
    padding: 13px 14px;
    background: var(--surface);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .m-ue + .m-ue::before {
    content: '';
    position: absolute;
    top: 0;
    left: 14px;
    right: 0;
    height: 1px;
    background: var(--hairline-inner);
  }
  .m-ue:active { background: var(--surface-muted); }

  .m-dates {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 12px;
    font-size: 12.5px;
  }
  .m-k { display: block; font-size: 10.5px; color: var(--ink-tertiary); margin-bottom: 1px; }

  .ei-grid-info { grid-template-columns: 1fr; gap: 8px; }

  /* Bottom Sheet */
  .sheet {
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    max-height: 86vh;
    border-radius: 20px 20px 0 0;
    border-bottom: 0;
    transform: translateY(100%);
  }
  .sheet.open { transform: translateY(0); }
  .sheet-handle { display: block; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

/* ==================== PRINT ==================== */
@media print {
  body { background: #FFFFFF; font-size: 10.5pt; }
  .topbar, .search-area, .filter-bar, .reset-link, .chevron, .backdrop, .sheet, .toast { display: none !important; }
  .container { padding: 0; max-width: none; }
  .grouped-card { border-color: #D1D1D6; box-shadow: none; break-inside: avoid; }
  .clean-table { display: table !important; }
  .mobile-ue-list { display: none !important; }
}
</style>
</head>
<body>

<nav class="topbar" aria-label="Navigation principale">
  <div class="topbar-inner">
    <button type="button" class="brand" id="brandBtn">
      <span>IFC Ixelles</span>
      <span class="brand-year">2026–2027</span>
    </button>

    <div id="segmented" class="segmented" role="tablist" aria-label="Vue">
      <div id="segIndicator" class="seg-indicator"></div>
      <button class="seg-btn" role="tab" data-view="agenda" aria-selected="true" type="button">Agenda</button>
      <button class="seg-btn" role="tab" data-view="sections" aria-selected="false" type="button">Sections</button>
      <button class="seg-btn" role="tab" data-view="ei" aria-selected="false" type="button">Épreuves</button>
    </div>

    <div class="top-actions">
      <button id="btnExportIcs" class="icon-btn primary" type="button" title="Exporter l'agenda au format calendrier (.ics)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
        <span>Agenda .ics</span>
      </button>
      <button id="btnPrint" class="icon-btn" type="button" title="Imprimer cette vue">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
        <span>Imprimer</span>
      </button>
    </div>
  </div>
</nav>

<main class="container">
  <header class="page-head">
    <div class="title-row">
      <h1 id="pageTitle" class="page-title">Points &amp; CET</h1>
      <button id="resetLink" class="reset-link" type="button" hidden>Tout afficher</button>
    </div>
    <p id="pageSub" class="page-subtitle"></p>
  </header>

  <section class="search-area">
    <div class="search-box">
      <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
      <input id="searchInput" class="search-input" type="text" autocomplete="off" placeholder="Choisir un professeur ou une section…" aria-label="Choisir un professeur ou une section" aria-expanded="false" aria-controls="comboDropdown">
      <button id="searchClear" class="search-clear" type="button" aria-label="Effacer">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>
      <span class="search-kbd">/</span>
    </div>
    <div id="comboDropdown" class="combo-dropdown" role="listbox"></div>
  </section>

  <div id="filterBar" class="filter-bar">
    <div id="filterPills" class="filter-pills"></div>
    <button id="togglePast" class="past-toggle" type="button" aria-pressed="true">
      <span id="togglePastText">À venir</span>
      <span class="ios-switch"><span class="ios-knob"></span></span>
    </button>
  </div>

  <div id="content"></div>
</main>

<div id="backdrop" class="backdrop"></div>
<aside id="sheet" class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" aria-hidden="true">
  <div class="sheet-handle"></div>
  <div class="sheet-head">
    <div>
      <div id="sheetKicker" class="sheet-kicker"></div>
      <h2 id="sheetTitle" class="sheet-title"></h2>
    </div>
    <button id="sheetClose" class="sheet-close" type="button" aria-label="Fermer">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
    </button>
  </div>
  <div id="sheetBody" class="sheet-body"></div>
  <div id="sheetFoot" class="sheet-foot"></div>
</aside>

<div id="toast" class="toast" role="status" aria-live="polite"></div>

<script>
const DATA = __DATA_JSON__;

const MONTHS_FR = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const DAYS_SHORT = ['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'];

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

function normStr(s) {
  return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function parseIso(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function fmtShort(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function fmtHuman(iso) {
  const dt = parseIso(iso);
  if (!dt) return '—';
  return `${DAYS_SHORT[dt.getDay()]} ${dt.getDate()} ${MONTHS_FR[dt.getMonth()]} ${dt.getFullYear()}`;
}

function fmtCompact(iso) {
  const dt = parseIso(iso);
  if (!dt) return '—';
  return `${DAYS_SHORT[dt.getDay()]} ${dt.getDate()} ${MONTHS_FR[dt.getMonth()]}`;
}

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}

function daysBetween(a, b) {
  const da = parseIso(a), db = parseIso(b);
  return da && db ? Math.round((db - da) / 86400000) : null;
}

function profMatchesText(prof, text) {
  if (!prof || !text) return false;
  const surname = normStr(prof.split(/[\s-]/)[0]);
  return surname.length >= 3 && normStr(text).includes(surname);
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => t.classList.remove('show'), 2400);
}

// ==================== STATE ====================
const STORAGE_KEY = 'ifc_points_cet_2026_2027_ctx';
const state = {
  mode: 'all',
  value: null,
  view: 'agenda',
  eventFilter: 'all',
  poleFilter: 'all',
  hidePast: true,
  comboOpen: false,
  comboIndex: -1,
};

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (saved && saved.mode === 'prof' && DATA.profs.includes(saved.value)) {
    state.mode = 'prof';
    state.value = saved.value;
  } else if (saved && saved.mode === 'section' && DATA.sections.some(s => s.id === saved.value)) {
    state.mode = 'section';
    state.value = saved.value;
    state.view = 'sections';
  }
} catch (_) {}

function saveContext() {
  try {
    if (state.mode === 'all') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: state.mode, value: state.value }));
  } catch (_) {}
}

// ==================== DATA QUERIES ====================
function getUes() {
  if (state.mode === 'prof') return DATA.ues.filter(u => u.profs.includes(state.value));
  if (state.mode === 'section') return DATA.ues.filter(u => u.section === state.value);
  return DATA.ues;
}

function getSuivis() {
  if (state.mode === 'prof') return DATA.suivis.filter(s => s.profs.includes(state.value));
  if (state.mode === 'section') return DATA.suivis.filter(s => s.section === state.value);
  return DATA.suivis;
}

function getEis() {
  if (state.mode === 'prof') {
    return DATA.eis.filter(ei =>
      ei.ues.some(u => u.profs.some(p => profMatchesText(state.value, p))) ||
      profMatchesText(state.value, ei.jury)
    );
  }
  if (state.mode === 'section') return DATA.eis.filter(ei => ei.section === state.value);
  return DATA.eis;
}

function buildEvents() {
  const ues = getUes();
  const suivis = getSuivis();
  const events = [];

  for (const u of ues) {
    if (u.pts1) {
      const isJuryDay = u.cetType === 'jury' && u.pts1 === u.cetDate;
      if (!isJuryDay) {
        events.push({
          id: `p1-${u.id}`,
          kind: 'pts',
          urgent: false,
          date: u.pts1,
          heure: null,
          section: u.section,
          title: u.title,
          typeLabel: 'Points 1re session',
          profs: u.profs,
          ueIds: [u.id],
          meta: u.fin ? `Fin le ${fmtShort(u.fin)}` : '',
        });
      }
    }
    if (u.pts2) {
      const urgent = u.pts2Note === 'le matin';
      events.push({
        id: `p2-${u.id}`,
        kind: 'pts',
        urgent,
        date: u.pts2,
        heure: urgent ? 'Matin du CET' : null,
        section: u.section,
        title: u.title,
        typeLabel: 'Points 2e session',
        profs: u.profs,
        ueIds: [u.id],
        meta: u.s2.length ? `2e sess. ${u.s2.map(fmtShort).join(' & ')}` : '',
      });
    }
  }

  const buckets = new Map();
  for (const u of ues) {
    if (u.cetType === 'cet' && u.cetDate) {
      const k = `cet|${u.section}|${u.cetDate}|${u.cetHeure || ''}`;
      if (!buckets.has(k)) {
        buckets.set(k, { id: `ev-${k}`, kind: 'cet', date: u.cetDate, heure: u.cetHeure, section: u.section, commun: u.cetCommun, ues: [], profs: new Set() });
      }
      const b = buckets.get(k);
      b.ues.push(u);
      u.profs.forEach(p => b.profs.add(p));
    } else if (u.cetType === 'jury' && u.cetDate) {
      const k = `jury|${u.section}|${u.cetDate}`;
      if (!buckets.has(k)) {
        buckets.set(k, { id: `ev-${k}`, kind: 'jury', date: u.cetDate, heure: 'Jour même', section: u.section, commun: null, ues: [], profs: new Set() });
      }
      const b = buckets.get(k);
      b.ues.push(u);
      u.profs.forEach(p => b.profs.add(p));
    }
  }

  for (const b of buckets.values()) {
    const names = b.ues.map(u => u.title);
    const title = b.kind === 'jury'
      ? (names.length > 1 ? `Épreuves intégrées (${names.length})` : names[0])
      : (names.length > 2 ? `CET · ${names.length} UE (${names.slice(0, 2).join(', ')}…)` : `CET · ${names.join(' / ')}`);
    events.push({
      id: b.id,
      kind: b.kind,
      urgent: false,
      date: b.date,
      heure: b.heure,
      section: b.section,
      commun: b.commun,
      title,
      typeLabel: b.kind === 'jury' ? 'Jury & points' : (b.commun ? `CET d'UE (${b.commun})` : "CET d'UE"),
      profs: Array.from(b.profs).sort(),
      ueIds: b.ues.map(u => u.id),
      meta: b.ues.length > 1 ? `${b.ues.length} UE` : '',
    });
  }

  for (const s of suivis) {
    events.push({
      id: `ev-${s.id}`,
      kind: 'suivi',
      urgent: false,
      date: s.date,
      heure: s.heure,
      section: s.section,
      title: s.label,
      typeLabel: 'CET de suivi',
      profs: s.profs,
      suiviId: s.id,
      meta: `${s.profs.length} profs`,
    });
  }

  const ord = { pts: 1, suivi: 2, cet: 3, jury: 4 };
  events.sort((a, b) => a.date.localeCompare(b.date) || (ord[a.kind] - ord[b.kind]) || a.section.localeCompare(b.section));
  return events;
}

// ==================== COMBOBOX ====================
const searchInput = document.getElementById('searchInput');
const searchClear = document.getElementById('searchClear');
const comboDropdown = document.getElementById('comboDropdown');
let comboItems = [];

function renderCombo() {
  const q = normStr(searchInput.value);
  const profCounts = {};
  for (const u of DATA.ues) for (const p of u.profs) profCounts[p] = (profCounts[p] || 0) + 1;

  const profs = DATA.profs.filter(p => !q || normStr(p).includes(q));
  const secs = DATA.sections.filter(s => !q || normStr(s.id).includes(q) || normStr(s.label).includes(q) || normStr(s.pole).includes(q));

  comboItems = [];
  let html = '';

  if (profs.length) {
    html += `<div class="combo-heading">Professeurs</div>`;
    for (const p of profs) {
      const idx = comboItems.length;
      comboItems.push({ type: 'prof', value: p });
      const cur = state.mode === 'prof' && state.value === p ? ' is-current' : '';
      html += `<button type="button" class="combo-item${cur}" role="option" data-idx="${idx}">
        <span class="combo-name">${esc(p)}</span>
        <span class="combo-meta">${profCounts[p] || 0} UE</span>
      </button>`;
    }
  }

  if (secs.length) {
    html += `<div class="combo-heading">Sections</div>`;
    for (const s of secs) {
      const idx = comboItems.length;
      comboItems.push({ type: 'section', value: s.id });
      const cur = state.mode === 'section' && state.value === s.id ? ' is-current' : '';
      html += `<button type="button" class="combo-item${cur}" role="option" data-idx="${idx}">
        <span class="combo-name">${esc(s.label)}</span>
        <span class="combo-meta">${s.ueCount} UE</span>
      </button>`;
    }
  }

  if (!comboItems.length) {
    html = `<div class="combo-empty">Aucun résultat pour « ${esc(searchInput.value)} »</div>`;
  }

  comboDropdown.innerHTML = html;
  state.comboIndex = comboItems.length ? 0 : -1;
  syncComboHighlight();
}

function syncComboHighlight() {
  const els = comboDropdown.querySelectorAll('.combo-item');
  els.forEach((el, i) => {
    const sel = i === state.comboIndex;
    el.setAttribute('aria-selected', sel ? 'true' : 'false');
    if (sel) el.scrollIntoView({ block: 'nearest' });
  });
}

function openCombo() {
  state.comboOpen = true;
  renderCombo();
  comboDropdown.classList.add('open');
  searchInput.setAttribute('aria-expanded', 'true');
}

function closeCombo() {
  state.comboOpen = false;
  comboDropdown.classList.remove('open');
  searchInput.setAttribute('aria-expanded', 'false');
}

function selectContext(mode, value, silent = false) {
  state.mode = mode;
  state.value = value;
  if (mode === 'prof') {
    searchInput.value = value;
    state.view = 'agenda';
  } else if (mode === 'section') {
    const sec = DATA.sections.find(s => s.id === value);
    searchInput.value = sec ? sec.label : value;
    state.view = 'sections';
  } else {
    searchInput.value = '';
  }
  searchClear.classList.toggle('visible', mode !== 'all');
  closeCombo();
  saveContext();
  renderAll();
  if (!silent && mode === 'prof') showToast(`Profil ${value} mémorisé`);
}

searchInput.addEventListener('focus', () => { searchInput.select(); openCombo(); });
searchInput.addEventListener('input', () => {
  searchClear.classList.toggle('visible', searchInput.value.length > 0 || state.mode !== 'all');
  if (!state.comboOpen) openCombo(); else renderCombo();
});
searchInput.addEventListener('keydown', (e) => {
  if (!state.comboOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) { openCombo(); return; }
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (comboItems.length) { state.comboIndex = (state.comboIndex + 1) % comboItems.length; syncComboHighlight(); }
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (comboItems.length) { state.comboIndex = (state.comboIndex - 1 + comboItems.length) % comboItems.length; syncComboHighlight(); }
  } else if (e.key === 'Enter' && state.comboIndex >= 0 && comboItems[state.comboIndex]) {
    e.preventDefault();
    const it = comboItems[state.comboIndex];
    selectContext(it.type, it.value);
    searchInput.blur();
  } else if (e.key === 'Escape') {
    closeCombo();
    searchInput.blur();
  }
});

comboDropdown.addEventListener('mousedown', (e) => {
  const btn = e.target.closest('.combo-item');
  if (!btn) return;
  e.preventDefault();
  const it = comboItems[Number(btn.dataset.idx)];
  if (it) selectContext(it.type, it.value);
});

searchClear.addEventListener('click', () => { selectContext('all', null, true); searchInput.focus(); });
document.getElementById('resetLink').addEventListener('click', () => selectContext('all', null, true));
document.getElementById('brandBtn').addEventListener('click', () => { selectContext('all', null, true); state.view = 'agenda'; renderAll(); });

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-area')) closeCombo();
});

document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== searchInput && !document.getElementById('sheet').classList.contains('open')) {
    e.preventDefault();
    searchInput.focus();
  } else if (e.key === 'Escape' && document.getElementById('sheet').classList.contains('open')) {
    closeSheet();
  }
});

// ==================== SEGMENTED & CONTROLS ====================
function syncSegment() {
  const seg = document.getElementById('segmented');
  const active = seg.querySelector('.seg-btn[aria-selected="true"]');
  const ind = document.getElementById('segIndicator');
  if (!active || !ind) return;
  ind.style.width = `${active.offsetWidth}px`;
  ind.style.transform = `translateX(${active.offsetLeft - 2.5}px)`;
}

document.getElementById('segmented').addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  state.view = btn.dataset.view;
  renderAll();
});

window.addEventListener('resize', syncSegment);

document.getElementById('togglePast').addEventListener('click', () => {
  state.hidePast = !state.hidePast;
  renderAll();
});

document.getElementById('btnPrint').addEventListener('click', () => window.print());
document.getElementById('btnExportIcs').addEventListener('click', () => exportAgendaIcs());

// ==================== HEADER & FILTER BAR ====================
function renderHeader(allEvents) {
  const titleEl = document.getElementById('pageTitle');
  const subEl = document.getElementById('pageSub');
  const resetEl = document.getElementById('resetLink');
  const today = todayIso();
  const next = allEvents.find(e => e.date >= today);

  resetEl.hidden = state.mode === 'all';

  if (state.mode === 'prof') {
    const ues = getUes();
    const secs = [...new Set(ues.map(u => u.section))];
    titleEl.textContent = state.value;
    if (next) {
      const diff = daysBetween(today, next.date);
      const when = diff === 0 ? "aujourd'hui" : diff === 1 ? 'demain' : `dans ${diff} j`;
      subEl.innerHTML = `${secs.join(' · ')} — Prochaine échéance : <strong>${esc(fmtCompact(next.date))}</strong> (${esc(next.typeLabel)}, ${when})`;
    } else {
      subEl.textContent = `${secs.join(' · ')} · Aucune échéance à venir`;
    }
  } else if (state.mode === 'section') {
    const sec = DATA.sections.find(s => s.id === state.value);
    titleEl.textContent = sec ? sec.label : state.value;
    if (next) {
      subEl.innerHTML = `${sec.ueCount} UE — Prochaine échéance : <strong>${esc(fmtCompact(next.date))}</strong> (${esc(next.typeLabel)})`;
    } else {
      subEl.textContent = `${sec ? sec.ueCount : 0} UE · Dates au ${DATA.updatedAt}`;
    }
  } else {
    titleEl.textContent = 'Points & CET';
    subEl.textContent = `${DATA.sections.length} sections · ${DATA.ues.length} UE · Mis à jour le ${DATA.updatedAt}`;
  }
}

function renderFilterBar(allEvents) {
  const bar = document.getElementById('filterBar');
  const pills = document.getElementById('filterPills');
  const toggle = document.getElementById('togglePast');
  const toggleTxt = document.getElementById('togglePastText');
  const today = todayIso();

  if (state.view === 'agenda') {
    bar.style.display = 'flex';
    toggle.style.display = 'inline-flex';
    toggle.setAttribute('aria-pressed', state.hidePast ? 'true' : 'false');
    const pastCnt = allEvents.filter(e => e.date < today).length;
    toggleTxt.textContent = state.hidePast && pastCnt ? `À venir (${pastCnt} passées)` : 'À venir';

    const items = [
      { id: 'all', label: 'Tout', dot: '' },
      { id: 'pts', label: 'Points', dot: 'dot-pts' },
      { id: 'cet', label: "CET d'UE", dot: 'dot-cet' },
      { id: 'suivi', label: 'Suivi', dot: 'dot-suivi' },
      { id: 'jury', label: 'Jurys', dot: 'dot-jury' },
    ];
    pills.innerHTML = items.map(it => {
      const d = it.dot ? `<span class="dot ${it.dot}"></span>` : '';
      return `<button type="button" class="chip${state.eventFilter === it.id ? ' active' : ''}" data-ef="${it.id}">${d}${esc(it.label)}</button>`;
    }).join('');
  } else if (state.view === 'sections') {
    toggle.style.display = 'none';
    if (state.mode === 'section') {
      bar.style.display = 'flex';
      pills.innerHTML = `<button type="button" class="chip active" data-back-secs="1">‹ Toutes les sections</button>` +
        DATA.sections.map(s => `<button type="button" class="chip${state.value === s.id ? ' active' : ''}" data-sec="${esc(s.id)}">${esc(s.id)}</button>`).join('');
    } else if (state.mode === 'all') {
      bar.style.display = 'flex';
      const poles = ['all', 'Qualifiant', 'CESS', 'Langues & Actiris'];
      pills.innerHTML = poles.map(p => `<button type="button" class="chip${state.poleFilter === p ? ' active' : ''}" data-pole="${esc(p)}">${p === 'all' ? 'Toutes les sections' : esc(p)}</button>`).join('');
    } else {
      bar.style.display = 'none';
    }
  } else {
    bar.style.display = 'none';
  }
}

document.getElementById('filterPills').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  if (btn.dataset.ef) { state.eventFilter = btn.dataset.ef; renderAll(); }
  else if (btn.dataset.pole) { state.poleFilter = btn.dataset.pole; renderAll(); }
  else if (btn.dataset.sec) { selectContext('section', btn.dataset.sec, true); }
  else if (btn.dataset.backSecs) { selectContext('all', null, true); state.view = 'sections'; renderAll(); }
});

// ==================== VIEWS ====================
function renderAgenda(allEvents) {
  const today = todayIso();
  const list = allEvents.filter(e => {
    if (state.hidePast && e.date < today) return false;
    if (state.eventFilter !== 'all' && e.kind !== state.eventFilter) return false;
    return true;
  });

  if (!list.length) {
    return `<div class="empty-state"><h3>Aucune échéance</h3><p>Décochez « À venir » ou élargissez le filtre pour voir les autres dates.</p></div>`;
  }

  const groups = new Map();
  for (const ev of list) {
    const ym = ev.date.slice(0, 7);
    if (!groups.has(ym)) groups.set(ym, []);
    groups.get(ym).push(ev);
  }

  const dotMap = { pts: 'dot-pts', cet: 'dot-cet', suivi: 'dot-suivi', jury: 'dot-jury' };
  let html = '';

  for (const [ym, items] of groups.entries()) {
    const [y, m] = ym.split('-').map(Number);
    html += `<section class="group-block reveal">
      <div class="group-label">
        <h2 class="group-title">${esc(MONTHS_FR[m - 1])} ${y}</h2>
        <span class="group-count">${items.length}</span>
      </div>
      <div class="grouped-card">`;

    for (const ev of items) {
      const dt = parseIso(ev.date);
      const past = ev.date < today;
      const showSec = state.mode !== 'section';
      const profTxt = state.mode === 'prof'
        ? ''
        : (ev.profs && ev.profs.length ? ev.profs.slice(0, 3).join(', ') + (ev.profs.length > 3 ? ` +${ev.profs.length - 3}` : '') : '');

      const metaParts = [
        `<span class="dot ${dotMap[ev.kind]}"></span><span>${esc(ev.typeLabel)}</span>`,
        showSec ? `<span class="meta-sep">·</span><span>${esc(ev.section)}</span>` : '',
        profTxt ? `<span class="meta-sep">·</span><span>${esc(profTxt)}</span>` : '',
      ].filter(Boolean).join('');

      const rightVal = ev.urgent
        ? `<span class="urgent-pill">Matin du CET</span>`
        : (ev.heure ? `<span class="row-time">${esc(ev.heure)}</span>` : '');

      html += `<button type="button" class="row-item${past ? ' is-past' : ''}" data-ev-id="${esc(ev.id)}">
        <div class="row-date">
          <span class="row-day">${String(dt.getDate()).padStart(2, '0')}</span>
          <span class="row-dow">${DAYS_SHORT[dt.getDay()]}</span>
        </div>
        <div class="row-main">
          <div class="row-title">${esc(ev.title)}</div>
          <div class="row-meta">${metaParts}</div>
        </div>
        <div class="row-right">
          ${rightVal}
          <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
        </div>
      </button>`;
    }

    html += `</div></section>`;
  }

  return html;
}

function renderSectionDetail(sec, uesForSec, suivisForSec, showGroupHeader = false) {
  const show2e = sec.has2e;
  const showCet = !sec.onlyEntretien;
  const colSpan = 3 + (show2e ? 2 : 0) + (showCet ? 1 : 0);

  let noteHtml = '';
  if (suivisForSec.length) {
    const txt = suivisForSec.map(s => `<strong>${fmtCompact(s.date)}</strong> (${esc(s.heure)})`).join(' &nbsp;·&nbsp; ');
    noteHtml = `<div class="quiet-note"><span class="dot dot-suivi"></span><strong>CET de suivi des élèves :</strong> <span>${txt}</span></div>`;
  } else if (sec.onlyEntretien) {
    noteHtml = `<div class="quiet-note">Pas de CET pour cette section — entretien individuel avec le Directeur en fin d'UE.</div>`;
  }

  let rowsHtml = '';
  let mobHtml = '';
  let lastSub = null;

  for (const u of uesForSec) {
    if (u.subgroup && u.subgroup !== lastSub) {
      lastSub = u.subgroup;
      rowsHtml += `<tr class="sub-tr"><td colspan="${colSpan}">${esc(u.subgroup)}</td></tr>`;
      mobHtml += `<div class="m-sub">${esc(u.subgroup)}</div>`;
    }

    const p1 = u.pts1 ? `<span class="td-date-strong">${fmtShort(u.pts1)}</span>`
      : (u.pts1Note ? `<span class="td-muted">${esc(u.pts1Note)}</span>` : '<span class="td-muted">—</span>');

    const s2 = u.s2.length ? `<span class="td-date">${u.s2.map(fmtShort).join('<br>')}</span>` : '<span class="td-muted">—</span>';

    const p2 = u.pts2
      ? (u.pts2Note === 'le matin'
          ? `<span class="urgent-pill">${fmtShort(u.pts2)} · matin</span>`
          : `<span class="td-date-strong">${fmtShort(u.pts2)}</span>`)
      : '<span class="td-muted">—</span>';

    let cetCell = '<span class="td-muted">Entretien</span>';
    if (u.cetType === 'cet' && u.cetDate) {
      cetCell = `<span class="td-cet">${fmtShort(u.cetDate)}${u.cetHeure ? ' · ' + esc(u.cetHeure) : ''}</span>`;
    } else if (u.cetType === 'jury' && u.cetDate) {
      cetCell = `<span class="td-jury">Jury ${fmtShort(u.cetDate)}</span>`;
    }

    const profTxt = u.profs.length ? u.profs.join(', ') : 'Professeur à préciser';

    rowsHtml += `<tr class="ue-tr" data-ue-id="${esc(u.id)}" tabindex="0">
      <td>
        <div class="td-title">${esc(u.title)}</div>
        <div class="td-profs">${esc(profTxt)}</div>
      </td>
      <td><span class="td-muted">${fmtShort(u.debut)} → ${fmtShort(u.fin)}</span></td>
      <td>${p1}</td>
      ${show2e ? `<td>${s2}</td><td>${p2}</td>` : ''}
      ${showCet ? `<td>${cetCell}</td>` : ''}
    </tr>`;

    mobHtml += `<button type="button" class="m-ue" data-ue-id="${esc(u.id)}">
      <div>
        <div class="td-title">${esc(u.title)}</div>
        <div class="td-profs">${esc(profTxt)}</div>
      </div>
      <div class="m-dates">
        <div><span class="m-k">Période</span><span class="td-muted">${fmtShort(u.debut)} → ${fmtShort(u.fin)}</span></div>
        <div><span class="m-k">Points ${show2e ? '1re sess.' : 'au plus tard'}</span>${p1}</div>
        ${show2e && (u.s2.length || u.pts2) ? `<div><span class="m-k">2e session</span><span>${u.s2.map(fmtShort).join(' & ') || '—'}</span></div>
        <div><span class="m-k">Points 2e sess.</span>${p2}</div>` : ''}
        ${showCet ? `<div><span class="m-k">CET / Jury</span>${cetCell}</div>` : ''}
      </div>
    </button>`;
  }

  return `<section class="group-block reveal">
    ${showGroupHeader ? `<div class="group-label"><h2 class="group-title">${esc(sec.label)}</h2><span class="group-count">${uesForSec.length} UE</span></div>` : ''}
    ${noteHtml}
    <div class="grouped-card">
      <table class="clean-table">
        <thead>
          <tr>
            <th>UE</th>
            <th>Période</th>
            <th>Points ${show2e ? '1re' : 'limite'}</th>
            ${show2e ? '<th>2e session</th><th>Points 2e</th>' : ''}
            ${showCet ? '<th>CET / Jury</th>' : ''}
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="mobile-ue-list">${mobHtml}</div>
    </div>
  </section>`;
}

function renderSections() {
  if (state.mode === 'section') {
    const sec = DATA.sections.find(s => s.id === state.value);
    return sec ? renderSectionDetail(sec, getUes(), getSuivis(), false) : '';
  }

  if (state.mode === 'prof') {
    const ues = getUes();
    const suivis = getSuivis();
    const ids = [...new Set([...ues.map(u => u.section), ...suivis.map(s => s.section)])];
    const secs = DATA.sections.filter(s => ids.includes(s.id));
    if (!secs.length) return `<div class="empty-state"><h3>Aucune section</h3></div>`;
    return secs.map(s => renderSectionDetail(s, ues.filter(u => u.section === s.id), suivis.filter(x => x.section === s.id), true)).join('');
  }

  const poles = ['Qualifiant', 'CESS', 'Langues & Actiris'].filter(p => state.poleFilter === 'all' || state.poleFilter === p);
  return poles.map(pole => {
    const secs = DATA.sections.filter(s => s.pole === pole);
    const rows = secs.map(s => {
      const cetsCnt = new Set(DATA.ues.filter(u => u.section === s.id && u.cetDate).map(u => u.cetDate)).size;
      const suivisCnt = DATA.suivis.filter(x => x.section === s.id).length;
      const summary = s.onlyEntretien
        ? `${s.ueCount} UE · Entretien`
        : `${s.ueCount} UE · ${cetsCnt} CET${cetsCnt > 1 ? '' : ''}${suivisCnt ? ` · ${suivisCnt} suivi` : ''}`;
      return `<button type="button" class="sec-row" data-open-sec="${esc(s.id)}">
        <div>
          <div class="sec-row-name">${esc(s.id)}</div>
          <div class="sec-row-sub">${esc(s.label !== s.id ? s.label : s.famille)}</div>
        </div>
        <div class="sec-row-right">
          <span>${esc(summary)}</span>
          <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
        </div>
      </button>`;
    }).join('');
    return `<section class="group-block reveal">
      <div class="group-label"><h2 class="group-title">${esc(pole)}</h2><span class="group-count">${secs.length}</span></div>
      <div class="grouped-card">${rows}</div>
    </section>`;
  }).join('');
}

function renderEi() {
  const eis = getEis();
  if (!eis.length) {
    return `<div class="empty-state"><h3>Aucune épreuve intégrée</h3><p>Aucune épreuve intégrée pour cette sélection (ni titulaire, ni membre potentiel du jury).</p></div>`;
  }
  const rows = eis.map(ei => {
    const isTit = state.mode === 'prof' && ei.ues.some(u => u.profs.some(p => profMatchesText(state.value, p)));
    const isJur = state.mode === 'prof' && profMatchesText(state.value, ei.jury);
    const role = isTit ? 'Titulaire' : (isJur ? 'Jury potentiel' : '');
    return `<article class="ei-row">
      <div class="ei-top">
        <span class="ei-sec">${esc(ei.sectionLabel)}</span>
        ${role ? `<span class="ei-role">${esc(role)}</span>` : ''}
      </div>
      <div class="ei-ues">
        ${ei.ues.map(u => `<div><span class="ei-code">${esc(u.code)}</span>${esc(u.name)} <span style="color:var(--ink-secondary)">· ${esc(u.profs.join(', '))}</span></div>`).join('')}
      </div>
      <div class="ei-grid-info">
        <div><div class="ei-k">1re session</div><div class="ei-v">${esc(ei.s1)}</div></div>
        <div><div class="ei-k">2e session</div><div class="ei-v">${esc(ei.s2)}</div></div>
        <div><div class="ei-k">Jury potentiel</div><div class="ei-v">${esc(ei.jury)}</div></div>
      </div>
    </article>`;
  }).join('');
  return `<section class="group-block reveal"><div class="grouped-card">${rows}</div></section>`;
}

// ==================== DETAIL SHEET ====================
let currentEvents = [];
const sheetEl = document.getElementById('sheet');
const backdropEl = document.getElementById('backdrop');

function openUeSheet(ue) {
  document.getElementById('sheetKicker').textContent = ue.subgroup ? `${ue.section} · ${ue.subgroup}` : ue.section;
  document.getElementById('sheetTitle').textContent = ue.title;

  const kv = [];
  if (ue.debut) kv.push({ k: 'Début', v: fmtHuman(ue.debut), cls: '' });
  if (ue.fin) kv.push({ k: ue.cetType === 'jury' ? "Dernier jour d'épreuve" : 'Fin des cours', v: fmtHuman(ue.fin), cls: '' });
  if (ue.pts1 || ue.pts1Note) kv.push({ k: 'Points 1re session', v: ue.pts1 ? fmtHuman(ue.pts1) : ue.pts1Note, cls: '' });
  if (ue.s2 && ue.s2.length) kv.push({ k: '2e session', v: ue.s2.map(fmtHuman).join('<br>'), cls: '' });
  if (ue.pts2) kv.push({ k: 'Points 2e session', v: fmtHuman(ue.pts2) + (ue.pts2Note === 'le matin' ? ' (matin)' : ''), cls: ue.pts2Note === 'le matin' ? 'urgent' : '' });
  if (ue.cetType === 'cet' && ue.cetDate) kv.push({ k: "CET d'UE", v: `${fmtHuman(ue.cetDate)}${ue.cetHeure ? ' · ' + ue.cetHeure : ''}`, cls: 'accent' });
  else if (ue.cetType === 'jury' && ue.cetDate) kv.push({ k: 'Jury & points', v: fmtHuman(ue.cetDate), cls: 'accent' });
  else kv.push({ k: 'Suivi', v: 'Entretien avec le Directeur', cls: '' });
  if (ue.cetCommun) kv.push({ k: 'Organisation', v: ue.cetCommun, cls: '' });

  let eiExtra = '';
  if (ue.cetType === 'jury') {
    const ei = DATA.eis.find(x => x.section === ue.section);
    if (ei) {
      eiExtra = `<div class="official-note"><strong>Épreuve intégrée</strong><br>1re session : ${esc(ei.s1)}<br>2e session : ${esc(ei.s2)}<br>Jury potentiel : ${esc(ei.jury)}</div>`;
    }
  }

  const profsHtml = ue.profs.length
    ? ue.profs.map(p => `<button type="button" class="prof-btn" data-pick-prof="${esc(p)}">${esc(p)}</button>`).join('')
    : '<span style="color:var(--ink-tertiary);font-size:13px;">Non renseigné</span>';

  document.getElementById('sheetBody').innerHTML = `
    <div class="kv-card">${kv.map(r => `<div class="kv-row"><span class="kv-k">${esc(r.k)}</span><span class="kv-v ${r.cls}">${r.v}</span></div>`).join('')}</div>
    <div>
      <div class="sheet-sec-label">Professeur(s)</div>
      <div class="prof-list">${profsHtml}</div>
    </div>
    ${eiExtra}
    <div class="official-note"><strong>Intitulé officiel :</strong> ${esc(ue.officialTitle)}</div>
  `;

  document.getElementById('sheetFoot').innerHTML = `
    <button type="button" class="sheet-btn primary" id="sheetIcs">Ajouter (.ics)</button>
    <button type="button" class="sheet-btn secondary" id="sheetSec">Voir ${esc(ue.section)}</button>
  `;
  document.getElementById('sheetIcs').onclick = () => exportUeIcs(ue);
  document.getElementById('sheetSec').onclick = () => { closeSheet(); selectContext('section', ue.section, true); };
  showSheet();
}

function openEventSheet(ev) {
  if (ev.ueIds && ev.ueIds.length === 1 && ev.kind !== 'suivi') {
    const ue = DATA.ues.find(u => u.id === ev.ueIds[0]);
    if (ue) { openUeSheet(ue); return; }
  }
  document.getElementById('sheetKicker').textContent = `${ev.section} · ${ev.typeLabel}`;
  document.getElementById('sheetTitle').textContent = ev.title;

  let uesBlock = '';
  if (ev.ueIds && ev.ueIds.length) {
    const ues = ev.ueIds.map(id => DATA.ues.find(u => u.id === id)).filter(Boolean);
    uesBlock = `<div>
      <div class="sheet-sec-label">UE concernées (${ues.length})</div>
      <div class="kv-card" style="padding:2px 12px;">
        ${ues.map(u => `<button type="button" class="kv-row" style="width:100%;text-align:left;" data-ue-id="${esc(u.id)}">
          <span style="font-weight:600;color:var(--ink)">${esc(u.title)}</span>
          <span style="color:var(--ink-tertiary);font-size:12px;white-space:nowrap;">${esc(u.profs.slice(0, 2).join(', '))}</span>
        </button>`).join('')}
      </div>
    </div>`;
  }

  document.getElementById('sheetBody').innerHTML = `
    <div class="kv-card">
      <div class="kv-row"><span class="kv-k">Date</span><span class="kv-v accent">${esc(fmtHuman(ev.date))}</span></div>
      ${ev.heure ? `<div class="kv-row"><span class="kv-k">Horaire</span><span class="kv-v">${esc(ev.heure)}</span></div>` : ''}
      ${ev.commun ? `<div class="kv-row"><span class="kv-k">Organisation</span><span class="kv-v">${esc(ev.commun)}</span></div>` : ''}
    </div>
    ${uesBlock}
    <div>
      <div class="sheet-sec-label">Équipe (${(ev.profs || []).length})</div>
      <div class="prof-list">${(ev.profs || []).map(p => `<button type="button" class="prof-btn" data-pick-prof="${esc(p)}">${esc(p)}</button>`).join('')}</div>
    </div>
  `;

  document.getElementById('sheetFoot').innerHTML = `
    <button type="button" class="sheet-btn primary" id="sheetIcs">Ajouter (.ics)</button>
    <button type="button" class="sheet-btn secondary" id="sheetSec">Voir ${esc(ev.section)}</button>
  `;
  document.getElementById('sheetIcs').onclick = () => downloadIcs([ev], `ifc-${ev.section}-${ev.date}.ics`);
  document.getElementById('sheetSec').onclick = () => { closeSheet(); selectContext('section', ev.section, true); };
  showSheet();
}

function showSheet() {
  backdropEl.classList.add('open');
  sheetEl.classList.add('open');
  sheetEl.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeSheet() {
  backdropEl.classList.remove('open');
  sheetEl.classList.remove('open');
  sheetEl.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

document.getElementById('sheetClose').addEventListener('click', closeSheet);
backdropEl.addEventListener('click', closeSheet);
document.getElementById('sheetBody').addEventListener('click', (e) => {
  const pb = e.target.closest('[data-pick-prof]');
  if (pb) { closeSheet(); selectContext('prof', pb.dataset.pickProf); return; }
  const ub = e.target.closest('[data-ue-id]');
  if (ub) { const ue = DATA.ues.find(u => u.id === ub.dataset.ueId); if (ue) openUeSheet(ue); }
});

// ==================== ICS EXPORT ====================
function icsEsc(s) {
  return String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function parseTimeRange(heure, kind) {
  if (!heure) return null;
  const ms = [...heure.matchAll(/(\d{1,2})h(\d{2})/g)];
  if (!ms.length) return null;
  const h1 = Number(ms[0][1]), m1 = Number(ms[0][2]);
  let h2 = h1, m2 = m1 + (kind === 'suivi' ? 45 : 30);
  if (ms.length >= 2) { h2 = Number(ms[1][1]); m2 = Number(ms[1][2]); }
  else { h2 += Math.floor(m2 / 60); m2 = m2 % 60; }
  return {
    start: `${String(h1).padStart(2,'0')}${String(m1).padStart(2,'0')}00`,
    end: `${String(h2).padStart(2,'0')}${String(m2).padStart(2,'0')}00`,
  };
}

function nextDayCompact(iso) {
  const dt = parseIso(iso);
  dt.setDate(dt.getDate() + 1);
  return `${dt.getFullYear()}${String(dt.getMonth()+1).padStart(2,'0')}${String(dt.getDate()).padStart(2,'0')}`;
}

function downloadIcs(events, filename) {
  if (!events.length) { showToast('Aucun événement à exporter'); return; }
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//IFC Ixelles//Points et CET 2026-2027//FR','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  for (const ev of events) {
    const compact = ev.date.replace(/-/g, '');
    const tr = parseTimeRange(ev.heure, ev.kind);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.id.replace(/[^a-zA-Z0-9-]/g, '')}@ifc-ixelles.be`);
    lines.push(`DTSTAMP:${stamp}`);
    if (tr) {
      lines.push(`DTSTART;TZID=Europe/Brussels:${compact}T${tr.start}`);
      lines.push(`DTEND;TZID=Europe/Brussels:${compact}T${tr.end}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compact}`);
      lines.push(`DTEND;VALUE=DATE:${nextDayCompact(ev.date)}`);
    }
    lines.push(`SUMMARY:${icsEsc(`[${ev.section}] ${ev.typeLabel} — ${ev.title}`)}`);
    if (ev.profs && ev.profs.length) lines.push(`DESCRIPTION:${icsEsc('Équipe : ' + ev.profs.join(', '))}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  showToast(`${events.length} événement${events.length > 1 ? 's' : ''} exporté${events.length > 1 ? 's' : ''}`);
}

function exportAgendaIcs() {
  const today = todayIso();
  const list = currentEvents.filter(e => !state.hidePast || e.date >= today);
  const slug = normStr(state.value || 'ifc').replace(/[^a-z0-9]+/g, '-');
  downloadIcs(list, `ifc-points-cet-${slug}-2026-2027.ics`);
}

function exportUeIcs(ue) {
  const evs = [];
  if (ue.pts1) evs.push({ id: `p1-${ue.id}`, kind: 'pts', date: ue.pts1, heure: null, section: ue.section, typeLabel: 'Points 1re session', title: ue.title, profs: ue.profs });
  if (ue.pts2) evs.push({ id: `p2-${ue.id}`, kind: 'pts', date: ue.pts2, heure: null, section: ue.section, typeLabel: 'Points 2e session', title: ue.title, profs: ue.profs });
  if (ue.cetDate) evs.push({ id: `c-${ue.id}`, kind: ue.cetType, date: ue.cetDate, heure: ue.cetHeure, section: ue.section, typeLabel: ue.cetType === 'jury' ? 'Jury' : "CET d'UE", title: ue.title, profs: ue.profs });
  downloadIcs(evs, `ifc-${normStr(ue.section).replace(/\s+/g,'-')}-${ue.id}.ics`);
}

// ==================== CONTENT DELEGATION ====================
const contentEl = document.getElementById('content');
contentEl.addEventListener('click', (e) => {
  const sBtn = e.target.closest('[data-open-sec]');
  if (sBtn) { selectContext('section', sBtn.dataset.openSec, true); return; }
  const evBtn = e.target.closest('[data-ev-id]');
  if (evBtn) { const ev = currentEvents.find(x => x.id === evBtn.dataset.evId); if (ev) openEventSheet(ev); return; }
  const ueEl = e.target.closest('[data-ue-id]');
  if (ueEl) { const ue = DATA.ues.find(u => u.id === ueEl.dataset.ueId); if (ue) openUeSheet(ue); }
});

contentEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    const ueEl = e.target.closest('tr[data-ue-id]');
    if (ueEl) { e.preventDefault(); const ue = DATA.ues.find(u => u.id === ueEl.dataset.ueId); if (ue) openUeSheet(ue); }
  }
});

// ==================== RENDER ALL ====================
function renderAll() {
  currentEvents = buildEvents();
  document.querySelectorAll('.seg-btn').forEach(b => {
    b.setAttribute('aria-selected', b.dataset.view === state.view ? 'true' : 'false');
  });
  requestAnimationFrame(syncSegment);

  renderHeader(currentEvents);
  renderFilterBar(currentEvents);

  if (state.view === 'agenda') contentEl.innerHTML = renderAgenda(currentEvents);
  else if (state.view === 'sections') contentEl.innerHTML = renderSections();
  else contentEl.innerHTML = renderEi();
}

if (state.mode === 'prof') {
  searchInput.value = state.value;
  searchClear.classList.add('visible');
} else if (state.mode === 'section') {
  const sec = DATA.sections.find(s => s.id === state.value);
  searchInput.value = sec ? sec.label : state.value;
  searchClear.classList.add('visible');
}
renderAll();
</script>
</body>
</html>
"""


def main():
    data = extract_all()
    json_str = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    html = HTML_TEMPLATE.replace('__DATA_JSON__', json_str)
    with open(OUTPUT_HTML, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f"Page V2 generee : {OUTPUT_HTML} ({os.path.getsize(OUTPUT_HTML):,} octets)")


if __name__ == '__main__':
    main()
