// Item 1.18 step 2: a DDN file with a DDNN companion in the tools.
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
    return {page, async close() {await context.close(); assert.deepEqual(errors, []); assert.deepEqual(network, []);}};
}
const main = 'version ddn-next-1\ninclude "words.ddnn"\n\nerd Sales\n    Customer : text @customer\n    Order\n';
const words = 'version ddnn-next-1\n\ntext customer : Customer\\naccount\n';
const source = page => page.getByRole('textbox', {name: 'DDN source', exact: true});
const node = (page, name) => page.locator(`.ddn-viewer-stage [data-ref][aria-label="${name}"]`);
async function open(page, text = words) {
    await page.locator('input[type=file]').setInputFiles([
        {name: 'words.ddnn', mimeType: 'text/plain', buffer: Buffer.from(text)},
        {name: 'main.ddn', mimeType: 'text/plain', buffer: Buffer.from(main)},
    ]);
    await page.locator('.app-toasts').getByText('Opened main.ddn', {exact: true}).waitFor();
}
const lines = (page, name) => node(page, name).first().evaluate(element => [...element.querySelectorAll('text')].map(t => t.textContent).filter(Boolean));

test('a DDNN title with the newline symbol is drawn on two lines, and the node is taller', async () => {
    const s = await session('view'); const {page} = s;
    try {
        await open(page);
        await node(page, 'Customer\u2028account').waitFor();
        const drawn = await lines(page, 'Customer\u2028account');
        assert.ok(drawn.includes('Customer') && drawn.includes('account'), JSON.stringify(drawn));
        const ys = await node(page, 'Customer\u2028account').first().evaluate(element => [...element.querySelectorAll('tspan')].filter(t => ['Customer', 'account'].includes(t.textContent)).map(t => Number(t.getAttribute('y'))));
        assert.ok(ys.length === 2 && ys[1] > ys[0], 'the second line is below the first: ' + JSON.stringify(ys));
        // Five lines no longer fit the default card height, so the card grows.
        await open(page, words.replace('Customer\\naccount', 'One\\nTwo\\nThree\\nFour\\nFive'));
        const five = 'One\u2028Two\u2028Three\u2028Four\u2028Five';
        await node(page, five).waitFor();
        const height = name => node(page, name).first().evaluate(element => element.getBBox().height);
        assert.ok(await height(five) > await height('Order'), 'the five-line title makes the card taller');
    } finally {await s.close();}
});

test('editing the DDNN file redraws the diagram and leaves the DDN file as it was', async () => {
    const s = await session(); const {page} = s;
    try {
        await open(page);
        await node(page, 'Customer\u2028account').waitFor();
        await page.getByRole('combobox', {name: 'Source file'}).selectOption('words.ddnn');
        await source(page).fill(words.replace('Customer\\naccount', 'Buyer'));
        await node(page, 'Buyer').waitFor();
        const files = await page.evaluate(() => DDN.getViewerHandle(DDN_SITE_STATE.viewer).runtime.sources().files.map(f => [f.id, f.text]));
        assert.deepEqual(Object.fromEntries(files)['main.ddn'], main);
    } finally {await s.close();}
});

test('renaming a DDNN-titled node in the designer writes the new title into the DDN file', async () => {
    const s = await session(); const {page} = s;
    try {
        await open(page);
        await node(page, 'Customer account').first().dblclick();
        await page.locator('.ddn-inline-rename').fill('Client');
        await page.locator('.ddn-inline-rename').press('Enter');
        await node(page, 'Client').waitFor();
        const files = Object.fromEntries(await page.evaluate(() => DDN.getViewerHandle(DDN_SITE_STATE.viewer).runtime.sources().files.map(f => [f.id, f.text])));
        assert.equal(files['main.ddn'], main.replace('text @customer', '"Client"'));
        assert.equal(files['words.ddnn'], words, 'the DDNN file is unchanged');
    } finally {await s.close();}
});
