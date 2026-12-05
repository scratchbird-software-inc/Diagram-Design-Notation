// Item 1.10: createSourceSet / verifyText, and "did you mean" suggestions.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.DDN_BUILD_ROOT || path.resolve('.work/builds/ddn');
const mod = rel => import(pathToFileURL(path.join(build, 'ddn/packages', rel)));
const complete = await mod('runtime/src/index.js');
const native = await mod('runtime/src/native.js');
const {createVerifier} = await mod('verifier/src/index.js');
const {decodeSources} = await mod('language/src/index.js');
const {suggest, withSuggestions} = await mod('model/src/index.js');
const errors = report => report.diagnostics.filter(d => d.severity === 'error');
const only = async (text, code) => { const found = errors(await complete.verifyText(text)).filter(d => d.code === code); assert.equal(found.length, 1, JSON.stringify(errors(await complete.verifyText(text)))); return found[0]; };

test('createSourceSet: one text is main.ddn; several files pick the first DDN file as the entry', () => {
    assert.deepEqual(complete.createSourceSet('erd A\n'), {entry: 'main.ddn', files: [{id: 'main.ddn', text: 'erd A\n', revision: '1', encoding: 'utf-8', writable: true}]});
    const set = complete.createSourceSet({'notes.ddnn': 'version ddnn-next-1\n', 'motion.ddna': '// steps\nversion ddna-next-1\n', 'work.ddn': 'erd A\n'});
    assert.equal(set.entry, 'work.ddn');
    assert.deepEqual(set.files.map(f => f.id), ['notes.ddnn', 'motion.ddna', 'work.ddn']);
    assert.equal(complete.createSourceSet({'a.ddn': 'erd A\n', 'b.ddn': 'erd B\n'}, 'b.ddn').entry, 'b.ddn');
    assert.throws(() => complete.createSourceSet({}), /needs DDN text/);
    assert.throws(() => complete.createSourceSet({'a.ddn': 'erd A\n'}, 'c.ddn'), /not one of the files/);
});

test('verifyText checks text in one call with the usual defaults', async () => {
    const report = await complete.verifyText('erd Sales\n    Customer\n');
    assert.equal(report.outcome, 'valid');
    assert.equal((await native.verifyText('erd Sales\n    Customer\n')).outcome, 'valid', 'the native edition has its own verifyText');
    const files = await complete.verifyText({'main.ddn': 'version ddn-next-1\ninclude "n.ddnn"\nerd S\n    C : text @c\n', 'n.ddnn': 'version ddnn-next-1\ntext c : Customer\n'});
    assert.deepEqual(errors(files), []);
    assert.equal((await complete.verifyText('erd Sales\n    Customer\n', {level: 'decode'})).outcome, 'valid', 'options override the defaults');
    const verifier = createVerifier(native.createNativeRuntimeOptions());
    assert.equal((await complete.verifyText('erd Sales\n    Customer\n', {verifier})).outcome, 'valid', 'a supplied verifier is used');
});

test('suggest: within two edits and a third of the length, nearest first, at most three', () => {
    assert.deepEqual(suggest('colr', ['color', 'colour', 'cool', 'width']), ['color'], 'cool is two edits away: more than a third of four letters');
    assert.deepEqual(suggest('veiw', ['view', 'via']), ['view'], 'a swap of neighbouring letters is one edit');
    assert.deepEqual(suggest('VIEW', ['view']), ['view'], 'case-insensitive');
    assert.deepEqual(suggest('ab', ['abc', 'a']), [], 'too short for a confident guess');
    assert.deepEqual(suggest('description', ['description']), [], 'never the word itself');
    assert.deepEqual(suggest('xyzzy', ['view', 'erd']), []);
    assert.equal(suggest('aaaaaa', ['aaaaab', 'aaaaac', 'aaaaad', 'aaaabb']).length, 3);
    assert.equal(withSuggestions('Unknown x', ['y', 'z']), 'Unknown x. Did you mean "y" or "z"?');
    assert.equal(withSuggestions('Unknown x', []), 'Unknown x');
});

test('did you mean: properties, nested properties, names, profiles, element types and statement words', async () => {
    const cases = [
        ['erd S\n    C\n        with\n            descripton "x"\n', 'property.unknown', 'description', 'Unknown or inapplicable property: descripton. Did you mean "description"?'],
        ['erd S\n    C\n        with\n            text\n                colr "#000"\n', 'property.unknown', 'color'],
        ['erd S\n    Customer\n    Order\n    connect Custmer to Order\n', 'reference.unresolved', 'Customer'],
        ['view V as ddn@2\n', 'profile.unknown', 'ddn@1'],
        ['view V as ddn@1\n    element A as entitty\n', 'role.unknown', 'entity'],
        ['view O as org.tree@1\n    element A as term\n', 'DDN-PROFILE-ROLE', 'team'],
        ['veiw V as ddn@1\n', 'syntax.statement', 'view', 'Unexpected declaration: veiw. Did you mean "view"?'],
    ];
    for (const [text, code, suggestion, message] of cases) {
        const found = await only(text, code);
        assert.equal(found.suggestions?.[0], suggestion, code + ': ' + found.message);
        assert.match(found.message, new RegExp(`Did you mean "${suggestion.replace(/[.@]/g, '\\$&')}"`));
        if (message) assert.equal(found.message, message);
    }
});

test('did you mean: DDNN keys; nothing is suggested when nothing is close', async () => {
    const decoded = decodeSources(complete.createSourceSet({'m.ddn': 'version ddn-next-1\ninclude "n.ddnn"\nerd S\n    C : text @titel\n', 'n.ddnn': 'version ddnn-next-1\ntext title : T\n'}));
    assert.deepEqual(decoded.diagnostics.find(d => d.code === 'ddnn.missing').suggestions, ['title']);
    const far = await only('xyzzy V\n', 'syntax.statement');
    assert.equal(far.suggestions, undefined);
    assert.equal(far.message, 'Unexpected declaration: xyzzy');
});
