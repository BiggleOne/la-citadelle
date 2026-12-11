// Tests de la stabilisation du 19/11/2026 (fenêtres, absences, liste déroulante, Grille, À prévenir).
// 1) copier T: (Prive, Public avec donnees.js et etudiants.js) dans un dossier d'essai, jamais travailler sur T: ;
// 2) node _tests/copier-preview-stabilisation.cjs output/preview-index-frise/index.html <dossier d'essai> ;
// 3) node _tests/index-frise-stabilisation.cjs <dossier d'essai>
const path = require('path'), fs = require('fs'), {pathToFileURL} = require('url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.codex/tools/playwright-audit/node_modules/playwright'));
const PREPA = `(async () => {
  const fx = n => { const fichiers = {}; const fichier = k => fichiers[k] ||= {contenu:'', t:1, kind:'file', name:k, async getFile(){ const f=this; return {lastModified:f.t, text: async()=>f.contenu}; }, async createWritable(){ const f=this; let b=''; return {async write(s){b=s;}, async close(){f.contenu=b; f.t++;}}; }};
    const d = {name:n, kind:'directory', fichiers, async getFileHandle(k){ return fichier(k); }, async getDirectoryHandle(k){ return fx(k); }, async isSameEntry(o){ return o===d; }, async *entries(){}}; return d; };
  const prive = fx('prive'), pub = fx('public'); const fh = await prive.getFileHandle('donnees.js'); fh.contenu = 'window.DONNEES = ' + JSON.stringify(D) + ';';
  Object.assign(ENR, {dossier:prive, fichier:fh, derniere:fh.t, public:pub, etat:'ok', erreur:'', bloque:false, version:0, ecrite:0, chaine:Promise.resolve(true), pubEtat:'aucune', sauvegardeA:0});
  etat.admin = true; etat.encodage = true; rendre(); })()`;
const base = process.argv[2]; if (!base) throw new Error('Dossier d’essai requis (copie de T:)');
const N = path.join(base, 'Prive/_previews/Index-frise/stab.html'), P = path.join(base, 'Public/_previews/Index-frise/stab.html'), PR = path.join(base, 'Public/_previews/Index-frise/profs-stab.html');
let ok = 0, ko = 0;
const v = (n, c, d = '') => { c ? ok++ : ko++; console.log((c ? '  OK     ' : '  ÉCHEC  ') + n + (d && !c ? ' : ' + d : '')); };

(async () => {
  const b = await chromium.launch({channel: 'msedge', headless: true});
  const ouvrirPage = async (f, role, w = 1366, h = 768) => {
    const ctx = await b.newContext({viewport: {width: w, height: h}, hasTouch: w < 800, isMobile: w < 500, timezoneId: 'Europe/Brussels'});
    // heure figée sur le jeu d'essai (output/essai-T, données du 19/11/2026), comme captures-pixel.cjs :
    // sinon les contrôles « aujourd'hui » échouent dès que ses absences sont passées (constaté le 01/12/2026)
    await ctx.clock.setFixedTime(new Date('2026-11-19T10:30:00+01:00'));
    await ctx.addInitScript(r => { try { if (r !== 'public') sessionStorage.setItem('horaires-index-frise-admin', '1'); } catch(e){} window.print = () => {}; }, role);
    const p = await ctx.newPage(); p.err = []; p.on('pageerror', e => p.err.push(e.message)); p.on('dialog', d => d.dismiss());
    await p.goto(pathToFileURL(f).href); await p.waitForTimeout(700);
    if (role === 'encodage') { await p.evaluate(PREPA); await p.waitForTimeout(200); }
    return p;
  };
  const xCliquable = () => { const x = document.querySelector('#fenetre .fermer, #fenetre [data-fermer]'); if (!x) return false; const r = x.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === x || x.contains(t)); };

  console.log('1. Fenêtres au-dessus de la barre du haut');
  for (const [w, h] of [[360, 740], [390, 844], [1366, 768], [1920, 1080]]) {
    const p = await ouvrirPage(PR, 'public', w, h);
    await p.evaluate(() => { const S = D.sections[0].id; const se = D.seances.find(s => s.ue && s.sections.includes(S) && s.date >= AUJOURDHUI); Object.assign(etat, {page:'entite', type:'section', id:S, vue:'semaine'}); rendre(); ouvrirFicheCours(se.ue, S); });
    await p.waitForTimeout(700);
    const vis = await p.evaluate(xCliquable);
    v(`fiche cours ${w} px : le × est visible et cliquable`, vis);
    if (vis) { await p.locator('#fenetre .fermer, #fenetre [data-fermer]').first().click(); await p.waitForTimeout(300); v(`fiche cours ${w} px : toucher × ferme la fiche`, await p.evaluate(() => !document.querySelector('#voile').classList.contains('vu'))); }
    await p.context().close();
  }
  for (const [w, h] of [[390, 844], [1366, 768]]) {
    const p = await ouvrirPage(N, 'encodage', w, h);
    await p.evaluate(() => { etat.page = 'accueil'; rendre(); ouvrirAbsence(); }); await p.waitForTimeout(500);
    v(`fenêtre absence ${w} px : × visible`, await p.evaluate(xCliquable));
    v(`fenêtre absence ${w} px : champs Remplaçant et Remarque en pleine largeur`, await p.evaluate(() => { const a = document.querySelector('#aRemp').getBoundingClientRect().width, n = document.querySelector('#aNote').getBoundingClientRect().width, s = document.querySelector('#fenetre select').getBoundingClientRect().width; return a > s * 0.9 && n > s * 0.9; }));
    await p.evaluate(() => { fermer(); Object.assign(etat, {page:'entite', type:'section', id:D.sections[0].id, vue:'semaine'}); rendre(); const se = D.seances.find(s => s.sections.includes(etat.id)); ouvrirSeance(se.id); }); await p.waitForTimeout(500);
    v(`fenêtre séance ${w} px : × visible`, await p.evaluate(xCliquable));
    v(`aucune erreur JS (${w} px)`, p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }

  console.log('2. Absences générales');
  {
    const p = await ouvrirPage(N, 'encodage');
    const r = await p.evaluate(() => { etat.page = 'accueil'; rendre(); const vis = s => [...document.querySelectorAll(s)].filter(e => e.getBoundingClientRect().width > 0).length; return {ajout: vis('[data-abs-ajout]'), modif: vis('[data-abs-modif]'), suppr: vis('[data-abs-suppr]'), abs: (() => { const d = stProchainJour(), c = (a, j) => a.du <= j && j <= a.au; return D.absences.filter(a => c(a, AUJOURDHUI) || c(a, d)).length; })()}; });
    v('encodage : « + Noter une absence » visible', r.ajout === 1, JSON.stringify(r));
    v('encodage : ✎ Modifier et × Retirer sur chaque absence d’aujourd’hui et du prochain jour', r.abs > 0 && r.modif === r.abs && r.suppr === r.abs, JSON.stringify(r));
    await p.locator('[data-abs-ajout]').click(); await p.waitForTimeout(300);
    v('« + Noter une absence » ouvre la fenêtre', await p.evaluate(() => /absence/i.test(document.querySelector('#fenetre h2')?.textContent || '')));
    await p.evaluate(() => fermer());
    const id = await p.evaluate(() => document.querySelector('[data-abs-modif]').dataset.absModif);
    await p.locator('[data-abs-modif]').first().click(); await p.waitForTimeout(300);
    v('✎ ouvre l’absence existante', await p.evaluate(id => { const a = D.absences.find(x => x.id === id); const f = document.querySelector('#fenetre'); return document.querySelector('#voile').classList.contains('vu') && ([...f.querySelectorAll('select,input')].some(e => e.value === a.prof) || f.textContent.includes(a.prof)); }, id));
    await p.evaluate(() => fermer());
    const n0 = await p.evaluate(() => D.absences.length);
    await p.locator('[data-abs-suppr]').first().click(); await p.waitForTimeout(500);
    const r2 = await p.evaluate(() => ({n: D.absences.length, j: JSON.stringify((D.journal || [])[0] || {})}));
    v('× retire l’absence et le note au journal', r2.n === n0 - 1 && /Absence retir/.test(r2.j), JSON.stringify(r2).slice(0, 200));
    v('aucune erreur JS', p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }
  {
    const p = await ouvrirPage(N, 'admin');
    v('admin hors encodage : boutons d’absence cachés', await p.evaluate(() => { etat.page = 'accueil'; rendre(); return [...document.querySelectorAll('[data-abs-ajout],[data-abs-modif],[data-abs-suppr]')].every(e => e.getBoundingClientRect().width === 0); }));
    await p.context().close();
  }
  {
    const p = await ouvrirPage(P, 'public');
    v('secrétariat : aucun bouton d’absence', await p.evaluate(() => { etat.page = 'accueil'; rendre(); return !document.querySelector('[data-abs-ajout],[data-abs-modif],[data-abs-suppr]'); }));
    const r = await p.evaluate(() => { etat.page = 'accueil'; rendre(); return {prevenu: !!document.querySelector('[data-v4-prevenu],[data-v4-unprevenu]'), note: !!document.querySelector('.v4-note'), txt: (document.querySelector('.v4-notify') || {}).innerText || ''}; });
    v('À prévenir : plus de bouton « Prévenu » ni de message de marquage', !r.prevenu && !r.note);
    console.log('         contenu : ' + r.txt.replace(/\n+/g, ' / ').slice(0, 220));
    v('À prévenir : reste sur la semaine en cours même si on change de semaine', await p.evaluate(() => { const a = v4Pending().length; etat.semaine = plus(etat.semaine, 14); const b = v4Pending().length; etat.semaine = lundi(AUJOURDHUI); return a === b; }));
    v('aucune erreur JS', p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }

  console.log('3. Liste déroulante');
  {
    const p = await ouvrirPage(P, 'public');
    for (const t of ['section', 'prof', 'local']) {
      const r = await p.evaluate(t => { const id = t === 'section' ? D.sections[0].id : t === 'prof' ? profsNoms()[0] : locauxIds()[0]; Object.assign(etat, {page:'entite', type:t, id, vue:'semaine'}); rendre(); const s = document.querySelector('[data-basculer]'); if (!s) return null; s.selectedIndex = 3; s.dispatchEvent(new Event('change', {bubbles:true})); return {voulu: s.options[3].value, obtenu: etat.id, n: s.options.length}; }, t);
      v(`${t} : la liste change de fiche`, r && r.voulu === r.obtenu, JSON.stringify(r));
    }
    await p.context().close();
  }

  console.log('4. Grille');
  {
    const p = await ouvrirPage(N, 'admin');
    const r = await p.evaluate(() => { Object.assign(etat, {page:'entite', type:'section', id:D.sections[0].id, vue:'semaine'}); rendre(); return {tabs: [...document.querySelectorAll('[data-v4-tab]')].map(b => b.dataset.v4Tab), anciens: !!document.querySelector('[data-v4-legacy],[data-add],.h3-business')}; });
    v('section : onglets Semaine, Toute l’année, Parcours, Grille', r.tabs.join() === 'semaine,annee,parcours,grille', r.tabs.join());
    v('plus de « Planifier / déplacer / comparer » ni « + Ajouter des cours »', !r.anciens);
    await p.locator('[data-v4-tab="grille"]').click(); await p.waitForTimeout(400);
    v('onglet Grille : la grille de l’année s’affiche avec ses cours', await p.evaluate(() => etat.vue === 'grille' && !!document.querySelector('.st-grille [data-gr-cadre]') && document.querySelectorAll('[data-gr-brush]').length > 0));
    const prof = await p.evaluate(() => D.seances.find(s => s.sections.includes(D.sections[0].id) && s.profs && s.profs.length).profs[0]);
    await p.evaluate(P => ouvrir('prof', P), prof); await p.waitForTimeout(400);
    v('passage à un prof : la Grille reste ouverte (distribution)', await p.evaluate(() => etat.type === 'prof' && etat.vue === 'grille' && !!document.querySelector('.st-grille [data-gr-cadre]')));
    await p.evaluate(() => { const s = document.querySelector('[data-basculer]'); s.selectedIndex = 2; s.dispatchEvent(new Event('change', {bubbles:true})); }); await p.waitForTimeout(300);
    v('liste déroulante dans la Grille : on reste dans la Grille', await p.evaluate(() => etat.vue === 'grille' && !!document.querySelector('[data-gr-cadre]')));
    await p.locator('[data-v4-tab="semaine"]').click(); await p.waitForTimeout(300);
    v('retour à Semaine en consultation', await p.evaluate(() => etat.vue === 'semaine' && !document.querySelector('[data-gr-cadre]')));
    await p.evaluate(() => { Object.assign(etat, {page:'entite', type:'section', id:D.sections[0].id, vue:'semaine'}); rendre(); ouvrirAjout(); }); await p.waitForTimeout(400);
    v('ancien formulaire d’ajout : remplacé par l’ouverture de la Grille', await p.evaluate(() => !document.querySelector('#voile').classList.contains('vu') && etat.vue === 'grille'));
    await p.evaluate(() => { etat.page = 'accueil'; rendre(); ixToggleTools(true); }); await p.waitForTimeout(300);
    const lib = await p.evaluate(() => (document.querySelector('[data-v4-encode-menu],[data-ix-menu-encode]') || {}).textContent);
    v('menu : bouton « Encoder dans la grille »', /grille/i.test(lib || ''), lib);
    await p.locator('[data-v4-encode-menu],[data-ix-menu-encode]').first().click(); await p.waitForTimeout(400);
    v('menu → ouvre la Grille', await p.evaluate(() => etat.vue === 'grille' && !!document.querySelector('[data-gr-cadre]')));
    v('aucune erreur JS', p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }
  {
    const p = await ouvrirPage(N, 'encodage');
    await p.evaluate(() => { Object.assign(etat, {page:'entite', type:'section', id:D.sections[0].id, vue:'grille'}); rendre(); }); await p.waitForTimeout(400);
    const brosse = await p.evaluate(() => document.querySelector('[data-gr-brush]').dataset.grBrush);
    await p.locator(`[data-gr-brush="${brosse}"]`).click(); await p.waitForTimeout(200);
    const cible = await p.evaluate(() => { const tr = [...document.querySelectorAll('tr[data-gr-jour]')].find(t => !t.classList.contains('gr-passe') && !t.classList.contains('gr-off') && t.dataset.grJour > AUJOURDHUI && [...t.querySelectorAll('td.gr-c')].some(td => !td.textContent.trim())); if (!tr) return null; const td = [...tr.querySelectorAll('td.gr-c')].find(td => !td.textContent.trim()); td.scrollIntoView({block:'center'}); const r = td.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2, jour: tr.dataset.grJour}; });
    const n0 = await p.evaluate(() => D.seances.length);
    if (cible) { await p.mouse.click(cible.x, cible.y); await p.waitForTimeout(700); }
    const r = await p.evaluate(() => ({n: D.seances.length, j: JSON.stringify((D.journal || [])[0] || {}).slice(0, 140)}));
    v('Grille en encodage : poser un cours crée une séance et l’écrit au journal', !!cible && r.n > n0, JSON.stringify({cible, n0, ...r}));
    await p.keyboard.press('Control+z'); await p.waitForTimeout(600);
    v('Ctrl + Z annule le dernier geste', await p.evaluate(n0 => D.seances.length === n0, n0));
    v('aucune erreur JS', p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }
  {
    const p = await ouvrirPage(P, 'public');
    v('secrétariat : pas d’onglet Grille', await p.evaluate(() => { Object.assign(etat, {page:'entite', type:'section', id:D.sections[0].id, vue:'grille'}); rendre(); return !document.querySelector('[data-v4-tab="grille"],[data-gr-cadre]') && etat.vue === 'semaine'; }));
    await p.context().close();
  }
  {
    const p = await ouvrirPage(PR, 'public');
    v('profs : ni Grille ni absences', await p.evaluate(() => { Object.assign(etat, {page:'entite', type:'prof', id:profsNoms()[0], vue:'grille'}); rendre(); return !document.querySelector('[data-v4-tab="grille"],[data-gr-cadre],[data-abs-ajout]'); }));
    v('profs : aucune erreur JS', p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }

  console.log('5. En-tête repliable et semaine à la hauteur de l’écran');
  const cinqJours = () => { const t = document.querySelector('.st-onglets'), j = [...document.querySelectorAll('.ix-frise .ix-day')];
    const bas = Math.max(0, ...j.flatMap(x => [...x.querySelectorAll('.ix-event')].map(e => e.getBoundingClientRect().bottom)));
    return document.documentElement.classList.contains('st-replie') && j.length >= 5 && j[0].getBoundingClientRect().top >= t.getBoundingClientRect().bottom - 1 && bas <= innerHeight; };
  for (const [w, h] of [[1366, 768], [1536, 864], [1920, 1080]]) {
    const p = await ouvrirPage(P, 'public', w, h);
    await p.evaluate(() => { etat.vue = 'semaine'; ouvrir('section', D.sections[0].id); }); await p.waitForTimeout(300);
    v(`${w} px : grand en-tête à l’ouverture`, await p.evaluate(() => !document.documentElement.classList.contains('st-replie') && document.querySelector('.ix-entity-head').getBoundingClientRect().height > 250));
    await p.evaluate(() => { const o = document.querySelector('.st-onglets'); window.scrollTo(0, o.getBoundingClientRect().top + scrollY - document.querySelector('body>header').offsetHeight + 1); }); await p.waitForTimeout(400);
    v(`${w} px : au défilement, bande repliée et tous les cours des 5 jours visibles`, await p.evaluate(cinqJours));
    await p.locator('.st-mini [data-basc]').last().click(); await p.waitForTimeout(600);
    v(`${w} px : › depuis la bande garde la semaine à l’écran`, await p.evaluate(cinqJours));
    v(`aucune erreur JS (${w} px)`, p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }

  console.log('6. Un cran de molette replie, un cran vers le haut redéploie');
  const replie = p => p.evaluate(() => document.documentElement.classList.contains('st-replie'));
  for (const [f, role, vue] of [[P, 'public', 'semaine'], [N, 'admin', 'grille']]) {
    const p = await ouvrirPage(f, role, 1366, 768);
    await p.evaluate(v => { etat.vue = v; ouvrir('section', D.sections[0].id); if (etat.vue !== v) { etat.vue = v; rendre(); } }, vue); await p.waitForTimeout(400);
    await p.mouse.move(560, 600); await p.mouse.wheel(0, 100); await p.waitForTimeout(700);
    v(`${vue} : un cran vers le bas replie l’en-tête`, await replie(p));
    if (vue === 'grille') {
      const g0 = await p.evaluate(() => document.querySelector('.gr-cadre').scrollTop);
      await p.mouse.wheel(0, 100); await p.waitForTimeout(400);
      v('grille : la molette fait ensuite défiler la Grille, la bande reste repliée', await replie(p) && await p.evaluate(g0 => document.querySelector('.gr-cadre').scrollTop !== g0, g0));
      await p.mouse.move(1300, 113);
    }
    await p.mouse.wheel(0, -100); await p.waitForTimeout(700);
    v(`${vue} : un cran vers le haut redéploie le grand en-tête`, !(await replie(p)) && await p.evaluate(() => scrollY === 0));
    v(`aucune erreur JS (${vue})`, p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }

  console.log('7. Clic sur une séance de la Grille : la fiche montre cette séance');
  {
    const p = await ouvrirPage(N, 'encodage', 1366, 768);
    await p.evaluate(() => { etat.vue = 'grille'; ouvrir('section', D.sections[0].id); }); await p.waitForTimeout(500);
    for (const quand of ['passée', 'future']) {
      const c = await p.evaluate(q => { const td = [...document.querySelectorAll('td.gr-plein[data-gr]')].filter(t => { const j = t.dataset.gr.split('|')[0]; return q === 'passée' ? j < AUJOURDHUI : j > plus(AUJOURDHUI, 50); })[0]; td.scrollIntoView({block:'center'}); const r = td.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2, s: infoCase(td.dataset.gr).ici[0]}; }, quand);
      await p.mouse.click(c.x, c.y); await p.waitForTimeout(600);
      const r = await p.evaluate(s => { const f = document.querySelector('#fenetre'), l = f.querySelector('.fs-seance.st-repere'), lr = l && l.getBoundingClientRect(), fr = f.getBoundingClientRect(), t = f.querySelector('.h3-next'); return {titre: t.innerText.includes(Maj(dateLongue(s.date))), ligne: !!l && l.dataset.id == s.id && !l.hidden, enHaut: t.getBoundingClientRect().top >= fr.top, modifier: !!t.querySelector(`[data-modif="${s.id}"]`)}; }, c.s);
      v(`séance ${quand} : la fiche s’ouvre sur cette date, ligne surlignée dans la liste, « Modifier cette séance »`, r.titre && r.ligne && r.enHaut && r.modifier, JSON.stringify(r));
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    }
    v('aucune erreur JS', p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }

  console.log('8. Glisser-déposer dans la Grille (moteur de déplacement du 05/11)');
  {
    const p = await ouvrirPage(N, 'encodage', 1366, 768);
    await p.evaluate(() => { etat.vue = 'grille'; ouvrir('section', D.sections[0].id); }); await p.waitForTimeout(500);
    const glisser = async (a, c) => { await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x + 10, a.y + 10, {steps: 3}); await p.mouse.move(c.x, c.y, {steps: 8}); await p.waitForTimeout(200); };
    const t = await p.evaluate(() => {
      const centre = el => { const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; };
      for (const src of [...document.querySelectorAll('td.gr-c.gr-plein[data-gr]')].filter(x => x.dataset.gr.split('|')[0] > plus(AUJOURDHUI, 20))) {
        const [j, ci] = src.dataset.gr.split('|'); src.scrollIntoView({block: 'center'});
        const v = [...document.querySelectorAll(`td.gr-c[data-gr$="|${ci}"]:not(.gr-plein):not(.gr-verrou)`)].find(x => x.dataset.gr.split('|')[0] > j && !x.closest('tr.gr-off') && Math.abs(x.getBoundingClientRect().top - src.getBoundingClientRect().top) < 250);
        if (v) return {a: centre(src), c: centre(v), id: infoCase(src.dataset.gr).ici[0].id, de: j, vers: v.dataset.gr.split('|')[0]};
      }
      return null; });
    v('une case pleine et une case libre trouvées', !!t);
    if (t) {
      await glisser(t.a, t.c);
      v('pendant le glisser : étiquette du cours et case visée en vert', await p.evaluate(() => !!document.querySelector('.st-gd-fantome') && !!document.querySelector('.st-gd-oui')));
      await p.mouse.up(); await p.waitForTimeout(400);
      v('en lâchant : fenêtre de confirmation sans conflit', await p.evaluate(() => /Aucun conflit/.test(document.querySelector('#planVerification')?.innerText || '') && !document.querySelector('#planConfirmer').disabled));
      await p.locator('#planConfirmer').click(); await p.waitForTimeout(800);
      v('confirmé : séance déplacée et notée au journal', await p.evaluate(t => D.seances.find(s => s.id === t.id).date === t.vers && /^Déplacement/.test((D.journal || [])[0]?.quoi || ''), t));
      await p.locator('.st-gd-aide [data-plan-annuler]').click(); await p.waitForTimeout(400);
      await p.getByRole('button', {name: 'Remettre les séances'}).click(); await p.waitForTimeout(800);
      v('« Annuler le déplacement » remet la séance à sa date', await p.evaluate(t => D.seances.find(s => s.id === t.id).date === t.de, t));
    }
    const t2 = await p.evaluate(() => {
      const centre = el => { const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; };
      const plein = [...document.querySelectorAll('td.gr-c.gr-plein[data-gr]')].filter(x => x.dataset.gr.split('|')[0] > plus(AUJOURDHUI, 20));
      for (const a of plein) { const pa = infoCase(a.dataset.gr).ici[0]; a.scrollIntoView({block: 'center'});
        const c = plein.find(x => x !== a && x.dataset.gr.split('|')[1] === a.dataset.gr.split('|')[1] && Math.abs(x.getBoundingClientRect().top - a.getBoundingClientRect().top) < 200 && infoCase(x.dataset.gr).ici[0].profs.some(q => pa.profs.includes(q)));
        if (c) return {a: centre(a), c: centre(c)}; }
      return null; });
    if (t2) {
      await glisser(t2.a, t2.c);
      v('case occupée par le même prof : en rouge', await p.evaluate(() => !!document.querySelector('.st-gd-non')));
      await p.mouse.up(); await p.waitForTimeout(400);
      v('et « Confirmer le déplacement » grisé', await p.evaluate(() => document.querySelector('#planConfirmer')?.disabled === true));
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    }
    const t3 = await p.evaluate(() => { const td = [...document.querySelectorAll('td.gr-c.gr-plein[data-gr]')].find(x => x.dataset.gr.split('|')[0] > plus(AUJOURDHUI, 20)); td.scrollIntoView({block: 'center'}); const r = td.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; });
    await p.mouse.click(t3.x, t3.y); await p.waitForTimeout(500);
    v('simple clic : la fiche s’ouvre sur la séance', await p.evaluate(() => !!document.querySelector('#fenetre .h3-next.st-seance')));
    await p.keyboard.press('Escape');
    v('aucune erreur JS', p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }
  {
    const p = await ouvrirPage(N, 'admin', 1366, 768);   // admin sans encodage : pas de glisser, le clic ouvre la fiche
    await p.evaluate(() => { etat.vue = 'grille'; ouvrir('section', D.sections[0].id); }); await p.waitForTimeout(500);
    const a = await p.evaluate(() => { const td = [...document.querySelectorAll('td.gr-c.gr-plein[data-gr]')].find(x => x.dataset.gr.split('|')[0] > plus(AUJOURDHUI, 20)); td.scrollIntoView({block: 'center'}); const r = td.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; });
    await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x + 40, a.y + 60, {steps: 5});
    v('hors encodage : aucun glisser-déposer et la fiche ne s’ouvre pas pendant l’appui', await p.evaluate(() => !document.querySelector('.st-gd-fantome') && !document.querySelector('#voile').classList.contains('vu')));
    v('hors encodage : message « Passez en mode encodage »', await p.evaluate(() => /mode encodage/.test(document.querySelector('.toast')?.textContent || '')));
    await p.mouse.up(); await p.waitForTimeout(300);
    await p.mouse.click(a.x, a.y); await p.waitForTimeout(500);
    v('hors encodage : un simple clic ouvre la fiche de la séance', await p.evaluate(() => !!document.querySelector('#fenetre .h3-next.st-seance')));
    await p.context().close();
  }
  console.log('9. Changer le prof sur une période et absence avec remplaçant (depuis la fiche)');
  {
    const p = await ouvrirPage(N, 'encodage', 1366, 768);
    const doubles = await p.evaluate(() => D.seances.filter(s => s.profs.some(x => /\s{2,}/.test(x))).length + D.profs.filter(x => /\s{2,}/.test(x.nom)).length);
    v('noms de profs : plus d’espaces en double après chargement', doubles === 0, doubles + ' restant(s)');
    const s = await p.evaluate(() => { const S = D.sections[0].id; const s = D.seances.find(x => x.ue && x.sections.includes(S) && x.date > plus(AUJOURDHUI, 20) && x.profs.length); etat.vue = 'grille'; ouvrir('section', S); ouvrirFicheCours(s.ue, S, s.id); return s; });
    await p.waitForTimeout(400);
    v('fiche en encodage : « Changer le professeur » et « Absence / remplacement »', await p.evaluate(() => !!document.querySelector('#fenetre [data-prof-cours]') && !!document.querySelector('#fenetre [data-absence-cours]')));
    await p.locator('#fenetre [data-prof-cours]').click(); await p.waitForTimeout(300);
    const r = await p.evaluate(async s => { const set = (id, val) => { const e = document.querySelector('#' + id); e.value = val; e.dispatchEvent(new Event('change', {bubbles: true})); return e.value; };
      const nouveau = profsNoms().find(n => !s.profs.includes(n)); set('pcAncien', s.profs[0]); document.querySelector('#pcPortee [data-portee="entre"]').click(); set('pcNouveau', nouveau); set('pcDu', s.date); set('pcAu', plus(s.date, 14));
      await new Promise(r => setTimeout(r, 150)); return {nouveau, ancien: document.querySelector('#pcAncien').value, info: document.querySelector('#pcInfo').textContent, actif: !document.querySelector('#pcValider').disabled}; }, s);
    v('« Changer le professeur » trouve les séances de la période', r.ancien === s.profs[0] && /^[1-9]/.test(r.info) && r.actif, JSON.stringify(r));
    await p.locator('#pcValider').click(); await p.waitForTimeout(600);
    v('prof changé sur la période et noté au journal', await p.evaluate(([s, nouveau]) => D.seances.find(x => x.id === s.id).profs.includes(nouveau) && /^Professeur modifié/.test((D.journal || [])[0]?.quoi || ''), [s, r.nouveau]));
    await p.evaluate(s => { fermer(); ouvrirFicheCours(s.ue, s.sections[0], s.id); }, s); await p.waitForTimeout(300);
    await p.locator('#fenetre [data-absence-cours]').click(); await p.waitForTimeout(300);
    const a = await p.evaluate(async ([s, titulaire]) => { const set = (id, val) => { const e = document.querySelector('#' + id); e.value = val; e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); };
      set('aProf', titulaire); [...document.querySelectorAll('#fenetre [data-abs-type]')].find(b => /plusieurs/i.test(b.textContent))?.click(); await new Promise(r => setTimeout(r, 100));
      const remp = profsNoms().find(n => n !== titulaire); set('aDu', s.date); set('aAu', plus(s.date, 7)); set('aRemp', remp); return remp; }, [s, r.nouveau]);
    const n0 = await p.evaluate(() => D.absences.length);
    await p.locator('#fenetre .pied .btn:not(.discret)').last().click(); await p.waitForTimeout(600);
    v('absence avec remplaçant sur une période enregistrée', await p.evaluate(([n0, s, remp]) => D.absences.length === n0 + 1 && absSeance(D.seances.find(x => x.id === s.id)).some(x => x.remplacant === remp), [n0, s, a]));
    v('aucune erreur JS', p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }
  console.log('10. Passer en mode encodage avec les boutons visibles (sans raccourci de test)');
  {
    const p = await ouvrirPage(N, 'admin', 1366, 768);
    const enc = () => p.evaluate(() => etat.encodage);
    await p.getByText('Voir un horaire').first().click(); await p.waitForTimeout(300);
    await p.locator('.ix-index-row.section').first().click(); await p.waitForTimeout(400);
    v('Grille hors encodage : bouton « ✎ Passer en mode encodage » visible', await p.locator('.st-grille-info [data-encodage]').isVisible());
    await p.locator('.st-grille-info [data-encodage]').click(); await p.waitForTimeout(800);
    v('ce bouton passe en mode encodage', await enc());
    await p.locator('[data-ix-tools]').click(); await p.waitForTimeout(300);
    await p.locator('.ix-menu-small [data-quitter]').click(); await p.waitForTimeout(500);
    v('menu : « Revenir en consultation » quitte l’encodage et referme le menu', !(await enc()) && !(await p.evaluate(() => ixMenuOpened)));
    await p.locator('[data-ix-tools]').click(); await p.waitForTimeout(300);
    await p.locator('.ix-menu-small [data-encodage]').click(); await p.waitForTimeout(800);
    v('menu : « ✎ Passer en mode encodage »', await enc());
    await p.evaluate(() => { quitterEncodage(); etat.page = 'accueil'; rendre(); }); await p.waitForTimeout(300);
    await p.locator('[data-ix-tools]').click(); await p.waitForTimeout(300);
    await p.locator('[data-v4-encode-menu],[data-ix-menu-encode]').first().click(); await p.waitForTimeout(900);
    v('menu : « Encoder dans la grille » ouvre la Grille en mode encodage', await enc() && await p.evaluate(() => etat.vue === 'grille' && !!document.querySelector('[data-gr-cadre]')));
    v('aucune erreur JS', p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }
  console.log('11. Toute l’année : noms dans les cases, sans légende ; Locaux : nouvelle présentation');
  for (const [w, h] of [[1366, 768], [1920, 1080]]) {
    const p = await ouvrirPage(P, 'public', w, h);
    await p.evaluate(() => { Object.assign(etat, {page: 'entite', type: 'section', id: D.sections[0].id, vue: 'annee'}); rendre(); window.scrollTo(0, 600); }); await p.waitForTimeout(400);
    // vue-annee-jours 03/12/2026 : la légende du bas est retirée, chaque case porte le nom du cours
    v(`${w} px : Toute l’année, nom du cours écrit dans les cases, pas de légende en bas`, await p.evaluate(() => { const c = [...document.querySelectorAll('.yd-cours b')]; return !document.querySelector('.st-legende') && c.length > 0 && c.every(b => b.textContent.trim().length > 0); }));
    await p.evaluate(() => { etat.page = 'locaux'; rendre(); window.scrollTo(0, 0); }); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const occ = [...document.querySelectorAll('.st-loc-cadre .st-occ')]; return {titre: document.querySelector('.st-loc-tete h1')?.textContent, sous: /demi-journées libres sur \d+/.test(document.querySelector('.st-loc-tete p')?.textContent || ''), blocs: occ.length, debordent: occ.filter(o => [...o.children].some(c => c.tagName !== 'EM' && (c.getBoundingClientRect().bottom > o.getBoundingClientRect().bottom + 1 || c.getBoundingClientRect().top < o.getBoundingClientRect().top - 1))).length, page: document.documentElement.scrollWidth - innerWidth, semaineNav: !!document.querySelector('.st-loc [data-aller], .st-loc input[type=date]')}; });
    v(`${w} px : Locaux, titre, sous-titre calculé, blocs lisibles, pas de 2e navigation de semaine`, r.titre === 'Locaux' && r.sous && r.blocs > 0 && r.debordent === 0 && r.page <= 2 && !r.semaineNav, JSON.stringify(r));
    await p.locator('[data-st-loc-mode="libres"]').click(); await p.waitForTimeout(200);
    v(`${w} px : « Libres seulement » colore les cases libres (jour courant compris)`, await p.evaluate(() => [...document.querySelectorAll('.st-libres td.st-case-libre:not(.st-conge)')].every(td => getComputedStyle(td).backgroundColor.includes('oklch'))));
    await p.locator('[data-st-loc-mode="tout"]').click(); await p.locator('[data-st-loc-equip="TBI"]').click(); await p.waitForTimeout(200);
    v(`${w} px : filtre TBI`, await p.evaluate(() => [...document.querySelectorAll('.st-loc-cadre tbody th.st-loc-col small')].every(s => /TBI/i.test(s.textContent))));
    await p.locator('[data-st-loc-equip="TBI"]').click(); await p.waitForTimeout(200);
    await p.locator('.st-occ').first().click(); await p.waitForTimeout(400);
    v(`${w} px : clic sur un cours → fiche de la séance`, await p.evaluate(() => !!document.querySelector('#fenetre .h3-next.st-seance')));
    v(`aucune erreur JS (${w} px)`, p.err.length === 0, p.err.join(' | '));
    await p.context().close();
  }

  console.log('12. Profs absents : aujourd’hui et le prochain jour, avec étiquette');
  for (const [jour, attendu] of [['2026-11-19T10:00:00+01:00', 'Demain'], ['2026-11-20T10:00:00+01:00', 'Lundi 23/11']]) {
    const ctx = await b.newContext({viewport: {width: 1366, height: 768}, timezoneId: 'Europe/Brussels'});
    await ctx.clock.setFixedTime(new Date(jour));
    const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message));
    await p.goto(pathToFileURL(P).href); await p.waitForTimeout(700);
    const r = await p.evaluate(() => {
      const d = stProchainJour(), c = (a, j) => a.du <= j && j <= a.au;
      const sect = [...document.querySelectorAll('.v4-panel')].find(x => /Profs absents/.test(x.textContent));
      const dedans = D.absences.filter(a => c(a, AUJOURDHUI) || c(a, d));
      return {lignes: sect.querySelectorAll('.st-abs').length, attendu: dedans.length, tagsAuj: sect.querySelectorAll('.st-tag-auj').length, auj: D.absences.filter(a => c(a, AUJOURDHUI)).length,
        tagsDem: [...sect.querySelectorAll('.st-tag-dem')].map(t => t.textContent),
        horsPeriode: D.absences.filter(a => !dedans.includes(a) && !dedans.some(b => b.prof === a.prof)).some(a => sect.textContent.includes(a.prof))};
    });
    v(`${jour.slice(0, 10)} : seulement les absents d’aujourd’hui et du prochain jour`, r.lignes === r.attendu && r.tagsAuj === r.auj && !r.horsPeriode, JSON.stringify(r));
    v(`${jour.slice(0, 10)} : étiquette du prochain jour = « ${attendu} »`, r.tagsDem.every(t => t === attendu), r.tagsDem.join(','));
    v('aucune erreur JS', err.length === 0, err.join(' | '));
    await ctx.close();
  }
  console.log('13. Contrastes WCAG AA et textes ≥ 11 px, en clair et en sombre');
  {
    const AXE = fs.readFileSync(path.join(__dirname, 'vendor/axe.min.js'), 'utf8');
    const ECR = [['accueil', `etat.page='accueil'`], ['index', `etat.page='index'`], ['section semaine', `Object.assign(etat,{page:'entite',type:'section',id:D.sections[0].id,vue:'semaine'})`],
      ['section année', `Object.assign(etat,{page:'entite',type:'section',id:D.sections[0].id,vue:'annee'})`], ['Grille', `Object.assign(etat,{page:'entite',type:'section',id:D.sections[0].id,vue:'grille'})`],
      ['locaux', `etat.page='locaux'`], ['attributions', `etat.page='attributions'`], ['données', `etat.page='donnees'`],
      ['fiche cours', `Object.assign(etat,{page:'entite',type:'section',id:D.sections[0].id,vue:'semaine'})`, `(()=>{const S=D.sections[0].id,se=D.seances.find(s=>s.ue&&s.sections.includes(S)&&s.date>=AUJOURDHUI);ouvrirFicheCours(se.ue,S,se.id)})()`]];
    for (const theme of ['clair', 'sombre']) for (const [w, h] of [[1366, 768], [390, 844]]) {
      const ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: w < 500, timezoneId: 'Europe/Brussels'});
      await ctx.addInitScript(t => { try { sessionStorage.setItem('horaires-index-frise-admin', '1'); localStorage.setItem('horaires-index-frise-theme', t); } catch(e){} }, theme);
      const p = await ctx.newPage(); await p.goto(pathToFileURL(N).href); await p.waitForTimeout(700); await p.evaluate(PREPA);
      const fautes = [];
      for (const [nom, nav, ov] of ECR) {
        await p.evaluate(([n, o]) => { try { ixToggleTools(false); } catch(e){} try { fermer(); } catch(e){} eval(n); rendre(); scrollTo(0, 0); if (o) eval(o); }, [nav, ov || '']); await p.waitForTimeout(300);
        if (!(await p.evaluate(() => typeof axe !== 'undefined'))) await p.addScriptTag({content: AXE});
        const r = await p.evaluate(async () => {
          const v = await axe.run(document, {runOnly: ['color-contrast'], resultTypes: ['violations']});
          const petits = [...document.querySelectorAll('body *')].filter(el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== 'hidden' && parseFloat(getComputedStyle(el).fontSize) < 10.95);
          return {contrastes: (v.violations[0]?.nodes || []).map(n => n.target.join(' ')).slice(0, 3), nbContrastes: v.violations[0]?.nodes.length || 0, petits: petits.length, exemple: petits[0] ? petits[0].tagName + '.' + petits[0].className : ''};
        });
        if (r.nbContrastes || r.petits) fautes.push(`${nom} : ${r.nbContrastes} contraste(s) ${r.contrastes.join(', ')} ; ${r.petits} texte(s) < 11 px ${r.exemple}`);
      }
      v(`${theme} ${w} px : 0 contraste insuffisant et 0 texte < 11 px sur ${ECR.length} écrans`, !fautes.length, fautes.join(' | '));
      await ctx.close();
    }
  }
  console.log(`\n${ok} OK, ${ko} échec(s)`);
  await b.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
