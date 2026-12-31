// Converters: Graphviz DOT into SBN. A plain graph is a generic SBN diagram; flowchart shapes make a documented flowchart.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromDot, fromMermaid} = await mod('convert/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (result, kind) => result.report.filter(n => !kind || n.kind === kind).map(n => n.message);

const BUILD = `// A small dependency graph
digraph build {
    rankdir=LR;
    label="Build order";
    node [shape=box, style=filled, fillcolor=lightblue];
    app -> lib [label="links"];
    app -> util;
    lib -> util;
    subgraph cluster_tests { label="Tests"; unit; integration; }
    unit -> lib;
    integration -> app [style=dashed];
}`;
test('a plain digraph: boxes and dependency arrows, labels, rank direction and clusters are kept; styling is reported', async () => {
    const r = fromDot(BUILD);
    assert.equal(r.profile, 'sbn@1'); assert.equal(r.diagram, 'digraph');
    assert.deepEqual(await errors(r.sbnd), []);
    for (const line of ['view "Build order" as sbn@1', 'direction "right"', 'name "Tests"', 'element "app" as object', 'connect "app" to "lib" as depends : "links"', 'connect "lib" to "util" as depends', 'connect "unit" to "lib" as depends'])
        assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd);
    assert.ok(notes(r, 'dropped').some(m => /fillcolor/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /line style "dashed"/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /directed edge is drawn as a dependency arrow \(source depends on target\)/.test(m)));
});

test('an undirected graph: "associated" connections, chained edges expand, and a lone node is kept', async () => {
    const r = fromDot('graph friends {\n    Alice -- Bob -- Carol;\n    Alice -- Carol [label="sisters"];\n    Dave;\n}');
    assert.equal(r.diagram, 'graph');
    assert.deepEqual(await errors(r.sbnd), []);
    for (const line of ['element "Dave" as object', 'connect "Alice" to "Bob" as assoc', 'connect "Bob" to "Carol" as assoc', 'connect "Alice" to "Carol" as assoc : "sisters"']) assert.ok(r.sbnd.includes(line), line);
    assert.ok(notes(r, 'approximated').some(m => /undirected edge is drawn as an "associated" line without arrowheads/.test(m)));
});

const CHECKOUT = `digraph checkout {
    start [shape=oval, label="Start"];
    basket [label="Check basket"];
    stock [shape=diamond, label="In stock?"];
    pay [shape=parallelogram, label="Enter card"];
    db [shape=cylinder, label="Orders DB"];
    done [shape=oval, label="Done"];
    start -> basket -> stock;
    stock -> pay [label="yes"];
    stock -> done [label="no"];
    pay -> db -> done;
}`;
test('a digraph with flowchart shapes becomes a documented flowchart, exactly like the same Mermaid flowchart', async () => {
    const r = fromDot(CHECKOUT);
    assert.equal(r.profile, 'flow.documented@2');
    assert.deepEqual(await errors(r.sbnd, 'semantic'), []);
    for (const line of ['element "start" as flow.start : "Start"', 'element "stock" as flow.decision : "In stock?"', 'element "pay" as flow.io : "Enter card"', 'element "db" as flow.storage : "Orders DB"', 'element "done" as flow.end : "Done"', 'connect "stock" to "pay" as flow.next : "yes"'])
        assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd);
    const mermaid = fromMermaid('flowchart TD\n    start([Start]) --> basket[Check basket]\n    basket --> stock{In stock?}\n    stock -->|yes| pay[/Enter card/]\n    stock -->|no| done([Done])\n    pay --> db[(Orders DB)]\n    db --> done\n');
    assert.equal(r.sbnd.replace(/view "checkout"/, 'view "Flowchart"').split('\n').filter(l => /element|connect/.test(l)).sort().join('\n'), mermaid.sbnd.split('\n').filter(l => /element|connect/.test(l)).sort().join('\n'), 'the same flowchart writer');
});

test('names, numerals, quoted strings joined with +, HTML-like labels, \\N and escapes, ports, comments and subgraph edge ends', async () => {
    const r = fromDot(`/* edge cases */
digraph G {
    node [shape=box];
    a -> {b c} -> d;
    a:p1:n -> e;
    "ünï" -> 42 -> "x" + "y";
    f [label="line one\\nline two"];
    g [label="\\N and more"];
    h [label=<<b>Bold</b> text>];
}`);
    assert.deepEqual(await errors(r.sbnd), []);
    for (const line of ['connect "a" to "b"', 'connect "a" to "c"', 'connect "b" to "d"', 'connect "c" to "d"', 'connect "a" to "e"', 'element "ünï"', 'connect "ünï" to "42"', 'connect "42" to "xy"', 'element "f" as object : "line one line two"', 'element "g" as object : "g and more"', 'element "h" as object : "Bold text"']) assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd);
    assert.ok(notes(r, 'approximated').some(m => /Port on a not carried/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /HTML-like label/.test(m)));
});

test('a strict graph merges repeated edges; two-way, reversed and arrowless edges are reported; a repeated name is made unique', async () => {
    const r = fromDot('strict digraph "q" { a -> b; a -> b; b -> c [dir=both]; c -> d [arrowhead=none]; d -> e [dir=back]; "a" -> a2 [label="x"]; a3 [label="a"]; }');
    assert.deepEqual(await errors(r.sbnd), []);
    assert.equal(r.sbnd.split('\n').filter(l => /connect "a" to "b"/.test(l)).length, 1);
    assert.ok(notes(r, 'dropped').some(m => /Repeated edge a -> b merged/.test(m)));
    assert.ok(r.sbnd.includes('connect "b" to "c" as depends') && r.sbnd.includes('connect "c" to "b" as depends'), 'dir=both is two arrows');
    assert.ok(r.sbnd.includes('connect "c" to "d" as assoc'), 'arrowhead=none is a plain line');
    assert.ok(r.sbnd.includes('connect "e" to "d" as depends'), 'dir=back is drawn from the other end');
    assert.ok(notes(r, 'approximated').some(m => /b <-> c: a two-way arrow is drawn as two arrows/.test(m)) && notes(r, 'approximated').some(m => /dir=back/.test(m)));
    assert.ok(r.sbnd.includes('element "a3" as object : "a"'), 'a node labelled like another node stays its own node: ' + r.sbnd);
});

test('nested clusters, an anonymous subgraph, a second graph, and layout attributes are reported', () => {
    const r = fromDot('digraph G { subgraph cluster_outer { label="Outer"; g; subgraph cluster_inner { label="Inner"; h; } } subgraph { rank=same; b; c; } g -> h; }\ndigraph second { z }');
    assert.ok(notes(r, 'approximated').some(m => /Nested cluster "cluster_inner"/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /graph attribute "rank"/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /More than one graph/.test(m)));
    assert.ok(!r.sbnd.includes('"z"'), 'only the first graph is converted');
});

test('broken, empty and non-DOT input never throws and says what happened', () => {
    const cut = fromDot('digraph broken {\n    a -> b\n    c ->\n');
    assert.ok(cut.sbnd.includes('element "a" as object'), 'what was read before the error is kept');
    assert.ok(notes(cut, 'unsupported').some(m => /Expected a name/.test(m)) && notes(cut, 'unsupported').some(m => /Conversion stopped here/.test(m)));
    assert.equal(fromDot('graph {}').sbnd, ''); assert.match(fromDot('graph {}').report[0].message, /no nodes/);
    assert.equal(fromDot('not a graph at all').sbnd, ''); assert.match(fromDot('not a graph at all').report[0].message, /No "graph" or "digraph" found/);
    assert.equal(fromDot('').sbnd, ''); assert.equal(fromDot(undefined).sbnd, '');
    assert.equal(fromDot('digraph { a -> b; "unclosed').report.some(n => /not closed/.test(n.message)), true);
});

test('the "Coming from Graphviz?" page shows exactly what the converter writes, and it verifies', async () => {
    const {readFileSync} = await import('node:fs');
    const pairs = JSON.parse(readFileSync('tooling/website/content/from-dot.json', 'utf8'));
    assert.ok(pairs.length >= 3);
    for (const pair of pairs) {
        assert.equal(fromDot(pair.dot).sbnd, pair.sbnd, pair.title + ': regenerate tooling/website/content/from-dot.json');
        assert.deepEqual(await errors(pair.sbnd), [], pair.title);
    }
});
