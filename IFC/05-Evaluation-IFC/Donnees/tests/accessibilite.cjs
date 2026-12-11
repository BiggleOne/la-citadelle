// Accessibilité (WCAG 2.2 AA, contrôles automatisables) de la page enseignant et de la page T:, données fictives ou extrait local.
// Contrastes réels des couleurs de tokens.css (clair et sombre), noms accessibles, images, focus visible au clavier,
// cibles de 44 px sur téléphone, zoom 200 % (1366 px vus à 683 px) sans défilement horizontal.
// Lancer : node Donnees/tests/accessibilite.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.IFC_PLAYWRIGHT ||
  path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));

const DONNEES = path.resolve(__dirname, '..');
const RACINE = path.resolve(DONNEES, '..');

// 1. Contrastes : chaque couple texte / fond réellement utilisé doit atteindre 4,5:1.
function couleurs(bloc) {
  return Object.fromEntries([...bloc.matchAll(/--([a-z0-9-]+):(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
}
const css = fs.readFileSync(path.join(DONNEES, 'tokens.css'), 'utf8');
const clair = couleurs(css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {'))));
const sombre = {...clair, ...couleurs(css.slice(css.indexOf(':root[data-theme=sombre]'), css.indexOf('}', css.indexOf(':root[data-theme=sombre]'))))};
const luminance = hex => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contraste = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const couples = [['encre','papier'], ['encre','surface'], ['encre','sel'], ['encre-2','papier'], ['encre-2','surface'], ['encre-2','sel'],
  ['encre-3','papier'], ['encre-3','surface'], ['encre-3','surface-2'], ['encre-3','sel'], ['sur-encre','encre'],
  ['ok','ok-bg'], ['ko-fort','ko-bg'], ['ko','surface'], ['ko-fort','papier'], ['warn','warn-bg'], ['ok','surface']];
const faibles = [];
for (const [nom, theme] of [['clair', clair], ['sombre', sombre]]) {
  for (const [texte, fond] of couples) {
    const r = contraste(theme[texte], theme[fond]);
    if (r < 4.5) faibles.push(`${nom} : --${texte} sur --${fond} = ${r.toFixed(2)}:1`);
  }
}

// 2. Contrôles dans la page : noms accessibles, images, cibles tactiles, débordement.
const sansNom = () => [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea')].filter(e => {
  if (e.closest('[aria-hidden="true"], [hidden]') || getComputedStyle(e).display === 'none') return false;
  const nom = e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') || '').split(' ').map(id => document.getElementById(id)?.textContent || '').join('')
    || [...(e.labels || [])].map(l => l.textContent).join('') || e.textContent || e.title || '';
  return !nom.trim();
}).map(e => e.outerHTML.slice(0, 90));
const imagesSansAlt = () => [...document.querySelectorAll('img')].filter(i => !i.hasAttribute('alt')).map(i => i.src);
const debordement = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;

(async () => {
  const browser = await chromium.launch();
  const erreurs = [];
  try {
    assert.deepEqual(faibles, [], 'Contrastes insuffisants');

    // Page enseignant, ordinateur : grille du groupe.
    let page = await browser.newPage({viewport:{width:1366, height:900}});
    page.on('pageerror', e => erreurs.push(e.message));
    await page.goto(pathToFileURL(path.join(DONNEES, 'Maquette.html')).href);
    await page.locator('#profile').selectOption('psy');
    await page.waitForSelector('.grille-groupe');
    assert.deepEqual(await page.evaluate(sansNom), [], 'Contrôles sans nom (grille enseignant)');
    // Focus visible : chaque élément atteint par Tab montre un contour.
    await page.locator('#accueil-ifc').focus();
    const sansContour = [];
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const e = document.activeElement;
        const cible = getComputedStyle(e).opacity === '0' ? e.closest('label') : e;
        const st = getComputedStyle(cible);
        return {visible: st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) >= 2, html: e.outerHTML.slice(0, 80)};
      });
      if (!info.visible) sansContour.push(info.html);
    }
    assert.deepEqual(sansContour, [], 'Focus sans contour visible');
    // Zoom 200 % : 1366 px affichés comme 683 px.
    await page.setViewportSize({width:683, height:450});
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(debordement), 0, 'Débordement horizontal à 200 % (page enseignant)');
    await page.close();

    // Page enseignant, téléphone : fiche par élève, cibles de 44 px.
    page = await browser.newPage({viewport:{width:390, height:844}});
    page.on('pageerror', e => erreurs.push(e.message));
    await page.goto(pathToFileURL(path.join(DONNEES, 'Maquette.html')).href);
    await page.locator('#profile').selectOption('psy');
    await page.locator('.continuer button').click();
    const petites = await page.evaluate(() => [...document.querySelectorAll('main .btn, main .choices label, main input:not([type=radio]):not([type=checkbox]), main select')]
      .filter(e => e.offsetParent && e.getBoundingClientRect().height < 44 && !e.closest('[hidden], details:not([open])')).map(e => e.outerHTML.slice(0, 70)));
    assert.deepEqual(petites, [], 'Cibles de moins de 44 px sur téléphone');
    assert.deepEqual(await page.evaluate(sansNom), [], 'Contrôles sans nom (fiche téléphone)');
    await page.close();

    // Page T: : chaque onglet, sans clé (rien n’est envoyé), contrôles nommés, images avec texte, zoom 200 %.
    page = await browser.newPage({viewport:{width:683, height:450}});
    page.on('pageerror', e => erreurs.push(e.message));
    await page.route(/^https?:/, r => r.request().resourceType() === 'image' ? r.fulfill({status:204}) : r.abort());
    await page.goto(pathToFileURL(path.join(RACINE, 'IFC Evaluations.html')).href);
    for (const vue of ['accueil', 'grilles', 'suivi', 'annee', 'repertoire', 'reglages']) {
      await page.evaluate(v => { location.hash = '#' + v; }, vue);
      await page.waitForSelector(`[data-vue="${vue}"]:not([hidden])`);
      assert.equal(await page.evaluate(debordement), 0, 'Débordement horizontal à 200 % (onglet ' + vue + ')');
      assert.deepEqual(await page.evaluate(sansNom), [], 'Contrôles sans nom (onglet ' + vue + ')');
      assert.deepEqual(await page.evaluate(imagesSansAlt), [], 'Images sans texte (onglet ' + vue + ')');
    }
    await page.close();
    assert.deepEqual(erreurs, []);
    console.log('Accessibilité : contrastes (clair et sombre), noms accessibles, focus visible, cibles de 44 px et zoom 200 % vérifiés.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
