// Genere par Donnees/scripts/synchro_carto.py le 17/11/2026 depuis la cartographie des formations. Ne pas modifier a la main.
window.CARTO = {
  ue: {}, sections: [], familles: [], aFaire: [],
  ajouter: function (lot) {
    if (lot.famille && this.familles.indexOf(lot.famille) < 0) this.familles.push(lot.famille);
    (lot.ue || []).forEach(u => {
      if (this.ue[u.code]) console.warn('UE en double, version gardee : premiere chargee', u.code);
      else this.ue[u.code] = u;
    });
    (lot.sections || []).forEach(s => this.sections.push(Object.assign({ famille: lot.famille }, s)));
  }
};
window.CARTO_ADM = {source: '', date: '', n: {}};
window.CARTO_SYNCHRO = '17/11/2026';
window.CARTO_FICHIERS = ["auxiliaire-enfance.js", "langue-des-signes.js", "technicien-bureau.js", "educateur.js", "cess-cesi.js", "beps-suite-gestion.js", "alphabetisation.js", "langues.js", "interpretation-lsfb.js"];
document.write('<script src="Donnees/carto/numeros-admin.js"><\/script>');
window.CARTO_FICHIERS.forEach(f => document.write('<script src="Donnees/carto/' + f + '"><\/script>'));
