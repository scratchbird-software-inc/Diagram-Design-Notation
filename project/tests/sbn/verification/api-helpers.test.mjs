// Item 1.10: createSourceSet / verifyText, and "did you mean" suggestions.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const complete = await mod('runtime/src/index.js');
const native = await mod('runtime/src/native.js');
const {createVerifier} = await mod('verifier/src/index.js');
const {decodeSources} = await mod('language/src/index.js');
const {suggest, withSuggestions} = await mod('model/src/index.js');
const errors = report => report.diagnostics.filter(d => d.severity === 'error');
const only = async (text, code) => { const found = errors(await complete.verifyText(text)).filter(d => d.code === code); assert.equal(found.length, 1, JSON.stringify(errors(await complete.verifyText(text)))); return found[0]; };

test('createSourceSet: one text is main.sbnd; several files pick the first SBN file as the entry', () => {
    assert.deepEqual(complete.createSourceSet('erd A\n'), {entry: 'main.sbnd', files: [{id: 'main.sbnd', text: 'erd A\n', revision: '1', encoding: 'utf-8', writable: true}]});
    const set = complete.createSourceSet({'notes.sbnn': 'version sbnn_v1.00\n', 'motion.sbna': '// steps\nversion sbna_v1.00\n', 'work.sbnd': 'erd A\n'});
    assert.equal(set.entry, 'work.sbnd');
    assert.deepEqual(set.files.map(f => f.id), ['notes.sbnn', 'motion.sbna', 'work.sbnd']);
    assert.equal(complete.createSourceSet({'a.sbnd': 'erd A\n', 'b.sbnd': 'erd B\n'}, 'b.sbnd').entry, 'b.sbnd');
    assert.throws(() => complete.createSourceSet({}), /needs SBN text/);
    assert.throws(() => complete.createSourceSet({'a.sbnd': 'erd A\n'}, 'c.sbnd'), /not one of the files/);
});

test('verifyText checks text in one call with the usual defaults', async () => {
    const report = await complete.verifyText('erd Sales\n    Customer\n');
    assert.equal(report.outcome, 'valid');
    assert.equal((await native.verifyText('erd Sales\n    Customer\n')).outcome, 'valid', 'the native edition has its own verifyText');
    const files = await complete.verifyText({'main.sbnd': 'version sbnd_v1.00\ninclude "n.sbnn"\nerd S\n    C : text @c\n', 'n.sbnn': 'version sbnn_v1.00\ntext c : Customer\n'});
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
        ['view V as sbn@2\n', 'profile.unknown', 'sbn@1'],
        ['view V as sbn@1\n    element A as entitty\n', 'role.unknown', 'entity'],
        ['view O as org.tree@1\n    element A as term\n', 'SBN-PROFILE-ROLE', 'team'],
        ['veiw V as sbn@1\n', 'syntax.statement', 'view', 'Unexpected declaration: veiw. Did you mean "view"?'],
    ];
    for (const [text, code, suggestion, message] of cases) {
        const found = await only(text, code);
        assert.equal(found.suggestions?.[0], suggestion, code + ': ' + found.message);
        assert.match(found.message, new RegExp(`Did you mean "${suggestion.replace(/[.@]/g, '\\$&')}"`));
        if (message) assert.equal(found.message, message);
    }
});

test('did you mean: SBNN keys; nothing is suggested when nothing is close', async () => {
    const decoded = decodeSources(complete.createSourceSet({'m.sbnd': 'version sbnd_v1.00\ninclude "n.sbnn"\nerd S\n    C : text @titel\n', 'n.sbnn': 'version sbnn_v1.00\ntext title : T\n'}));
    assert.deepEqual(decoded.diagnostics.find(d => d.code === 'sbnn.missing').suggestions, ['title']);
    const far = await only('xyzzy V\n', 'syntax.statement');
    assert.equal(far.suggestions, undefined);
    assert.equal(far.message, 'Unexpected declaration: xyzzy');
});
