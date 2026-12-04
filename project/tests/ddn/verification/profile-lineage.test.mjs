import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build=process.env.DDN_BUILD_ROOT||path.resolve('.work/builds/ddn');
const {profileDescriptor}=await import(pathToFileURL(path.join(build,'ddn/packages/profiles/src/index.js')));
const {methodNames,methodLabels}=await import(pathToFileURL(path.join(build,'ddn/packages/defaults/src/method-names.js')));
const profiles=JSON.parse(readFileSync('standard/codex/profile-contracts.json','utf8'));
const {methods,views}=JSON.parse(readFileSync('standard/codex/view-workarea-application.json','utf8'));
const kinds=new Set(views.map(v=>v.id));

test('every profile has a label, a complete classification and an acyclic derivation',()=>{
 for(const [id,p] of Object.entries(profiles)){
  assert.ok(typeof p.label==='string'&&p.label.trim(),id);
  assert.deepEqual(p.lineage,[p.method,p.view_contracts[0],id],id);
  assert.ok(methods.some(m=>m.id===p.method)&&kinds.has(p.lineage[1]),id);
  const chain=[];for(let parent=p.inherits;parent;parent=profiles[parent].inherits){assert.ok(profiles[parent],id+' → '+parent);assert.ok(!chain.includes(parent)&&parent!==id,'cycle at '+id);chain.push(parent);}
  assert.deepEqual(p.derivation,chain,id);
 }
});
test('derivation may cross methods; classification stays with the profile\'s own method',()=>{
 assert.deepEqual(profiles['sysml.activity@1'].derivation[0],'uml.activity@2');
 assert.equal(profiles['sysml.activity@1'].lineage[0],'MT10');
});
test('methods carry a slug, a display name and a list of diagram kinds, generated for code',()=>{
 for(const m of methods){assert.ok(Array.isArray(m.views)&&m.views.every(v=>kinds.has(v)),m.id);assert.equal(methodNames[m.id],m.method);assert.equal(methodLabels[m.id],m.label);}
 assert.equal(Object.keys(methodNames).length,methods.length);
 assert.equal(methodNames.MT22,'chebotko');
});
test('the profile descriptor exposes label, lineage and derivation',()=>{
 const d=profileDescriptor('chebotko.conceptual@1');
 assert.equal(d.label,profiles['chebotko.conceptual@1'].label);
 assert.deepEqual([...d.lineage],profiles['chebotko.conceptual@1'].lineage);
 assert.deepEqual([...d.derivation],['chen.binary@2','chen.basic@1']);
});
