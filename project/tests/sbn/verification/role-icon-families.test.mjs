import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

// The role icons load by family. Loading only the families of the roles a document names must draw exactly what loading every family draws,
// for every conformance case and every example (the viewer gates the loading this way).
const helper = join(dirname(fileURLToPath(import.meta.url)), 'role-icon-families.helper.mjs');
const run = mode => { const r = spawnSync(process.execPath, [helper, mode], {encoding: 'utf8', maxBuffer: 1 << 28}); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout); };

test('loading only the families a document names draws what loading every family draws', () => {
    const all = run('all'), gated = run('gated');
    const files = Object.keys(all);
    assert.ok(files.length > 700, `files: ${files.length}`);
    assert.ok(files.some(file => !String(all[file]).startsWith('error')), 'some files project');
    const differing = files.filter(file => all[file] !== gated[file]);
    assert.deepEqual(differing, []);
});
