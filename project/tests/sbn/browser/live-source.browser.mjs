// Designer plan D3a: the designer's DDN text area is live both ways and can be copied.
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
async function session(mode = 'design') {
    const context = await browser.newContext({viewport: {width: 1440, height: 900}});
    const errors = [], network = [];
    await context.route(/^https?:\/\//, route => {network.push(route.request().url()); return route.abort();});
    const page = await context.newPage(); page.setDefaultTimeout(8000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.goto(tools + '?mode=' + mode); await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    return {page, context, async close() {await context.close(); assert.deepEqual(errors, []); assert.deepEqual(network, []);}};
}
const source = page => page.getByRole('textbox', {name: 'DDN source', exact: true});
const shown = (page, name) => page.locator(`.ddn-viewer-stage [data-ref][aria-label="${name}"]`);
async function start(page, text = 'erd Main\n    Customer\n') {
    await source(page).fill(text); await source(page).press('Control+Enter'); await shown(page, 'Customer').waitFor();
}

test('valid text applies to the diagram without an Apply button', async () => {
    const s = await session(); const {page} = s;
    try {
        await start(page);
        assert.equal(await page.getByRole('button', {name: 'Apply source', exact: true}).isVisible(), false);
        await source(page).fill('erd Main\n    Customer\n    Invoice\n');
        await shown(page, 'Invoice').waitFor();
    } finally {await s.close();}
});

test('invalid text shows its diagnostics and leaves the diagram; fixing it applies', async () => {
    const s = await session(); const {page} = s;
    try {
        await start(page);
        await source(page).fill('erd Main\n    Customer\n    connect Customer to\n');
        await page.locator('.app-diagnostics').getByText(/./).first().waitFor();
        await page.waitForTimeout(1200);
        assert.equal(await shown(page, 'Customer').count(), 1, 'the diagram is unchanged');
        assert.equal(await source(page).inputValue(), 'erd Main\n    Customer\n    connect Customer to\n', 'the text is kept');
        await source(page).fill('erd Main\n    Customer\n    Order\n    connect Customer to Order\n');
        await shown(page, 'Order').waitFor();
    } finally {await s.close();}
});

test('a diagram edit rewrites the text; an identical sync keeps the caret; undo restores both', async () => {
    const s = await session(); const {page} = s;
    try {
        await start(page);
        const typed = 'erd Main\n    Customer\n    Product\n';
        await source(page).fill(typed); await source(page).evaluate(editor => editor.setSelectionRange(10, 10));
        await shown(page, 'Product').waitFor(); await page.waitForTimeout(300);
        assert.equal(await source(page).inputValue(), typed);
        assert.equal(await source(page).evaluate(editor => editor.selectionStart), 10, 'the caret stays where it was');
        await page.getByRole('button', {name: 'Undo', exact: true}).click();
        await page.waitForFunction(() => !document.querySelector('#ddn-source').value.includes('Product'));
        await shown(page, 'Product').waitFor({state: 'detached'});
    } finally {await s.close();}
});

test('Copy source puts the text on the clipboard', async () => {
    const s = await session(); const {page, context} = s;
    try {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await start(page);
        await page.getByRole('button', {name: 'Copy source', exact: true}).click();
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await source(page).inputValue());
    } finally {await s.close();}
});

test('the viewer keeps its explicit Open', async () => {
    const s = await session('view'); const {page} = s;
    try {
        assert.equal(await page.getByRole('button', {name: 'Open', exact: true}).isVisible(), true);
        assert.equal(await page.getByRole('button', {name: 'Copy source', exact: true}).isVisible(), true);
    } finally {await s.close();}
});
