import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = name => import(pathToFileURL(path.join(build, 'sbn/packages', name, 'src/index.js')));
const {decodeSources} = await mod('language');
const {createNativePack} = await mod('profiles');
const {createVerifier, verifyDecodedSources} = await mod('verifier');
const versions = {api: '1.0', language: 'sbnd_v1.00', defaults: 'sbnd_v1.00', packs: {'sbn-native': '1.0.0'}};
const source = (text, id = 'main.sbnd') => ({id, text, revision: 'r1', encoding: 'utf-8', writable: true});
const sources = text => ({entry: 'main.sbnd', files: [source(text)]});
const options = {scope: {kind: 'workarea'}, level: 'semantic', purpose: 'view'};
const verifier = () => createVerifier({versions, packs: [createNativePack()]});
const stable = ({requestId, stats, ...report}) => report;
const valid = 'sbn 1\n\nelement Customer\n    with\n        role entity\n';
const invalid = 'sbn 1\n\nelement Customer\n    with\n        role entity\nview Main\n    show Missing\n';
const marker = {code: 'test.reused-decode', severity: 'info', message: 'supplied decode result'};
const marked = decoded => ({...decoded, diagnostics: [...decoded.diagnostics, marker]});

test('verifyDecodedSources reports exactly what verifySources reports for the same sources', async () => {
    for (const text of [valid, invalid]) {
        const input = sources(text);
        const expected = stable(await verifier().verifySources(input, options));
        const actual = stable(await verifyDecodedSources(verifier(), input, decodeSources(input), options));
        assert.deepEqual(actual, expected);
    }
    assert.ok(stable(await verifier().verifySources(sources(invalid), options)).diagnostics.some(item => item.severity === 'error' && item.source));
});

test('a supplied decode result is reused only for exactly the sources it read', async () => {
    const input = sources(valid);
    const decoded = decodeSources(input);
    // The marker reaches the report only when this decode result is the one verified.
    const reused = await verifyDecodedSources(verifier(), input, Object.assign(decoded, {diagnostics: [...decoded.diagnostics, marker]}), options);
    assert.ok(reused.diagnostics.some(item => item.code === marker.code));
    // Genuine results are marked in place; each must still be decoded again.
    const inPlace = result => Object.assign(result, {diagnostics: [...result.diagnostics, marker]});
    const refused = [
        ['other text', sources(valid + 'element Order\n'), inPlace(decodeSources(input))],
        ['other revision', {...input, files: [{...input.files[0], revision: 'r2'}]}, inPlace(decodeSources(input))],
        ['a copy, not a decode result', input, marked(decodeSources(input))],
        ['decoded with a previous result', input, inPlace(decodeSources(input, {previous: decodeSources(input)}))],
    ];
    for (const [label, selected, result] of refused) {
        const report = await verifyDecodedSources(verifier(), selected, result, options);
        assert.ok(!report.diagnostics.some(item => item.code === marker.code), label);
        assert.deepEqual(stable(report), stable(await verifier().verifySources(selected, options)), label);
    }
});

test('verifyDecodedSources requires a verifier created by createVerifier', async () => {
    const input = sources(valid);
    assert.throws(() => verifyDecodedSources({}, input, decodeSources(input), options), TypeError);
});
