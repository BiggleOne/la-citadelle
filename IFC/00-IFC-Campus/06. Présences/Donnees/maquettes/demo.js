// Présences · données FICTIVES pour la maquette et les tests (07/12/2026).
// Un petit « faux site » en mémoire qui suit les mêmes règles que l’extension (presences.php) :
// séances, état encodé / à encoder / en retard, délai de 7 jours, cases du secrétariat gardées, séances à vérifier.
// Aucun nom réel, aucun envoi : tout disparaît en rechargeant la page.
(() => {
  'use strict';
  const DELAI = 7;
  const MAINTENANT = {jour: '2026-12-07', heure: '19:00'};
  const ANNEE = '2026-2027';
  const plus = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const semaine = (debut, fin, pas = 7) => { const l = []; for (let d = debut; d <= fin; d = plus(d, pas)) l.push(d); return l; };
  const hasard = s => { let x = 2166136261; for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return ((x >>> 0) % 1000) / 1000; };

  /* ---------- l’école fictive ---------- */
  const NOMS = [['ADAM', 'Léa'], ['BENALI', 'Yanis'], ['CLAES', 'Manon'], ['DA SILVA', 'Inês'], ['DUBOIS', 'Hugo'], ['EL AMRANI', 'Sara'], ['FONTAINE', 'Lucas'],
    ['GERARD', 'Chloé'], ['HAMDI', 'Nora'], ['JANSSENS', 'Tom'], ['KABONGO', 'Grace'], ['LAMBERT', 'Julie'], ['MERTENS', 'Noah'], ['NGUYEN', 'Linh'],
    ['OUEDRAOGO', 'Awa'], ['PIRET', 'Emma'], ['ROSSI', 'Marco'], ['SIMON', 'Clara'], ['TAHIRI', 'Amine'], ['VERMEULEN', 'Lotte'], ['WILLEMS', 'Sam'], ['ZEROUAL', 'Ilyas']];
  const etudiants = {};
  NOMS.forEach(([nom, prenom], i) => { etudiants['E' + (101 + i)] = {nom, prenom}; });

  // UE fictives (intitulés de la maquette). cours : [id horaire, nom, abréviation, prof, jour (0 = lundi), début, fin]
  const UES = [
    {groupe: '014EAC1A', code: '4EAC1-1-A', titre: 'Approche conceptuelle 1', classe: 'Éduc 1A', sections: ['Éduc 1A'], du: '2026-10-05', au: '2027-01-27',
      inscrits: ['E101', 'E102', 'E103', 'E104', 'E105', 'E106', 'E107', 'E108', 'E109', 'E110', 'E111', 'E112', 'E113', 'E114', 'E115', 'E116'],
      dates: {E116: {inscrit: '2026-11-02'}, E107: {sorti: '2026-11-20'}},
      cours: [['Educ 1A#2', 'Psychopédagogie', 'Psy', 'DUMONT C.', 0, '18:00', '21:00', 'B312'],
        ['Educ 1A#3', 'Sociologie', 'Soc', 'LEROY P.', 2, '18:00', '19:40', 'B210'],
        ['Educ 1A#4', 'Philosophie', 'Philo', 'MARCHAL J.', 2, '19:50', '21:30', 'B210']]},
    {groupe: '014CDEA', code: '4CDE-1-A', titre: 'Connaissance de l’entreprise', classe: 'TBJ1A', sections: ['TBJ1A'], du: '2026-09-15', au: '2026-12-15',
      inscrits: ['E104', 'E106', 'E109', 'E113', 'E115', 'E117', 'E118', 'E119', 'E120', 'E121', 'E122'], dates: {},
      cours: [['TBJ1A#1', 'Connaissance de l’entreprise', 'CDE', 'PEETERS A.', 1, '18:00', '21:00', 'A105']]},
    {groupe: '014BME1A', code: '4BME1-1-A', titre: 'Base méthodologique 1', classe: 'Auxi 4', sections: ['Auxi 4'], du: '2026-11-04', au: '2027-02-10',
      inscrits: ['E101', 'E103', 'E105', 'E108', 'E110', 'E112', 'E114', 'E117', 'E119', 'E121'], dates: {},
      cours: [['Auxi 4#1', 'Méthodologie', 'Méth', 'WAUTERS L.', 3, '18:00', '21:00', 'C02'],
        ['Auxi 4#2', 'Expression orale', 'Oral', 'DUMONT C.', 4, '18:00', '19:40', 'C02']]},
  ];
  const SANS_GROUPE = [
    {code: '2FR1-9-A', libelle: 'Français langue étrangère - UE1', sections: ['FLE 1'], seances: 28, propose: '092FR1A'},
    {code: 'A A LA R', libelle: 'Aide à la réussite', sections: ['Éduc 1A', 'Auxi 4'], seances: 12, propose: ''},
  ];
  const correspondances = {};

  // Séances : une par cours et par semaine, sauf congés (Toussaint, Noël).
  const conge = d => (d >= '2026-10-26' && d <= '2026-11-01') || (d >= '2026-12-21' && d <= '2027-01-03');
  for (const ue of UES) {
    ue.seances = [];
    for (const [id, nom, court, prof, j, debut, fin, local] of ue.cours) {
      const lundi = plus(ue.du, -((new Date(ue.du + 'T12:00:00Z').getUTCDay() + 6) % 7));   // lundi de la première semaine
      for (const d of semaine(plus(lundi, j), ue.au)) {
        if (d < ue.du || conge(d)) continue;
        ue.seances.push({cle: id + '|' + d + '|' + debut, date: d, debut, fin, cours: id, nom, court, profs: [prof], local});
      }
    }
    ue.seances.sort((a, b) => (a.date + a.debut).localeCompare(b.date + b.debut));
    ue.marques = {};
    ue.etats = {};
  }

  /* ---------- règles (comme presences.php) ---------- */
  const limite = d => plus(d, DELAI);
  const echue = s => s.date < MAINTENANT.jour || (s.date === MAINTENANT.jour && s.fin <= MAINTENANT.heure);
  const liste = ue => ue.inscrits.map(id => ({id, nom: etudiants[id].nom, prenom: etudiants[id].prenom, inscrit: ue.dates[id]?.inscrit || null, sorti: ue.dates[id]?.sorti || null}))
    .sort((a, b) => (a.nom + ' ' + a.prenom).localeCompare(b.nom + ' ' + b.prenom, 'fr'));
  const inscritLe = (e, d) => !(e.inscrit && e.inscrit > d) && !(e.sorti && e.sorti <= d);
  function statut(ue, s) {
    const etat = ue.etats[s.cle]?.etat || '';
    const actifs = liste(ue).filter(e => inscritLe(e, s.date));
    const m = ue.marques[s.cle] || {};
    const faites = actifs.filter(e => m[e.id]).length;
    const encodee = etat !== '' || (actifs.length > 0 && faites === actifs.length);
    const ech = echue(s);
    return {etat, encodee, echue: ech, limite: limite(s.date), aEncoder: ech && !encodee && actifs.length > 0,
      retard: ech && !encodee && actifs.length > 0 && MAINTENANT.jour > limite(s.date), actifs: actifs.length, faites};
  }
  const horloge = () => MAINTENANT.jour + ' ' + new Date().toTimeString().slice(0, 8);
  function ecrire(ue, cle, id, v, role) {
    ue.marques[cle] = ue.marques[cle] || {};
    if (v) ue.marques[cle][id] = {v, role, le: horloge()}; else delete ue.marques[cle][id];
    if (!Object.keys(ue.marques[cle]).length) delete ue.marques[cle];
  }

  // Encodages déjà faits : presque tout le passé, sauf quelques oublis pour montrer les rappels et le suivi.
  const oublis = new Set(['Educ 1A#2|2026-11-23|18:00', 'Educ 1A#4|2026-12-02|19:50',
    'TBJ1A#1|2026-11-24|18:00', 'Auxi 4#1|2026-11-26|18:00', 'Auxi 4#2|2026-11-27|18:00', 'Auxi 4#1|2026-12-03|18:00', 'Auxi 4#2|2026-12-04|18:00']);
  for (const ue of UES) {
    const el = liste(ue);
    for (const s of ue.seances) {
      if (!echue(s) || oublis.has(s.cle)) continue;
      for (const e of el) {
        if (!inscritLe(e, s.date)) continue;
        const x = hasard(s.cle + e.id);
        ecrire(ue, s.cle, e.id, x < 0.86 ? 'P' : x < 0.97 ? 'A' : 'CM', x >= 0.97 ? 'secretariat' : 'prof');
      }
      ue.etats[s.cle] = {etat: '', role: 'prof', le: s.date + ' 21:10:00'};
    }
  }
  // Une séance partiellement encodée (le prof a oublié deux étudiants).
  const ue1 = UES[0];
  for (const id of ['E101', 'E102', 'E103', 'E104', 'E105', 'E106', 'E108', 'E109', 'E110', 'E111', 'E112', 'E113', 'E114']) ecrire(ue1, 'Educ 1A#4|2026-12-02|19:50', id, 'P', 'prof');
  // États posés par le secrétariat.
  ue1.etats['Educ 1A#2|2026-11-09|18:00'] = {etat: 'prof_absent', role: 'secretariat', le: '2026-11-09 17:20:00'};
  delete ue1.marques['Educ 1A#2|2026-11-09|18:00'];
  ue1.etats['Educ 1A#3|2026-10-21|18:00'] = {etat: 'pas_de_cours', role: 'secretariat', le: '2026-10-20 10:05:00'};
  delete ue1.marques['Educ 1A#3|2026-10-21|18:00'];
  // Séance déplacée dans l’horaire après encodage : elle devient « à vérifier ».
  for (const id of ['E101', 'E102', 'E103', 'E104']) ecrire(ue1, 'Educ 1A#3|2026-10-15|18:00', id, id === 'E103' ? 'A' : 'P', 'prof');

  /* ---------- réponses (mêmes champs que le site) ---------- */
  const trouver = g => UES.find(u => u.groupe === g);
  const copie = o => JSON.parse(JSON.stringify(o));
  function orphelines(ue) {
    const connues = new Set(ue.seances.map(s => s.cle));
    return [...new Set([...Object.keys(ue.marques), ...Object.keys(ue.etats)])].filter(c => !connues.has(c))
      .map(cle => { const [cours, date, debut] = cle.split('|'); const n = Object.keys(ue.marques[cle] || {}).length; return {cle, cours, date, debut, marques: n, etat: ue.etats[cle]?.etat || ''}; })
      .filter(o => o.marques || o.etat).sort((a, b) => (a.date + a.debut).localeCompare(b.date + b.debut));
  }
  function coursDe(ue) {
    return ue.cours.map(([id, nom, court, prof]) => ({id, nom, court, profs: [prof]}));
  }
  // Le prof ne reçoit que ses séances (décision du 07/12/2026).
  function tableau(ue, prof = null) {
    const visibles = new Set(ue.seances.filter(s => prof === null || s.profs.includes(prof)).map(s => s.cle));
    const seances = ue.seances.filter(s => visibles.has(s.cle)).map(s => {
      const info = ue.etats[s.cle];
      return {...s, ...statut(ue, s), mienne: prof !== null && s.profs.includes(prof),
        modifiable: prof === null ? true : s.profs.includes(prof) && s.date <= MAINTENANT.jour && MAINTENANT.jour <= limite(s.date),
        par: info?.role ? {role: info.role, le: info.le} : null};
    });
    const marques = {};
    for (const [cle, l] of Object.entries(ue.marques)) {
      if (prof !== null && !visibles.has(cle)) continue;
      for (const [id, m] of Object.entries(l)) (marques[cle] = marques[cle] || {})[id] = prof === null ? m : {v: m.v, role: m.role};
    }
    return copie({annee: ANNEE, aujourdhui: MAINTENANT.jour, delai: DELAI,
      groupe: {id: ue.groupe, titre: ue.titre, classe: ue.classe, code: ue.code, sections: ue.sections, debut: ue.du, fin: ue.au},
      cours: coursDe(ue).filter(c => prof === null || c.profs.includes(prof)), seances, etudiants: liste(ue), marques, orphelines: prof === null ? orphelines(ue) : []});
  }
  function suivi() {
    const profs = {};
    const ues = UES.map(ue => {
      const c = {echues: 0, encodees: 0, manquantes: 0, retard: 0};
      for (const s of ue.seances) {
        const st = statut(ue, s);
        if (!st.echue || !st.actifs) continue;
        c.echues++;
        if (st.encodee) { c.encodees++; continue; }
        c.manquantes++;
        c.retard += st.retard ? 1 : 0;
        for (const p of s.profs) {
          profs[p] = profs[p] || {nom: p, manquantes: 0, retard: 0, seances: []};
          profs[p].manquantes++;
          profs[p].retard += st.retard ? 1 : 0;
          profs[p].seances.push({groupe: ue.groupe, titre: ue.titre, sections: ue.sections, cle: s.cle, date: s.date, debut: s.debut, cours: s.nom, limite: st.limite, retard: st.retard});
        }
      }
      return {groupe: ue.groupe, titre: ue.titre, classe: ue.classe, sections: ue.sections, cours: ue.cours.length, profs: [...new Set(ue.cours.map(x => x[3]))],
        seances: ue.seances.length, premiere: ue.seances[0].date, derniere: ue.seances.at(-1).date, inscrits: ue.inscrits.length, verifier: orphelines(ue).length, ...c};
    });
    for (const x of Object.values(profs)) x.seances.sort((a, b) => (a.date + a.debut).localeCompare(b.date + b.debut));
    const p = Object.values(profs).sort((a, b) => (b.retard - a.retard) || (b.manquantes - a.manquantes) || a.nom.localeCompare(b.nom));
    return copie({annee: ANNEE, aujourdhui: MAINTENANT.jour, delai: DELAI, horaire: '2026-12-04T16:12', gips: '2026-12-05', ues, profs: p,
      sansGroupe: SANS_GROUPE.filter(s => !(s.code in correspondances)), correspondances,
      groupes: UES.map(u => ({id: u.groupe, titre: u.titre, classe: u.classe}))});
  }
  const refus = (message, status = 400) => Promise.reject(Object.assign(new Error(message), {status}));
  const attendre = v => new Promise(ok => setTimeout(() => ok(v), 120));

  // Page T: (secrétariat, clé Direction)
  function envoyer(action, p) {
    const ue = trouver(p.groupe || '');
    if (action === 'suivi') return attendre(suivi());
    if (action === 'ue') return ue ? attendre(tableau(ue)) : refus('UE inconnue.', 404);
    if (action === 'marquer') {
      for (const m of p.marques || []) {
        if (!ue || !ue.seances.some(s => s.cle === m.seance) || !ue.inscrits.includes(m.etudiant) || !['', 'P', 'A', 'CM'].includes(m.valeur)) return refus('Une case envoyée est invalide.');
      }
      for (const m of p.marques) ecrire(ue, m.seance, m.etudiant, m.valeur, 'secretariat');
      return attendre({ok: true, changes: p.marques.length, tableau: tableau(ue)});
    }
    if (action === 'seance') {
      if (!ue || !ue.seances.some(s => s.cle === p.seance) || !['', 'prof_absent', 'pas_de_cours'].includes(p.etat)) return refus('Séance ou état invalide.');
      ue.etats[p.seance] = {etat: p.etat, role: 'secretariat', le: horloge()};
      return attendre({ok: true, tableau: tableau(ue)});
    }
    if (action === 'rattacher') {
      if (!ue || ue.seances.some(s => s.cle === p.de) || !ue.seances.some(s => s.cle === p.vers)) return refus('Choisis une séance à vérifier et une séance de l’horaire.');
      if (ue.marques[p.vers] || ue.etats[p.vers]?.etat) return refus('La séance choisie est déjà encodée : corrige-la directement.', 409);
      for (const [id, m] of Object.entries(ue.marques[p.de] || {})) ecrire(ue, p.vers, id, m.v, 'secretariat');
      if (ue.etats[p.de]?.etat) ue.etats[p.vers] = {...ue.etats[p.de], role: 'secretariat'};
      delete ue.marques[p.de];
      delete ue.etats[p.de];
      return attendre({ok: true, tableau: tableau(ue)});
    }
    if (action === 'correspondances') {
      for (const [code, v] of Object.entries(p.correspondances || {})) { if (v === '') delete correspondances[code]; else correspondances[code] = v; }
      return attendre(suivi());
    }
    return refus('Action inconnue.');
  }

  // Appli du prof (route GET presences, GET presences/ue, POST presences/encoder)
  function resumeProf(nom) {
    const ues = [], aEncoder = [], jour = [];
    let verrouillees = 0;
    for (const ue of UES) {
      const miennes = ue.seances.filter(s => s.profs.includes(nom));
      if (!miennes.length) continue;
      let faites = 0, manquantes = 0;
      for (const s of miennes) {
        const st = statut(ue, s);
        if (s.date === MAINTENANT.jour && st.actifs) {
          jour.push({groupe: ue.groupe, titre: ue.titre, cle: s.cle, date: s.date, debut: s.debut, fin: s.fin, cours: s.nom, local: s.local,
            sections: ue.sections.join(', '), encodee: st.encodee, etat: st.etat, faites: st.faites, actifs: st.actifs});
        }
        if (st.encodee) faites++;
        if (!st.aEncoder) continue;
        manquantes++;
        if (st.retard) verrouillees++;
        aEncoder.push({groupe: ue.groupe, titre: ue.titre, cle: s.cle, date: s.date, debut: s.debut, fin: s.fin, cours: s.nom, sections: ue.sections.join(', '),
          limite: st.limite, verrouillee: st.retard, jours: Math.round((new Date(st.limite) - new Date(MAINTENANT.jour)) / 864e5)});
      }
      const premiere = miennes[0].date, derniere = miennes.at(-1).date;
      ues.push({groupe: ue.groupe, titre: ue.titre, sections: ue.sections.join(', '), statut: derniere < MAINTENANT.jour ? 'passe' : premiere > MAINTENANT.jour ? 'a-venir' : 'en-cours',
        premiere, derniere, seances: miennes.length, echues: miennes.filter(echue).length, encodees: faites, manquantes, cours: [...new Set(miennes.map(s => s.nom))]});
    }
    ues.sort((a, b) => a.premiere.localeCompare(b.premiere));
    aEncoder.sort((a, b) => (a.date + a.debut).localeCompare(b.date + b.debut));
    jour.sort((a, b) => a.debut.localeCompare(b.debut));
    return copie({aujourdhui: MAINTENANT.jour, ues, aEncoder, jour, ouvertes: aEncoder.length - verrouillees, verrouillees, delai: DELAI});
  }
  function prof(nom, chemin, params, corps) {
    if (chemin === 'presences') return attendre(resumeProf(nom));
    const ue = trouver(params.groupe || corps?.groupe || '');
    if (chemin === 'presences/ue') return ue && ue.seances.some(s => s.profs.includes(nom)) ? attendre(tableau(ue, nom)) : refus('Cette UE ne fait pas partie de tes cours.', 403);
    if (chemin === 'presences/encoder') {
      const s = ue && ue.seances.find(x => x.cle === corps.seance);
      if (!s || !s.profs.includes(nom)) return refus('Cette séance n’est pas à ton nom dans l’horaire.', 403);
      if (s.date > MAINTENANT.jour) return refus('Cette séance n’a pas encore eu lieu : tu pourras l’encoder le jour même.', 403);
      if (MAINTENANT.jour > limite(s.date)) return refus('Le délai de 7 jours est passé : préviens le secrétariat pour toute correction.', 403);
      if (ue.etats[s.cle]?.etat) return refus('Le secrétariat a noté cette séance. Contacte-le si ce n’est pas juste.', 409);
      const a = {};
      for (const e of liste(ue)) {
        if (!inscritLe(e, s.date) || ue.marques[s.cle]?.[e.id]?.role === 'secretariat') continue;
        const v = corps.marques?.[e.id];
        if (v !== 'P' && v !== 'A') return refus('Indique présent ou absent pour chaque étudiant.');
        a[e.id] = v;
      }
      for (const [id, v] of Object.entries(a)) ecrire(ue, s.cle, id, v, 'prof');
      ue.etats[s.cle] = {etat: '', role: 'prof', le: horloge()};
      return attendre({ok: true, tableau: tableau(ue, nom)});
    }
    return refus('Route inconnue.', 404);
  }

  window.IFCPresencesDemo = {envoyer, prof, resumeProf, maintenant: MAINTENANT};
})();
