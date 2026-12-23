// Display aids: the tools and the website follow the computer, switch live, and keep the reader's choices.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
const tools = pathToFileURL(join(root, 'website/tools/index.html')).href;
const site = pathToFileURL(join(root, 'website/index.html')).href;
let browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});
async function session(options = {}, url = tools + '?mode=design', storage) {
    const context = await browser.newContext({viewport: {width: 1440, height: 900}, ...options});
    const errors = [];
    await context.route(/^https?:\/\//, route => route.abort());
    if (storage) await context.addInitScript(([key, value]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(key, value); sessionStorage.setItem('seeded', '1'); } }, storage);
    const page = await context.newPage(); page.setDefaultTimeout(8000);
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    if (url.startsWith(tools)) await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    return {page, async close() {await context.close(); assert.deepEqual(errors, []);}};
}
const body = page => page.locator('body');
const theme = page => body(page).getAttribute('data-ddn-ui-theme');
const css = (page, name) => page.evaluate(name => getComputedStyle(document.body).getPropertyValue(name).trim(), name);

test('the tools follow the computer: light, dark, more contrast, forced colours and reduced motion', async () => {
    const s = await session({colorScheme: 'light'});
    assert.equal(await theme(s.page), 'light');
    await s.page.emulateMedia({colorScheme: 'dark'});
    await s.page.waitForFunction(() => document.body.dataset.ddnUiTheme === 'dark');
    await s.page.emulateMedia({contrast: 'more'});
    await s.page.waitForFunction(() => document.body.dataset.ddnUiTheme === 'contrast-dark');
    assert.equal(await body(s.page).getAttribute('data-ddn-ui-presentation'), 'contrast-dark');
    assert.equal(await css(s.page, '--ddn-ui-focus-width'), '3px');
    await s.page.emulateMedia({colorScheme: 'light', contrast: 'no-preference', forcedColors: 'active'});
    await s.page.waitForFunction(() => document.body.dataset.ddnUiTheme === 'contrast-light');
    await s.page.emulateMedia({forcedColors: 'none', reducedMotion: 'reduce'});
    await s.page.waitForFunction(() => document.body.dataset.ddnUiTheme === 'light' && document.body.dataset.ddnMotion === 'reduced');
    await s.close();
});

test('View > Display changes colours, profile, text size and focus ring live, and keeps them', async () => {
    const s = await session({colorScheme: 'light'});
    await s.page.getByRole('menubar').getByRole('menuitem', {name: 'View', exact: true}).click();
    await s.page.getByRole('menu', {name: 'View', exact: true}).locator('[role^=menuitem][aria-label="Display…"]').click();
    const dialog = s.page.getByRole('dialog', {name: 'Display'});
    await dialog.getByLabel('Colours').selectOption('warm');
    assert.equal(await theme(s.page), 'warm');
    await dialog.getByLabel('Display profile').selectOption('low-vision');
    assert.equal(await css(s.page, '--ddn-ui-font-size'), '20px');
    assert.equal(await body(s.page).getAttribute('data-ddn-motion'), 'reduced');
    assert.equal(await theme(s.page), 'warm', 'a profile without its own colours keeps the chosen colours');
    await dialog.getByLabel('Text size (%)', {exact: true}).fill('150');
    assert.equal(await css(s.page, '--ddn-ui-font-size'), '30px');
    await dialog.getByLabel('Focus ring (px)', {exact: true}).fill('6');
    assert.equal(await css(s.page, '--ddn-ui-focus-width'), '6px');
    await dialog.getByLabel('Display profile').selectOption('contrast-light');
    assert.equal(await theme(s.page), 'contrast-light');
    assert.equal(await dialog.getByLabel('Colours').isDisabled(), true);
    await s.page.reload(); await s.page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    assert.equal(await theme(s.page), 'contrast-light', 'kept after a reload');
    assert.equal(await css(s.page, '--ddn-ui-focus-width'), '6px');
    await s.close();
});

test('the earlier High contrast switch carries over as the high-contrast profile', async () => {
    const s = await session({colorScheme: 'dark'}, tools + '?mode=view', ['ddn.view.v1', JSON.stringify({contrast: true})]);
    assert.equal(await theme(s.page), 'contrast-dark');
    await s.close();
});

test('the website follows the computer, offers high contrast, and passes the choice to the tools', async () => {
    const s = await session({colorScheme: 'light'}, site);
    assert.equal(await s.page.locator('html').getAttribute('data-theme'), 'light');
    assert.equal(await s.page.locator('[data-site-theme]').inputValue(), 'system');
    await s.page.emulateMedia({contrast: 'more'});
    await s.page.waitForFunction(() => document.documentElement.dataset.theme === 'contrast-light');
    await s.page.locator('[data-site-theme]').selectOption('contrast-dark');
    assert.equal(await s.page.locator('html').getAttribute('data-theme'), 'contrast-dark');
    const ink = await s.page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--text').trim());
    assert.equal(ink, '#ffffff');
    await s.close();
});
