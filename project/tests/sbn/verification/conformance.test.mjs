import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const compiled = path.join(process.env.SBN_BUILD ?? path.join(root, '.work/builds/sbn'), 'sbn/packages');
const set = path.join(root, 'standard/conformance');

test('the conformance set is current with the reference code', () => {
    const result = spawnSync(process.execPath, [path.join(root, 'tooling/website/build-conformance.mjs'), '--check', '--compiled', compiled], {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
});

test('the set has 2895 cases, each with an SBN file and a scene that draws something', () => {
    const list = JSON.parse(readFileSync(path.join(set, 'cases.json'), 'utf8'));
    assert.equal(list.count, 2895);
    assert.equal(readdirSync(path.join(set, 'sbn')).length, 2895);
    for (const c of list.cases) {
        const scene = JSON.parse(readFileSync(path.join(set, 'scenes', c.name + '.scene.json'), 'utf8'));
        assert.ok(scene.items.length >= 2, c.name);
        assert.ok(scene.items.every(i => i.primitives.length > 0), c.name);
    }
});

test('the widths are the unrounded widths of the font, not whole pixels', () => {
    const widths = JSON.parse(readFileSync(path.join(set, 'widths.json'), 'utf8'));
    assert.ok(widths.browserFlags.includes('--font-render-hinting=none'));
    const alpha = widths.widths.find(w => w.text === 'Alpha' && w.size === 16 && w.weight === 600);
    assert.equal(alpha.width, 44.492);
    assert.ok(widths.widths.filter(w => !Number.isInteger(w.width)).length > widths.widths.length / 2);
});
