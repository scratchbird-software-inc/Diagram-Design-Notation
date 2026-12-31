// Vision aids in diagrams (part B): high-contrast themes, contrast repair, the reader's theme and SVG summaries.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = name => import(pathToFileURL(path.join(build, 'sbn/packages', name, 'src/index.js')));
const {resolveProperties, themeInfo, contrastRatio, themeNames} = await mod('defaults');
const {indexRecords} = await mod('profiles');
const {createRuntime, createCompleteRuntimeOptions} = await mod('runtime');
const {highContrast, seriesDashes} = await import(pathToFileURL(path.join(build, 'sbn/packages/presentation/src/vision-aids.js')));
const {colors} = await import(pathToFileURL(path.join(build, 'sbn/packages/presentation/src/data-common.js')));
const sources = text => ({entry: 'main.sbnd', files: [{id: 'main.sbnd', text, revision: '1', encoding: 'utf-8', writable: true}]});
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

test('text below 4.5:1 against its own fill is repaired, and authored colours get SBN-CONTRAST-LOW', async () => {
    const {runtime, snapshot, named} = await open('element Pale as entity\n    with\n        background.color "#ffffff"\n        text.color "#dddddd"\n');
    try {
        const resolved = resolveProperties(snapshot, named('Pale').ref);
        assert.ok(contrastRatio(value(resolved.values, 'text.color'), '#ffffff') >= 4.5, value(resolved.values, 'text.color'));
        assert.ok(resolved.diagnostics.some(d => d.code === 'SBN-CONTRAST-LOW' && d.severity === 'warning'), JSON.stringify(resolved.diagnostics));
        const report = await runtime.verifier.verifyModel(snapshot, {scope: {kind: 'workarea'}, purpose: 'design', level: 'structural'});
        assert.ok(report.diagnostics.some(d => d.code === 'SBN-CONTRAST-LOW'), 'the verifier reports it');
    } finally { runtime.destroy(); }
});

test('a readable pair is left alone and raises no warning', async () => {
    const {runtime, snapshot, named} = await open('element Fine as entity\n    with\n        background.color "#ffffff"\n        text.color "#aa1100"\n');
    try {
        const resolved = resolveProperties(snapshot, named('Fine').ref);
        assert.equal(value(resolved.values, 'text.color'), '#aa1100');
        assert.ok(!resolved.diagnostics.some(d => d.code === 'SBN-CONTRAST-LOW'));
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
    const svg = readFileSync('website/gallery/views/examples-basics-45-activity-diagram.sbn--fulfilment.svg', 'utf8');
    assert.match(svg, /<svg[^>]*aria-labelledby="sbn-title"[^>]*aria-describedby="sbn-desc"/);
    assert.match(svg, /<title id="sbn-title">[^<]*Order fulfilment activity[^<]*<\/title>/);
    const desc = /<desc id="sbn-desc">([^<]*)<\/desc>/.exec(svg)?.[1] ?? '';
    assert.match(desc, /^\d+ items and \d+ connections\. Items: /);
    assert.match(desc, /Take payment/);
});

// Dark themes on drawn surfaces (vision-aids.md, "Dark themes on drawn surfaces"): the conformance scenes 625 to 630,
// read from the committed scene files with a luminance function written from the chapter.
{
    const {readFileSync: read, readdirSync: list} = await import('node:fs');
    const {join: joinPath} = await import('node:path');
    const sceneDir = 'standard/conformance/scenes';
    const sceneOf = slug => JSON.parse(read(joinPath(sceneDir, list(sceneDir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
    const lum = colour => {
        const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(colour));
        if (!m) return undefined;
        const hex = m[1].length === 3 ? [...m[1]].map(c => c + c).join('') : m[1];
        const [r, g, b] = [0, 2, 4].map(i => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const fills = scene => scene.items.flatMap(i => i.primitives).filter(p => 'paint' in p && p.kind !== 'text').map(p => p.paint.fill).filter(f => lum(f) !== undefined);
    const texts = scene => scene.items.flatMap(i => i.primitives).filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => r.style.fill)).filter(f => lum(f) !== undefined);
    for (const slug of ['dark-matrix', 'dark-table', 'dark-panels', 'dark-canvas', 'dark-matrix-high-contrast', 'dark-matrix-own-colour']) {
        test(`a dark theme leaves no light fill and no dark text on the drawn surface: ${slug}`, () => {
            const scene = sceneOf(slug);
            assert.ok(fills(scene).length > 3, 'the scene has fills');
            assert.deepEqual(fills(scene).filter(f => lum(f) > 0.85), [], 'no fill lighter than 0.85 remains');
            assert.deepEqual(texts(scene).filter(f => lum(f) < 0.25), [], 'no text darker than 0.25 remains');
        });
    }
    test('night and dark use different surfaces, high-contrast dark uses black', () => {
        const colours = scene => new Set(fills(scene).map(f => f.toLowerCase()));
        assert.ok(colours(sceneOf('dark-matrix')).has('#394b63'), 'night surface');
        assert.ok(colours(sceneOf('dark-panels')).has('#2a3a50'), 'dark surface');
        assert.ok(colours(sceneOf('dark-matrix-high-contrast')).has('#000000'), 'high-contrast dark surface');
    });
}
