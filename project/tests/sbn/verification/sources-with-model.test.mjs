import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = name => import(pathToFileURL(path.join(build, 'sbn/packages', name, 'src/index.js')));
const {decodeSources} = await mod('language');
const {createNativePack} = await mod('profiles');
const {createVerifier, verifySourcesWithModel} = await mod('verifier');
const versions = {api: '1.0', language: 'sbnd_v1.00', defaults: 'sbnd_v1.00', packs: {'sbn-native': '1.0.0'}};
const source = (text, id = 'main.sbnd') => ({id, text, revision: 'r1', encoding: 'utf-8', writable: true});
const sources = (text, id) => ({entry: id ?? 'main.sbnd', files: [source(text, id)]});
const options = {scope: {kind: 'workarea'}, level: 'semantic', purpose: 'view'};
const verifier = () => createVerifier({versions, packs: [createNativePack()]});
const stable = ({requestId, stats, ...report}) => report;
const valid = 'element Customer as object : Customer\nelement Order as object : Order\nview Main as sbn@1 : Main\n    use Customer\n    use Order\n';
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
    const input = sources(valid, './main.sbnd');
    const result = await verifySourcesWithModel(verifier(), input, options);
    assert.equal(result.model.normalized.entry, 'main.sbnd');
    assert.deepEqual(result.model.normalized, decodeSources(sources(valid, 'main.sbnd')).normalized);
});

test('no model is returned when decoding does not complete, and other objects are refused', async () => {
    const result = await verifySourcesWithModel(verifier(), sources(valid), {...options, cancel: {aborted: true, onAbort: () => () => {}}});
    assert.equal(result.model, undefined);
    assert.notEqual(result.report.outcome, 'valid');
    assert.throws(() => verifySourcesWithModel({}, sources(valid), options), TypeError);
});
