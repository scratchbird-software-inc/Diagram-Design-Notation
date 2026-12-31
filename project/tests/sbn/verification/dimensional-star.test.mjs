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
const {graphLayout}=await import(pathToFileURL(resolve(output,'sbn/packages/presentation/src/graph-layouts.js')));
const contracts=JSON.parse(readFileSync('standard/codex/profile-contracts.json','utf8'));
const roles=JSON.parse(readFileSync('standard/codex/role-contracts.json','utf8'));
const schema=JSON.parse(readFileSync('standard/codex/sbn.schema.json','utf8'));
const example=readFileSync('website/examples/basics/116-dimensional-star.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{return await runtime.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}
 finally{runtime.destroy();}
}
async function scene(text,view){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),pack=createCompletePresentationPack(),definition=pack.registrations.projections.find(p=>p.id===getProfile('dimensional.star@1').projection);
  const input={snapshot,scope:view?{kind:'view',target:{file:'main.sbnd',id:view}}:{kind:'workarea'},resolvedProperties:{},fontGeneration:'font1',styleGeneration:'style1'};
  const requests=await definition.measure(input,context);
  const metrics={revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'font1',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))};
  return await definition.project(input,metrics,context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const codes=report=>report.diagnostics.map(d=>d.code);
const centre=b=>[b.x+b.width/2,b.y+b.height/2];

test('dimensional.star@1 registers its palette, relations, x_dim and the star layout',()=>{
 const p=contracts['dimensional.star@1'];
 assert.deepEqual(p.primary_palette,['fact','dimension','bridge']);assert.deepEqual(p.relation_roles,['assoc','part','ref']);
 assert.deepEqual(p.defaults,{'layout.algorithm':{kind:'literal',value:'star'}});assert.deepEqual(p.catalogue,['C088']);
 const part=p.relation_endpoint_contracts.find(c=>c.role==='part');
 assert.deepEqual([part.source_roles,part.target_roles,part.member_endpoints],[['field'],['field'],true]);
 assert.ok(!contracts['sbn@1'].relation_endpoint_contracts.find(c=>c.role==='part').source_roles.includes('field'),'sbn@1 part endpoints are unchanged');
 for(const role of ['fact','dimension','bridge','field'])assert.ok(roles[role].profiles.includes('dimensional.star@1'),role);
 assert.ok(!roles.entity.profiles.includes('dimensional.star@1'));
 assert.equal(roles.field.metadata.x_dim,'meta_x_dim_field');assert.equal(roles.fact.metadata.x_dim,'meta_x_dim_object');
 assert.deepEqual(Object.keys(schema.$defs.meta_x_dim_field.properties),['kind','additivity','scd']);
 assert.ok(JSON.stringify(schema.$defs).match(/"organic","star"/g).length>=5,'star is a layout value');
});

test('the gallery dimensional model is valid at review level',async()=>{
 const report=await verify(example);assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
});

test('level connectors must stay inside one dimension and must not loop',async()=>{
 const across=await verify(example.replace('connect CategoryDim at category to CategoryDim at department as part','connect CategoryDim at category to StoreDim at region as part'));
 assert.ok(codes(across).includes('SBN-DIM-LEVEL'),JSON.stringify(across.diagnostics));
 const loop=await verify(example.replace('connect StoreDim at city to StoreDim at region as part','connect StoreDim at city to StoreDim at store as part'));
 assert.ok(codes(loop).includes('SBN-DIM-LEVEL'),JSON.stringify(loop.diagnostics));
 const badKind=await verify(example.replace('kind measure','kind amount'));
 assert.equal(badKind.outcome,'invalid');
});

test('boxes show grain, measures with additivity tags, keys, levels fine to coarse and SCD tags',async()=>{
 const result=await scene(example,'constellation');
 const node=name=>result.upsert.find(item=>item.layer!=='relations'&&texts(item).includes(name));
 const sales=texts(node('Sales')),inventory=texts(node('Inventory')),date=texts(node('Date')),product=texts(node('Product'));
 assert.ok(sales.includes('grain: one row per order line'));assert.ok(sales.includes('unit_price [non]'));assert.ok(sales.includes('order_number [DD]'));
 assert.ok(sales.indexOf('amount')<sales.indexOf('date_key'),'measures before keys');
 assert.ok(inventory.includes('quantity_on_hand [semi]'));assert.ok(product.includes('brand [SCD2]'));
 const order=['day','week','month','quarter','year'].map(level=>date.indexOf(level));
 assert.ok(order.every((at,i)=>at>0&&(!i||at>order[i-1])),'levels are listed fine to coarse: '+date.join(', '));
 assert.ok(date.indexOf('year')<date.indexOf('holiday'),'levels before other attributes');
});

test('level connectors are drawn inside the dimension, ref connectors as crow\'s-foot arrows',async()=>{
 const result=await scene(example,'star');
 const arrows=result.upsert.filter(item=>item.layer==='relations');
 assert.equal(arrows.length,5,'two role-playing dates, product, store and the snowflaked category; no level arrows');
 const labels=arrows.flatMap(texts);
 assert.ok(labels.includes('order date')&&labels.includes('ship date'));
 const date=result.upsert.find(item=>item.layer!=='relations'&&texts(item).includes('Date'));
 assert.ok(date.primitives.filter(p=>p.kind==='path'&&/^M[\d.-]+,[\d.-]+H[\d.-]+V[\d.-]+H/.test(p.d)).length>=5,'five level-tree lanes');
});

test('the star layout puts the fact in the centre and conformed dimensions between facts',async()=>{
 const star=await scene(example,'star'),box=name=>star.upsert.find(item=>item.layer!=='relations'&&texts(item).includes(name)).bounds;
 const [fx,fy]=centre(box('Sales')),ring=['Date','Product','Store'].map(name=>centre(box(name)));
 const angles=ring.map(([x,y])=>Math.atan2(y-fy,x-fx));
 assert.ok(new Set(angles.map(a=>Math.round(a*4))).size===3,'dimensions sit around the fact in different directions');
 const [cx,cy]=centre(box('Category')),[px,py]=centre(box('Product'));
 assert.ok(Math.hypot(cx-fx,cy-fy)>Math.hypot(px-fx,py-fy),'the snowflaked category is further out than product');
 const nodes=['F1','F2','D','E'].map(id=>({id,bounds:{x:0,y:0,width:100,height:60}}));
 const positions=graphLayout(nodes,[{from:'F1',to:'D'},{from:'F2',to:'D'},{from:'F1',to:'E'}],{algorithm:'star',hubs:['F1','F2']});
 const x=id=>positions.get(id).x;
 assert.ok(x('F1')<x('D')&&x('D')<x('F2'),'a dimension shared by two facts stands between them');
});
