// Promotions de l’école (TB1, AUXI4, CESS SOIR…) : lues dans le commentaire des organisations GIPS,
// corrigées, regroupées et ordonnées par la direction dans « Année et comptes ».
// Le réglage est gardé sur T: dans Donnees/promotions-reglage.js (aucune donnée nominative)
// et appliqué à chaque publication de l’année : le site reçoit les promotions finales et leur ordre.
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const CODE = /^[A-Z0-9][A-Z0-9 .-]{0,11}$/;
  const naturel = (a, b) => a.localeCompare(b, 'fr', {numeric:true});
  const FICHIER = 'promotions-reglage.js';

  // Sections : les familles de la Cartographie des formations, mot pour mot ; '' = « Autres groupes ».
  const familles = () => window.IFCReferentielOfficiel?.familles || [];
  const SECTION_MAX = 80;
  function lireReglage(r) {
    const v = {format:'ifce-promotions/1', ordre:[], renommer:{}, groupes:{}, sections:{}};
    if (!r || r.format !== 'ifce-promotions/1') return v;
    v.ordre = (Array.isArray(r.ordre) ? r.ordre : []).filter(c => CODE.test(c));
    for (const [k, c] of Object.entries(r.renommer || {})) if (CODE.test(k) && (c === '' || CODE.test(c))) v.renommer[k] = c;
    for (const [g, l] of Object.entries(r.groupes || {})) if (Array.isArray(l)) v.groupes[g] = l.filter(c => CODE.test(c));
    for (const [c, s] of Object.entries(r.sections || {})) if (CODE.test(c) && typeof s === 'string' && s.length <= SECTION_MAX) v.sections[c] = s;
    return v;
  }
  let reglage = lireReglage(window.IFCPromotionsReglage);
  let enregistre = JSON.stringify(reglage);
  let dernierTexte;  // contenu du fichier sur T: au dernier enregistrement (contrôle d’écriture concurrente)

  // Même mise en forme que la lecture de GIPS : « auxi 4 » donne AUXI4, « TB1 & AUXI4 » donne deux codes.
  function normaliser(texte) {
    const codes = [];
    for (const morceau of String(texte || '').toUpperCase().split(/&|\+|,|\/|;|\bET\b/)) {
      const code = morceau.split(/\s+/).filter(Boolean).join(' ').replace(/\s*-\s*/g, '-').replace(/ (?=\d|BF\b|OLD)/g, '');
      if (CODE.test(code) && !codes.includes(code)) codes.push(code);
    }
    return codes.slice(0, 4);
  }

  const organisation = () => window.IFCGipsActif?.organisation;
  let index = null, indexRevision = null;
  function groupeGips(id) {
    const rev = window.IFCGipsActif?.revision;
    if (!index || indexRevision !== rev) {
      index = new Map((organisation()?.groupes || []).map(g => [g.id, g]));
      indexRevision = rev;
    }
    return index.get(id);
  }
  // Promotions venues de GIPS après le classement des codes (sans le choix fait groupe par groupe).
  function selonGips(g) {
    return [...new Set((g?.promotions || []).map(c => Object.hasOwn(reglage.renommer, c) ? reglage.renommer[c] : c).filter(Boolean))];
  }
  function sansOrdre(g, id) {
    const force = reglage.groupes[id];
    return force ? [...new Set(force)] : selonGips(g);
  }
  function ordre() {
    const presents = new Set();
    for (const g of organisation()?.groupes || []) for (const c of sansOrdre(g, g.id)) presents.add(c);
    const debut = reglage.ordre.filter(c => presents.has(c));
    return [...debut, ...[...presents].filter(c => !debut.includes(c)).sort(naturel)];
  }
  const rangDans = o => c => { const i = o.indexOf(c); return i < 0 ? 9999 : i; };
  // Section d’une promotion : le choix de la direction, sinon une proposition d’après le code (AUXI… → Auxiliaire de l’enfance).
  const PROPOSITIONS = [[/^AUXI/, "Auxiliaire de l'enfance"], [/^LDS/, 'Langue des signes'], [/^TB/, 'Technicien de bureau'], [/^EDU/, 'Educateur'],
    [/^(CESS|CESI|CEZSS)/, 'CESS et CESI'], [/^ALPHA/, 'Alphabétisation'], [/^FR/, 'Langues']];
  function proposition(code) {
    const trouve = PROPOSITIONS.find(([motif]) => motif.test(code))?.[1];
    return trouve && familles().includes(trouve) ? trouve : '';
  }
  const section = code => Object.hasOwn(reglage.sections, code) ? reglage.sections[code] : proposition(code);
  // Promotions finales d’un groupe (objet GIPS ou identifiant), dans l’ordre de l’école.
  function de(groupe, o = ordre()) {
    const g = typeof groupe === 'string' ? groupeGips(groupe) : groupe;
    const id = typeof groupe === 'string' ? groupe : groupe?.id;
    const rang = rangDans(o);
    return sansOrdre(g, id).sort((a, b) => rang(a) - rang(b) || naturel(a, b));
  }
  // Range une liste par promotion : un groupe commun à deux promotions apparaît sous chacune ; les autres à la fin.
  function regrouper(liste, idDe = x => x.id) {
    const o = ordre();
    const blocs = new Map(o.map(c => [c, []]));
    const autres = [];
    for (const x of liste) {
      const codes = de(idDe(x), o);
      if (!codes.length) autres.push(x);
      for (const c of codes) blocs.get(c)?.push(x);
    }
    const resultat = [...blocs].filter(([, l]) => l.length).map(([code, elements]) => ({code, elements}));
    if (autres.length) resultat.push({code:'', elements:autres});
    return resultat;
  }
  function appliquer(lot) {
    const o = ordre();
    const sectionsPromotions = Object.fromEntries(o.map(c => [c, section(c)]).filter(([, s]) => s));
    return {...lot, ordrePromotions:o, sectionsPromotions, groupes:lot.groupes.map(g => ({...g, promotions:de(g, o)}))};
  }
  const modifie = () => JSON.stringify(reglage) !== enregistre;
  const signaler = () => window.dispatchEvent(new CustomEvent('ifc-promotions', {detail:{modifie:modifie()}}));

  window.IFCPromotions = {de, ordre, regrouper, appliquer, modifie, normaliser, section};

  // Panneau « Promotions de l’école » (onglet Année et comptes).
  const zone = el('promotions');
  function afficher() {
    if (!zone) return;
    const org = organisation();
    if (!org) { zone.innerHTML = '<p class="empty">Aucun extrait GIPS.</p>'; return; }
    const o = ordre();
    const compte = new Map(o.map(c => [c, 0]));
    const codesGips = new Map();
    const sansPromotion = [];
    for (const g of org.groupes) {
      for (const c of de(g, o)) compte.set(c, (compte.get(c) || 0) + 1);
      for (const c of g.promotions || []) codesGips.set(c, (codesGips.get(c) || 0) + 1);
      if (!selonGips(g).length) sansPromotion.push(g);
    }
    const ligneGroupe = g => `<tr><th scope="row"><span class="ue-code">${h(g.id)}</span><span>${h(g.titre)}</span></th>
      <td>${h((g.promotions || []).join(' · ') || '—')}</td>
      <td><input type="text" data-groupe-promotion="${h(g.id)}" value="${h((reglage.groupes[g.id] || []).join(', '))}"
        placeholder="${h(selonGips(g).join(', ') || 'Aucune')}" list="promotions-liste" aria-label="Promotion de ${h(g.id)}"></td></tr>`;
    const tableGroupes = liste => `<div class="table-wrap"><table class="promotions-groupes"><thead><tr><th scope="col">Groupe</th>
      <th scope="col">Dans GIPS</th><th scope="col">Promotion choisie</th></tr></thead><tbody>${liste.map(ligneGroupe).join('')}</tbody></table></div>`;
    const tri = [...org.groupes].sort((a, b) => naturel(a.id, b.id));
    zone.innerHTML = `<div class="promotions-colonnes">
      <section><h3>Ordre et section des promotions</h3><p class="note">L’ordre de l’école, utilisé partout : Suivi et Conseil, page des enseignants, vue direction. La section range les groupes des enseignants (Mes groupes) ; elle est proposée d’après le code, à corriger si besoin.</p>
        <form class="promotions-tete" data-tete><label>Mettre en tête, dans cet ordre<input type="text" name="tete" placeholder="TB1, TB2, AUXI4, AUXIBF" list="promotions-liste"></label>
          <button type="submit" class="btn">Appliquer</button></form>
        <ol class="promotions-ordre">${o.map((c, i) => `<li><b>${h(c)}</b><small>${compte.get(c) || 0} groupe${(compte.get(c) || 0) > 1 ? 's' : ''}</small>
          <select data-section="${h(c)}" aria-label="Section de ${h(c)}">${['', ...familles()].map(f => `<option value="${h(f)}"${f === section(c) ? ' selected' : ''}>${f ? h(f) : 'Autres groupes'}</option>`).join('')}</select>
          <span class="promotions-fleches"><button type="button" class="btn subtle" data-monter="${i}" aria-label="Monter ${h(c)}"${i ? '' : ' disabled'}>↑</button>
          <button type="button" class="btn subtle" data-descendre="${i}" aria-label="Descendre ${h(c)}"${i < o.length - 1 ? '' : ' disabled'}>↓</button></span></li>`).join('')}</ol></section>
      <section><h3>Codes trouvés dans GIPS</h3><p class="note">Pour corriger ou regrouper un code, écris la promotion de l’école (par exemple AUXIOLD4 → AUXI4). Laisse vide pour ignorer le code.</p>
        <div class="table-wrap"><table class="promotions-codes"><thead><tr><th scope="col">Code GIPS</th><th scope="col">Groupes</th><th scope="col">Promotion de l’école</th></tr></thead>
        <tbody>${[...codesGips].sort((a, b) => naturel(a[0], b[0])).map(([c, n]) => `<tr><th scope="row">${h(c)}</th><td>${n}</td>
          <td><input type="text" data-renommer="${h(c)}" value="${h(Object.hasOwn(reglage.renommer, c) ? reglage.renommer[c] : c)}" list="promotions-liste" aria-label="Promotion pour le code ${h(c)}"></td></tr>`).join('')}</tbody></table></div></section>
    </div>
    <details class="promotions-detail"${sansPromotion.length ? ' open' : ''}><summary>Groupes sans promotion dans GIPS · ${sansPromotion.length}</summary>
      <p class="note">Indique la promotion de chaque groupe ; plusieurs promotions se séparent par une virgule.</p>${sansPromotion.length ? tableGroupes(sansPromotion) : '<p>Aucun.</p>'}</details>
    <details class="promotions-detail"><summary>Tous les groupes · ${org.groupes.length}</summary>
      <p class="note">Pour changer la promotion d’un groupe précis. Vide : la promotion de GIPS (en gris) est gardée.</p>${tableGroupes(tri)}</details>
    <datalist id="promotions-liste">${o.map(c => `<option value="${h(c)}"></option>`).join('')}</datalist>`;
    etat();
  }
  function etat(texte, erreur = false) {
    const m = el('promotions-message');
    if (!m) return;
    m.classList.toggle('error', erreur);
    m.textContent = texte || (modifie() ? 'Modifications à enregistrer sur T:.' : 'Réglage enregistré sur T:.');
  }
  function changer(travail) {
    travail();
    afficher();
    signaler();
  }
  zone?.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.renommer !== undefined) changer(() => {
      const code = normaliser(t.value)[0] || '';
      if (code === t.dataset.renommer) delete reglage.renommer[t.dataset.renommer];
      else reglage.renommer[t.dataset.renommer] = code;
    });
    else if (t.dataset.section !== undefined) changer(() => {
      if (t.value === proposition(t.dataset.section)) delete reglage.sections[t.dataset.section];
      else reglage.sections[t.dataset.section] = t.value;
    });
    else if (t.dataset.groupePromotion !== undefined) changer(() => {
      const codes = normaliser(t.value);
      if (codes.length) reglage.groupes[t.dataset.groupePromotion] = codes;
      else delete reglage.groupes[t.dataset.groupePromotion];
    });
  });
  zone?.addEventListener('submit', e => {
    if (!e.target.matches('[data-tete]')) return;
    e.preventDefault();
    const o = ordre();
    const tete = String(e.target.elements.tete.value).split(',').flatMap(normaliser).filter(c => o.includes(c));
    if (!tete.length) return etat('Aucune de ces promotions n’existe. Sépare-les par des virgules.', true);
    changer(() => { reglage.ordre = [...new Set(tete)].concat(o.filter(c => !tete.includes(c))); });
  });
  zone?.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || (b.dataset.monter === undefined && b.dataset.descendre === undefined)) return;
    const o = ordre();
    const i = Number(b.dataset.monter ?? b.dataset.descendre);
    const j = b.dataset.monter !== undefined ? i - 1 : i + 1;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    changer(() => { reglage.ordre = o; });
    zone.querySelector(`[data-${b.dataset.monter !== undefined ? 'monter' : 'descendre'}="${j}"]`)?.focus();
  });

  // Enregistrement sur T: : l’ancien réglage part dans _archives/AAAA-MM-JJ_promotions/.
  async function ecrire(dossier, nom, texte) {
    const fichier = await dossier.getFileHandle(nom, {create:true});
    const flux = await fichier.createWritable();
    try { await flux.write(texte); await flux.close(); }
    catch (e) { await flux.abort().catch(() => {}); throw e; }
  }
  async function enregistrer() {
    const racine = await IFCDirection.lireDossier();
    if (!racine || await racine.queryPermission({mode:'readwrite'}).catch(() => 'denied') !== 'granted') {
      throw new Error('Autorise d’abord le dossier sur T: (bandeau en haut de l’onglet Grilles).');
    }
    const donnees = await racine.getDirectoryHandle('Donnees');
    let avant = null;
    try { avant = await (await (await donnees.getFileHandle(FICHIER)).getFile()).text(); }
    catch (e) { if (e.name !== 'NotFoundError') throw e; }
    if (dernierTexte !== undefined && avant !== dernierTexte) throw new Error('Le réglage a changé sur T: entre-temps. Recharge la page avant d’enregistrer.');
    const texte = '// Promotions de l’école, réglées dans IFC Evaluations.html (Année et comptes). Aucune donnée nominative.\n'
      + 'window.IFCPromotionsReglage = ' + JSON.stringify(reglage, null, 2) + ';\n';
    if (avant !== null && avant !== texte) {
      const jour = new Date().toISOString().slice(0, 10);
      const archives = await (await racine.getDirectoryHandle('_archives', {create:true})).getDirectoryHandle(jour + '_promotions', {create:true});
      try { await archives.getFileHandle('LISEZ-MOI.md'); }
      catch (e) {
        if (e.name !== 'NotFoundError') throw e;
        await ecrire(archives, 'LISEZ-MOI.md', '# Réglages des promotions\n\nVersions précédentes de Donnees/promotions-reglage.js, remplacées à chaque enregistrement depuis Année et comptes.\n');
      }
      await ecrire(archives, 'promotions-reglage-' + new Date().toISOString().replace(/[:.]/g, '-') + '.js', avant);
    }
    if (avant !== texte) await ecrire(donnees, FICHIER, texte);
    dernierTexte = texte;
    enregistre = JSON.stringify(reglage);
    signaler();
    return 'Promotions enregistrées sur T:. Republie l’année pour les envoyer au site.';
  }
  el('promotions-enregistrer')?.addEventListener('click', async () => {
    const b = el('promotions-enregistrer');
    b.disabled = true;
    try { etat(await enregistrer()); } catch (e) { etat(e.message, true); }
    finally { b.disabled = false; }
  });
  window.addEventListener('ifc-gips-actualise', afficher);
  window.addEventListener('ifc-vue', e => { if (e.detail.vue === 'annee') afficher(); });
  window.addEventListener('beforeunload', e => { if (modifie()) e.preventDefault(); });
  afficher();
})();
