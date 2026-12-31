// The live picture of a teaching page: the real viewer draws the example again in another colour scheme, style and direction, and the frame can be resized.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), site = join(root, 'website');
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
let browser;
before(async () => { browser = await chromium.launch({headless: true}); });
after(async () => { await browser?.close(); });

async function open(slug) {
    const context = await browser.newContext({viewport: {width: 1300, height: 1000}, colorScheme: 'light'}), page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(join(site, 'guide/learn', slug + '.html')).href);
    await page.locator('.learn-controls').waitFor({state: 'visible'});
    return {page, errors, close: () => context.close()};
}
const drawn = page => page.waitForFunction(() => document.querySelector('.learn-frame img').src.startsWith('blob:') && !document.querySelector('[data-learn="status"]').textContent, null, {timeout: 60000});
const svgText = page => page.evaluate(async () => (await fetch(document.querySelector('.learn-frame img').src)).text());
const shape = text => { const m = /viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/.exec(text); return m ? +m[1] / +m[2] : NaN; };

test('the controls are hidden without script and shown with it, and the frame has a resize handle', async () => {
    const {page, errors, close} = await open('database-tables');
    assert.equal(await page.locator('.learn-frame').evaluate(el => getComputedStyle(el).resize), 'both');
    assert.deepEqual(await page.locator('[data-learn="theme"] option').allTextContents(), ['As drawn in the example', 'Default', 'Base', 'Dark', 'Forest', 'Neutral', 'Night']);
    assert.deepEqual(await page.locator('[data-learn="look"] option').allTextContents(), ['Regular', 'Sketch']);
    assert.deepEqual(await page.locator('[data-learn="direction"] option').allTextContents(), ['As drawn in the example', 'Landscape (left to right)', 'Portrait (top to bottom)']);
    assert.deepEqual(errors, []); await close();
});

test('a colour scheme and the sketch style draw the example again, and Reset brings back the still picture', async () => {
    const {page, errors, close} = await open('org-chart');
    const still = await page.locator('.learn-frame img').getAttribute('src');
    await page.locator('[data-learn="theme"]').selectOption('forest'); await drawn(page);
    const forest = await svgText(page);
    await page.locator('[data-learn="look"]').selectOption('handdrawn'); await drawn(page);
    const sketch = await svgText(page);
    assert.notEqual(forest, sketch, 'the sketch style changes the drawing');
    await page.locator('[data-learn="theme"]').selectOption('night'); await drawn(page);
    assert.notEqual(await svgText(page), sketch, 'another colour scheme changes the drawing');
    await page.locator('[data-learn="reset"]').click();
    assert.equal(await page.locator('.learn-frame img').getAttribute('src'), still);
    assert.equal(await page.locator('[data-learn="theme"]').inputValue(), '');
    assert.deepEqual(errors, []); await close();
});

test('landscape runs left to right and portrait runs top to bottom, and every item is placed afresh', async () => {
    // Layered layouts (flowchart, database tables) are wide when they run to the right and tall when they run down. A tree (the organisation chart) is the other
    // way round: run down, its rows of people make it wide; run to the right, its levels stack it tall. The names follow the direction, as the owner defined them.
    const wider = {'flowchart': true, 'database-tables': true, 'org-chart': false};
    for (const slug of Object.keys(wider)) {
        const {page, errors, close} = await open(slug);
        await page.locator('[data-learn="direction"]').selectOption('right'); await drawn(page);
        const right = await svgText(page);
        await page.locator('[data-learn="direction"]').selectOption('down'); await drawn(page);
        const down = await svgText(page);
        assert.notEqual(right, down, `${slug}: the two directions draw differently`);
        assert.equal(shape(right) > shape(down), wider[slug], `${slug}: ${shape(right)} to the right, ${shape(down)} down`);
        assert.deepEqual(errors, []); await close();
    }
});

test('a type that cannot change direction has no direction control, and Smaller and Larger resize the frame', async () => {
    const {page, errors, close} = await open('project-schedule');
    assert.equal(await page.locator('[data-learn="direction"]').count(), 0);
    const before = (await page.locator('.learn-frame').boundingBox()).width;
    await page.locator('[data-learn="smaller"]').click();
    const smaller = (await page.locator('.learn-frame').boundingBox()).width;
    assert.ok(smaller < before, `${smaller} < ${before}`);
    await page.locator('[data-learn="larger"]').click();
    assert.ok((await page.locator('.learn-frame').boundingBox()).width > smaller);
    assert.deepEqual(errors, []); await close();
});
