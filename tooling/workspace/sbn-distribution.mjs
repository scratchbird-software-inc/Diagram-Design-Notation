import { readFileSync, writeFileSync, mkdirSync, cpSync, copyFileSync, existsSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { bundle } from './ddn-bundle.mjs';
import {standaloneMinifyPasses} from './ddn-optimize.mjs';
import { buildModularDistribution } from './ddn-modular.mjs';
import {buildFontPack} from './ddn-fonts.mjs';
import {buildLanguagePack} from './ddn-languages.mjs';
import {buildConverterPack} from './ddn-convert.mjs';
import {converterPage} from './ddn-converter-page.mjs';
import {copyDdnLicense, ddnLicenseMetadata, ddnScriptNotice, ddnHtmlNotice} from './ddn-license.mjs';
import { root, environment, outputPath } from './context.mjs';

const env = environment();
const built = resolve(env.DDN_BUILD_ROOT, 'ddn/packages');
const output = outputPath(join(env.DDN_BUILD_WORKAREA, 'builds/ddn-distribution'));
const require = createRequire(import.meta.url);
const ts = require(join(env.DDN_BUILD_WORKAREA, 'tools/toolchain/typescript/lib/typescript.js'));
mkdirSync(output, { recursive: true });


const profileSource = JSON.parse(readFileSync(join(root, 'standard/codex/profile-contracts.json'), 'utf8'));
const optimizerPins=JSON.parse(readFileSync(join(root,'tooling/optimizer/package.json'),'utf8')).dependencies;
const nativeProfiles = ['ddn@1', 'mindmap.basic@1', 'concept.map@1', 'table.records@1'];
const modulesOut = outputPath(join(output, 'modules'));
mkdirSync(modulesOut, { recursive: true });
// All copied code is the isolated DDN compilation; tests and Weaver never enter this tree.
cpSync(built, modulesOut, { recursive: true, filter: path => !path.endsWith('.map') });
copyDdnLicense(modulesOut);
for (const edition of ['native', 'complete']) {
const destination = edition === 'native' ? output : outputPath(join(output, 'complete'));
mkdirSync(destination, { recursive: true });
const fontPack=buildFontPack(destination);
const languagePack=buildLanguagePack(destination);
// Converters live outside the viewer and designer: an optional pack, a command-line tool and a standalone page.
const converterPack=buildConverterPack(destination,{built,ts,page:converterPage});
copyDdnLicense(destination);
const manifest = { contract: 'ddn-next-1', edition, optimization:{esbuild:optimizerPins.esbuild,terser:optimizerPins.terser,passes:standaloneMinifyPasses}, ...ddnLicenseMetadata, profiles: edition === 'native' ? nativeProfiles : Object.keys(profileSource), resources: [{file:'ddn-fonts.js',optional:true,rawBytes:fontPack.bytes,sha256:createHash('sha256').update(readFileSync(fontPack.script)).digest('hex'),provenance:'ddn-fonts-manifest.json',licenses:'ddn-fonts-LICENSES.txt'},{file:'ddn-languages.js',optional:true,rawBytes:languagePack.bytes,sha256:createHash('sha256').update(readFileSync(languagePack.script)).digest('hex'),index:'ddn-languages-index.json'},{file:'ddn-convert.js',optional:true,rawBytes:converterPack.loaderBytes,sha256:createHash('sha256').update(readFileSync(converterPack.loader)).digest('hex'),index:'ddn-convert-index.json',pack:'convert/pack.js'}], artifacts: [] };
const modulePrefix = edition === 'native' ? './modules' : '../modules';
// Page titles and short descriptions, so each downloadable tool is findable and its page has a heading (site review 2026-12-13).
const pageTitle = { viewer: 'DDN viewer', designer: 'DDN visual designer', verifier: 'DDN verifier' };
const pageSummary = {
    viewer: 'The DDN viewer: open a diagram file on your own computer, look at it and read its source. One file, no internet needed.',
    designer: 'The DDN visual designer: draw and edit diagrams on your own computer. One file, no internet needed.',
    verifier: 'The DDN verifier: check that a diagram file follows the DDN rules. One file, no internet needed.',
};
for (const [name, entry, moduleEntry, rawLimit, gzipLimit] of [
    // Viewer gzip ceiling raised from 250 KiB to 256 KiB, then to 288 KiB, on 2026-12-03 (owner decisions); see standard/utilities/contracts/budgets.json.
    // Raised from 288 KiB to 300 KiB on 2026-12-05 (owner decision, interface languages: the English message catalogues).
    // Raised from 300 KiB to 320 KiB on 2026-12-07 (owner decision: the Tabler icon artwork, one icon per element role, about 14 KB gzipped).
        // Raised from 320 KiB to 336 KiB, the designer from 400 KiB to 440 KiB and the verifier from 192 KiB to 200 KiB on 2026-12-11 (owner decision, grid settings: the shared grid, which the native record table now draws and the verifier checks).
    // Viewer raised from 336 KiB to 338 KiB on 2026-12-27 (owner direction 2026-12-26: ceilings rise as needed while the missing diagram types are built, to be optimised afterwards; wave 8, six new types and the shared expression module, took it to 344,095 of 344,064).
    // Viewer raised from 338 KiB to 340 KiB on 2026-12-29 (same owner direction; calendar.events@1 measured 346,216 gzip of 346,112).
    ['ddn-viewer', 'viewer-entry', 'viewer', 2 * 1024 * 1024, 340 * 1024],
    ['ddn-visual-designer', 'designer-entry', 'designer', 3 * 1024 * 1024, 440 * 1024],
    // Verifier gzip ceiling raised from 100 KiB to 192 KiB on 2026-12-03 (owner decision, item V2); now enforced.
    // Verifier raised from 200 KiB to 201 KiB on 2026-12-26 (owner decision: size ceilings rise as needed while the missing diagram types are built, to be optimised afterwards; cohort.retention@1 took it to 204,835 of 204,800).
    // Verifier raised from 201 KiB to 203 KiB on 2026-12-27 (same direction; wave 8 took it to 206,545 of 205,824).
    // Verifier raised from 203 KiB to 205 KiB on 2026-12-28 (same direction; wave 11 took it to 208,429 of 207,872).
    ['ddn-verifier', 'verifier-entry', 'verifier', 1024 * 1024, 205 * 1024],
]) {
    const script = ddnScriptNotice + bundle(join(built, 'standalone/src', (edition === 'complete' ? 'complete-' : '') + entry + '.js'), edition, { built, ts }).replace(/<\/script/gi, '<\\/script');
    const html = '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+pageTitle[moduleEntry]+'</title><meta name="description" content="'+pageSummary[moduleEntry]+'">'+ddnHtmlNotice()+(moduleEntry==='verifier'?'':'<script src="ddn-fonts.js"></script>')+'<script src="ddn-languages.js"></script>'+(moduleEntry==='designer'?'<script src="ddn-convert.js"></script>':'')+'</head><body><noscript><h1>'+pageTitle[moduleEntry]+'</h1><p>This local DDN utility needs JavaScript enabled.</p></noscript><script>\n' + script + '\n</script></body></html>\n';
    writeFileSync(outputPath(join(destination, name + '.html')), html);
    const native = edition === 'native';
    const utilityEntry = moduleEntry === 'viewer' && native ? 'viewer/src/native.js' : moduleEntry + '/src/index.js';
    // The verifier facade also exports verifyText, the one-call check of DDN text (examples/embed/verify).
    const verifierText = moduleEntry === 'verifier' ? ', verifyText' : '';
    const moduleSource = ddnScriptNotice + `export * from '${modulePrefix}/${utilityEntry}';\n` +
        (native ? `export { createNativePack } from '${modulePrefix}/profiles/src/native.js';\nexport { createRuntime, createNativeRuntimeOptions${verifierText} } from '${modulePrefix}/runtime/src/native.js';\n` :
        `export { analyzeProfile, createNativePack, createCompletePack } from '${modulePrefix}/profiles/src/index.js';\nexport { createRuntime, createNativeRuntimeOptions, createCompleteRuntimeOptions${verifierText} } from '${modulePrefix}/runtime/src/index.js';\n` +
        (moduleEntry === 'verifier' ? '' : `export { createCompletePresentationPack } from '${modulePrefix}/presentation/src/pack.js';\n`)) +
        (moduleEntry === 'designer' ? `export { createCommandService, createNativeCommandPack } from '${modulePrefix}/runtime/src/commands.js';\nexport { createViewer } from '${modulePrefix}/viewer/src/${native ? 'native' : 'index'}.js';\n` : '');
    writeFileSync(outputPath(join(destination, name + '.js')), moduleSource);
    const rawBytes = Buffer.byteLength(html), gzipBytes = gzipSync(html, { level: 9 }).length;
    manifest.artifacts.push({ file: name + '.html', sha256: createHash('sha256').update(html).digest('hex'), rawBytes, gzipBytes, rawLimit: edition === 'native' ? rawLimit : null, gzipLimit: edition === 'native' ? gzipLimit : null, sizeGate: edition === 'native' ? rawBytes <= rawLimit && gzipBytes <= gzipLimit ? 'pass' : 'fail' : 'observation' });
    console.log(`${edition}/${name}: ${rawBytes} bytes, ${gzipBytes} gzip; size gate ${manifest.artifacts.at(-1).sizeGate}`);
}
// The standalone converter page is its own artifact, with its own size gate (it carries the converters; the viewer and designer do not).
{
    const html = converterPack.html, rawBytes = Buffer.byteLength(html), gzipBytes = gzipSync(html, { level: 9 }).length, rawLimit = 1024 * 1024, gzipLimit = 192 * 1024;
    manifest.artifacts.push({ file: 'ddn-converter.html', sha256: createHash('sha256').update(html).digest('hex'), rawBytes, gzipBytes, rawLimit: edition === 'native' ? rawLimit : null, gzipLimit: edition === 'native' ? gzipLimit : null, sizeGate: edition === 'native' ? rawBytes <= rawLimit && gzipBytes <= gzipLimit ? 'pass' : 'fail' : 'observation' });
    console.log(`${edition}/ddn-converter: ${rawBytes} bytes, ${gzipBytes} gzip; size gate ${manifest.artifacts.at(-1).sizeGate}`);
}
writeFileSync(outputPath(join(destination, 'manifest.json')), JSON.stringify(manifest, null, 2) + '\n');
if(edition==='native'&&manifest.artifacts.some(artifact=>artifact.sizeGate!=='pass'))throw Error('Native viewer/designer/verifier size regression; see manifest.json.');
}
console.log('Standalone DDN distribution: ' + relative(root, output));

const modular = outputPath(join(output, 'modular'));
const modularManifest = buildModularDistribution({ built, ts, destination: modular });
buildFontPack(modular);
buildLanguagePack(modular);
buildConverterPack(modular, { built, ts });
// Types for the browser globals: the hand-written ddn.d.ts and the three standard declaration files it imports, so the folder stands alone.
copyFileSync(join(root, 'project/ddn/packages/standalone/ddn.d.ts'), outputPath(join(modular, 'ddn.d.ts')));
mkdirSync(outputPath(join(modular, 'ddn-types')), { recursive: true });
for (const name of ['core.d.ts', 'scene.d.ts', 'browser.d.ts']) copyFileSync(join(root, 'standard/utilities/contracts', name), outputPath(join(modular, 'ddn-types', name)));
for (const mode of ['viewer', 'designer', 'verifier']) {
    const file = join(modular, mode + '.html');
    writeFileSync(file, readFileSync(file, 'utf8').replace('</head>', (mode === 'verifier' ? '' : '<script src="ddn-fonts.js"></script>') + '<script src="ddn-languages.js"></script>' + (mode === 'designer' ? '<script src="ddn-convert.js"></script>' : '') + '</head>'));
}
for (const [mode, value] of Object.entries(modularManifest.startup)) console.log(`modular/${mode}: ${value.rawBytes} startup bytes, ${value.gzipBytes} gzip; ${value.chunks.length} chunks (fonts separate)`);
console.log(`Modular DDN distribution: ${modularManifest.totals.modules} modules in ${modularManifest.totals.chunks} unique chunks`);
