// The small zip reader and the STORED-only writer behind the BCF converter. The oracle is node:zlib (CRC-32, DEFLATE) and hand-built bytes.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import zlib from 'node:zlib';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const {readZip, writeZip, crc32, ZIP_LIMITS} = await import(pathToFileURL(path.join(build, 'sbn/packages/convert/src/index.js')));
const enc = text => new TextEncoder().encode(text);
const dec = bytes => new TextDecoder().decode(bytes);

/** A zip written by hand (so the reader is not tested only against its own writer): entries are {name, data, method}. */
function handZip(entries, {eocdExtra = [], mutate} = {}) {
    const parts = [], central = [];
    let offset = 0;
    for (const e of entries) {
        const name = Buffer.from(e.name), data = Buffer.from(e.data ?? ''), packed = e.method === 8 ? zlib.deflateRawSync(data) : data, crc = zlib.crc32(data);
        const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(e.flags ?? 0, 6); local.writeUInt16LE(e.method ?? 0, 8);
        local.writeUInt32LE(crc, 14); local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(name.length, 26);
        const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(e.flags ?? 0, 8); c.writeUInt16LE(e.method ?? 0, 10);
        c.writeUInt32LE(e.crc ?? crc, 16); c.writeUInt32LE(packed.length, 20); c.writeUInt32LE(e.usize ?? data.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(offset, 42);
        parts.push(local, name, packed); central.push(c, name);
        offset += 30 + name.length + packed.length;
    }
    const dir = Buffer.concat(central), end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
    const bytes = new Uint8Array(Buffer.concat([...parts, dir, ...eocdExtra, end]));
    mutate?.(bytes);
    return bytes;
}

test('crc32 matches node:zlib on known and patterned data', () => {
    assert.equal(crc32(enc('123456789')), 0xcbf43926);
    assert.equal(crc32(new Uint8Array(0)), 0);
    for (const size of [1, 7, 255, 1000, 65536]) { const data = Uint8Array.from({length: size}, (_, i) => (i * 131 + size) & 255); assert.equal(crc32(data), zlib.crc32(data), 'size ' + size); }
});

test('the writer writes stored entries and directory entries that the reader and a hand-built check agree on', () => {
    const bytes = writeZip([{name: 'a/'}, {name: 'a/one.txt', bytes: enc('hello')}, {name: 'two.xml', bytes: enc('<x>é</x>')}, {name: 'empty.bin'}]);
    const read = readZip(bytes);
    assert.equal(read.error, undefined);
    assert.deepEqual(read.entries.map(e => [e.name, e.directory, dec(e.bytes)]), [['a/', true, ''], ['a/one.txt', false, 'hello'], ['two.xml', false, '<x>é</x>'], ['empty.bin', false, '']]);
    // Independent check of the structure: signatures, method 0 (stored), the checksum node computes, and the end record.
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    assert.equal(view.getUint32(0, true), 0x04034b50); assert.equal(view.getUint16(8, true), 0, 'stored');
    assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50); assert.equal(view.getUint16(bytes.length - 12, true), 4);
    assert.deepEqual(writeZip([{name: 'x', bytes: enc('same')}]), writeZip([{name: 'x', bytes: enc('same')}]), 'deterministic');
    assert.equal(readZip(bytes).entries[1].bytes.length, 5);
});

test('the reader reads stored and deflated entries from an archive built by hand', () => {
    const text = 'The same line again and again. '.repeat(200);
    const read = readZip(handZip([{name: 'bcf.version', data: '<Version/>'}, {name: 'dir/', data: ''}, {name: 'dir/big.txt', data: text, method: 8}, {name: 'dir/ü.txt', data: 'u', flags: 0x800}]));
    assert.equal(read.error, undefined);
    assert.deepEqual(read.entries.map(e => e.name), ['bcf.version', 'dir/', 'dir/big.txt', 'dir/ü.txt']);
    assert.equal(dec(read.entries[2].bytes), text); assert.equal(read.entries[1].directory, true); assert.equal(dec(read.entries[0].bytes), '<Version/>');
});

test('a damaged checksum, a wrong declared size, a truncated or non-zip file are errors, never exceptions', () => {
    assert.match(readZip(handZip([{name: 'a', data: 'abc', crc: 1}])).error, /checksum/);
    assert.match(readZip(handZip([{name: 'a', data: 'abc', usize: 2}])).error, /size|inflate|inconsistent/i);
    assert.match(readZip(handZip([{name: 'a', data: 'abcabcabcabc', method: 8, usize: 4}])).error, /cannot be read|different size|expands/);
    assert.match(readZip(enc('this is not a zip file at all, not even close')).error, /not a zip/);
    assert.match(readZip(new Uint8Array(0)).error, /not a zip/);
    const good = handZip([{name: 'a', data: 'abc'}]);
    for (const cut of [10, 30, good.length - 30, good.length - 5]) assert.ok(readZip(good.slice(0, cut)).error, 'cut at ' + cut);
    const garbage = good.slice(); for (let i = 0; i < garbage.length; i += 7) garbage[i] ^= 0x5a;
    assert.doesNotThrow(() => readZip(garbage));
});

test('zip64, encrypted entries, other compression methods, unsafe and repeated names are refused with a clear message', () => {
    const zip64 = handZip([{name: 'a', data: 'abc'}], {mutate: b => { const v = new DataView(b.buffer); v.setUint16(b.length - 12, 0xffff, true); }});
    assert.match(readZip(zip64).error, /Zip64/);
    const locator = Buffer.alloc(20); locator.writeUInt32LE(0x07064b50, 0);
    assert.match(readZip(handZip([{name: 'a', data: 'abc'}], {eocdExtra: [locator]})).error, /Zip64/);
    assert.match(readZip(handZip([{name: 'a', data: 'abc', flags: 1}])).error, /encrypted/);
    assert.match(readZip(handZip([{name: 'a', data: 'abc', method: 12}])).error, /method 12/);
    for (const name of ['../evil', 'a/../../evil', '/abs', 'a\\b', 'C:/x']) assert.match(readZip(handZip([{name, data: 'x'}])).error, /unsafe path/, name);
    assert.match(readZip(handZip([{name: 'a', data: '1'}, {name: 'a', data: '2'}])).error, /twice/);
});

test('size limits: more than 2,000 entries and more than 50 MB inflated are refused before anything is inflated', () => {
    const many = handZip(Array.from({length: ZIP_LIMITS.entries + 1}, (_, i) => ({name: 'f' + i, data: ''})));
    assert.match(readZip(many).error, /2000 entries|more than 2000/);
    assert.equal(readZip(handZip(Array.from({length: ZIP_LIMITS.entries}, (_, i) => ({name: 'f' + i, data: ''})))).entries.length, 2000);
    // A real bomb: 60 MB of zeros deflate to about 60 KB.
    const bomb = handZip([{name: 'zeros', data: Buffer.alloc(60_000_000), method: 8}]);
    assert.ok(bomb.length < 200_000, 'the archive is small: ' + bomb.length);
    assert.match(readZip(bomb).error, /50 MB/);
    // The declared size lies (small), the data is large: the inflater is held to the declared size.
    const lying = handZip([{name: 'zeros', data: Buffer.alloc(30_000_000), method: 8, usize: 100}]);
    assert.ok(readZip(lying).error, 'a lying size is an error');
    // Several entries, each under the limit, that add up past it.
    const parts = handZip(Array.from({length: 3}, (_, i) => ({name: 'z' + i, data: Buffer.alloc(18_000_000), method: 8})));
    assert.match(readZip(parts).error, /50 MB/);
});

test('the writer refuses what a zip cannot hold, with an error and not a bad file', () => {
    assert.throws(() => writeZip(Array.from({length: 70000}, (_, i) => ({name: 'f' + i}))), /65535/);
    assert.throws(() => writeZip([{name: 'x'.repeat(70000)}]), /too large/);
});
