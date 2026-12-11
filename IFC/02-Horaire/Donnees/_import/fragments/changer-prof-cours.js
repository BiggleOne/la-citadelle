function ouvrirProfCours(ueId, sid){
  /* Refonte du 09/12/2026 (fenêtre jugée peu claire par le Directeur) : mêmes choix que « Changer le local »,
     nouveau prof marqué libre ou déjà en cours, titulaire des Attributions en case à cocher, résumé en clair. */
  if (!etat.encodage) return;
  const u = ue(ueId), S = sec(sid), seances = D.seances.filter(s => s.ue === ueId);
  const noms = [...new Set([...(u.profs || []), ...seances.flatMap(s => s.profs)])];
  const nbDe = p => seances.filter(s => p ? s.profs.includes(p) : !s.profs.length || s.adesigner).length;
  const nbDesigner = nbDe('');
  $('#fenetre').onclick = null; $('#fenetre').onchange = null;
  $('#fenetre').className = 'fenetre petite';
  $('#fenetre').innerHTML = `<header><div><span class="type">${esc(S.court)}</span><h2>Changer le professeur</h2></div><button class="fermer" data-fermer>×</button></header>
    <form class="corps" id="fProfCours">
    <p class="aide" style="margin-top:0">Remplace un professeur par un autre sur plusieurs séances de ce cours. Pour une absence temporaire, utilisez plutôt « Absence / remplacement ».</p>
    <p><b>${esc(u.nom)}</b></p>
    <div class="q"><label for="pcAncien">Professeur actuel</label><select id="pcAncien">${noms.map(p => { const n = nbDe(p); return `<option value="${esc(p)}">${esc(p)} (${n ? lotNb(n) : 'aucune séance'})</option>`; }).join('')}<option value="">À désigner${nbDesigner ? ' (' + lotNb(nbDesigner) + ')' : ''}</option></select></div>
    ${lotChoixHTML('pc', seances)}
    <div class="q"><label for="pcNouveau">Nouveau professeur</label><select id="pcNouveau"></select></div>
    <label style="display:flex;gap:8px;align-items:flex-start;margin:0 0 14px;font-size:14px"><input type="checkbox" id="pcTitulaire" checked style="margin-top:3px"><span id="pcTitTexte"></span></label>
    <div class="info" id="pcInfo" aria-live="polite"></div><div class="info ko" id="pcErreur" role="alert"></div></form>
    <div class="pied"><button class="btn discret" id="pcRetour">Retour au cours</button><button class="btn" form="fProfCours" id="pcValider">Changer</button></div>`;
  const retenir = () => { const r = lotLire('pc'), ancien = $('#pcAncien').value;
    const retenues = r.datesKo ? [] : seances.filter(s => (ancien ? s.profs.includes(ancien) : !s.profs.length || s.adesigner) && r.garde(s));
    return {...r, ancien, retenues, cle: r.cle + '|' + ancien}; };
  const profsDe = (s, ancien, nouveau) => ancien ? [...new Set(s.profs.map(p => p === ancien ? nouveau : p))] : [...new Set(s.profs.concat(nouveau))];
  // séances où le nouveau prof a déjà cours (ou remplace quelqu'un), ou deux séances retenues en même temps
  const occupe = (P, liste) => { const ids = new Set(liste.map(s => s.id)), out = [];
    liste.forEach(s => { if (!bloque(s)) return;
      const t = (PAR_DATE[s.date] || []).find(t => t.id !== s.id && bloque(t) && chev(s,t) && (t.profs.includes(P) || ids.has(t.id) || absSeance(t).some(a => a.remplacant === P)));
      if (t) out.push({s, t}); });
    return out; };
  const absent = (P, liste) => liste.filter(s => bloque(s) && D.absences.some(a => a.prof === P && (!a.cours || a.cours === s.ue) && couvre(a,s.date,s.debut))).map(s => ({s}));
  let cle = null, titTouche = false;
  const listeProfs = r => { const choisi = $('#pcNouveau').value;
    $('#pcNouveau').innerHTML = '<option value="">Choisir…</option>' + profsListe().filter(p => p !== r.ancien).map(p => {
      const n = r.retenues.length ? occupe(p, r.retenues).length : 0, a = r.retenues.length ? absent(p, r.retenues).length : 0;
      return `<option value="${esc(p)}"${p === choisi ? ' selected' : ''}>${esc(p)}${!r.retenues.length ? '' : n ? ' : déjà en cours ' + n + ' fois' : a ? ' : absent ' + a + ' fois' : ' : libre'}</option>`; }).join(''); };
  const bilan = () => { const r = retenir(); if (r.cle !== cle){ cle = r.cle; listeProfs(r); }
    if (!titTouche) $('#pcTitulaire').checked = r.portee !== 'entre';
    const nouveau = $('#pcNouveau').value, liste = r.retenues, tit = $('#pcTitulaire').checked;
    const seulAttr = !liste.length && tit && !!r.ancien && (u.profs || []).includes(r.ancien);
    const conflits = nouveau ? occupe(nouveau, liste) : [], abs = nouveau && !conflits.length ? absent(nouveau, liste) : [];
    const erreur = r.datesKo ? 'Vérifiez les dates.' : !liste.length && !seulAttr ? 'Aucune séance ne correspond à ces choix.'
      : conflits.length ? `${nouveau} a déjà cours à ce moment : ${lotDates(conflits)}. Choisissez un autre professeur ou réduisez la période.`
      : abs.length ? `${nouveau} est noté absent : ${lotDates(abs)}.` : '';
    return {...r, nouveau, liste, tit, seulAttr, erreur, manque: !nouveau};
  };
  const actualiser = () => { const b = bilan(), n = b.liste.length;
    const ancienTit = b.ancien && (u.profs || []).includes(b.ancien);
    $('#pcTitTexte').textContent = lotPoint(`${b.nouveau || 'Le nouveau professeur'} devient titulaire du cours dans les Attributions${ancienTit ? ', à la place de ' + b.ancien : ''}`);
    $('#pcInfo').textContent = b.erreur ? '' : b.manque ? `${lotNb(n)} ${n > 1 ? 'retenues' : 'retenue'}. Choisissez le nouveau professeur.`
      : b.seulAttr ? 'Aucune séance à changer : seules les Attributions seront mises à jour.'
      : lotPoint(`${lotResume(b.liste)} ${n > 1 ? 'passeront' : 'passera'} ${b.ancien ? 'de ' + b.ancien + ' à ' : 'à '}${b.nouveau}`) + lotRappels(b.liste)
        + (!b.tit && ancienTit ? ` ${b.ancien} reste titulaire du cours dans les Attributions.` : '');
    $('#pcErreur').textContent = b.erreur;
    $('#pcValider').disabled = !!b.erreur || b.manque;
    $('#pcValider').textContent = b.erreur || b.manque ? 'Changer' : b.seulAttr ? 'Mettre à jour les Attributions' : 'Changer ' + lotNb(n); };
  $('#fProfCours').onchange = e => { if (e.target.id === 'pcTitulaire') titTouche = true; actualiser(); };
  $('#fProfCours').oninput = actualiser; lotBrancher('pc', actualiser);
  $('#pcRetour').onclick = () => ouvrirFicheCours(ueId,sid);
  $('#fProfCours').onsubmit = e => { e.preventDefault(); if (!etat.encodage) return;
    const b = bilan(); if (b.erreur || b.manque) return actualiser();
    b.liste.forEach(s => { s.profs = profsDe(s, b.ancien, b.nouveau); s.adesigner = false; });
    if (b.tit) u.profs = [...new Set((u.profs || []).filter(p => p !== b.ancien).concat(b.nouveau))];
    indexer(); const pr = enregistrer(`Professeur modifié : ${u.nom} (${S.court}), ${b.ancien || 'à désigner'} > ${b.nouveau}, ${b.texte}, ${lotNb(b.liste.length)}${b.tit ? ', titulaire mis à jour' : ''}`);
    rendre(); ouvrirFicheCours(ueId,sid); apres(pr,'Professeur mis à jour'); };
  actualiser(); $('#voile').classList.add('vu');
}
