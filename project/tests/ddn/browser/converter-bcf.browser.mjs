// BCF in the built converter: the command line (bytes in, bytes out; --out required for a binary file), the pack, and the converter page
// (a zip is opened as bytes; the export is a download). Runs with the browser suites, after the distribution is built.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const distribution = process.env.DDN_DDN_DISTRIBUTION ?? join(root, '.work/builds/ddn-distribution');
const build = process.env.DDN_BUILD_ROOT || join(root, '.work/builds/ddn');
const cli = join(distribution, 'ddn-convert.mjs');
const work = process.env.DDN_BUILD_WORKAREA ?? join(root, '.work');
const {chromium} = await import(pathToFileURL(join(process.env.DDN_PLAYWRIGHT_ROOT ?? join(work, 'tools/browser/node_modules/playwright'), 'index.mjs')).href);
const {fromBcf, toBcf, writeZip, readZip} = await import(pathToFileURL(join(build, 'ddn/packages/convert/src/index.js')).href);
const run = (args, input) => spawnSync(process.execPath, [cli, ...args], {input, encoding: 'utf8'});
const runBytes = (args, input) => spawnSync(process.execPath, [cli, ...args], {input});
const enc = text => new TextEncoder().encode(text);
const X = '<?xml version="1.0" encoding="UTF-8"?>\n';
const G = '8d2b6a52-3c1e-4f4a-9b7d-1a2b3c4d5e6f';
const PACKAGE = writeZip([{name: 'bcf.version', bytes: enc(X + '<Version VersionId="3.0"/>')}, {name: G + '/markup.bcf', bytes: enc(X + `<Markup><Topic Guid="${G}" TopicType="Clash" TopicStatus="Open"><Title>Duct and beam</Title><CreationDate>2026-03-09T10:15:00Z</CreationDate><CreationAuthor>tom</CreationAuthor><Comments><Comment Guid="c1"><Date>2026-03-09T10:20:00Z</Date><Author>tom</Author><Comment>Which one moves?</Comment></Comment></Comments></Topic></Markup>`)}]);
const withDir = body => {
    mkdirSync(join(root, '.work/tests'), {recursive: true});
    const dir = mkdtempSync(join(root, '.work/tests', 'ddn-convert-bcf-'));
    try { return body(dir); } finally { rmSync(dir, {recursive: true, force: true}); }
};

test('the command line converts a BCF package (bytes, from a file or standard input), takes the format from .bcfzip and .bcf, and says what was left out', () => withDir(dir => {
    const file = join(dir, 'issues.bcfzip'); writeFileSync(file, PACKAGE);
    const named = run(['bcf', file]), inferred = run([file]);
    assert.equal(named.status, 0, named.stderr); assert.equal(named.stdout, fromBcf(PACKAGE).ddn); assert.equal(inferred.stdout, named.stdout);
    assert.match(named.stdout, /^version ddn-next-1\n\nview "Issues" as bim\.issues@1/);
    const stdin = runBytes(['bcf', '-'], Buffer.from(PACKAGE));
    assert.equal(stdin.status, 0); assert.equal(stdin.stdout.toString(), named.stdout);
    const other = join(dir, 'issues.bcf'); writeFileSync(other, PACKAGE);
    assert.equal(run([other, '--quiet']).stdout, named.stdout);
    const out = join(dir, 'out.ddn'); assert.equal(run(['bcf', file, '--out', out, '--quiet']).status, 0); assert.equal(readFileSync(out, 'utf8'), named.stdout);
    const bad = join(dir, 'bad.bcfzip'); writeFileSync(bad, 'this is not a zip file, it is far too plain to be one');
    const refused = run(['bcf', bad]);
    assert.equal(refused.status, 1); assert.equal(refused.stdout, ''); assert.match(refused.stderr, /not a zip[\s\S]*Nothing was converted/);
    assert.equal(run(['bcf', join(dir, 'missing.bcfzip')]).status, 3);
    assert.match(run(['--list']).stdout, /bcf \(BCF 3\.0 issue package/);
    assert.match(run(['--help']).stdout, /--to ids\|csv-events\|xes\|bcf/);
}));

test('the command line exports DDN as a BCF package with --to bcf: bytes go to --out only; no --out, an unknown target or a bad view is refused', () => withDir(dir => {
    const ddn = join(dir, 'issues.ddn'), out = join(dir, 'out.bcfzip');
    writeFileSync(ddn, fromBcf(PACKAGE).ddn);
    const r = run(['--to', 'bcf', ddn, '--out', out]);
    assert.equal(r.status, 0, r.stderr); assert.equal(r.stdout, '');
    const expected = toBcf(fromBcf(PACKAGE).ddn).bytes, written = new Uint8Array(readFileSync(out));
    assert.deepEqual(written, expected); assert.equal(readZip(written).error, undefined);
    assert.match(r.stderr, /DDN holds no GUIDs/);
    assert.equal(run(['--to', 'bcf', ddn, '--out', out, '--quiet']).stderr, '');
    const stdin = run(['--to', 'bcf', '-', '--out', out, '--quiet'], fromBcf(PACKAGE).ddn); assert.equal(stdin.status, 0);
    const noOut = run(['--to', 'bcf', ddn]);
    assert.equal(noOut.status, 2); assert.equal(noOut.stdout, ''); assert.match(noOut.stderr, /writes a binary file: give --out/);
    const unknown = run(['--to', 'pdf', ddn, '--out', out]); assert.equal(unknown.status, 2); assert.match(unknown.stderr, /--to needs one of/);
    assert.equal(run(['--to', 'bcf', '--out', out]).status, 2);
    const view = run(['--to', 'bcf', ddn, '--out', out, '--view', '4']); assert.equal(view.status, 1); assert.match(view.stderr, /there is no view 4[\s\S]*Nothing was exported/);
    writeFileSync(ddn, 'version ddn-next-1\n\nview "A" as ddn@1\n');
    const wrong = run(['--to', 'bcf', ddn, '--out', out]); assert.equal(wrong.status, 1); assert.match(wrong.stderr, /no bim\.issues@1 view/);
    assert.equal(run(['--to', 'bcf', join(dir, 'nope.ddn'), '--out', out]).status, 3);
    assert.equal(run(['--to', 'bcf', ddn, '--out', join(dir, 'no-folder/x.bcfzip')]).status, 1, 'nothing to write when nothing was exported');
}));

test('the built pack registers fromBcf and toBcf', () => {
    const pack = readFileSync(join(distribution, 'convert/pack.js'), 'utf8');
    assert.ok(pack.includes('DDN_REGISTER_CONVERTER') && pack.includes('VersionId') && pack.includes('markup.bcf'));
});

let browser, context, page, errors, network;
before(async () => { browser = await chromium.launch({headless: true}); });
after(async () => { await browser?.close(); });

test('the converter page opens a .bcfzip as bytes, converts it, and exports DDN back as a downloadable package; nothing is uploaded', async () => {
    context = await browser.newContext({viewport: {width: 1300, height: 900}, locale: 'en-US', acceptDownloads: true});
    network = []; errors = [];
    await context.route(/^https?:\/\//, route => { network.push(route.request().url()); return route.abort(); });
    page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(join(distribution, 'ddn-converter.html')).href);
    await page.waitForFunction(() => document.getElementById('supported').textContent.length > 0);
    await page.locator('#notation').selectOption('bcf');
    assert.match(await page.locator('#supported').textContent(), /Reads BCF 3\.0 issue packages/);
    assert.match(await page.getByLabel('Diagram text').getAttribute('placeholder'), /zip file and cannot be pasted/);
    await page.setInputFiles('#file', {name: 'issues.bcfzip', mimeType: 'application/zip', buffer: Buffer.from(PACKAGE)});
    await page.waitForFunction(() => document.getElementById('output').value.length > 0);
    assert.equal(await page.getByLabel('DDN text').inputValue(), fromBcf(PACKAGE).ddn);
    assert.equal(await page.getByLabel('Diagram text').inputValue(), 'Loaded issues.bcfzip (' + PACKAGE.length + ' bytes). Press Convert.');
    assert.equal(await page.locator('#status').textContent(), 'Converted a BCF 3.0 issues (.bcfzip) bcf to DDN (bim.issues@1).');
    // Export (the page's one Export section): DDN pasted into its box, BCF chosen, a binary download.
    await page.locator('#ddn-in').fill(fromBcf(PACKAGE).ddn);
    await page.locator('#export-format').selectOption('bcf');
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
    assert.equal(download.suggestedFilename(), 'issues.bcfzip');
    const path = await download.path(), bytes = new Uint8Array(readFileSync(path));
    assert.deepEqual(bytes, toBcf(fromBcf(PACKAGE).ddn).bytes);
    assert.equal(await page.locator('#export-status').textContent(), 'Exported and downloaded as issues.bcfzip.');
    assert.match(await page.locator('#export-report-body').innerText(), /DDN holds no GUIDs/);
    // DDN with no bim.issues@1 view exports nothing.
    await page.locator('#ddn-in').fill('version ddn-next-1\n\nview "A" as ddn@1\n');
    await page.locator('#export').click();
    assert.equal(await page.locator('#export-status').textContent(), 'Nothing was exported.');
    assert.match(await page.locator('#export-report-body').innerText(), /no bim\.issues@1 view/);
    assert.deepEqual(errors, []); assert.deepEqual(network, []);
    await context.close();
});

test('a damaged package shows the reason in the report and converts nothing', async () => {
    context = await browser.newContext({viewport: {width: 1300, height: 900}, locale: 'en-US'});
    errors = [];
    page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(join(distribution, 'ddn-converter.html')).href);
    await page.waitForFunction(() => document.getElementById('supported').textContent.length > 0);
    await page.setInputFiles('#file', {name: 'broken.bcfzip', mimeType: 'application/zip', buffer: Buffer.from('not a zip file at all, really, nothing like one')});
    await page.waitForFunction(() => document.getElementById('report').hidden === false);
    assert.equal(await page.locator('#notation').inputValue(), 'bcf', 'a .bcfzip file switches the notation');
    assert.match(await page.locator('#report-body').innerText(), /not a zip file/);
    assert.equal(await page.locator('#status').textContent(), 'Nothing was converted.');
    assert.deepEqual(errors, []);
    await context.close();
});
