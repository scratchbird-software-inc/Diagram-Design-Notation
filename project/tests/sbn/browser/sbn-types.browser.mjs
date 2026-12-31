// sbn.d.ts: the hand-written types for the SBN and SBN_LOADER globals. It must compile with the repo's TypeScript, reject a
// misspelt name, and declare exactly the names the real API objects have (read from the built distribution in Chromium).
// (Runs with the browser suites, after the distribution is built.)
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), work = process.env.SBN_BUILD_WORKAREA ?? resolve(root, '.work');
const distribution = process.env.SBN_SBN_DISTRIBUTION ?? join(work, 'builds/sbn-distribution');
const ts = createRequire(import.meta.url)(process.env.SBN_TYPESCRIPT_PATH ?? join(work, 'tools/toolchain/typescript/lib/typescript.js'));
const {chromium} = await import(pathToFileURL(join(process.env.SBN_PLAYWRIGHT_ROOT ?? join(work, 'tools/browser/node_modules/playwright'), 'index.mjs')).href);
const source = join(root, 'project/sbn/packages/standalone/sbn.d.ts'), declarations = ['core.d.ts', 'scene.d.ts', 'browser.d.ts'];
let browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});

/** Compile the sbn.d.ts in `directory` together with a snippet kept in memory. Returns the program and the diagnostics. */
function compile(directory, snippet) {
    const probe = join(directory, 'snippet-check.ts'), text = snippet + '\nexport {};\n';
    const options = {strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'], types: []};
    const host = ts.createCompilerHost(options), exists = host.fileExists.bind(host), read = host.readFile.bind(host), get = host.getSourceFile.bind(host);
    host.fileExists = name => name === probe || exists(name);
    host.readFile = name => name === probe ? text : read(name);
    host.getSourceFile = (name, languageVersion, ...rest) => name === probe ? ts.createSourceFile(name, text, languageVersion) : get(name, languageVersion, ...rest);
    const program = ts.createProgram([join(directory, 'sbn.d.ts'), probe], options, host);
    return {program, diagnostics: ts.getPreEmitDiagnostics(program).map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n'))};
}
function declaredNames(program, directory, interfaceName) {
    const checker = program.getTypeChecker(), module = checker.getSymbolAtLocation(program.getSourceFile(join(directory, 'sbn.d.ts')));
    const symbol = checker.getExportsOfModule(module).find(s => s.name === interfaceName);
    assert.ok(symbol, interfaceName + ' is declared');
    return checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(symbol)).map(p => p.name).sort();
}

const SNIPPET = `
/// <reference path="sbn.d.ts" />
async function embed(host: HTMLElement) {
  const SBN = await SBN_LOADER.loadEntry('api:viewer');
  const runtime = SBN.createRuntime(SBN.createBrowserRuntimeOptions());
  const viewer = SBN.createViewer(host, {runtime});
  const result = await viewer.open(SBN.createSourceSet('erd Sales\\n    Customer\\n'));
  const count: number = result.diagnostics.length;
  const report = await SBN.verifyText('erd Sales\\n    Customer\\n');
  const designer = await SBN_LOADER.loadEntry('api:designer');
  const converted = await designer.fromDot('digraph g { a -> b }');
  const sbn: string = converted.sbnd;
  const lines = (await designer.fromPlantUml('@startuml\\n@enduml', {diagram: 2})).report.map(note => note.line + note.message);
  const verifier = await SBN_LOADER.loadEntry('api:verifier');
  await verifier.verifyText('erd A\\n');
  void count; void report; void sbn; void lines;
}
const version: string = SBN_LOADER.version;
const checked = SBN.verifyText('erd A\\n');
void version; void checked; void embed;
`;

// The distribution folder (what the ZIP and the download page ship) and the example folder must both stand alone.
const folders = [['the modular distribution', join(distribution, 'modular')], ['examples/embed', join(root, 'examples/embed')]];

for (const [label, directory] of folders) {
    test('sbn.d.ts in ' + label + ' compiles, accepts the documented embed code and rejects a misspelt name', () => {
        const good = compile(directory, SNIPPET);
        assert.deepEqual(good.diagnostics, []);
        const misspelt = compile(directory, SNIPPET.replace('createViewer(host', 'createViewr(host'));
        assert.ok(misspelt.diagnostics.some(message => /createViewr/.test(message)), 'a misspelt name is an error: ' + misspelt.diagnostics.join('|'));
        const wrongEntry = compile(directory, '/// <reference path="sbn.d.ts" />\nasync function f() { (await SBN_LOADER.loadEntry(\'api:verifier\')).fromDot(\'x\'); }');
        assert.ok(wrongEntry.diagnostics.some(message => /fromDot/.test(message)), 'the verifier entry has no converters: ' + wrongEntry.diagnostics.join('|'));
    });
}

test('the same sbn.d.ts and the three standard declaration files travel everywhere', () => {
    const original = readFileSync(source, 'utf8');
    for (const [label, directory] of folders) {
        assert.equal(readFileSync(join(directory, 'sbn.d.ts'), 'utf8'), original, label + ' sbn.d.ts');
        for (const name of declarations) assert.equal(readFileSync(join(directory, 'sbn-types', name), 'utf8'), readFileSync(join(root, 'standard/utilities/contracts', name), 'utf8'), label + ' ' + name);
    }
    const zipper = readFileSync(join(root, 'tooling/website/package-modular.py'), 'utf8'), site = readFileSync(join(root, 'tooling/website/build-runtime.mjs'), 'utf8');
    for (const name of ['sbn.d.ts', ...declarations.map(name => 'sbn-types/' + name)]) {
        assert.ok(zipper.includes("'" + name + "'"), 'the ZIP carries ' + name);
        assert.ok(site.includes("'" + name + "'"), 'the download folder carries ' + name);
    }
});

test('sbn.d.ts declares exactly the names the real api entries and pages have', async () => {
    const directory = join(distribution, 'modular'), {program} = compile(directory, SNIPPET);
    const context = await browser.newContext(), page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto(pathToFileURL(join(directory, 'viewer.html')).href);
        await page.waitForFunction(() => globalThis.SBN_LOADER && typeof SBN === 'object');
        const entries = await page.evaluate(() => Promise.all(['api:viewer', 'api:designer', 'api:verifier'].map(alias => SBN_LOADER.loadEntry(alias).then(module => [alias, Object.keys(module).sort()]))));
        const declared = {'api:viewer': 'SBNViewerApi', 'api:designer': 'SBNDesignerApi', 'api:verifier': 'SBNVerifierApi'};
        for (const [alias, names] of entries) assert.deepEqual(declaredNames(program, directory, declared[alias]), names, alias);
        assert.deepEqual(await page.evaluate(() => Object.keys(SBN_LOADER).sort()), declaredNames(program, directory, 'SBNLoader'), 'SBN_LOADER');
    } finally { await context.close(); }
    // The SBN global of every tool page (native, complete, modular) is a subset of SBNGlobal and between them they use every name.
    const global = new Set(declaredNames(program, directory, 'SBNGlobal')), seen = new Set();
    for (const file of ['sbn-viewer.html', 'sbn-visual-designer.html', 'sbn-verifier.html', 'complete/sbn-viewer.html', 'complete/sbn-visual-designer.html', 'complete/sbn-verifier.html', 'modular/viewer.html', 'modular/designer.html', 'modular/verifier.html']) {
        const context = await browser.newContext(), page = await context.newPage();
        try {
            await page.goto(pathToFileURL(join(distribution, file)).href);
            await page.waitForFunction(() => typeof SBN === 'object' && typeof SBN.verifyText === 'function');
            for (const name of await page.evaluate(() => Object.keys(SBN))) { assert.ok(global.has(name), file + ' has ' + name + ' which SBNGlobal does not declare'); seen.add(name); }
        } finally { await context.close(); }
    }
    assert.deepEqual([...global].filter(name => !seen.has(name)), [], 'every name SBNGlobal declares exists on some tool page');
    assert.deepEqual(errors, []);
});
