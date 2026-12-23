// Gallery tiles are as tall as their pictures, and wide pictures get wide tiles: a picture at least 2.4 times wider than tall
// spans two columns and at least 3.4 spans three, never more than the columns that fit (three on a desktop, two on a tablet,
// one on a phone). Tiles never overlap, and the page never scrolls sideways.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), site = join(root, 'website');
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
const ratios = JSON.parse(readFileSync(join(site, 'assets/gallery-ratios.js'), 'utf8').replace(/^[\s\S]*?=/, '').replace(/;\s*$/, ''));
const catalogue = JSON.parse(readFileSync(join(site, 'gallery/catalogue.json'), 'utf8'));
const idOf = id => 'profile-' + id.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
const first = test => catalogue.profiles.find(item => test(ratios[item.svg]));
const banner = first(r => r >= 3.4), wide = first(r => r >= 2.4 && r < 3.4), normal = first(r => r >= 0.8 && r < 1.6);
let browser;
before(async () => { browser = await chromium.launch({headless: true}); });
after(async () => { await browser?.close(); });
async function tiles(width) {
    const page = await browser.newPage({viewport: {width, height: 900}});
    try {
        await page.goto(pathToFileURL(join(site, 'gallery/index.html')).href + '?lang=en');
        await page.waitForFunction(count => document.querySelectorAll('.gallery-grid.fitted > figure').length === count, catalogue.profiles.length);
        await page.waitForTimeout(400);
        return await page.evaluate(() => ({
            overflow: document.documentElement.scrollWidth > innerWidth,
            tiles: [...document.querySelectorAll('.gallery-grid.fitted > figure')].map(figure => {
                const r = figure.getBoundingClientRect(), grid = figure.parentElement.getBoundingClientRect();
                return {id: figure.id, left: r.left, right: r.right, top: r.top + scrollY, bottom: r.bottom + scrollY, gridId: figure.parentElement.closest('section')?.id, columns: getComputedStyle(figure.parentElement).gridTemplateColumns.split(' ').length, gridWidth: grid.width, width: r.width};
            }),
        }));
    } finally { await page.close(); }
}
const spanOf = (tile, one) => Math.round((tile.width + 16) / (one + 16));
for (const [width, columns] of [[1440, 3], [800, 2], [390, 1]]) {
    test(`gallery tiles span by shape and never overlap at ${width}px`, async () => {
        const {overflow, tiles: all} = await tiles(width);
        assert.equal(overflow, false, 'no sideways scroll');
        assert.ok(all.every(tile => tile.columns === columns), `${columns} columns at ${width}px`);
        const byId = Object.fromEntries(all.map(tile => [tile.id, tile]));
        const one = tile => (tile.gridWidth - 16 * (columns - 1)) / columns;
        const expectedSpan = ratio => Math.min(columns, ratio >= 3.4 ? 3 : ratio >= 2.4 ? 2 : 1);
        for (const item of catalogue.profiles) {
            const tile = byId[idOf(item.id)];
            assert.ok(tile, item.id + ' has a tile');
            assert.equal(spanOf(tile, one(tile)), expectedSpan(ratios[item.svg]), `${item.id} (ratio ${ratios[item.svg]}) spans ${expectedSpan(ratios[item.svg])} at ${width}px`);
        }
        if (width === 1440) {
            assert.equal(spanOf(byId[idOf(banner.id)], one(byId[idOf(banner.id)])), 3, 'a banner spans 3');
            assert.equal(spanOf(byId[idOf(wide.id)], one(byId[idOf(wide.id)])), 2, 'a very wide tile spans 2');
            assert.equal(spanOf(byId[idOf(normal.id)], one(byId[idOf(normal.id)])), 1, 'a normal tile spans 1');
        }
        const sections = Object.groupBy(all, tile => tile.gridId);
        for (const [group, members] of Object.entries(sections)) for (let i = 0; i < members.length; i++) for (let j = i + 1; j < members.length; j++) {
            const a = members[i], b = members[j];
            const apart = a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1;
            assert.ok(apart, `${a.id} and ${b.id} overlap in ${group}`);
        }
    });
}
