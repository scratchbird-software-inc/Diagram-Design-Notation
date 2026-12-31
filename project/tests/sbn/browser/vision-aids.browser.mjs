// Vision aids part B: the reader's high-contrast theme redraws live, leaves the file alone, and stays out of exports.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {resolve, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const distribution = process.env.SBN_SBN_DISTRIBUTION ?? resolve(root, '.work/builds/sbn-distribution');
const tool = process.env.SBN_PLAYWRIGHT_ROOT ?? resolve(root, '.work/tools/browser/node_modules/playwright');
const {chromium} = await import(pathToFileURL(join(tool, 'index.mjs')));
let browser, page;
before(async () => {
    browser = await chromium.launch({headless: true});
    page = await browser.newPage({viewport: {width: 1200, height: 900}});
    await page.goto(pathToFileURL(join(distribution, 'sbn-visual-designer.html')).href);
    await page.waitForFunction(() => typeof window.SBN?.createViewer === 'function');
});
after(async () => { await browser?.close(); });

test("the reader's theme redraws at once, keeps the file, and is left out of exports", async () => {
    const text = 'erd Sales\n    Customer\n        with\n            background.color "#ffeeaa"\n            text.color "#553300"\n    Order\n    connect Customer to Order\n';
    const result = await page.evaluate(async text => {
        const element = document.createElement('div'); element.style.cssText = 'position:fixed;inset:0;background:white;z-index:10000'; document.body.append(element);
        const runtime = SBN.createRuntime(SBN.createNativeRuntimeOptions()), viewer = SBN.createViewer(element, {runtime}), handle = SBN.getViewerHandle(viewer);
        await viewer.open({entry: 'main.sbnd', files: [{id: 'main.sbnd', text, revision: 'r1', encoding: 'utf-8', writable: true}]});
        await handle.whenRendered();
        const stage = () => element.querySelector('.sbn-viewer-stage>svg').innerHTML;
        const before = stage();
        viewer.setReaderTheme('high-contrast-dark'); await handle.whenRendered();
        const during = stage();
        let unknown = false; try { viewer.setReaderTheme('no-such-theme'); } catch { unknown = true; }
        const exported = await viewer.capture({scope: {kind: 'workarea'}, format: 'svg', extent: 'content', includePreview: false, partial: 'label', stale: 'reject'});
        const exportedSvg = exported.ok ? await exported.artifacts[0].blob.text() : '';
        viewer.setReaderTheme(undefined); await handle.whenRendered();
        const after = stage(), source = runtime.sources().files[0].text;
        viewer.destroy(); runtime.destroy(); element.remove();
        return {before, during, after, exportedSvg, unknown, source};
    }, text);
    assert.match(result.before, /#ffeeaa/i, 'the file colour is drawn first');
    assert.doesNotMatch(result.during, /#ffeeaa/i, "the reader's theme replaces the file's colours");
    assert.match(result.during, /#000000/i);
    assert.match(result.exportedSvg, /#ffeeaa/i, "an export keeps the file's own colours");
    assert.match(result.after, /#ffeeaa/i, 'clearing the reader theme restores the file');
    assert.equal(result.unknown, true, 'an unknown theme is refused');
    assert.equal(result.source, text, 'the file is unchanged');
});
