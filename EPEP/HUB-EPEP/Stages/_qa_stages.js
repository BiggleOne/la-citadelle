const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:8765/Stages-v1.html?preview=1', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Nouvelle évaluation' }).click();
  await page.waitForTimeout(250);
  const profileCounts = {};
  for (const key of ['construction', 'economie', 'arts', 'services']) {
    await page.locator('#evalProfile').selectOption(key);
    profileCounts[key] = await page.locator('.competency-row').count();
  }
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Nouvelle évaluation' }).click();
  const state = await page.locator('#epep-stages').getAttribute('data-view');
  const visibleForms = await page.locator('.app-view:visible').count();
  const visibleViews = await page.locator('.app-view:visible').evaluateAll(nodes => nodes.map(node => ({ tag: node.tagName, id: node.id, cls: node.className })));
  await page.screenshot({ path: '_previews/stages-evaluation-desktop.png', fullPage: true });
  await page.locator('#evalFinalizeButton').click();
  await page.locator('#successModal.open').waitFor({ timeout: 15000 }).catch(async error => {
    console.error(await page.evaluate(() => ({ toast: document.querySelector('#toast')?.textContent, valid: document.querySelector('#evaluationForm')?.checkValidity(), missing: document.querySelectorAll('#evaluationForm input[type="radio"]:required:invalid').length, consent: document.querySelector('#evalConsent')?.checked })));
    throw error;
  });
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#downloadButton').click();
  const download = await downloadPromise;
  await download.saveAs('_previews/evaluation-preview.pdf');
  await page.locator('[data-close-success]').last().click();
  await page.getByRole('button', { name: 'Nouvelle visite' }).click();
  await page.locator('#reviewButton').click();
  await page.locator('#reviewModal.open').waitFor();
  await page.locator('#finalizeButton').click();
  await page.locator('#successModal.open').waitFor({ timeout: 15000 });
  const visitDownloadPromise = page.waitForEvent('download');
  await page.locator('#downloadButton').click();
  const visitDownload = await visitDownloadPromise;
  await visitDownload.saveAs('_previews/visite-preview.pdf');
  await page.locator('[data-close-success]').last().click();
  await page.getByRole('button', { name: 'Parcours élève' }).click();
  await page.locator('#reportSearchInput').fill('Camille Exemple');
  await page.locator('#reportSearchButton').click();
  const journeyCards = await page.locator('.report-card').count();
  const journeyTypes = await page.locator('.report-card .report-meta').allTextContents();

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  mobile.on('pageerror', error => errors.push(`mobile: ${error.message}`));
  await mobile.goto('http://127.0.0.1:8765/Stages-v1.html?preview=1', { waitUntil: 'networkidle' });
  await mobile.locator('#mobileMenuToggle').click();
  await mobile.getByRole('button', { name: 'Nouvelle évaluation' }).click();
  await mobile.waitForTimeout(400);
  await mobile.screenshot({ path: '_previews/stages-evaluation-mobile.png', fullPage: true });
  console.log(JSON.stringify({ state, visibleForms, visibleViews, profileCounts, journeyCards, journeyTypes, errors }, null, 2));
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
