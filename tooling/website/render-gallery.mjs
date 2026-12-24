import {galleryFontEnvironment} from './gallery-fonts.mjs';
import {matchesGalleryVerification} from './verification-expectations.mjs';
import {exampleFiles} from './example-sources.mjs';
import {lookText} from './gallery-looks.mjs';
import {sketchEffect,assertSketchVisible,SKETCH_MINIMUM_SHARE,SKETCH_MAX_WIDTH,svgWidth} from './sketch-effect.mjs';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync,existsSync,unlinkSync}from'node:fs';
import{join,dirname}from'node:path';
import{pathToFileURL}from'node:url';
import{createHash}from'node:crypto';
import{root,environment,outputPath}from'../workspace/context.mjs';
const env=environment(),site=join(root,'website'),catalogue=JSON.parse(readFileSync(join(site,'gallery/catalogue.json')));
const{chromium}=await import(pathToFileURL(join(env.DDN_BUILD_WORKAREA,'tools/browser/node_modules/playwright/index.mjs')));
const reportRoot=outputPath(join(env.DDN_BUILD_WORKAREA,'reports/ddn-website'));mkdirSync(reportRoot,{recursive:true});
const destination=outputPath(join(env.DDN_BUILD_WORKAREA,'builds/ddn-website-gallery'));mkdirSync(destination,{recursive:true});
const browser=await chromium.launch({headless:true,env:galleryFontEnvironment()}),context=await browser.newContext({viewport:{width:1600,height:1000}}),page=await context.newPage(),errors=[],network=[];
await context.route(/^https?:\/\//,r=>{network.push(r.request().url());return r.abort();});page.on('pageerror',e=>errors.push(e.message));
// Gallery output is committed and CI rejects any regeneration difference, so the capture must not
// depend on the build day ($date in publication chrome) or on when deferred fonts finish loading.
// The clock is a constant, not taken from the environment: CI and every developer must produce the
// same committed bytes (a SOURCE_DATE_EPOCH exported by a developer's shell would not match CI).
await page.clock.setFixedTime(Date.UTC(2026,9,28,12));
const art=JSON.parse(readFileSync(join(site,'assets/icons/map.json'),'utf8'));
const frozen=existsSync(join(site,'assets/snapshots'))?readdirSync(join(site,'assets/snapshots')).filter(p=>p.endsWith('.svg')).map(p=>'assets/snapshots/'+p):[];
const geography=readdirSync(join(site,'assets/geo')).filter(p=>p.endsWith('.json')&&p!=='normalization.json').sort().map(p=>'assets/geo/'+p);
const assetSources=Object.fromEntries([...new Set([...geography,...Object.values(art),...frozen])].map(path=>{const text=readFileSync(join(site,path),'utf8');return[path,{text,mime:path.endsWith('.svg')?'image/svg+xml':'application/geo+json',hash:createHash('sha256').update(text).digest('hex')}];}));
const lookSvgs=new Map(),thirdLooks={};
const evidence=[],slug=s=>s.replace(/[^\w.-]+/g,'-');
try{
await page.goto(pathToFileURL(join(site,'tools/index.html')).href);await page.waitForFunction(()=>!!window.DDN);
// Fonts normally load on first use, after a fallback measurement; which measurement a capture saw
// depended on timing. Register every bundled face before the first document so text is measured once.
await page.evaluate(async()=>{if(typeof window.DDN_LOAD_FONTS!=='function')throw Error('DDN_LOAD_FONTS is unavailable to the gallery renderer');const resources=await window.DDN_LOAD_FONTS();if(!resources.length||resources.some(r=>!r?.dataURL))throw Error('Incomplete local font resources for the gallery renderer');await Promise.all(resources.map(async r=>document.fonts.add(await new FontFace(r.family,'url('+JSON.stringify(r.dataURL)+')',{weight:r.weight,style:r.style??'normal'}).load())));await document.fonts.ready;});
await page.evaluate(assetSources=>{const target=document.createElement('main');target.style.cssText='position:fixed;inset:0;background:white;z-index:1000';document.body.append(target);const runtime=DDN.createRuntime(DDN.createBrowserRuntimeOptions()),viewer=DDN.createViewer(target,{runtime,assets:{read:async id=>{const[file,key]=JSON.parse(id),asset=runtime.snapshot().normalized.files.find(f=>f.location===file)?.document.assets?.find(a=>a.id===key),source=assetSources[asset?.path];if(!source)throw Error('Unsupplied asset '+id);return{bytes:new TextEncoder().encode(source.text),mime:source.mime,hash:source.hash};}}});window.gallery={runtime,viewer,handle:DDN.getViewerHandle(viewer)};},assetSources);
for(const entry of catalogue.corpus){
 const text=readFileSync(join(site,entry.entry),'utf8');
 const opened=await page.evaluate(async({entry,files})=>{const f=window.gallery;try{const open=await f.viewer.open({entry,files});await f.handle.whenRendered();const report=open.snapshot?await f.runtime.verifier.verifyModel(open.snapshot,{scope:{kind:'workarea'},purpose:'design',level:'semantic'}):null;return{loaded:!!open.snapshot,diagnostics:open.diagnostics,semantic:report?.outcome,semanticDiagnostics:report?.diagnostics,renderDiagnostics:f.handle.diagnostics(),coverage:f.handle.scene()?.coverage};}catch(e){return{error:e.message};}},{entry:entry.entry,files:exampleFiles(site,entry.entry)});
 const record={entry:entry.entry,...opened,views:[]};
 if(opened.loaded)for(const view of entry.views){
  const result=await page.evaluate(async({file,id})=>{const f=window.gallery;try{await f.viewer.navigate({kind:'expand-view',target:{file,id}});const result=await f.viewer.capture({scope:{kind:'view',target:{file,id}},format:'svg',extent:'content',includePreview:false,partial:'reject',stale:'reject'});if(!result.ok)return result;const svg=await result.artifacts[0].blob.text(),dom=new DOMParser().parseFromString(svg,'image/svg+xml'),numeric=new Set(['d','points','transform','viewBox','x','y','width','height','x1','x2','y1','y2','cx','cy','r','rx','ry','opacity','fill-opacity','stroke-opacity','stroke-width','stroke-dasharray','font-size','stdDeviation']);const finite=!dom.querySelector('parsererror')&&[...dom.querySelectorAll('*')].every(element=>[...element.attributes].every(attribute=>!numeric.has(attribute.name)||!/(?:NaN|Infinity|undefined)/.test(attribute.value)));return {ok:true,svg,finite};}catch(e){return{ok:false,error:e.message};}},{file:entry.entry,id:view.id});
  const name='views/'+slug(entry.entry)+'--'+slug(view.id)+'.svg';
  if(result.ok){mkdirSync(dirname(join(destination,name)),{recursive:true});writeFileSync(join(destination,name),result.svg);record.views.push({id:view.id,profile:view.profile,svg:name,ok:true,finite:result.finite});}else record.views.push({id:view.id,profile:view.profile,...result});
 }
 evidence.push(record);
 if(evidence.length%20===0)console.log('Rendered entries '+evidence.length+'/'+catalogue.corpus.length);
}

// The other two looks of every gallery card: the same example, one view restyled (see gallery-looks.mjs).
const renderLook=async(item,look)=>{
 const files=exampleFiles(site,item.entry),file=files.find(f=>f.id===item.entry);file.text=lookText(file.text,item.view,look);
 const result=await page.evaluate(async({entry,files,view})=>{const f=window.gallery;try{const open=await f.viewer.open({entry,files});await f.handle.whenRendered();await f.viewer.navigate({kind:'expand-view',target:{file:entry,id:view}});const result=await f.viewer.capture({scope:{kind:'view',target:{file:entry,id:view}},format:'svg',extent:'content',includePreview:false,partial:'reject',stale:'reject'});if(!result.ok)return{ok:false,error:JSON.stringify(result).slice(0,300)};return{ok:true,svg:await result.artifacts[0].blob.text(),errors:(f.handle.diagnostics()||[]).filter(d=>d.severity==='error').map(d=>d.code)};}catch(e){return{ok:false,error:e.message};}},{entry:item.entry,files,view:item.view});
 if(!result.ok||result.errors?.length)throw Error('Look '+look+' of '+item.id+' failed: '+(result.error||result.errors));
 return result.svg;
};
for(const item of catalogue.profiles){
 const rendered=evidence.find(e=>e.entry===item.entry)?.views.find(v=>v.id===item.view);
 const standard=readFileSync(join(destination,rendered.svg),'utf8');
 lookSvgs.set(item.id+':night',await renderLook(item,'night'));
 // The Sketch look is shown only where the hand-drawn look really redraws the picture and the picture is narrow enough for the wobble to show at gallery size (see sketch-effect.mjs); a card that declares it otherwise fails the build.
 let third=item.third;const plain=await renderLook(item,'plain');
 if(third==='sketch')assertSketchVisible(item.id,plain,await renderLook(item,'sketch'),standard);
 if(!third){const guess=await renderLook(item,'sketch');third=sketchEffect(plain,guess).share>=SKETCH_MINIMUM_SHARE&&svgWidth(guess)<=SKETCH_MAX_WIDTH&&guess!==standard?'sketch':'forest';if(third==='sketch')lookSvgs.set(item.id+':sketch',guess);}
 if(!lookSvgs.has(item.id+':'+third))lookSvgs.set(item.id+':'+third,await renderLook(item,third));
 thirdLooks[item.id]=third;
 if(lookSvgs.size%40<2)console.log('Rendered looks for '+Object.keys(thirdLooks).length+'/'+catalogue.profiles.length+' diagram types');
}
}finally{await context.close();await browser.close();}
const failures=evidence.filter(e=>!e.loaded||!matchesGalleryVerification(e.entry,{outcome:e.semantic,diagnostics:e.semanticDiagnostics??[]})||e.views.some(v=>!v.ok||!v.finite)||e.renderDiagnostics?.some(d=>d.severity==='error'));
writeFileSync(join(reportRoot,'gallery-render.json'),JSON.stringify({entries:evidence,failures:failures.map(e=>e.entry),errors,network},null,2)+'\n');
if(failures.length||errors.length||network.length){console.error('Gallery checks failed',JSON.stringify({entries:failures.length,errors,network}));process.exitCode=1;}else{
 const copy=(entry,view,target)=>{const rendered=evidence.find(e=>e.entry===entry)?.views.find(v=>v.id===view);if(!rendered?.ok)throw Error('Missing rendered view '+entry+' '+view);mkdirSync(dirname(join(site,target)),{recursive:true});copyFileSync(join(destination,rendered.svg),join(site,target));};
 for(const item of catalogue.profiles)copy(item.entry,item.view,item.svg);
 // A card has exactly the looks it shows: remove the look pictures an earlier build wrote for a third look the card no longer uses
 // (a card moved from Forest to Sketch must not keep its old Forest file).
 {const wanted=new Set(),folders=new Set(catalogue.profiles.map(item=>dirname(item.svg)));
  for(const item of catalogue.profiles)for(const look of ['night',thirdLooks[item.id]])wanted.add(item.svg.replace(/\.svg$/,'--'+look+'.svg'));
  for(const folder of folders)for(const name of readdirSync(join(site,folder)))if(/--(?:night|sketch|forest|plain)\.svg$/.test(name)&&!wanted.has(folder+'/'+name))unlinkSync(join(site,folder,name));}
 for(const item of catalogue.profiles){
  const standard=readFileSync(join(site,item.svg),'utf8'),night=lookSvgs.get(item.id+':night'),third=lookSvgs.get(item.id+':'+thirdLooks[item.id]);
  if(night===standard||third===standard||night===third)throw Error('The three looks of '+item.id+' are not all different');
  for(const [look,svg] of [['night',night],[thirdLooks[item.id],third]])writeFileSync(join(site,item.svg.replace(/\.svg$/,'--'+look+'.svg')),svg);
 }
 writeFileSync(join(reportRoot,'gallery-looks.json'),JSON.stringify(thirdLooks,null,1)+'\n');
 for(const sheet of catalogue.sheets)for(const item of sheet.items)copy(item.entry,item.view,item.svg);
 for(const item of catalogue.corpus){copy(item.entry,item.views[0].id,item.svg);for(const view of item.views)copy(item.entry,view.id,'gallery/views/'+slug(item.entry)+'--'+slug(view.id)+'.svg');}
 console.log('Updated DDN website gallery: '+evidence.length+' entries / '+evidence.reduce((s,e)=>s+e.views.length,0)+' views.');
}
