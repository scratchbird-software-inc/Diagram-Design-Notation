// The map rules reach the people who use the apps, in the three real downloaded utilities: the verifier lists what the rules find, the viewer draws the
// examples and says what is wrong with a source, and the designer lists the verifier's problems under the source.
import {openSample} from './ux-test-helpers.mjs';
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {geoSource, feature, collection, polygon, box} from '../verification/geo-fixtures.mjs';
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
const LAND = collection(feature('A', polygon(box(-20, 10, 30, 25))), feature('B', polygon(box(20, -20, 40, 30))));
const DUPLICATE = geoSource({profile: 'geo.choropleth@1', geography: LAND, rows: [{region: 'A', value: 1}, {region: 'A', value: 2}]});
const OUT_OF_RANGE = geoSource({profile: 'geo.symbols@1', geography: LAND, rows: [{longitude: 200, latitude: 0}, {longitude: 10, latitude: 20}]});
const OPEN_RING = geoSource({geography: collection(feature('Open', polygon([[0, 0], [10, 0], [10, 10], [0, 10]])))});
const UNMATCHED = geoSource({profile: 'geo.choropleth@1', geography: LAND, rows: [{region: 'A', value: 1}, {region: 'Z', value: 2}]});
const example = name => readFile(join(root, `website/examples/basics/${name}.sbnd`), 'utf8');
const EXAMPLES = ['136-map-islands', '137-map-choropleth-inline', '138-map-symbols-sized', '139-map-floor-plan'];
const status = page => page.locator('.sbn-viewer-status');
async function verifyText(t, text) {
    const page = await app(t, 'sbn-verifier');
    await page.locator('#sbn-source').fill(text);
    await page.getByRole('button', {name: 'Verify', exact: true}).click();
    await page.locator('.app-report h2').waitFor();
    return page.locator('.app-report').innerText();
}
async function view(page, text) {
    await page.locator('input[type=file]').first().setInputFiles({name: 'main.sbnd', mimeType: 'text/plain', buffer: Buffer.from(text)});
    await page.locator('.sbn-viewer-stage svg [data-ref]').first().waitFor();
}

test('the verifier lists the map rules with their code and severity', async t => {
    assert.match(await verifyText(t, DUPLICATE), /^error\tSBN-GEO-REGION\t/m);
    assert.match(await verifyText(t, OUT_OF_RANGE), /^error\tSBN-GEO-COORDINATE\t/m);
    const content = await verifyText(t, OPEN_RING);
    assert.match(content, /^valid/, 'the verifier does not read the GeoJSON');
});

test('the verifier accepts the four new examples', async t => {
    for (const name of EXAMPLES) {
        const report = await verifyText(t, await example(name));
        assert.match(report, /^valid/, name);
        assert.doesNotMatch(report, /^(error|warning)\t/m, name);
    }
});

test('the viewer draws the examples: features, the legend, the symbols and the caption', async t => {
    const stage = page => page.locator('.sbn-viewer-stage > svg');
    const islands = await app(t, 'sbn-viewer');
    await view(islands, await example('136-map-islands'));
    assert.ok(await stage(islands).locator('[data-ref]', {hasText: 'equalEarth; 4 geographic features; outlines are geographic boundaries.'}).count() > 0);
    assert.ok(await stage(islands).locator('[data-ref] path[stroke-opacity]').count() >= 1, 'the graticule');
    const choropleth = await app(t, 'sbn-viewer');
    await view(choropleth, await example('137-map-choropleth-inline'));
    assert.ok(await stage(choropleth).locator('[data-ref]', {hasText: '45 → 310 thousand visitors'}).count() > 0);
    const symbols = await app(t, 'sbn-viewer');
    await view(symbols, await example('138-map-symbols-sized'));
    assert.ok(await stage(symbols).locator('[data-ref] ellipse').count() >= 7, 'four harbours and the three circles of the scale');
    const plan = await app(t, 'sbn-viewer');
    await view(plan, await example('139-map-floor-plan'));
    assert.ok(await stage(plan).locator('[data-ref]', {hasText: 'cartesian; 3 x/y features (y up); symbol area encodes people.'}).count() > 0);
    for (const page of [islands, choropleth, symbols, plan]) assert.doesNotMatch(await status(page).innerText(), /error|cannot|must|require/i);
});

test('the viewer says what is wrong with a map, or what does not match', async t => {
    for (const [text, message, waits] of [
        [DUPLICATE, /Choropleth keys must be unique with finite values\./, /Partial display/],
        [OUT_OF_RANGE, /Geographic symbols require valid lon\/lat and nonnegative finite size\./, /Partial display/],
        [OPEN_RING, /GeoJSON polygon rings must be closed with at least four coordinates\./, /Partial display/],
        [UNMATCHED, /No record matches feature B\./, /No record matches/],
    ]) {
        const page = await app(t, 'sbn-viewer');
        await view(page, text);
        await page.waitForFunction(pattern => new RegExp(pattern).test(document.querySelector('.sbn-viewer-status')?.textContent ?? ''), waits.source);
        assert.match(await status(page).innerText(), message);
    }
});

test('the designer lists the verifier problems of a map and applies a source that has none', async t => {
    const bad = await app(t, 'sbn-visual-designer');
    await openSample(bad);
    await bad.locator('#sbn-source').fill(DUPLICATE);
    await bad.locator('.app-diagnostics').getByRole('listitem').first().waitFor();
    assert.match(await bad.locator('.app-diagnostics').innerText(), /region keys must be present and unique/i);
    const good = await app(t, 'sbn-visual-designer');
    await openSample(good);
    await good.locator('#sbn-source').fill(await example('138-map-symbols-sized'));
    await good.waitForFunction(() => /symbol area encodes cargo|1 view/.test(document.querySelector('.sbn-viewer-stage')?.textContent ?? ''), null, {timeout: 20000});
    assert.equal(await good.locator('.app-diagnostics').getByRole('listitem').count(), 0);
});
