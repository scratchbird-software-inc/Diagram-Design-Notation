// Every catalogue entry (C001 to C161) is mapped to a profile, recorded as excluded, or recorded as open. Nothing is left unsaid.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const catalogue = read('standard/codex/catalogue-contracts.json'), coverage = read('standard/codex/catalogue-coverage.json');
const profiles = read('standard/codex/profile-contracts.json');
const entries = Object.keys(catalogue).filter(id => /^C\d{3}$/.test(id));

test('the catalogue has the 161 entries C001 to C161', () => {
    assert.equal(entries.length, 161);
    for (let i = 1; i <= 161; i++) assert.ok(catalogue['C' + String(i).padStart(3, '0')], 'C' + i);
});

test('every entry names a profile, or is recorded as a mapping, an exclusion or an open item', () => {
    for (const id of entries) {
        const listed = catalogue[id].profiles;
        if (listed.length) { assert.equal(coverage.entries[id], undefined, id + ' is mapped in the contracts and needs no record'); continue; }
        const record = coverage.entries[id];
        assert.ok(record, id + ' (' + catalogue[id].name + ') has no profile and no record in catalogue-coverage.json');
        assert.ok(['profile', 'excluded', 'open'].includes(record.status), id + ' status');
        assert.ok(record.note && record.note.length > 20, id + ' needs a note that says why');
        if (record.status === 'profile') {
            assert.ok(record.profiles?.length, id + ' names its profiles');
            for (const p of record.profiles) assert.ok(profiles[p], id + ' names ' + p + ', which is not a profile');
        }
        if (record.status === 'excluded') assert.equal(catalogue[id].decision, 'NO-GO', id + ' is excluded only where the contracts say NO-GO');
    }
});

test('the records name no entry that does not exist, and every profile the contracts list is a real profile', () => {
    for (const id of Object.keys(coverage.entries)) assert.ok(entries.includes(id), id + ' is not a catalogue entry');
    for (const id of entries) for (const p of catalogue[id].profiles) assert.ok(profiles[p], id + ' lists ' + p);
});
