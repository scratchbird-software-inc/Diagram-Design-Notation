// Phase 2: every role has its own plain meaning, and the generated glossary lists them all.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const roles = JSON.parse(readFileSync('standard/codex/role-contracts.json', 'utf8'));
const family = role => role.includes('.') ? role.split('.')[0] : 'native';
const meaning = spec => spec.contract?.meaning ?? '';

test('every role has a meaning of one short sentence', () => {
    for (const [key, spec] of Object.entries(roles)) {
        const text = meaning(spec);
        assert.ok(text.length > 10, key + ' has no meaning');
        assert.ok(text.split(/\s+/).length <= 40, key + ' meaning is too long: ' + text);
        assert.match(text, /[.?!]$/, key + ' meaning should be a sentence');
    }
});

test('no meaning is copied between roles', () => {
    // A sentence shared by several roles was how the copied meanings spread
    // (124 roles once read "A software component that produces, consumes or manages data.").
    const seen = new Map();
    for (const [key, spec] of Object.entries(roles)) {
        const text = meaning(spec).toLowerCase();
        assert.ok(!seen.has(text), `${key} repeats the meaning of ${seen.get(text)}: ${meaning(spec)}`);
        seen.set(text, key);
    }
});

test('known copied meanings are gone', () => {
    const old = ['A software component that produces, consumes or manages data.', 'An action definition with explicit inputs and outputs.', 'Concept or structure to related concept or structure; no enforcement implied.', 'Dependent definition to the definition it requires.'];
    for (const [key, spec] of Object.entries(roles)) assert.ok(!old.includes(meaning(spec)), key + ' still has a copied meaning');
});

test('GLOSSARY.md lists every role with its meaning', () => {
    const glossary = readFileSync('standard/codex/GLOSSARY.md', 'utf8');
    for (const spec of Object.values(roles)) {
        assert.ok(glossary.includes('| `' + spec.role + '` |'), spec.role + ' missing from GLOSSARY.md');
        assert.ok(glossary.includes(meaning(spec).replaceAll('|', '\\|')), spec.role + ' meaning missing from GLOSSARY.md');
    }
    assert.ok(new Set(Object.values(roles).map(s => family(s.role))).size > 30);
});
