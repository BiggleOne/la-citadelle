// Présences : test des écrans dans Edge (Playwright), avec les données fictives (demo.js). Aucun envoi au site.
// Usage (depuis T:\Ecole_IFC\00. IFC Campus) :
//   node "06. Présences\Donnees\tests\presences-ecrans.cjs" [dossier des captures]
// Playwright : %USERPROFILE%\.codex\tools\playwright-audit\node_modules\playwright (variable PLAYWRIGHT pour un autre chemin).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const {chromium} = require(process.env.PLAYWRIGHT || path.join(process.env.USERPROFILE, '.codex', 'tools', 'playwright-audit', 'node_modules', 'playwright'));

const RACINE = path.resolve(__dirname, '..', '..', '..');   // 00. IFC Campus
const SORTIE = path.resolve(process.argv[2] || path.join(__dirname, 'captures'));
fs.mkdirSync(SORTIE, {recursive: true});
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json'};
const serveur = http.createServer((req, res) => {
  const fichier = path.join(RACINE, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!fichier.startsWith(RACINE) || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {'Content-Type': TYPES[path.extname(fichier).toLowerCase()] || 'application/octet-stream'});
  fs.createReadStream(fichier).pipe(res);
});

let echecs = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'ÉCHEC') + ' · ' + m); if (!c) echecs++; };

(async () => {
  await new Promise(r => serveur.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + serveur.address().port + '/';
  const t = base + encodeURI('06. Présences/Présences.html');
  const navigateur = await chromium.launch({channel: 'msedge'});
  const erreurs = [];
  const nouvelle = async (options = {}) => {
    const page = await navigateur.newPage({viewport: {width: 1366, height: 768}, ...options});
    page.on('pageerror', e => erreurs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) erreurs.push(m.text()); });
    page.on('dialog', d => (d.type() === 'beforeunload' && page.quitter ? d.accept() : d.dismiss()));
    return page;
  };

  /* ---------- secrétariat ---------- */
  let p = await nouvelle();
  await p.goto(t + '?demo');
  await p.waitForSelector('#t-ues');
  ok(await p.locator('h1').innerText() === 'Suivi des encodages', 'Le suivi des encodages s’ouvre par défaut.');
  const resume = await p.locator('.resume').innerText();
  ok(/7 listes de présence pas encore encodées, dont 4 en retard/.test(resume), 'Totaux du suivi : ' + resume.replace(/\s+/g, ' '));
  ok((await p.locator('tbody tr').first().innerText()).includes('Base méthodologique 1'), 'L’UE la plus en retard est en tête.');
  ok(await p.locator('text=2 codes de l’horaire').count() === 1, 'Les 2 codes sans groupe GIPS sont signalés.');
  await p.selectOption('select[data-filtre="prof"]', 'PEETERS A.');
  ok(await p.locator('#t-ues + table tbody tr').count() === 1, 'Le filtre Prof ne garde que ses UE.');
  await p.selectOption('select[data-filtre="prof"]', '');
  // Par prof : ses séances non encodées, et le texte pour le prévenir
  const dumont = p.locator('.par-prof details', {hasText: 'DUMONT C.'});
  await dumont.locator('summary').click();
  ok(await dumont.locator('.p-liste li').count() === 3, 'Par prof : les 3 séances non encodées de DUMONT C. sont listées.');
  ok(await dumont.locator('.p-liste .badge--ko').count() === 2, 'Par prof : 2 séances verrouillées signalées.');
  const message = await p.evaluate(() => window.IFCPresencesTexteProf('DUMONT C.'));
  ok(message.includes('Psychopédagogie') && message.includes('Expression orale') && !/ADAM|BENALI|Léa/.test(message), 'Texte à copier pour le prof : séances, sans nom d’étudiant.');
  ok(!(await p.locator('text=e-mail').count()), 'Plus aucune mention d’e-mail.');
  await p.screenshot({path: path.join(SORTIE, '1-suivi.png')});

  await p.click('a[href="#ue/014EAC1A"]');
  await p.waitForSelector('.grille');
  ok((await p.locator('h1').innerText()) === 'Approche conceptuelle 1', 'Liste de l’UE ouverte.');
  const nbCours = await p.locator('.grille th.seance').evaluateAll(l => new Set(l.map(x => x.querySelector('.c-cours').textContent)).size);
  ok(nbCours === 3, 'Les 3 cours de l’UE sont dans le même tableau (' + nbCours + ').');
  ok(await p.locator('.grille td.etat-col').count() === 2, 'Prof absent et Pas de cours occupent toute la colonne.');
  ok(await p.locator('.grille td.hors').count() > 0, 'Cases grisées pour l’étudiant inscrit tard et l’étudiant sorti.');
  ok(await p.locator('.orph').count() === 1, 'La séance déplacée est « à vérifier ».');
  ok(await p.locator('.barre-ue .badge--ko').innerText() === '1 en retard', 'UE : 1 séance en retard.');

  // Clic : vide → P → A → CM ; enregistrement groupé ; annulation.
  const vide = p.locator('.grille button.pc[data-v=""]').first();
  const l = await vide.getAttribute('data-l'), c = await vide.getAttribute('data-c');
  const cellule = p.locator('.grille button.pc[data-l="' + l + '"][data-c="' + c + '"]');
  await cellule.click();
  ok(await cellule.getAttribute('data-v') === 'P', 'Premier clic : présent (barre verticale).');
  await cellule.click(); await cellule.click();
  ok(await cellule.getAttribute('data-v') === 'CM', 'Troisième clic : CM.');
  await p.waitForSelector('#enregistrement[data-etat="ok"]');
  ok(await p.locator('#toast button').innerText() === 'Annuler', 'Enregistré, avec « Annuler » pendant 5 s.');
  ok(await p.evaluate(() => window.IFCPresencesDemo.envoyer('ue', {groupe: '014EAC1A'}).then(t => Object.values(t.marques).some(m => Object.values(m).some(x => x.v === 'CM' && x.le.startsWith('2026-12-07'))))),
    'La case CM est bien arrivée sur le (faux) site.');
  await p.click('#toast button');
  await p.waitForFunction(() => document.querySelector('#toast')?.innerText.includes('annulée'));
  ok(await p.locator('.grille button.pc[data-l="' + l + '"][data-c="' + c + '"]').getAttribute('data-v') === '', 'Annuler remet la case vide.');

  // Clavier
  await p.locator('.grille button.pc').first().focus();
  await p.keyboard.press('a');
  ok(await p.locator('.grille button.pc[data-l="0"][data-c="0"]').getAttribute('data-v') === 'A', 'Touche A : absent, puis ligne suivante.');
  await p.waitForSelector('#enregistrement[data-etat="ok"]');

  // État d’une séance
  await p.locator('.grille th.seance.retard button').first().click();
  await p.waitForSelector('#panneau:not([hidden])');
  await p.screenshot({path: path.join(SORTIE, '2-ue-panneau.png')});
  await p.check('#panneau input[value="prof_absent"]');
  await p.waitForFunction(() => document.querySelectorAll('.grille td.etat-col').length === 3);
  ok(true, 'Séance en retard notée « Prof absent » : la colonne bascule.');
  ok(!(await p.locator('.barre-ue .badge--ko').count()), 'Plus de séance en retard dans l’UE.');
  await p.keyboard.press('Escape');

  // Rattacher la séance déplacée
  const choix = await p.locator('.orph select option').nth(1).getAttribute('value');
  await p.selectOption('.orph select', choix);
  await p.click('.orph button[data-action="rattacher"]');
  await p.waitForFunction(() => !document.querySelector('.orph'));
  ok(true, 'Séance déplacée rattachée : plus rien à vérifier.');

  // Retour au suivi : chiffres relus
  await p.click('a[data-vue="suivi"]');
  await p.waitForSelector('#t-ues');
  ok(/dont 3 en retard/.test(await p.locator('.resume').innerText()), 'Le suivi relu tient compte des corrections (3 en retard).');

  // Correspondances
  await p.click('a[data-vue="correspondances"]');
  await p.waitForSelector('select[data-corr]');
  await p.selectOption('select[data-corr="A A LA R"]', '-');
  await p.click('button[data-action="enregistrer-corr"]');
  await p.waitForSelector('button[data-action="oublier-corr"]');
  ok(await p.locator('select[data-corr]').count() === 1 && (await p.locator('#nb-corr').innerText()) === '(1)', 'Correspondance enregistrée : 1 code reste à régler.');

  // Résumé pour le portail : chiffres seulement
  const portail = await p.evaluate(() => localStorage.getItem('ifc-presences-resume'));
  const cles = portail ? Object.keys(JSON.parse(portail)).sort().join(',') : '';
  ok(cles === 'codes,demo,le,manquantes,retard,verifier', 'Résumé pour le portail : des chiffres seulement (' + portail + ').');

  // Impression : PDF A4 paysage (nouvelle page : données fictives de départ)
  await p.close();
  p = await nouvelle();
  await p.goto(t + '?demo#ue/014EAC1A');
  await p.waitForSelector('.grille');
  await p.evaluate(() => window.IFCPresencesImpression());
  const feuilles = await p.locator('#impression .feuille').count();
  ok(feuilles >= 2, 'L’UE longue passe sur ' + feuilles + ' feuilles.');
  ok(await p.locator('#impression .feuille').first().locator('.i-tot').count() === 0, 'Les totaux ne sont que sur la dernière feuille.');
  ok(await p.locator('#impression .i-etat').count() === 2, '« Prof absent » et « Pas de cours » imprimés en travers.');
  await p.emulateMedia({media: 'print'});
  await p.pdf({path: path.join(SORTIE, '3-impression.pdf'), preferCSSPageSize: true, printBackground: true});
  const debord = await p.evaluate(() => [...document.querySelectorAll('#impression .i-grille')].map(t => t.getBoundingClientRect().width));
  ok(debord.every(w => w <= 277 * 96 / 25.4 + 1), 'Chaque tableau tient dans la largeur A4 paysage (' + debord.map(Math.round).join(', ') + ' px, max 1047).');
  await p.emulateMedia({media: 'screen'});

  const ap = await nouvelle({viewport: {width: 1300, height: 900}});
  await ap.goto(t + '?demo&apercu#ue/014EAC1A');
  await ap.waitForSelector('#impression .feuille');
  await ap.screenshot({path: path.join(SORTIE, '4-apercu.png'), fullPage: true});

  // Sans clé : la page envoie vers les réglages
  const sansCle = await nouvelle();
  await sansCle.goto(t);
  await sansCle.waitForSelector('#form-reglages');
  ok(sansCle.url().endsWith('#reglages'), 'Sans clé Direction : la page ouvre les Réglages.');

  /* ---------- prof ---------- */
  const prof = base + encodeURI('06. Présences/Donnees/maquettes/prof.html');
  const pr = await nouvelle({viewport: {width: 1366, height: 640}});
  await pr.goto(prof + '#accueil');
  await pr.waitForSelector('.rappels');
  ok(await pr.locator('.rappels .a-traiter:not(.a-traiter--jour)').count() === 3, 'Accueil du prof : 3 listes à encoder (dont 2 verrouillées).');
  ok(await pr.locator('.rappels .a-traiter--jour a:has-text("Faire l’appel")').count() === 1, 'Accueil du prof : le cours du jour, avec « Faire l’appel ».');
  ok(await pr.locator('.rappels .a-traiter:not(.a-traiter--jour) a[data-encoder]').count() === 1, 'Un seul bouton Encoder : les séances verrouillées renvoient au secrétariat.');
  ok((await pr.locator('.cote-nav .compteur').innerText()) === '3', 'Compteur rouge sur Présences : 3.');
  await pr.screenshot({path: path.join(SORTIE, '5-prof-accueil.png')});
  const recu = await pr.evaluate(() => window.IFCPresencesDemo.prof('DUMONT C.', 'presences/ue', {groupe: '014EAC1A'}));
  ok(recu.seances.length > 0 && recu.seances.every(s => s.profs.includes('DUMONT C.')) && recu.cours.length === 1
    && Object.keys(recu.marques).every(c => c.startsWith('Educ 1A#2|')), 'Le prof ne reçoit que ses séances, pas celles des collègues.');
  await pr.locator('.rappels .a-traiter:not(.a-traiter--jour) a[data-encoder]').first().click();
  await pr.waitForSelector('#presences-app [data-eleve]');
  await pr.screenshot({path: path.join(SORTIE, '6-prof-encodage.png')});
  const tous = pr.locator('#presences-app button:has-text("Tous présents")');
  ok(await tous.count() === 1, 'Bouton « Tous présents ».');
  await tous.click();
  await pr.locator('#presences-app button:has-text("Enregistrer")').click();
  await pr.waitForFunction(() => document.querySelector('.cote-nav .compteur')?.textContent === '2');
  ok(true, 'Après enregistrement, le compteur passe à 2.');
  await pr.goto(prof + '#presences');
  await pr.waitForSelector('#presences-app');
  await pr.waitForTimeout(400);
  await pr.screenshot({path: path.join(SORTIE, '7-prof-liste.png')});

  /* ---------- téléphone : l’appel en classe ---------- */
  const tel = await nouvelle({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
  await tel.goto(prof + '#accueil');
  await tel.waitForSelector('.rappels');
  const faire = tel.locator('.rappels .a-traiter--jour a:has-text("Faire l’appel")');
  ok((await faire.boundingBox()).width >= 330 && (await faire.boundingBox()).height >= 48, 'Téléphone, accueil : « Faire l’appel » pleine largeur, 48 px de haut.');
  await tel.screenshot({path: path.join(SORTIE, '8-telephone-accueil.png')});
  await faire.tap();
  await tel.waitForSelector('#presences-app [data-eleve]');
  ok(await tel.evaluate(() => document.querySelector('#ecran-appli').hasAttribute('data-appel') && getComputedStyle(document.querySelector('.onglets')).display === 'none'),
    'Téléphone : l’appel s’ouvre en plein écran, sans la barre d’onglets.');
  ok(!(await tel.locator('.p-seances').isVisible()) && await tel.locator('.p-retour').isVisible(), 'Téléphone : un seul écran à la fois, avec « ‹ Mes séances ».');
  const ligne = await tel.locator('#presences-app [data-eleve]').first().boundingBox();
  const bouton = await tel.locator('#presences-app [data-eleve] button[data-valeur="A"]').first().boundingBox();
  ok(ligne.height <= 72 && bouton.height >= 48 && bouton.x + bouton.width <= 390, 'Téléphone : une ligne par étudiant (' + Math.round(ligne.height) + ' px), boutons de ' + Math.round(bouton.height) + ' px.');
  const action = tel.locator('.p-pied .p-action');
  ok(/^Encore 15 à indiquer$/.test(await action.innerText()), 'Téléphone : le bouton du bas dit ce qui manque (' + await action.innerText() + ').');
  const pied = await action.boundingBox();
  ok(pied.y + pied.height <= 844 && pied.y > 700, 'Téléphone : le bouton est collé en bas, sous le pouce.');
  await tel.screenshot({path: path.join(SORTIE, '9-telephone-appel.png')});
  await action.tap();
  await tel.waitForSelector('[data-eleve].p-oubli');
  ok(true, 'Téléphone : « Encore … à indiquer » amène au premier étudiant oublié.');
  await tel.locator('[data-action="tous"]').tap();
  ok(/Enregistrer · 15 présents, 0 absent/.test(await action.innerText()), 'Téléphone : « Tous présents » puis le bouton propose d’enregistrer.');
  // Toucher un absent plus bas : la liste ne remonte pas toute seule.
  await tel.evaluate(() => { document.querySelector('#vue-presences').scrollTop = 500; });
  const avant = await tel.evaluate(() => document.querySelector('#vue-presences').scrollTop);
  const dixieme = tel.locator('#presences-app [data-eleve]').nth(9);
  await dixieme.locator('[data-valeur="A"]').tap();
  const apres = await tel.evaluate(() => document.querySelector('#vue-presences').scrollTop);
  ok(Math.abs(apres - avant) < 40 && /14 présents, 1 absent/.test(await action.innerText()), 'Téléphone : toucher « Absent » ne fait pas sauter la liste (' + avant + ' → ' + apres + ').');
  await tel.screenshot({path: path.join(SORTIE, '10-telephone-absent.png')});
  // Brouillon : l’onglet est rechargé (téléphone qui libère de la mémoire) ; l’appel revient.
  const brouillon = await tel.evaluate(() => sessionStorage.getItem('ifcp-brouillon'));
  ok(brouillon && !/[a-zé]{3,}\s|ADAM|BENALI|Léa/.test(brouillon.replace(/"(groupe|cle|saisie)"/g, '').replace(/Educ 1A#2/g, '')), 'Brouillon dans l’onglet, sans nom : ' + brouillon.slice(0, 80) + '…');
  tel.quitter = true;   // « Quitter la page ? » : le prof accepte
  await tel.reload();
  tel.quitter = false;
  await tel.goto(prof + '#accueil');
  await tel.locator('.rappels .a-traiter--jour a').tap();
  await tel.waitForSelector('.p-repris');
  ok(/14 présents, 1 absent/.test(await action.innerText()), 'Après rechargement : « Appel repris là où vous l’aviez laissé », rien n’est perdu.');
  // Coupure du réseau au moment d’enregistrer.
  await tel.context().setOffline(true);
  await tel.evaluate(() => { window.__fetch = window.fetch; window.fetch = () => Promise.reject(new TypeError('Failed to fetch')); });
  await action.tap();
  await tel.waitForSelector('.p-encodage .bandeau--erreur');
  ok((await tel.locator('.p-encodage .bandeau--erreur').innerText()).startsWith('Pas de réseau') && /Réessayer/.test(await action.innerText())
    && /14 présents · 1 absent/.test(await tel.locator('.p-comptes').innerText()), 'Sans réseau : message clair, liste gardée, « Réessayer d’enregistrer » ('
    + (await tel.locator('.p-encodage .bandeau--erreur').innerText()) + ' / ' + (await action.innerText()) + ').');
  await tel.evaluate(() => { window.fetch = window.__fetch; });
  await tel.context().setOffline(false);
  await tel.waitForFunction(() => document.querySelector('.p-encodage .bandeau--erreur')?.textContent.includes('revenu'));
  ok(true, 'Réseau revenu : la page le dit.');
  await action.tap();
  await tel.waitForSelector('.p-fait');
  ok((await tel.locator('.p-fait').innerText()).includes('14 présents, 1 absent') && (await action.innerText()) === 'Terminé'
    && !(await tel.evaluate(() => sessionStorage.getItem('ifcp-brouillon'))), 'Enregistré : confirmation, « Terminé », brouillon effacé.');
  await tel.screenshot({path: path.join(SORTIE, '11-telephone-enregistre.png')});
  // Bouton retour du téléphone : revient aux séances, reste dans l’appli.
  await tel.goBack();
  await tel.waitForSelector('.p-ue[data-etape="seances"]');
  ok(tel.url().endsWith('#presences') && await tel.locator('.p-seances').isVisible(), 'Retour du téléphone : revient à « Mes séances », sans quitter Présences.');
  ok(await tel.evaluate(() => !document.querySelector('#ecran-appli').hasAttribute('data-appel') && getComputedStyle(document.querySelector('.onglets')).display !== 'none'),
    'Hors de l’appel : la barre d’onglets revient.');
  await tel.screenshot({path: path.join(SORTIE, '12-telephone-seances.png')});
  const largeur = await tel.evaluate(() => Math.max(document.documentElement.scrollWidth, document.querySelector('#vue-presences').scrollWidth));
  ok(largeur <= 390, 'Téléphone : rien ne dépasse en largeur (' + largeur + ' px).');
  await tel.locator('.p-tete-ue [data-action="liste"]').tap();
  await tel.waitForSelector('.p-jour');
  ok((await tel.locator('.p-jour').first().innerText()).includes('Appel fait'), 'Mes listes : le cours du jour est marqué « Appel fait ».');
  await tel.screenshot({path: path.join(SORTIE, '13-telephone-listes.png')});
  // Petit écran (iPhone SE) : tout tient encore.
  const se = await nouvelle({viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true});
  await se.goto(prof + '#accueil');
  await se.locator('.rappels .a-traiter--jour a').tap();
  await se.waitForSelector('#presences-app [data-eleve]');
  const lse = await se.evaluate(() => Math.max(document.documentElement.scrollWidth, document.querySelector('#vue-presences').scrollWidth));
  const bse = await se.locator('#presences-app [data-eleve] button[data-valeur="A"]').first().boundingBox();
  ok(lse <= 320 && bse.x + bse.width <= 320, 'Petit téléphone (320 px) : rien ne dépasse (' + lse + ' px).');
  await se.screenshot({path: path.join(SORTIE, '14-petit-telephone.png')});

  /* ---------- ouverte depuis T: (file://), comme le secrétariat le fera ---------- */
  const fi = await nouvelle();
  await fi.goto(require('url').pathToFileURL(path.join(RACINE, '06. Présences', 'Présences.html')).href);
  await fi.waitForSelector('.actions-copie');
  const bandeau = await fi.locator('#ifc-copie-travail').innerText();
  ok(bandeau.includes('pas encore en service') && !bandeau.includes('06. Présences'), 'Copie : le bandeau dit que le module n’est pas encore en service (' + bandeau.replace(/\s+/g, ' ') + ').');
  ok((await fi.locator('#etat-site').innerText()).startsWith('Copie de travail'), 'Copie : pas de demande de clé, pas d’erreur du site.');
  const couleurs = await fi.locator('.actions-copie a.btn--primaire').evaluate(a => [getComputedStyle(a).color, getComputedStyle(a).backgroundColor]);
  ok(couleurs[0] !== couleurs[1], 'Copie : le texte du bouton noir est lisible (' + couleurs.join(' sur ') + ').');
  await fi.screenshot({path: path.join(SORTIE, '11-copie.png')});
  await fi.click('.actions-copie a[href="?demo"]');
  await fi.waitForSelector('#t-ues');
  ok(true, 'Copie : « Voir avec des données fictives » ouvre le suivi de démo.');

  /* ---------- portail du secrétariat ---------- */
  const po = await nouvelle();
  await po.addInitScript(() => localStorage.setItem('ifc-presences-resume', JSON.stringify({manquantes: 6, retard: 2, verifier: 1, codes: 0, le: '2026-12-07T09:30', demo: false})));
  await po.goto(base + encodeURI('IFC Campus.html'));
  await po.waitForFunction(() => !document.querySelector('#taches').innerText.includes('Lecture'));
  const taches = await po.locator('#taches').innerText();
  ok(taches.includes('Présences : listes en retard') && taches.includes('2 en retard'), 'Portail : « À traiter » reprend les présences en retard.');
  ok(taches.includes('1 séance déplacée'), 'Portail : la séance à vérifier est signalée.');
  ok((await po.locator('#etat-presences').innerText()).startsWith('6 listes non encodées, dont 2 en retard'), 'Portail : fiche outil Présences à jour.');
  ok(await po.locator('.cote-nav .bientot').count() === 0, 'Portail : plus de « Présences bientôt ».');
  await po.click('.cote-nav a[data-vue="presences"]');
  await po.waitForSelector('#vue-presences:not([hidden]) iframe[src]');
  const cadre = po.frameLocator('#vue-presences iframe');
  await cadre.locator('#form-reglages, .bandeau--erreur').first().waitFor();
  ok(true, 'Portail : Présences s’ouvre dans la page (sans clé : réglages).');
  await po.screenshot({path: path.join(SORTIE, '10-portail.png')});

  // Maquette d’ensemble
  const mq = await nouvelle({viewport: {width: 1440, height: 900}});
  await mq.goto(base + encodeURI('06. Présences/Donnees/maquettes/Présences - maquette.html'));
  await mq.waitForTimeout(1500);
  await mq.screenshot({path: path.join(SORTIE, '0-maquette.png'), fullPage: true});

  ok(!erreurs.length, 'Aucune erreur JavaScript' + (erreurs.length ? ' : ' + [...new Set(erreurs)].join(' | ') : '.'));
  await navigateur.close();
  serveur.close();
  console.log('\n' + (echecs ? echecs + ' échec(s).' : 'Tout est bon.') + ' Captures : ' + SORTIE);
  process.exit(echecs ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
