import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const compiled = path.join(process.env.DDN_BUILD ?? path.join(root, '.work/builds/ddn'), 'ddn/packages');

test('the role reference is current with the reference code', () => {
    const result = spawnSync(process.execPath, [path.join(root, 'tooling/website/build-role-reference.mjs'), '--check', '--compiled', compiled], {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
});

test('every role is present and the part 2 worked example values are in the table', () => {
    const reference = JSON.parse(readFileSync(path.join(root, 'standard/presentation/reference/roles.json'), 'utf8'));
    const contracts = Object.values(JSON.parse(readFileSync(path.join(root, 'standard/codex/role-contracts.json'), 'utf8')));
    assert.deepEqual(Object.keys(reference.elements).sort(), contracts.filter(c => c.category === 'element').map(c => c.role).sort());
    assert.deepEqual(Object.keys(reference.relations).sort(), contracts.filter(c => c.category === 'relation').map(c => c.role).sort());
    const table = reference.elements.table;
    assert.deepEqual([table.code, table.fill, table.colour, table.shape], ['TBL', '#EDF3FC', '#285EA8', 'card']);
    assert.equal(reference.relations.assoc.width, 2);
});
