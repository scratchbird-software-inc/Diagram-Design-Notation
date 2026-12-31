// The interface-language pack in the browser: an external language loads when chosen, a saved choice is honoured, a late
// or missing pack leaves English without an error, and the page's lang tells the truth about what is on screen.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), site = join(root, 'website');
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
const french = Object.assign({}, ...['shell', 'website'].map(group => JSON.parse(readFileSync(join(root, 'project/sbn/assets/languages/fr', group + '.json'), 'utf8'))));
let browser, context, page, errors;
before(async () => { browser = await chromium.launch({headless: true}); });
after(async () => { await context?.close(); await browser?.close(); });
async function fresh({saved, block} = {}) {
    await context?.close();
    context = await browser.newContext({viewport: {width: 1600, height: 1000}, colorScheme: 'light', locale: 'en-US'});
    if (saved) await context.addInitScript(value => { try { localStorage.setItem('sbn.language.v1', value); } catch { /* optional */ } }, saved);
    if (block) await context.route(block, route => route.abort());
    page = await context.newPage(); errors = [];
    page.on('pageerror', error => errors.push(error.message));
}
const tool = lang => pathToFileURL(join(site, 'tools/index.html')).href + '?' + new URLSearchParams({mode: 'design', example: 'examples/basics/62-distribution-charts.sbnd', view: 'histogram', ...(lang ? {lang} : {})});
async function open(url) { await page.goto(url); await page.waitForFunction(() => document.documentElement.dataset.ready === 'true'); await page.waitForTimeout(300); }
const menuNames = () => page.locator('.app-menubar > .app-menu-host > button').allTextContents();

test('a language from the pack loads when requested, and the menu lists each language by its own name and its name in this one', async () => {
    await fresh();
    await open(tool('fr'));
    await page.waitForFunction(() => document.documentElement.lang === 'fr');
    const names = await menuNames();
    assert.ok(names.includes(french['shell.menu.file']) && names.includes(french['shell.menu.view']), names.join('|'));
    await page.locator('.app-menubar > .app-menu-host > button').nth(3).click();
    await page.getByRole('menuitem', {name: french['shell.menu.language'], exact: true}).click();
    // French is shown: it is listed by its own name alone, and each other language by its own name then its French name in brackets.
    assert.ok(await page.getByRole('menuitemradio', {name: 'Français', exact: true}).count(), 'the language shown has its own name alone');
    assert.ok(await page.getByRole('menuitemradio', {name: 'English (anglais)', exact: true}).count(), 'English is followed by its French name');
    assert.ok(await page.getByRole('menuitemradio', {name: 'Italiano (italien)', exact: true}).count(), 'Italiano is followed by its French name');
    assert.equal(await page.getByRole('menuitemradio', {name: /draft|brouillon|·/}).count(), 0, 'no language is labelled as a draft');
    assert.deepEqual(errors, []);
});

test('a saved choice is honoured with no address setting', async () => {
    await fresh({saved: 'fr'});
    await open(tool());
    await page.waitForFunction(() => document.documentElement.lang === 'fr');
    const names = await menuNames();
    assert.ok(names.includes(french['shell.menu.file']) && names.includes(french['shell.menu.window']), names.join('|'));
    assert.ok(!names.includes('Window') && !names.includes('File'), 'nothing is left in English');
});

test('without the pack the tool is English, with no error, even when French was saved', async () => {
    await fresh({saved: 'fr', block: /sbn-languages\.js|languages\/fr\.js/});
    await open(tool());
    assert.ok((await menuNames()).includes('File'));
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
    assert.deepEqual(errors, []);
});

test('a language file that cannot be loaded leaves English, and lang says English', async () => {
    await fresh({block: /languages\/fr\.js/});
    await open(tool('fr'));
    await page.waitForTimeout(1500);
    assert.ok((await menuNames()).includes('File'));
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en', 'the page does not claim French while showing English');
    assert.deepEqual(errors, []);
});

test('a pack that arrives after startup is picked up once', async () => {
    await fresh({saved: 'fr', block: /sbn-languages\.js/});
    await open(tool());
    assert.ok((await menuNames()).includes('File'), 'English while the pack is missing');
    await context.unroute(/sbn-languages\.js/);
    await page.evaluate(() => new Promise((resolve, reject) => { const element = document.createElement('script'); element.src = '../assets/sbn-languages.js'; element.onload = resolve; element.onerror = () => reject(new Error('pack not loaded')); document.head.append(element); }));
    await page.waitForFunction(() => document.documentElement.lang === 'fr', null, {timeout: 15000});
    assert.ok((await menuNames()).includes(french['shell.menu.file']));
});
