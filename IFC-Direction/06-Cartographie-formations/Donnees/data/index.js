// Point d'entree des donnees de la cartographie.
// Pour ajouter une section : creer son fichier dans ce dossier, puis l'ajouter a FICHIERS.
// Tout est charge par balises <script> pour que la page s'ouvre en double-clic (sans serveur).

window.CARTO = {
  ue: {},          // catalogue des UE, une seule fois par code (une UE peut servir a plusieurs sections)
  sections: [],    // sections et groupes d'UE
  familles: [],    // ordre d'affichage des familles (= dossiers de "Dossiers pedagogiques")
  aFaire: [
  ],
  ajouter: function (lot) {
    if (lot.famille && this.familles.indexOf(lot.famille) < 0) this.familles.push(lot.famille);
    (lot.ue || []).forEach(u => {
      if (this.ue[u.code]) console.warn('UE en double, version gardee : premiere chargee', u.code);
      else this.ue[u.code] = u;
    });
    (lot.sections || []).forEach(s => this.sections.push(Object.assign({ famille: lot.famille }, s)));
  }
};

window.CARTO_FICHIERS = [
  'auxiliaire-enfance.js',
  'langue-des-signes.js',
  'technicien-bureau.js',
  'educateur.js',
  'cess-cesi.js',
  'beps-suite-gestion.js',
  'alphabetisation.js',
  'langues.js',
  'interpretation-lsfb.js'
];

// numeros administratifs IFC (catalogue Gips), regeneres par Donnees/scripts/numeros_admin.py
window.CARTO_ADM = {source: '', date: '', n: {}};
document.write('<script src="Donnees/data/numeros-admin.js"><\/script>');

// liens vers les dossiers pedagogiques sur cpeons.be, regeneres par Donnees/scripts/liens_cpeons.py
window.CARTO_CPEONS = {date: '', fiches: {}, nouvelles: {}, absents: []};
document.write('<script src="Donnees/data/cpeons.js"><\/script>');
window.CARTO_FICHIERS.forEach(f => document.write('<script src="Donnees/data/' + f + '"><\/script>'));
