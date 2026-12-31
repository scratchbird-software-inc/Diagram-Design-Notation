// Converters live outside the viewer and designer: an optional pack, a command-line tool and a standalone page.
// (Runs with the browser suites, after the distribution is built: it reads the built pack and tool.)
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {deflateRawSync} from 'node:zlib';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const distribution = process.env.SBN_SBN_DISTRIBUTION ?? join(root, '.work/builds/sbn-distribution');
const cli = join(distribution, 'sbn-convert.mjs');
const run = (args, input) => spawnSync(process.execPath, [cli, ...args], {input, encoding: 'utf8'});
const build = process.env.SBN_BUILD_ROOT || join(root, '.work/builds/sbn');
const {fromMermaid} = await import(pathToFileURL(join(build, 'sbn/packages/convert/src/index.js')).href);
const work = process.env.SBN_BUILD_WORKAREA ?? join(root, '.work');
const {chromium} = await import(pathToFileURL(join(process.env.SBN_PLAYWRIGHT_ROOT ?? join(work, 'tools/browser/node_modules/playwright'), 'index.mjs')).href);
const PIE = 'pie title Pets\n    "Dogs" : 5\n    "Cats" : 3\n';

test('the loader is tiny and carries no converter; the converters are in the pack beside it', () => {
    const loader = readFileSync(join(distribution, 'sbn-convert.js'), 'utf8'), pack = readFileSync(join(distribution, 'convert/pack.js'), 'utf8');
    assert.ok(loader.length < 2000, 'loader size ' + loader.length);
    assert.ok(!loader.includes('flowchart') && !loader.includes('sequenceDiagram'));
    assert.ok(pack.includes('sequenceDiagram') && pack.includes('requirementDiagram') && pack.includes('SBN_REGISTER_CONVERTER'));
    const index = JSON.parse(readFileSync(join(distribution, 'sbn-convert-index.json'), 'utf8'));
    assert.equal(index.format, 'sbn-convert-pack-1'); assert.equal(index.file, 'convert/pack.js'); assert.equal(index.rawBytes, Buffer.byteLength(pack));
});

test('neither the viewer nor the designer carries the converters', () => {
    for (const name of ['sbn-viewer.html', 'sbn-visual-designer.html', 'sbn-verifier.html']) {
        const html = readFileSync(join(distribution, name), 'utf8');
        assert.ok(!html.includes('requirementDiagram') && !html.includes('sankey-beta'), name + ' must not contain the converters');
    }
    assert.ok(readFileSync(join(distribution, 'sbn-visual-designer.html'), 'utf8').includes('<script src="sbn-convert.js"></script>'), 'the designer page loads the pack on demand');
    assert.ok(!readFileSync(join(distribution, 'sbn-viewer.html'), 'utf8').includes('sbn-convert.js'));
});

test('the command-line tool converts exactly what the package converts, and says what it approximated', () => {
    const dir = mkdtempSync(join(root, '.work/tests', 'sbn-convert-cli-')), file = join(dir, 'pets.mmd');
    mkdirSync(dir, {recursive: true}); writeFileSync(file, PIE);
    try {
        const r = run(['mermaid', file]), expected = fromMermaid(PIE);
        assert.equal(r.status, 0); assert.equal(r.stdout, expected.sbnd);
        assert.match(r.stderr, /^\[approximated\] line 1: /);
        assert.equal(run(['mermaid', '-'], PIE).stdout, expected.sbnd, 'standard input works');
        assert.equal(run(['mermaid', file, '--quiet']).stderr, '', '--quiet silences the report');
        const out = join(dir, 'pets.sbnd'); assert.equal(run(['mermaid', file, '--out', out]).status, 0); assert.equal(readFileSync(out, 'utf8'), expected.sbnd);
    } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('the command line converts Graphviz DOT too, exactly as the package does', async () => {
    const {fromDot} = await import(pathToFileURL(join(build, 'sbn/packages/convert/src/index.js')).href);
    const DOT = 'digraph g { rankdir=LR; a -> b [label="x"]; b -> c; }';
    const r = run(['dot', '-'], DOT);
    assert.equal(r.status, 0); assert.equal(r.stdout, fromDot(DOT).sbnd);
    assert.match(r.stderr, /\[approximated\] line 1: A DOT edge carries no meaning beyond its direction/);
    const bad = run(['dot', '-'], 'not a graph');
    assert.equal(bad.status, 1); assert.match(bad.stderr, /No "graph" or "digraph" found[\s\S]*Nothing was converted/);
    assert.match(run(['--list']).stdout, /Notations: mermaid, dot/);
});

test('the command line converts PlantUML, picks a diagram with --diagram, and lists the kinds', async () => {
    const {fromPlantUml} = await import(pathToFileURL(join(build, 'sbn/packages/convert/src/index.js')).href);
    const TWO = '@startuml\nAlice -> Bob : hi\n@enduml\n@startuml\nclass X\n@enduml\n';
    const first = run(['plantuml', '-'], TWO);
    assert.equal(first.status, 0); assert.equal(first.stdout, fromPlantUml(TWO).sbnd);
    assert.match(first.stderr, /\[unsupported\] line 4: Diagram 2 .* is not converted/);
    const second = run(['plantuml', '-', '--diagram', '2'], TWO);
    assert.equal(second.status, 0); assert.equal(second.stdout, fromPlantUml(TWO, {diagram: 2}).sbnd);
    assert.match(second.stdout, /class|uml\.structure/);
    const none = run(['plantuml', '-'], '@startarchimate\n@endarchimate\n');
    assert.equal(none.status, 1); assert.match(none.stderr, /Nothing was converted/);
    const list = run(['--list']).stdout;
    assert.match(list, /Notations: mermaid, dot \(Graphviz DOT\), plantuml, structurizr/); assert.match(list, /PlantUML diagram kinds:[\s\S]*sequence[\s\S]*ebnf/);
});

test('the command line converts Structurizr DSL, picks a view with --view (number or key), and reports the rest', async () => {
    const {fromStructurizr} = await import(pathToFileURL(join(build, 'sbn/packages/convert/src/index.js')).href);
    const DSL = 'workspace {\n model { u = person "User"\n s = softwareSystem "Shop" { w = container "Web" }\n u -> w "browses" }\n views { systemContext s "ctx" { include * }\n container s "cont" { include * } }\n}\n';
    const first = run(['structurizr', '-'], DSL);
    assert.equal(first.status, 0); assert.equal(first.stdout, fromStructurizr(DSL).sbnd);
    assert.match(first.stderr, /View 2 \("cont", container\) is not converted/);
    const second = run(['structurizr', '-', '--view', 'cont'], DSL);
    assert.equal(second.status, 0); assert.equal(second.stdout, fromStructurizr(DSL, {view: 'cont'}).sbnd); assert.match(second.stdout, /c4\.container@1/);
    assert.equal(run(['structurizr', '-', '--view', '2'], DSL).stdout, second.stdout);
    const none = run(['structurizr', '-'], 'workspace { model { } }');
    assert.equal(none.status, 1); assert.match(none.stderr, /no views[\s\S]*Nothing was converted/);
});

test('the command line converts BPMN 2.0 XML, picks a diagram with --diagram, and refuses non-BPMN', async () => {
    const {fromBpmn} = await import(pathToFileURL(join(build, 'sbn/packages/convert/src/index.js')).href);
    const BPMN = '<?xml version="1.0"?>\n<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" id="d">\n <process id="p1" isExecutable="false">\n  <startEvent id="s"/>\n  <task id="t" name="Do it"/>\n  <endEvent id="e"/>\n  <sequenceFlow id="f1" sourceRef="s" targetRef="t"/>\n  <sequenceFlow id="f2" sourceRef="t" targetRef="e"/>\n </process>\n <process id="p2"><startEvent id="s2"/><endEvent id="e2"/><sequenceFlow id="g" sourceRef="s2" targetRef="e2"/></process>\n</definitions>\n';
    const first = run(['bpmn', '-'], BPMN);
    assert.equal(first.status, 0); assert.equal(first.stdout, fromBpmn(BPMN).sbnd); assert.match(first.stdout, /bpmn\.process@1/);
    assert.match(first.stderr, /not converted/);
    const second = run(['bpmn', '-', '--diagram', 'p2'], BPMN);
    assert.equal(second.status, 0); assert.equal(second.stdout, fromBpmn(BPMN, {diagram: 'p2'}).sbnd);
    assert.equal(run(['bpmn', '-', '--diagram', '2'], BPMN).stdout, second.stdout);
    const none = run(['bpmn', '-'], '<html><body>not bpmn</body></html>');
    assert.equal(none.status, 1); assert.match(none.stderr, /Nothing was converted/);
    assert.match(run(['--list']).stdout, /bpmn \(BPMN 2\.0 XML\)/);
});

test('the command line converts GraphML, picks a graph with --graph (number or id), and refuses non-GraphML', async () => {
    const {fromGraphMl} = await import(pathToFileURL(join(build, 'sbn/packages/convert/src/index.js')).href);
    const GML = '<?xml version="1.0"?>\n<graphml xmlns="http://graphml.graphdrawing.org/xmlns">\n <graph id="G" edgedefault="directed"><node id="a"/><node id="b"/><edge source="a" target="b"/></graph>\n <graph id="H" edgedefault="undirected"><node id="x"/><node id="y"/><edge source="x" target="y"/></graph>\n</graphml>\n';
    const first = run(['graphml', '-'], GML);
    assert.equal(first.status, 0); assert.equal(first.stdout, fromGraphMl(GML).sbnd); assert.match(first.stdout, /as depends/);
    assert.match(first.stderr, /Graph 2 \("H"\) is not converted/);
    const second = run(['graphml', '-', '--graph', 'H'], GML);
    assert.equal(second.status, 0); assert.equal(second.stdout, fromGraphMl(GML, {graph: 'H'}).sbnd); assert.match(second.stdout, /as assoc/);
    assert.equal(run(['graphml', '-', '--graph', '2'], GML).stdout, second.stdout);
    const none = run(['graphml', '-'], '<html/>');
    assert.equal(none.status, 1); assert.match(none.stderr, /Nothing was converted/);
    assert.match(run(['--list']).stdout, /graphml \(GraphML\)/);
});

test('the command line converts draw.io (plain and compressed), picks a page with --diagram (number or name), and refuses non-draw.io', async () => {
    const {fromDrawio} = await import(pathToFileURL(join(build, 'sbn/packages/convert/src/index.js')).href);
    const {deflateRawSync} = await import('node:zlib');
    const model = '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="a" value="Browser" style="rounded=1;" vertex="1" parent="1"><mxGeometry x="40" y="40" width="120" height="60" as="geometry"/></mxCell><mxCell id="b" value="Server" vertex="1" parent="1"><mxGeometry x="240" y="40" width="120" height="60" as="geometry"/></mxCell><mxCell id="e" value="HTTP" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"/></mxCell></root></mxGraphModel>';
    const packed = deflateRawSync(Buffer.from(encodeURIComponent(model))).toString('base64');
    const FILE = `<mxfile><diagram id="p1" name="Overview">${model}</diagram><diagram id="p2" name="Packed">${packed}</diagram></mxfile>`;
    const first = run(['drawio', '-'], FILE);
    assert.equal(first.status, 0); assert.equal(first.stdout, fromDrawio(FILE).sbnd); assert.match(first.stdout, /connect "a" to "b" as depends : "HTTP"/);
    assert.match(first.stderr, /not converted/);
    const second = run(['drawio', '-', '--diagram', 'Packed'], FILE);
    assert.equal(second.status, 0); assert.equal(second.stdout.replace(/view "Packed"/, 'view "Overview"'), first.stdout, 'the compressed page converts to the same diagram');
    assert.equal(run(['drawio', '-', '--diagram', '2'], FILE).stdout, second.stdout);
    const none = run(['drawio', '-'], '<html/>');
    assert.equal(none.status, 1); assert.match(none.stderr, /Nothing was converted/);
    assert.match(run(['--list']).stdout, /drawio \(draw\.io\)/);
});

test('the command line converts IDS and event logs (CSV with --view and --map, XES), exports with --to, and refuses misuse', async () => {
    const lib = await import(pathToFileURL(join(build, 'sbn/packages/convert/src/index.js')).href);
    const IDS = '<?xml version="1.0"?>\n<ids xmlns="http://standards.buildingsmart.org/IDS"><info><title>Walls</title></info><specifications><specification name="Walls" ifcVersion="IFC4"><applicability minOccurs="1" maxOccurs="unbounded"><entity><name><simpleValue>IFCWALL</simpleValue></name></entity></applicability><requirements><attribute cardinality="required"><name><simpleValue>Name</simpleValue></name></attribute></requirements></specification></specifications></ids>';
    const ids = run(['ids', '-'], IDS);
    assert.equal(ids.status, 0); assert.equal(ids.stdout, lib.fromIds(IDS).sbnd); assert.match(ids.stdout, /bim\.requirements@1/);
    const CSV = 'order;task;done\n1;Pack;2026-03-02T09:00:00+01:00\n1;Ship;2026-03-02T11:00:00+01:00\n';
    const csv = run(['csv-events', '-', '--map', 'case=order,activity=task,time=done', '--view', 'performance'], CSV);
    assert.equal(csv.status, 0); assert.equal(csv.stdout, lib.fromCsvEvents(CSV, {view: 'performance', map: {case: 'order', activity: 'task', time: 'done'}}).sbnd); assert.match(csv.stdout, /process\.performance@1/);
    assert.match(csv.stderr, /converted to UTC/);
    const unmapped = run(['csv-events', '-'], CSV);
    assert.equal(unmapped.status, 1, 'without --map the case and time columns of this file are not found'); assert.match(unmapped.stderr, /no column for case, time \(the columns are: order, task, done\)/);
    const XES = '<log><trace><string key="concept:name" value="c1"/><event><string key="concept:name" value="A"/><date key="time:timestamp" value="2026-03-02T09:00:00Z"/></event></trace></log>';
    const xes = run(['xes', '-'], XES);
    assert.equal(xes.status, 0); assert.equal(xes.stdout, lib.fromXes(XES).sbnd);
    assert.equal(run(['xes', '-', '--view', 'nope'], XES).status, 1);
    assert.equal(run(['csv-events', '-', '--map', 'color=x'], CSV).status, 2);
    // Export: the same text the package gives, to standard output or to a file, with the report on standard error.
    const sbn = ids.stdout;
    const out = run(['--to', 'ids', '-'], sbn);
    assert.equal(out.status, 0); assert.equal(out.stdout, lib.toIds(sbn).text); assert.match(out.stdout, /<ids xmlns="http:\/\/standards\.buildingsmart\.org\/IDS"/);
    const dir = mkdtempSync(join(root, '.work/tests', 'sbn-convert-to-')); mkdirSync(dir, {recursive: true});
    try {
        const file = join(dir, 'x.sbnd'), target = join(dir, 'x.xes'); writeFileSync(file, xes.stdout);
        assert.equal(run(['--to', 'xes', file, '--out', target]).status, 0); assert.equal(readFileSync(target, 'utf8'), lib.toXes(xes.stdout).text);
        assert.equal(run(['--to', 'csv-events', file, '--quiet']).stdout, 'case,activity,timestamp\nc1,A,2026-03-02T09:00\n');
        assert.equal(run(['--to', 'csv-events', join(dir, 'missing.sbnd')]).status, 3);
    } finally { rmSync(dir, {recursive: true, force: true}); }
    const nothing = run(['--to', 'ids', '-'], 'version sbnd_v1.00\n\nview "V" as chart.basic@1\n');
    assert.equal(nothing.status, 1); assert.equal(nothing.stdout, ''); assert.match(nothing.stderr, /Nothing was exported/);
    assert.equal(run(['--to', 'bcf', '-'], '').status, 2); assert.equal(run(['--to', 'ids']).status, 2); assert.equal(run(['mermaid', '--to', 'ids', '-'], '').status, 2);
    const list = run(['--list']).stdout;
    assert.match(list, /ids \(IDS 1\.0\), csv-events \(event log in CSV\), xes \(XES event log\)/); assert.match(list, /Exports \(--to\): ids, csv-events, xes/);
});

test('the command-line tool exits 1 when nothing converts, 2 when misused, and lists the diagram types', () => {
    const unsupported = run(['mermaid', '-'], 'architecture-beta\n');
    assert.equal(unsupported.status, 1); assert.equal(unsupported.stdout, ''); assert.match(unsupported.stderr, /"architecture-beta" diagram is not supported yet[\s\S]*Nothing was converted/);
    assert.equal(run([]).status, 2); assert.equal(run(['nonsense', 'x']).status, 2);
    const list = run(['--list']);
    assert.equal(list.status, 0); for (const word of ['flowchart', 'gantt', 'C4Deployment', 'architecture-beta']) assert.ok(list.stdout.includes(word), word);
});

// ---- The SBN global: all seven converters, loaded from the pack on first use, in every edition's designer page.
const NOTATIONS = {
    fromMermaid: {text: PIE},
    fromDot: {text: 'digraph g { rankdir=LR; a -> b [label="x"]; b -> c; }'},
    fromPlantUml: {text: '@startuml\nAlice -> Bob : hi\n@enduml\n@startuml\nclass X\n@enduml\n', options: {diagram: 2}},
    fromStructurizr: {text: 'workspace {\n model { u = person "User"\n s = softwareSystem "Shop" { w = container "Web" }\n u -> w "browses" }\n views { systemContext s "ctx" { include * }\n container s "cont" { include * } }\n}\n', options: {view: 'cont'}},
    fromBpmn: {text: '<?xml version="1.0"?>\n<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" id="d">\n <process id="p1"><startEvent id="s"/><endEvent id="e"/><sequenceFlow id="f" sourceRef="s" targetRef="e"/></process>\n <process id="p2"><startEvent id="s2"/><task id="t" name="Do it"/><endEvent id="e2"/><sequenceFlow id="g" sourceRef="s2" targetRef="t"/><sequenceFlow id="h" sourceRef="t" targetRef="e2"/></process>\n</definitions>\n', options: {diagram: 'p2'}},
    fromGraphMl: {text: '<?xml version="1.0"?>\n<graphml xmlns="http://graphml.graphdrawing.org/xmlns">\n <graph id="G" edgedefault="directed"><node id="a"/><node id="b"/><edge source="a" target="b"/></graph>\n <graph id="H" edgedefault="undirected"><node id="x"/><node id="y"/><edge source="x" target="y"/></graph>\n</graphml>\n', options: {graph: 'H'}},
    fromDrawio: {text: (() => {
        const model = '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="a" value="Browser" vertex="1" parent="1"><mxGeometry x="40" y="40" width="120" height="60" as="geometry"/></mxCell><mxCell id="b" value="Server" vertex="1" parent="1"><mxGeometry x="240" y="40" width="120" height="60" as="geometry"/></mxCell><mxCell id="e" value="HTTP" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"/></mxCell></root></mxGraphModel>';
        return `<mxfile><diagram id="p1" name="Overview">${model}</diagram><diagram id="p2" name="Packed">${deflateRawSync(Buffer.from(encodeURIComponent(model))).toString('base64')}</diagram></mxfile>`;
    })(), options: {diagram: 'Packed'}},
};
let browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});
const pages = [['modular designer', 'modular/designer.html'], ['native designer', 'sbn-visual-designer.html'], ['complete designer', 'complete/sbn-visual-designer.html']];

for (const [label, file] of pages) {
    test('the ' + label + ' page puts all seven converters on the SBN global, and each gives what the package gives', async () => {
        const context = await browser.newContext(), page = await context.newPage(), errors = [], network = [];
        page.on('pageerror', error => errors.push(error.message));
        await context.route(/^https?:\/\//, route => {network.push(route.request().url()); return route.abort();});
        try {
            await page.goto(pathToFileURL(join(distribution, file)).href);
            await page.waitForFunction(() => typeof SBN === 'object' && typeof SBN.verifyText === 'function');
            assert.deepEqual(await page.evaluate(names => names.map(name => typeof SBN[name]), Object.keys(NOTATIONS)), Object.keys(NOTATIONS).map(() => 'function'));
            const library = await import(pathToFileURL(join(build, 'sbn/packages/convert/src/index.js')).href);
            for (const [name, {text, options}] of Object.entries(NOTATIONS)) {
                const got = await page.evaluate(([name, text, options]) => { const promise = SBN[name](text, options); return promise instanceof Promise ? promise : 'not a promise'; }, [name, text, options]);
                const expected = options ? library[name](text, options) : library[name](text);
                assert.ok(expected.sbnd.length > 0, name + ' fixture converts');
                assert.deepEqual(got, JSON.parse(JSON.stringify(expected)), name);
            }
            // The pack is optional: without it every converter resolves with the same explanation and nothing is thrown.
            await page.evaluate(() => { delete globalThis.SBN_LOAD_CONVERTER; });
            for (const [name, {text, options}] of Object.entries(NOTATIONS)) {
                const got = await page.evaluate(([name, text, options]) => SBN[name](text, options), [name, text, options]);
                assert.deepEqual(got, {sbn: '', diagram: '', report: [{line: 0, kind: 'unsupported', message: 'The converter pack (sbn-convert.js) was not found beside this page, so nothing was converted.'}]}, name);
            }
        } finally { await context.close(); }
        assert.deepEqual(errors, []); assert.deepEqual(network, []);
    });
}

test('the viewer and verifier pages keep the converters out of the SBN global', async () => {
    for (const file of ['sbn-viewer.html', 'sbn-verifier.html', 'modular/viewer.html', 'modular/verifier.html', 'complete/sbn-viewer.html']) {
        const context = await browser.newContext(), page = await context.newPage();
        try {
            await page.goto(pathToFileURL(join(distribution, file)).href);
            await page.waitForFunction(() => typeof SBN === 'object' && typeof SBN.verifyText === 'function');
            assert.deepEqual(await page.evaluate(() => Object.keys(SBN).filter(name => name.startsWith('from'))), [], file);
        } finally { await context.close(); }
    }
});
