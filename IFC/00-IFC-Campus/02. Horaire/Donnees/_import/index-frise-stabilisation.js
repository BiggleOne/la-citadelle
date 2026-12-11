
/* Stabilisation du 19/11/2026 (audit + décisions du Directeur), chargée en dernier.
   - la Grille de l'année est le seul outil d'encodage (onglet « Grille ✎ », section et prof) ;
   - plus d'encodage sur 4 semaines, plus de planification Semaine/Année, plus de comparaison, plus de formulaire d'ajout ;
   - modification d'une séance, changement de prof et absences conservés ;
   - absences générales : ajout, modification, suppression rétablis dans « Profs absents » ;
   - liste déroulante pour changer de fiche ;
   - « À prévenir » : simple liste de la semaine en cours, sans case à cocher. */

/* Noms de profs avec des espaces en double (ex. « VARSIA  W. ») : une liste déroulante les affiche avec un seul espace,
   puis ne retrouve plus les séances (« Changer le professeur » : 0 séance). On ramène les espaces à un seul,
   seulement si cela ne rapproche pas deux profs différents. Défaut présent aussi dans la version installée (moteur). */
(function stEspacesProfs(){
  const n = p => typeof p === 'string' ? p.replace(/\s+/g, ' ').trim() : p;
  const existants = new Set((D.profs || []).map(p => p.nom));
  const renommer = new Map();
  for (const p of D.profs || []) { const m = n(p.nom); if (m !== p.nom && !existants.has(m)) renommer.set(p.nom, m); }
  for (const s of D.seances) for (const p of s.profs || []) { const m = n(p); if (m !== p && !existants.has(m) && !renommer.has(p)) renommer.set(p, m); }
  if (!renommer.size) return;
  const r = p => renommer.get(p) || p;
  (D.profs || []).forEach(p => p.nom = r(p.nom));
  (D.ues || []).forEach(u => u.profs = (u.profs || []).map(r));
  D.seances.forEach(s => s.profs = (s.profs || []).map(r));
  (D.absences || []).forEach(a => { a.prof = r(a.prof); if (a.remplacant) a.remplacant = r(a.remplacant); });
  if (typeof indexer === 'function') indexer();
})();

const stGrilleOK = (type) => etat.admin && !PUBLIC && !ENSEIGNANTS && (type === 'section' || type === 'prof') && grilleDisponible(type);
const stChoix = (type) => type === 'section' ? D.sections.map(s => [s.id, s.court])
  : type === 'prof' ? profsNoms().map(n => [n, n])
  : type === 'local' ? locauxIds().map(n => [n, 'Local ' + n])
  : (ETU ? ETU.etudiants.map(e => [e.id, nomEtu(e)]) : []);
const stAideGrille = 'Choisir un cours à droite, puis cliquer les cases · Maj + clic prolonge · Ctrl + Z annule';

/* ---------- page d'une section, d'un prof, d'un local, d'un étudiant ---------- */
const stEntite = PAGES.entite;
PAGES.entite = function(){
  const {type, id} = etat;
  etat.v4Legacy = false;
  if (etat.vue === 'encode') etat.vue = 'grille';
  if (etat.vue === 'grille' && !stGrilleOK(type)) etat.vue = 'semaine';
  const grille = etat.vue === 'grille';
  if (grille) etat.vue = 'semaine';
  let h;
  try { h = stEntite(); } finally { if (grille) etat.vue = 'grille'; }
  if (!h.includes('class="v4-tabs"')) return h;   // index (mode public) ou page vide

  // plus de planification, de comparaison ni d'ajout depuis la fiche
  h = h.replace(/<div class="h3-business">[\s\S]*?<\/div>(?=<div class="v4-tabs">)/, '');

  // liste déroulante à côté des voisins ‹ ›
  const choix = stChoix(type);
  if (choix.length > 1) {
    const select = `<label class="h3-selecteur pas-imprime"><span>Aller à</span><select data-basculer aria-label="Aller à une autre fiche">${choix.map(([v, n]) => `<option value="${esc(v)}"${v === id ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
    h = h.replace(/(<span class="h3-neighbours">[\s\S]*?<\/span>)/, '$1' + select);
  }

  // onglets : consultation + Grille (admin, section ou prof)
  const onglets = [['semaine', 'Semaine'], ['annee', 'Toute l’année'], ['parcours', 'Parcours'], ...(stGrilleOK(type) ? [['grille', 'Grille ✎']] : [])];
  const debut = h.indexOf('<div class="v4-tabs"><div>');
  if (debut >= 0) {
    const ouv = debut + '<div class="v4-tabs"><div>'.length, ferm = h.indexOf('</div>', ouv);
    h = h.slice(0, ouv) + onglets.map(([v, l]) => `<button class="ix-pill ${etat.vue === v ? 'active' : ''}" data-v4-tab="${v}"${etat.vue === v ? ' aria-current="page"' : ''}>${l}</button>`).join('') + h.slice(ferm);
  }
  if (!grille) return h;

  // contenu : la Grille de l'année existante (conflits, journal, sauvegardes inchangés)
  const t = h.indexOf('<div class="v4-tabs">'), fin = h.indexOf('</span></div>', t);
  if (t < 0 || fin < 0) return h;
  let tete = h.slice(0, fin + '</span></div>'.length);
  tete = tete.replace(/(<div class="v4-tabs">[\s\S]*?<\/div>)<small>[\s\S]*?<\/small>/, `$1<small>${stAideGrille}</small>`);
  const note = etat.encodage ? '' : '<div class="st-grille-info"><span>Consultation : pour poser, retirer ou déplacer des cours, passez en mode encodage.</span><button class="ix-pill st-noir" data-encodage>✎ Passer en mode encodage</button></div>';
  return tete + `<section class="st-grille">${note}${vueGrille(type, id)}</section>`;
};

// passer d'une fiche à l'autre garde la Grille ouverte (section ↔ prof : distribution)
const stOuvrir = ouvrir;
ouvrir = function(type, id, semaine){
  const garder = ['grille', 'encode'].includes(etat.vue) && !semaine;
  stOuvrir(type, id, semaine);
  if (garder && stGrilleOK(type) && etat.vue !== 'grille') { etat.vue = 'grille'; rendre(); }
};

// le moteur place la grille quand etat.vue === 'grille' ; on garantit aussi le défilement à la bonne date
const stRendre = rendre;
rendre = function(){ stRendre(); document.documentElement.classList.toggle('st-vue-grille', etat.page === 'entite' && etat.vue === 'grille'); };

/* ---------- menu « Encoder des cours » : ouvre la Grille ---------- */
const stMenu = ixMenuHTML;
ixMenuHTML = function(){
  const mode = etat.encodage ? '<button data-quitter>Revenir en consultation</button>' : '<button data-encodage>✎ Passer en mode encodage</button>';
  return stMenu().replace('<span>Encoder des cours</span><b>+</b>', '<span>Encoder dans la grille</span><b>✎</b>').replace('<div class="ix-menu-small"><button data-menu="donnees">', '<div class="ix-menu-small">' + mode + '<button data-menu="donnees">');
};

function stOuvrirGrille(){
  if (!etat.admin || PUBLIC) return;
  const ici = etat.page === 'entite' && (etat.type === 'section' || etat.type === 'prof');
  const type = ici ? etat.type : 'section', id = ici ? etat.id : D.sections[0]?.id;
  if (!id) return;
  try { ixToggleTools(false); } catch(e){}
  try { fermer(); } catch(e){}
  etat.vue = 'grille';
  ouvrir(type, id);
  if (!etat.encodage) activerEncodage();   // « Encoder dans la grille » : on passe directement en mode encodage
}
window.addEventListener('click', e => {
  if (e.target.closest('[data-v4-encode-menu],[data-ix-menu-encode]')) { e.preventDefault(); e.stopImmediatePropagation(); return stOuvrirGrille(); }
  if (e.target.closest('[data-v4-legacy]')) { e.preventDefault(); e.stopImmediatePropagation(); }   // planification retirée
}, true);

// changer de mode depuis le menu le referme
window.addEventListener('click', e => { if (e.target.closest('.ix-menu-panel [data-encodage], .ix-menu-panel [data-quitter]')) setTimeout(() => { try { ixToggleTools(false); } catch(err){} }, 0); }, true);

// le formulaire « + Encoder des cours » est retiré : tout ajout passe par la Grille
ouvrirAjout = function(){
  stOuvrirGrille();
  toast('L’ajout de cours se fait dans la grille : choisir un cours à droite, puis cliquer les cases.');
};

/* ---------- Profs absents : ajout, modification, suppression ---------- */
/* ---------- Clavier : les éléments cliquables qui ne sont pas des boutons deviennent atteignables ----------
   (liens sans href, lignes de séance, cartes) : tabindex, rôle, et Entrée / Espace déclenchent le clic.
   La Grille garde son fonctionnement à la souris (pinceau, glisser). */
const ST_CLIQUABLES = 'a[data-nav]:not([href]), [data-nav]:not(button):not(a):not(select):not(input), [data-seance]:not(button):not(a[href]), [data-aller]:not(button):not(input):not(select), [data-ix-seance]:not(button), [data-cours]:not(button), [data-semaine-annee]:not(button), li.fs-seance';
function stClavier(racine = document){
  racine.querySelectorAll(ST_CLIQUABLES).forEach(el => {
    if (el.hasAttribute('data-st-clavier') || el.closest('.gr-cadre')) return;
    el.setAttribute('data-st-clavier', '');
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
    if (!el.hasAttribute('role')) el.setAttribute('role', el.tagName === 'A' ? 'link' : 'button');
  });
}
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.hasAttribute && e.target.hasAttribute('data-st-clavier')) { e.preventDefault(); e.target.click(); }
});
new MutationObserver(() => { cancelAnimationFrame(stClavier.f); stClavier.f = requestAnimationFrame(() => stClavier()); }).observe(document.body, {childList: true, subtree: true});

// Aujourd'hui, puis le prochain jour de cours : « Demain » si c'est le lendemain, sinon le jour exact (ex. vendredi → « Lundi 23/11 »).
// Comme l'ancienne version, les absences plus lointaines se modifient depuis la fiche d'un cours concerné.
function stProchainJour(){
  let j = plus(AUJOURDHUI, 1);
  for (let i = 0; i < 14 && (js(j) > 4 || conge(j)); i++) j = plus(j, 1);
  return j;
}
v4Absences = function(){
  const auj = AUJOURDHUI, dem = stProchainJour();
  const tagDem = dem === plus(auj, 1) ? 'Demain' : Maj(JOURS[js(dem)]) + ' ' + jj(dem);
  const couvre = (a, j) => a.du <= j && j <= a.au;
  const tri = (a, b) => a.prof.localeCompare(b.prof, 'fr');
  const duJour = D.absences.filter(a => couvre(a, auj)).sort(tri);
  const deDemain = D.absences.filter(a => !couvre(a, auj) && couvre(a, dem)).sort(tri);
  const gerer = etat.admin && !PUBLIC;
  const ajout = gerer ? '<div class="st-abs-ajout seul-encodage"><button class="ix-pill" data-abs-ajout>+ Noter une absence</button></div>' : '';
  const ligne = (a, j, tag, cls) => {
    const touches = coursAbsence(a).filter(s => s.date === j), sans = touches.filter(s => ixStatut(s)?.cancel);
    const couleur = !touches.length ? '#AAA69D' : sans.length ? '#E5372B' : 'oklch(0.75 0.15 150)';
    const texte = !touches.length ? 'Aucun cours touché' : sans.length ? 'Non remplacé · ' + sans.length + ' cours concerné' + (sans.length > 1 ? 's' : '') : a.remplacant ? 'Remplacé par ' + esc(a.remplacant) : 'Cours couverts par un autre enseignant';
    const quand = (a.du === a.au ? '' : jj(a.du) + ' → ' + jj(a.au) + ' · ') + (MOMENTS[a.moment] || 'toute la journée');
    const actions = gerer ? `<span class="st-abs-act seul-encodage"><button class="ix-pill" data-abs-modif="${esc(a.id)}" aria-label="Modifier l’absence de ${esc(a.prof)}">✎ Modifier</button><button class="ix-pill" data-abs-suppr="${esc(a.id)}" aria-label="Retirer l’absence de ${esc(a.prof)}">× Retirer</button></span>` : '';
    return `<div class="v4-abs st-abs"><button class="st-abs-main" data-nav="prof|${esc(a.prof)}" data-semaine="${j}"><span><span class="st-abs-qui"><em class="st-tag ${cls}">${tag}</em><b>${esc(a.prof)}</b></span><small>${esc(quand)}</small></span><p><i style="background:${couleur}"></i>${texte}${a.note ? ' · ' + esc(a.note) : ''}</p></button>${actions}</div>`;
  };
  const lignes = duJour.map(a => ligne(a, auj, 'Aujourd’hui', 'st-tag-auj')).join('') + deDemain.map(a => ligne(a, dem, esc(tagDem), 'st-tag-dem')).join('');
  return `<section class="v4-panel"><div class="v4-panel-title"><h2>Profs absents</h2><small>aujourd’hui et ${dem === plus(auj, 1) ? 'demain' : esc(tagDem.toLowerCase())}</small></div>${ajout}${lignes || `<p>Aucun prof absent aujourd’hui ni ${dem === plus(auj, 1) ? 'demain' : esc(tagDem.toLowerCase())}.</p>`}</section>`;
};

/* ---------- À prévenir : liste de la semaine en cours, sans case à cocher ---------- */
v4Pending = function(){
  const to = plus(lundi(AUJOURDHUI), 6), now = v4Minute();
  return D.seances.filter(s => s.date >= AUJOURDHUI && s.date <= to && (s.date !== AUJOURDHUI || min(s.fin) > now) && s.type !== 'stage' && ixStatut(s)?.cancel)
    .sort((a, b) => (a.date + a.debut).localeCompare(b.date + b.debut));
};
v4Notify = function(){
  const rows = v4Pending(), auj = rows.filter(s => s.date === AUJOURDHUI), plusTard = rows.filter(s => s.date !== AUJOURDHUI);
  const carte = s => `<article class="v4-notice"><small>${JOURS[js(s.date)].slice(0, 3)}. ${jj(s.date)} · ${hh(s.debut)}</small><b>${esc(s.sections.map(k => sec(k).court).join(' + '))}</b><p>${esc(nomCours(s))} · <strong>${esc(ixStatut(s).label)}</strong>${s.note ? ' · ' + esc(s.note) : ''}</p><div class="v4-actions"><button class="ix-pill" data-nav="section|${esc(s.sections[0])}" data-semaine="${s.date}">Voir l’horaire</button></div></article>`;
  const groupe = (titre, l) => l.length ? `<h3 class="st-quand">${titre}</h3>${l.map(carte).join('')}` : '';
  return `<section class="v4-panel v4-notify ${rows.length ? 'alert' : ''}"><div class="v4-panel-title"><h2>À prévenir</h2><span>${rows.length}</span></div>${rows.length ? groupe('Aujourd’hui', auj) + groupe('Plus tard cette semaine', plusTard) : '<p>Personne à prévenir cette semaine.</p>'}</section>`;
};

/* ---------- En-tête repliable et semaine à la hauteur de l'écran ----------
   Le grand en-tête reste à l'ouverture. Au défilement, la ligne des onglets se colle sous la barre du haut
   avec le nom et ‹ › : c'est la bande repliée. Sur ordinateur, les jours de la semaine se partagent
   la hauteur restante pour voir les cinq jours d'un coup. */
const ST = {garder: false};
const stBarre = () => (document.querySelector('body>header') || {offsetHeight: 0}).offsetHeight;
function stMini(){
  const {type, id} = etat, items = stChoix(type), k = items.findIndex(x => x[0] === id);
  if (!items.length || k < 0) return '';
  const prev = items[(k - 1 + items.length) % items.length], next = items[(k + 1) % items.length];
  const couleur = type === 'section' ? sec(id).bord : '#0E0E0E';
  return `<span class="st-mini" aria-hidden="true"><i style="background:${couleur}"></i><b>${esc(nomEntite(type, id))}</b><button type="button" tabindex="-1" data-basc="${esc(prev[0])}" title="${esc(prev[1])}">‹</button><button type="button" tabindex="-1" data-basc="${esc(next[0])}" title="${esc(next[1])}">›</button></span>`;
}
const stEntite2 = PAGES.entite;
PAGES.entite = function(){
  const h = stEntite2();
  return h.includes('<div class="v4-tabs">') ? h.replace('<div class="v4-tabs">', '<div class="v4-tabs st-onglets">' + stMini()) : h;
};
function stRepli(){
  const t = document.querySelector('.st-onglets');
  const replie = !!t && t.getBoundingClientRect().top <= stBarre() + 2 && window.scrollY > 0;
  document.documentElement.classList.toggle('st-replie', replie);
}
function stAjusterSemaine(){
  const app = document.documentElement, barre = stBarre();
  app.style.setProperty('--st-barre', barre + 'px');
  const t = document.querySelector('.st-onglets');
  if (t) app.style.setProperty('--st-haut', (barre + t.offsetHeight) + 'px');
  const jours = [...document.querySelectorAll('.ix-frise .ix-day')];
  if (!t || !jours.length || innerWidth <= 700 || etat.vue !== 'semaine') return;
  const voie = e => { if (e.dataset.stVoie == null) e.dataset.stVoie = Math.max(0, Math.round((parseFloat(e.style.top) - 12) / 146)); return +e.dataset.stVoie; };
  const voies = jours.map(j => { const ev = [...j.querySelectorAll('.ix-event')]; return ev.length ? 1 + Math.max(...ev.map(voie)) : 1; });
  // hauteur visible une fois l'en-tête replié : barre + onglets repliés (environ 56 px) + axe des heures
  const axe = Math.max(0, jours[0].getBoundingClientRect().top - t.getBoundingClientRect().bottom);
  const dispo = innerHeight - barre - 56 - axe - 8, ecart = 12;
  const fixe = voies.reduce((n, v) => n + 34 + (v - 1) * ecart, 0), nb = voies.reduce((n, v) => n + v, 0);
  const bloc = Math.max(58, Math.min(126, Math.floor((dispo - fixe) / nb)));
  document.documentElement.classList.toggle('st-compact', bloc < 110);
  document.documentElement.classList.toggle('st-serre', bloc < 86);
  jours.forEach((j, i) => {
    j.style.setProperty('--day-height', (34 + voies[i] * bloc + (voies[i] - 1) * ecart) + 'px');
    j.querySelectorAll('.ix-event').forEach(e => { const v = voie(e); e.style.top = (12 + v * (bloc + ecart)) + 'px'; e.style.height = bloc + 'px'; });
  });
}
const stRendre2 = rendre;
rendre = function(){
  const garder = ST.garder && document.documentElement.classList.contains('st-replie'); ST.garder = false;
  if (garder) document.documentElement.classList.add('st-replie');
  ST.point = 0;
  stRendre2();
  stAjusterSemaine();
  if (garder) requestAnimationFrame(() => { const t = document.querySelector('.st-onglets'); if (t) window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - stBarre()); });
  else stRepli();
  clearTimeout(ST.minuterie); ST.minuterie = setTimeout(stRepli, 260);   // après l'animation de la bande
};
// changer de fiche ou d'onglet depuis la bande repliée : on reste sur la semaine
window.addEventListener('click', e => { if (e.target.closest('[data-basc],[data-v4-tab]')) ST.garder = true; }, true);
window.addEventListener('change', e => { if (e.target.matches('[data-basculer]')) ST.garder = true; }, true);
window.addEventListener('scroll', stRepli, {passive: true});
window.addEventListener('resize', () => { if (etat.page === 'entite') { stAjusterSemaine(); stRepli(); } });

/* ---------- Fiche cours ouverte depuis une séance précise (Grille, frise) ----------
   La fiche du handoff affichait toujours la prochaine séance et cachait les séances passées.
   Elle s'ouvre maintenant sur la séance cliquée : en tête de fiche, surlignée dans la liste, visible même si elle est passée. */
const stFiche = ouvrirFicheCours;
ouvrirFicheCours = function(uid, sid, surligne){
  stFiche(uid, sid, surligne);
  const panel = $('#fenetre'); if (!surligne || !panel.classList.contains('h3-course')) return;
  const s = D.seances.find(x => x.id === +surligne); if (!s) return;
  const n = new Date(), passee = s.date < AUJOURDHUI || (s.date === AUJOURDHUI && min(s.fin) <= n.getHours() * 60 + n.getMinutes());
  const bloc = panel.querySelector('.h3-next');
  if (bloc) {
    const statut = !actif(s) ? ' · annulée' : passee ? ' · passée' : '';
    const compte = bloc.querySelector('.h3-count')?.outerHTML || '';
    bloc.classList.add('st-seance');
    bloc.innerHTML = `<small class="st-seance-titre">Séance choisie${statut}</small><b>${esc(Maj(dateLongue(s.date)))}</b><p>${plage(s)} · local ${esc(s.local || 'non défini')} · ${esc(profsTexte(s) || 'prof à désigner')}</p>`
      + `<div class="st-seance-actions"><button class="ix-pill" data-aller="${s.date}">Voir la semaine →</button>${etat.encodage ? `<button class="ix-pill st-noir" data-modif="${s.id}">Modifier cette séance</button>` : ''}</div>${compte}`;
  }
  const ligne = panel.querySelector(`.fs-seance[data-id="${s.id}"]`);
  if (ligne) {
    if (ligne.hidden) panel.querySelector('.h3-past-toggle')?.click();   // afficher les séances passées si besoin
    ligne.classList.add('st-repere');
    requestAnimationFrame(() => {   // faire défiler la liste seulement, pas toute la fiche
      const liste = ligne.closest('.fs-liste'), corps = panel.querySelector('.corps');
      if (corps) corps.scrollTop = 0;
      if (liste && liste.scrollHeight > liste.clientHeight) liste.scrollTop = Math.max(0, ligne.offsetTop - liste.offsetTop - liste.clientHeight / 2 + ligne.offsetHeight / 2);
    });
  }
  panel.querySelectorAll('.h3-beads button').forEach(b => b.classList.toggle('st-repere', b.dataset.aller === s.date));
};

/* ---------- Glisser-déposer dans la Grille ----------
   En mode encodage et sans pinceau : prendre un cours dans une case et le lâcher sur une autre case.
   Le déplacement passe par le moteur installé le 05/11 (proposerPlan → verifierPlan → appliquerPlan) :
   durée conservée, conflits profs/locaux/absences, confirmation, journal, sauvegarde, annulation possible.
   Un simple clic ouvre toujours la fiche de la séance. */
const GD = {actif: null, fantome: null, cible: null, cache: new Map(), anim: 0, pointeur: null};
const gdGrille = () => etat.page === 'entite' && etat.vue === 'grille' && etat.admin && etat.encodage && !PUBLIC;
const gdDebut = (s, k) => { const [, ci] = k.split('|'), [, c0] = GD.actif.k.split('|'); return +ci === +c0 ? s.debut : GR.cols[+ci]?.debut; };
const gdPasse = j => j < AUJOURDHUI && !GR.passe;
function gdVerdict(k){
  if (GD.cache.has(k)) return GD.cache.get(k);
  const s = GD.actif.s, [j] = k.split('|'), debut = gdDebut(s, k);
  let r;
  if (k === GD.actif.k) r = 'meme';
  else if (gdPasse(j) || !debut) r = 'non';
  else r = verifierPlan(candidatsPlan([s], s.id, j, debut)).length ? 'non' : 'oui';
  GD.cache.set(k, r); return r;
}
function gdMarquer(td){
  if (GD.cible === td) return;
  GD.cible?.classList.remove('st-gd-oui', 'st-gd-non');
  GD.cible = td;
  if (td && td.dataset.gr !== GD.actif.k) td.classList.add(gdVerdict(td.dataset.gr) === 'oui' ? 'st-gd-oui' : 'st-gd-non');
}
function gdFin(){
  GD.cible?.classList.remove('st-gd-oui', 'st-gd-non'); GD.fantome?.remove();
  document.querySelector('.st-gd-source')?.classList.remove('st-gd-source');
  document.documentElement.classList.remove('st-gd-en-cours');
  cancelAnimationFrame(GD.anim);
  Object.assign(GD, {actif: null, fantome: null, cible: null, anim: 0, pointeur: null}); GD.cache.clear();
}
function gdDefiler(){   // la grille défile quand on approche du bord haut ou bas
  if (!GD.actif?.lance || !GD.pointeur) return;
  const cadre = document.querySelector('[data-gr-cadre]');
  if (cadre) {
    const r = cadre.getBoundingClientRect(), y = GD.pointeur.y, haut = r.top + 34, bas = Math.min(r.bottom, innerHeight);
    const v = y < haut + 40 ? -Math.min(16, (haut + 40 - y) / 3) : y > bas - 40 ? Math.min(16, (y - bas + 40) / 3) : 0;
    if (v) { cadre.scrollTop += v; gdMarquer(document.elementFromPoint(GD.pointeur.x, GD.pointeur.y)?.closest('td.gr-c[data-gr]') || null); }
  }
  GD.anim = requestAnimationFrame(gdDefiler);
}
const gdVue = () => etat.page === 'entite' && etat.vue === 'grille' && etat.admin && !PUBLIC;   // clic ou glisser, encodage ou non
window.addEventListener('mousedown', e => {
  if (!gdVue() || GR.brush || e.button !== 0 || e.shiftKey) return;
  const td = e.target.closest('td.gr-c.gr-plein[data-gr]'); if (!td) return;
  const s = infoCase(td.dataset.gr).ici[0]; if (!s) return;
  e.preventDefault(); e.stopImmediatePropagation();   // le moteur ouvrirait la fiche dès l'appui : on attend de savoir si c'est un clic ou un glisser
  GD.actif = {s, k: td.dataset.gr, td, x: e.clientX, y: e.clientY, lance: false};
}, true);
window.addEventListener('mousemove', e => {
  if (!GD.actif) return;
  GD.pointeur = {x: e.clientX, y: e.clientY};
  if (!GD.actif.lance) {
    if (Math.hypot(e.clientX - GD.actif.x, e.clientY - GD.actif.y) < 6) return;
    const s = GD.actif.s;
    if (!etat.encodage) { toast('Passez en mode encodage pour déplacer un cours.'); gdFin(); return; }
    if (gdPasse(s.date)) { toast('Séance passée. Cochez « Modifier aussi les dates passées » pour la déplacer.'); gdFin(); return; }
    GD.actif.lance = true;
    GD.actif.td.classList.add('st-gd-source');
    document.documentElement.classList.add('st-gd-en-cours');
    GD.fantome = document.createElement('div'); GD.fantome.className = 'st-gd-fantome';
    GD.fantome.innerHTML = `<b>${esc(GD.actif.td.textContent.trim() || nomCours(s))}</b><small>${esc(date(s.date))} · ${plage(s)}</small>`;
    document.body.append(GD.fantome);
    GD.anim = requestAnimationFrame(gdDefiler);
  }
  GD.fantome.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 12}px)`;
  gdMarquer(document.elementFromPoint(e.clientX, e.clientY)?.closest('td.gr-c[data-gr]') || null);
}, true);
window.addEventListener('mouseup', e => {
  if (!GD.actif) return;
  const {s, k, lance} = GD.actif, cible = GD.cible, debut = cible ? gdDebut(s, cible.dataset.gr) : null;
  e.preventDefault(); e.stopImmediatePropagation();
  gdFin();
  if (!lance) return s.ue ? ouvrirFicheCours(s.ue, s.sections[0], s.id) : ouvrirSeance(s.id);   // simple clic
  if (!cible || cible.dataset.gr === k) return;
  const [j] = cible.dataset.gr.split('|');
  if (gdPasse(j)) return toast('Date passée. Cochez « Modifier aussi les dates passées » pour déposer ici.');
  PLAN.selection = new Set([s.id]); PLAN.ancre = s.id;
  proposerPlan(j, debut);   // fenêtre de confirmation existante : avant → après, conflits, Confirmer le déplacement
}, true);
window.addEventListener('keydown', e => { if (e.key === 'Escape' && GD.actif) { e.stopImmediatePropagation(); gdFin(); } }, true);
window.addEventListener('blur', () => { if (GD.actif) gdFin(); });

// « Annuler le déplacement » et l'aide du glisser-déposer au-dessus de la Grille
const stEntite3 = PAGES.entite;
PAGES.entite = function(){
  let h = stEntite3();
  if (etat.vue !== 'grille' || !etat.encodage || !h.includes('<section class="st-grille">')) return h;
  const annuler = PLAN.dernier && PLAN.dernier.version === ENR.version ? '<button class="ix-pill" data-plan-annuler>↶ Annuler le déplacement</button>' : '';
  return h.replace('<section class="st-grille">', `<section class="st-grille"><div class="st-gd-aide"><span>Pour déplacer un cours : le prendre dans sa case et le lâcher sur une autre (sans pinceau choisi). Vert = libre, rouge = conflit.</span>${annuler}</div>`);
};

// Un cran de molette vers le bas replie l'en-tête d'un coup (aussi au-dessus de la Grille, qui a son propre défilement) ;
// vers le haut, une fois revenu au niveau de la bande, il redéploie le grand en-tête.
// position où la bande se colle : mesurée tant qu'elle n'est pas collée, mémorisée ensuite
const stPointRepli = () => { const t = document.querySelector('.st-onglets'); if (!t) return null; const top = t.getBoundingClientRect().top; if (top > stBarre() + 2 || !ST.point) ST.point = Math.max(0, Math.ceil(top + window.scrollY - stBarre())); return ST.point; };
const stDouxDefilement = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
window.addEventListener('wheel', e => {
  if (etat.page !== 'entite' || innerWidth <= 700 || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
  if (document.querySelector('#voile.vu') || (typeof ixMenuOpened !== 'undefined' && ixMenuOpened)) return;
  const point = stPointRepli(); if (!point) return;
  const y = window.scrollY;
  if (document.documentElement.scrollHeight - innerHeight < point - 2) return;   // page trop courte : tout est déjà visible
  if (e.deltaY > 0 && y < point - 2) { e.preventDefault(); window.scrollTo({top: point, behavior: stDouxDefilement()}); return; }
  if (e.deltaY < 0 && y > 0 && y <= point + 2) {
    if (e.target.closest && e.target.closest('.gr-cadre')) return;   // dans la Grille, la molette fait défiler la Grille ; on redéploie depuis le reste de la page
    e.preventDefault(); window.scrollTo({top: 0, behavior: stDouxDefilement()});
  }
}, {passive: false, capture: true});

/* ---------- Toute l'année : légende des cours, collée en bas de l'écran ---------- */
function stLegendeAnnee(type, id){
  const l = D.seances.filter(filtreDe(type, id)).filter(s => s.type !== 'stage');
  const vus = new Map();
  for (const s of l) {
    const cle = type === 'section' ? (s.ue || nomCours(s)) : (s.ue || nomCours(s)) + '|' + s.sections[0];
    if (vus.has(cle)) continue;
    vus.set(cle, {code: codeCours(s) || '', nom: nomCours(s), couleur: type === 'section' ? v4Color(s.ue) : sec(s.sections[0]).bord, section: type === 'section' ? '' : sec(s.sections[0]).court});
  }
  const items = [...vus.values()].sort((a, b) => (a.code || a.nom).localeCompare(b.code || b.nom, 'fr'));
  if (!items.length) return '';
  const stage = l.length !== D.seances.filter(filtreDe(type, id)).length;
  return `<aside class="st-legende" aria-label="Légende des cours"><b>Cours</b>${items.map(i => `<span class="st-leg"><i style="background:${i.couleur}"></i><code>${esc(i.code)}</code>${esc(i.nom)}${i.section ? ` <small>· ${esc(i.section)}</small>` : ''}</span>`).join('')}${stage ? '<span class="st-leg"><i class="st-leg-stage"></i>Stage</span>' : ''}</aside>`;
}
const stEntite4 = PAGES.entite;
PAGES.entite = function(){
  const h = stEntite4();
  return etat.vue === 'annee' && h.includes('class="v4-year"') ? h + stLegendeAnnee(etat.type, etat.id) : h;
};

/* ---------- Locaux : nouvelle présentation (même calcul que le moteur) ----------
   Occupé = séances avec local et bloquantes (bloque) ; un cours annulé est affiché hachuré et compte comme libre. */
const ST_LOC = {mode: 'tout', equip: new Set()};
const ST_EQUIP = [['TBI', /TBI/i], ['TV', /\bTV\b/i], ['Tableau blanc', /tableau blanc/i]];
const stLocauxMoteur = PAGES.locaux;
PAGES.locaux = function(){
  const conf = conflits(), jours = [0, 1, 2, 3, 4].map(i => plus(etat.semaine, i)), M = ['Matin', 'Après-midi', 'Soir'];
  const toutes = jours.flatMap(j => (PAR_DATE[j] || []).filter(s => s.local && s.type !== 'stage'));
  const sem = toutes.filter(bloque);
  const occupe = new Set(sem.map(s => s.local + s.date + momentDe(s)));
  const ouvres = jours.filter(j => !conge(j)).length, total = D.locaux.length * ouvres * 3;
  const admin = etat.admin && !PUBLIC;
  const occLocal = L => jours.filter(j => !conge(j)).reduce((n, j) => n + [0, 1, 2].filter(k => occupe.has(L.id + j + k)).length, 0);
  const locaux = D.locaux.filter(L => [...ST_LOC.equip].every(e => ST_EQUIP.find(x => x[0] === e)[1].test(L.info || '')))
    .filter(L => ST_LOC.mode !== 'occupes' || occLocal(L) > 0);
  const pill = (attr, val, actif, label) => `<button class="ix-pill${actif ? ' active' : ''}" ${attr}="${val}" aria-pressed="${actif}">${label}</button>`;
  let h = `<section class="st-loc"><header class="st-loc-tete"><div><h1>Locaux</h1><p>Semaine ${v4WeekNo(etat.semaine)} · ${total - occupe.size} demi-journées libres sur ${total}</p></div>
    <div class="st-loc-actions pas-imprime"><button class="ix-pill" data-menu="fiches-locaux">Fiches des locaux</button><button class="ix-pill st-noir" data-imprimer>Imprimer cette vue</button></div></header>
    <div class="st-loc-filtres pas-imprime"><div role="group" aria-label="Afficher">${pill('data-st-loc-mode', 'tout', ST_LOC.mode === 'tout', 'Tout')}${pill('data-st-loc-mode', 'libres', ST_LOC.mode === 'libres', 'Libres seulement')}${pill('data-st-loc-mode', 'occupes', ST_LOC.mode === 'occupes', 'Occupés')}</div>
    <div role="group" aria-label="Équipement"><span>Équipement :</span>${ST_EQUIP.map(([e]) => pill('data-st-loc-equip', e, ST_LOC.equip.has(e), e)).join('')}</div></div>
    <div class="st-loc-cadre${ST_LOC.mode === 'libres' ? ' st-libres' : ''}"><table class="st-loc-table"><thead><tr><th rowspan="2" class="st-loc-col">Local</th>${jours.map(j => `<th colspan="3" class="st-jour${j === AUJOURDHUI ? ' st-auj' : ''}">${Maj(JOURS[js(j)])} <span class="st-date">${+j.slice(8)}</span></th>`).join('')}</tr>
    <tr>${jours.map(j => M.map((m, k) => `<th class="st-moment${k ? '' : ' st-j1'}${j === AUJOURDHUI ? ' st-auj' : ''}">${m}</th>`).join('')).join('')}</tr></thead><tbody>`;
  for (const L of locaux) {
    const n = occLocal(L), max = ouvres * 3;
    const tete = `<th class="st-loc-col" scope="row"><button class="st-loc-nom" data-nav="local|${esc(L.id)}">${esc(L.id)}</button><small>${esc([L.info, L.cap ? L.cap + ' pl.' : ''].filter(Boolean).join(' · '))}</small><span class="st-jauge" title="${n} demi-journées occupées sur ${max}"><i style="width:${max ? Math.round(n / max * 100) : 0}%"></i></span><code>${n} / ${max}</code></th>`;
    if (!n && !toutes.some(s => s.local === L.id)) { h += `<tr class="st-loc-vide">${tete}<td colspan="15" class="st-j1"><span class="st-libre-tout">libre toute la semaine</span></td></tr>`; continue; }
    h += `<tr>${tete}`;
    jours.forEach(j => {
      const cg = conge(j);
      [0, 1, 2].forEach(k => {
        const cls = [k ? '' : 'st-j1', j === AUJOURDHUI ? 'st-auj' : ''].filter(Boolean).join(' ');
        if (cg) { h += `<td class="st-conge ${cls}">${k === 1 ? esc(cg.label) : ''}</td>`; return; }
        const ici = toutes.filter(s => s.local === L.id && s.date === j && momentDe(s) === k);
        const actifs = ici.filter(bloque), annules = ici.filter(s => !bloque(s));
        const grp = {}; actifs.forEach(s => (grp[s.sections.join('+')] ||= []).push(s));
        const blocs = Object.values(grp).map(l => {
          const s = l[0], st = l.map(ixStatut).find(Boolean), profs = [...new Set(l.map(profsTexte).filter(Boolean))].join(', ');
          return `<button class="st-occ${!etat.public && l.some(x => conf.ids.has(x.id)) ? ' st-conflit' : ''}" style="--c:${sec(s.sections[0]).bord}" data-st-cours="${esc(s.ue || '')}|${esc(s.sections[0])}|${s.id}" title="${esc([...new Set(l.map(x => (codeCours(x) ? codeCours(x) + ' ' : '') + nomCours(x)))].join(', ') + ' · ' + plage(s))}">${st ? `<em>${esc(st.label)}</em>` : ''}<code>${esc([...new Set(l.map(x => codeCours(x) || ''))].filter(Boolean).join(', ') || '-')}</code><b>${esc(s.sections.map(x => sec(x).court).join(' + '))}</b>${ixPublic() ? '' : `<span>${esc(profs || 'prof à désigner')}</span>`}</button>`;
        }).concat(annules.map(s => `<button class="st-occ st-annule" style="--c:${sec(s.sections[0]).bord}" data-st-cours="${esc(s.ue || '')}|${esc(s.sections[0])}|${s.id}" title="${esc(nomCours(s) + ' · annulé')}"><em>${esc(ixStatut(s)?.label || 'Annulé')}</em><code>${esc(codeCours(s) || '-')}</code><b>${esc(s.sections.map(x => sec(x).court).join(' + '))}</b></button>`));
        const libre = !actifs.length;
        h += `<td class="${cls}${libre ? ' st-case-libre' : ' st-case-occ'}${admin && Object.keys(grp).length > 1 ? ' st-double' : ''}">${blocs.join('')}${libre && ST_LOC.mode === 'libres' ? '<span class="st-libre">libre</span>' : ''}</td>`;
      });
    });
    h += '</tr>';
  }
  if (!locaux.length) h += `<tr><td colspan="16" class="st-loc-aucun">Aucun local ne correspond à ces filtres.</td></tr>`;
  h += `</tbody></table></div>`;
  // téléphone : présentation du moteur (un jour à la fois), inchangée pour l'instant
  const moteur = stLocauxMoteur(), i = moteur.indexOf('</table></div>');
  const mobile = i >= 0 ? moteur.slice(i + '</table></div>'.length).replace(/<p class="aide pas-imprime">[\s\S]*?<\/p>$/, '') : '';
  return h + `<div class="st-loc-mobile">${mobile}</div><p class="st-loc-aide pas-imprime">Clic sur un local : son horaire. Clic sur un cours : sa fiche. Les stages (à l’extérieur) ne sont pas comptés ; un cours annulé compte comme libre.</p></section>`;
};
window.addEventListener('click', e => {
  const m = e.target.closest('[data-st-loc-mode]'), q = e.target.closest('[data-st-loc-equip]'), c = e.target.closest('[data-st-cours]');
  if (m) { e.preventDefault(); e.stopImmediatePropagation(); ST_LOC.mode = m.dataset.stLocMode; return rendre(); }
  if (q) { e.preventDefault(); e.stopImmediatePropagation(); const v = q.dataset.stLocEquip; ST_LOC.equip.has(v) ? ST_LOC.equip.delete(v) : ST_LOC.equip.add(v); return rendre(); }
  if (c) { e.preventDefault(); e.stopImmediatePropagation(); const [u, s, id] = c.dataset.stCours.split('|'); return u ? ouvrirFicheCours(u, s, id) : ouvrirSeance(id); }
}, true);

rendre();
