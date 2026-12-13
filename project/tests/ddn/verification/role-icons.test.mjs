import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const build = process.env.DDN_BUILD ?? path.join(root, '.work/builds/ddn');
const load = async name => import(pathToFileURL(path.join(build, 'ddn/packages/presentation/src', name)));
const numbers = d => (d.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? []).map(Number);

test('every element role has an icon, and every icon has artwork', async () => {
    const {ROLE_ICONS, ICON_PATHS} = await load('role-icons-complete.js');
    const contracts = JSON.parse(readFileSync(path.join(root, 'standard/codex/role-contracts.json'), 'utf8'));
    const elements = Object.entries(contracts).filter(([, v]) => v.category === 'element').map(([k]) => k);
    assert.equal(elements.length, 393);
    for (const role of elements) { assert.ok(ROLE_ICONS[role], `${role} has no icon`); assert.ok(ICON_PATHS[ROLE_ICONS[role]]?.length, `${role}: no artwork for ${ROLE_ICONS[role]}`); }
    assert.deepEqual(Object.keys(ROLE_ICONS).filter(k => !elements.includes(k)), []);
});

test('transformPath scales, moves absolute commands only, and keeps arc flags', async () => {
    const {transformPath} = await load('role-icon-draw.js');
    assert.equal(transformPath('M4 6h8v-2z', 2, 10, 20), 'M18 32h16v-4z');
    assert.equal(transformPath('M4 6l2 3 4 0', 1, 1, 1), 'M5 7l2 3 4 0');
    assert.equal(transformPath('M0 0a8 3 0 1 0 16 0', 0.5, 0, 0), 'M0 0a4 1.5 0 1 0 8 0');
    assert.equal(transformPath('M0 0a1 1 0 01-2 0', 1, 0, 0), 'M0 0a1 1 0 0 1 -2 0'.replace(/ /g, ' ').replace('a1 1 0 0 1 -2 0', 'a1 1 0 0 1 -2 0'));
});

test('every icon transforms without error and keeps its command structure', async () => {
    const {ICON_PATHS} = await load('role-icons-complete.js'), {transformPath} = await load('role-icon-draw.js');
    for (const [name, parts] of Object.entries(ICON_PATHS)) for (const d of parts) {
        const out = transformPath(d, 1, 0, 0);
        assert.deepEqual(out.replace(/[^a-zA-Z]/g, ''), d.replace(/[^a-zA-Z]/g, ''), `${name}: commands differ`);
        assert.equal(numbers(out).length, numbers(d).length, `${name}: number count differs`);
        const big = transformPath(d, 2, 5, 7);
        assert.ok(!/NaN|Infinity/.test(big), name);
    }
});
