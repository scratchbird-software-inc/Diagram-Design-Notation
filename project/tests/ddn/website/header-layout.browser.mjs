// The website header keeps its logo, menu, language and theme selectors on one row on wide screens in every translated
// language (French menu words are longer than English), and on narrower screens the menu drops to its own row below
// the logo and selectors instead of leaving the selectors alone on a second row.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), site = join(root, 'website');
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
let browser;
before(async () => { browser = await chromium.launch({headless: true}); });
after(async () => { await browser?.close(); });
async function layout(lang, width) {
    const page = await browser.newPage({viewport: {width, height: 800}});
    try {
        await page.goto(pathToFileURL(join(site, 'index.html')).href);
        await page.waitForFunction(() => document.querySelector('[data-site-language]')?.options.length > 1);
        if (lang !== 'en') { await page.selectOption('[data-site-language]', lang); await page.waitForFunction(l => document.documentElement.lang === l, lang); }
        return await page.evaluate(() => {
            const top = selector => Math.round(document.querySelector(selector).getBoundingClientRect().top);
            return {word: top('.site-header .wordmark'), nav: top('.site-nav'), controls: top('.header-controls'), overflow: document.documentElement.scrollWidth > innerWidth};
        });
    } finally { await page.close(); }
}
for (const lang of ['en', 'fr', 'de', 'es', 'ja']) {
    test(`header is one row at 1440px and tidy at 1280px in ${lang}`, async () => {
        const wide = await layout(lang, 1440);
        assert.ok(Math.abs(wide.nav - wide.controls) < 12 && Math.abs(wide.nav - wide.word) < 24, `one row at 1440: ${JSON.stringify(wide)}`);
        assert.equal(wide.overflow, false, 'no sideways scroll at 1440');
        const narrow = await layout(lang, 1280);
        assert.ok(Math.abs(narrow.controls - narrow.word) < 24 && narrow.nav > narrow.controls + 20, `menu on its own row at 1280: ${JSON.stringify(narrow)}`);
        assert.equal(narrow.overflow, false, 'no sideways scroll at 1280');
    });
}
