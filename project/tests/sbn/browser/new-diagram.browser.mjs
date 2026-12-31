import {chooseViewLayout, chooseNewDocument, fileAction, paletteElement, inlineName, selectDiagramProfile, diagramMethodIds, diagramProfileIds} from './ux-test-helpers.mjs';
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const distribution = process.env.SBN_SBN_DISTRIBUTION ?? join(root, '.work/builds/sbn-distribution');
const reports = join(root, '.work/reports/sbn-new-diagram');
const {chromium} = await import(pathToFileURL(join(process.env.SBN_PLAYWRIGHT_ROOT ?? join(root, '.work/tools/browser/node_modules/playwright'), 'index.mjs')));
let browser;
before(async () => {await mkdir(reports, {recursive: true}); browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});

async function session(edition = 'native', mode = 'designer') {
    const context = await browser.newContext({viewport: {width: 1440, height: 1000}, acceptDownloads: true});
    const network = [], errors = [];
    await context.route(/^https?:\/\//, route => {network.push(route.request().url()); return route.abort();});
    const page = await context.newPage(); page.setDefaultTimeout(10000);
    page.on('pageerror', error => errors.push(error.stack));
    const file = edition === 'website' ? join(process.env.SBN_SBN_SITE_ROOT ?? join(root, 'website'), 'tools/index.html')
        : edition === 'modular' ? join(distribution, 'modular', mode + '.html')
        : join(distribution, edition === 'complete' ? 'complete' : '', 'sbn-' + (mode === 'designer' ? 'visual-designer' : mode) + '.html');
    await page.goto(pathToFileURL(file).href + (edition === 'website' ? '?mode=design' : ''));
    await page.locator('.app-status').filter({hasText: mode === 'verifier' ? /^Verification / : /ready/}).waitFor();
    return {page, async close() {await context.close(); assert.deepEqual(errors, []); assert.deepEqual(network, []);}};
}
const source = page => page.getByRole('textbox', {name: 'SBN source', exact: true});
async function start(page) {
    await fileAction(page, 'New diagram…', {replace: true});
    const dialog = await chooseNewDocument(page);
    await dialog.waitFor();
    assert.equal(await source(page).inputValue(), '');
    assert.equal(await page.getByLabel('Current view', {exact: true}).locator('option').count(), 0);
    assert.equal(await page.locator('.sbn-viewer-stage [data-ref]').count(), 0);
    return dialog;
}
async function create(dialog, name, profile = 'sbn@1', method = 'MT01') {
    await selectDiagramProfile(dialog, profile, method);
    await dialog.getByLabel('View name', {exact: true}).fill(name);
    await dialog.getByRole('button', {name: 'Create view', exact: true}).click();
    await dialog.waitFor({state: 'detached'});
}
async function addFromPalette(page, role, name) {
    await paletteElement(page, page, role, name);
    assert.ok((await source(page).inputValue()).includes(name));
}

test('native New clears edits and history; Cancel stays empty; a new ERD is immediately editable', async () => {
    const s = await session(); const {page} = s;
    try {
        await create(await start(page), 'Old design');
        await addFromPalette(page, 'entity', 'OldCustomer');
        await source(page).fill('unapplied invalid source');
        let dialog = await start(page);
        assert.deepEqual((await diagramProfileIds(dialog)).sort(), ['sbn@1', 'mindmap.basic@1', 'concept.map@1', 'table.records@1'].sort());
        await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await page.getByRole('button', {name: 'Undo', exact: true}).click();
        await page.getByRole('button', {name: 'Reload source', exact: true}).click();
        assert.equal(await source(page).inputValue(), '');
        dialog = await start(page);
        await selectDiagramProfile(dialog);
        await dialog.getByLabel('View name').fill('');
        await dialog.getByRole('button', {name: 'Create view', exact: true}).click();
        await dialog.getByText('Enter a view name.', {exact: true}).waitFor();
        await create(dialog, 'Fresh sales');
        assert.equal(await source(page).inputValue(), 'workarea "Untitled"\n    with\n        mode standalone\nerd "Fresh sales"\n');
        await addFromPalette(page, 'entity', 'NewCustomer');
        assert.doesNotMatch(await source(page).inputValue(), /OldCustomer|unapplied|Order/);
        await page.locator('.sbn-viewer-stage [data-ref][aria-label="NewCustomer"]').waitFor();
        await page.getByRole('button', {name: 'Undo', exact: true}).click();
        await page.waitForFunction(() => !document.querySelector('#sbn-source').value.includes('NewCustomer'));
        assert.match(await source(page).inputValue(), /position/);
        await page.getByRole('button', {name: 'Undo', exact: true}).click();
        await page.waitForFunction(() => document.querySelector('#sbn-source').value === 'workarea "Untitled"\n    with\n        mode standalone\nerd "Fresh sales"\n');
        await page.getByRole('button', {name: 'Redo', exact: true}).click();
        await page.waitForFunction(() => document.querySelector('#sbn-source').value.includes('position'));
        await page.getByRole('button', {name: 'Redo', exact: true}).click();
        await page.waitForFunction(() => document.querySelector('#sbn-source').value.includes('NewCustomer'));
    } finally {await s.close();}
});

for (const edition of ['complete', 'modular']) test(`${edition} New offers all 249 profiles, creates UML and a fresh mind map`, async () => {
    const s = await session(edition); const {page} = s;
    try {
        let dialog = await start(page);
        const methods = await diagramMethodIds(dialog);
        const profiles = [];
        for (const method of methods) {
            profiles.push(...await diagramProfileIds(dialog, method));
        }
        assert.equal(profiles.length, 249); assert.equal(new Set(profiles).size, 249);
        if (edition === 'modular') assert.equal(await page.evaluate(() => SBN_LOADER.describe().loadedEntries.includes('verify:graphs-uml')), false);
        await create(dialog, 'ClassDesign', 'uml.structure@2', 'MT02');
        assert.equal(await source(page).inputValue(), 'workarea "Untitled"\n    with\n        mode standalone\nview "ClassDesign" as "uml.structure@2"\n');
        await addFromPalette(page, 'uml.class', 'CustomerClass');
        if (edition === 'modular') assert.equal(await page.evaluate(() => SBN_LOADER.describe().loadedEntries.includes('verify:graphs-uml')), true);
        dialog = await start(page);
        await create(dialog, 'Ideas', 'mindmap.basic@1');
        assert.equal(await source(page).inputValue(), 'workarea "Untitled"\n    with\n        mode standalone\nmindmap "Ideas"\n');
        await page.locator('.sbn-viewer-stage [data-ref][aria-label="Ideas"]').dblclick();
        await inlineName(page, 'Next release');
        assert.match(await source(page).inputValue(), /Next release/);
        assert.doesNotMatch(await source(page).inputValue(), /CustomerClass|ClassDesign/);
        assert.equal(await page.locator('.sbn-viewer').count(), 1);
    } finally {await s.close();}
});

test('website New discards supplied files/assets and updates the live designer session', async () => {
    const s = await session('website'); const {page} = s;
    try {
        await page.locator('input[type=file]').setInputFiles([
            {name: 'old.sbnd', mimeType: 'text/plain', buffer: Buffer.from('erd OldSales\n    Customer\n')},
            {name: 'extra.sbnd', mimeType: 'text/plain', buffer: Buffer.from('erd Extra\n    Other\n')},
            {name: 'old.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')},
        ]);
        await page.waitForFunction(() => document.querySelector('#sbn-source')?.value.includes('OldSales') && document.querySelector('.app-status')?.textContent.includes('ready'));
        await page.evaluate(() => {window.previousDesigner = SBN_SITE_STATE.designer;});
        await source(page).fill('unsaved old data');
        const dialog = await start(page);
        const state = await page.evaluate(() => ({changed: SBN_SITE_STATE.designer !== previousDesigner, sources: SBN.getViewerHandle(SBN_SITE_STATE.viewer).runtime.sources()}));
        assert.equal(state.changed, true);
        assert.equal(state.sources.entry, 'main.sbnd');
        assert.deepEqual(state.sources.files.map(f => [f.id, f.text]), [['main.sbnd', '']]);
        await page.screenshot({path: join(reports, 'new-diagram-picker.png')});
        await create(dialog, 'Workspace');
        await fileAction(page, 'Download assets');
        await page.locator('.app-toast').filter({hasText: 'no separately supplied assets'}).waitFor();
        await addFromPalette(page, 'entity', 'FirstEntity');
        await page.screenshot({path: join(reports, 'new-diagram-created.png')});
        const saved = await page.evaluate(async () => Promise.all((await SBN_SITE_STATE.designer.save()).map(async artifact => [artifact.name, await artifact.blob.text()])));
        assert.equal(saved.length, 1); assert.equal(saved[0][0], 'main.sbnd'); assert.match(saved[0][1], /FirstEntity/);
        assert.doesNotMatch(saved[0][1], /OldSales|Customer|Extra|unsaved/);
    } finally {await s.close();}
});

test('New invalidates pending source application and delayed file success or failure', async () => {
    const s = await session(); const {page} = s;
    try {
        await source(page).fill('erd Obsolete\n    WrongEntity\n');
        await page.evaluate(() => {
            document.querySelector('#sbn-source').dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', ctrlKey: true, bubbles: true}));
            document.dispatchEvent(new CustomEvent('sbn:new-document'));
        });
        const confirmation = page.getByRole('dialog', {name: 'Replace your unsaved changes?', exact: true});
        await confirmation.getByRole('button', {name: 'Replace', exact: true}).click();
        await confirmation.waitFor({state: 'detached'});
        let dialog = await chooseNewDocument(page);
        assert.equal(await source(page).inputValue(), '');
        await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        for (const fail of [false, true]) {
            const dirty = await page.locator('html').getAttribute('data-sbn-dirty') === 'true';
            await page.evaluate(() => {
                window.finishOldRead = undefined;
                const file = new File(['erd Late\n    OldEntity\n'], 'late.sbnd');
                file.arrayBuffer = () => new Promise((resolve, reject) => {window.finishOldRead = fail => fail ? reject(Error('obsolete read failed')) : resolve(new TextEncoder().encode('erd Late\n    OldEntity\n').buffer);});
                const transfer = new DataTransfer(); transfer.items.add(file);
                document.querySelector('.app-surface').dispatchEvent(new DragEvent('drop', {dataTransfer: transfer, bubbles: true, cancelable: true}));
            });
            if (dirty) {
                const confirmation = page.getByRole('dialog', {name: 'Replace your unsaved changes?', exact: true});
                await confirmation.getByRole('button', {name: 'Replace', exact: true}).click();
                await confirmation.waitFor({state: 'detached'});
            }
            await page.waitForFunction(() => typeof window.finishOldRead === 'function');
            dialog = await start(page);
            await page.evaluate(async fail => {finishOldRead(fail); await new Promise(resolve => setTimeout(resolve, 30));}, fail);
            assert.equal(await source(page).inputValue(), '');
            assert.doesNotMatch(await page.locator('.app-status').innerText(), /Files loaded|failed|obsolete/);
            await create(dialog, fail ? 'AfterFailure' : 'AfterRead');
        }
        assert.equal(await source(page).inputValue(), 'workarea "Untitled"\n    with\n        mode standalone\nerd "AfterFailure"\n');
    } finally {await s.close();}
});

test('empty data-dependent diagrams can be created and their setup controls opened', async () => {
    const s = await session('modular'); const {page} = s;
    try {
        for (const profile of ['chart.basic@1', 'fishbone.basic@1']) {
            const dialog = await start(page); await create(dialog, 'Draft', profile);
            assert.equal(await source(page).inputValue(), 'workarea "Untitled"\n    with\n        mode standalone\nview "Draft" as "' + profile + '"\n');
            await page.getByRole('button', {name: 'Projection', exact: true}).click();
            const settings = page.getByRole('dialog'); await settings.waitFor();
            await settings.getByRole('button', {name: 'Close', exact: true}).click();
        }
    } finally {await s.close();}
});

test('viewer and verifier do not expose New or diagram creation forms', async () => {
    for (const mode of ['viewer', 'verifier']) {
        const s = await session('modular', mode);
        try {await s.page.getByRole('menubar').getByRole('menuitem', {name: 'File', exact: true}).click(); assert.equal(await s.page.getByRole('menuitem', {name: 'New diagram…', exact: true}).count(), 0);}
        finally {await s.close();}
    }
});

test('workarea setup creates views, a dashboard and a data source, opens the chosen view, and keeps multi-view editing', async () => {
    const s = await session('website'); const {page} = s;
    try {
        await page.getByRole('button', {name: 'New document…', exact: true}).click();
        const initial = page.getByRole('dialog', {name: 'New document', exact: true});
        await initial.getByLabel('Workarea name').fill('Product planning');
        await initial.getByRole('button', {name: 'Create WorkArea', exact: true}).click();
        const setup = page.getByRole('dialog', {name: 'Create WorkArea', exact: true});
        assert.equal(await setup.getByLabel('Workarea name').inputValue(), 'Product planning');
        // SBN only: no placeholders for features of other products.
        for (const label of ['Settings', 'Permissions']) assert.equal(await setup.getByRole('button', {name: label, exact: true}).count(), 0, label);
        // Designer plan D4: views, dashboards and data sources are set up here, then one view opens.
        const chooseType = async (row, profile) => {
            await setup.getByRole('button', {name: `Choose the type of ${row}`, exact: true}).click();
            const picker = page.getByRole('dialog', {name: 'Choose diagram type', exact: true});
            await selectDiagramProfile(picker, profile); await picker.getByRole('button', {name: 'Choose', exact: true}).click(); await picker.waitFor({state: 'detached'});
        };
        await setup.getByLabel('Name of view 1', {exact: true}).fill('Product planning');
        await chooseType('view 1', 'sbn@1');
        await setup.getByRole('button', {name: 'Create', exact: true}).click();
        await setup.getByText('A view and the workarea must have different names.', {exact: true}).waitFor();
        await setup.getByLabel('Name of view 1', {exact: true}).fill('Sales');
        await setup.getByRole('button', {name: 'Add view', exact: true}).click();
        await setup.getByLabel('Name of view 2', {exact: true}).fill('Ideas');
        await chooseType('view 2', 'mindmap.basic@1');
        await setup.getByRole('button', {name: 'Add dashboard', exact: true}).click();
        await setup.getByLabel('Name of dashboard 3', {exact: true}).fill('Overview');
        for (const name of ['Sales', 'Ideas']) await setup.getByRole('listitem').filter({has: page.getByLabel('Name of dashboard 3', {exact: true})}).getByLabel(name, {exact: true}).check();
        await setup.getByRole('button', {name: 'Add data source', exact: true}).click();
        const grid = page.getByRole('dialog', {name: 'Data source', exact: true});
        await grid.getByLabel('Data source name', {exact: true}).fill('Budget');
        await grid.getByLabel('Column 1 name', {exact: true}).fill('month'); await grid.getByLabel('Column 2 name', {exact: true}).fill('amount');
        await grid.getByLabel('Row 1 column 1', {exact: true}).fill('Jan'); await grid.getByLabel('Row 1 column 2', {exact: true}).fill('120');
        await grid.getByRole('button', {name: 'Apply', exact: true}).click(); await grid.waitFor({state: 'detached'});
        await setup.getByText('Budget · 2 columns, 1 rows', {exact: true}).waitFor();
        await setup.getByLabel('Open first', {exact: true}).selectOption({label: 'Ideas'});
        await page.screenshot({path: join(reports, 'create-workarea.png')});
        await setup.getByRole('button', {name: 'Create', exact: true}).click(); await setup.waitFor({state: 'detached'});
        const text = await source(page).inputValue();
        assert.match(text, /^workarea "Product planning"\nerd "Sales"\n    with\n        id "sales"\nmindmap "Ideas"\n    with\n        id "ideas"\nview "Overview" as "panels.composed@1"/);
        assert.match(text, /panels[\s\S]*id "sales"[\s\S]*id "ideas"/);
        assert.match(text, /data "Budget"[\s\S]*id "amount"\n\s+type "number"/);
        assert.equal(await page.locator('.sbn-viewer').getAttribute('data-sbn-document-mode'), 'workarea');
        assert.equal(await page.getByLabel('Current view', {exact: true}).locator('option').count(), 3);
        await page.getByRole('button', {name: 'Add view', exact: true}).click();
        const add = page.getByRole('dialog', {name: 'Add view', exact: true});
        await selectDiagramProfile(add, 'mindmap.basic@1');
        await add.getByLabel('Unique view name').fill('More ideas');
        await add.getByRole('button', {name: 'Apply', exact: true}).click();
        await add.waitFor({state: 'detached'});
        assert.equal(await page.getByLabel('Current view', {exact: true}).locator('option').count(), 4);
        // The Datasets dialog edits existing data in the same grid (designer plan D4).
        await page.getByRole('menubar').getByRole('menuitem', {name: 'WorkArea', exact: true}).click();
        await page.getByRole('menuitem', {name: 'Data sources and datasets…', exact: true}).click();
        const datasets = page.getByRole('dialog', {name: 'Datasets', exact: true});
        await datasets.getByLabel('Dataset', {exact: true}).selectOption({label: 'Budget'});
        await datasets.getByRole('button', {name: 'Enter data in a grid…', exact: true}).click();
        const edit = page.getByRole('dialog', {name: 'Edit data in a grid', exact: true});
        assert.equal(await edit.getByLabel('Row 1 column 2', {exact: true}).inputValue(), '120');
        await edit.getByLabel('Row 1 column 2', {exact: true}).fill('175');
        await edit.getByRole('button', {name: 'Apply', exact: true}).click(); await edit.waitFor({state: 'detached'});
        await page.waitForFunction(() => /item 175/.test(document.querySelector('#sbn-source').value));
    } finally {await s.close();}
});

test('standalone view persists, hides meta-workarea controls and constrains all navigation', async () => {
    const s = await session('website'); const {page} = s;
    try {
        await fileAction(page, 'New diagram…');
        const chooser = await chooseNewDocument(page, {mode: 'standalone', name: 'One diagram'});
        assert.equal(await page.getByRole('dialog', {name: 'Create WorkArea', exact: true}).count(), 0);
        await create(chooser, 'Sales');
        assert.equal(await source(page).inputValue(), 'workarea "One diagram"\n    with\n        mode standalone\nerd "Sales"\n');
        await addFromPalette(page, 'entity', 'Customer');
        assert.equal(await page.locator('.sbn-viewer').getAttribute('data-sbn-document-mode'), 'standalone');
        for (const name of ['Fit workarea', 'Expand view', 'Workarea', 'Add view']) assert.equal(await page.getByRole('button', {name, exact: true}).isVisible(), false);
        assert.equal(await page.getByLabel('Current view', {exact: true}).isVisible(), false);
        for (const [top, absent] of [['WorkArea', ['Workarea settings…', 'Add view…', 'Add document view…']], ['View', ['Fit workarea', 'Expand view', 'Mini-views when small']], ['Document', ['New document view…']]]) {
            await page.getByRole('menubar').getByRole('menuitem', {name: top, exact: true}).click();
            for (const name of absent) assert.equal(await page.getByRole('menuitem', {name, exact: true}).count(), 0);
            await page.keyboard.press('Escape');
        }
        const evidence = await page.evaluate(async () => {
            const {viewer} = SBN_SITE_STATE, h = SBN.getViewerHandle(viewer);
            const states = [];
            for (const request of [{kind:'fit-workarea'}, {kind:'restore'}, {kind:'back'}, {kind:'forward'}]) {
                await viewer.navigate(request);
                states.push({camera:h.viewport(), bounds:h.scene().bounds, expanded:h.expanded(), view:h.scene().views[0].ref});
            }
            for (const zoom of [4, .001]) {
                viewer.setViewport({bounds:{x:999999,y:-999999,width:50000,height:50000},zoom});
                states.push({camera:h.viewport(), bounds:h.scene().bounds, expanded:h.expanded(), view:h.scene().views[0].ref});
            }
            return states;
        });
        for (const {camera, bounds, expanded, view} of evidence) {
            assert.deepEqual(camera.activeView, view); assert.deepEqual(expanded, view);
            assert.ok(camera.bounds.x >= bounds.x - .01 && camera.bounds.y >= bounds.y - .01);
            assert.ok(camera.bounds.x + camera.bounds.width / camera.zoom <= bounds.x + bounds.width + .01);
            assert.ok(camera.bounds.y + camera.bounds.height / camera.zoom <= bounds.y + bounds.height + .01);
        }
        const saved = await page.evaluate(async () => {window.beforeReopen = SBN_SITE_STATE.viewer; return (await SBN_SITE_STATE.designer.save())[0].blob.text();});
        await page.locator('input[type=file]').setInputFiles({name:'solo.sbnd', mimeType:'text/plain', buffer:Buffer.from(saved)});
        await page.waitForFunction(() => SBN_SITE_STATE.viewer !== beforeReopen);
        assert.equal(await page.evaluate(() => SBN.getViewerHandle(SBN_SITE_STATE.viewer).runtime.sources().entry), 'solo.sbnd');
        assert.equal(await page.locator('.sbn-viewer').getAttribute('data-sbn-document-mode'), 'standalone');
        await page.locator('.sbn-viewer-stage [data-ref][aria-label="Customer"]').waitFor();
        await page.screenshot({path: join(reports, 'standalone-view.png')});
    } finally {await s.close();}
});

test('standalone extent grows and shrinks with the view and rejects a second view', async () => {
    const s = await session('website'); const {page} = s;
    try {
        const load = async text => {
            await source(page).fill(text); await page.getByRole('textbox',{name:'SBN source',exact:true}).press('Control+Enter');
            await page.waitForFunction(text => SBN.getViewerHandle(SBN_SITE_STATE.viewer).runtime.sources().files[0].text === text, text);
            await page.evaluate(() => SBN.getViewerHandle(SBN_SITE_STATE.viewer).whenRendered());
        };
        const basic = 'workarea Solo\n    with\n        mode standalone\nelement Customer as entity\nerd Sales\n    use Customer\n';
        await load(basic);
        const size = () => page.evaluate(() => ({bounds:SBN.getViewerHandle(SBN_SITE_STATE.viewer).scene().bounds, camera:SBN.getViewerHandle(SBN_SITE_STATE.viewer).viewport()}));
        const small = await size();
        await load(basic + '    use Order\n        with\n            position.x 2200\n            position.y 1200\n            pinned true\nelement Order as entity\n');
        const large = await size();
        assert.ok(large.bounds.width > small.bounds.width && large.bounds.height > small.bounds.height);
        await load(basic); const shrunk = await size();
        assert.deepEqual(shrunk.bounds, small.bounds);
        assert.ok(shrunk.camera.bounds.width / shrunk.camera.zoom <= shrunk.bounds.width + .01);
        await source(page).fill(basic + 'erd Forbidden\n    Hidden\n');
        await page.getByRole('textbox',{name:'SBN source',exact:true}).press('Control+Enter');
        await page.locator('.app-status.app-error').waitFor();
        assert.equal(await page.locator('.sbn-viewer-stage [aria-label="Hidden"]').count(), 0);
        assert.equal(await page.getByLabel('Current view', {exact:true}).locator('option').count(), 1);
        assert.match(await page.locator('.app-status').innerText(), /standalone workarea can contain only one view or document/);
    } finally {await s.close();}
});

test('blank canvas creation entry points all begin with the workarea choice', async () => {
    const s = await session('website'); const {page} = s;
    try {
        for (const label of ['Add view', 'Add element', 'New document…']) {
            await page.getByRole('button', {name:label, exact:true}).click();
            const first = page.getByRole('dialog', {name:'New document', exact:true});
            await first.waitFor();
            assert.equal(await first.getByRole('button', {name:'Create WorkArea', exact:true}).count(), 1);
            assert.equal(await first.getByRole('button', {name:'Create Standalone View', exact:true}).count(), 1);
            await first.getByRole('button', {name:'Cancel', exact:true}).click();
            assert.equal(await source(page).inputValue(), '');
        }
    } finally {await s.close();}
});
