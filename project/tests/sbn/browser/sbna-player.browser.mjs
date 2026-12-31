// Item 1.18 step 3: the SBNA player in the viewer, exports of the current step, and connector motion.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
const tools = pathToFileURL(join(root, 'website/tools/index.html')).href;
const example = name => ({name, mimeType: 'text/plain', buffer: readFileSync(join(root, 'website/examples/basics', name))});
let browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});
async function session(mode = 'view', options = {}) {
    const context = await browser.newContext({viewport: {width: 1440, height: 900}, acceptDownloads: true, ...options});
    const errors = [], network = [];
    await context.route(/^https?:\/\//, route => {network.push(route.request().url()); return route.abort();});
    const page = await context.newPage(); page.setDefaultTimeout(8000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.goto(tools + '?mode=' + mode); await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    return {page, async close() {await context.close(); assert.deepEqual(errors, []); assert.deepEqual(network, []);}};
}
async function open(page, ...names) {
    await page.locator('input[type=file]').setInputFiles(names.map(example));
    await page.locator('.app-toasts').getByText(/^Opened /).waitFor();
}
const group = page => page.getByRole('group', {name: 'Animation', exact: true});
const status = page => page.locator('.sbn-play-status');
const shown = (page, name) => page.locator(`.sbn-viewer-stage [data-ref][aria-label="${name}"]`);

test('the player steps through an SBNA animation; step 0 is the drawing unchanged', async () => {
    const s = await session(); const {page} = s;
    try {
        await open(page, '128-sbna-animation.sbna', '128-sbna-animation.sbnd');
        await group(page).waitFor();
        assert.equal(await page.getByRole('combobox', {name: 'Animation'}).inputValue(), 'Place an order');
        assert.equal(await status(page).textContent(), 'Start (0 of 4)');
        assert.equal(await shown(page, 'Orders').count(), 1, 'everything is drawn at step 0');
        const step = () => group(page).getByRole('button', {name: 'Step', exact: true}).click();
        await step();
        assert.equal(await status(page).textContent(), 'Step 1 of 4: The customer browses');
        await shown(page, 'Orders').waitFor({state: 'detached'});
        assert.equal(await page.locator('[data-occurrence^="sbna-highlight:"]').count(), 1);
        await step();
        assert.equal(await page.locator('[data-sbn-motion-marker]').count(), 3, 'flow sends three markers along "Add to cart"');
        await step(); await step();
        assert.equal(await status(page).textContent(), 'Step 4 of 4: The order is recorded');
        await shown(page, 'Orders').waitFor();
        await step();
        assert.equal(await status(page).textContent(), 'Start (0 of 4)', 'Step after the last step starts again');
        await group(page).getByRole('button', {name: 'Play', exact: true}).click();
        await page.waitForFunction(() => document.querySelector('.sbn-play-status')?.textContent === 'Step 4 of 4: The order is recorded', null, {timeout: 9000});
        assert.equal(await group(page).getByRole('button', {name: 'Play', exact: true}).getAttribute('aria-pressed'), 'false', 'play stops at the last step');
        await group(page).getByRole('button', {name: 'Restart', exact: true}).click();
        assert.equal(await status(page).textContent(), 'Start (0 of 4)');
    } finally {await s.close();}
});

test('an SVG export shows the step on screen', async () => {
    const s = await session('design'); const {page} = s;
    try {
        await open(page, '128-sbna-animation.sbna', '128-sbna-animation.sbnd');
        await group(page).getByRole('button', {name: 'Step', exact: true}).click();
        const download = page.waitForEvent('download');
        await page.getByRole('menubar').getByRole('menuitem', {name: 'File', exact: true}).click();
        await page.getByRole('menu', {name: 'File', exact: true}).locator(':scope > [role^=menuitem][aria-label="Export SVG"], :scope > .app-submenu-host > [role^=menuitem][aria-label="Export SVG"]').click();
        const svg = readFileSync(await (await download).path(), 'utf8');
        assert.match(svg, /Storefront/);
        assert.doesNotMatch(svg, />Orders</, 'Orders is first shown at step 4');
        assert.match(svg, /#f59e0b/i, 'the highlight outline is exported');
    } finally {await s.close();}
});

test('connector motion animates, and stops at its first frame for reduced motion', async () => {
    for (const reducedMotion of ['no-preference', 'reduce']) {
        const s = await session('view', {reducedMotion}); const {page} = s;
        try {
            await open(page, '70-motion-relations.sbnd');
            await page.locator('[data-sbn-motion-marker]').first().waitFor({state: 'attached'});
            assert.ok(await page.locator('animate, animateMotion').count() > 0);
            await page.waitForTimeout(300);
            const paused = await page.evaluate(() => document.querySelector('.sbn-viewer-stage>svg').animationsPaused());
            assert.equal(paused, reducedMotion === 'reduce');
        } finally {await s.close();}
    }
});
