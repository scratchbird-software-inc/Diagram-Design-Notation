import {openSample} from './ux-test-helpers.mjs';
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const distribution = process.env.SBN_SBN_DISTRIBUTION ?? join(root, '.work/builds/sbn-distribution');
const playwright = process.env.SBN_PLAYWRIGHT_ROOT ?? join(root, '.work/tools/browser/node_modules/playwright');
const reports = resolve(root, '.work/reports/sbn-modern-ui');
const { chromium } = await import(pathToFileURL(join(playwright, 'index.mjs')));
let browser;
const names = { viewer: 'sbn-viewer', designer: 'sbn-visual-designer', verifier: 'sbn-verifier' };
const themes = ['light', 'dark', 'midnight', 'warm'];
before(async () => { await mkdir(reports, { recursive: true }); browser = await chromium.launch({ headless: true }); });
after(async () => { await browser?.close(); });

async function open(t, mode = 'designer', viewport = { width: 1440, height: 1000 }, theme) {
    const context = await browser.newContext({ viewport, colorScheme: 'dark' }), network = [], errors = [];
    t.after(() => context.close());
    await context.route(/^https?:\/\//, route => { network.push(route.request().url()); return route.abort(); });
    const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(join(distribution, 'complete', names[mode] + '.html')).href + (theme ? '?theme=' + theme : ''));
    await page.waitForFunction(() => !!window.SBN && !!document.querySelector('#sbn-source'));
    if (mode === 'designer') await openSample(page);
    if (mode !== 'verifier') await page.locator('.sbn-viewer-stage svg [data-ref]').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    return { page, network, errors };
}
const paint = page => page.locator('.sbn-viewer-stage > svg').evaluate(svg => [...svg.querySelectorAll('[fill],[stroke]')].map(element => [element.tagName, element.getAttribute('fill'), element.getAttribute('stroke')]));

// Exercise each actual downloaded utility, rather than a stand-in component.
test('all standalone utilities carry the maintained local SBN marks across four interface themes', async t => {
    const expected = {};
    for (const [kind, filename] of [['light', 'sbn.svg'], ['dark', 'sbn-dark.svg']])
        expected[kind] = 'data:image/svg+xml;base64,' + (await readFile(join(root, 'project/sbn/assets/brand', filename))).toString('base64');
    for (const mode of Object.keys(names)) await t.test(mode, async t => {
        const { page, network, errors } = await open(t, mode);
        assert.equal(await page.locator('body').getAttribute('data-sbn-ui-theme'), 'dark');
        // Colours are chosen in View > Display (or follow the computer); there is no separate theme control.
        assert.equal(await page.getByLabel('Interface theme', { exact: true }).count(), 0);
        const light = page.locator('.app-logo-light'), dark = page.locator('.app-logo-dark');
        assert.equal(await light.getAttribute('src'), expected.light); assert.equal(await dark.getAttribute('src'), expected.dark);
        await page.waitForFunction(() => [...document.querySelectorAll('.app-logo-light,.app-logo-dark')].every(image => image.complete && image.naturalWidth > 0));
        for (const theme of themes) {
            await page.goto(pathToFileURL(join(distribution, 'complete', names[mode] + '.html')).href + '?theme=' + theme);
            await page.waitForFunction(() => !!window.SBN && !!document.querySelector('#sbn-source'));
            assert.equal(await page.locator('body').getAttribute('data-sbn-ui-theme'), theme);
            await page.waitForFunction(() => [...document.querySelectorAll('.app-logo-light,.app-logo-dark')].every(image => image.complete && image.naturalWidth > 0));
            assert.equal(await light.isVisible(), theme === 'light' || theme === 'warm');
            assert.equal(await dark.isVisible(), theme === 'dark' || theme === 'midnight');
        }
        assert.deepEqual(errors, []); assert.deepEqual(network, []);
    });
});

test('the host theme parameter leaves document paint and source alone; source visibility keeps drafts', async t => {
    const { page, network, errors } = await open(t);
    const source = page.getByRole('textbox', { name: 'SBN source', exact: true });
    const original = await source.inputValue(), beforePaint = await paint(page), beforeStage = await page.locator('.sbn-viewer-stage').evaluate(element => getComputedStyle(element).backgroundColor);
    for (const theme of [...themes, 'midnight']) {
        await page.goto(pathToFileURL(join(distribution, 'complete', names.designer + '.html')).href + '?theme=' + theme);
        await page.waitForFunction(() => !!window.SBN && !!document.querySelector('#sbn-source')); await openSample(page);
        await page.locator('.sbn-viewer-stage svg [data-ref]').first().waitFor();
        assert.equal(await page.locator('body').getAttribute('data-sbn-ui-theme'), theme);
        assert.equal(await source.inputValue(), original); assert.deepEqual(await paint(page), beforePaint);
        assert.equal(await page.locator('.sbn-viewer-stage').evaluate(element=>getComputedStyle(element).backgroundColor),beforeStage);
    }
    const draft = original + '\n# Unsaved local drafting comment\n'; await source.fill(draft);
    const oldWidth = (await page.locator('.app-surface').boundingBox()).width;
    const hide = page.getByRole('button', { name: 'Hide source', exact: true });
    assert.equal(await hide.getAttribute('aria-expanded'), 'true'); await hide.click();
    const show = page.getByRole('button', { name: 'Show source', exact: true });
    assert.equal(await show.getAttribute('aria-expanded'), 'false'); assert.equal(await source.isVisible(), false);
    assert.ok((await page.locator('.app-surface').boundingBox()).width > oldWidth);
    await show.click(); assert.equal(await source.isVisible(), true); assert.equal(await source.inputValue(), draft);
    await page.screenshot({ path: join(reports, 'modern-designer-midnight.png') });
    assert.deepEqual(errors, []); assert.deepEqual(network, []);
});

test('a long message in the bottom bar never pushes the zoom buttons off a narrow screen', async t => {
    const { page } = await open(t, 'designer', { width: 320, height: 844 }, 'light');
    for (const [message, saved] of [['Ready', 'Saved'], ['Die Änderungen an diesem Diagramm wurden übernommen.', 'In diesem Browser gespeichert um 12:34:56'], ['Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichen', 'Saved in this browser']]) {
        const edges = await page.evaluate(([message, saved]) => {
            const bar = document.querySelector('.app-status'), zoom = bar.querySelector('.app-zoom'); zoom.hidden = false;
            bar.querySelector('.app-status-text').textContent = message;
            const note = bar.querySelector('.app-saved'); note.hidden = false; note.textContent = saved;
            return { page: document.documentElement.scrollWidth, zoom: zoom.getBoundingClientRect().right, saved: note.getBoundingClientRect().width };
        }, [message, saved]);
        assert.ok(edges.page <= 320 && edges.zoom <= 320 && edges.saved > 0, `${message}: ${JSON.stringify(edges)}`);
    }
});
test('modern shell and floating controls fit narrow viewports in the light look', async t => {
    const { page, network, errors } = await open(t, 'designer', { width: 390, height: 844 }, 'light');
    assert.equal(await page.locator('body').getAttribute('data-sbn-ui-theme'), 'light');
    const source = page.locator('#sbn-source'), before = await source.inputValue();
    assert.equal(await source.isVisible(),false);
    assert.equal(await page.getByRole('button',{name:'Document tools',exact:true}).getAttribute('aria-expanded'),'false');
    assert.ok((await page.locator('.app-surface').boundingBox()).y<300);
    await page.getByRole('button',{name:'Show source',exact:true}).click();assert.equal(await source.isVisible(),true);
    await page.getByRole('button',{name:'Hide source',exact:true}).click();assert.equal(await source.inputValue(),before);
    for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.locator('.sbn-viewer-outline').getByRole('button', { name: 'Customer', exact: true }).click();
        await page.getByRole('button', { name: 'Appearance & presets', exact: true }).click();
        const form = page.getByRole('dialog', { name: 'Appearance & presets', exact: true });
        await form.getByRole('tab', { name: 'Font', exact: true }).click();
        const slider = form.getByRole('slider', { name: 'Font size (pt) slider', exact: true });
        const apply=form.getByRole('button',{name:'Close',exact:true});
        assert.equal(await apply.evaluate(element=>getComputedStyle(element).fontSize),'13px');
        const primary=await apply.evaluate(element=>({color:getComputedStyle(element).color,background:getComputedStyle(element).backgroundColor}));
        await apply.hover();await page.waitForTimeout(180);
        assert.equal(await apply.evaluate(element=>getComputedStyle(element).color),primary.color);
        await slider.fill('19'); assert.equal(await form.getByLabel('Font size (pt)', { exact: true }).inputValue(), '19');
        await page.waitForFunction(before => document.querySelector('#sbn-source').value !== before, before);
        const bounds = await form.boundingBox(), footer = await form.locator('footer').boundingBox();
        assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width && footer.y + footer.height <= 844);
        assert.equal(await form.evaluate(element => element.scrollWidth <= element.clientWidth), true);
        await page.screenshot({ path: join(reports, `modern-mobile-${width}.png`) });
        await form.getByRole('button', {name: 'Revert changes', exact: true}).click(); await form.waitFor({state: 'detached'}); assert.equal(await source.inputValue(), before);
        assert.equal(await source.inputValue(), before);
    }
    assert.deepEqual(errors, []); assert.deepEqual(network, []);
});
