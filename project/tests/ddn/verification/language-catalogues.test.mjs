// Every shipped interface language is complete and well formed: all English keys, the same placeholders, every plural
// form the language needs, and the terms that must not be translated left alone. Drafts are held to the same standard.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), assets = join(root, 'project/ddn/assets/languages');
const read = locale => Object.assign({}, ...readdirSync(join(assets, locale)).filter(f => f.endsWith('.json') && !f.startsWith('_')).sort().map(f => JSON.parse(readFileSync(join(assets, locale, f), 'utf8'))));
const english = read('en'), manifest = JSON.parse(readFileSync(join(assets, 'manifest.json'), 'utf8'));
const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
/** Terms that stay as written in every language. */
const protectedTerms = ['DDN', 'DDNN', 'DDNA', 'Mermaid', 'SVG', 'PNG', 'JSON', 'CSS', 'ScratchBird Software Inc.', 'ScratchWeaver', 'GPL-2.0-or-later', 'scratchbird.ca'];
const base = key => key.split('#')[0];
const {fingerprint} = await import(pathToFileURL(join(root, 'project/ddn/tooling/language-source.mjs')).href);
const pluralBases = [...new Set(Object.keys(english).filter(key => key.includes('#')).map(base))];

test('the English source files match the catalogues in the code', async () => {
    const {sourceCatalogues} = await import(pathToFileURL(join(root, 'project/ddn/tooling/language-source.mjs')).href);
    const catalogues = await sourceCatalogues();
    for (const [group, messages] of Object.entries(catalogues))
        assert.deepEqual(JSON.parse(readFileSync(join(assets, 'en', group + '.json'), 'utf8')), messages, group + ': run node project/ddn/tooling/language-source.mjs');
});

test('every plural group in English has the forms English needs', () => {
    for (const name of pluralBases) assert.ok(`${name}#one` in english && `${name}#other` in english, name);
});

// While translations are being drafted, DDN_LANGUAGE_ONLY=fr,de limits the run to those languages.
const only = process.env.DDN_LANGUAGE_ONLY?.split(',');
for (const entry of manifest.languages.filter(language => !only || only.includes(language.locale))) {
    test(`${entry.locale} (${entry.name}): complete, well formed, and marked as a draft when machine-drafted`, t => {
        assert.ok(existsSync(join(assets, entry.locale)), 'folder exists');
        // The owner signed off French, German, Spanish and Punjabi on 2026-12-27; every other machine translation stays a draft until a person reviews it.
        const signedOff = ['fr', 'de', 'es', 'pa'].includes(entry.locale);
        assert.equal(entry.draft, signedOff ? undefined : true, signedOff ? 'signed off, so not marked as a draft' : 'machine translations are marked as drafts until a person reviews them');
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
        // Staleness is reported, not failed: a changed English text leaves its translations out of date until they are redone.
        const stampFile = join(assets, entry.locale, '_source.json');
        if (existsSync(stampFile)) {
            const stamp = JSON.parse(readFileSync(stampFile, 'utf8')), stale = Object.keys(messages).filter(key => stamp[key] !== undefined && stamp[key] !== fingerprint(english[key] ?? english[`${base(key)}#other`]));
            t.diagnostic(`${entry.locale}: ${stale.length} translations are out of date with the English text${stale.length ? ': ' + stale.slice(0, 8).join(', ') : ''}`);
        }
    });
}
