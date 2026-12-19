((racine) => {
  function consolider(criteres, lireEtat) {
    const requis = criteres.filter(c => c.requis);
    if (requis.some(c => lireEtat(c) === 'NA')) return 'NA';
    if (requis.length && requis.every(c => lireEtat(c) === 'A')) return 'A';
    return 'incomplet';
  }
  function bilan(ref,dossier) {
    const lireEtat = c => {
      const fiche = dossier.fiches[c.cours];
      return fiche?.valide ? fiche.notes[c.id]?.etat : undefined;
    };
    const acquis = Object.fromEntries(ref.acquis.map(({id}) =>
      [id,consolider(ref.criteres.filter(c => c.acquis === id),lireEtat)]));
    const etats = Object.values(acquis);
    const resultat = etats.includes('NA') ? 'NA' : (etats.length && etats.every(e => e === 'A')) ? 'A' : 'incomplet';
    const compte = {A:0,NA:0,manquants:0};
    for (const c of ref.criteres) {
      const etat = lireEtat(c);
      compte[etat === 'A' || etat === 'NA' ? etat : 'manquants']++;
    }
    const maitrise = bilanMaitrise(ref,dossier);
    const seuil = resultat === 'A' ? 50 : null;
    return {acquis,resultat,compte,seuil,maitrise,
      pourcentage:seuil !== null && maitrise.total !== null ? seuil + maitrise.total : null};
  }
  // Points de chaque critère de maîtrise : la pondération de la grille (total 50) si elle existe, sinon parts égales.
  function plafondsMaitrise(ref) {
    const n = ref.dimensions.length;
    const p = ref.ponderations;
    return Array.isArray(p) && p.length === n ? p.map(Number) : ref.dimensions.map(() => 50 / n);
  }
  function plafondMaitrise(ref, i = 0) {
    return ref.dimensions.length ? plafondsMaitrise(ref)[i] : 0;
  }
  // Poids de chaque cours dans la moyenne de maîtrise : ses périodes plus son autonomie.
  // L’autonomie vient de la grille ; à défaut, de celle attribuée au groupe dans GIPS. Sans périodes connues, parts égales.
  // Cours évaluateurs : ceux qui portent au moins un critère de la grille. Un cours sans critère (temps de stage
  // ou de travail personnel de l’étudiant, sans enseignant) ne donne pas de note et n’est pas attendu.
  function coursEvaluateurs(ref) {
    const avec = ref.cours.filter(c => ref.criteres.some(k => k.cours === c.id));
    return avec.length ? avec : ref.cours;
  }
  function poidsCours(ref) {
    const cours = coursEvaluateurs(ref);
    const brut = cours.map(c => (Number(c.periodes) || 0) + (Number(c.autonomie ?? c.autonomieAttribuee) || 0));
    const total = brut.reduce((a, b) => a + b, 0);
    return new Map(cours.map((c, i) => [c.id, total > 0 ? brut[i] / total : 1 / cours.length]));
  }
  function pointValide(point,max) {
    return Number.isFinite(point) && point >= 0 && point <= max;
  }
  function bilanMaitrise(ref,dossier) {
    const plafonds = plafondsMaitrise(ref);
    const poids = poidsCours(ref);
    const evaluateurs = coursEvaluateurs(ref);
    const attendues = evaluateurs.length;
    const dimensions = ref.dimensions.map((_,i) => {
      const notes = evaluateurs.map(c => {
        const fiche = dossier.fiches[c.id];
        const point = fiche?.points?.[i];
        return {cours:c.id, point:fiche?.valide && pointValide(point,plafonds[i]) ? point : null};
      });
      const remplies = notes.filter(n => n.point !== null);
      const moyenne = attendues > 0 && remplies.length === attendues
        ? remplies.reduce((total,n) => total + n.point * poids.get(n.cours),0)
        : null;
      return {notes,moyenne,saisies:remplies.length,max:plafonds[i]};
    });
    const complet = dimensions.length && dimensions.every(d => d.moyenne !== null);
    return {plafonds,poids,attendues,dimensions,total:complet ? dimensions.reduce((n,d) => n+d.moyenne,0) : null};
  }
  // Avec un Non acquis, l’enseignant motive l’ajournement (session 1) ou le refus (session 2) : directeur, 08/12/2026.
  // « motivation » absente (undefined) : pas de contrôle, pour les appelants qui ne la gèrent pas.
  function erreurValidation(criteres,notes,motivation,session = 1) {
    for (const {id,requis} of criteres) {
      const note = notes[id];
      if (requis && !['A','NA'].includes(note?.etat)) return id + ' · Choisissez Acquis ou Non acquis.';
      if (note?.etat === 'NA' && !note.observation.trim()) return id + ' · Ajoutez une justification.';
    }
    if (motivation !== undefined && criteres.some(c => notes[c.id]?.etat === 'NA') && !String(motivation).trim()) {
      return session === 2 ? 'Écrivez la motivation du refus.' : 'Écrivez la motivation de l’ajournement.';
    }
    return '';
  }
  // Décisions possibles au Conseil des études (règle validée par le directeur le 28/11/2026, contrôlée aussi par le site) :
  // Réussite si tous les acquis sont atteints et la maîtrise connue ; Ajournement s’il y a au moins un acquis non atteint,
  // en première session seulement ; Refus quand toutes les fiches sont validées. Chaque refus de choix donne sa raison.
  // « dossier » est celui de la session (dossierSession2 pour la seconde session).
  function decisionsPossibles(ref, dossier, session = 1) {
    const b = bilan(ref, dossier);
    const validees = coursEvaluateurs(ref).every(c => dossier.fiches[c.id]?.valide);
    const non = raison => ({ok:false, raison});
    return {
      reussite: b.resultat === 'A' && b.pourcentage !== null ? {ok:true}
        : non(b.resultat === 'NA' ? 'Un acquis n’est pas atteint.' : b.resultat === 'A' ? 'La maîtrise n’est pas encore notée par tous les cours.' : 'Des fiches ne sont pas encore validées.'),
      ajourne: session === 2 ? non('Pas d’ajournement en seconde session.')
        : b.resultat === 'NA' ? {ok:true} : non(b.resultat === 'A' ? 'Tous les acquis sont atteints.' : 'Aucun acquis non atteint pour l’instant.'),
      refus: validees ? {ok:true} : non('Toutes les fiches doivent être validées.'),
    };
  }
  // Seconde session : les acquis repris se lisent dans la seconde session, les autres restent ceux de la première.
  // La maîtrise est notée de nouveau en seconde session.
  function dossierSession2(ref, premiere, seconde, reprises) {
    const repris = new Set(reprises || []);
    const vide = {valide:false, notes:{}, points:{}, maitrise:{}};
    const fiches = {};
    for (const {id} of ref.cours) {
      const f1 = premiere.fiches[id] || vide;
      const f2 = seconde.fiches[id] || vide;
      // Cours sans critère d’un acquis à représenter : rien à réévaluer, sa fiche de première session (critères et maîtrise) est gardée.
      if (!ref.criteres.some(c => c.cours === id && repris.has(c.acquis))) {
        fiches[id] = {valide:Boolean(f1.valide), notes:{...(f1.notes || {})}, points:f1.points || {}, maitrise:f1.maitrise || {}, gardee:true};
        continue;
      }
      const notes = {};
      for (const c of ref.criteres.filter(c => c.cours === id)) {
        const source = repris.has(c.acquis) ? f2 : f1;
        if (source.valide && source.notes?.[c.id]) notes[c.id] = source.notes[c.id];
      }
      fiches[id] = {valide: Boolean(f1.valide && f2.valide), notes, points: f2.points || {}, maitrise: f2.maitrise || {}};
    }
    return {fiches};
  }
  // Impression des feuilles (A4 paysage, mise en page « impression » posée par l’appelant) : une feuille qui dépasse un peu
  // la page est réduite, au plus à 80 % ; plus longue, elle passe sur plusieurs pages lisibles (classe « feuille-longue »).
  function ajusterFeuillesImpression(racine) {
    const page = (210 - 20) * 96 / 25.4;
    for (const feuille of racine.querySelectorAll('.sheet')) {
      feuille.style.zoom = '';
      feuille.classList.remove('feuille-longue');
      const hauteur = feuille.getBoundingClientRect().height;
      if (hauteur <= page) continue;
      const reduction = Math.floor(page * 0.98 / hauteur * 100) / 100;
      if (reduction >= 0.8) feuille.style.zoom = String(reduction);
      else feuille.classList.add('feuille-longue');
    }
  }
  // Signatures des enseignants sur la feuille d’un étudiant (grille individuelle, motivations ; choix du directeur, 07/12/2026).
  // signatures = {enseignants:[{id, nom, cours}], sessions:{1:{prof:{date, empreinte, image}}, 2:{…}}} (site : ifce_signatures_feuilles).
  // premiere / seconde : fiches de l’étudiant ({fiches:{cours:{valide, revision, parDirection}}}) ; seconde = null hors seconde session.
  // Une signature tient pour cette feuille si elle couvre la révision actuelle de chaque fiche de l’enseignant pour cet étudiant.
  // En seconde session, un enseignant dont un cours est réévalué signe la seconde session ; les autres gardent leur signature de la première.
  // Résultat : une case par enseignant, état « signee », « refaire », « absente » ou « direction » (toutes ses fiches encodées par la direction).
  // Cours partagé (titulaire et remplaçant) : l’enseignant qui n’a jamais signé disparaît si un collègue a signé ces cours.
  function signaturesFeuille(ref, signatures, etudiant, premiere, seconde, reprises) {
    if (!signatures?.enseignants?.length) return [];
    const evaluateurs = new Set(coursEvaluateurs(ref).map(c => c.id));
    const repris = new Set(reprises || []);
    const reevalue = c => Boolean(seconde) && ref.criteres.some(k => k.cours === c && repris.has(k.acquis));
    const cases = signatures.enseignants.map(p => {
      const cours = p.cours.filter(c => evaluateurs.has(c));
      const session = cours.some(reevalue) ? 2 : 1;
      const verifies = session === 2 ? cours.filter(reevalue) : cours;
      const fiches = verifies.map(c => ((session === 2 ? seconde : premiere)?.fiches || {})[c] || {});
      const ligne = signatures.sessions?.[session]?.[p.id] || null;
      const base = {id:p.id, nom:p.nom, cours:verifies, session, date:null, image:null};
      if (!verifies.length) return null;
      if (fiches.every(f => f.valide && f.parDirection)) return {...base, etat:'direction', date:fiches.map(f => f.parDirection).sort().at(-1)};
      if (ligne && verifies.every((c, i) => fiches[i].valide && ligne.empreinte?.[c]?.[etudiant] === (fiches[i].revision ?? 0))) {
        return {...base, etat:'signee', date:ligne.date, image:ligne.image || null};
      }
      return {...base, etat:ligne ? 'refaire' : 'absente'};
    }).filter(Boolean);
    return cases.filter(c => c.etat !== 'absente' || !c.cours.every(cours => cases.some(x => x !== c && x.cours.includes(cours) && x.etat !== 'absente')));
  }
  const api = {ajusterFeuillesImpression,bilan,decisionsPossibles,erreurValidation,coursEvaluateurs,plafondMaitrise,plafondsMaitrise,poidsCours,pointValide,dossierSession2,signaturesFeuille};
  if (typeof module === 'object') module.exports = api;
  else racine.IFCEvaluation = api;
})(globalThis);
