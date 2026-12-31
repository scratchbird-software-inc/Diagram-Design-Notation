import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The verifier checks SBN a user edits; the viewer renders SBN that is
// already verified; the designer creates and edits (owner direction
// 2026-11-03). So a viewer verifies only while a designer is attached.
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const modules = join(process.env.SBN_BUILD_ROOT ?? resolve(root, '.work/builds/sbn'), 'sbn/packages');
const tool = process.env.SBN_PLAYWRIGHT_ROOT ?? resolve(root, '.work/tools/browser/node_modules/playwright');
const { chromium } = await import(pathToFileURL(join(tool, 'index.mjs')));
let server, browser, page, origin;
const errors = [];
const source = `element Customer as object : Customer
element Order as object : Order
view Main as sbn@1 : Main view
    use Customer
    use Order
    connect Customer to Order as assoc
`;

before(async () => {
    server = createServer(async (request, response) => {
        try {
            const pathname = new URL(request.url, 'http://localhost').pathname;
            if (pathname === '/') { response.setHeader('content-type', 'text/html'); response.end('<!doctype html><html><body style="margin:0"><main style="height:720px" id="host"></main></body></html>'); return; }
            const file = resolve(modules, '.' + pathname.replace(/^\/modules/, ''));
            if (!pathname.startsWith('/modules/') || relative(modules, file).startsWith('..') || !file.endsWith('.js')) { response.writeHead(404); response.end(); return; }
            response.setHeader('content-type', 'text/javascript'); response.end(await readFile(file));
        } catch { response.writeHead(404); response.end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    origin = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch({ headless: true });
    page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', error => errors.push(error.message));
});
after(async () => { await browser?.close(); await new Promise(resolve => server?.close(resolve)); assert.deepEqual(errors, []); });

test('a viewer renders without verifying and verifies only while a designer is attached', async () => {
    await page.goto(origin);
    const result = await page.evaluate(async text => {
        const { createRuntime, createNativeRuntimeOptions } = await import('/modules/runtime/src/index.js');
        const { createViewer, getViewerHandle } = await import('/modules/viewer/src/core.js');
        const { createDesigner } = await import('/modules/designer/src/index.js');
        const runtime = createRuntime(createNativeRuntimeOptions());
        let calls = 0;
        const verifyModel = runtime.verifier.verifyModel.bind(runtime.verifier);
        runtime.verifier.verifyModel = (...args) => { calls++; return verifyModel(...args); };
        const viewer = createViewer(document.getElementById('host'), { runtime });
        const handle = getViewerHandle(viewer);
        const opened = await viewer.open({ entry: 'main.sbnd', files: [{ id: 'main.sbnd', text, revision: '1', encoding: 'utf-8', writable: true }] });
        await handle.whenRendered(); await handle.refresh();
        const alone = { calls, rendered: !!handle.scene()?.items.length, loaded: !!opened.snapshot };
        const designer = createDesigner(viewer, { authority: { authorize: async () => ({ allowed: true, principal: 'browser-author', grants: ['model.edit'] }) } });
        await handle.whenRendered();
        const attached = calls;
        designer.destroy();
        const before = calls;
        await handle.refresh(); await handle.whenRendered();
        return { alone, attached, detached: calls - before };
    }, source);
    assert.equal(result.alone.loaded, true);
    assert.equal(result.alone.rendered, true);
    assert.equal(result.alone.calls, 0, 'a viewer alone does not verify');
    assert.ok(result.attached > 0, 'an attached designer verifies what the user edits');
    assert.equal(result.detached, 0, 'detaching the designer stops verification');
});
