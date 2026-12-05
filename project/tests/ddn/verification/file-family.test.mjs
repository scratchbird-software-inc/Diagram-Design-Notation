// Item 1.18: the DDN file-format family (DDN, DDNA, DDNN), identified by the version line.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const build = process.env.DDN_BUILD_ROOT || path.resolve('.work/builds/ddn');
const mod = name => import(pathToFileURL(path.join(build, 'ddn/packages', name, 'src/index.js')));
const {decodeSources} = await mod('language');
const {createNativePack} = await mod('profiles');
const {createVerifier} = await mod('verifier');
const versions = {api: '1.0', language: 'ddn-next-1', defaults: 'ddn-next-1', packs: {'ddn-native': '1.0.0'}};
const file = (id, text) => ({id, text, revision: 'r1', encoding: 'utf-8', writable: true});
const set = (entry, ...files) => ({entry, files});
const codes = result => result.diagnostics.map(d => d.code);
const main = 'version ddn-next-1\ninclude "notes.ddnn"\ninclude "motion.ddna"\n\nerd Sales\n    Customer\n';

test('each family member is named by its version line', () => {
    const result = decodeSources(set('main.ddn', file('main.ddn', main), file('notes.ddnn', 'version ddnn-next-1\n'), file('motion.ddna', 'version ddna-next-1\n')));
    assert.deepEqual(codes(result).filter(c => c.startsWith('version.') || c.startsWith('family.')), []);
    assert.deepEqual(result.normalized.files.map(f => f.document.version), ['ddn-next-1', 'ddnn-next-1', 'ddna-next-1']);
    assert.ok(codes(decodeSources(set('main.ddn', file('main.ddn', 'version ddnx-next-1\n')))).includes('version.unsupported'));
});

test('a companion file is opened through a DDN file, never on its own', () => {
    const alone = decodeSources(set('notes.ddnn', file('notes.ddnn', 'version ddnn-next-1\n')));
    assert.ok(codes(alone).includes('family.entry'));
    assert.match(alone.diagnostics.find(d => d.code === 'family.entry').message, /DDNN file is a companion/);
});

test('a companion cannot include files or hold DDN statements', () => {
    const result = decodeSources(set('main.ddn', file('main.ddn', 'version ddn-next-1\ninclude "notes.ddnn"\n'),
        file('notes.ddnn', 'version ddnn-next-1\ninclude "other.ddn"\nerd Sales\n    Customer\n'), file('other.ddn', 'version ddn-next-1\n')));
    assert.ok(codes(result).includes('family.include'));
    assert.ok(codes(result).includes('family.statement'));
    assert.equal(result.normalized.files.some(f => f.location === 'other.ddn'), false, 'the companion include is not followed');
    assert.equal(JSON.stringify(result.normalized).includes('Customer'), false, 'DDN content in a companion is not admitted');
});

test('a DDN file with empty companions verifies clean', async () => {
    const verifier = createVerifier({versions, packs: [createNativePack()]});
    const report = await verifier.verifySources(set('main.ddn', file('main.ddn', main), file('notes.ddnn', 'version ddnn-next-1\n'), file('motion.ddna', 'version ddna-next-1\n')), {scope: {kind: 'workarea'}, level: 'review', purpose: 'design'});
    assert.deepEqual(report.diagnostics.filter(d => d.severity === 'error'), []);
});

test('the schema admits the three versions for a file and only ddn-next-1 for the bundle', () => {
    const defs = JSON.parse(readFileSync('standard/codex/ddn.schema.json', 'utf8')).$defs;
    assert.deepEqual(defs.file.properties.version.enum, ['ddn-next-1', 'ddna-next-1', 'ddnn-next-1']);
    assert.equal(defs.bundle.properties.version.const, 'ddn-next-1');
});

test('automation and document content is no longer labelled DDNA or DDNN', () => {
    const core = JSON.parse(readFileSync('standard/codex/core-contracts.json', 'utf8'));
    assert.doesNotMatch(JSON.stringify(core), /DDNA computation|DDNN topic/);
    assert.doesNotMatch(readFileSync('standard/codex/property-codex.json', 'utf8'), /DDNN (contract|document)/);
});
