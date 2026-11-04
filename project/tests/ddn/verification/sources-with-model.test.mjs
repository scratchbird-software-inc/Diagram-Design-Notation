import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.DDN_BUILD_ROOT || path.resolve('.work/builds/ddn');
const mod = name => import(pathToFileURL(path.join(build, 'ddn/packages', name, 'src/index.js')));
const {decodeSources} = await mod('language');
const {createNativePack} = await mod('profiles');
const {createVerifier, verifySourcesWithModel} = await mod('verifier');
const versions = {api: '1.0', language: 'ddn-next-1', defaults: 'ddn-next-1', packs: {'ddn-native': '1.0.0'}};
const source = (text, id = 'main.ddn') => ({id, text, revision: 'r1', encoding: 'utf-8', writable: true});
const sources = (text, id) => ({entry: id ?? 'main.ddn', files: [source(text, id)]});
const options = {scope: {kind: 'workarea'}, level: 'semantic', purpose: 'view'};
const verifier = () => createVerifier({versions, packs: [createNativePack()]});
const stable = ({requestId, stats, ...report}) => report;
const valid = 'element Customer as object : Customer\nelement Order as object : Order\nview Main as ddn@1 : Main\n    use Customer\n    use Order\n';
const invalid = valid + '    use Missing\n';

test('verifySourcesWithModel returns the verifySources report and the model it verified', async () => {
    for (const text of [valid, invalid]) {
        const input = sources(text);
        const result = await verifySourcesWithModel(verifier(), input, options);
        assert.deepEqual(stable(result.report), stable(await verifier().verifySources(input, options)));
        const fresh = decodeSources(input);
        assert.deepEqual({...result.model}, {...fresh});
        assert.ok(Object.isFrozen(result) && Object.isFrozen(result.model));
    }
});

test('the returned model is the one verified, also for file ids the verifier normalizes', async () => {
    const input = sources(valid, './main.ddn');
    const result = await verifySourcesWithModel(verifier(), input, options);
    assert.equal(result.model.normalized.entry, 'main.ddn');
    assert.deepEqual(result.model.normalized, decodeSources(sources(valid, 'main.ddn')).normalized);
});

test('no model is returned when decoding does not complete, and other objects are refused', async () => {
    const result = await verifySourcesWithModel(verifier(), sources(valid), {...options, cancel: {aborted: true, onAbort: () => () => {}}});
    assert.equal(result.model, undefined);
    assert.notEqual(result.report.outcome, 'valid');
    assert.throws(() => verifySourcesWithModel({}, sources(valid), options), TypeError);
});
