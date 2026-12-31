// Interface languages (part C): English is unchanged by default; in the pseudo-locale every interface string carries a
// marker (so it is translatable); switching is live; a right-to-left interface mirrors the chrome but not the diagram.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), site = join(root, 'website');
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
const {pseudo} = await import(pathToFileURL(join(root, '.work/builds/sbn/sbn/packages/viewer/src/i18n.js')));
let browser, context, page;
before(async () => { browser = await chromium.launch({headless: true}); });
after(async () => { await context?.close(); await browser?.close(); });
async function fresh(options = {}) {
    await context?.close();
    context = await browser.newContext({viewport: {width: 1600, height: 1000}, colorScheme: 'light', ...options.context});
    if (options.saved) await context.addInitScript(value => { try { localStorage.setItem('sbn.language.v1', value); } catch { /* optional */ } }, options.saved);
    page = await context.newPage();
}
const tool = (mode, lang) => pathToFileURL(join(site, 'tools/index.html')).href + '?' + new URLSearchParams({mode, example: 'examples/basics/62-distribution-charts.sbnd', view: 'histogram', ...(lang ? {lang} : {})});
async function open(url) { await page.goto(url); await page.waitForFunction(() => document.documentElement.dataset.ready === 'true'); await page.waitForTimeout(400); }

/** Interface strings with no pseudo marker: text nodes and aria-label/title/placeholder/alt, outside diagrams, source text and the user's own names. */
// The language menu lists each language by its own name (data, in that language's own spelling), so those names are not interface strings.
const languageNames = JSON.parse(readFileSync(join(root, 'project/sbn/assets/languages/manifest.json'), 'utf8')).languages.map(entry => entry.name);
const unmarked = scope => page.evaluate(({selector, names}) => {
    const skip = el => el.closest('svg, style, script, textarea, input, option, select, .sbn-viewer-stage, .sbn-panel-section > button, [data-sbn-user-content]');
    const shortcut = /^(Ctrl|Alt|Shift|Esc|Escape|Tab|Enter|Delete|F\d+)\b/, seen = new Set();
    const add = text => { text = text.replace(/\s+/g, ' ').trim(); if (/[A-Za-z]{2}/.test(text) && !text.includes('⟦') && !shortcut.test(text) && text !== 'SBN' && text !== 'English' && !names.includes(text) && !/ :: /.test(text)) seen.add(text); };
    const root = selector ? document.querySelector(selector) : document.body;
    if (!root) return ['(missing ' + selector + ')'];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = walker.nextNode());) if (n.parentElement && !skip(n.parentElement)) add(n.nodeValue);
    for (const el of root.querySelectorAll('[aria-label],[title],[placeholder],[alt]')) { if (skip(el)) continue; for (const a of ['aria-label', 'title', 'placeholder', 'alt']) { const v = el.getAttribute(a); if (v) add(v); } }
    return [...seen];
}, {selector: scope, names: languageNames});

test('English is the default: the page is English, left to right, and carries no markers', async () => {
    await fresh({context: {locale: 'en-US'}});
    for (const mode of ['view', 'design', 'verify']) {
        await open(tool(mode));
        assert.equal(await page.evaluate(() => document.documentElement.lang + '/' + document.documentElement.dir), 'en/ltr', mode);
        assert.ok(!(await page.evaluate(() => document.body.innerText)).includes('⟦'), mode + ' has no pseudo markers');
    }
});

test('in the pseudo-locale every interface string is marked, so every one can be translated', async () => {
    await fresh();
    for (const mode of ['view', 'design', 'verify']) {
        await open(tool(mode, 'en-XA'));
        assert.equal(await page.evaluate(() => document.documentElement.lang), 'en-XA');
        assert.deepEqual(await unmarked(), [], mode + ': unmarked interface strings');
    }
});

test('every menu, and the dialogs opened from them, are marked in the pseudo-locale', async () => {
    await fresh();
    await open(tool('design', 'en-XA'));
    const tops = await page.locator('.app-menubar > .app-menu-host > button').all();
    assert.ok(tops.length >= 5, 'the menu bar has its menus');
    for (const top of tops) {
        await top.click();
        assert.deepEqual(await unmarked('.app-menubar'), [], 'menu ' + await top.textContent());
        for (const sub of await page.locator('.app-menu [aria-haspopup]').all()) { try { await sub.click({timeout: 500}); } catch { /* hidden */ } }
        assert.deepEqual(await unmarked('.app-menubar'), [], 'submenus of ' + await top.textContent());
        await page.keyboard.press('Escape');
    }
    // Dialogs open on demand: the Display dialog (View menu) and the keyboard shortcuts (Help menu).
    for (const [menu, english] of [[3, 'Display…'], [6, 'Keyboard shortcuts']]) {
        await page.locator('.app-menubar > .app-menu-host > button').nth(menu).click();
        const entry = page.getByRole('menuitem', {name: pseudo(english), exact: true});
        assert.equal(await entry.count(), 1, 'menu item ' + english);
        await entry.click();
        await page.waitForSelector('[role=dialog]');
        assert.deepEqual(await unmarked('[role=dialog]'), [], 'dialog ' + english);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
    }
});

test('switching language is live, is remembered, and the saved choice wins over the address', async () => {
    await fresh();
    await open(tool('design', 'en-XA'));
    assert.ok((await page.evaluate(() => document.body.innerText)).includes('⟦'));
    const view = page.locator('.app-menubar > .app-menu-host > button').nth(3);
    await view.click();
    await page.getByRole('menuitem', {name: pseudo('Language'), exact: true}).click();
    await page.getByRole('menuitemradio', {name: 'English'}).click();
    await page.waitForFunction(() => !document.body.innerText.includes('⟦'), null, {timeout: 15000}).catch(() => undefined); // relabelling is immediate; this only tolerates a loaded machine
    assert.equal(await page.evaluate(() => document.documentElement.lang + '/' + document.documentElement.dir), 'en/ltr');
    assert.ok(!(await page.evaluate(() => document.body.innerText)).includes('⟦'), 'all interface text is English again, without a reload');
    assert.equal(await page.evaluate(() => localStorage.getItem('sbn.language.v1')), 'en');
    await fresh({saved: 'en-XA'});
    await open(tool('design', 'en'));
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en-XA', 'the saved choice wins over ?lang=');
});

test('a right-to-left interface mirrors the chrome but not the diagram or the source', async () => {
    await fresh();
    await open(tool('design', 'ar-XB'));
    assert.equal(await page.evaluate(() => document.documentElement.dir), 'rtl');
    const directions = await page.evaluate(() => ({
        stage: getComputedStyle(document.querySelector('.sbn-viewer-stage')).direction,
        source: getComputedStyle(document.querySelector('#sbn-source')).direction,
        chrome: getComputedStyle(document.querySelector('.app-menubar')).direction,
    }));
    assert.deepEqual(directions, {stage: 'ltr', source: 'ltr', chrome: 'rtl'});
});

// The website's own page text (keys c.* and gallery.*), in every language the manifest says carries it. English stays the fallback.
const pageText = locale => JSON.parse(readFileSync(join(root, 'project/sbn/assets/languages', locale, 'content.json'), 'utf8'));
for (const locale of JSON.parse(readFileSync(join(root, 'project/sbn/assets/languages/manifest.json'), 'utf8')).languages.filter(entry => entry.content).map(entry => entry.locale)) {
    test(`the home page and the gallery show their text in ${locale}, and English again when switched back`, async () => {
        await fresh({saved: locale});
        await page.goto(pathToFileURL(join(site, 'index.html')).href);
        const key = await page.locator('h1[data-sbn-i18n-html]').first().getAttribute('data-sbn-i18n-html');
        const english = await page.locator('h1[data-sbn-i18n-html]').first().evaluate(node => node.dataset.sbnDefaultHtml);
        await page.waitForFunction(k => document.querySelector(`[data-sbn-i18n-html="${k}"]`)?.dataset.sbnDefaultHtml !== undefined && document.documentElement.lang !== 'en', key);
        assert.equal(await page.locator('h1[data-sbn-i18n-html]').first().innerHTML(), pageText(locale)[key]);
        assert.notEqual(pageText(locale)[key], english ?? '');
        // The gallery's cards are drawn by a script, so their names are translated after they appear.
        await page.goto(pathToFileURL(join(site, 'gallery/index.html')).href);
        await page.waitForFunction(() => document.querySelectorAll('figure').length ===249);
        const texts = pageText(locale);
        await page.waitForFunction(([id, text]) => document.querySelector(`[data-sbn-i18n="gallery.${id}.name"]`)?.textContent === text, ['uml.sequence@1', texts['gallery.uml.sequence@1.name']]);
        assert.equal(await page.locator('[data-sbn-i18n="gallery.look.night"]').first().textContent(), texts['gallery.look.night']);
        await page.selectOption('[data-site-language]', 'en');
        await page.waitForFunction(() => document.documentElement.lang === 'en');
        assert.equal(await page.locator('[data-sbn-i18n="gallery.look.night"]').first().textContent(), 'Night');
    });
}
