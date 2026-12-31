import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const compiled = path.join(process.env.DDN_BUILD ?? path.join(root, '.work/builds/ddn'), 'ddn/packages');

test('the mark reference is current with the reference code', () => {
    const result = spawnSync(process.execPath, [path.join(root, 'tooling/website/build-mark-reference.mjs'), '--check', '--compiled', compiled], {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
});

test('every mark a relation role uses is a mark the renderer draws, and the open arrow is the default', () => {
    const reference = JSON.parse(readFileSync(path.join(root, 'standard/presentation/reference/marks.json'), 'utf8')).marks;
    for (const [name, mark] of Object.entries(reference)) if (mark.usedBy) assert.ok(mark.primitives.length > 0, `${name} draws nothing`);
    assert.deepEqual(reference['(any other name)'].primitives, reference.open.primitives);
    assert.equal(reference.triangle.primitives[0].d, 'M0,0L-13,7L-13,-7Z');
    assert.equal(reference['filled-triangle'].primitives[0].paint.fill, '#475569');
    assert.equal(reference.filled_triangle, undefined, 'the descriptor name filled_triangle is renamed before drawing');
});
