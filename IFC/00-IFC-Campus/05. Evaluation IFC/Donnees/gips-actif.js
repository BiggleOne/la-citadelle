(() => {
  'use strict';
  let revision = window.IFCGipsActif?.revision;
  let attente;
  // Chemin calculé depuis ce script : la page peut être à la racine ou dans Donnees.
  const base = document.currentScript?.src || document.baseURI;
  function relire() {
    if (attente) return attente;
    attente = new Promise(resolve => {
      const script = document.createElement('script');
      const url = new URL('GIPS/actif.js', base);
      url.searchParams.set('lecture', String(Date.now()));
      script.src = url.href;
      const terminer = disponible => {
        script.remove();
        attente = null;
        const actif = window.IFCGipsActif;
        if (disponible && actif?.revision && actif.revision !== revision) {
          revision = actif.revision;
          window.dispatchEvent(new CustomEvent('ifc-gips-actualise', {detail:actif}));
        }
        resolve(Boolean(disponible && actif?.revision));
      };
      script.onload = () => terminer(true);
      script.onerror = () => terminer(false);
      document.head.append(script);
    });
    return attente;
  }
  window.IFCRelireGips = relire;
  window.addEventListener('focus', relire);
})();
