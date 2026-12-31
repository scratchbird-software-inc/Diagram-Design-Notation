// Converters: PlantUML into SBN. The front end (finding diagrams, the preprocessor, telling kinds apart) and the page of examples.
// The converter for each kind has its own test file (plantuml-<group>.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromPlantUml, PLANTUML_KINDS} = await mod('convert/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (result, kind) => result.report.filter(n => !kind || n.kind === kind).map(n => n.message);
const uml = body => '@startuml\n' + body + '\n@enduml\n';

// One small diagram of each kind: its tag or content must lead to the right kind and profile.
const KINDS = {
    sequence: [uml('Alice -> Bob : hi\nalt ok\nBob --> Alice : yo\nend'), 'uml.sequence@2'],
    class: [uml('class A {\n  +x : int\n}\nA <|-- B'), 'uml.structure@2'],
    object: [uml('class K\nobject o1\no1 --> K'), 'uml.object@2'],
    activity: [uml('start\n:do it;\nif (ok?) then (yes)\n:go;\nelse (no)\n:wait;\nendif\nstop'), 'uml.activity@2'],
    state: [uml('[*] --> A\nA --> B : go\nB --> [*]'), 'uml.statemachine@1'],
    usecase: [uml('actor User\nUser --> (Login)'), 'uml.usecase@1'],
    component: [uml('node "Other" {\n[Second]\n}\ninterface I\n[Second] - I'), 'uml.structure@2'],
    deployment: [uml('node Server\ndatabase DB\nServer --> DB'), 'uml.deployment@1'],
    er: [uml('entity E {\n  *id\n}'), 'erd.crowfoot@1'],
    c4: [uml('!include <C4/C4_Context>\nPerson(u, "User")\nSystem(s, "Shop")\nRel(u, s, "uses")'), 'c4.context@1'],
    mindmap: ['@startmindmap\n* root\n** a\n** b\n@endmindmap\n', 'mindmap.basic@1'],
    wbs: ['@startwbs\n* project\n** phase\n@endwbs\n', 'wbs.tree@1'],
    json: ['@startjson\n{"a": 1}\n@endjson\n', 'sbn@1'],
    ebnf: ['@startebnf\nspace = " " ;\n@endebnf\n', 'railroad.syntax@1'],
    network: [uml('nwdiag {\n network n { a; b; }\n}'), 'network.basic@1'],
    salt: [uml('salt\n{\n [OK]\n}'), 'wireframe.ui@2'],
};
for (const [kind, [text, profile]] of Object.entries(KINDS)) {
    test(`kind detection: ${kind} diagrams become ${profile}, and they verify`, async () => {
        const r = fromPlantUml(text);
        assert.equal(r.diagram, kind);
        assert.equal(r.profile, profile);
        assert.deepEqual(await errors(r.sbnd), []);
    });
}

test('every listed kind has a converter that does not throw on empty or junk input', () => {
    for (const kind of PLANTUML_KINDS) {
        for (const body of ['', '???', '{ } ( ) [ ]', '"unclosed', '->', ':;']) {
            for (const start of ['uml', kind]) assert.doesNotThrow(() => fromPlantUml(`@start${start}\n${body}\n@end${start}\n`), `${start} / ${JSON.stringify(body)}`);
        }
    }
});

test('a file without @start lines is one diagram; several diagrams convert one at a time and the others are reported', () => {
    assert.equal(fromPlantUml('Alice -> Bob : no tags\n').diagram, 'sequence');
    const two = '@startuml\nAlice -> Bob : hi\n@enduml\n@startuml\nclass X\n@enduml\n';
    const first = fromPlantUml(two), second = fromPlantUml(two, {diagram: 2});
    assert.equal(first.diagram, 'sequence');
    assert.equal(second.diagram, 'class');
    assert.ok(notes(first, 'unsupported').some(m => /Diagram 2 .* is not converted/.test(m)));
    assert.ok(notes(second, 'unsupported').some(m => /Diagram 1 .* is not converted/.test(m)));
    assert.match(notes(fromPlantUml(two, {diagram: 3})).join(), /no diagram 3/);
    assert.equal(fromPlantUml('').sbnd, '');
    assert.equal(fromPlantUml(uml('')).sbnd, '');
    assert.match(notes(fromPlantUml(uml(''))).join(), /empty/);
});

test('the preprocessor removes comments and reports what SBN does not carry; simple !define names are expanded', () => {
    const r = fromPlantUml(uml("' a comment\n/' a block\ncomment '/\nskinparam monochrome true\n!theme plain\nhide empty members\n!define WHO Alice\nWHO -> Bob : hi\n!include other.puml\n!if 1\n!endif"));
    assert.equal(r.diagram, 'sequence');
    assert.match(r.sbnd, /Alice/);
    const dropped = notes(r, 'dropped').join(' | '), unsupported = notes(r, 'unsupported').join(' | ');
    assert.match(dropped, /skinparam/);
    assert.match(dropped, /!theme/);
    assert.match(dropped, /hide/);
    assert.match(unsupported, /!include.*not followed/);
    assert.match(unsupported, /Preprocessor/);
    assert.doesNotMatch(r.sbnd, /comment/);
});

test('the C4 level comes from the include line, so a plain Rel is read at the level the file names', () => {
    const body = 'Person(a, "A")\nSystem(s, "S")\nRel(a, s, "x")';
    assert.equal(fromPlantUml(uml('!include <C4/C4_Dynamic>\n' + body)).profile, 'c4.dynamic@1');
    assert.equal(fromPlantUml(uml('!include <C4/C4_Context>\n' + body)).profile, 'c4.context@1');
});

test('data bodies are not read as commands: JSON and YAML keys named like PlantUML words survive', () => {
    const y = fromPlantUml('@startyaml\nshow: true\nscale: 2\nlegend: x\n@endyaml\n');
    assert.equal(y.diagram, 'yaml');
    assert.match(y.sbnd, /show/);
    assert.match(y.sbnd, /legend/);
});

test('a bare Title inside an attribute list is an attribute, not a title block', () => {
    const r = fromPlantUml('@startchen\nentity MOVIE {\n  Code <<key>>\n  Title\n}\n@endchen\n');
    assert.ok(!notes(r).some(m => /not closed/.test(m)));
    assert.match(r.sbnd, /Title/);
});

test('kinds SBN has no counterpart for are reported, never guessed', () => {
    const r = fromPlantUml('@startarchimate\nrectangle x\n@endarchimate\n');
    assert.equal(r.sbnd, '');
    assert.match(notes(r, 'unsupported').join(), /archimate/);
});

test('the "Coming from PlantUML?" page shows exactly what the converter writes, and it verifies', async () => {
    const {readFileSync} = await import('node:fs');
    const pairs = JSON.parse(readFileSync('tooling/website/content/from-plantuml.json', 'utf8'));
    assert.ok(pairs.length >= 8);
    for (const pair of pairs) {
        assert.equal(fromPlantUml(pair.plantuml).sbnd, pair.sbnd, pair.title + ': regenerate tooling/website/content/from-plantuml.json');
        assert.deepEqual(await errors(pair.sbnd), [], pair.title);
    }
});
