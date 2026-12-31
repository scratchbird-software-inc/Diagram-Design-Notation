// The timeline rules reach the people who use the apps, in the three real downloaded utilities: the verifier lists what the rules find, the viewer draws the
// examples and says what is wrong with a source, and the designer lists the verifier's problems under the source.
import {openSample} from './ux-test-helpers.mjs';
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {timelineSource, D} from '../verification/timeline-fixtures.mjs';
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
const PLAN = [D('Design', '2026-01-05', '2026-01-16'), D('Build', '2026-01-12', '2026-02-13')];
const BACKWARDS = timelineSource({rows: [D('Backwards', '2026-05-10', '2026-05-01')]});
const ZONE = timelineSource({rows: PLAN, options: {timezone: 'Mars/Olympus'}});
const OUTSIDE = timelineSource({rows: PLAN, links: [[2, 3, 'Build before test']], hidden: 1});
const example = name => readFile(join(root, `website/examples/basics/${name}.sbnd`), 'utf8');
const EXAMPLES = ['132-timeline-releases', '133-timeline-zones', '134-timeline-business', '135-timeline-fiscal'];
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

test('the verifier lists the timeline rules with their code and severity', async t => {
    assert.match(await verifyText(t, BACKWARDS), /^error\tSBN-TIMELINE-ORDER\tEnd cannot precede start/m);
    const zone = await verifyText(t, ZONE);
    assert.match(zone, /^warning\tSBN-TIMEZONE-UNKNOWN/m);
    assert.doesNotMatch(zone, /^error/m);
    assert.match(await verifyText(t, OUTSIDE), /^error\tSBN-TIMELINE-DEPENDENCY/m);
});

test('the verifier accepts the four new examples', async t => {
    for (const name of EXAMPLES) {
        const report = await verifyText(t, await example(name));
        assert.match(report, /^valid/, name);
        assert.doesNotMatch(report, /^(error|warning)\t/m, name);
    }
});

test('the viewer draws the examples: the axis, the bars, the milestone and the links', async t => {
    const page = await app(t, 'sbn-viewer');
    await view(page, await example('132-timeline-releases'));
    const stage = page.locator('.sbn-viewer-stage > svg');
    for (const label of ['Design', 'Build', 'Test', 'Launch']) assert.ok(await stage.locator('[data-ref]', {hasText: label}).count() > 0, label);
    assert.ok(await stage.locator('[data-ref] path[d$="Z"][fill]').count() >= 4, 'the arrowheads and the diamond');
    assert.match(await stage.locator('[data-ref]', {hasText: 'Gregorian calendar'}).first().innerHTML(), /UTC/);
    assert.doesNotMatch(await status(page).innerText(), /error|cannot|must/i);
    const zones = await app(t, 'sbn-viewer');
    await view(zones, await example('133-timeline-zones'));
    assert.ok(await zones.locator('.sbn-viewer-stage > svg [data-ref]', {hasText: 'America/New_York'}).count() > 0);
    const fiscal = await app(t, 'sbn-viewer');
    await view(fiscal, await example('135-timeline-fiscal'));
    assert.ok(await fiscal.locator('.sbn-viewer-stage > svg', {hasText: 'FY2027 Q1'}).count() > 0);
    const business = await app(t, 'sbn-viewer');
    await view(business, await example('134-timeline-business'));
    assert.ok(await business.locator('.sbn-viewer-stage > svg [data-ref]', {hasText: 'Business calendar'}).count() > 0);
});

test('the viewer says what is wrong with a timeline', async t => {
    for (const [text, message] of [[BACKWARDS, /Timeline end cannot precede start\./], [ZONE, /Timezone\/date Mars\/Olympus/], [OUTSIDE, /Timeline dependency endpoints must identify one unambiguous displayed record each\./]]) {
        const page = await app(t, 'sbn-viewer');
        await view(page, text);
        await page.waitForFunction(() => /Partial display/.test(document.querySelector('.sbn-viewer-status')?.textContent ?? ''));
        assert.match(await status(page).innerText(), message);
    }
});

test('the designer lists the verifier problems of a timeline and applies a source that has none', async t => {
    const bad = await app(t, 'sbn-visual-designer');
    await openSample(bad);
    await bad.locator('#sbn-source').fill(BACKWARDS);
    await bad.locator('.app-diagnostics').getByRole('listitem').first().waitFor();
    assert.match(await bad.locator('.app-diagnostics').innerText(), /End cannot precede start/);
    const good = await app(t, 'sbn-visual-designer');
    await openSample(good);
    await good.locator('#sbn-source').fill(await example('132-timeline-releases'));
    await good.waitForFunction(() => /Gregorian calendar|1 view/.test(document.querySelector('.sbn-viewer-stage')?.textContent ?? ''), null, {timeout: 20000});
    assert.equal(await good.locator('.app-diagnostics').getByRole('listitem').count(), 0);
});
