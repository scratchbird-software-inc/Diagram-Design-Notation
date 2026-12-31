// The panel rules reach the people who use the apps, in the three real downloaded utilities: the verifier lists what the rules find, the viewer draws the
// examples and says what is wrong with a source, and the designer lists the verifier's problems under the source.
import {openSample} from './ux-test-helpers.mjs';
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {panelSource} from '../verification/panel-fixtures.mjs';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const distribution = process.env.SBN_SBN_DISTRIBUTION ?? join(root, '.work/builds/sbn-distribution');
const {chromium} = await import(pathToFileURL(join(process.env.SBN_PLAYWRIGHT_ROOT ?? join(root, '.work/tools/browser/node_modules/playwright'), 'index.mjs')));
let browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});
async function app(t, name) {
    const context = await browser.newContext({viewport: {width: 1440, height: 1000}}), errors = [], network = [];
    t.after(async () => {await context.close(); assert.deepEqual(errors, []); assert.deepEqual(network, []);});
    await context.route(/^https?:\/\//, route => {network.push(route.request().url()); return route.abort();});
    const page = await context.newPage(); page.setDefaultTimeout(10000);
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(join(distribution, 'complete', name + '.html')).href);
    await page.waitForFunction(() => !!window.SBN && !!document.querySelector('#sbn-source'));
    return page;
}
const A = {key: 'a', title: 'A', row: 0, column: 0, items: [{title: 'x', text: 'one'}]}, B = {key: 'b', title: 'B', row: 0, column: 1, items: [{title: 'y'}]};
const OVERLAP = panelSource({list: [A, {...B, column: 0}], options: {columns: 2}});
const OUTSIDE = panelSource({list: [{...A, column: 1, colspan: 2}], options: {columns: 2}});
const MISSING = panelSource({profile: 'canvas.lean@1', list: [{key: 'problem', title: 'Problem', items: [{title: 'a'}]}, {key: 'solution', title: 'Solution', items: [{title: 'b'}]}]});
const PYRAMID = panelSource({profile: 'panels.pyramid@1', options: {columns: 1}, list: [0, 1].map(i => ({key: 'b' + i, title: 'Band ' + i, row: i, column: 0}))});
const example = name => readFile(join(root, `website/examples/basics/${name}.sbnd`), 'utf8');
const EXAMPLES = ['140-panels-notes', '141-panels-composed-chart', '142-canvas-pest-notes', '143-venn-three-sets', '144-panels-grid-styled'];
const BAD_GRID = panelSource({list: [A, B], options: {columns: 2, grid: {column_width: {mode: 'auto', min: 400, max: 100}}}});
const BAD_CELL = panelSource({list: [A, B], options: {columns: 2, grid: {cells: [{id: 'nowhere', background: '#fee2e2'}]}}});
const status = page => page.locator('.sbn-viewer-status');
async function verifyText(t, text, level) {
    const page = await app(t, 'sbn-verifier');
    await page.locator('#sbn-source').fill(text);
    if (level) await page.getByLabel('Verification level', {exact: true}).selectOption(level);
    await page.getByRole('button', {name: 'Verify', exact: true}).click();
    await page.locator('.app-report h2').waitFor();
    return page.locator('.app-report').innerText();
}
async function view(page, text) {
    await page.locator('input[type=file]').first().setInputFiles({name: 'main.sbnd', mimeType: 'text/plain', buffer: Buffer.from(text)});
    await page.locator('.sbn-viewer-stage svg [data-ref]').first().waitFor();
}

test('the verifier lists the panel rules with their code and severity', async t => {
    assert.match(await verifyText(t, OVERLAP), /^error\tSBN-PANEL-OVERLAP\t/m);
    assert.match(await verifyText(t, OUTSIDE), /^error\tSBN-PANEL-BOUNDS\t/m);
    assert.match(await verifyText(t, MISSING), /^valid/, 'a missing block is found at the review level');
    assert.match(await verifyText(t, BAD_GRID), /^error\tSBN-GRID-SIZE\t/m);
    assert.match(await verifyText(t, BAD_CELL), /^error\tSBN-GRID-CELL\t/m);
});

test('the verifier accepts the five new examples', async t => {
    for (const name of EXAMPLES) {
        const report = await verifyText(t, await example(name));
        assert.match(report, /^valid/, name);
        assert.doesNotMatch(report, /^(error|warning)\t/m, name);
    }
});

test('the viewer draws the examples: panels, a pest canvas, a chart inside a panel and a Venn diagram', async t => {
    const stage = page => page.locator('.sbn-viewer-stage > svg');
    const notes = await app(t, 'sbn-viewer');
    await view(notes, await example('140-panels-notes'));
    for (const label of ['Goals', 'Risks', 'Dependencies', 'Plan', 'Ship the beta']) assert.ok(await stage(notes).locator('[data-ref]', {hasText: label}).count() > 0, label);
    const composed = await app(t, 'sbn-viewer');
    await view(composed, await example('141-panels-composed-chart'));
    assert.ok(await stage(composed).locator('[data-ref]', {hasText: 'Orders per day'}).count() > 0);
    assert.ok(await stage(composed).locator('[data-ref] rect').count() >= 8, 'the bars of the chart are drawn inside the panel');
    const pest = await app(t, 'sbn-viewer');
    await view(pest, await example('142-canvas-pest-notes'));
    for (const label of ['Political', 'Technological', 'Permits']) assert.ok(await stage(pest).locator('[data-ref]', {hasText: label}).count() > 0, label);
    const venn = await app(t, 'sbn-viewer');
    await view(venn, await example('143-venn-three-sets'));
    assert.ok(await stage(venn).locator('[data-ref] ellipse').count() >= 3, 'three circles');
    const styled = await app(t, 'sbn-viewer');
    await view(styled, await example('144-panels-grid-styled'));
    assert.ok(await stage(styled).locator('[data-ref] rect[fill="#1e3a8a"]').count() >= 3, 'the three headers have their band');
    assert.ok(await stage(styled).locator('[data-ref] rect[fill="#f1f5f9"]').count() >= 1, 'the second row is striped');
    for (const page of [notes, composed, pest, venn, styled]) assert.doesNotMatch(await status(page).innerText(), /error|cannot|must|require/i);
});

test('the viewer says what is wrong with a panel view', async t => {
    for (const [text, message] of [[OVERLAP, /Panel grid cells overlap\./], [OUTSIDE, /Panel bounds or spans are outside the declared grid\./], [MISSING, /Required canvas panels are missing\./], [PYRAMID, /Pyramid requires three to five contiguous one-column bands\./], [BAD_GRID, /A grid size has its minimum above its maximum\./], [BAD_CELL, /A grid cell names a panel that is not in the grid\./]]) {
        const page = await app(t, 'sbn-viewer');
        await view(page, text);
        await page.waitForFunction(() => /Partial display/.test(document.querySelector('.sbn-viewer-status')?.textContent ?? ''));
        assert.match(await status(page).innerText(), message);
    }
});

test('the designer lists the verifier problems of a panel view and applies a source that has none', async t => {
    const bad = await app(t, 'sbn-visual-designer');
    await openSample(bad);
    await bad.locator('#sbn-source').fill(OVERLAP);
    await bad.locator('.app-diagnostics').getByRole('listitem').first().waitFor();
    assert.match(await bad.locator('.app-diagnostics').innerText(), /Panel cells cannot overlap/i);
    const good = await app(t, 'sbn-visual-designer');
    await openSample(good);
    await good.locator('#sbn-source').fill(await example('140-panels-notes'));
    await good.waitForFunction(() => /1 view/.test(document.querySelector('.sbn-viewer-stage')?.textContent ?? '') || document.querySelectorAll('.sbn-viewer-stage svg [data-ref]').length > 5, null, {timeout: 20000});
    assert.equal(await good.locator('.app-diagnostics').getByRole('listitem').count(), 0);
});
