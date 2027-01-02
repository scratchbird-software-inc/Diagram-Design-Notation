// Hindi (hi) and Punjabi (pa, Gurmukhi script, India): registered as full drafts, seeded with English, filled in by translators.
// This file keeps the seeded state honest and is the gate the final step turns on:
//   - until translation is complete the keys still in English are listed in untranslated-seed.json, and a key may be on the list only while it is still English;
//   - every other value must be translated (not the English text, written in the language's script, with the English's placeholders and markup);
//   - the gate test "the untranslated list is empty" is on (the first complete draft is in); both languages stay draft until a native speaker signs off.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), assets = join(root, 'project/sbn/assets/languages');
const fill = await import(pathToFileURL(join(root, 'project/sbn/tooling/language-fill.mjs')).href);
const manifest = JSON.parse(readFileSync(join(assets, 'manifest.json'), 'utf8'));
const seed = JSON.parse(readFileSync(join(assets, 'untranslated-seed.json'), 'utf8'));
const english = fill.englishGroups();
const allEnglishKeys = Object.fromEntries(Object.entries(english).map(([file, messages]) => [file, Object.keys(messages)]));
const glossary = locale => JSON.parse(readFileSync(join(assets, locale, '_glossary.json'), 'utf8'));
// The translation is complete (draft, awaiting native review), so the gate is always on.

for (const [locale, nameInOwnScript] of [['hi', 'हिन्दी'], ['pa', 'ਪੰਜਾਬੀ']]) {
    const entry = manifest.languages.find(language => language.locale === locale);
    test(`${locale}: registered as a draft with a full page catalogue, named in its own script`, () => {
        assert.ok(entry, 'listed in manifest.json');
        assert.equal(entry.name, nameInOwnScript);
        assert.equal(entry.draft, true, 'marked draft until the native reviewer signs off');
        assert.equal(entry.content, true, 'carries the page text like fr, de, es and ja');
        assert.equal(entry.direction, undefined, 'left to right');
        assert.ok(fill.SCRIPTS[locale].test(entry.name));
    });
    test(`${locale}: every English group file exists with exactly the English keys, in the English order`, () => {
        for (const [file, keys] of Object.entries(allEnglishKeys)) {
            assert.ok(existsSync(join(assets, locale, file)), file);
            assert.deepEqual(Object.keys(fill.readGroup(locale, file)), keys, `${locale}/${file}`);
        }
        const files = readdirSync(join(assets, locale)).filter(name => name.endsWith('.json') && !name.startsWith('_')).sort();
        assert.deepEqual(files, Object.keys(allEnglishKeys), 'no extra group files');
        for (const name of ['_glossary.json']) assert.ok(existsSync(join(assets, locale, name)), name);
    });
    test(`${locale}: the glossary has the same terms as the other languages, each in the language's script`, () => {
        const terms = Object.keys(glossary('fr')), own = glossary(locale);
        // The language may carry more terms than the shared list (the review pass added the ones it decided); it must carry all of the shared ones, first and in order.
        assert.deepEqual(Object.keys(own).slice(0, terms.length), terms);
        for (const [term, value] of Object.entries(own)) assert.ok(fill.SCRIPTS[locale].test(value), `${term}: ${value}`);
        assert.equal(new Set(terms.map(term => own[term])).size, terms.length, 'two terms have the same translation');
    });
    test(`${locale}: the untranslated list names real keys, only while they are still English`, () => {
        const listed = fill.seededKeys(locale);
        for (const id of listed) {
            const [file, ...rest] = id.split(':'), key = rest.join(':');
            assert.ok(file in english && key in english[file], `${id} is not an English key`);
            assert.equal(fill.readGroup(locale, file)[key], english[file][key], `${id} is translated: remove it from untranslated-seed.json (node project/sbn/tooling/language-fill.mjs apply does that)`);
            assert.ok(!fill.hasNothingToTranslate(english[file][key]), `${id} has nothing to translate and does not belong on the list`);
        }
        assert.equal(new Set(listed).size, fill.pending(locale).length, 'a key is listed twice');
    });
    test(`${locale}: every value not on the untranslated list is translated, in the right script, with the English's placeholders and markup`, () => {
        const listed = fill.seededKeys(locale), allow = fill.sameAllowed(locale), problems = [];
        for (const [file, messages] of Object.entries(english)) {
            const own = fill.readGroup(locale, file);
            for (const key of Object.keys(messages)) {
                const id = file + ':' + key;
                if (listed.has(id)) continue;
                const found = fill.problemsWith(locale, key, messages[key], own[key], {allowSame: allow.has(id), general: messages[key.split('#')[0] + '#other']});
                if (found.length) problems.push(`${id}: ${found.join('; ')}`);
            }
        }
        assert.deepEqual(problems.slice(0, 20), [], `${problems.length} problems`);
    });
    test(`${locale}: the untranslated list holds every key that has words to translate, and only those (counted)`, t => {
        const total = Object.values(allEnglishKeys).reduce((n, keys) => n + keys.length, 0);
        const exempt = Object.values(english).flatMap(messages => Object.values(messages)).filter(text => fill.hasNothingToTranslate(text)).length;
        const done = Object.keys(english).flatMap(file => Object.entries(english[file]).filter(([key, text]) => !fill.seededKeys(locale).has(file + ':' + key) && !fill.hasNothingToTranslate(text))).length;
        assert.equal(fill.pending(locale).length + done + exempt, total, 'every key is on the list, translated, or has nothing to translate');
        t.diagnostic(`${locale}: ${total} keys, ${exempt} need no translation, ${fill.pending(locale).length} still on the untranslated list, ${done} translated`);
    });
    // The gate: always on now that the first complete draft is in; a new English string fails here until it is translated.
    test(`${locale}: GATE the untranslated list is empty`, () => {
        assert.deepEqual(fill.pending(locale), []);
        assert.ok(existsSync(join(assets, locale, '_source.json')), 'stamp the translation: node project/sbn/tooling/language-source.mjs --stamp ' + locale);
    });
}
test('the untranslated list is empty for any language that is not marked draft', () => {
    for (const language of manifest.languages.filter(entry => entry.locale === 'hi' || entry.locale === 'pa')) if (!language.draft) assert.deepEqual(fill.pending(language.locale), [], `${language.locale} is no longer a draft but still has untranslated keys`);
});
test('the same-as-english list names real keys', () => {
    const same = JSON.parse(readFileSync(join(assets, 'same-as-english.json'), 'utf8'));
    for (const locale of manifest.languages.map(entry => entry.locale).filter(locale => locale !== 'en')) for (const id of same[locale] ?? []) { const [file, ...rest] = id.split(':'); assert.ok(file in english && rest.join(':') in english[file], id); }
});
test('the exemption rule: a value with no words to translate may stay English; a value with words may not', () => {
    for (const text of ['{count}', 'SVG', '<code>x</code>', 'sbn-viewer.html', '{name} · SBN', 'PNG · SVG']) assert.equal(fill.hasNothingToTranslate(text), true, text);
    for (const text of ['Open', 'Export as PNG', '<strong>Hello</strong>', 'Save {name}']) assert.equal(fill.hasNothingToTranslate(text), false, text);
});
test('the checks refuse what a translator must not do', () => {
    const p = (locale, key, english, value) => fill.problemsWith(locale, key, english, value);
    assert.deepEqual(p('hi', 'k', 'Open {name}…', 'खोलें {name}…'), []);
    assert.match(p('hi', 'k', 'Open {name}', 'खोलें').join(), /placeholders/);
    assert.match(p('hi', 'k', 'Open', 'Open').join(), /still the English/);
    assert.match(p('hi', 'k', 'Open', 'ਖੋਲ੍ਹੋ').join(), /no Devanagari/);
    assert.match(p('pa', 'k', 'Open', 'खोलें').join(), /no Gurmukhi/);
    assert.match(p('pa', 'k', 'Open…', 'ਖੋਲ੍ਹੋ').join(), /closing …/);
    assert.match(p('hi', 'c.12345678', 'Read <strong>this</strong>', 'यह पढ़ें').join(), /markup/);
    assert.match(p('hi', 'k', 'About SBN', 'के बारे में').join(), /SBN/);
    assert.deepEqual(p('hi', 'k', 'SBN', 'SBN'), []);
    assert.deepEqual(fill.problemsWith('hi', 'k#one', 'One item', '{count} आइटम', {general: '{count} items'}), []);
    assert.match(fill.problemsWith('hi', 'k#one', 'One item', '{total} आइटम', {general: '{count} items'}).join(), /does not have/);
});
