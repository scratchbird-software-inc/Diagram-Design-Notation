// Vision aids in diagrams (part B): high-contrast themes, contrast repair, the reader's theme and SVG summaries.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const build = process.env.DDN_BUILD_ROOT || path.resolve('.work/builds/ddn');
const mod = name => import(pathToFileURL(path.join(build, 'ddn/packages', name, 'src/index.js')));
const {resolveProperties, themeInfo, contrastRatio, themeNames} = await mod('defaults');
const {indexRecords} = await mod('profiles');
const {createRuntime, createCompleteRuntimeOptions} = await mod('runtime');
const {highContrast, seriesDashes} = await import(pathToFileURL(path.join(build, 'ddn/packages/presentation/src/vision-aids.js')));
const {colors} = await import(pathToFileURL(path.join(build, 'ddn/packages/presentation/src/data-common.js')));
const sources = text => ({entry: 'main.ddn', files: [{id: 'main.ddn', text, revision: '1', encoding: 'utf-8', writable: true}]});
async function open(text) {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    const opened = await runtime.open(sources(text));
    assert.ok(opened.snapshot, JSON.stringify(opened.diagnostics));
    return {runtime, snapshot: opened.snapshot, named: name => indexRecords(opened.snapshot.normalized).find(r => r.record.name === name)};
}
const value = (values, dotted) => dotted.split('.').reduce((o, k) => o?.[k], values);

test('the high-contrast themes are registered, parse unquoted, and every colour pair reaches 7:1', async () => {
    for (const name of ['high-contrast-light', 'high-contrast-dark']) {
        assert.ok(themeNames.includes(name));
        const info = themeInfo(name);
        assert.ok(contrastRatio(info.ink, info.surface) >= 7 && contrastRatio(info.rule, info.surface) >= 7);
        for (const colour of info.palette) assert.ok(contrastRatio(colour, info.surface) >= 4.5, name + ' ' + colour);
        const {runtime, snapshot, named} = await open(`element Order as entity\n    with\n        style.theme ${name}\n`);
        try {
            const resolved = resolveProperties(snapshot, named('Order').ref);
            assert.equal(value(resolved.values, 'style.theme'), name);
            assert.equal(value(resolved.values, 'text.color'), info.ink);
        } finally { runtime.destroy(); }
    }
});

test('text below 4.5:1 against its own fill is repaired, and authored colours get DDN-CONTRAST-LOW', async () => {
    const {runtime, snapshot, named} = await open('element Pale as entity\n    with\n        background.color "#ffffff"\n        text.color "#dddddd"\n');
    try {
        const resolved = resolveProperties(snapshot, named('Pale').ref);
        assert.ok(contrastRatio(value(resolved.values, 'text.color'), '#ffffff') >= 4.5, value(resolved.values, 'text.color'));
        assert.ok(resolved.diagnostics.some(d => d.code === 'DDN-CONTRAST-LOW' && d.severity === 'warning'), JSON.stringify(resolved.diagnostics));
        const report = await runtime.verifier.verifyModel(snapshot, {scope: {kind: 'workarea'}, purpose: 'design', level: 'structural'});
        assert.ok(report.diagnostics.some(d => d.code === 'DDN-CONTRAST-LOW'), 'the verifier reports it');
    } finally { runtime.destroy(); }
});

test('a readable pair is left alone and raises no warning', async () => {
    const {runtime, snapshot, named} = await open('element Fine as entity\n    with\n        background.color "#ffffff"\n        text.color "#aa1100"\n');
    try {
        const resolved = resolveProperties(snapshot, named('Fine').ref);
        assert.equal(value(resolved.values, 'text.color'), '#aa1100');
        assert.ok(!resolved.diagnostics.some(d => d.code === 'DDN-CONTRAST-LOW'));
    } finally { runtime.destroy(); }
});

test("the reader's theme beats the file's theme and its authored colours; without it the file wins", async () => {
    const {runtime, snapshot, named} = await open('element Order as entity\n    with\n        style.theme forest\n        background.color "#ffeeaa"\n        text.color "#553300"\n');
    try {
        const own = resolveProperties(snapshot, named('Order').ref);
        assert.equal(value(own.values, 'background.color'), '#ffeeaa');
        const reader = resolveProperties(snapshot, named('Order').ref, {readerTheme: 'high-contrast-dark'});
        assert.equal(value(reader.values, 'style.theme'), 'high-contrast-dark');
        assert.equal(value(reader.values, 'background.color'), '#000000');
        assert.equal(value(reader.values, 'text.color'), '#ffffff');
        assert.equal(reader.properties.find(p => p.path === 'text.color')?.origin, 'reader:theme high-contrast-dark');
    } finally { runtime.destroy(); }
});

test('high contrast: chart series get the safe colours, a dash style per line series, hatching per bar series, and thicker lines', () => {
    const entry = {effective: {style: {theme: 'high-contrast-light'}}, item: {primitives: [
        {kind: 'path', d: 'M0 0L10 10', paint: {fill: 'none', stroke: colors[0], 'stroke-width': 1.5}},
        {kind: 'path', d: 'M0 0L10 20', paint: {fill: 'none', stroke: colors[1], 'stroke-width': 1.5}},
        {kind: 'rect', bounds: {x: 0, y: 0, width: 20, height: 40}, paint: {fill: colors[2], stroke: 'none'}},
        {kind: 'text', runs: [{text: 'x', x: 0, y: 0, fontKey: 'sans', style: {fill: '#94a3b8'}}]},
    ]}};
    const out = highContrast(entry).item.primitives, palette = themeInfo('high-contrast-light').palette;
    assert.equal(out[0].paint.stroke, palette[0]); assert.equal(out[0].paint['stroke-width'], 3); assert.equal(out[0].paint['stroke-dasharray'], undefined);
    assert.equal(out[1].paint.stroke, palette[1]); assert.equal(out[1].paint['stroke-dasharray'], seriesDashes[1]);
    assert.equal(out[2].paint.fill, palette[2]);
    assert.equal(out[3].kind, 'path', 'bar series 2 is hatched'); assert.match(out[3].d, /^M/);
    assert.equal(out[4].runs[0].style.fill, '#000000', 'pale text takes the ink');
    const plain = {...entry, effective: {style: {theme: 'forest'}}};
    assert.equal(highContrast(plain), plain, 'other themes are untouched');
});

test('a rendered gallery SVG has a title and a summary for screen readers', () => {
    const svg = readFileSync('website/gallery/views/examples-basics-45-activity-diagram.ddn--fulfilment.svg', 'utf8');
    assert.match(svg, /<svg[^>]*aria-labelledby="ddn-title"[^>]*aria-describedby="ddn-desc"/);
    assert.match(svg, /<title id="ddn-title">[^<]*Order fulfilment activity[^<]*<\/title>/);
    const desc = /<desc id="ddn-desc">([^<]*)<\/desc>/.exec(svg)?.[1] ?? '';
    assert.match(desc, /^\d+ items and \d+ connections\. Items: /);
    assert.match(desc, /Take payment/);
});
