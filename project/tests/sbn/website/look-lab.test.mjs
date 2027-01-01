// The Look laboratory's extra choices (direction, and removing the top and bottom lines): the markup, the scripts and the looks file behind them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
const read = path => readFileSync(path, 'utf8');
const english = JSON.parse(read('project/sbn/assets/languages/en/website.json'));

test('every page with the laboratory has the extra choices, keyed for translation, and the scripts that draw them', () => {
    for (const page of ['website/index.html', 'website/features/appearance.html', 'website/action/index.html']) {
        const html = read(page);
        assert.match(html, /data-lab-extra hidden/, page);
        assert.match(html, /<select data-labx="direction">/, page);
        assert.match(html, /<input type="checkbox" data-labx="lines">/, page);
        for (const key of ['web.learn.direction', 'web.learn.direction.as-drawn', 'web.learn.direction.right', 'web.learn.direction.down', 'web.lab.nolines', 'web.learn.drawing', 'web.learn.error'])
            assert.ok(html.includes(`data-sbn-i18n="${key}"`), `${page}: ${key}`);
        // The drawing module and the re-styler load before the laboratory script, which needs both.
        const order = ['assets/live-draw.js', 'assets/learn-restyle.js', 'assets/lab-live.js'].map(name => html.indexOf(name));
        assert.ok(order.every(at => at > 0) && order[0] < order[2] && order[1] < order[2], `${page}: scripts in order`);
    }
    assert.equal(english['web.lab.nolines'], 'Remove the top and bottom lines');
});

test('the attribute the controls use does not collide with the notes sheets of review-a.js, which take [data-lab]', () => {
    for (const page of ['website/index.html', 'website/features/appearance.html'])
        assert.ok(!/<(?:select|input|span)[^>]* data-lab=/.test(read(page)), page);
});

test('the looks file the viewer draws from is the gallery\'s looks file, word for word', () => {
    assert.ok(existsSync('website/assets/lab-file.js'));
    const script = read('website/assets/lab-file.js'), window = {};
    new Function('window', script)(window);
    assert.equal(window.SBN_LAB_FILE.entry, 'looks.sbnd');
    assert.equal(window.SBN_LAB_FILE.text, read('website/examples/gallery/src/looks.sbnd'));
});
