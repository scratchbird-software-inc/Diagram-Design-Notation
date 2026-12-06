// The interface-language resource pack: deterministic output, no catalogue inlined in the loader, English keys enforced.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync, readdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const {buildLanguagePack} = await import(pathToFileURL(join(root, 'tooling/workspace/ddn-languages.mjs')).href);
const fixtures = resolve(root, 'project/tests/ddn/fixtures/languages');
const area = join(root, '.work/tests/ddn-languages');
const scratch = () => { mkdirSync(area, {recursive: true}); return mkdtempSync(join(area, 'case-')); };

test('a language with a key English does not have is refused', () => {
    const out = scratch();
    try { assert.throws(() => buildLanguagePack(out, fixtures), /not an English key/); } finally { rmSync(out, {recursive: true, force: true}); }
});

test('the pack is one tiny loader, an index and one script per language, and is identical when built twice', () => {
    const copy = scratch(), a = scratch(), b = scratch();
    try {
        // The fixtures without the deliberately bad language.
        cpSync(fixtures, copy, {recursive: true}); rmSync(join(copy, 'bad'), {recursive: true});
        writeFileSync(join(copy, 'manifest.json'), JSON.stringify({format: 'ddn-language-resources-1', languages: [{locale: 'fr', name: 'Français', draft: true}]}));
        const first = buildLanguagePack(a, copy); buildLanguagePack(b, copy);
        assert.deepEqual(first.files, ['ddn-languages.js', 'ddn-languages-index.json', 'languages/fr.js']);
        for (const file of first.files) assert.equal(readFileSync(join(a, file), 'utf8'), readFileSync(join(b, file), 'utf8'), file + ' is deterministic');
        const loader = readFileSync(join(a, 'ddn-languages.js'), 'utf8');
        assert.ok(!loader.includes('Bonjour'), 'the loader does not inline a catalogue');
        assert.ok(loader.length < 4000, 'the loader stays small: ' + loader.length);
        const index = JSON.parse(readFileSync(join(a, 'ddn-languages-index.json'), 'utf8'));
        assert.equal(index.languages[0].locale, 'fr'); assert.equal(index.languages[0].draft, true); assert.equal(index.languages[0].keys, 3);
        assert.match(readFileSync(join(a, 'languages/fr.js'), 'utf8'), /^\/\* DDN interface language fr \(Français\)\. Machine-drafted; not reviewed by a person\. \*\/\nglobalThis\.DDN_REGISTER_LANGUAGE\("fr",/);
        assert.deepEqual(readdirSync(join(a, 'languages')), ['fr.js']);
    } finally { for (const d of [copy, a, b]) rmSync(d, {recursive: true, force: true}); }
});
