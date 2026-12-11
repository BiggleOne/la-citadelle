// Aperçu enseignant : reçoit la grille de l'éditeur, puis charge la page enseignant (interface.js) avec des étudiants fictifs.
// La saisie d'essai reste en mémoire : elle ne touche ni la maquette du navigateur, ni T:, ni le site.
// Avec « groupe », la page affiche en lecture seule les résultats réels d'un groupe reçus par Suivi et Conseil (impression des grilles).
(() => {
  'use strict';
  const memoire = () => {
    const m = new Map();
    return {getItem:k => m.has(k) ? m.get(k) : null, setItem:(k, v) => { m.set(k, String(v)); }, removeItem:k => { m.delete(k); },
      clear:() => m.clear(), key:i => [...m.keys()][i] ?? null, get length() { return m.size; }};
  };
  for (const nom of ['localStorage', 'sessionStorage']) Object.defineProperty(window, nom, {configurable:true, value:memoire()});

  const charger = src => new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => ko(Error(src));
    document.head.append(s);
  });
  let pret = false;
  window.addEventListener('message', async event => {
    if (event.source !== window.parent || event.data?.type !== 'ifc-apercu' || pret) return;
    pret = true;
    if (event.data.theme === 'sombre') localStorage.setItem('ifc-evaluations-theme', 'sombre');
    window.IFCReferentiel = event.data.referentiel;
    try {
      if (event.data.groupe) {
        const donnees = {referentiel:event.data.referentiel, groupe:event.data.groupe.id,
          etudiants:event.data.groupe.etudiants, comptes:event.data.groupe.comptes, dossiers:event.data.groupe.dossiers,
          signatures:event.data.groupe.signatures || null, datesExamen:event.data.groupe.datesExamen || {}};
        if (event.data.saisie) {
          // Saisie de la direction : chaque enregistrement part par la page T:, qui l'envoie au site avec la clé Direction.
          let numero = 0;
          const attentes = new Map();
          window.addEventListener('message', e => {
            if (e.source !== window.parent || e.data?.type !== 'ifc-saisie-retour' || !attentes.has(e.data.id)) return;
            const {ok, ko} = attentes.get(e.data.id);
            attentes.delete(e.data.id);
            if (e.data.ok) ok(e.data.resultat); else ko(new Error(e.data.message || 'Enregistrement refusé.'));
          });
          window.IFCServeur = {direction:false, saisieDirection:true, lectureSeule:!event.data.anneeActive, donnees,
            envoyer:(ressource, valeurs) => new Promise((ok, ko) => {
              const id = ++numero;
              attentes.set(id, {ok, ko});
              window.parent.postMessage({type:'ifc-saisie', id, valeurs}, '*');
            })};
          const libelle = document.querySelector('.profile-label');
          if (libelle) libelle.textContent = 'Cours';
        } else {
          // Résultats réels, lecture seule : rien n'est renvoyé au site depuis cet aperçu.
          window.IFCServeur = {direction:true, lectureSeule:true, donnees};
        }
      } else {
        await charger('data/demonstration.js');
        // Sans décisions fictives, toutes les fiches restent modifiables pour essayer la saisie.
        for (const d of Object.values(window.IFCDemonstration.dossiers)) { d.decision = null; delete d.session2; }
      }
      // Session affichée sur T: (impression et saisie de la seconde session).
      if (window.IFCServeur && event.data.session === 2) window.IFCServeur.sessionDepart = 2;
      for (const src of ['evaluation.js', 'interface.js']) await charger(src);
      if (event.data.vue) document.querySelector(`#navigation [data-vue="${event.data.vue}"]`)?.click();
      if (event.data.imprimer) document.querySelector('[data-print-toutes]')?.click();
    } catch (e) {
      document.querySelector('main').textContent = 'L’aperçu n’a pas pu se charger (' + e.message + ').';
    }
  });
  // La page enseignant a besoin du corps de la page : la grille n'est demandée qu'une fois celui-ci lu.
  document.addEventListener('DOMContentLoaded', () => {
    if (window.parent !== window) window.parent.postMessage({type:'ifc-apercu-attente'}, '*');
  });
})();
