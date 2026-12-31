// The website header has two rows on wide screens: the first holds the logo, the five menu groups, the search, the language and
// the theme selectors; the second holds the licence line and the designer button. In every translated language the first row must
// not wrap (its parts sit on one line, the five group labels each on one line) and nothing may overflow sideways.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
            const box = selector => document.querySelector(selector).getBoundingClientRect();
            const middle = selector => { const r = box(selector); return Math.round(r.top + r.height / 2); };
            const groups = [...document.querySelectorAll('.site-header .nav-group > summary')].map(summary => summary.getBoundingClientRect());
            const bar = box('.site-header .bar'), second = box('.site-header .project-bar');
            return {
                word: middle('.site-header .wordmark'), nav: middle('.site-nav'), controls: middle('.header-controls'), bar: Math.round(bar.top + bar.height / 2), barHeight: Math.round(bar.height),
                groupCount: groups.length, groupLines: new Set(groups.map(r => Math.round(r.top))).size, groupHeight: Math.round(Math.max(...groups.map(r => r.height))),
                secondTop: Math.round(second.top), barBottom: Math.round(bar.bottom), overflow: document.documentElement.scrollWidth > innerWidth,
            };
        });
    } finally { await page.close(); }
}
// English and every language in the manifest (the long German, Russian, Polish and Hindi labels are the hard cases).
for (const lang of ['en', ...JSON.parse(readFileSync(join(root, 'project/sbn/assets/languages/manifest.json'), 'utf8')).languages.map(entry => entry.locale)]) {
    test(`header: first row does not wrap at 1440px and 1280px in ${lang}`, async () => {
        for (const width of [1440, 1280]) {
            const found = await layout(lang, width), note = `at ${width} in ${lang}: ${JSON.stringify(found)}`;
            assert.equal(found.groupCount, 5, 'five menu groups ' + note);
            assert.equal(found.groupLines, 1, 'the five group labels sit on one line ' + note);
            assert.ok(found.groupHeight < 56, 'each group label is one line high ' + note);
            for (const part of ['word', 'nav', 'controls']) assert.ok(Math.abs(found[part] - found.bar) < 30, `${part} is on the first row ` + note);
            assert.ok(found.barHeight < 110, 'the first row is one row high ' + note);
            assert.ok(found.secondTop >= found.barBottom - 1, 'the licence line and designer button are on a second row ' + note);
            assert.equal(found.overflow, false, 'no sideways scroll ' + note);
        }
    });
}
