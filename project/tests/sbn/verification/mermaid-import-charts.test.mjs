// Converters, step 2: Mermaid pie, xychart, sankey, quadrant, radar and treemap diagrams into SBN charts.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromMermaid} = await mod('convert/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (result, kind) => result.report.filter(n => !kind || n.kind === kind).map(n => n.message);
const has = (r, lines) => { for (const line of lines) assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd); };
const verified = async r => { for (const level of ['structural', 'semantic', 'review']) assert.deepEqual(await errors(r.sbnd, level), [], level); };

test('pie: slices become records bound to the pie mark', async () => {
    const r = fromMermaid('pie showData title Key elements\n    "Calcium" : 42.96\n    "Potassium" : 50.05\n    "Iron" : 5\n');
    assert.equal(r.profile, 'chart.basic@1');
    await verified(r);
    has(r, ['view "Key elements" as chart.basic@1', 'mark "pie"', 'category "Calcium"', 'value 42.96', 'x "metadata.x_record.category"', 'y "metadata.x_record.value"']);
    assert.equal(r.sbnd.match(/as record/g).length, 3);
    assert.deepEqual(notes(r, 'approximated'), []);
});
test('pie: the title can be its own line, a repeated slice keeps the later value, bad lines are reported', async () => {
    const r = fromMermaid('pie\n    title Pets\n    "Dogs" : 386\n    "Cats" : 85\n    "Dogs" : 400\n    "Rats" : -3\n    Birds : 2\n');
    await verified(r);
    has(r, ['view "Pets"', 'value 400']);
    assert.ok(!r.sbnd.includes('value 386'));
    assert.ok(notes(r, 'approximated').some(m => m.includes('"Dogs" is repeated')));
    assert.ok(notes(r, 'approximated').some(m => m.includes('showData')));
    assert.equal(notes(r, 'unsupported').length, 2);
});
test('pie: an empty pie does not throw and says why', () => {
    const r = fromMermaid('pie\n');
    assert.equal(r.sbnd, '');
    assert.ok(notes(r, 'unsupported').some(m => m.includes('no slices')));
});

test('xychart: a bar and a line series become two layers over shared categories', async () => {
    const r = fromMermaid('xychart-beta\n    title "Sales Revenue"\n    x-axis [jan, feb, mar]\n    y-axis "Revenue (in $)" 4000 --> 11000\n    bar [5000, 6000, 7500]\n    line [5200, 6100, 7000]\n');
    assert.equal(r.profile, 'chart.basic@1');
    await verified(r);
    has(r, ['view "Sales Revenue" as chart.basic@1', 'mark "bar"', 'category "feb"', 'series "bar 1"', 'series "line 1"', 'layers', 'mark "line"', 'unit "Revenue (in $)"', 'series "metadata.x_record.series"']);
    assert.ok(notes(r, 'dropped').some(m => m.includes('4000 --> 11000')));
    assert.ok(notes(r, 'approximated').some(m => m.includes('unit label')));
    assert.ok(notes(r, 'approximated').some(m => m.includes('has no name')));
});
test('xychart: one series needs no series field; horizontal and an x-axis range are reported', async () => {
    const r = fromMermaid('xychart-beta horizontal\n    x-axis "Year" 2000 --> 2002\n    line [1, 2.5, 3]\n');
    await verified(r);
    has(r, ['mark "line"', 'category "1"', 'value 2.5']);
    assert.ok(!r.sbnd.includes('layers') && !r.sbnd.includes('series "'));
    assert.ok(notes(r, 'dropped').some(m => m.includes('Horizontal')));
    assert.ok(notes(r, 'dropped').some(m => m.includes('x-axis title "Year"')));
    assert.ok(notes(r, 'approximated').some(m => m.includes('range')));
});
test('xychart: unequal series, repeated labels and bad values do not throw', async () => {
    const r = fromMermaid('xychart-beta\n    x-axis [a, a, c]\n    bar [1, 2, 3]\n    bar [4, 5]\n    bar [x, 1]\n    pie [1]\n');
    await verified(r);
    has(r, ['category "a (2)"', 'series_missing "gap"']);
    assert.equal(notes(r, 'unsupported').length, 2);
    const empty = fromMermaid('xychart-beta\n    title "Nothing"\n');
    assert.equal(empty.sbnd, '');
    assert.ok(notes(empty, 'unsupported').length >= 1);
});

test('sankey: CSV flows become source, target and value records', async () => {
    const r = fromMermaid('sankey-beta\n\n%% source,target,value\nAgricultural waste,Bio-conversion,124.7\n"Solar, PV","Grid ""A""",59.9\nBio-conversion,Grid "A",26\n');
    assert.equal(r.profile, 'chart.sankey@1');
    await verified(r);
    has(r, ['view "Sankey" as chart.sankey@1', 'mark "sankey"', 'source "Agricultural waste"', 'target "Bio-conversion"', 'value 124.7', 'source "Solar, PV"', 'target "Grid ""A"""',
        'x "metadata.x_record.source"', 'target "metadata.x_record.target"', 'y "metadata.x_record.value"']);
});
test('sankey: loops, non-positive values and malformed lines are reported, not drawn', async () => {
    const r = fromMermaid('sankey-beta\nA,B,5\nB,A,2\nB,B,1\nB,C,0\nB,C\nB,C,x\n"B,C,1\nB,D,3\n');
    await verified(r);
    assert.equal(r.sbnd.match(/as record/g).length, 2);
    assert.equal(notes(r, 'unsupported').length, 6);
    const empty = fromMermaid('sankey-beta\n');
    assert.equal(empty.sbnd, '');
    assert.ok(notes(empty, 'unsupported').some(m => m.includes('no flows')));
});

test('quadrantChart: axis ends, quadrant names and points are carried; styling is reported', async () => {
    const r = fromMermaid(`quadrantChart
    title Reach and engagement
    x-axis Low Reach --> High Reach
    y-axis Low Engagement --> High Engagement
    quadrant-1 We should expand
    quadrant-2 Need to promote
    quadrant-3 Re-evaluate
    quadrant-4 May be improved
    Campaign A: [0.3, 0.6]
    "Campaign B": [0.45, 0.23]
    Campaign C:::hot: [0.57, 0.69] radius: 10
    Off chart: [1.5, 0.2]
    classDef hot color: #f00
`);
    assert.equal(r.profile, 'quadrant.chart@1');
    await verified(r);
    has(r, ['view "Reach and engagement" as quadrant.chart@1', 'x_low "Low Reach"', 'x_high "High Reach"', 'y_low "Low Engagement"', 'y_high "High Engagement"', 'q1 "We should expand"', 'q2 "Need to promote"',
        'q3 "Re-evaluate"', 'q4 "May be improved"', 'element "Campaign A" as object', 'x_quadrant', 'x 0.3', 'y 0.6', 'element "Campaign B" as object', 'element "Campaign C" as object']);
    assert.ok(!r.sbnd.includes('Off chart'));
    assert.ok(notes(r, 'unsupported').some(m => m.includes('outside 0 to 1')));
    assert.ok(notes(r, 'dropped').some(m => m.includes(':::hot')) && notes(r, 'dropped').some(m => m.includes('radius: 10')) && notes(r, 'dropped').some(m => m.includes('classDef')));
});
test('quadrantChart: a half axis, a repeated point and an empty chart', async () => {
    const r = fromMermaid('quadrantChart\n    x-axis Cheap\n    P: [0.1, 0.1]\n    P: [0.9, 0.9]\n    nonsense\n');
    await verified(r);
    has(r, ['x_low "Cheap"', 'element "P" as object', 'element "P 2" as object']);
    assert.ok(!r.sbnd.includes('x_high'));
    assert.ok(notes(r, 'approximated').some(m => m.includes('repeated')));
    assert.equal(notes(r, 'unsupported').length, 1);
    const empty = fromMermaid('quadrantChart\n');
    assert.equal(empty.sbnd, '');
    assert.ok(notes(empty, 'unsupported').length === 1);
});

test('radar-beta: each curve value becomes a record on its axis; scale settings are reported', async () => {
    const r = fromMermaid(`radar-beta
    title Grades
    axis m["Math"], s["Science"], e["English"]
    curve a["Alice"]{85, 90, 80}
    curve b["Bob"]{ m: 70, s: 75, e: 85 }, c["Cy"]{1, 2}
    showLegend false
    max 100
    ticks 5
`);
    assert.equal(r.profile, 'chart.radar@1');
    await verified(r);
    has(r, ['view "Grades" as chart.radar@1', 'mark "radar"', 'axis "Math"', 'score 90', 'curve "Alice"', 'curve "Bob"', 'score 85', 'series "metadata.x_record.curve"', 'placement "none"']);
    assert.equal(r.sbnd.match(/as record/g).length, 6);
    assert.ok(!r.sbnd.includes('"Cy"'));
    assert.ok(notes(r, 'dropped').some(m => m.includes('max 100')) && notes(r, 'dropped').some(m => m.includes('ticks 5')));
    assert.ok(notes(r, 'unsupported').some(m => m.includes('Cy') && m.includes('English')));
});
test('radar-beta: no axes, negative values and unknown lines do not throw', async () => {
    const none = fromMermaid('radar-beta\n    curve a{1,2}\n');
    assert.equal(none.sbnd, '');
    assert.ok(notes(none, 'unsupported').some(m => m.includes('no axes')));
    const r = fromMermaid('radar-beta\n    axis x, y\n    curve a{1,2}\n    curve b{-1,2}\n    wobble 3\n');
    await verified(r);
    has(r, ['curve "a"', 'axis "x"']);
    assert.ok(!r.sbnd.includes('curve "b"'));
    assert.equal(notes(r, 'unsupported').filter(m => m.includes('negative') || m.includes('Statement')).length, 2);
});

test('treemap-beta: nesting becomes dotted paths and leaf values become sizes', async () => {
    const r = fromMermaid(`treemap-beta
"Storage"
    "Logs": 120
    "Archive"
        "2023": 300
        "2024": 450
"Mail": 80:::big
classDef big fill:#f00
`);
    assert.equal(r.profile, 'chart.treemap@1');
    await verified(r);
    has(r, ['view "Treemap" as chart.treemap@1', 'mark "treemap"', 'path "Storage.Logs"', 'value 120', 'path "Storage.Archive.2023"', 'path "Storage.Archive.2024"', 'value 450', 'x "metadata.x_record.path"']);
    assert.ok(r.sbnd.includes('path "Mail"') && r.sbnd.includes('value 80'));
    assert.ok(notes(r, 'dropped').some(m => m.includes('classDef')) && notes(r, 'dropped').some(m => m.includes('Style class')));
});
test('treemap-beta: dots, depth beyond three levels and valueless leaves are reported', async () => {
    const r = fromMermaid('treemap-beta\n"A"\n    "B"\n        "C"\n            "D": 1\n    "v1.2": 4\n    "Empty"\n"Group": 9\n    "Kid": 2\n');
    await verified(r);
    has(r, ['path "A.v1․2"', 'path "Group.Kid"']);
    assert.ok(!r.sbnd.includes('"D"'));
    assert.ok(notes(r, 'unsupported').some(m => m.includes('"D"') && m.includes('three levels')));
    assert.ok(notes(r, 'approximated').some(m => m.includes('v1.2')));
    assert.ok(notes(r, 'dropped').some(m => m.includes('"Empty"')) && notes(r, 'dropped').some(m => m.includes('Value on "Group"')));
    const empty = fromMermaid('treemap-beta\n');
    assert.equal(empty.sbnd, '');
    assert.ok(notes(empty, 'unsupported').length === 1);
});
