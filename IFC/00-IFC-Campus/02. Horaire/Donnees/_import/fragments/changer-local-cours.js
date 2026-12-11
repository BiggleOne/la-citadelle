/* Changer le local ou le professeur sur plusieurs séances d'un cours (09/12/2026).
   Choix communs aux deux fenêtres : jour, heure, « Quelles séances ? » (à partir d'une date, entre deux dates, toute l'année). */
const lotNb = n => n + ' séance' + (n > 1 ? 's' : '');
const lotHeure = p => p.replace(/:/g,'h').replace('-',' - ');
const lotPoint = t => /[.!?]$/.test(t) ? t : t + '.';   // « VARSIA W. » : pas de double point en fin de phrase
function lotChoixHTML(pre, seances){
  const compte = f => { const c = new Map(); seances.forEach(s => { const k = f(s); c.set(k, (c.get(k) || 0) + 1); }); return c; };
  const parJour = compte(s => js(s.date)), parHeure = compte(s => s.debut + '-' + s.fin);
  return `<div class="deux"${parJour.size > 1 || parHeure.size > 1 ? '' : ' hidden'}>
      <div class="q"${parJour.size > 1 ? '' : ' hidden'}><label for="${pre}Jour">Jour</label><select id="${pre}Jour"><option value="*">Tous les jours</option>${[...parJour].sort((a,b) => a[0] - b[0]).map(([j,n]) => `<option value="${j}">${Maj(JOURS[j])} (${lotNb(n)})</option>`).join('')}</select></div>
      <div class="q"${parHeure.size > 1 ? '' : ' hidden'}><label for="${pre}Heure">Heure</label><select id="${pre}Heure"><option value="*">Toutes les heures</option>${[...parHeure].sort((a,b) => min(a[0]) - min(b[0])).map(([p,n]) => `<option value="${esc(p)}">${lotHeure(p)} (${lotNb(n)})</option>`).join('')}</select></div></div>
    <div class="q"><label>Quelles séances ?</label><div class="vue-choix abs-choix" id="${pre}Portee" data-v="depuis"><button type="button" data-portee="depuis" class="actif">À partir d’une date</button><button type="button" data-portee="entre">Entre deux dates</button><button type="button" data-portee="tout">Toute l’année</button></div></div>
    <div class="deux" id="${pre}Dates"><div class="q"><label for="${pre}Du" id="${pre}DuTitre">À partir du (inclus)</label><input type="date" id="${pre}Du" value="${AUJOURDHUI}"></div><div class="q" id="${pre}AuBloc" hidden><label for="${pre}Au">Jusqu’au (inclus)</label><input type="date" id="${pre}Au" value="${ANNEE.au}"></div></div>
    <p class="aide" id="${pre}ToutAide" hidden>Toutes les séances de l’année, y compris celles déjà passées.</p>`;
}
function lotBrancher(pre, maj){
  const z = $('#' + pre + 'Portee');
  z.querySelectorAll('[data-portee]').forEach(b => b.onclick = () => { const v = b.dataset.portee; z.dataset.v = v;
    z.querySelectorAll('[data-portee]').forEach(x => x.classList.toggle('actif', x === b));
    $('#' + pre + 'Dates').hidden = v === 'tout'; $('#' + pre + 'AuBloc').hidden = v !== 'entre'; $('#' + pre + 'ToutAide').hidden = v !== 'tout';
    $('#' + pre + 'DuTitre').textContent = v === 'entre' ? 'Du (inclus)' : 'À partir du (inclus)'; maj(); });
}
function lotLire(pre){
  const v = $('#' + pre + 'Portee').dataset.v, jour = $('#' + pre + 'Jour').value, heure = $('#' + pre + 'Heure').value;
  const du = v === 'tout' ? '' : $('#' + pre + 'Du').value, au = v === 'entre' ? $('#' + pre + 'Au').value : v === 'depuis' ? ANNEE.au : '';
  const datesKo = v !== 'tout' && (!dateValide(du) || (v === 'entre' && (!dateValide(au) || au < du)));
  const garde = s => (jour === '*' || js(s.date) === +jour) && (heure === '*' || s.debut + '-' + s.fin === heure) && (v === 'tout' || (s.date >= du && s.date <= au));
  const texte = [jour === '*' ? '' : 'le ' + JOURS[+jour], heure === '*' ? '' : lotHeure(heure),
    v === 'tout' ? 'toute l’année' : datesKo ? '' : v === 'depuis' ? 'à partir du ' + date(du) : 'du ' + date(du) + ' au ' + date(au)].filter(Boolean).join(', ');
  return {portee:v, jour, heure, du, au, datesKo, garde, texte, cle:[v, jour, heure, du, au].join('|')};
}
/* « 22 séances, du jeudi 19/11/2026 au mardi 29/06/2027, » */
function lotResume(liste){
  const l = [...liste].sort((a,b) => (a.date + a.debut).localeCompare(b.date + b.debut)), j = s => JOURS[js(s.date)] + ' ' + date(s.date);
  return !l.length ? '' : l.length === 1 ? `1 séance, le ${j(l[0])},` : `${l.length} séances, du ${j(l[0])} au ${j(l[l.length - 1])},`;
}
function lotRappels(liste){
  const p = liste.filter(s => s.date < AUJOURDHUI).length;
  return (p ? ` Attention : ${p} ${p > 1 ? 'sont déjà passées' : 'est déjà passée'}.` : '') + (liste.some(s => s.sections.length > 1) ? ' Les séances partagées changent pour toutes leurs sections.' : '');
}
const lotDates = l => l.slice(0,6).map(x => date(x.s.date) + ' ' + plage(x.s) + (x.t ? ' (' + sec(x.t.sections[0]).court + ')' : '')).join(', ') + (l.length > 6 ? ', et ' + (l.length - 6) + ' autre' + (l.length > 7 ? 's' : '') : '');

function ouvrirLocalCours(ueId, sid){
  if (!etat.encodage) return;
  const u = ue(ueId), S = sec(sid), seances = D.seances.filter(s => s.ue === ueId && bloque(s));
  const parLocal = new Map(); seances.forEach(s => parLocal.set(s.local || '', (parLocal.get(s.local || '') || 0) + 1));
  $('#fenetre').onclick = null; $('#fenetre').onchange = null;
  $('#fenetre').className = 'fenetre petite';
  $('#fenetre').innerHTML = `<header><div><span class="type">${esc(S.court)}</span><h2>Changer le local</h2></div><button class="fermer" data-fermer>×</button></header>
    <form class="corps" id="fLocalCours">
    <p class="aide" style="margin-top:0">Déplace plusieurs séances de ce cours vers un autre local. Les stages et les cours annulés ne sont pas concernés.</p>
    <p><b>${esc(u.nom)}</b></p>
    <div class="q"><label for="lcAncien">Local actuel</label><select id="lcAncien"><option value="*">Tous les locaux du cours</option>${[...parLocal].sort((a,b) => b[1] - a[1]).map(([l,n]) => `<option value="${esc(l)}">${l ? esc(l) : 'Sans local'} (${lotNb(n)})</option>`).join('')}</select></div>
    ${lotChoixHTML('lc', seances)}
    <div class="q"><label for="lcNouveau">Nouveau local</label><select id="lcNouveau"></select></div>
    <div class="info" id="lcInfo" aria-live="polite"></div><div class="info ko" id="lcErreur" role="alert"></div></form>
    <div class="pied"><button class="btn discret" id="lcRetour">Retour au cours</button><button class="btn" form="fLocalCours" id="lcValider">Changer</button></div>`;
  const retenir = () => { const r = lotLire('lc'), ancien = $('#lcAncien').value;
    const retenues = r.datesKo ? [] : seances.filter(s => (ancien === '*' || (s.local || '') === ancien) && r.garde(s));
    return {...r, ancien, retenues, cle: r.cle + '|' + ancien}; };
  // séances retenues qui ne peuvent pas aller dans le local L (autre cours déjà là, ou deux séances retenues en même temps)
  const prises = (L, retenues) => { const ids = new Set(retenues.map(s => s.id)), out = [];
    retenues.forEach(s => { if (s.local === L) return;
      const t = (PAR_DATE[s.date] || []).find(t => t.id !== s.id && bloque(t) && chev(s,t) && (ids.has(t.id) || t.local === L));
      if (t) out.push({s, t}); });
    return out; };
  let cle = null;
  const listeLocaux = r => { const choisi = $('#lcNouveau').value;
    $('#lcNouveau').innerHTML = '<option value="">Choisir…</option>' + D.locaux.map(l => { const n = r.retenues.length ? prises(l.id, r.retenues).length : 0;
      return `<option value="${esc(l.id)}"${l.id === choisi ? ' selected' : ''}>${esc(l.id)}${l.info ? ' · ' + esc(l.info) : ''}${!r.retenues.length ? '' : n ? ' : pris ' + n + ' fois' : ' : libre'}</option>`; }).join(''); };
  const bilan = () => { const r = retenir(); if (r.cle !== cle){ cle = r.cle; listeLocaux(r); }
    const nouveau = $('#lcNouveau').value, liste = r.retenues.filter(s => s.local !== nouveau);
    const conflits = nouveau ? prises(nouveau, r.retenues) : [];
    const erreur = r.datesKo ? 'Vérifiez les dates.' : !r.retenues.length ? 'Aucune séance ne correspond à ces choix.'
      : nouveau && !liste.length ? `Ces séances sont déjà au local ${nouveau}.`
      : conflits.length ? `Le local ${nouveau} est déjà pris : ${lotDates(conflits)}. Choisissez un autre local ou réduisez la période.` : '';
    return {...r, nouveau, liste, erreur, manque: !nouveau};
  };
  const actualiser = () => { const b = bilan(), n = b.retenues.length, deja = n - b.liste.length;
    $('#lcInfo').textContent = b.erreur ? '' : b.manque ? `${lotNb(n)} ${n > 1 ? 'retenues' : 'retenue'}. Choisissez le nouveau local.`
      : `${lotResume(b.liste)} ${b.liste.length > 1 ? 'passeront' : 'passera'} ${b.ancien !== '*' && b.ancien ? 'du local ' + b.ancien + ' ' : ''}au local ${b.nouveau}.`
        + (deja ? ` ${lotNb(deja)} déjà au local ${b.nouveau}.` : '') + lotRappels(b.liste);
    $('#lcErreur').textContent = b.erreur;
    $('#lcValider').disabled = !!b.erreur || b.manque; $('#lcValider').textContent = b.erreur || b.manque ? 'Changer' : 'Changer ' + lotNb(b.liste.length); };
  $('#fLocalCours').onchange = actualiser; $('#fLocalCours').oninput = actualiser; lotBrancher('lc', actualiser);
  $('#lcRetour').onclick = () => ouvrirFicheCours(ueId,sid);
  $('#fLocalCours').onsubmit = e => { e.preventDefault(); if (!etat.encodage) return;
    const b = bilan(); if (b.erreur || b.manque) return actualiser();
    b.liste.forEach(s => { s.local = b.nouveau; });
    indexer(); const pr = enregistrer(`Local modifié : ${u.nom} (${S.court}), ${b.ancien === '*' ? 'tous les locaux' : 'local ' + (b.ancien || 'vide')} > ${b.nouveau}, ${b.texte}, ${lotNb(b.liste.length)}`);
    rendre(); ouvrirFicheCours(ueId,sid); apres(pr,'Local mis à jour'); };
  actualiser(); $('#voile').classList.add('vu');
}
