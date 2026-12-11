const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const assert = require('assert');
const path = require('path');

(async () => {
  const html = fs.readFileSync(path.join(__dirname, 'Stages-v1.html'));
  const server = http.createServer((req, res) => { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(html); });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*graph.microsoft.com/**', () => { throw Error('Unexpected Graph request in preview'); });
    await page.goto(`http://127.0.0.1:${server.address().port}/?preview=1`, { waitUntil: 'networkidle' });
    await page.locator('[data-app-view="convention"]').click();
    await page.locator('#convStudent').selectOption('s1');
    await page.locator('#convCompany').selectOption({ index: 1 });
    await page.locator('#convWorkplace').fill('Atelier de démonstration');
    await page.locator('#convTeacher').fill('Professeur Référent');
    await page.locator('#convTutor').fill('Responsable Entreprise');
    await page.locator('#convTutorFunction').fill('Responsable de formation');
    await page.locator('#convSignDate').fill('2026-09-15');
    async function generate(name) {
      await page.locator('#convGenerateButton').click();
      await page.locator('#convSuccessModal.open').waitFor({ timeout: 60000 });
      const downloading = page.waitForEvent('download');
      await page.locator('#convDownloadButton').click();
      await (await downloading).saveAs(path.join(__dirname, '_previews', `convention-${name}-2.5.0.pdf`));
      await page.locator('#convSuccessModal [data-close-convsuccess]').first().click();
    }
    await page.locator('#convStart').fill('2026-10-05');
    await page.locator('#convEnd').fill('2026-10-16');
    await generate('continue');
    await page.locator('#convPeriodType').selectOption('ranges');
    assert.equal(await page.locator('#convStart').isVisible(), false);
    await page.locator('#convRanges input').nth(0).fill('2026-10-19');
    await page.locator('#convRanges input').nth(1).fill('2026-10-23');
    await page.locator('#convAddRange').click();
    await page.locator('#convRanges input').nth(2).fill('2026-10-05');
    await page.locator('#convRanges input').nth(3).fill('2026-10-09');
    await generate('periodes');
    await page.locator('#convRanges input').nth(3).fill('2026-10-20');
    await page.locator('#convGenerateButton').click();
    assert.equal(await page.locator('#convSuccessModal.open').count(), 0);
    assert.ok((await page.locator('body').textContent()).includes('chevauchent'));
    await page.locator('#convPeriodType').selectOption('days');
    const dates = ['2026-10-19', '2026-10-05', '2026-10-14', '2026-10-07', '2026-10-12', '2026-10-21'];
    for (let i = 0; i < dates.length; i++) {
      if (i) await page.locator('#convAddDay').click();
      await page.locator('#convDays input').nth(i).fill(dates[i]);
    }
    await generate('journees');
    await page.locator('#convDays input').nth(5).fill(dates[0]);
    await page.locator('#convGenerateButton').click();
    assert.equal(await page.locator('#convSuccessModal.open').count(), 0);
    assert.ok((await page.locator('body').textContent()).includes('double'));
    await page.locator('#convDays input').nth(5).fill('2026-10-21');
    await page.locator('#conventionStageSection').screenshot({ path: path.join(__dirname, '_previews', 'convention-periodes-desktop.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#conventionStageSection').screenshot({ path: path.join(__dirname, '_previews', 'convention-periodes-mobile.png') });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.locator('#convResetButton').click();
    assert.equal(await page.locator('#convPeriodType').inputValue(), 'continuous');
    assert.equal(await page.locator('#convDays input').count(), 0);
    assert.deepEqual(errors, []);
    console.log('OK : trois PDF, tri des dates, chevauchements, doublons, 6 journées, mobile et remise à zéro.');
  } finally { if (browser) await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
