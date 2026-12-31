import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {root} from './context.mjs';
const logo=readFileSync(join(root,'project/sbn/assets/brand/sbn.svg'),'utf8');
const invert=svg=>svg.replace(/#ffffff|#0c75bd|#000000/g,color=>color==='#0c75bd'?'#ffffff':'#0c75bd');
if(invert(logo)!==readFileSync(join(root,'project/sbn/assets/brand/sbn-dark.svg'),'utf8'))throw Error('Brand palettes diverged; review the shared SVG encoding before regenerating.');
const text='// Generated from the maintained SBN brand SVGs by tooling/workspace/sbn-brand.mjs.\n'+
 'const logo='+JSON.stringify(logo)+';\n'+
 'const dataURL=(svg:string):string=>"data:image/svg+xml;base64,"+btoa(Array.from(new TextEncoder().encode(svg),byte=>String.fromCharCode(byte)).join(""));\n'+
 'export const sbnLogoDataURL=dataURL(logo);\n'+
 'export const sbnLogoDarkDataURL=dataURL(logo.replace(/#ffffff|#0c75bd|#000000/g,color=>color==="#0c75bd"?"#ffffff":"#0c75bd"));\n';
const destination=join(root,'project/sbn/packages/standalone/src/brand.ts');
if(process.argv.includes('--write'))writeFileSync(destination,text);
else if(readFileSync(destination,'utf8')!==text)throw Error('SBN brand module is stale; run sbn-brand.mjs --write.');
