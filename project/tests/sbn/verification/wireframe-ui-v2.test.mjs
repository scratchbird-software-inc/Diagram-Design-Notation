import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const {createCompletePresentationPack}=await load('presentation');
const {getProfile}=await load('profiles');
const contracts=JSON.parse(readFileSync('standard/codex/profile-contracts.json','utf8'));
const example=readFileSync('website/examples/basics/113-wireframe-v2.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
const NEW=['ui.dropdown','ui.grid','ui.radio','ui.region','ui.tabs'];
async function verify(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{return await runtime.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}
 finally{runtime.destroy();}
}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),pack=createCompletePresentationPack(),definition=pack.registrations.projections.find(p=>p.id===getProfile('wireframe.ui@2').projection);
  const input={snapshot,scope:{kind:'workarea'},resolvedProperties:{},fontGeneration:'font1',styleGeneration:'style1'};
  const requests=await definition.measure(input,context);
  const metrics={revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'font1',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))};
  return await definition.project(input,metrics,context);
 }finally{runtime.destroy();}
}
const primitives=result=>result.upsert.flatMap(item=>item.primitives??[]);
const texts=result=>primitives(result).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const codes=report=>report.diagnostics.map(d=>d.code);

test('wireframe.ui@2 adds five controls; wireframe.ui@1 keeps its seven',()=>{
 const one=contracts['wireframe.ui@1'],two=contracts['wireframe.ui@2'];
 assert.equal(one.primary_palette.length,7);assert.equal(two.primary_palette.length,12);
 for(const role of NEW){assert.ok(two.primary_palette.includes(role),role);assert.ok(!one.primary_palette.includes(role),role);}
 assert.equal(two.method,one.method);assert.equal(two.projection,'graph');assert.deepEqual(two.relation_roles,['assoc']);
});

test('the gallery example is valid at review level',async()=>{
 const report=await verify(example);assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
});

test('wireframe.ui@1 rejects the new controls',async()=>{
 const report=await verify(example.replace('"wireframe.ui@2"','"wireframe.ui@1"'));
 assert.equal(report.outcome,'invalid');assert.ok(codes(report).includes('SBN-PROFILE-ROLE'));
});

test('a region placed in the view and a control outside every frame are warnings',async()=>{
 const region=await verify(example.replace('    use Save\n','    use Save\n    use Help\n'));
 assert.equal(region.outcome,'valid');assert.ok(codes(region).includes('SBN-UI-REGION'));
 const outside=await verify(example.replace('                    item Save\n',''));
 assert.equal(outside.outcome,'valid');assert.ok(codes(outside).includes('SBN-UI-FRAME'));
 assert.ok(!codes(outside).includes('SBN-UI-REGION'));
});

test('region bounds are fractions of the image',async()=>{
 const report=await verify(example.replace('                    x 0.6\n','                    x 1.5\n'));
 assert.equal(report.outcome,'invalid');
});

test('drawn content: options, placeholder, tabs, grid headers with type hints and the image region',async()=>{
 const result=await scene(example),shown=texts(result);
 for(const value of ['Open','Customer or order number','Orders','Returns','Invoices','Order','Customer','Total','integer','text','decimal','Help'])assert.ok(shown.includes(value),value);
 assert.ok(!shown.includes('Shipped'),'a closed dropdown shows only its first option');
 const image=result.upsert.find(item=>item.primitives?.some(p=>p.kind==='text'&&p.runs.some(r=>r.text==='Banner')));
 assert.ok(image,'image drawn');
 const frame=image.primitives.find(p=>p.kind==='rect'),region=image.primitives.find(p=>p.kind==='rect'&&p.paint['stroke-dasharray']==='6 3');
 assert.ok(region,'region drawn dashed inside the image');
 const b=frame.bounds,r=region.bounds,close=(a,e)=>Math.abs(a-e)<1e-6;
 assert.ok(close(r.x,b.x+0.6*b.width)&&close(r.y,b.y+0.1*b.height)&&close(r.width,0.3*b.width)&&close(r.height,0.4*b.height),JSON.stringify({b,r}));
 const grid=result.upsert.find(item=>item.primitives?.some(p=>p.kind==='text'&&p.runs.some(r=>r.text==='OrderGrid')));
 assert.ok(grid.primitives.filter(p=>p.kind==='path').length>=4,'grid draws column dividers and body rows');
 const checked=primitives(result).filter(p=>p.kind==='ellipse'&&p.paint.fill==='#334155');
 assert.equal(checked.length,1,'only the checked radio is filled');
});
