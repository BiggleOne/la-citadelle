const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const source = `file:///${path.resolve(__dirname, 'PIA.html').replace(/\\/g, '/')}`;
  const errors = [];
  const results = {};

  for (const setup of [
    { name: 'desktop', viewport: { width: 1440, height: 1000 }, mobile: false },
    { name: 'mobile', viewport: { width: 390, height: 844 }, mobile: true }
  ]) {
    const page = await browser.newPage({ viewport: setup.viewport, isMobile: setup.mobile, hasTouch: setup.mobile });
    page.on('pageerror', error => errors.push(`${setup.name}: ${error.message}`));
    await page.goto(source, { waitUntil: 'domcontentloaded' });
    await page.locator('#appSwitcher summary').click();
    await page.waitForTimeout(220);
    const state = await page.evaluate(() => {
      const details = document.getElementById('appSwitcher');
      const menu = details.querySelector('.app-switcher-menu').getBoundingClientRect();
      return {
        open: details.open,
        menuInsideViewport: menu.left >= 0 && menu.right <= innerWidth,
        destinations: [...details.querySelectorAll('.switcher-item')].map(item => item.textContent.trim()),
        current: details.querySelector('[aria-current="page"]')?.textContent.trim()
      };
    });
    await page.screenshot({ path: path.resolve(__dirname, `PIA-final-navigation-${setup.name}.png`), fullPage: false });
    await page.keyboard.press('Escape');
    state.closedWithEscape = await page.locator('#appSwitcher').evaluate(element => !element.open);
    await page.locator('#appSwitcher summary').click();
    await page.locator('main').click({ position: { x: 10, y: 10 } });
    state.closedWithOutsideClick = await page.locator('#appSwitcher').evaluate(element => !element.open);
    results[setup.name] = state;
    await page.close();
  }

  console.log(JSON.stringify({ results, errors }, null, 2));
  await browser.close();
})();
