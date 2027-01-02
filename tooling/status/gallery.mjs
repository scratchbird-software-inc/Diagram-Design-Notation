// The gallery's groups come from the register: this writes them into the gallery catalogue, so the two cannot drift.
//   node tooling/status/gallery.mjs          write the groups, and the group of every diagram type, into website/gallery/catalogue.json
//   node tooling/status/gallery.mjs --check  fail if the catalogue is not what the register says (also part of check.mjs)
// Everything else in the catalogue (names, summaries, pictures, examples) is authored there and is left as it is.
// Planned types and planned groups are never written here: the gallery shows only what is implemented (owner, 2027-01-01). The status page lists them.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
export const cataloguePath = (root = ROOT) => join(root, 'website/gallery/catalogue.json');
const text = value => JSON.stringify(value, null, 2) + '\n';

/** The catalogue with the register's groups written into it. Throws when a diagram type has no group that exists, or a group would be empty. */
export function synchronise(catalogue, { groups, profiles }) {
    const groupOf = new Map(profiles.map(item => [item.profile, item.group])), made = new Set(groups.gallery.map(group => group.id)), problems = [];
    for (const item of catalogue.profiles) if (!made.has(groupOf.get(item.id))) problems.push(`${item.id} is in the group ${groupOf.get(item.id) ?? '(none)'}, which is not a gallery group in groups.json`);
    for (const id of made) if (!catalogue.profiles.some(item => groupOf.get(item.id) === id)) problems.push(`the gallery group ${id} has no diagram type; keep it under "planned" until one is built`);
    if (problems.length) throw new Error(problems.join('\n'));
    return {
        ...catalogue,
        profiles: catalogue.profiles.map(item => ({ ...item, audience: groupOf.get(item.id) })),
        counts: { ...catalogue.counts, audiences: groups.gallery.length },
        audiences: groups.gallery
    };
}
export function fromRegister(root = ROOT) {
    const status = join(root, 'tooling/status');
    return { groups: readJson(join(status, 'groups.json')), profiles: readJson(join(status, 'plan/profiles.json')).items };
}
/** What is wrong with the committed catalogue, as short texts; an empty list means it is what the register says. */
export function galleryProblems(root = ROOT) {
    try {
        const current = readFileSync(cataloguePath(root), 'utf8');
        return current === text(synchronise(JSON.parse(current), fromRegister(root))) ? [] : ['the gallery catalogue is not what the register says; run node tooling/status/gallery.mjs'];
    } catch (error) { return String(error.message).split('\n'); }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    if (process.argv.includes('--check')) {
        const problems = galleryProblems();
        if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
        console.log('gallery: ok');
    } else {
        const next = synchronise(readJson(cataloguePath()), fromRegister());
        writeFileSync(cataloguePath(), text(next));
        console.log(`gallery: wrote ${next.audiences.length} groups for ${next.profiles.length} diagram types`);
    }
}
