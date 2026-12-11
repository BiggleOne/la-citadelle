const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`file:///${path.resolve(__dirname, 'Hub-v2.html').replace(/\\/g, '/')}`);
  await page.waitForLoadState('domcontentloaded');
  await page.screenshot({ path: path.resolve(__dirname, '_mobile-first-screen.png'), fullPage: false });
  const before = await page.evaluate(() => ({
    scrollY: window.scrollY,
    docHeight: document.documentElement.scrollHeight,
    bodyHeight: document.body.scrollHeight,
    viewport: window.innerHeight,
    htmlOverflow: getComputedStyle(document.documentElement).overflowY,
    bodyOverflow: getComputedStyle(document.body).overflowY,
    hubOverflow: getComputedStyle(document.querySelector('#epep-hub')).overflowY,
    mainOverflow: getComputedStyle(document.querySelector('#epep-hub .main')).overflowY,
    hubPosition: getComputedStyle(document.querySelector('#epep-hub')).position
  }));
  await page.mouse.wheel(0, 700);
  await page.waitForTimeout(300);
  const afterWheel = await page.evaluate(() => ({ scrollY: window.scrollY, mainScrollTop: document.querySelector('#epep-hub .main').scrollTop }));
  await page.evaluate(() => window.scrollTo(0, 700));
  await page.waitForTimeout(100);
  const afterProgrammatic = await page.evaluate(() => ({ scrollY: window.scrollY, documentTop: document.documentElement.scrollTop, bodyTop: document.body.scrollTop }));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: 'Menu' }).click();
  const menu = await page.evaluate(() => ({
    expanded: document.getElementById('mobileMenuToggle').getAttribute('aria-expanded'),
    navDisplay: getComputedStyle(document.getElementById('hubNavigation')).display,
    label: document.querySelector('#mobileMenuToggle span').textContent
  }));
  await page.screenshot({ path: path.resolve(__dirname, '_mobile-menu-open.png'), fullPage: false });
  await page.screenshot({ path: path.resolve(__dirname, '_mobile-scroll-check.png'), fullPage: false });
  console.log(JSON.stringify({ before, afterWheel, afterProgrammatic, menu, errors }, null, 2));
  await browser.close();
})();
