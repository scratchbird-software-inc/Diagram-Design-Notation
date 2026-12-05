// Converters step 1: File > Import > From Mermaid… in the designer, and DDN.fromMermaid on the website.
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
async function session(mode) {
    const context = await browser.newContext({viewport: {width: 1440, height: 900}});
    const errors = [], network = [];
    await context.route(/^https?:\/\//, route => {network.push(route.request().url()); return route.abort();});
    const page = await context.newPage(); page.setDefaultTimeout(8000);
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(tools + '?mode=' + mode); await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    return {page, async close() {await context.close(); assert.deepEqual(errors, []); assert.deepEqual(network, []);}};
}
async function fileMenu(page) {
    await page.getByRole('menubar').getByRole('menuitem', {name: 'File', exact: true}).click();
    return page.getByRole('menu', {name: 'File', exact: true});
}

test('the designer imports a Mermaid flowchart, opens it as DDN and shows the report', async () => {
    const s = await session('design');
    await (await fileMenu(s.page)).locator('[role^=menuitem][aria-label="From Mermaid…"]').click();
    const dialog = s.page.getByRole('dialog', {name: 'Import from Mermaid'});
    await dialog.getByLabel('Mermaid text').fill('flowchart LR\n    A([Start]) --> B{Ready?}\n    B -->|yes| C([Done])\n    B -.->|no| A2[Wait]\n    A2 --> B\n    classDef x fill:#f00\n');
    await dialog.getByRole('button', {name: 'Convert and open'}).click();
    await s.page.locator('.ddn-viewer-stage [data-ref][aria-label="Ready?"]').waitFor();
    const source = await s.page.getByRole('textbox', {name: 'DDN source', exact: true}).inputValue();
    assert.match(source, /^view "Flowchart" as flow\.documented@2/);
    assert.match(source, /connect "B" to "C" as flow\.next : "yes"/);
    const report = s.page.getByRole('dialog', {name: 'Mermaid import report'});
    await report.waitFor();
    assert.match(await report.innerText(), /classDef/);
    assert.match(await report.innerText(), /dotted line style/);
    await s.close();
});

test('an unsupported Mermaid diagram explains itself and opens nothing', async () => {
    const s = await session('design');
    await (await fileMenu(s.page)).locator('[role^=menuitem][aria-label="From Mermaid…"]').click();
    const dialog = s.page.getByRole('dialog', {name: 'Import from Mermaid'});
    await dialog.getByLabel('Mermaid text').fill('gantt\n    title Plan\n');
    await dialog.getByRole('button', {name: 'Convert and open'}).click();
    await dialog.getByText(/"gantt" diagram is not supported yet/).waitFor();
    await s.close();
});

test('the viewer page does not offer the import; the designer page exposes DDN.fromMermaid', async () => {
    const s = await session('view');
    assert.equal(await (await fileMenu(s.page)).locator('[role^=menuitem][aria-label="From Mermaid…"]').count(), 0);
    await s.page.keyboard.press('Escape');
    assert.equal(await s.page.evaluate(() => typeof DDN.fromMermaid), 'undefined', 'the viewer page keeps the converter out');
    await s.close();
    const d = await session('design');
    assert.equal(await d.page.evaluate(() => DDN.fromMermaid('erDiagram\n    A ||--o{ B : has\n').profile), 'erd.crowfoot@1');
    await d.close();
});
