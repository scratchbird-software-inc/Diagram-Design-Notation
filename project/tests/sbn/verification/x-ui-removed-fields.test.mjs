import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const {createRuntime,createCompleteRuntimeOptions}=await import(pathToFileURL(resolve(output,'sbn/packages/runtime/src/index.js')));
const schema=JSON.parse(readFileSync('standard/codex/sbn.schema.json','utf8'));
const codex=JSON.parse(readFileSync('standard/codex/property-codex.json','utf8'));
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{return await runtime.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}
 finally{runtime.destroy();}
}
const screen=field=>`version sbnd_v1.00

element Home as ui.frame
element Save as ui.button
    with
        metadata
            x_ui
${field}
view Screen as "wireframe.ui@2"
    use Home
    use Save
`;

test('x_ui no longer carries commands or bindings in any form',()=>{
 const forms=Object.keys(schema.$defs).filter(name=>/^(partial_)?meta_x_ui_/.test(name));
 assert.equal(forms.length,6);
 for(const name of forms){const d=schema.$defs[name];assert.ok(!('commands' in d.properties)&&!('bindings' in d.properties),name);assert.ok(!(d.required??[]).length,name);}
 assert.ok(!codex.structured_properties.some(row=>String(row.schema).includes('x_ui')&&/^(commands|bindings)/.test(row.path)));
});

test('a file that still sets commands or bindings is rejected; drawn x_ui fields still verify',async()=>{
 const commands=await verify(screen('                commands\n                    item\n                        id "save"\n                        authorization "clerk"'));
 assert.equal(commands.outcome,'invalid',JSON.stringify(commands.diagnostics));
 const bindings=await verify(screen('                bindings\n                    item\n                        control "Save"'));
 assert.equal(bindings.outcome,'invalid',JSON.stringify(bindings.diagnostics));
 const drawn=await verify(screen('                placeholder "Saving..."'));
 assert.ok(!drawn.diagnostics.some(d=>d.severity==='error'),JSON.stringify(drawn.diagnostics));
});
