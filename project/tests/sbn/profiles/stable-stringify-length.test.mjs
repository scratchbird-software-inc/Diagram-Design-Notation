import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const build = process.env.SBN_BUILD_ROOT ?? resolve('.work/builds/sbn');
const load = file => import(pathToFileURL(resolve(build, 'sbn/packages', file)));
const { stableStringify, stableStringifyLength } = await load('profiles/src/schema-core.js');
const { decodeSources } = await load('language/src/index.js');

test('stableStringifyLength equals the length of stableStringify without building it', () => {
    const values = [null, true, 0, -1.5e-300, 2 ** 53, '', 'plain', 'quote " backslash \\ newline \n tab \t', '\u0000\u001f\u007f ', '𐐷 café 雪', '\ud800',
        [], {}, [[], {}], [1, 'two', null, [true]], {b: 2, a: {d: [1, {c: 'x'}], 'key "quoted"': '\n'}}, [undefined], {'': ''}];
    for (const value of values) assert.equal(stableStringifyLength(value), stableStringify(value).length, JSON.stringify(value) ?? String(value));
    const decoded = decodeSources({entry: 'main.sbnd', files: [{id: 'main.sbnd', revision: '1', encoding: 'utf-8', writable: true,
        text: 'element Customer as object : Customer "ü"\nelement Order as object : Order\nview Main as sbn@1 : Main\n    use Customer\n    use Order\n    connect Customer to Order as assoc\n'}]});
    assert.equal(stableStringifyLength(decoded.normalized), stableStringify(decoded.normalized).length);
});
