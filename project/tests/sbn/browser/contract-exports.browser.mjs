import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {declaredBrowserNames,assertDeclared} from '../contract-names.mjs';
const root=fileURLToPath(new URL('../../../../',import.meta.url));
const distribution=process.env.SBN_SBN_DISTRIBUTION??resolve(root,'.work/builds/sbn-distribution');
const declared=declaredBrowserNames(readFileSync(join(root,'standard/utilities/contracts/browser.d.ts'),'utf8'));
test('every export of the native and complete distribution modules is declared in the browser contract',async()=>{
 for(const edition of ['.','complete'])for(const bundle of ['sbn-viewer','sbn-visual-designer','sbn-verifier']){
  const module=await import(pathToFileURL(join(distribution,edition,`${bundle}.js`)));
  const names=Object.keys(module);
  assert.ok(names.length>0,`${edition}/${bundle}`);
  for(const name of names)assertDeclared(declared,`${edition}/${bundle}.js`,name,module[name]);
 }
});
