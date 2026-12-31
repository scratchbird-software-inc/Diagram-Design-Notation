import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/circular-returns.js')));
const example=readFileSync('website/examples/basics/216-circular-returns.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_returns.${k} ${val(v)}`).join('\n');
const product=(id,title,x,pad=8)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta({kind:'product',...x},pad+8)}\n`;
const reason=(id,title,products,x={})=>`    element ${id} as container${title?' : '+title:''}\n        with\n${meta({kind:'reason',...x},12)}\n`+products.map(([t,p],k)=>product(`${id}P${k}`,t,p)).join('');
const view=(...parts)=>`version sbnd_v1.00\n\nview V as circular.returns@1\n    with\n        id "v"\n${parts.join('')}`;
const P=(quantity,unit,disposition,x={})=>({quantity,unit,disposition,...x});
const ok=reason('R1','Faulty',[['Kettle',P(30,'pcs','repair')]]);
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
// The worked record of the chapter and of the conformance case returns-worked.
const mk=(key,title,kind,x={},members=[])=>({key,title,kind,members,...x});
function worked(){
 const r=[mk('r1','Faulty','reason',{},['a','b']),mk('r2','Wrong size','reason',{},['c','d']),mk('r3','Changed mind','reason',{},['e'])];
 const p=[mk('a','Kettle','product',{quantity:30,unit:'pcs',disposition:'repair'}),mk('b','Toaster','product',{quantity:20,unit:'pcs',disposition:'recycle'}),mk('c','Cotton jacket','product',{quantity:12,unit:'pcs',disposition:'resell'}),
  mk('d','Fabric offcuts','product',{quantity:8.5,unit:'kg',disposition:'recycle'}),mk('e','Blender','product',{quantity:38,unit:'pcs',disposition:'resell'})];
 return q.computeReturns(r,p);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked record: counts, quantities per unit and shares of the total of the same unit',()=>{
 const r=worked();
 assert.equal(q.returnsCaption(r.productCount,r.reasons,r.dispositions),'5 products, 3 reasons, 3 dispositions');
 assert.deepEqual(r.byReason.map(g=>[g.title,g.count,g.lines.map(l=>[l.quantity,l.unit,l.share])]),[['Faulty',2,[['50','pcs','50% of 100 pcs']]],['Wrong size',2,[['12','pcs','12% of 100 pcs'],['8.5','kg','100% of 8.5 kg']]],['Changed mind',1,[['38','pcs','38% of 100 pcs']]]]);
 assert.deepEqual(r.byDisposition.map(g=>[g.title,g.count,g.lines.map(l=>[l.quantity,l.unit,l.share])]),[['resell',2,[['50','pcs','50% of 100 pcs']]],['repair',1,[['30','pcs','30% of 100 pcs']]],['recycle',2,[['20','pcs','20% of 100 pcs'],['8.5','kg','100% of 8.5 kg']]]]);
 assert.deepEqual(r.issues,[]);
});
test('quantities are exact thousandths and a share is a whole percent with a half rounded up',()=>{
 assert.equal(q.returnsQuantity('1.50'),1500n);assert.equal(q.returnsQuantity(0.125),125n);assert.equal(q.returnsQuantity(' 12 '),12000n);
 for(const bad of ['-5',-5,'1.2345','lots','','1e3',1234567890,'1,5',NaN,undefined])assert.equal(q.returnsQuantity(bad),undefined,String(bad));
 assert.equal(q.returnsFormat(300n),'0.3');assert.equal(q.returnsFormat(8500n),'8.5');assert.equal(q.returnsFormat(30000n),'30');assert.equal(q.returnsFormat(0n),'0');
 assert.deepEqual([[1n,3n],[2n,3n],[1n,8n],[7n,8n],[0n,5n],[5n,0n],[130n,120n]].map(([a,b])=>q.returnsPercent(a,b)),[33,67,13,88,0,undefined,108]);
 const r=q.computeReturns([mk('r','R','reason',{},['a','b','c'])],[mk('a','A','product',{quantity:0.1,unit:'kg',disposition:'resell'}),mk('b','B','product',{quantity:0.2,unit:'KG',disposition:'resell'}),mk('c','C','product',{quantity:0.125,unit:' kg ',disposition:'resell'})]);
 assert.deepEqual(r.byReason[0].lines,[{unit:'kg',quantity:'0.425',share:'100% of 0.425 kg'}],'0.1 + 0.2 + 0.125 is exactly 0.425, one unit');
});
test('units are never converted or added together; a unit with no quantity or a missing unit adds nothing',()=>{
 const r=q.computeReturns([mk('r','R','reason',{},['a','b','c','d'])],[mk('a','A','product',{quantity:1,unit:'kg',disposition:'resell'}),mk('b','B','product',{quantity:1000,unit:'g',disposition:'resell'}),mk('c','C','product',{quantity:5,disposition:'resell'}),mk('d','D','product',{unit:'kg',disposition:'resell'})]);
 assert.deepEqual(r.byReason[0].lines.map(l=>[l.unit,l.quantity]),[['kg','1'],['g','1000']]);assert.equal(r.byReason[0].count,4);
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-RETURNS-REASON',reason('R1',undefined,[['Kettle',P(30,'pcs','repair')]])],
  ['SBN-RETURNS-PRODUCT',reason('R1','Faulty',[[undefined,P(30,'pcs','repair')]])],
  ['SBN-RETURNS-QUANTITY',reason('R1','Faulty',[['Kettle',P(undefined,'pcs','repair')]])],
  ['SBN-RETURNS-QUANTITY',reason('R1','Faulty',[['Kettle',P(30,undefined,'repair')]])],
  ['SBN-RETURNS-DISPOSITION',reason('R1','Faulty',[['Kettle',P(30,'pcs',undefined)]])],
  ['SBN-RETURNS-RECOVERY',reason('R1','Faulty',[['Kettle',P(30,'pcs','repair',{recovered:20,evidence:'Log'})]])],
  ['SBN-RETURNS-RECOVERY',reason('R1','Faulty',[['Kettle',P(30,'pcs','repair',{recovered:20,recovered_unit:'pcs'})]])],
  ['SBN-RETURNS-RECOVERY',reason('R1','Faulty',[['Kettle',P(30,'pcs','repair',{recovered_unit:'pcs'})]])],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const one=(p,x)=>reason('R1','Faulty',[['Kettle',P(30,'pcs','repair')],['Toaster',p]],x);
 const cases=[
  ['SBN-RETURNS-KIND','error',reason('R1','Faulty',[['Kettle',P(30,'pcs','repair')]],{kind:'batch'})],
  ['SBN-RETURNS-KIND','error',reason('R1','Faulty',[['Kettle',P(30,'pcs','repair',{kind:'service'})]])],
  ['SBN-RETURNS-QUANTITY','error',one(P('lots','pcs','repair'))],
  ['SBN-RETURNS-QUANTITY','error',one(P(-5,'pcs','repair'))],
  ['SBN-RETURNS-QUANTITY','error',one(P('1.2345','pcs','repair'))],
  ['SBN-RETURNS-QUANTITY','warning',one(P(0,'pcs','repair'))],
  ['SBN-RETURNS-DISPOSITION','error',one(P(20,'pcs','give-away'))],
  ['SBN-RETURNS-RECOVERY','error',one(P(20,'pcs','repair',{recovered:'most',recovered_unit:'pcs',evidence:'Log'}))],
  ['SBN-RETURNS-DUPLICATE','warning',ok+reason('R2','faulty',[['Toaster',P(20,'pcs','recycle')]])],
  ['SBN-RETURNS-DUPLICATE','warning',reason('R1','Faulty',[['Kettle',P(30,'pcs','repair')],['kettle',P(10,'pcs','repair')]])],
  ['SBN-RETURNS-OUTSIDE','error',ok+product('X1','Stray',P(4,'pcs','recycle'),4)],
  ['SBN-RETURNS-EMPTY','warning',ok+reason('R2','Wrong size',[])],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
 const none=await verify(view(''),'review');assert.ok(codes(none).includes('SBN-RETURNS-EMPTY'));
});
test('a reason inside a reason and an object inside a product are reported',async()=>{
 const nested=`    element D as container : Outer\n        with\n${meta({kind:'reason'},12)}\n        element E as container : Inner\n            with\n${meta({kind:'reason'},16)}\n`;
 assert.ok(codes(await run(nested)).includes('SBN-RETURNS-OUTSIDE'));
 const r=q.computeReturns([mk('r','R','reason',{},['a'])],[mk('a','A','product',{quantity:1,unit:'pcs',disposition:'resell'},['b']),mk('b','B','product',{quantity:1,unit:'pcs',disposition:'resell'})]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-RETURNS-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);assert.equal(r.productCount,1);
});
test('there is no diagnostic about quantities, units or dispositions chosen, and no score',async()=>{
 const r=await run(reason('R1','Faulty',[['Kettle',P(1,'pcs','dispose',{recovered:500,recovered_unit:'kg',evidence:'More than was returned'})]]));assert.deepEqual(codes(r),[]);
 assert.ok(!q.computeReturns.toString().match(/circularity|score|credit|refund|certif/i));
});
