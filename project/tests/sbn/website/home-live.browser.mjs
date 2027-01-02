// The home page's live parts, in a real browser, from local files: the editable hero sheet (edit, invalid edit, reset, keyboard, lazy loading,
// no script) and the view switcher of "One model, many pictures". The drawing is made by the real viewer and the message by the real verifier.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {verifySource} from '../../../../tooling/website/verify-sbn.mjs';
import {lookText} from '../../../../tooling/website/gallery-looks.mjs';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), site = join(root, 'website'), reports = join(root, '.work/reports/sbn-modern-ui/home-live');
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
const home = (query = '') => pathToFileURL(join(site, 'index.html')).href + query;
const kanban = readFileSync(join(site, 'examples/basics/150-kanban-board.sbnd'), 'utf8');
const night = readFileSync(join(site, 'gallery/profiles/kanban-board-1--night.svg'), 'utf8');
const lineNumber = text => kanban.split('\n').findIndex(line => line.trim() === text) + 1;
const WIP = lineNumber('wip 3'), REFUND = lineNumber('element "Refund backlog"');
let browser;
before(async () => { mkdirSync(reports, {recursive: true}); browser = await chromium.launch({headless: true}); });
after(async () => { await browser?.close(); });

/** A page on the home file with the network closed. Requests of the page's own frame are recorded (the "Live render" panel is a separate frame). */
async function open(options = {}, query = '') {
    const context = await browser.newContext({viewport: {width: options.width ?? 1440, height: 1000}, reducedMotion: options.reducedMotion ?? 'reduce', colorScheme: 'dark', javaScriptEnabled: options.javaScriptEnabled ?? true});
    const network = [], errors = [], requested = [];
    await context.route(/^https?:\/\//, route => { network.push(route.request().url()); return route.abort(); });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (request.frame() === page.mainFrame()) requested.push(request.url()); });
    await page.goto(home(query));
    return {context, page, network, errors, requested};
}
const sheet = page => page.locator('[data-home-live]');
const line = (page, number) => page.locator(`input.ln-input[data-line="${number}"]`);
const picture = page => page.locator('[data-home-live] .pinned img');
const heavy = /download\/modular|home-live-(?:file|edit)|\/chunks\//;
const drawn = page => page.waitForFunction(() => document.querySelector('[data-home-live] .pinned img')?.getAttribute('src')?.startsWith('blob:') && !document.querySelector('[data-home-live]').hasAttribute('aria-busy'), null, {timeout: 60000});
const svgOf = page => page.evaluate(async () => (await fetch(document.querySelector('[data-home-live] .pinned img').src)).text());
const frame = page => page.locator('.pinned').evaluate(figure => { const box = figure.getBoundingClientRect(); return [Math.round(box.width * 10) / 10, Math.round(box.height * 10) / 10]; });
const edit = async (page, number, text) => { await line(page, number).fill(text); };

test('lazy loading: the page opens with no viewer code; the first touch of the sheet loads it, with a loading message', async () => {
    const {context, page, requested, network, errors} = await open();
    await page.waitForLoadState('load'); await page.waitForTimeout(400);
    assert.deepEqual(requested.filter(url => heavy.test(url)), [], 'no viewer, verifier or editor file before the first touch');
    assert.ok(requested.some(url => url.endsWith('assets/home-live.js')), 'only the small script is loaded');
    assert.equal(await sheet(page).getAttribute('data-ready'), null);
    await line(page, WIP).focus();
    assert.equal((await page.locator('.live-status').textContent()).trim(), 'Loading the viewer…', 'a clear loading state at once');
    assert.equal(await sheet(page).getAttribute('aria-busy'), 'true');
    await page.waitForFunction(() => document.querySelector('[data-home-live]').dataset.ready === 'true', null, {timeout: 60000});
    assert.ok(requested.some(url => url.endsWith('assets/home-live-edit.js')) && requested.some(url => url.endsWith('assets/home-live-file.js')));
    assert.ok(requested.some(url => url.endsWith('download/modular/sbn-loader.js')) && requested.some(url => /\/chunks\//.test(url)), 'the viewer was loaded on demand');
    assert.equal((await page.locator('.live-status').textContent()).trim(), '', 'the loading message is gone');
    assert.equal(await sheet(page).getAttribute('aria-busy'), null);
    assert.deepEqual(network, []); assert.deepEqual(errors, []);
    await context.close();
});

test('editing a value redraws the picture with the real viewer from the whole real file', async () => {
    const {context, page, errors} = await open();
    const before = await picture(page).getAttribute('src'), alt = await picture(page).getAttribute('alt'), sizeBefore = await frame(page);
    assert.equal(before, 'gallery/profiles/kanban-board-1--night.svg');
    await edit(page, WIP, '                    wip 2');
    await drawn(page);
    const svg = await svgOf(page);
    assert.match(svg, />4 \/ 2</, 'the limit chip now reads 4 / 2'); assert.doesNotMatch(svg, />4 \/ 3</);
    assert.match(svg, />Refund backlog</, 'the rest of the file is still drawn');
    assert.notEqual(await picture(page).getAttribute('alt'), alt, 'the description is not the one of the original picture');
    assert.ok((await picture(page).getAttribute('alt')).length > 20);
    assert.equal(await page.locator('.live-problem').isHidden(), true);
    assert.match(await page.locator('.live-status').textContent(), /The picture shows your change\. The numbered marks on the picture are hidden while you edit\./);
    assert.equal(await page.locator('.pinned .pin').first().isHidden(), true, 'the numbered marks of the original picture are hidden while edited');
    assert.equal(await page.locator('.sheet-source .pin').first().isVisible(), true, 'the line numbers stay with their lines');
    assert.ok(await line(page, WIP).evaluate(input => input.closest('.ln').classList.contains('changed')));
    // A card title is a value too.
    await edit(page, REFUND, '        element "Refund queue"'); await page.waitForTimeout(400);
    await page.waitForFunction(() => !document.querySelector('[data-home-live]').hasAttribute('aria-busy'));
    assert.match(await svgOf(page), />Refund queue</);
    // The frame is the same size as before the edit.
    assert.deepEqual(await frame(page), sizeBefore);
    assert.deepEqual(errors, []);
    await page.screenshot({path: join(reports, 'edited.png')});
    await context.close();
});

test('an unchanged file drawn by the real viewer is the very picture the build made; going back to the original value shows the shipped file again', async () => {
    const {context, page} = await open();
    await edit(page, WIP, '                    wip 3 '); // a trailing space: the file means the same
    await drawn(page);
    assert.equal(await svgOf(page), night, 'the viewer draws exactly the night SVG that the build made from the same file');
    await edit(page, WIP, '                    wip 3'); // the original text again
    await page.waitForFunction(() => document.querySelector('[data-home-live] .pinned img').getAttribute('src') === 'gallery/profiles/kanban-board-1--night.svg');
    assert.equal(await page.locator('.pinned .pin').first().isVisible(), true, 'the numbered marks return with the original picture');
    await context.close();
});

test('the night look the page applies is the build\'s own night look of that file, also for edited files', async () => {
    const {context, page} = await open();
    await line(page, WIP).focus();
    await page.waitForFunction(() => typeof window.SBN_HOME_LIVE_NIGHT === 'function');
    const cases = [kanban, kanban.replace('wip 3', 'wip 2'), kanban.replace('    with\n        id "board"', '    with\n        style\n            theme "forest"\n            background\n                color "#fff"\n        id "board"'), kanban.replace('title "Support team board"', 'title "A"\n        background\n            color "#eee"')];
    for (const text of cases) assert.equal(await page.evaluate(source => window.SBN_HOME_LIVE_NIGHT(source, 'board'), text), lookText(text, 'board', 'night'));
    await context.close();
});

test('an invalid edit shows the real verifier message under the sheet, marks the line, and keeps the last good picture dimmed', async () => {
    const {context, page, errors} = await open();
    await edit(page, WIP, '                    wip 2'); await drawn(page);
    const good = await picture(page).getAttribute('src');
    const bad = kanban.replace('wip 3', 'wip abc');
    const expected = (await verifySource(bad)).diagnostics.find(d => d.severity === 'error');
    const expectedLine = bad.slice(0, expected.source.start).split('\n').length;
    await edit(page, WIP, '                    wip abc');
    await page.waitForSelector('.live-problem:not([hidden])', {timeout: 60000});
    assert.equal((await page.locator('.live-problem code').textContent()), `${expected.code}: ${expected.message}`, 'the verifier\'s own words');
    assert.equal((await page.locator('.live-problem-lead').textContent()), `The verifier found a problem on line ${expectedLine}:`);
    assert.equal(await page.locator('.live-problem-kept').textContent(), 'The picture still shows your last good version.');
    assert.equal(await picture(page).getAttribute('src'), good, 'the last good drawing is still the one shown');
    assert.ok(await page.locator('.pinned').evaluate(figure => figure.classList.contains('stale')));
    assert.ok(Number(await picture(page).evaluate(image => getComputedStyle(image).opacity)) < 0.6, 'dimmed');
    const marked = line(page, expectedLine);
    assert.equal(await marked.getAttribute('aria-invalid'), 'true', 'the line the verifier points at is marked');
    assert.equal(await marked.evaluate(input => input.closest('.ln').classList.contains('bad')), true);
    assert.ok((await marked.getAttribute('aria-describedby')).length > 0);
    // The problem is under the sheet's two columns, and the picture did not move.
    const boxes = await page.evaluate(() => ({problem: document.querySelector('.live-problem').getBoundingClientRect().top, picture: document.querySelector('.pinned').getBoundingClientRect().bottom}));
    assert.ok(boxes.problem > boxes.picture, 'the message is under the picture and the lines');
    await page.screenshot({path: join(reports, 'invalid.png')});
    // Fixing the line clears the message and draws again.
    await edit(page, WIP, '                    wip 1');
    await page.waitForSelector('.live-problem', {state: 'hidden', timeout: 60000}); await drawn(page);
    assert.equal(await page.locator('.live-problem').isHidden(), true);
    assert.equal(await page.locator('.ln.bad').count(), 0);
    assert.match(await svgOf(page), />4 \/ 1</);
    assert.deepEqual(errors, []);
    await context.close();
});

test('an edit to a line the verifier is not happy with can also point at a line that is not shown', async () => {
    const {context, page} = await open();
    // Removing the quote closes nothing: the file no longer parses; the verifier names the line.
    const bad = kanban.replace('element "Refund backlog"', 'element "Refund backlog');
    const expected = (await verifySource(bad)).diagnostics.find(d => d.severity === 'error'), expectedLine = bad.slice(0, expected.source.start).split('\n').length;
    await edit(page, REFUND, '        element "Refund backlog');
    await page.waitForSelector('.live-problem:not([hidden])', {timeout: 60000});
    assert.equal(await page.locator('.live-problem code').textContent(), `${expected.code}: ${expected.message}`);
    const shown = await page.locator(`input.ln-input[data-line="${expectedLine}"]`).count() > 0;
    assert.match(await page.locator('.live-problem-lead').textContent(), shown ? /found a problem on line \d+:$/ : /which is not shown here:$/);
    await context.close();
});

test('Reset puts the original file, the original picture and the numbered marks back', async () => {
    const {context, page} = await open();
    await edit(page, WIP, '                    wip 2'); await drawn(page);
    await edit(page, WIP, '                    wip abc'); await page.waitForSelector('.live-problem:not([hidden])', {timeout: 60000});
    await page.getByRole('button', {name: 'Reset the file to the original'}).click();
    assert.equal(await line(page, WIP).inputValue(), '                    wip 3');
    assert.equal(await picture(page).getAttribute('src'), 'gallery/profiles/kanban-board-1--night.svg');
    assert.equal(await picture(page).getAttribute('alt'), 'A Kanban board in the night look, with four columns: To do, In progress, In review and Done. The In progress column shows 4 of 3 in red, and one card has a red bar and the word blocked.');
    assert.equal(await page.locator('.live-problem').isHidden(), true);
    assert.equal(await page.locator('.ln.bad, .ln.changed').count(), 0);
    assert.equal(await page.locator('.pinned .pin').first().isVisible(), true);
    assert.equal(await page.locator('.pinned.stale').count(), 0);
    assert.equal((await page.locator('.live-status').textContent()).trim(), 'The original picture is back.');
    // A late draw of an earlier edit never replaces the original picture.
    await page.waitForTimeout(600);
    assert.equal(await picture(page).getAttribute('src'), 'gallery/profiles/kanban-board-1--night.svg');
    await context.close();
});

test('the sheet works from the keyboard and has names for assistive technology', async () => {
    const {context, page} = await open();
    const boxes = page.getByRole('textbox');
    assert.equal(await boxes.count(), await page.locator('.sheet-source .ln[data-line]').count());
    assert.equal(await line(page, WIP).getAttribute('aria-label'), `Line ${WIP} of the file`);
    await page.getByRole('textbox', {name: `Line ${WIP} of the file`}).focus();
    assert.equal(await page.locator('.sheet-source').getAttribute('aria-label'), 'Part of the file that draws the board');
    // Move to the number with the keyboard and change it.
    await page.keyboard.press('End'); await page.keyboard.press('Backspace'); await page.keyboard.type('2');
    await drawn(page);
    assert.match(await svgOf(page), />4 \/ 2</);
    // Tab leaves the lines and reaches Reset; Enter presses it.
    const names = [];
    for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); names.push(await page.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent)); if (names.at(-1) === 'Reset the file to the original') break; }
    assert.equal(names.at(-1), 'Reset the file to the original');
    // The focus is visible on a line and on the button.
    assert.notEqual(await page.evaluate(() => { const style = getComputedStyle(document.activeElement); return style.outlineStyle; }), 'none');
    await page.keyboard.press('Enter');
    assert.equal(await line(page, WIP).inputValue(), '                    wip 3');
    assert.equal(await picture(page).getAttribute('src'), 'gallery/profiles/kanban-board-1--night.svg');
    // Shift+Tab returns to the last line; the focus ring of a line shows (it is on the row).
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement.classList.contains('ln-input')), true);
    assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement.closest('.ln')).outlineStyle), 'solid');
    await context.close();
});

test('without script the hero and the three pictures stay as they were: no text boxes, no switcher, no viewer code', async () => {
    const {context, page, requested} = await open({javaScriptEnabled: false});
    assert.equal(await page.locator('input.ln-input').count(), 0);
    assert.equal(await page.locator('.sheet-source .ln').count(), 16);
    assert.match(await page.locator('.sheet-source').textContent(), /wip 3/);
    assert.equal(await page.locator('.live-tools').evaluate(element => getComputedStyle(element).visibility), 'hidden', 'the Try-it line and Reset need script: their space is kept (so nothing moves when the script runs) but they are not shown');
    assert.equal(await picture(page).getAttribute('src'), 'gallery/profiles/kanban-board-1--night.svg');
    assert.equal(await page.locator('.pinned .pin').first().isVisible() || (await page.viewportSize()).width <= 640, true);
    assert.equal(await page.locator('[data-home-views]').isHidden(), true);
    assert.equal(await page.locator('.model-pictures img').count(), 3);
    assert.equal(await page.locator('.model-pictures').isVisible(), true);
    assert.equal(await page.locator('[data-home-live-only]').isHidden(), true);
    assert.match(await page.locator('[data-home-static]').first().textContent(), /Three of them are shown here\./);
    assert.deepEqual(requested.filter(url => heavy.test(url)), []);
    await context.close();
});

test('the text boxes sit exactly where the lines were: same rows, same indentation, nothing moves when the script runs', async () => {
    const still = await open({javaScriptEnabled: false}), live = await open();
    const rows = page => page.evaluate(() => [...document.querySelectorAll('.sheet-source .ln')].map(row => {
        const box = row.getBoundingClientRect(), input = row.querySelector('input');
        let left;
        if (input) left = input.getBoundingClientRect().left;
        else { const range = document.createRange(); range.selectNodeContents(row.lastChild); left = range.getBoundingClientRect().left; }
        return [Math.round(box.top * 10) / 10, Math.round(box.height * 10) / 10, Math.round(left * 10) / 10];
    }));
    const a = await rows(still.page), b = await rows(live.page);
    assert.equal(a.length, b.length);
    a.forEach(([top, height, left], index) => { assert.ok(Math.abs(top - b[index][0]) <= 1, 'row ' + index + ' top'); assert.ok(Math.abs(height - b[index][1]) <= 1, 'row ' + index + ' height'); assert.ok(Math.abs(left - b[index][2]) <= 1.5, 'row ' + index + ' text start'); });
    const frame = page => page.locator('.sheet').evaluate(element => { const box = element.getBoundingClientRect(); return [Math.round(box.width), Math.round(box.height)]; });
    assert.deepEqual(await frame(live.page), await frame(still.page), 'the sheet keeps its size');
    await still.context.close(); await live.context.close();
});

test('on a narrow screen a long line scrolls with the sheet instead of being cut off', async () => {
    const {context, page} = await open({width: 390});
    const longest = await page.evaluate(() => { const input = [...document.querySelectorAll('input.ln-input')].sort((x, y) => y.value.length - x.value.length)[0]; return {width: input.getBoundingClientRect().width, scroll: input.scrollWidth, client: input.clientWidth, container: input.closest('pre').clientWidth}; });
    assert.ok(longest.scroll <= longest.client + 1, 'the box is as wide as its text');
    assert.ok(longest.width > longest.container, 'so the sheet scrolls sideways');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'and the page does not');
    await context.close();
});

// ---- One model, many pictures ----------------------------------------------------------------------------------------------------------
const fileViews = readFileSync(join(site, 'examples/projections/views.sbnd'), 'utf8').split('\n').map(text => /^view "([^"]+)" as "([^"]+)"$/.exec(text)).filter(Boolean).map(([text, id, profile]) => ({id, profile, text}));
// The tabs are grouped in six perspectives, so they are in the groups' order, which is what the visible row shows. The tests read that
// order from the page (the unit test checks it holds every view of the file once) and then look each view up in the file.
const orderedViews = async page => { const ids = await page.locator('[role=tab]').evaluateAll(tabs => tabs.map(tab => tab.dataset.view)); return ids.map(id => fileViews.find(view => view.id === id)); };
const frontImage = page => page.locator('.view-frame img.on');

test('the switcher has one tab for every view of the file; each tab shows its own view and the line that asks for it', async () => {
    const {context, page, requested, errors, network} = await open();
    await page.waitForLoadState('load');
    const tabs = page.getByRole('tab'), views = await orderedViews(page);
    assert.equal(views.length, fileViews.length, 'as many tabs as the file has views');
    assert.equal(await tabs.count(), fileViews.length);
    assert.ok(views.every(Boolean) && new Set(views).size === fileViews.length, 'each view of the file once');
    assert.equal(await page.locator('.view-tabs .view-group').count(), 6, 'six perspective groups');
    assert.equal(await page.locator('.view-tabs .view-group [role=tab]').count(), fileViews.length, 'every tab is inside a group');
    assert.ok(views.length >= 27);
    assert.match(await page.locator('.model .measure').innerText(), new RegExp(`in ${views.length} different views\\. Choose a view to see it\\.`), 'the count comes from the file');
    assert.equal(await page.locator('.model-pictures').isHidden(), true, 'the three still pictures give way to the tabs');
    assert.equal(await page.locator('.view-tabs').getAttribute('aria-label'), 'Views of the same file');
    // No viewer code is used: the pictures are the build\'s own, one request each.
    for (let index = 0; index < views.length; index++) {
        const view = views[index], tab = tabs.nth(index);
        assert.equal(await tab.getAttribute('data-view'), view.id);
        await tab.click();
        await page.waitForFunction(id => document.querySelector('.view-frame img.on')?.getAttribute('src')?.endsWith('--' + id + '.svg') && document.querySelector('.view-frame img.on').complete, view.id);
        assert.equal(await tab.getAttribute('aria-selected'), 'true');
        assert.equal(await page.locator('[role=tab][aria-selected=true]').count(), 1);
        assert.equal(await page.locator('.view-line code').textContent(), view.text, 'the real line of the file for ' + view.id);
        assert.match(await page.locator('.view-caption').textContent(), new RegExp(`^View ${index + 1} of ${views.length}: `));
        assert.match(await frontImage(page).getAttribute('alt'), new RegExp(', ' + view.profile.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
        assert.equal(await frontImage(page).evaluate(image => image.naturalWidth > 0), true, view.id + ' picture loaded');
        assert.equal(await page.locator('[role=tabpanel]').getAttribute('aria-labelledby'), 'view-tab-' + view.id);
    }
    assert.deepEqual(requested.filter(url => heavy.test(url)), [], 'switching views loads no viewer code');
    assert.deepEqual(errors, []); assert.deepEqual(network, []);
    await context.close();
});

test('the tabs work from the keyboard: arrows move, Enter or Space shows, Home and End jump', async () => {
    const {context, page} = await open();
    const tabs = page.getByRole('tab'), selected = () => page.locator('[role=tab][aria-selected=true]').getAttribute('data-view'), views = await orderedViews(page);
    const start = await selected();
    await tabs.nth(views.findIndex(view => view.id === start)).focus();
    await page.keyboard.press('ArrowRight');
    const next = views[views.findIndex(view => view.id === start) + 1].id;
    assert.equal(await page.evaluate(() => document.activeElement.dataset.view), next, 'the arrow moves the focus');
    assert.equal(await selected(), start, 'but shows nothing yet');
    await page.keyboard.press('Enter');
    await page.waitForFunction(id => document.querySelector('.view-frame img.on')?.getAttribute('src')?.endsWith('--' + id + '.svg'), next);
    assert.equal(await selected(), next);
    await page.keyboard.press('End'); assert.equal(await page.evaluate(() => document.activeElement.dataset.view), views.at(-1).id);
    await page.keyboard.press('ArrowRight'); assert.equal(await page.evaluate(() => document.activeElement.dataset.view), views[0].id, 'wraps round');
    await page.keyboard.press('Home'); await page.keyboard.press('ArrowLeft'); assert.equal(await page.evaluate(() => document.activeElement.dataset.view), views.at(-1).id);
    await page.keyboard.press('Space');
    await page.waitForFunction(id => document.querySelector('.view-frame img.on')?.getAttribute('src')?.endsWith('--' + id + '.svg'), views.at(-1).id);
    assert.equal(await selected(), views.at(-1).id);
    // Only the tab that is in use is in the Tab order; Tab leaves the row.
    assert.equal(await page.locator('[role=tab][tabindex="0"]').count(), 1);
    // The focus is visible.
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'none');
    await context.close();
});

test('the picture changes with a short crossfade only when a tab is chosen, and not at all with reduced motion', async () => {
    const calm = await open({reducedMotion: 'reduce'}), lively = await open({reducedMotion: 'no-preference'});
    const duration = page => page.locator('.view-frame img').first().evaluate(image => getComputedStyle(image).transitionDuration);
    assert.equal(await duration(calm.page), '0s');
    assert.notEqual(await duration(lively.page), '0s');
    assert.ok(parseFloat(await duration(lively.page)) <= 0.3, 'short');
    // Nothing animates on load: the same picture stays, and the second image is hidden from assistive technology.
    assert.equal(await lively.page.locator('.view-frame img[aria-hidden=true]').count(), 1);
    await lively.page.getByRole('tab', {name: 'Gantt', exact: false}).click();
    await lively.page.waitForFunction(() => document.querySelectorAll('.view-frame img.on').length === 1 && document.querySelector('.view-frame img.on').getAttribute('src').endsWith('--gantt.svg'));
    assert.equal(await lively.page.locator('.view-frame img[aria-hidden=true]').count(), 1, 'one picture is announced');
    await calm.context.close(); await lively.context.close();
});

test('the tabs and the live sheet speak French when the page does', async () => {
    const {context, page} = await open({}, '?lang=fr');
    const french = JSON.parse(readFileSync(join(root, 'project/sbn/assets/languages/fr/website.json'), 'utf8'));
    await page.waitForFunction(() => document.documentElement.lang === 'fr');
    assert.equal(await page.getByRole('tab').first().textContent(), french['web.home.views.name.flowchart']);
    assert.equal(await page.locator('.view-tabs').getAttribute('aria-label'), french['web.home.views.label']);
    assert.equal(await line(page, WIP).getAttribute('aria-label'), french['web.home.live.line'].replace('{line}', String(WIP)));
    assert.equal((await page.locator('.live-reset').textContent()).trim(), french['web.home.live.reset']);
    await page.locator('[role=tab][data-view=raci]').click();
    await page.waitForFunction(() => document.querySelector('.view-frame img.on')?.getAttribute('src')?.endsWith('--raci.svg'));
    assert.match(await page.locator('.view-caption').textContent(), /^Vue \d+ sur /);
    await line(page, WIP).fill('                    wip abc');
    await page.waitForSelector('.live-problem:not([hidden])', {timeout: 60000});
    assert.match(await page.locator('.live-problem-lead').textContent(), /^Le vérificateur a trouvé un problème à la ligne \d+\s:$/);
    await context.close();
});

// ---- Looks, themes and widths -------------------------------------------------------------------------------------------------------------
const themes = ['dark', 'light', 'midnight', 'warm', 'forest', 'graphite', 'contrast-light', 'contrast-dark'];
test('the new parts keep their contrast in all eight themes, in the states a visitor sees', async () => {
    const {context, page} = await open();
    await line(page, WIP).fill('                    wip abc'); await page.waitForSelector('.live-problem:not([hidden])', {timeout: 60000});
    const problems = [];
    for (const theme of themes) {
        await page.getByLabel('Website theme', {exact: true}).selectOption(theme);
        const found = await page.evaluate(() => {
            const to = value => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1; const c = canvas.getContext('2d', {willReadFrequently: true}); c.clearRect(0, 0, 1, 1); c.fillStyle = '#000'; c.fillStyle = value; c.fillRect(0, 0, 1, 1); const [r, g, b, a] = c.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; };
            const over = (top, under) => top[3] >= 1 ? top : [0, 1, 2].map(i => Math.round(top[i] * top[3] + under[i] * (1 - top[3]))).concat([1]);
            const backdrop = element => { let layers = [], node = element; while (node && node.nodeType === 1) { layers.push(to(getComputedStyle(node).backgroundColor)); node = node.parentElement; } let result = to(getComputedStyle(document.documentElement).backgroundColor); if (result[3] < 1) result = [255, 255, 255, 1]; for (const layer of layers.reverse()) if (layer[3] > 0) result = over(layer, result); return result; };
            const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
            const contrast = element => { const bg = backdrop(element), fg = over(to(getComputedStyle(element).color), bg), [x, y] = [lum(fg), lum(bg)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
            const out = [];
            const check = (label, selector, minimum = 4.5) => { for (const element of document.querySelectorAll(selector)) { if (!element.getClientRects().length) continue; const ratio = contrast(element); if (ratio < minimum) out.push(`${label}: ${ratio.toFixed(2)}`); } };
            check('line', '.sheet-source .ln-input'); check('bad line', '.ln.bad .ln-input'); check('note', '.live-try'); check('status', '.live-status'); check('problem', '.live-problem-lead, .live-problem-kept, .live-problem-text code');
            check('reset', '.live-reset'); check('tab', '.view-tabs [role=tab]'); check('caption', '.view-caption'); check('keys', '.view-keys'); check('source line', '.view-line code');
            return out;
        });
        for (const message of found) problems.push(theme + ' ' + message);
    }
    assert.deepEqual(problems, []);
    await context.close();
});

for (const [width, theme] of [[1440, 'dark'], [1440, 'light'], [390, 'dark'], [390, 'light']]) test(`at ${width} px in the ${theme} look nothing overflows, and screenshots are kept`, async () => {
    const {context, page, errors} = await open({width}, '?theme=' + theme);
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.equal(await overflow(), true);
    await line(page, WIP).fill('                    wip 2'); await drawn(page);
    await page.locator('[data-home-live]').screenshot({path: join(reports, `hero-edited-${width}-${theme}.png`)});
    await line(page, WIP).fill('                    wip abc'); await page.waitForSelector('.live-problem:not([hidden])', {timeout: 60000});
    assert.equal(await overflow(), true, 'the message does not widen the page');
    await page.locator('[data-home-live]').screenshot({path: join(reports, `hero-invalid-${width}-${theme}.png`)});
    for (const id of ['raci', 'gantt', 'chart_pie']) { await page.locator('#view-tab-' + id).click(); await page.waitForFunction(name => document.querySelector('.view-frame img.on')?.getAttribute('src')?.endsWith('--' + name + '.svg'), id); await page.waitForTimeout(350); await page.locator('.model').screenshot({path: join(reports, `switcher-${id}-${width}-${theme}.png`)}); }
    assert.equal(await overflow(), true);
    // The picture frame is always the same box, whichever view is shown.
    const sizes = new Set();
    for (const id of ['flowchart', 'shape_atlas', 'sipoc']) { await page.locator('#view-tab-' + id).click(); await page.waitForFunction(name => document.querySelector('.view-frame img.on')?.getAttribute('src')?.endsWith('--' + name + '.svg'), id); sizes.add(await page.locator('.view-frame').evaluate(frame => { const box = frame.getBoundingClientRect(); return Math.round(box.width) + 'x' + Math.round(box.height); })); }
    assert.equal(sizes.size, 1, 'the frame does not change size: ' + [...sizes]);
    assert.deepEqual(errors, []);
    await context.close();
});
