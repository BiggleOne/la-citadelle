const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => { window.EPEP_PREVIEW_MODE = true; });
  await page.goto(`file:///${path.resolve(__dirname, 'Plateforme-v2.html').replace(/\\/g, '/')}`);
  await page.waitForSelector('#epep-app .app', { timeout: 30000 });
  await page.getByText('Par Fonction', { exact: true }).first().click();
  await page.getByRole('button', { name: /Nouveau PV/i }).click();
  await page.locator('#pv-title').fill('PV de test avec annexe');
  await page.locator('#pv-files').setInputFiles([
    { name: 'PV-complet.pdf', mimeType: 'application/pdf', buffer: Buffer.from('test-pdf') },
    { name: 'Annexe-actions.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from('test-xlsx') }
  ]);
  const desktop = {
    title: await page.getByText('Nouveau PV de Réunion', { exact: true }).isVisible(),
    multiple: await page.locator('#pv-files').getAttribute('multiple'),
    names: await page.locator('.pv-selected-file span').allTextContents(),
    saveEnabled: await page.getByRole('button', { name: 'Enregistrer', exact: true }).isEnabled()
  };
  await page.locator('.pv-file-picker').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.resolve(__dirname, '_previews', 'PV-fichiers-desktop.png'), fullPage: false });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.pv-file-picker').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const mobile = {
    horizontalOverflow: await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
    pickerVisible: await page.locator('.pv-file-picker').isVisible()
  };
  await page.screenshot({ path: path.resolve(__dirname, '_previews', 'PV-fichiers-mobile.png'), fullPage: false });
  console.log(JSON.stringify({ desktop, mobile, errors }, null, 2));
  await browser.close();
})();
