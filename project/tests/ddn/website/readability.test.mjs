// The reading-level measure used to check the teaching pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import {syllables, split, grade, proseOf, scoreHtml} from '../../../../tooling/website/readability.mjs';

test('syllables of ordinary English words', () => {
    for (const [word, count] of [['cat', 1], ['table', 2], ['make', 1], ['diagram', 3], ['picture', 2], ['relationship', 4], ['made', 1], ['connected', 3], ['the', 1], ['boxes', 2], ['idea', 3], ['radio', 3], ['makes', 1], ['wanted', 2], ['used', 1], ['million', 2], ['arrow', 2]])
        assert.equal(syllables(word), count, word);
});
test('sentences end at a stop or at the end of a list item', () => {
    assert.equal(split('A box holds a name. It has two lines!\nA list item without a stop').sentences, 3);
    assert.equal(split('Use e.g. a box.').sentences, 1);
});
test('simple text reads at a low grade and dense text at a high one', () => {
    assert.ok(grade('A box is a shape. You put a name in it. Lines join the boxes.') < 3);
    assert.ok(grade('Notwithstanding considerable architectural heterogeneity, interoperability necessitates standardisation of representational conventions.') > 15);
});
test('the grade matches the Flesch-Kincaid formula', () => {
    // 4 words, 1 sentence, 4 syllables: 0.39 * 4 + 11.8 * 1 - 15.59
    assert.equal(grade('Cats sit on mats.'), Math.round((0.39 * 4 + 11.8 * 1 - 15.59) * 10) / 10);
});
test('only the readable prose of a page is measured', () => {
    const html = '<html><body><header><p>Menu stuff</p></header><main><h1>Title words here</h1><p>A box holds a name.</p><pre>very_long_identifier_name</pre><table><tr><td>cell</td></tr></table><ul><li>Draw a line.</li></ul></main></body></html>';
    assert.equal(proseOf(html), 'A box holds a name.\nDraw a line.');
    assert.equal(typeof scoreHtml(html), 'number');
});
