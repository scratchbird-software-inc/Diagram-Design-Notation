import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const {createRuntime,createCompleteRuntimeOptions}=await import(pathToFileURL(resolve(output,'sbn/packages/runtime/src/index.js')));
const read=name=>JSON.parse(readFileSync(`standard/codex/${name}`,'utf8'));
const removed=['x_custody','x_reconciliation','x_protocol','x_report','x_erp','x_constraint','x_workflow','x_boundary','x_protocol_role','x_zone','x_detail_steps','x_interaction','x_sequence','x_row_height','x_phases','x_source_fraction','x_target_fraction','x_sticky','x_art','x_link','x_mindmap'];
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{return await runtime.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}
 finally{runtime.destroy();}
}
const note=metadata=>`version sbnd_v1.00

element Idea as "note.sticky"
    with
        content
            text "One thought"${metadata}
view Wall as "sbn@1"
    use Idea
        with
            background
                color "#fff59d"
            decorations
                item
                    kind "push-pin"
                    color "#b91c1c"
                    position "ct"
`;

test('removed families are gone from every codex file',()=>{
 const schema=read('sbn.schema.json'),index=read('metadata-index.json'),roles=JSON.stringify(read('role-contracts.json')),profiles=JSON.stringify(read('profile-contracts.json')),codex=read('property-codex.json');
 for(const family of removed){
  assert.ok(!(family in index),family);
  assert.ok(!Object.keys(schema.$defs).some(name=>name.includes(`meta_${family}_`)),family);
  assert.ok(!Object.values(schema.$defs).some(d=>d.properties&&family in d.properties),family);
  assert.ok(!roles.includes(`"${family}"`)&&!profiles.includes(`"${family}"`),family);
  assert.ok(!codex.structured_properties.some(row=>String(row.schema).includes(`meta_${family}_`)),family);
 }
 // x_affinity was removed with these (2026-12-03) and returns in 2026-12 as the metadata of affinity.record@1 (container = group, object = note), which draws it.
 for(const kept of ['x_requirement','x_transition','x_record','x_ui','x_dim','x_affinity'])assert.ok(kept in index,kept);
});

test('a file that still sets a removed family is rejected; the drawn equivalent verifies',async()=>{
 const sticky=await verify(note('\n        metadata\n            x_sticky\n                colour "yellow"\n'));
 assert.equal(sticky.outcome,'invalid',JSON.stringify(sticky.diagnostics));
 const workflow=await verify(note('\n        metadata\n            x_workflow\n                initial "pending"\n'));
 assert.equal(workflow.outcome,'invalid',JSON.stringify(workflow.diagnostics));
 const drawn=await verify(note(''));
 assert.ok(!drawn.diagnostics.some(d=>d.severity==='error'),JSON.stringify(drawn.diagnostics));
});
