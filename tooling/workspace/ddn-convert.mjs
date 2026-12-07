import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { bundleLibrary } from './ddn-bundle.mjs';
import { outputPath } from './context.mjs';
import { ddnScriptNotice, ddnHtmlNotice } from './ddn-license.mjs';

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

/** The command-line tool: the same pack run by Node. */
const cliSource = pack => `#!/usr/bin/env node
${ddnScriptNotice}// ddn-convert: convert another diagram notation to DDN text. Nothing is uploaded; there are no dependencies.
//   node ddn-convert.mjs mermaid|dot|plantuml|structurizr|bpmn|graphml|drawio <file | ->  [--out file.ddn] [--quiet] [--diagram N|id|name | --view N|key | --graph N|id]
//   node ddn-convert.mjs --list
// DDN goes to standard output (or --out); the report of what was approximated or left out goes to standard error.
// Exit status: 0 converted, 1 nothing converted, 2 bad use.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
let pack;
globalThis.DDN_REGISTER_CONVERTER = converters => { pack = converters; };
vm.runInThisContext(${JSON.stringify(pack)});
const args = process.argv.slice(2), flag = name => args.includes(name), option = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const fail = message => { process.stderr.write(message + '\\n'); process.exit(2); };
if (flag('--list')) { process.stdout.write('Notations: mermaid, dot (Graphviz DOT), plantuml, structurizr (Structurizr DSL), bpmn (BPMN 2.0 XML), graphml (GraphML), drawio (draw.io)\\nPlantUML diagram kinds:\\n  ' + pack.PLANTUML_KINDS.join('\\n  ') + '\\nPlantUML types not supported yet:\\n  ' + pack.PLANTUML_UNSUPPORTED.join('\\n  ') + '\\nMermaid diagram types:\\n  ' + pack.MERMAID_TYPES.join('\\n  ') + '\\nMermaid types not supported yet:\\n  ' + pack.MERMAID_UNSUPPORTED.join('\\n  ') + '\\n'); process.exit(0); }
const positional = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--out' && args[i - 1] !== '--diagram' && args[i - 1] !== '--view' && args[i - 1] !== '--graph');
if (!['mermaid', 'dot', 'plantuml', 'structurizr', 'bpmn', 'graphml', 'drawio'].includes(positional[0]) || positional.length !== 2 || flag('--help')) fail('Usage: node ddn-convert.mjs mermaid|dot|plantuml|structurizr|bpmn|graphml|drawio <file | -> [--out file.ddn] [--quiet] [--diagram N|id|name | --view N|key | --graph N|id]\\n       node ddn-convert.mjs --list');
const text = positional[1] === '-' ? readFileSync(0, 'utf8') : readFileSync(positional[1], 'utf8');
const result = positional[0] === 'dot' ? pack.fromDot(text) : positional[0] === 'plantuml' ? pack.fromPlantUml(text, { diagram: Number(option('--diagram') ?? 1) }) : positional[0] === 'structurizr' ? pack.fromStructurizr(text, { view: option('--view') ?? 1 }) : positional[0] === 'bpmn' ? pack.fromBpmn(text, { diagram: option('--diagram') ?? 1 }) : positional[0] === 'graphml' ? pack.fromGraphMl(text, { graph: option('--graph') ?? 1 }) : positional[0] === 'drawio' ? pack.fromDrawio(text, { diagram: option('--diagram') ?? 1 }) : pack.fromMermaid(text);
if (!flag('--quiet')) for (const note of result.report) process.stderr.write(\`[\${note.kind}]\${note.line ? ' line ' + note.line : ''}: \${note.message}\\n\`);
if (!result.ddn) { process.stderr.write('Nothing was converted.\\n'); process.exit(1); }
if (option('--out')) writeFileSync(option('--out'), result.ddn); else process.stdout.write(result.ddn);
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
 writeFileSync(join(directory, 'ddn-convert.mjs'), cliSource(library));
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
