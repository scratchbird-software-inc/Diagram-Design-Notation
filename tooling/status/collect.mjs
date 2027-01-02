// The recorded test results: what a full run of the suites found, kept in results.json so the status page can be built from the repository alone.
// tooling/status/report.mjs runs the suites and writes it.
//   node tooling/status/collect.mjs --check  fail unless results.json was recorded for the sources as they are now, with nothing failing
// A run that did not finish, or whose count does not add up, is refused: a missing result is never a pass.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const SUITES = ['unit', 'browser', 'website'];
/** The test written once for every diagram type that proves each step. `name` is the whole name of the test for one type. */
export const TYPE_TESTS = {
    renders: { file: 'project/tests/sbn/profiles/integration.test.mjs', name: id => `new-dialect source to verified scene: ${id}` },
    ruleChecked: { file: 'project/tests/sbn/verification/complete-profiles.test.mjs', name: id => `${id} enforces its nonempty palette, registered endpoints and exact projection shape` },
    edits: { file: 'project/tests/sbn/profiles/editing.test.mjs', name: id => `draft view can be created and edited progressively: ${id}` },
    exportsSvg: { file: 'project/tests/sbn/browser/complete.browser.mjs', name: id => `all152 profiles load from redesigned source through workers, render and export offline SVG > ${id}` }
};
export const resultsPath = (root = ROOT) => join(root, 'tooling/status/results.json');
export const loadResults = (root = ROOT) => existsSync(resultsPath(root)) ? JSON.parse(readFileSync(resultsPath(root), 'utf8')) : null;

/** A fingerprint of everything the suites test. The website (made from these files) and the register's own records are left out, or it could never settle. */
export function fingerprint(root = ROOT) {
    const list = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z', '--', 'project', 'standard', 'tooling', 'docs', 'examples'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
    const hash = createHash('sha256');
    for (const file of [...new Set(list.split('\0'))].sort()) {
        if (!file || /^tooling\/status\/(plan\/|results\.json$|issues\.json$)/.test(file) || !existsSync(join(root, file))) continue;
        hash.update(file + '\0' + createHash('sha256').update(readFileSync(join(root, file))).digest('hex') + '\n');
    }
    return hash.digest('hex').slice(0, 16);
}

/** One suite's recorded lines, refused unless the run finished and its own count agrees. */
export function readSuite(text, suite) {
    const lines = text.split('\n').filter(Boolean).map(line => JSON.parse(line)), end = lines.pop();
    if (!end?.summary) throw new Error(`${suite}: the run did not finish`);
    if (lines.length !== end.summary.tests) throw new Error(`${suite}: ${lines.length} results recorded, and the run counted ${end.summary.tests}`);
    return lines;
}

export function collect(read, commands, types, sources) {
    const files = {}, passed = new Set(), suites = {};
    for (const suite of SUITES) {
        const lines = readSuite(read(suite), suite), mine = {};
        suites[suite] = { tests: lines.length, passed: 0, failed: 0, skipped: 0 };
        for (const { file, name, result } of lines) {
            (mine[file] ??= { passed: 0, failed: 0, skipped: 0 })[result]++; suites[suite][result]++;
            if (result === 'passed') passed.add(file + '::' + name);
        }
        // Some files run in two suites: they are listed once, with the worse result.
        for (const [file, counts] of Object.entries(mine)) if (!files[file] || counts.failed > files[file].failed || counts.passed < files[file].passed) files[file] = counts;
    }
    const steps = Object.fromEntries(types.map(id => [id, Object.fromEntries(Object.entries(TYPE_TESTS).map(([step, t]) => [step, passed.has(t.file + '::' + t.name(id))]))]));
    return { about: 'Written by tooling/status/collect.mjs from a full run of the suites. Do not edit.', sources, commands, suites, files: Object.fromEntries(Object.entries(files).sort(([a], [b]) => a < b ? -1 : 1)), types: steps };
}
export const text = value => JSON.stringify(value, null, 1).replace(/\{\n\s+("(?:passed|renders)[^{}]*?)\n\s+\}/g, (_, inner) => '{ ' + inner.replace(/\n\s+/g, ' ') + ' }') + '\n';

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const results = loadResults(), failed = results && Object.entries(results.suites).filter(([, s]) => s.failed).map(([name]) => name);
    if (!results || results.sources !== fingerprint() || failed.length) {
        console.error(!results ? 'No results are recorded.' : failed.length ? `Recorded failures in: ${failed.join(', ')}.` : 'The recorded results are for other sources.');
        console.error('Before a push, run: bash tooling/run.sh status:report'); process.exit(1);
    }
    console.log(`status results: recorded for these sources (${Object.values(results.suites).reduce((n, s) => n + s.passed, 0)} passed)`);
}
