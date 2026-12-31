import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { root, outputPath } from './context.mjs';

const assets = join(root, 'project/ddn/assets/languages');
const digest = text => createHash('sha256').update(text).digest('hex');
const sorted = value => Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
/** The classic-script loader works with direct local files, like the optional fonts. It defines the index of
 * languages, a register function the language files call, and a load function; none of the catalogues is inlined. */
function languageLoader(catalogue) {
 const script=document.currentScript;
 if(!script?.src)throw Error('DDN language pack needs a local script URL.');
 const base=new URL('.',script.src),known=new Map(catalogue.map(language=>[language.locale,language])),loaded=new Map(),pending=new Map();
 Object.defineProperty(globalThis,'DDN_LANGUAGES',{configurable:true,value:Object.freeze(catalogue.map(language=>Object.freeze({locale:language.locale,name:language.name,...(language.direction?{direction:language.direction}:{}),...(language.draft?{draft:true}:{})})))});
 Object.defineProperty(globalThis,'DDN_REGISTER_LANGUAGE',{configurable:true,value:(locale,messages)=>{
  if(!known.has(locale))throw Error('Unknown DDN language resource.');
  loaded.set(locale,Object.freeze({...messages}));
 }});
 Object.defineProperty(globalThis,'DDN_LOAD_LANGUAGE',{configurable:true,value:async locale=>{
  const language=known.get(locale);
  if(!language)return undefined;
  if(loaded.has(locale))return loaded.get(locale);
  if(pending.has(locale))return pending.get(locale);
  if(language.fontFile&&!document.querySelector('script[data-ddn-font="'+locale+'"]')){const f=document.createElement('script');f.async=true;f.dataset.ddnFont=locale;if(script.nonce)f.nonce=script.nonce;f.src=new URL(language.fontFile,base).href;document.head.append(f);}
  const task=new Promise(resolve=>{
   const element=document.createElement('script');element.async=true;
   if(script.nonce)element.nonce=script.nonce;
   let settled=false;
   const finish=()=>{if(settled)return;settled=true;clearTimeout(timer);element.onload=element.onerror=null;if(!loaded.has(locale))element.remove();resolve(loaded.get(locale));};
   const timer=setTimeout(finish,15000);
   element.onload=finish;element.onerror=finish;
   element.src=new URL(language.file,base).href;document.head.append(element);
  }).finally(()=>pending.delete(locale));
  pending.set(locale,task);return task;
 }});
 globalThis.dispatchEvent(new Event('ddn-languages'));
}
/** Read one language's group files into one catalogue, refusing keys the English source does not have. */
function readLanguage(source, locale, english) {
 const directory = join(source, locale), messages = {};
 for (const file of readdirSync(directory).filter(name => name.endsWith('.json') && !name.startsWith('_')).sort()) {
  const group = file.slice(0, -5), part = JSON.parse(readFileSync(join(directory, file), 'utf8'));
  for (const [key, value] of Object.entries(part)) {
   if (typeof value !== 'string') throw Error(`${locale}/${file}: ${key} is not a string.`);
   // A plural form English does not need (French "many", Russian "few") is allowed when English has that plural group.
   const [name, category] = key.split('#');
   if (!(key in english) && !(category !== undefined && ['zero', 'one', 'two', 'few', 'many', 'other'].includes(category) && `${name}#other` in english)) throw Error(`${locale}/${file}: ${key} is not an English key.`);
   messages[key] = value;
  }
  void group;
 }
 return sorted(messages);
}
/** Emit a tiny loader and index, and one immutable script per language. Output is deterministic. */
export function buildLanguagePack(outputDirectory, sourceDirectory = assets) {
 const directory = outputPath(outputDirectory), source = resolve(sourceDirectory);
 const manifest = JSON.parse(readFileSync(join(source, 'manifest.json'), 'utf8'));
 if (manifest.format !== 'ddn-language-resources-1') throw Error('Unsupported language manifest.');
 const english = {};
 for (const file of readdirSync(join(source, 'en')).filter(name => name.endsWith('.json')).sort()) Object.assign(english, JSON.parse(readFileSync(join(source, 'en', file), 'utf8')));
 mkdirSync(join(directory, 'languages'), { recursive: true });
 const languages = [];
 const fontManifestPath = join(source, 'fonts/manifest.json'), fontFamilies = existsSync(fontManifestPath) ? JSON.parse(readFileSync(fontManifestPath, 'utf8')).families : [];
 for (const entry of [...manifest.languages].sort((a, b) => a.locale < b.locale ? -1 : 1)) {
  if (!existsSync(join(source, entry.locale))) continue;
  const messages = readLanguage(source, entry.locale, english);
  const note = entry.draft ? 'Machine-drafted; not reviewed by a person.' : 'Reviewed.';
  const code = `/* DDN interface language ${entry.locale} (${entry.name}). ${note} */\nglobalThis.DDN_REGISTER_LANGUAGE(${JSON.stringify(entry.locale)},${JSON.stringify(messages)});\n`;
  const file = 'languages/' + entry.locale + '.js';
  writeFileSync(join(directory, file), code);
  // A language whose script the interface font does not cover brings its own open-licence font, as a second small script loaded with it.
  let fontFile, fontBytes;
  const family = fontFamilies.find(candidate => candidate.languages.includes(entry.locale));
  if (family) {
   const font = readFileSync(join(source, 'fonts', family.path));
   if (digest(font) !== family.sha256) throw Error(`Language font integrity mismatch: ${family.path}`);
   const stack = ['Inter', family.family, ...family.fallbacks, 'system-ui', 'sans-serif'].map(name => /^[A-Za-z]+$/.test(name) || name === 'system-ui' ? name : JSON.stringify(name)).join(',');
   const css = `@font-face{font-family:${JSON.stringify(family.family)};src:url(data:font/woff2;base64,${font.toString('base64')}) format("woff2");font-weight:${family.weight};font-style:${family.style};font-display:swap}:root:lang(${entry.locale}){font-family:${stack}}`;
   const fontCode = `/* DDN interface font for ${entry.locale}: ${family.family} ${family.fontVersion}, ${family.license}. */\n(()=>{const s=document.createElement('style');s.dataset.ddnFont=${JSON.stringify(entry.locale)};s.textContent=${JSON.stringify(css)};document.head.append(s);})();\n`;
   fontFile = 'languages/' + entry.locale + '-font.js'; fontBytes = Buffer.byteLength(fontCode);
   writeFileSync(join(directory, fontFile), fontCode);
  }
  languages.push({ locale: entry.locale, name: entry.name, ...(entry.direction ? { direction: entry.direction } : {}), ...(entry.draft ? { draft: true } : {}), file, ...(fontFile ? { fontFile, fontBytes } : {}), keys: Object.keys(messages).length, rawBytes: Buffer.byteLength(code), sha256: digest(code) });
 }
 const code = '/* DDN optional interface languages. Each language loads only when chosen. */\n(' + languageLoader.toString() + ')(' + JSON.stringify(languages.map(({ locale, name, direction, draft, file, fontFile }) => ({ locale, name, ...(direction ? { direction } : {}), ...(draft ? { draft } : {}), file, ...(fontFile ? { fontFile } : {}) }))) + ');\n';
 const script = join(directory, 'ddn-languages.js'), indexPath = join(directory, 'ddn-languages-index.json');
 writeFileSync(script, code);
 writeFileSync(indexPath, JSON.stringify({ format: 'ddn-language-chunks-1', english: { keys: Object.keys(english).length }, languages }, null, 2) + '\n');
 const selected = new Set(languages.flatMap(language => [language.file.slice(10), ...(language.fontFile ? [language.fontFile.slice(10)] : [])]));
 for (const file of readdirSync(join(directory, 'languages'))) if (/\.js$/.test(file) && !selected.has(file)) unlinkSync(join(directory, 'languages', file));
 return { script, index: indexPath, bytes: Buffer.byteLength(code), files: ['ddn-languages.js', 'ddn-languages-index.json', ...languages.flatMap(language => [language.file, ...(language.fontFile ? [language.fontFile] : [])])], languages };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(JSON.stringify(buildLanguagePack(process.argv[2] ?? join(root, '.work/builds/ddn-languages')).files));
