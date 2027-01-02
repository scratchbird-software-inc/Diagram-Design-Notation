// The status report, made before a push:  bash tooling/run.sh status:report
// It checks, builds the website, runs every suite against that build, builds again to prove the website is reproducible, records the results in
// results.json and writes the status page from them. It changes website/ and tooling/status/results.json, which belong in the commit.
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism, freemem } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect, fingerprint, resultsPath, text } from './collect.mjs';
import { schemaProfiles } from './profiles.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), logs = join(ROOT, '.work/reports/status');
mkdirSync(logs, { recursive: true });
// Leave room for the rest of the machine: about two thirds of the processors, and about 1.5 GB of free memory for each test file running.
const room = Math.max(2, Math.min(Math.floor(availableParallelism() * 2 / 3), Math.floor(freemem() / 1.5e9)));
const share = part => ({ SBN_TEST_CONCURRENCY: String(Math.max(1, Math.round(room * part))) });
const commands = {};

function step(name, gate, program, args, env = {}) {
    const started = Date.now(), log = join(logs, name + '.log'), out = createWriteStream(log);
    return new Promise(done => {
        const child = spawn(program, args, { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
        child.stdout.pipe(out, { end: false }); child.stderr.pipe(out, { end: false });
        child.on('error', error => out.write(String(error)));
        child.on('close', code => {
            out.end(); if (gate) commands[gate] = code === 0 ? 'passed' : 'failed';
            console.log(`${code === 0 ? 'passed' : 'FAILED'}  ${name}  ${Math.round((Date.now() - started) / 1000)} s${code === 0 ? '' : '  see ' + log.slice(ROOT.length + 1)}`);
            done(code === 0);
        });
    });
}
const sbn = (name, gate, command, env) => step(name, gate, 'bash', ['tooling/run.sh', command], env);
const stop = why => { console.error(`status report: not written. ${why}`); process.exit(1); };
function website() {
    const hashes = {};
    for (const file of execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z', '--', 'website'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter(Boolean))
        try { hashes[file] = createHash('sha256').update(readFileSync(join(ROOT, file))).digest('hex'); } catch { hashes[file] = 'gone'; }
    return hashes;
}
const differ = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(file => a[file] !== b[file]);

if (!await sbn('check', 'g-check', 'check')) stop('The source checks failed.');
if (!await sbn('build', 'g-build', 'build:sbn:website')) stop('The build failed.');
const first = website(), sources = fingerprint();
await Promise.all([
    sbn('unit', 'g-unit', 'test:built:unit', share(.6)), sbn('browser', 'g-browser', 'test:built:browser', share(.2)), sbn('website', 'g-website', 'test:sbn:website', share(.2)),
    step('wiki', 'g-wiki', 'python3', ['tooling/wiki/build-wiki.py'])
]);
if (fingerprint() !== sources) stop('A source file changed while the tests ran.');
// The gallery is drawn with another number of pages this time: that, too, must not change a byte.
if (!await sbn('build-again', null, 'build:sbn:website', { SBN_GALLERY_PAGES: '3' })) stop('The second build failed.');
const second = website(), changed = differ(first, second);
commands['g-repro'] = changed.length ? 'failed' : 'passed';
if (changed.length) console.error('Different in the second build:\n  ' + changed.slice(0, 20).join('\n  '));
let results;
try { results = collect(suite => readFileSync(join(logs, suite + '.jsonl'), 'utf8'), commands, schemaProfiles(), sources); } catch (error) { stop(error.message); }
writeFileSync(resultsPath(), text(results));
// Only the status report and the home page's look at it read the results, so only they may change now.
await step('page', null, 'python3', ['tooling/website/build-content.py'], { SBN_NODE: process.execPath });
await step('image-sizes', null, 'python3', ['tooling/website/add-image-sizes.py']);
const moved = differ(second, website()).filter(file => file !== 'website/index.html' && !/^website\/status\/[a-z-]+\.html$/.test(file));
if (moved.length) stop('Writing the page changed other files: ' + moved.slice(0, 10).join(', '));
if (!await step('register', null, process.execPath, ['tooling/status/check.mjs'])) stop('The register no longer checks.');
execFileSync(process.execPath, ['tooling/status/figures.mjs'], { cwd: ROOT, stdio: 'inherit' });
const failed = Object.entries(commands).filter(([, r]) => r !== 'passed').map(([id]) => id);
if (failed.length) { console.error('The report is written, and it records failures: ' + failed.join(', ')); process.exit(1); }
