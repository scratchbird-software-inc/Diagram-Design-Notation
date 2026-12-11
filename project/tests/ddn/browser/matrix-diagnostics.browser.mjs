// The matrix rules reach the people who use the apps, in the three real downloaded utilities: the verifier lists what the rules find, the designer
// and the viewer draw the failing cell in red and say what is wrong, and the viewer draws the examples that use the rules.
import {openSample} from './ux-test-helpers.mjs';
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {matrixSource, val} from '../verification/matrix-fixtures.mjs';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const distribution = process.env.DDN_DDN_DISTRIBUTION ?? join(root, '.work/builds/ddn-distribution');
const {chromium} = await import(pathToFileURL(join(process.env.DDN_PLAYWRIGHT_ROOT ?? join(root, '.work/tools/browser/node_modules/playwright'), 'index.mjs')));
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
    await page.waitForFunction(() => !!window.DDN && !!document.querySelector('#ddn-source'));
    return page;
}
const REL = {kind: 'relations', rows: ['Billing', 'Orders'], columns: ['Ledger', 'Stock']};
const BAD_SUM = matrixSource({...REL, cells: [[0, 0, val('x'), 'a'], [0, 0, val('y'), 'b'], [1, 1, val('feeds'), 'swapped', 'reversed']], options: {duplicates: 'sum'}});
const WARNING_ONLY = matrixSource({...REL, cells: [[0, 0, val('uses'), 'ok'], [1, 1, val('feeds'), 'swapped', 'reversed']]});
const NAMED = matrixSource({kind: 'heatmap', rows: ['North'], columns: ['Q1', 'Q2'], cells: [[0, 0, val(1), 'a'], [0, 1, val(4), 'b']], options: {value: 'value', encoding: {mode: 'numeric', colors: ['red', 'blue']}}});
const outlines = page => page.locator('.ddn-viewer-stage svg rect[stroke="#dc2626"]');
const status = page => page.locator('.ddn-viewer-status');
async function verifyText(t, text) {
    const page = await app(t, 'ddn-verifier');
    await page.locator('#ddn-source').fill(text);
    await page.getByRole('button', {name: 'Verify', exact: true}).click();
    await page.locator('.app-report h2').waitFor();
    return page.locator('.app-report').innerText();
}
async function view(page, text) {
    await page.locator('input[type=file]').first().setInputFiles({name: 'main.ddn', mimeType: 'text/plain', buffer: Buffer.from(text)});
    await page.locator('.ddn-viewer-stage svg [data-ref]').first().waitFor();
}

test('the verifier lists each matrix rule with its code and severity', async t => {
    const sum = await verifyText(t, BAD_SUM);
    assert.match(sum, /^error\tDDN-MATRIX-SUM\tSummed cells require finite numbers/m);
    assert.match(sum, /^warning\tDDN-MATRIX-RELATION\tA relation is ignored/m);
    assert.match(sum, /^invalid/);
    const warning = await verifyText(t, WARNING_ONLY);
    assert.match(warning, /^warning\tDDN-MATRIX-RELATION/m);
    assert.doesNotMatch(warning, /^error/m);
    assert.match(warning, /^valid/);
    assert.match(await verifyText(t, NAMED), /^error\tDDN-MATRIX-COLORS\tHeatmap colors must be #rgb or #rrggbb/m);
});

test('the verifier accepts the three new examples', async t => {
    for (const name of ['129-matrix-merged-readings', '130-matrix-risk-heatmap', '131-matrix-latest-reading']) {
        const report = await verifyText(t, await readFile(join(root, `website/examples/basics/${name}.ddn`), 'utf8'));
        assert.match(report, /^valid/, name);
        assert.doesNotMatch(report, /^(error|warning)\t/m, name);
    }
});

test('the viewer says what is wrong with a matrix and outlines the failing cell, which shows a dash', async t => {
    const page = await app(t, 'ddn-viewer');
    await view(page, BAD_SUM);
    await page.waitForFunction(() => document.querySelectorAll('.ddn-viewer-stage svg rect[stroke="#dc2626"]').length === 1);
    const text = await status(page).innerText();
    assert.match(text, /Relation swapped is ignored: its first endpoint must be a row and its second a column\./);
    assert.match(text, /Summed matrix cells require finite numbers without string coercion\./);
    assert.match(await outlines(page).first().locator('xpath=ancestor::*[@data-ref][1]').innerHTML(), /—/);
});

test('the viewer reports a relation that is ignored without outlining anything', async t => {
    const page = await app(t, 'ddn-viewer');
    await view(page, WARNING_ONLY);
    await page.waitForFunction(() => /ignored/.test(document.querySelector('.ddn-viewer-status')?.textContent ?? ''));
    assert.equal(await outlines(page).count(), 0);
});

test('the viewer draws the three new examples with cells at most 160 wide and nothing outlined', async t => {
    for (const [name, text, grid] of [['129-matrix-merged-readings', '5', 12], ['130-matrix-risk-heatmap', 'high · 9', 16], ['131-matrix-latest-reading', '2.0.1', 6]]) await t.test(name, async t => {
        const page = await app(t, 'ddn-viewer');
        await view(page, await readFile(join(root, `website/examples/basics/${name}.ddn`), 'utf8'));
        const stage = page.locator('.ddn-viewer-stage > svg');
        assert.ok(await stage.locator('[data-ref]', {hasText: text}).count() > 0, name);
        assert.equal(await outlines(page).count(), 0, name);
        const widths = await stage.locator('[data-ref] rect').evaluateAll(list => list.map(r => Number(r.getAttribute('width'))));
        assert.equal(widths.filter(w => w === 160).length, grid, name + JSON.stringify(widths)); // every cell and column heading, none wider
        assert.ok(widths.every(w => w === 160 || w === 230 || w < 160 || w > 500), name + JSON.stringify(widths));
    });
});

test('the designer lists the verifier problems of the source, and applies a source that has only a warning', async t => {
    const bad = await app(t, 'ddn-visual-designer');
    await openSample(bad);
    await bad.locator('#ddn-source').fill(BAD_SUM);
    await bad.locator('.app-diagnostics').getByRole('listitem').first().waitFor();
    assert.match(await bad.locator('.app-diagnostics').innerText(), /Summed cells require finite numbers/);
    assert.match(await bad.locator('.app-status').innerText(), /Summed cells require finite numbers/);
    assert.equal(await outlines(bad).count(), 0, 'a source with a verifier error is not applied to the drawing');
    const warn = await app(t, 'ddn-visual-designer');
    await openSample(warn);
    await warn.locator('#ddn-source').fill(WARNING_ONLY);
    await warn.waitForFunction(() => /ignored/.test(document.querySelector('.ddn-viewer-status')?.textContent ?? ''), null, {timeout: 20000});
    assert.equal(await outlines(warn).count(), 0);
});
