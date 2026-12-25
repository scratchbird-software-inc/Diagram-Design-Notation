// The embed guide's recipe "Draw the picture without the DDN labels": chrome.banner false and chrome.footer false remove
// the banner ("DDN / <type> / ddn-next-1") and the footer (the diagram type) from the drawn picture; chrome.title false removes
// the title; chrome.banner_text and chrome.footer_text replace the words. Runs the built modular distribution in Chromium.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), work = process.env.DDN_BUILD_WORKAREA ?? resolve(root, '.work');
const distribution = process.env.DDN_DDN_DISTRIBUTION ?? join(work, 'builds/ddn-distribution');
const temp = process.env.DDN_TEMP_ROOT ?? join(work, 'tests');
const {chromium} = await import(pathToFileURL(join(process.env.DDN_PLAYWRIGHT_ROOT ?? join(work, 'tools/browser/node_modules/playwright'), 'index.mjs')).href);
const BASE = 'erd Sales\n    Customer\n    Order\n    connect Customer to Order\n';
const page = join(temp, 'embed-chrome-page'), file = join(page, 'index.html');
let browser;
before(async () => {
    mkdirSync(page, {recursive: true});
    writeFileSync(file, `<!doctype html><meta charset="utf-8"><div id="d" style="height:480px;width:800px"></div><script src="${pathToFileURL(join(distribution, 'modular/ddn-loader.js')).href}"></script><script>
window.run = async text => {
  const DDN = await DDN_LOADER.loadEntry('api:viewer'), runtime = DDN.createRuntime(DDN.createBrowserRuntimeOptions()), el = document.getElementById('d');
  el.innerHTML = '';
  const viewer = DDN.createViewer(el, { runtime, controls: 'host' });
  await viewer.open(DDN.createSourceSet(text));
  const capture = await viewer.capture({scope: {kind: 'workarea'}, format: 'svg', extent: 'content', includePreview: false});
  return capture.ok ? [...(await capture.artifacts[0].blob.text()).matchAll(/<text[^>]*>([^<]*)/g)].map(m => m[1]) : null;
};</script>`);
    browser = await chromium.launch({headless: true});
});
after(async () => {await browser?.close(); rmSync(page, {recursive: true, force: true});});
async function words(text) {
    const tab = await browser.newPage();
    try { await tab.goto(pathToFileURL(file).href); const result = await tab.evaluate(t => window.run(t), text); assert.ok(result, 'the picture was captured'); return result; }
    finally { await tab.close(); }
}

test('a picture carries the DDN banner, the title and the type footer unless they are switched off', async () => {
    const all = await words(BASE);
    assert.ok(all.some(t => /^DDN \/ .+ \/ ddn-next-1$/.test(t)), 'banner present by default');
    assert.ok(all.includes('Sales'), 'title present by default');
    assert.ok(all.some(t => /@\d+$/.test(t) && !t.startsWith('DDN')), 'footer (the diagram type) present by default');
});
test('chrome.banner false and chrome.footer false remove the DDN labels and keep the title and the diagram', async () => {
    const off = await words(BASE + '    with\n        chrome.banner false\n        chrome.footer false\n');
    assert.deepEqual(off.filter(t => /ddn-next-1|@\d+$/.test(t)), []);
    assert.ok(off.includes('Sales') && off.includes('Customer') && off.includes('Order'));
});
test('chrome.title false removes the title too, and the banner and footer words can be replaced', async () => {
    const bare = await words(BASE + '    with\n        chrome.banner false\n        chrome.title false\n        chrome.footer false\n');
    assert.ok(!bare.includes('Sales') && bare.includes('Customer'));
    const own = await words(BASE + '    with\n        chrome.banner_text "Sales model"\n        chrome.footer_text "v1"\n');
    assert.ok(own.includes('Sales model') && own.includes('v1') && !own.some(t => /ddn-next-1/.test(t)));
});
