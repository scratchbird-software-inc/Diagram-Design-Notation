import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const {createRuntime,createCompleteRuntimeOptions}=await import(pathToFileURL(resolve(output,'sbn/packages/runtime/src/index.js')));
const defs=JSON.parse(readFileSync('standard/codex/sbn.schema.json','utf8')).$defs;
const roles=JSON.parse(readFileSync('standard/codex/role-contracts.json','utf8'));
const accepts=(role,family)=>family in (defs[`metadata_kind_${role}`]?.properties??{});
const acceptsRel=(role,family)=>family in (defs[`metadata_relation_${role}`]?.properties??{});
async function verify(role,family,body){
 const text=`version sbnd_v1.00\n\nelement A as ${role}\n    with\n        metadata\n            ${family}\n                ${body}\nview V as "sbn@1"\n    use A\n`;
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{return await runtime.verifier.verifySources({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]},{scope:{kind:'workarea'},purpose:'design',level:'review'});}
 finally{runtime.destroy();}
}

test('families are accepted only on the roles of their notations',()=>{
 assert.ok(accepts('ui.button','x_ui')&&!accepts('entity','x_ui')&&!accepts('object','x_ui'));
 assert.ok(acceptsRel('navigation','x_ui')&&!acceptsRel('ref','x_ui'));
 assert.ok(accepts('uml.class','x_template')&&!accepts('entity','x_template'));
 assert.ok(accepts('petri.place','x_petri')&&!accepts('uml.class','x_petri'));
 assert.ok(acceptsRel('state.transition','x_transition')&&!acceptsRel('assoc','x_transition'));
 assert.ok(accepts('fact','x_dim')&&accepts('field','x_dim')&&!accepts('entity','x_dim'));
 assert.ok(accepts('flow.offpage','x_continuation')&&accepts('flow.offpage','x_pin'));
 for(const c of Object.values(roles)){
  const meta=Object.keys(c.metadata??{}).filter(f=>f.startsWith('x_'));
  const schema=Object.keys((c.category==='element'?defs[`metadata_kind_${c.role}`]:defs[`metadata_relation_${c.role}`])?.properties??{}).filter(f=>f.startsWith('x_'));
  assert.deepEqual(meta.sort(),schema.sort(),c.role);
 }
});

test('families drawn on any element stay on every element role',()=>{
 for(const family of ['x_icon','x_requirement','x_record'])for(const role of ['entity','rule','network.server','object'])assert.ok(accepts(role,family),family+' on '+role);
});

test('a family on a role outside its notation is rejected; inside it verifies',async()=>{
 const outside=await verify('entity','x_ui','placeholder "x"');
 assert.equal(outside.outcome,'invalid',JSON.stringify(outside.diagnostics));
 assert.ok(outside.diagnostics.some(d=>d.code==='property.unknown'&&/x_ui/.test(d.message)));
 const inside=await verify('ui.button','x_ui','placeholder "x"');
 assert.ok(!inside.diagnostics.some(d=>d.severity==='error'),JSON.stringify(inside.diagnostics));
});
