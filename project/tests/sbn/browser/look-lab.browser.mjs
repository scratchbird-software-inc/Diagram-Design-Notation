// The Look laboratory on the home page: the direction and the "remove the top and bottom lines" choices draw the picture again with the real viewer.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
let browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});

test('direction and the top and bottom lines redraw the picture; the buttons keep both choices; clearing them brings back the drawn picture', async () => {
    const page = await (await browser.newContext({viewport: {width: 1300, height: 1000}})).newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(new URL('website/index.html', 'file://' + root + '/').href);
    const lab = page.locator('.pg-lab').first();
    await lab.waitFor();
    const read = () => lab.evaluate(box => {
        const image = box.querySelector('[data-out="img"]');
        return {drawn: image.src.startsWith('blob:'), width: image.width, height: image.height, code: box.querySelector('[data-out="code"]').textContent, status: box.querySelector('[data-labx="status"]').textContent, alt: image.alt};
    });
    assert.equal(await lab.locator('[data-lab-extra]').isVisible(), true, 'the extra choices show once script runs');
    const start = await read();
    assert.equal(start.drawn, false);

    await lab.locator('[data-labx="direction"]').selectOption('down');
    await page.waitForFunction(() => document.querySelector('.pg-lab [data-out="img"]').src.startsWith('blob:'), null, {timeout: 90000});
    const portrait = await read();
    assert.ok(portrait.height > portrait.width, 'portrait is taller than it is wide');
    assert.match(portrait.code, /direction "down"/);

    await lab.locator('[data-labx="lines"]').check();
    await page.waitForFunction(h => document.querySelector('.pg-lab [data-out="img"]').height < h, portrait.height, {timeout: 90000});
    const bare = await read();
    assert.match(bare.code, /banner false\n\s+footer false/);

    await lab.locator('button[data-value="neo"]').first().click();
    await page.waitForFunction(() => /neo/.test(document.querySelector('.pg-lab [data-out="img"]').alt) && document.querySelector('.pg-lab [data-out="img"]').src.startsWith('blob:'), null, {timeout: 90000});
    const neo = await read();
    assert.match(neo.code, /direction "down"/, 'the look button keeps the direction');
    assert.match(neo.code, /banner false/, 'the look button keeps the removed lines');

    await lab.locator('[data-labx="direction"]').selectOption('');
    await lab.locator('[data-labx="lines"]').uncheck();
    await page.waitForFunction(() => !document.querySelector('.pg-lab [data-out="img"]').src.startsWith('blob:'), null, {timeout: 20000});
    const back = await read();
    assert.equal(back.width, start.width);
    assert.ok(!/direction|banner/.test(back.code), 'the lines that set the picture go back to the look and colours alone');
    assert.deepEqual(errors, []);
});
