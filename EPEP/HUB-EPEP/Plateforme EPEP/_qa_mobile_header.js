const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const preview = `file:///${path.resolve(__dirname, '_previews', 'Plateforme-v2-preview.html').replace(/\\/g, '/')}`;
  await page.goto(preview);
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(1800);
  const suffix = process.argv[2] || 'controle';
  await page.screenshot({ path: path.resolve(__dirname, '_previews', `entete-mobile-${suffix}.png`), fullPage: false });
  const metrics = await page.evaluate(() => {
    const selectors = ['.mobile-topbar', '.mobile-menu-btn', '.mobile-title', '.auth-bar', '.main'];
    return Object.fromEntries(selectors.map(selector => {
      const element = document.querySelector(selector);
      const rect = element?.getBoundingClientRect();
      return [selector, rect ? { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height } : null];
    }));
  });
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
  await page.waitForTimeout(250);
  const menu = await page.evaluate(() => {
    const sidebar = document.querySelector('.sidebar');
    const navLabels = [...sidebar.querySelectorAll('.nav-item span')].map(element => element.textContent.trim());
    const rect = sidebar.getBoundingClientRect();
    return {
      className: sidebar.className,
      rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height },
      scrollHeight: sidebar.scrollHeight,
      clientHeight: sidebar.clientHeight,
      navLabels,
      hasHub: !!sidebar.querySelector('.btn-hub'),
      hasSupport: [...sidebar.querySelectorAll('button')].some(button => button.textContent.includes('Support'))
    };
  });
  await page.screenshot({ path: path.resolve(__dirname, '_previews', `menu-mobile-${suffix}.png`), fullPage: false });
  await page.locator('.mobile-close-btn').click();
  await page.waitForTimeout(220);
  const closed = await page.evaluate(() => !document.querySelector('.sidebar').classList.contains('open'));
  console.log(JSON.stringify({ metrics, menu, closed, errors }, null, 2));
  await browser.close();
})();
