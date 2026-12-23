// The gallery's Browse tree starts collapsed (only the "All diagram types" row is open), opens the group of an #audience-<id> link
// or a selected diagram type, and can be driven with the arrow keys with a single link in the tab order.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), site = join(root, 'website');
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
let browser;
before(async () => { browser = await chromium.launch({headless: true}); });
after(async () => { await browser?.close(); });
const open = async hash => {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}});
    await page.goto(pathToFileURL(join(site, 'gallery/index.html')).href + '?lang=en' + (hash ?? ''));
    await page.waitForFunction(() => document.querySelectorAll('.gallery-grid > figure').length > 0 && document.querySelectorAll('#gallery-tree .row[data-group]').length > 1);
    return page;
};
const expanded = page => page.evaluate(() => [...document.querySelectorAll('#gallery-tree .row[data-group]')].filter(row => row.dataset.group && row.querySelector('.x')?.getAttribute('aria-expanded') === 'true').map(row => row.dataset.group));
test('every group is collapsed by default', async () => {
    const page = await open('');
    assert.deepEqual(await expanded(page), []);
    assert.equal(await page.locator('#gallery-tree .row[data-group=""] .x').getAttribute('aria-expanded'), 'true', 'the all-types row stays open');
    assert.equal(await page.locator('#gallery-tree li li li:visible').count(), 0, 'no diagram type is listed until a group is opened');
    await page.close();
});
test('an audience link opens its own group only', async () => {
    const page = await open('#audience-biz');
    assert.deepEqual(await expanded(page), ['biz']);
    assert.ok(await page.locator('#gallery-tree li li li:visible').count() > 5);
    await page.close();
});
test('arrow keys move through the tree and open and close groups', async () => {
    const page = await open('');
    assert.equal(await page.locator('#gallery-tree .row a[tabindex="0"]').count(), 1, 'one link is in the tab order');
    await page.locator('#gallery-tree .row a[tabindex="0"]').focus();
    await page.keyboard.press('ArrowDown');
    const second = await page.evaluate(() => document.activeElement.getAttribute('href'));
    assert.match(second, /^#audience-/);
    await page.keyboard.press('ArrowRight');
    assert.equal((await expanded(page)).length, 1, 'right arrow opens the group');
    await page.keyboard.press('ArrowDown');
    assert.match(await page.evaluate(() => document.activeElement.getAttribute('href')), /^#profile-/, 'down goes into the opened group');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowLeft');
    assert.deepEqual(await expanded(page), [], 'left arrow closes it');
    await page.close();
});
