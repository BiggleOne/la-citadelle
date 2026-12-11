const { chromium } = require('playwright');
const path = require('path');

const apps = [
  { key: 'plateforme', file: 'Plateforme EPEP/_previews/Plateforme-v2-preview.html', mobileOpen: '.mobile-menu-btn' },
  { key: 'conseil', file: 'Décisions de CC/Decisions-CC-v2.html' },
  { key: 'stages', file: 'Stages/Stages-v1.html?preview=1', mobileOpen: '#mobileMenuToggle' }
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const report = {};
  for (const app of apps) {
    report[app.key] = {};
    for (const mode of [{ key: 'desktop', width: 1440, height: 1000 }, { key: 'mobile', width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport: { width: mode.width, height: mode.height } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const [relative, query = ''] = app.file.split('?');
      const url = `file:///${path.resolve(__dirname, relative).replace(/\\/g, '/')}${query ? `?${query}` : ''}`;
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForSelector('.epep-switcher', { timeout: 30000 });
      await page.addStyleTag({ content: '.login-gate,.loading-overlay,.modal-overlay{display:none!important}' });
      if (mode.key === 'mobile' && app.mobileOpen) {
        const opener = page.locator(app.mobileOpen);
        if (await opener.isVisible()) await opener.click();
      }
      await page.locator('.epep-switcher').evaluate(el => el.setAttribute('open', ''));
      await page.waitForTimeout(180);
      const state = await page.locator('.epep-switcher').evaluate(el => {
        const rect = el.querySelector('.epep-switcher-menu').getBoundingClientRect();
        return {
          open: el.open,
          insideViewport: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight,
          items: [...el.querySelectorAll('.epep-switcher-item')].map(item => item.textContent.trim()),
          current: el.querySelector('[aria-current="page"]')?.textContent.trim()
        };
      });
      await page.screenshot({ path: path.resolve(__dirname, `_qa-nav-${app.key}-${mode.key}.png`) });
      await page.keyboard.press('Escape');
      state.closedWithEscape = await page.locator('.epep-switcher').evaluate(el => !el.open);
      state.errors = errors;
      report[app.key][mode.key] = state;
      await page.close();
    }
  }
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
})();
