// The embed guide's recipe "Draw the picture without the SBN labels": chrome.banner false and chrome.footer false remove
// the banner ("SBN / <type> / sbnd_v1.00") and the footer (the diagram type) from the drawn picture; chrome.title false removes
// the title; chrome.banner_text and chrome.footer_text replace the words. Runs the built modular distribution in Chromium.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), work = process.env.SBN_BUILD_WORKAREA ?? resolve(root, '.work');
const distribution = process.env.SBN_SBN_DISTRIBUTION ?? join(work, 'builds/sbn-distribution');
const temp = process.env.SBN_TEMP_ROOT ?? join(work, 'tests');
const {chromium} = await import(pathToFileURL(join(process.env.SBN_PLAYWRIGHT_ROOT ?? join(work, 'tools/browser/node_modules/playwright'), 'index.mjs')).href);
const BASE = 'erd Sales\n    Customer\n    Order\n    connect Customer to Order\n';
const page = join(temp, 'embed-chrome-page'), file = join(page, 'index.html');
let browser;
before(async () => {
    mkdirSync(page, {recursive: true});
    writeFileSync(file, `<!doctype html><meta charset="utf-8"><div id="d" style="height:480px;width:800px"></div><script src="${pathToFileURL(join(distribution, 'modular/sbn-loader.js')).href}"></script><script>
window.run = async text => {
  const SBN = await SBN_LOADER.loadEntry('api:viewer'), runtime = SBN.createRuntime(SBN.createBrowserRuntimeOptions()), el = document.getElementById('d');
  el.innerHTML = '';
  const viewer = SBN.createViewer(el, { runtime, controls: 'host' });
  await viewer.open(SBN.createSourceSet(text));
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

test('a picture carries the SBN banner, the title and the type footer unless they are switched off', async () => {
    const all = await words(BASE);
    assert.ok(all.some(t => /^SBN \/ .+ \/ sbnd_v1.00$/.test(t)), 'banner present by default');
    assert.ok(all.includes('Sales'), 'title present by default');
    assert.ok(all.some(t => /@\d+$/.test(t) && !t.startsWith('SBN')), 'footer (the diagram type) present by default');
});
test('chrome.banner false and chrome.footer false remove the SBN labels and keep the title and the diagram', async () => {
    const off = await words(BASE + '    with\n        chrome.banner false\n        chrome.footer false\n');
    assert.deepEqual(off.filter(t => /sbnd_v1.00|@\d+$/.test(t)), []);
    assert.ok(off.includes('Sales') && off.includes('Customer') && off.includes('Order'));
});
test('chrome.title false removes the title too, and the banner and footer words can be replaced', async () => {
    const bare = await words(BASE + '    with\n        chrome.banner false\n        chrome.title false\n        chrome.footer false\n');
    assert.ok(!bare.includes('Sales') && bare.includes('Customer'));
    const own = await words(BASE + '    with\n        chrome.banner_text "Sales model"\n        chrome.footer_text "v1"\n');
    assert.ok(own.includes('Sales model') && own.includes('v1') && !own.some(t => /sbnd_v1.00/.test(t)));
});
