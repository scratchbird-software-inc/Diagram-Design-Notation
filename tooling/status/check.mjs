// The status register: read it, check it against the code, and add it up.
//   node tooling/status/check.mjs            the records are valid and their evidence still exists (fails otherwise)
//   node tooling/status/check.mjs --summary  also print the figures by release
// The rules are in tooling/status/README.md. Nothing here ever raises a state: it can only refuse a record.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as buildProfiles, schemaProfiles, groups as galleryGroups } from './profiles.mjs';
import { galleryProblems } from './gallery.mjs';
import { accountable, coveredBy, isTest, repositoryFiles, summarise } from './figures.mjs';

export { summarise };

const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(HERE, '../..');
const EVIDENCE_LINES = 60;

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
export function loadRegister(dir = HERE) {
    const settings = readJson(join(dir, 'settings.json')), gates = readJson(join(dir, 'gates.json')).gates;
    const areas = readdirSync(join(dir, 'plan')).filter(f => f.endsWith('.json')).sort().map(f => readJson(join(dir, 'plan', f)));
    return { settings, gates, areas, issues: readJson(join(dir, 'issues.json')).issues };
}

/** The piece of a file a record was judged against: the line that holds the text and the lines after it. */
export function evidenceHash(file, text, root = ROOT) {
    const path = join(root, file);
    if (!existsSync(path)) return undefined;
    const lines = readFileSync(path, 'utf8').split('\n'), at = lines.findIndex(line => line.includes(text));
    if (at < 0) return undefined;
    return createHash('sha256').update(lines.slice(at, at + EVIDENCE_LINES).join('\n')).digest('hex').slice(0, 16);
}

/** Terms that may not appear in a public record. Patterns live in a file kept outside the repository (SBN_HELD_BACK_FILE), because naming them here would publish them. */
function heldBack() {
    const path = process.env.SBN_HELD_BACK_FILE;
    if (!path || !existsSync(path)) return [];
    return readFileSync(path, 'utf8').split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#')).map(line => new RegExp(line, 'i'));
}

export function validate(register = loadRegister(), { root = ROOT } = {}) {
    const { settings, gates, areas, issues = [] } = register, problems = [], files = repositoryFiles(root);
    const bad = (where, message) => problems.push(`${where}: ${message}`);
    const milestones = new Set([...settings.milestones.map(m => m.id), 'patch']);
    const states = new Set(settings.states.map(s => s.id)), weights = Object.fromEntries(settings.complexity.map(c => [c.id, c.weight]));
    const gateIds = new Set(), itemIds = new Set(), held = heldBack();
    const scan = (where, value) => {
        const text = JSON.stringify(value);
        if (/\/home\/|\/Users\/|[A-Za-z]:\\\\/.test(text)) bad(where, 'names a path on somebody\'s computer');
        for (const pattern of held) if (pattern.test(text)) bad(where, 'uses a held-back term');
    };
    for (const gate of gates) {
        const where = `gate ${gate.id}`;
        if (gateIds.has(gate.id)) bad(where, 'duplicate id'); gateIds.add(gate.id);
        if (!milestones.has(gate.milestone)) bad(where, `unknown release ${gate.milestone}`);
        if (!['command', 'test', 'measure', 'manual', 'external'].includes(gate.kind)) bad(where, `unknown kind ${gate.kind}`);
        if (typeof gate.accepted !== 'boolean' || typeof gate.blocking !== 'boolean') bad(where, 'accepted and blocking must be true or false');
        if (!gate.label || !gate.how || !gate.source) bad(where, 'needs a label, how it is run and its source');
        for (const file of gate.proof ?? []) if (!isTest(file) || !existsSync(join(root, file))) bad(where, `its proof ${file} is not a test in the repository`);
        scan(where, gate);
    }
    for (const area of areas) for (const item of area.items) {
        const where = `${area.id}/${item.id}`;
        if (itemIds.has(item.id)) bad(where, 'duplicate id'); itemIds.add(item.id);
        if (!milestones.has(item.milestone)) bad(where, `unknown release ${item.milestone}`);
        if (!states.has(item.state)) bad(where, `unknown state ${item.state}`);
        if (!(item.complexity in weights)) bad(where, `unknown complexity ${item.complexity}`);
        if (item.accepted !== false && !(item.accepted?.by && /^\d{4}-\d{2}-\d{2}$/.test(item.accepted?.on ?? ''))) bad(where, 'accepted must be false, or say who accepted it and on what date');
        if (!item.label || !item.note || !item.source) bad(where, 'needs a label, a note and its source');
        if (item.profile && item.area !== 'profiles' && !schemaProfiles(root).includes(item.profile)) bad(where, `names the profile ${item.profile}, which is not in the schema`);
        for (const id of item.gates ?? []) if (!gates.some(g => g.id === id)) bad(where, `names the gate ${id}, which does not exist`);
        if (item.state === 'working') {
            // Only the owner accepts finished work. A program, or an assistant, may gather the evidence.
            if (item.judged?.by !== 'owner' || !/^\d{4}-\d{2}-\d{2}$/.test(item.judged?.on ?? '')) bad(where, 'is Working, and the owner\'s review of it is not recorded');
            if (!item.evidence?.length) bad(where, 'is Working with no evidence');
            if (!item.tests?.length) bad(where, 'is Working with no test that proves it');
        }
        for (const e of item.evidence ?? []) {
            const hash = evidenceHash(e.file, e.text, root);
            if (hash === undefined) bad(where, `the evidence ${e.file} no longer holds "${e.text}"`);
            else if (hash !== e.hash) bad(where, `the code at ${e.file} "${e.text}" changed since it was read; read it again`);
        }
        for (const t of item.tests ?? []) {
            const [file, name] = t.split('::');
            // A test written once for every profile names it with a ${profile} placeholder; the part before it must be in the file.
            const fixed = name?.split('${')[0];
            if (!existsSync(join(root, file)) || (fixed && !readFileSync(join(root, file), 'utf8').includes(fixed))) bad(where, `the test ${t} does not exist`);
        }
        if (area.id !== 'profiles' && area.id !== 'planned-types') {
            const built = item.built?.state, mine = coveredBy(item, files);
            if (!['yes', 'partly', 'no'].includes(built) || !item.built.basis) bad(where, 'must say whether it is built (yes, partly or no) and how that is known');
            if (built === 'yes' && !mine.some(file => !/^(standard|docs)\//.test(file) && !isTest(file))) bad(where, 'is said to be built, and no file that does the work is linked to it');
            if (item.state === 'working' && built !== 'yes') bad(where, 'is Working and not fully built');
            if (item.state === 'unjudged' && built !== 'yes') bad(where, 'is not fully built, so its state is missing or partly');
            for (const glob of item.covers ?? []) if (!coveredBy({ covers: [glob] }, files).length) bad(where, `is linked to ${glob}, and no file has that name`);
        }
        scan(where, item);
    }
    // Nothing that exists may be missing from the report: every rule file, package, test, document and page belongs to an item.
    const everyone = { covers: areas.flatMap(a => a.items.flatMap(i => i.covers ?? [])) }, claimed = new Set(coveredBy(everyone, files));
    for (const file of accountable(files, schemaProfiles(root), root)) if (!claimed.has(file)) bad('register', `${file} belongs to no item; add it to the "covers" of the item it is part of`);
    const issueIds = new Set();
    for (const issue of issues) {
        const where = `issue ${issue.id}`;
        if (issueIds.has(issue.id)) bad(where, 'duplicate id'); issueIds.add(issue.id);
        if (!['defect', 'limit', 'gap', 'request'].includes(issue.kind)) bad(where, `unknown kind ${issue.kind}`);
        if (!issue.title || !issue.source || !issue.note || !/^\d{4}-\d{2}-\d{2}$/.test(issue.opened ?? '')) bad(where, 'needs a title, a note, its source and the day it was recorded');
        if (issue.state !== 'open' && !(issue.state === 'closed' && issue.closed?.on && issue.closed?.how)) bad(where, 'is open, or closed with the day and what closed it');
        for (const id of issue.items ?? []) if (!itemIds.has(id)) bad(where, `names the item ${id}, which does not exist`);
        scan(where, issue);
    }
    for (const gate of gates) if (!areas.some(a => a.items.some(i => (i.gates ?? []).includes(gate.id))) && gate.kind !== 'manual' && !/^g-(check|build|unit|browser|website|wiki|repro)$/.test(gate.id)) bad(`gate ${gate.id}`, 'no item feeds it');
    // Every diagram type, built or planned, sits in a group that exists or is planned; a planned group never reuses the id of a group that exists.
    const known = galleryGroups(root), groupIds = new Set(known.map(g => g.id));
    if (groupIds.size !== known.length) bad('groups', 'a planned group uses the id of another group');
    for (const area of areas) for (const item of area.items) if (item.group !== undefined && !groupIds.has(item.group)) bad(`${area.id}/${item.id}`, `is in the group ${item.group}, which neither exists nor is planned`);
    for (const area of areas.filter(a => ['profiles', 'planned-types'].includes(a.id))) for (const item of area.items) if (!item.group) bad(`${area.id}/${item.id}`, 'has no group');
    // Every adopted profile is a line item, and the facts written on each one are still true.
    const listed = areas.find(a => a.id === 'profiles');
    if (!listed) bad('profiles', 'the Diagram types area is missing; run node tooling/status/profiles.mjs');
    else if (JSON.stringify(buildProfiles(root, listed.items), null, 1) !== JSON.stringify(listed, null, 1)) bad('profiles', 'the list of diagram types is out of step with the schema or the repository; run node tooling/status/profiles.mjs');
    // The gallery shows the groups of this register, and only implemented types.
    for (const problem of galleryProblems(root)) bad('gallery', problem);
    return problems;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const register = loadRegister(), problems = validate(register);
    if (problems.length) { console.error(problems.map(p => '  ' + p).join('\n')); console.error(`status register: ${problems.length} problem(s)`); process.exit(1); }
    const rows = summarise(register);
    console.log(`status register: ok (${register.areas.flatMap(a => a.items).length} items, ${register.gates.length} gates)`);
    if (process.argv.includes('--summary')) for (const r of rows) console.log(`${r.release.padEnd(6)} accepted ${r.accepted} (working ${r.working}, partly ${r.partly}, missing ${r.missing}, not judged ${r.unjudged}) = ${r.percent}% by weight; proposed ${r.proposed}; gates ${r.gates} (${r.gatesAccepted} accepted, ${r.gatesBlocking} blocking)`);
}
