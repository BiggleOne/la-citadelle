// Produit Donnees/data/referentiel-officiel.js depuis la Cartographie des formations (lecture seule).
// Usage : node Donnees/scripts/importer_cartographie.cjs [dossier de la Cartographie]
// Par défaut : réglage « cartographie » de IFC Campus (Donnees/config/ifc-campus.json, dans un dossier parent),
// sinon le dossier voisin T:\Ecole_IFC_Direction\06 - Cartographie formations, retrouvé en relatif.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const projet = path.resolve(__dirname, '..', '..');
function cartographieParDefaut() {
  for (let d = path.dirname(projet); ; d = path.dirname(d)) {
    const conf = path.join(d, 'Donnees', 'config', 'ifc-campus.json');
    if (fs.existsSync(conf)) return JSON.parse(fs.readFileSync(conf, 'utf8').replace(/^\uFEFF/, '')).cartographie;
    if (path.dirname(d) === d) break;
  }
  return path.join(projet, '..', '..', 'Ecole_IFC_Direction', '06 - Cartographie formations');
}
const source = path.resolve(process.argv[2] || cartographieParDefaut());
const dossier = path.join(source, 'Donnees', 'data');
if (!fs.existsSync(path.join(dossier, 'index.js'))) {
  throw new Error('Cartographie introuvable : ' + source);
}

const boite = {console, document: {write() {}}};
boite.window = boite;
vm.createContext(boite);
const charger = nom => vm.runInContext(fs.readFileSync(path.join(dossier, nom), 'utf8'), boite, {filename: nom});
charger('index.js');
for (const nom of boite.CARTO_FICHIERS) charger(nom);
if (fs.existsSync(path.join(dossier, 'numeros-admin.js'))) charger('numeros-admin.js');
const {CARTO, CARTO_ADM} = boite;

const cours = liste => (liste || []).map(([nom, , , periodes]) => ({nom, periodes: Number(periodes) || 0}));
const ues = {};
for (const [code, u] of Object.entries(CARTO.ue)) {
  ues[code] = {
    nom: u.nom, type: u.type || 'cours',
    cours: u.type === 'stage' ? cours(u.encadrement) : cours(u.cours),
    autonomie: typeof u.autonomie === 'number' ? u.autonomie : null,
    total: typeof u.totalOfficiel === 'number' ? u.totalOfficiel : null,
    etudiant: typeof u.etudiant === 'number' ? u.etudiant : null,
    adm: CARTO_ADM?.n?.[code] ?? null,
    sections: [],
  };
}
const sections = [];
for (const s of CARTO.sections) {
  sections.push({famille: s.famille, nom: s.nom, code: s.code || '', ues: (s.ue || []).map(x => x.code)});
  for (const {code} of s.ue || []) {
    if (ues[code] && !ues[code].sections.some(x => x.nom === s.nom)) {
      ues[code].sections.push({famille: s.famille, nom: s.nom});
    }
  }
}

const date = new Date().toISOString().slice(0, 10);
const sortie = path.join(projet, 'Donnees', 'data', 'referentiel-officiel.js');
const contenu = '// Généré par Donnees/scripts/importer_cartographie.cjs le ' + date + '. Ne pas modifier à la main.\n'
  + '// Source : Cartographie des formations (grille officielle des dossiers pédagogiques). Aucune donnée nominative.\n'
  + 'window.IFCReferentielOfficiel = ' + JSON.stringify({format: 'ifce-referentiel-officiel/1', date,
    familles: CARTO.familles, sections, ues}) + ';\n';
fs.writeFileSync(sortie, contenu, 'utf8');
console.log(Object.keys(ues).length + ' UE officielles, ' + sections.length + ' sections, '
  + CARTO.familles.length + ' familles → ' + path.relative(projet, sortie));
