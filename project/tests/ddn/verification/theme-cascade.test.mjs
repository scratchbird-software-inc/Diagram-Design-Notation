import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build=process.env.DDN_BUILD_ROOT||path.resolve('.work/builds/ddn');
const mod=async name=>import(pathToFileURL(path.join(build,'ddn/packages',name,'src/index.js')));
const {createCompletePack}=await mod('profiles');
const {createVerifier}=await mod('verifier');
const {createRuntime,createCompleteRuntimeOptions}=await mod('runtime');
const {resolveProperties,themeNames}=await mod('defaults');
const fixtures=path.resolve('project/tests/ddn/fixtures/conformance/themes');
const versions={api:'1.0',language:'ddn-next-1',defaults:'ddn-next-1',packs:{'ddn-complete':'1.0.0'}};
const {cases}=JSON.parse(readFileSync(path.join(fixtures,'expected.json'),'utf8'));
const input=entry=>({entry,files:[{id:entry,text:readFileSync(path.join(fixtures,entry),'utf8'),revision:'r1',encoding:'utf-8',writable:true}]});
for(const item of cases)test(`theme conformance: ${item.entry}`,async()=>{
 const report=await createVerifier({versions,packs:[createCompletePack()]}).verifySources(input(item.entry),{scope:{kind:'workarea'},level:'review',purpose:'design'});
 assert.equal(report.outcome,item.outcome,JSON.stringify(report.diagnostics));
 assert.deepEqual([...new Set(report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code))].sort(),[...item.codes].sort(),JSON.stringify(report.diagnostics));
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(input(item.entry));
  const snapshot=runtime.snapshot(),doc=snapshot.normalized.files[0].document,file=item.entry;
  const views=doc.views,definitions=doc.definitions,appearances=doc.appearances??[];
  const byName=(list,name)=>list.find(r=>r.name===name);
  for(const expected of item.themes){
   let target;
   if(expected.view)target=byName(views,expected.view);
   else if(expected.element)target=byName(definitions,expected.element);
   else{const [viewName,elementName]=expected.appearance.split('/');const view=byName(views,viewName),element=byName(definitions,elementName);target=appearances.find(a=>a.parent.id===view.id&&a.target.id===element.id);}
   assert.ok(target,JSON.stringify(expected));
   const resolved=resolveProperties(snapshot,{file,id:target.id});
   assert.equal(resolved.values.style.theme,expected.theme,JSON.stringify(expected));
   assert.equal(resolved.properties.find(p=>p.path==='style.theme').origin,expected.origin,JSON.stringify(expected));
  }
 }finally{runtime.destroy();}
});
test('the registered themes are the documented seven plus default',()=>{
 // Vision aids part B (2026-12-05) added the two high-contrast themes.
 assert.deepEqual([...themeNames],['default','base','neutral','dark','night','forest','high-contrast-light','high-contrast-dark']);
});
