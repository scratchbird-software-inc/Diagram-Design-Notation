// Item 1.18: the SBN file-format family (SBN, SBNA, SBNN), identified by the version line.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = name => import(pathToFileURL(path.join(build, 'sbn/packages', name, 'src/index.js')));
const {decodeSources} = await mod('language');
const {createNativePack} = await mod('profiles');
const {createVerifier} = await mod('verifier');
const versions = {api: '1.0', language: 'sbnd_v1.00', defaults: 'sbnd_v1.00', packs: {'sbn-native': '1.0.0'}};
const file = (id, text) => ({id, text, revision: 'r1', encoding: 'utf-8', writable: true});
const set = (entry, ...files) => ({entry, files});
const codes = result => result.diagnostics.map(d => d.code);
const main = 'version sbnd_v1.00\ninclude "notes.sbnn"\ninclude "motion.sbna"\n\nerd Sales\n    Customer\n';

test('each family member is named by its version line', () => {
    const result = decodeSources(set('main.sbnd', file('main.sbnd', main), file('notes.sbnn', 'version sbnn_v1.00\n'), file('motion.sbna', 'version sbna_v1.00\n')));
    assert.deepEqual(codes(result).filter(c => c.startsWith('version.') || c.startsWith('family.')), []);
    assert.deepEqual(result.normalized.files.map(f => f.document.version), ['sbnd_v1.00', 'sbnn_v1.00', 'sbna_v1.00']);
    assert.ok(codes(decodeSources(set('main.sbnd', file('main.sbnd', 'version ddnx-next-1\n')))).includes('version.unsupported'));
});

test('a companion file is opened through an SBN file, never on its own', () => {
    const alone = decodeSources(set('notes.sbnn', file('notes.sbnn', 'version sbnn_v1.00\n')));
    assert.ok(codes(alone).includes('family.entry'));
    assert.match(alone.diagnostics.find(d => d.code === 'family.entry').message, /SBNN file is a companion/);
});

test('a companion cannot include files or hold SBN statements', () => {
    const result = decodeSources(set('main.sbnd', file('main.sbnd', 'version sbnd_v1.00\ninclude "notes.sbnn"\n'),
        file('notes.sbnn', 'version sbnn_v1.00\ninclude "other.sbnd"\nerd Sales\n    Customer\n'), file('other.sbnd', 'version sbnd_v1.00\n')));
    assert.ok(codes(result).includes('family.include'));
    assert.ok(codes(result).includes('family.statement'));
    assert.equal(result.normalized.files.some(f => f.location === 'other.sbnd'), false, 'the companion include is not followed');
    assert.equal(JSON.stringify(result.normalized).includes('Customer'), false, 'SBN content in a companion is not admitted');
});

test('an SBN file with empty companions verifies clean', async () => {
    const verifier = createVerifier({versions, packs: [createNativePack()]});
    const report = await verifier.verifySources(set('main.sbnd', file('main.sbnd', main), file('notes.sbnn', 'version sbnn_v1.00\n'), file('motion.sbna', 'version sbna_v1.00\n')), {scope: {kind: 'workarea'}, level: 'review', purpose: 'design'});
    assert.deepEqual(report.diagnostics.filter(d => d.severity === 'error'), []);
});

test('the schema admits the three versions for a file and only sbnd_v1.00 for the bundle', () => {
    const defs = JSON.parse(readFileSync('standard/codex/sbn.schema.json', 'utf8')).$defs;
    assert.deepEqual(defs.file.properties.version.enum, ['sbnd_v1.00', 'sbna_v1.00', 'sbnn_v1.00']);
    assert.equal(defs.bundle.properties.version.const, 'sbnd_v1.00');
});

test('automation and document content is no longer labelled SBNA or SBNN', () => {
    const core = JSON.parse(readFileSync('standard/codex/core-contracts.json', 'utf8'));
    assert.doesNotMatch(JSON.stringify(core), /SBNA computation|SBNN topic/);
    assert.doesNotMatch(readFileSync('standard/codex/property-codex.json', 'utf8'), /SBNN (contract|document)/);
});
