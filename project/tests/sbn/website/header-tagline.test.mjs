// The line under the name in the header ("Design · describe · connect") is shown on ordinary desktop windows. It is hidden only where the
// menu would run into it (901 to 1279 pixels wide, and phones), it is cut with an ellipsis rather than pushing the menu when a translation
// is long, and the pages still carry it, so it cannot go missing again without a test noticing.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css = readFileSync('website/assets/site.css', 'utf8');

test('the tagline is hidden only below 1280 pixels and on phones, and is shown and capped from 1280 up', () => {
    const start = css.indexOf('@media(min-width:901px) and (max-width:1500px){'), end = css.indexOf('\n}', start), narrow = css.slice(start, end);
    assert.ok(start > 0 && narrow.includes('.wordmark .name small{display:none}'), 'the rule that hides the tagline on narrow desktops is still there');
    assert.ok(css.includes('@media(min-width:1280px) and (max-width:1500px){.wordmark .name{max-width:11.5rem}.wordmark .name small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}'));
    assert.ok(css.includes('@media(max-width:430px){.wordmark .name small{display:none}'));
});

test('every page carries the tagline under the name', () => {
    for (const page of ['website/index.html', 'website/docs/index.html', 'website/status/index.html'])
        assert.match(readFileSync(page, 'utf8'), /<small data-sbn-i18n="web\.tagline">Design · describe · connect<\/small>/, page);
});
