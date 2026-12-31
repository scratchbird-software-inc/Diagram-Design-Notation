// The download buttons in another language show the language's words with the size read from the page.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), site = join(root, 'website');
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
const german = JSON.parse(readFileSync(join(root, 'project/ddn/assets/languages/de/content.json'), 'utf8'));
let browser, context;
before(async () => { browser = await chromium.launch({headless: true}); });
after(async () => { await context?.close(); await browser?.close(); });

test('a translated download button shows the size of the file, and the English button is unchanged', async () => {
    context = await browser.newContext({viewport: {width: 1400, height: 1000}, locale: 'en-US'});
    const page = await context.newPage(), errors = []; page.on('pageerror', error => errors.push(error.message));
    const url = pathToFileURL(join(site, 'download/index.html')).href;
    await page.goto(url); await page.waitForFunction(() => document.documentElement.dataset.ready === 'true' || document.readyState === 'complete');
    const english = await page.locator('.pg-pack-actions[data-ddn-params]').evaluateAll(list => list.map(p => [p.dataset.ddnI18nHtml, JSON.parse(p.dataset.ddnParams).size, p.querySelector('a').textContent]));
    assert.ok(english.length >= 4);
    for (const [, value, text] of english) assert.equal(text, 'Download ' + value);
    await page.goto(url + '?lang=de'); await page.waitForFunction(() => document.documentElement.lang === 'de');
    const shown = await page.locator('.pg-pack-actions[data-ddn-params]').evaluateAll(list => list.map(p => [p.dataset.ddnI18nHtml, JSON.parse(p.dataset.ddnParams).size, p.querySelector('a').textContent]));
    for (const [key, value, text] of shown) {
        assert.ok(german[key], 'German has the button');
        assert.equal(text, german[key].replace('{size}', value).replace(/^<a[^>]*>/, '').replace(/<\/a>.*$/, ''));
        assert.ok(text.includes(value) && !text.includes('{size}'), text);
    }
    assert.deepEqual(errors, []); await context.close(); context = undefined;
});
