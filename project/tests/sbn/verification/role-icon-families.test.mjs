import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {availableParallelism} from 'node:os';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

// The role icons load by family. Loading only the families of the roles a document names must draw exactly what loading every family draws,
// for every conformance case and every example (the viewer gates the loading this way).
const helper = join(dirname(fileURLToPath(import.meta.url)), 'role-icon-families.helper.mjs');
// Every file is drawn by itself, so the files are shared among processes; one that fails rejects, and the test with it.
const parts = Math.max(1, Number(process.env.SBN_PARTS) || Math.min(4, Math.floor(availableParallelism() / 3)));
const run = async mode => Object.assign({}, ...(await Promise.all(Array.from({length: parts}, (_, part) => promisify(execFile)(process.execPath, [helper, mode, String(part), String(parts)], {encoding: 'utf8', maxBuffer: 1 << 28})))).map(r => JSON.parse(r.stdout)));

test('loading only the families a document names draws what loading every family draws', async () => {
    const [all, gated] = await Promise.all([run('all'), run('gated')]);
    const files = Object.keys(all);
    assert.ok(files.length > 700, `files: ${files.length}`);
    assert.ok(files.some(file => !String(all[file]).startsWith('error')), 'some files project');
    assert.deepEqual(Object.keys(gated).sort(), [...files].sort(), 'both ways draw the same files');
    const differing = files.filter(file => all[file] !== gated[file]);
    assert.deepEqual(differing, []);
});
