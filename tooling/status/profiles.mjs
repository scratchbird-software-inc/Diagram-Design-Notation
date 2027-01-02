// The diagram types: one line item per adopted profile, written from the schema so the list cannot drift.
//   node tooling/status/profiles.mjs          write plan/profiles.json (keeps each item's recorded state, evidence and review)
//   node tooling/status/profiles.mjs --check  fail if the file is not what the schema and the repository say
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = resolve(HERE, '../..'), FILE = join(HERE, 'plan/profiles.json');
const OWNER = { by: 'owner', on: '2027-01-01' };
export const TESTS = [
    'project/tests/sbn/profiles/integration.test.mjs::new-dialect source to verified scene: ${profile}',
    'project/tests/sbn/profiles/editing.test.mjs::draft view can be created and edited progressively: ${profile}',
    'project/tests/sbn/verification/complete-profiles.test.mjs::\' enforces its nonempty palette, registered endpoints and exact projection shape',
    'project/tests/sbn/browser/complete.browser.mjs::all152 profiles load from redesigned source through workers, render and export offline SVG'];

export const slug = id => id.replace(/[^A-Za-z0-9]+/g, '-');
/** The ids of the adopted profiles: every profile_* definition of the shared schema. */
const cache = new Map(), defsCache = new Map();
function schemaDefs(root) {
    if (!defsCache.has(root)) defsCache.set(root, JSON.parse(readFileSync(join(root, 'standard/codex/sbn.schema.json'), 'utf8'))['$defs']);
    return defsCache.get(root);
}
/** A fingerprint of a profile's definition in the schema: a review of the profile is stale when it changes. */
export const definitionHash = (id, root = ROOT) => createHash('sha256').update(JSON.stringify(schemaDefs(root)['profile_' + id])).digest('hex').slice(0, 16);
export function schemaProfiles(root = ROOT) {
    if (cache.has(root)) return cache.get(root);
    const defs = schemaDefs(root);
    const ids = Object.keys(defs).filter(k => /^profile_.+@\d+$/.test(k)).map(k => k.slice('profile_'.length)).sort();
    cache.set(root, ids);
    return ids;
}
function coverageRows(root) {
    const rows = {};
    for (const line of readFileSync(join(root, 'docs/SBN/PROFILE-COVERAGE.md'), 'utf8').split('\n')) {
        const m = /^\| `([^`]+)` \| ([a-z-]+) \| (\d+) \| (\d+) \|/.exec(line);
        if (m) rows[m[1]] = { projection: m[2] };
    }
    return rows;
}
/** The facts that can be read from files, not judged. */
export function facts(id, root = ROOT, gallery = galleryById(root)) {
    return { contract: existsSync(join(root, 'website/reference/profiles', slug(id) + '.html')), example: gallery.has(id) };
}
/** The gallery groups that exist, and the ones still planned. groups.json is their source; tooling/status/gallery.mjs writes the existing ones into the gallery catalogue. */
export function groups(root = ROOT) {
    const { gallery, planned } = JSON.parse(readFileSync(join(root, 'tooling/status/groups.json'), 'utf8'));
    return [...gallery.map(g => ({ id: g.id, title: g.title, status: 'gallery' })), ...planned.map(g => ({ id: g.id, title: g.title, status: 'planned', note: g.note }))];
}
function galleryById(root) {
    const path = join(root, 'website/gallery/catalogue.json');
    return new Map(existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).profiles.map(p => [p.id, p]) : []);
}
export function build(root = ROOT, previous = []) {
    const ids = schemaProfiles(root), rows = coverageRows(root), gallery = galleryById(root), before = new Map(previous.map(i => [i.profile, i]));
    const items = ids.map(id => {
        const g = gallery.get(id), projection = rows[id]?.projection, old = before.get(id), f = facts(id, root, gallery), hash = definitionHash(id, root);
        // The owner reviewed every profile adopted on 2027-01-01 (owner's statement, recorded once). A later change to a definition makes its review stale.
        const reviewed = old?.reviewed ?? { by: 'owner', on: '2027-01-01', source: "owner's statement that every adopted diagram type has been reviewed by a person", hash };
        return {
            id: 'profile-' + slug(id), profile: id, label: g?.formal || g?.name || id, milestone: '1.0.0',
            complexity: id === 'sbn@1' ? 'major' : projection && projection !== 'graph' ? 'complex' : 'moderate',
            state: old?.state ?? 'unjudged', note: `Profile ${id}.` + (g?.summary ? ' ' + g.summary : ''), source: 'standard/codex/sbn.schema.json',
            // Recorded here, not read from the gallery: a new type has no group until somebody writes one, and the register's check fails until then.
            group: old?.group, gates: ['g-profiles'], accepted: OWNER, ...(projection ? { projection } : {}), facts: f, tests: TESTS, reviewed,
            // null means nobody has judged it yet; the steps read from test results are filled in by the report (figures.mjs), not here.
            steps: { specified: f.contract, renders: null, ruleChecked: null, edits: null, roundTrips: null, visualEditing: null, exportsSvg: null, gallery: f.example, documented: f.contract, reviewed: reviewed.hash === hash ? true : 'stale', translated: null, released: false },
            ...(old?.evidence ? { evidence: old.evidence } : {})
        };
    });
    return { id: 'profiles', title: 'Diagram types', summary: 'Every adopted diagram profile, one line each. The list is written from the schema by tooling/status/profiles.mjs.', items };
}
const text = value => JSON.stringify(value, null, 1) + '\n';
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const previous = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')).items : [], next = build(ROOT, previous);
    if (process.argv.includes('--check')) {
        if (!existsSync(FILE) || readFileSync(FILE, 'utf8') !== text(next)) { console.error('plan/profiles.json is out of date: run node tooling/status/profiles.mjs'); process.exit(1); }
        console.log(`profiles: ok (${next.items.length})`);
    } else { writeFileSync(FILE, text(next)); console.log(`profiles: wrote ${next.items.length} items`); }
}
