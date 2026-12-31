// The command-line converter: help, version, format from the file extension, unknown options, unreadable files and exit codes.
// (Runs with the browser suites, after the distribution is built: it reads the built tool.)
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const distribution = process.env.SBN_SBN_DISTRIBUTION ?? join(root, '.work/builds/sbn-distribution');
const cli = join(distribution, 'sbn-convert.mjs');
const run = (args, input) => spawnSync(process.execPath, [cli, ...args], {input, encoding: 'utf8'});
const PIE = 'pie title Pets\n    "Dogs" : 5\n    "Cats" : 3\n';
const DOT = 'digraph g { a -> b; }';
const withDir = body => {
    mkdirSync(join(root, '.work/tests'), {recursive: true});
    const dir = mkdtempSync(join(root, '.work/tests', 'sbn-convert-cli-'));
    try { return body(dir); } finally { rmSync(dir, {recursive: true, force: true}); }
};

test('--help and -h print the usage on standard output and exit 0', () => {
    for (const option of ['--help', '-h']) {
        const r = run([option]);
        assert.equal(r.status, 0); assert.equal(r.stderr, '');
        assert.match(r.stdout, /^Usage: node sbn-convert\.mjs/); assert.match(r.stdout, /Node 18 or newer/); assert.match(r.stdout, /3 a file could not be read or written/);
    }
});

test('--version prints the release version', () => {
    const r = run(['--version']);
    assert.equal(r.status, 0); assert.match(r.stdout, /^sbn-convert \d+\.\d+\.\d+\S*\n$/);
    assert.equal(r.stdout.trim().split(' ')[1], JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version);
});

test('a missing or unreadable file gives one line and exit 3, never a stack trace', () => withDir(dir => {
    const missing = join(dir, 'nothing.mmd');
    for (const args of [['mermaid', missing], [missing]]) {
        const r = run(args);
        assert.equal(r.status, 3); assert.equal(r.stdout, ''); assert.equal(r.stderr, 'sbn-convert: cannot read ' + missing + '\n');
    }
    const folder = run(['mermaid', dir]);
    assert.equal(folder.status, 3); assert.equal(folder.stderr, 'sbn-convert: cannot read ' + dir + '\n');
}));

test('an output file that cannot be written gives one line and exit 3', () => withDir(dir => {
    const r = run(['mermaid', '-', '--out', join(dir, 'no-such-folder/out.sbnd')], PIE);
    assert.equal(r.status, 3); assert.match(r.stderr, /sbn-convert: cannot write .*out\.sbnd\n$/);
}));

test('unknown options are refused with exit 2', () => {
    for (const args of [['mermaid', '-', '--ouput', 'x'], ['mermaid', '-', '--nonsense'], ['mermaid', '-', '-x']]) {
        const r = run(args, PIE);
        assert.equal(r.status, 2, args.join(' ')); assert.equal(r.stdout, ''); assert.match(r.stderr, /^sbn-convert: unknown option /);
    }
});

test('an option that needs a value is a usage error when the value is missing', () => withDir(dir => {
    for (const option of ['--out', '--diagram', '--view', '--graph']) {
        const last = run(['mermaid', '-', option], PIE);
        assert.equal(last.status, 2, option); assert.match(last.stderr, new RegExp('^sbn-convert: ' + option + ' needs a value'));
    }
    const next = run(['mermaid', '-', '--out', '--quiet'], PIE);
    assert.equal(next.status, 2); assert.match(next.stderr, /--out needs a value/);
    const file = join(dir, 'p.sbnd');
    assert.equal(run(['mermaid', '-', '--out', file], PIE).status, 0);
}));

test('the format is taken from the file extension, and an explicit format works exactly as before', () => withDir(dir => {
    const cases = {'a.mmd': ['mermaid', PIE], 'a.mermaid': ['mermaid', PIE], 'a.gv': ['dot', DOT], 'a.DOT': ['dot', DOT]};
    for (const [name, [format, text]] of Object.entries(cases)) {
        const file = join(dir, name); writeFileSync(file, text);
        const inferred = run([file]), explicit = run([format, file]);
        assert.equal(inferred.status, 0, name); assert.ok(inferred.stdout.length > 0, name);
        assert.equal(inferred.stdout, explicit.stdout, name);
    }
    const extra = {'a.puml': ['plantuml', '@startuml\nAlice -> Bob : hi\n@enduml\n'], 'a.plantuml': ['plantuml', '@startuml\nAlice -> Bob : hi\n@enduml\n'],
        'a.dsl': ['structurizr', 'workspace {\n model { u = person "User"\n s = softwareSystem "Shop"\n u -> s "uses" }\n views { systemContext s "ctx" { include * } }\n}\n'],
        'a.bpmn': ['bpmn', '<?xml version="1.0"?>\n<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" id="d"><process id="p1"><startEvent id="s"/><task id="t" name="Do it"/><sequenceFlow id="f" sourceRef="s" targetRef="t"/></process></definitions>'],
        'a.graphml': ['graphml', '<?xml version="1.0"?>\n<graphml xmlns="http://graphml.graphdrawing.org/xmlns"><graph id="G" edgedefault="directed"><node id="a"/><node id="b"/><edge source="a" target="b"/></graph></graphml>'],
        'a.drawio': ['drawio', '<mxfile><diagram id="p1" name="One"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="a" value="A" vertex="1" parent="1"><mxGeometry x="0" y="0" width="80" height="40" as="geometry"/></mxCell></root></mxGraphModel></diagram></mxfile>'],
        'a.ids': ['ids', '<ids xmlns="http://standards.buildingsmart.org/IDS"><info><title>T</title></info><specifications><specification name="S" ifcVersion="IFC4"><applicability><entity><name><simpleValue>IFCWALL</simpleValue></name></entity></applicability></specification></specifications></ids>'],
        'a.xes': ['xes', '<log><trace><string key="concept:name" value="c"/><event><string key="concept:name" value="A"/><date key="time:timestamp" value="2026-03-02T09:00:00Z"/></event></trace></log>']};
    for (const [name, [format, text]] of Object.entries(extra)) {
        const file = join(dir, name); writeFileSync(file, text);
        const inferred = run([file, '--quiet']), explicit = run([format, file, '--quiet']);
        assert.equal(inferred.status, explicit.status, name); assert.equal(inferred.stdout, explicit.stdout, name);
        assert.equal(inferred.status, 0, name + ' ' + inferred.stderr);
    }
    const csv = join(dir, 'a.csv'); writeFileSync(csv, 'case,activity,timestamp\n1,A,2026-03-02T09:00\n');
    assert.equal(run([csv]).status, 2, 'a .csv file is never guessed'); assert.match(run([csv]).stderr, /cannot tell the format of .*a\.csv/);
    assert.equal(run(['csv-events', csv, '--quiet']).status, 0, 'but it converts when the format is named');
    const unknown = join(dir, 'a.txt'); writeFileSync(unknown, PIE);
    const r = run([unknown]);
    assert.equal(r.status, 2); assert.match(r.stderr, /cannot tell the format of .*a\.txt/);
    const forced = run(['mermaid', join(dir, 'a.gv')]);
    assert.equal(forced.status, 1, 'an explicit format wins over the extension'); assert.match(forced.stderr, /Nothing was converted/);
}));

test('the usage text names the extensions, the Node floor and every exit status', () => {
    const r = run([]);
    assert.equal(r.status, 2); assert.match(r.stderr, /\.mmd .*\.drawio/); assert.match(r.stderr, /Node 18 or newer/); assert.match(r.stderr, /0 converted, 1 nothing converted, 2 bad use, 3 a file/);
    assert.match(readFileSync(cli, 'utf8'), /\/\/ Needs Node 18 or newer\./);
});
