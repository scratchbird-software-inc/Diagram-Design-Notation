// The website's own controls (navigation, theme, menu, footer) follow the interface language, share the choice with the
// tools, and stay English when the pack is missing. Page content is not translated.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), site = join(root, 'website');
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
const french = JSON.parse(readFileSync(join(root, 'project/ddn/assets/languages/fr/website.json'), 'utf8'));
let browser, context, page, errors;
before(async () => { browser = await chromium.launch({headless: true}); });
after(async () => { await context?.close(); await browser?.close(); });
async function fresh({saved, block} = {}) {
    await context?.close();
    context = await browser.newContext({viewport: {width: 1400, height: 900}, locale: 'en-US'});
    if (saved) await context.addInitScript(value => { try { localStorage.setItem('ddn.language.v1', value); } catch { /* optional */ } }, saved);
    if (block) await context.route(block, route => route.abort());
    page = await context.newPage(); errors = [];
    page.on('pageerror', error => errors.push(error.message));
}
const home = query => pathToFileURL(join(site, 'index.html')).href + (query ?? '');
const navText = () => page.locator('.site-nav a').allTextContents();
const groupText = () => page.locator('.site-nav > .nav-group > summary').allTextContents();

test('English by default: the chrome is as it always was, and the language selector offers the pack', async () => {
    await fresh();
    await page.goto(home());
    assert.deepEqual((await groupText()).slice(0, 5), ['Explore', 'Learn', 'Develop', 'Standard', 'Tools']);
    assert.deepEqual((await navText()).slice(0, 3), ['Gallery', 'Showcase', 'Features']);
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
    const options = await page.locator('[data-site-language] option').allTextContents();
    assert.ok(options.includes('English') && options.some(o => o.startsWith('Français')), options.join('|'));
    // Each language is its own name followed by its name in the language shown; nothing says draft.
    for (const label of ['Italiano (Italian)', 'Français (French)', 'Deutsch (German)', 'हिन्दी (Hindi)', '简体中文 (Simplified Chinese)']) assert.ok(options.includes(label), label + ' in ' + options.join('|'));
    assert.ok(!options.some(o => /draft/i.test(o)), 'no draft label: ' + options.join('|'));
    assert.ok(await page.locator('.site-language').isVisible());
});

test('?lang= translates the chrome, keeps English for what is not translated, and rebuilds the sentence with its links', async () => {
    await fresh();
    await page.goto(home('?lang=fr'));
    await page.waitForFunction(() => document.documentElement.lang === 'fr');
    const names = await navText();
    assert.equal(names[0], french['web.nav.gallery']); assert.equal(names[2], french['web.nav.features']);
    assert.equal((await groupText())[0], french['web.nav.explore']); assert.equal((await groupText())[1], french['web.nav.learn']);
    const bar = await page.locator('.project-bar').innerText();
    assert.ok(bar.startsWith(french['web.project.bar'].split('{notation}')[0].trim()) && bar.includes('Parrainé par'), bar);
    assert.equal(await page.locator('.project-bar a[rel=license]').getAttribute('href') !== null, true, 'the licence link survives');
    assert.equal(await page.locator('.project-bar a[data-slot=sponsor]').getAttribute('href'), 'https://scratchbird.ca');
    assert.equal(await page.locator('button.nav-toggle').textContent(), french['web.menu']);
    assert.deepEqual(errors, []);
});

test('choosing a language in the selector is remembered, applies live, and is shared with the tools', async () => {
    await fresh();
    await page.goto(home());
    await page.locator('[data-site-language]').selectOption('fr');
    await page.waitForFunction(() => document.documentElement.lang === 'fr');
    assert.equal(await page.evaluate(() => localStorage.getItem('ddn.language.v1')), 'fr', 'the tools read the same key');
    await page.locator('[data-site-language]').selectOption('en');
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    assert.equal((await navText())[0], 'Gallery', 'back to English without a reload');
    assert.equal((await groupText())[0], 'Explore');
});

test('a saved choice applies on every page, and the filter count follows the language', async () => {
    await fresh({saved: 'fr'});
    await page.goto(pathToFileURL(join(site, 'guide/index.html')).href);
    await page.waitForFunction(() => document.documentElement.lang === 'fr');
    const filter = page.locator('[data-filter]').first();
    if (await filter.count()) {
        await filter.fill('a');
        const count = await page.locator('#' + await filter.getAttribute('data-count')).textContent();
        assert.match(count, /entrées? correspondantes?/, 'the count uses the French plural templates');
    }
});

test('without the pack the page is English, the selector is hidden, and nothing errors', async () => {
    await fresh({saved: 'fr', block: /ddn-languages\.js|languages\/fr\.js/});
    await page.goto(home());
    assert.equal((await navText())[0], 'Gallery');
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
    assert.ok(!(await page.locator('.site-language').isVisible()));
    assert.deepEqual(errors.filter(message => !/ddn-languages|Failed to load/i.test(message)), []);
});

test('with Italian shown, the selector lists the language shown alone and the others with their Italian names', async () => {
    await fresh();
    await page.goto(home('?lang=it'));
    await page.waitForFunction(() => document.documentElement.lang === 'it');
    const options = await page.locator('[data-site-language] option').allTextContents();
    assert.ok(options.includes('Italiano'), 'the language shown, by its own name alone: ' + options.join('|'));
    assert.ok(options.includes('English (inglese)') && options.includes('Français (francese)'), options.join('|'));
    assert.ok(!options.includes('Italiano (italiano)'));
    await page.locator('[data-site-language]').selectOption('en');
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    const back = await page.locator('[data-site-language] option').allTextContents();
    assert.ok(back.includes('English') && back.includes('Italiano (Italian)'), 'relabelled when the language changes: ' + back.join('|'));
    assert.deepEqual(errors, []);
});
