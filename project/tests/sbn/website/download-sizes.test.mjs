// A download size is a number read from the file, so it must not be part of any translatable text: the key of a string
// is made from its English, and a size that changes with every build would orphan its translations each time.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page = readFileSync('website/download/index.html', 'utf8');
const english = JSON.parse(readFileSync('project/ddn/assets/languages/en/content.json', 'utf8'));
const size = /\d[\d.]* (?:MB|KB|bytes)/;

test('no translatable text of the site holds a download size', () => {
    const holding = Object.entries(english).filter(([, text]) => size.test(text)).map(([key]) => key);
    assert.deepEqual(holding, []);
});

test('each size in the Size row is marked as not translatable', () => {
    const cells = [...page.matchAll(/<dt[^>]*>Size<\/dt><dd([^>]*)>([^<]*)<\/dd>/g)];
    assert.ok(cells.length >= 10, 'the page lists the sizes of its downloads');
    for (const [, attributes, text] of cells) if (size.test(text)) assert.match(attributes, /data-ddn-no-i18n/, text);
});

test('a download button that names its size carries the size as a parameter and is keyed with {size} in its place', () => {
    const actions = [...page.matchAll(/<p class="pg-pack-actions"([^>]*)>(.*?)<\/p>/g)].filter(([, , inner]) => size.test(inner));
    assert.ok(actions.length >= 4, 'the viewer, designer, verifier and converter buttons name their size');
    for (const [, attributes, inner] of actions) {
        const params = /data-ddn-params="([^"]*)"/.exec(attributes), key = /data-ddn-i18n-html="([^"]*)"/.exec(attributes);
        assert.ok(params && key, inner);
        const value = JSON.parse(params[1].replaceAll('&quot;', '"')).size;
        assert.ok(inner.includes(value), 'the page shows the real size in English');
        assert.ok(english[key[1]].includes('{size}') && !size.test(english[key[1]]), 'the catalogue text names the size place');
    }
});

test('every language that translates such a button keeps the {size} place', () => {
    const keys = Object.entries(english).filter(([, text]) => text.includes('{size}')).map(([key]) => key);
    assert.ok(keys.length >= 4);
    for (const locale of ['cs', 'de', 'es', 'fr', 'hi', 'id', 'it', 'ja', 'ko', 'pa', 'pl', 'pt-BR', 'ru', 'sv', 'zh-Hans', 'zh-Hant']) {
        const content = JSON.parse(readFileSync(`project/ddn/assets/languages/${locale}/content.json`, 'utf8'));
        for (const key of keys) if (key in content) assert.ok(content[key].includes('{size}') && !size.test(content[key]), `${locale} ${key}`);
    }
});
