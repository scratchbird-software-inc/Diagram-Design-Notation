import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { bundleLibrary } from './ddn-bundle.mjs';
import { outputPath, root } from './context.mjs';
import { ddnScriptNotice, ddnHtmlNotice } from './ddn-license.mjs';

const releaseVersion = () => JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version ?? '0.0.0';
const digest = text => createHash('sha256').update(text).digest('hex');
/** Classic-script loader, like the optional fonts and languages. It defines how the converters are registered and loads
 * the pack the first time one is used. It carries no converter code. */
function converterLoader(file) {
 const script=document.currentScript;
 if(!script?.src)throw Error('DDN converter pack needs a local script URL.');
 const base=new URL('.',script.src);let loaded,pending;
 Object.defineProperty(globalThis,'DDN_REGISTER_CONVERTER',{configurable:true,value:converters=>{loaded=Object.freeze({...converters});}});
 Object.defineProperty(globalThis,'DDN_LOAD_CONVERTER',{configurable:true,value:()=>{
  if(loaded)return Promise.resolve(loaded);
  if(pending)return pending;
  pending=new Promise(resolve=>{
   const element=document.createElement('script');element.async=true;
   if(script.nonce)element.nonce=script.nonce;
   let settled=false;
   const finish=()=>{if(settled)return;settled=true;clearTimeout(timer);element.onload=element.onerror=null;if(!loaded)element.remove();resolve(loaded);};
   const timer=setTimeout(finish,15000);
   element.onload=finish;element.onerror=finish;
   element.src=new URL(file,base).href;document.head.append(element);
  }).finally(()=>{pending=undefined;});
  return pending;
 }});
}

/** The command-line tool: the same pack run by Node. Node 18 or newer (declared in its header and checked in CI). */
const cliSource = (pack, version = '0.0.0') => `#!/usr/bin/env node
${ddnScriptNotice}// ddn-convert: convert another diagram notation to DDN text, and DDN text to some of them. Nothing is uploaded; there are no dependencies.
// Needs Node 18 or newer.
//   node ddn-convert.mjs [mermaid|dot|plantuml|structurizr|bpmn|graphml|drawio|ids|csv-events|xes|bcf] <file | ->  [--out file.ddn] [--quiet] [--diagram N|id|name | --view N|key|discovery|conformance|performance | --graph N|id] [--map case=...,activity=...,time=...]
//   node ddn-convert.mjs bcf <file.bcfzip | -> [--out file.ddn] [--quiet]     (a BCF package is a zip file: read as bytes)
//   node ddn-convert.mjs --to ids|csv-events|xes <file.ddn | ->  [--out file] [--quiet]     (DDN text to a file)
//   node ddn-convert.mjs --to bcf <file.ddn | -> --out file.bcfzip [--view N|id|name] [--quiet]     (a bim.issues@1 view as a BCF 3.0 package; --out is required: it is a binary file)
//   node ddn-convert.mjs --list | --help | --version
// With a file name the format can be left out: it is taken from the extension (.mmd .mermaid .gv .dot .puml .plantuml .dsl .bpmn .graphml .drawio .ids .xes .bcf .bcfzip). A .csv file is never guessed: name csv-events.
// DDN goes to standard output (or --out); the report of what was approximated or left out goes to standard error.
// Exit status: 0 converted, 1 nothing converted, 2 bad use, 3 a file could not be read or written.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
let pack;
globalThis.DDN_REGISTER_CONVERTER = converters => { pack = converters; };
vm.runInThisContext(${JSON.stringify(pack)});
const VERSION = ${JSON.stringify(version)};
const FORMATS = ['mermaid', 'dot', 'plantuml', 'structurizr', 'bpmn', 'graphml', 'drawio', 'ids', 'csv-events', 'xes', 'bcf'];
const BINARY = ['bcf'], EXPORTS = { ids: 'toIds', 'csv-events': 'toCsvEvents', xes: 'toXes', bcf: 'toBcf' };
const EXTENSIONS = { mmd: 'mermaid', mermaid: 'mermaid', gv: 'dot', dot: 'dot', puml: 'plantuml', plantuml: 'plantuml', dsl: 'structurizr', bpmn: 'bpmn', graphml: 'graphml', drawio: 'drawio', ids: 'ids', xes: 'xes', bcf: 'bcf', bcfzip: 'bcf' };
const USAGE = 'Usage: node ddn-convert.mjs [mermaid|dot|plantuml|structurizr|bpmn|graphml|drawio|ids|csv-events|xes|bcf] <file | -> [--out file.ddn] [--quiet] [--diagram N|id|name | --view N|key | --graph N|id]\\n       node ddn-convert.mjs [csv-events|xes] <file | -> --view discovery|conformance|performance [--map case=COLUMN,activity=COLUMN,time=COLUMN,start=COLUMN,resource=COLUMN]\\n       node ddn-convert.mjs --to ids|csv-events|xes|bcf <file.ddn | -> [--out file] [--quiet] [--view N|id|name for bcf]\\n       node ddn-convert.mjs --list | --help | --version\\nThe format can be left out when the file name ends in .mmd .mermaid .gv .dot .puml .plantuml .dsl .bpmn .graphml .drawio .ids .xes .bcf or .bcfzip (a .csv file must be named csv-events).\\n--to writes DDN text out as an IDS 1.0 file, an event log in CSV, an XES file or a BCF 3.0 package (a binary file: --out is required).\\nNeeds Node 18 or newer. Exit status: 0 converted, 1 nothing converted, 2 bad use, 3 a file could not be read or written.';
const args = process.argv.slice(2), flag = name => args.includes(name);
const fail = message => { process.stderr.write(message + '\\n'); process.exit(2); };
if (flag('--help') || flag('-h')) { process.stdout.write(USAGE + '\\n'); process.exit(0); }
if (flag('--version')) { process.stdout.write('ddn-convert ' + VERSION + '\\n'); process.exit(0); }
if (flag('--list')) { process.stdout.write('Notations: mermaid, dot (Graphviz DOT), plantuml, structurizr (Structurizr DSL), bpmn (BPMN 2.0 XML), graphml (GraphML), drawio (draw.io), ids (IDS 1.0), csv-events (event log in CSV), xes (XES event log), bcf (BCF 3.0 issue package as a zip file)\\nExports (--to): ids, csv-events, xes, bcf\\nPlantUML diagram kinds:\\n  ' + pack.PLANTUML_KINDS.join('\\n  ') + '\\nPlantUML types not supported yet:\\n  ' + pack.PLANTUML_UNSUPPORTED.join('\\n  ') + '\\nMermaid diagram types:\\n  ' + pack.MERMAID_TYPES.join('\\n  ') + '\\nMermaid types not supported yet:\\n  ' + pack.MERMAID_UNSUPPORTED.join('\\n  ') + '\\n'); process.exit(0); }
const withValue = ['--out', '--diagram', '--view', '--graph', '--to', '--map'], known = [...withValue, '--quiet'], positional = [], values = {};
for (let i = 0; i < args.length; i++) {
 const a = args[i];
 if (withValue.includes(a)) { if (i + 1 >= args.length || (args[i + 1].startsWith('--') && args[i + 1] !== '-')) fail('ddn-convert: ' + a + ' needs a value\\n' + USAGE); values[a] = args[++i]; }
 else if (known.includes(a)) values[a] = true;
 else if (a.startsWith('-') && a !== '-') fail('ddn-convert: unknown option ' + a + '\\n' + USAGE);
 else positional.push(a);
}
const option = name => values[name];
const cannot = what => { process.stderr.write('ddn-convert: cannot ' + what + '\\n'); process.exit(3); };
if (option('--to') !== undefined) {
 const target = option('--to');
 if (!Object.hasOwn(EXPORTS, target)) fail('ddn-convert: --to needs one of ' + Object.keys(EXPORTS).join(', ') + '\\n' + USAGE);
 if (positional.length !== 1) fail(USAGE);
 if (BINARY.includes(target) && typeof option('--out') !== 'string') fail('ddn-convert: --to ' + target + ' writes a binary file: give --out file\\n' + USAGE);
 let ddnText;
 try { ddnText = positional[0] === '-' ? readFileSync(0, 'utf8') : readFileSync(positional[0], 'utf8'); } catch { cannot('read ' + (positional[0] === '-' ? 'standard input' : positional[0])); }
 const exported = BINARY.includes(target) ? pack[EXPORTS[target]](ddnText, { view: option('--view') ?? 1 }) : pack[EXPORTS[target]](ddnText);
 const body = BINARY.includes(target) ? exported.bytes : exported.text;
 if (!option('--quiet')) for (const note of exported.report) process.stderr.write(\`[\${note.kind}]\${note.line ? ' line ' + note.line : ''}: \${note.message}\\n\`);
 if (!body.length) { process.stderr.write('Nothing was exported.\\n'); process.exit(1); }
 if (option('--out')) { try { writeFileSync(option('--out'), body); } catch { cannot('write ' + option('--out')); } } else process.stdout.write(body);
 process.exit(0);
}
let format = positional[0], file = positional[1];
if (positional.length === 1 && !FORMATS.includes(format)) {
 const extension = /\\.([^./\\\\]+)$/.exec(format)?.[1]?.toLowerCase();
 if (!Object.hasOwn(EXTENSIONS, extension ?? '')) fail('ddn-convert: cannot tell the format of ' + format + '; give one of ' + FORMATS.join(', ') + ' first\\n' + USAGE);
 file = format; format = EXTENSIONS[extension];
}
if (!FORMATS.includes(format) || positional.length > 2 || !file) fail(USAGE);
if (BINARY.includes(format)) {
 // A binary format (a zip): read as bytes, convert, write DDN text.
 let bytes;
 try { bytes = file === '-' ? readFileSync(0) : readFileSync(file); } catch { cannot('read ' + (file === '-' ? 'standard input' : file)); }
 const done = pack.fromBcf(new Uint8Array(bytes));
 if (!option('--quiet')) for (const note of done.report) process.stderr.write('[' + note.kind + ']' + (note.line ? ' line ' + note.line : '') + ': ' + note.message + '\\n');
 if (!done.ddn) { process.stderr.write('Nothing was converted.\\n'); process.exit(1); }
 if (option('--out')) { try { writeFileSync(option('--out'), done.ddn); } catch { cannot('write ' + option('--out')); } } else process.stdout.write(done.ddn);
 process.exit(0);
}
const map = {};
if (option('--map') !== undefined) for (const part of String(option('--map')).split(',')) {
 const at = part.indexOf('=');
 if (at < 1 || !['case', 'activity', 'time', 'start', 'resource'].includes(part.slice(0, at).trim())) fail('ddn-convert: --map needs role=column pairs separated by commas (roles: case, activity, time, start, resource)\\n' + USAGE);
 map[part.slice(0, at).trim()] = part.slice(at + 1).trim();
}
let text;
try { text = file === '-' ? readFileSync(0, 'utf8') : readFileSync(file, 'utf8'); } catch { cannot('read ' + (file === '-' ? 'standard input' : file)); }
const result = format === 'dot' ? pack.fromDot(text) : format === 'plantuml' ? pack.fromPlantUml(text, { diagram: Number(option('--diagram') ?? 1) }) : format === 'structurizr' ? pack.fromStructurizr(text, { view: option('--view') ?? 1 }) : format === 'bpmn' ? pack.fromBpmn(text, { diagram: option('--diagram') ?? 1 }) : format === 'graphml' ? pack.fromGraphMl(text, { graph: option('--graph') ?? 1 }) : format === 'drawio' ? pack.fromDrawio(text, { diagram: option('--diagram') ?? 1 }) : format === 'ids' ? pack.fromIds(text) : format === 'csv-events' ? pack.fromCsvEvents(text, { ...(option('--view') ? { view: option('--view') } : {}), map }) : format === 'xes' ? pack.fromXes(text, { ...(option('--view') ? { view: option('--view') } : {}) }) : pack.fromMermaid(text);
if (!option('--quiet')) for (const note of result.report) process.stderr.write(\`[\${note.kind}]\${note.line ? ' line ' + note.line : ''}: \${note.message}\\n\`);
if (!result.ddn) { process.stderr.write('Nothing was converted.\\n'); process.exit(1); }
if (option('--out')) { try { writeFileSync(option('--out'), result.ddn); } catch { cannot('write ' + option('--out')); } } else process.stdout.write(result.ddn);
`;

/** Emit the converter pack (a tiny loader and the converters), the command-line tool, and the standalone converter page. */
export function buildConverterPack(outputDirectory, { built, ts, page }) {
 const directory = outputPath(outputDirectory);
 mkdirSync(join(directory, 'convert'), { recursive: true });
 const library = bundleLibrary(join(built, 'convert/src/pack-entry.js'), 'convert-pack', { built, ts });
 const header = '/* DDN converters (Mermaid and more), an optional pack. Loaded the first time one is used. */\n';
 const packCode = header + library + '\n', loaderCode = header + '(' + converterLoader.toString() + ')(' + JSON.stringify('convert/pack.js') + ');\n';
 writeFileSync(join(directory, 'convert/pack.js'), packCode);
 writeFileSync(join(directory, 'ddn-convert.js'), loaderCode);
 writeFileSync(join(directory, 'ddn-convert.mjs'), cliSource(library, releaseVersion()));
 writeFileSync(join(directory, 'ddn-convert-index.json'), JSON.stringify({ format: 'ddn-convert-pack-1', file: 'convert/pack.js', rawBytes: Buffer.byteLength(packCode), gzipBytes: gzipSync(packCode, { level: 9 }).length, sha256: digest(packCode) }, null, 2) + '\n');
 const files = ['ddn-convert.js', 'ddn-convert-index.json', 'convert/pack.js', 'ddn-convert.mjs'];
 let html;
 if (page) {
  html = page({ library, notice: ddnHtmlNotice(), scriptNotice: ddnScriptNotice });
  writeFileSync(join(directory, 'ddn-converter.html'), html);
  files.push('ddn-converter.html');
 }
 return { files, loader: join(directory, 'ddn-convert.js'), pack: join(directory, 'convert/pack.js'), rawBytes: Buffer.byteLength(packCode), loaderBytes: Buffer.byteLength(loaderCode), html };
}
