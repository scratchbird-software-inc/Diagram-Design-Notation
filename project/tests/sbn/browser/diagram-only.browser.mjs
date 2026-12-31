// The viewer's "diagram only" display (owner 2026-12-05), and animation controls only when a file has an animation.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
const tools = pathToFileURL(join(root, 'website/tools/index.html')).href;
let browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});
async function open(query) {
    const context = await browser.newContext({viewport: {width: 1200, height: 800}});
    const errors = [], network = [];
    await context.route(/^https?:\/\//, route => {network.push(route.request().url()); return route.abort();});
    const page = await context.newPage(); page.setDefaultTimeout(8000);
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(tools + '?' + query); await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    return {page, async close() {await context.close(); assert.deepEqual(errors, []); assert.deepEqual(network, []);}};
}
const visibleControls = page => page.locator('button, select, textarea, input, [role=menubar], nav').evaluateAll(list => list.filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').length);

test('display=diagram shows only the diagram, still focusable, zoomable and labelled', async () => {
    const s = await open('mode=view&display=diagram&example=examples/basics/37-crows-foot-erd.sbnd&view=erd');
    assert.equal(await visibleControls(s.page), 0, 'no buttons, menus, panels or source text');
    const stage = s.page.locator('.sbn-viewer-stage > svg');
    assert.ok(await stage.locator('[data-ref][aria-label="Customer"]').count());
    const box = await stage.boundingBox();
    assert.ok(box.width > 1000 && box.height > 700, 'the diagram fills the window');
    await stage.focus();
    const before = await stage.getAttribute('viewBox');
    await s.page.keyboard.press('+');
    assert.notEqual(await stage.getAttribute('viewBox'), before, 'keyboard zoom still works');
    await s.close();
});

test('display=diagram is a viewer option; the designer keeps its controls', async () => {
    const s = await open('mode=design&display=diagram');
    assert.ok(await visibleControls(s.page) > 5);
    await s.close();
});

test('animation controls appear only when the file has an animation', async () => {
    const plain = await open('mode=view&example=examples/basics/37-crows-foot-erd.sbnd&view=erd');
    assert.equal(await plain.page.getByRole('group', {name: 'Animation', exact: true}).isVisible(), false);
    await plain.close();
    const animated = await open('mode=view&example=examples/basics/128-sbna-animation.sbnd');
    await animated.page.getByRole('group', {name: 'Animation', exact: true}).waitFor();
    await animated.close();
});
