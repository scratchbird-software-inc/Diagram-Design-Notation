// Every shipped interface language is complete and well formed: all English keys, the same placeholders, every plural
// form the language needs, and the terms that must not be translated left alone. Drafts are held to the same standard.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), assets = join(root, 'project/sbn/assets/languages');
const read = locale => Object.assign({}, ...readdirSync(join(assets, locale)).filter(f => f.endsWith('.json') && !f.startsWith('_')).sort().map(f => JSON.parse(readFileSync(join(assets, locale, f), 'utf8'))));
const english = read('en'), manifest = JSON.parse(readFileSync(join(assets, 'manifest.json'), 'utf8'));
const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
/** Terms that stay as written in every language. */
const protectedTerms = ['SBN', 'SBNN', 'SBNA', 'Mermaid', 'SVG', 'PNG', 'JSON', 'CSS', 'ScratchBird Software Inc.', 'ScratchWeaver', 'GPL-2.0-or-later', 'scratchbird.ca'];
const base = key => key.split('#')[0];
const {fingerprint} = await import(pathToFileURL(join(root, 'project/sbn/tooling/language-source.mjs')).href);
const {hasNothingToTranslate, wholeLanguage, readWhole} = await import(pathToFileURL(join(root, 'project/sbn/tooling/language-fill.mjs')).href);
const pluralBases = [...new Set(Object.keys(english).filter(key => key.includes('#')).map(base))];

test('the English source files match the catalogues in the code', async () => {
    const {sourceCatalogues} = await import(pathToFileURL(join(root, 'project/sbn/tooling/language-source.mjs')).href);
    const catalogues = await sourceCatalogues();
    for (const [group, messages] of Object.entries(catalogues))
        assert.deepEqual(JSON.parse(readFileSync(join(assets, 'en', group + '.json'), 'utf8')), messages, group + ': run node project/sbn/tooling/language-source.mjs');
});

test('every plural group in English has the forms English needs', () => {
    for (const name of pluralBases) assert.ok(`${name}#one` in english && `${name}#other` in english, name);
});

// While translations are being drafted, SBN_LANGUAGE_ONLY=fr,de limits the run to those languages.
const only = process.env.SBN_LANGUAGE_ONLY?.split(',');
for (const entry of manifest.languages.filter(language => !only || only.includes(language.locale))) {
    test(`${entry.locale} (${entry.name}): complete, well formed, and marked as a draft when machine-drafted`, t => {
        assert.ok(existsSync(join(assets, entry.locale)), 'folder exists');
        // All of them were made again on 2027-01-01 (owner), which ended the earlier sign-offs: each stays a draft until a person reviews it.
        assert.equal(entry.draft, true, 'machine translations are marked as drafts until a person reviews them');
        const messages = read(entry.locale), categories = new Intl.PluralRules(entry.locale).resolvedOptions().pluralCategories;
        // Keys: nothing English lacks; everything English has (plural keys are checked by form below).
        const unknown = Object.keys(messages).filter(key => !(key in english) && !(key.includes('#') && `${base(key)}#other` in english));
        assert.deepEqual(unknown, [], 'keys English does not have');
        // Page text (the content group: keys c.* and gallery.*) is translated language by language: a language is held to all of it
        // only when the manifest says it carries it (content: true); otherwise those pages stay English for it.
        const pageText = key => /^(c\.[0-9a-f]{8}|gallery\.)/.test(key);
        const missing = Object.keys(english).filter(key => !key.includes('#') && !(key in messages) && (entry.content || !pageText(key)));
        if (entry.content) assert.ok(Object.keys(messages).some(pageText), 'says it has page text but has none');
        assert.deepEqual(missing, [], `${missing.length} untranslated keys`);
        for (const name of pluralBases) {
            for (const category of categories) assert.ok(`${name}#${category}` in messages, `${name} needs the "${category}" form in ${entry.locale}`);
            for (const key of Object.keys(messages).filter(k => base(k) === name)) assert.ok(categories.includes(key.split('#')[1]), `${key}: "${key.split('#')[1]}" is not a plural form of ${entry.locale}`);
        }
        for (const [key, text] of Object.entries(messages)) {
            const source = english[key] ?? english[`${base(key)}#other`];
            assert.ok(text.trim() !== '', `${key} is empty`);
            assert.equal(text, text.trim(), `${key} has stray spaces at its ends`);
            if (key.includes('#')) {
                // A plural form may use any placeholder of its English group (Russian "one" covers 21 and 31, so it needs {count}
                // where English "one" has none), and must use every placeholder of the general ("other") form.
                const group = new Set(Object.keys(english).filter(k => base(k) === base(key)).flatMap(k => placeholders(english[k]).split(',').filter(Boolean)));
                const used = placeholders(text).split(',').filter(Boolean), required = placeholders(english[`${base(key)}#other`]).split(',').filter(Boolean);
                assert.ok(used.every(name => group.has(name)), `${key}: uses a placeholder English does not have`);
                if (key.endsWith('#other') || key.endsWith('#many')) assert.ok(required.every(name => used.includes(name)), `${key}: leaves out a placeholder`);
            } else assert.equal(placeholders(text), placeholders(source), `${key}: placeholders differ from English`);
            // Page text keeps its markup: the same tags in the same order, the same link addresses, and code left as written.
            if (key.startsWith('c.')) {
                const tags = value => (value.match(/<\/?[a-z][^>]*>/gi) || []).map(tag => tag.replace(/\s+/g, ' ').toLowerCase());
                assert.deepEqual(tags(text), tags(source), `${key}: the markup differs from English`);
                assert.deepEqual((text.match(/<code>.*?<\/code>/g) || []), (source.match(/<code>.*?<\/code>/g) || []), `${key}: code must stay as written`);
                assert.ok(!/<script|on\w+=/i.test(text), `${key}: no scripts`);
            }
            if (source.endsWith('…')) assert.ok(text.endsWith('…'), `${key}: keep the closing … (it marks an item that opens a dialog)`);
            for (const term of protectedTerms) if (source.includes(term)) assert.ok(text.includes(term), `${key}: keep "${term}" as written`);
            assert.ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text), `${key} has a control character`);
        }
        // A text that is the same as the English was either left untranslated, or the word really is the same: then the translator said so in same-as-english.json.
        const same = new Set(JSON.parse(readFileSync(join(assets, 'same-as-english.json'), 'utf8'))[entry.locale] ?? []), left = [];
        for (const file of readdirSync(join(assets, entry.locale)).filter(name => name.endsWith('.json') && !name.startsWith('_')))
            for (const [key, text] of Object.entries(JSON.parse(readFileSync(join(assets, entry.locale, file), 'utf8')))) if (text === english[key] && !hasNothingToTranslate(text) && !same.has(`${file}:${key}`)) left.push(`${file}:${key}`);
        assert.deepEqual(left, [], 'still the English text');
        // Staleness is reported, not failed: a changed English text leaves its translations out of date until they are redone.
        const stampFile = join(assets, entry.locale, '_source.json');
        if (existsSync(stampFile)) {
            const stamp = JSON.parse(readFileSync(stampFile, 'utf8')), stale = Object.keys(messages).filter(key => stamp[key] !== undefined && stamp[key] !== fingerprint(english[key] ?? english[`${base(key)}#other`]));
            t.diagnostic(`${entry.locale}: ${stale.length} translations are out of date with the English text${stale.length ? ': ' + stale.slice(0, 8).join(', ') : ''}`);
        }
    });
}

test('a whole language is asked for in its own plural forms, and one that is not complete or breaks a rule is refused', () => {
    const forms = locale => Object.keys(wholeLanguage(locale)).filter(id => id.startsWith('designer.json:') && id.includes('#')).map(id => id.split('#')[1]);
    assert.deepEqual([...new Set(forms('ru'))], ['one', 'few', 'many', 'other']);
    assert.deepEqual([...new Set(forms('ja'))], ['other']);
    const folder = mkdtempSync(join(tmpdir(), 'sbn-language-'));
    try {
        const all = wholeLanguage('fr'), terms = Object.keys(JSON.parse(readFileSync(join(assets, 'glossary-terms.json'), 'utf8')).terms), write = (name, value) => writeFileSync(join(folder, name), JSON.stringify(value));
        write('glossary.json', Object.fromEntries(terms.map(term => [term, 'x'])));
        const done = Object.fromEntries(Object.entries(all).map(([id, {english}]) => [id, english])), first = Object.keys(all).find(id => !hasNothingToTranslate(all[id].english));
        write('same.json', Object.keys(all)); write('done-01.json', done);
        assert.deepEqual(readWhole('fr', folder).errors, []);
        write('same.json', Object.keys(all).filter(id => id !== first));
        assert.match(readWhole('fr', folder).errors.join(), /the same as the English/);
        write('same.json', Object.keys(all)); const {[first]: gone, ...rest} = done; write('done-01.json', {...rest, 'content.json:c.unknown': gone});
        assert.match(readWhole('fr', folder).errors.join(), /not a text of the English source[\s\S]*: missing/);
        write('done-01.json', done); write('done-02.json', {[first]: gone});
        assert.match(readWhole('fr', folder).errors.join(), /written twice/);
    } finally { rmSync(folder, {recursive: true}); }
});
