import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const compiled = path.join(process.env.DDN_BUILD ?? path.join(root, '.work/builds/ddn'), 'ddn/packages');

test('the shape reference is current with the reference code', () => {
    const result = spawnSync(process.execPath, [path.join(root, 'tooling/website/build-shape-reference.mjs'), '--check', '--compiled', compiled], {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
});

test('the reference covers every element role, and the worked families are as the chapter says', () => {
    const reference = JSON.parse(readFileSync(path.join(root, 'standard/presentation/reference/shapes.json'), 'utf8'));
    const contracts = JSON.parse(readFileSync(path.join(root, 'standard/codex/role-contracts.json'), 'utf8'));
    const elements = Object.entries(contracts).filter(([, v]) => v.category === 'element').map(([k]) => k);
    assert.deepEqual(Object.keys(reference.roles).sort(), elements.sort());
    const decision = reference.roles['flow.decision'].formulas[0];
    assert.equal(decision.d, 'M#,#L#,#L#,#L#,#Z');
    assert.deepEqual(decision.numbers, ['0.5w', '0', 'w', '0.5h', '0.5w', 'h', '0', '0.5h']);
    const pkg = reference.roles['uml.package'];
    assert.ok(pkg.nonlinear.length >= 1, 'the package tab width is min(90, 0.4w)');
    assert.equal(reference.roles['analysis.role'].formulas[0].kind, 'rect');
});
