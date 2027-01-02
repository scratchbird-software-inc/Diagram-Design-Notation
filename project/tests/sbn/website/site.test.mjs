import {matchesGalleryVerification} from '../../../../tooling/website/verification-expectations.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {SKETCH_MAX_WIDTH,svgWidth} from '../../../../tooling/website/sketch-effect.mjs';
import {exampleFiles} from '../../../../tooling/website/example-sources.mjs';
const root=fileURLToPath(new URL('../../../../',import.meta.url)),site=join(root,'website');
const catalogue=JSON.parse(readFileSync(join(site,'gallery/catalogue.json'))),manifest=JSON.parse(readFileSync(join(site,'gallery/conversion-manifest.json')));
const all=(dir)=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?all(join(dir,e.name)):[join(dir,e.name)]);
test('SBN website preserves original profiles, variation sheets and every inventoried view',()=>{
 assert.equal(catalogue.profiles.length,249);assert.equal(new Set(catalogue.profiles.map(p=>p.id)).size,249);assert.equal(manifest.examples.length,163);assert.equal(catalogue.sheets.length,9);assert.equal(catalogue.corpus.length,289);assert.equal(catalogue.corpus.reduce((n,e)=>n+e.views.length,0),601);assert.deepEqual(manifest.conflicts,[]);
 for(const original of manifest.examples)assert.ok(catalogue.corpus.some(e=>e.entry===original.entry&&e.views.length===original.views.length));
 for(const item of [...catalogue.profiles,...catalogue.sheets.flatMap(s=>s.items),...catalogue.corpus]){assert.ok(existsSync(join(site,item.entry)),item.entry);assert.ok(existsSync(join(site,item.svg)),item.svg);assert.match(readFileSync(join(site,item.svg),'utf8'),/<svg/);}
});
test('all static links and script/style assets are contained and present',()=>{
 const failures=[];for(const file of all(site).filter(f=>f.endsWith('.html'))){const html=readFileSync(file,'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,m=>m.replace(/>[\s\S]*<\/script>/,'></script>'));
 for(const m of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)){const link=m[1].replaceAll('&amp;','&');if(/^(?:https?:|mailto:|data:|#)/.test(link))continue;const path=decodeURIComponent(link.split(/[?#]/)[0]);if(!path)continue;const target=resolve(dirname(file),path);if(!target.startsWith(site+'/'))failures.push([file,link,'escape']);else if(!existsSync(target))failures.push([file,link,'missing']);}}
 assert.deepEqual(failures,[]);
});
test('all converted examples decode and match exact semantic verification expectations',async()=>{
 const{createRuntime,createCompleteRuntimeOptions}=await import(pathToFileURL(join(root,'.work/builds/sbn/sbn/packages/runtime/src/index.js')));
 const failures=[];
 for(const entry of catalogue.corpus){const text=readFileSync(join(site,entry.entry),'utf8');assert.match(text,/^version sbnd_v1.00\n/);assert.doesNotMatch(text,/^\s*(?:sbn\s+["']0\.|module\s|data\s+\w+\s*\{)/m);const runtime=createRuntime(createCompleteRuntimeOptions());try{const opened=await runtime.open({entry:entry.entry,files:exampleFiles(site,entry.entry)});if(!opened.snapshot){failures.push({entry:entry.entry,diagnostics:opened.diagnostics});continue;}const result=await runtime.verifier.verifyModel(opened.snapshot,{scope:{kind:'workarea'},purpose:'design',level:'semantic'});if(!matchesGalleryVerification(entry.entry,result))failures.push({entry:entry.entry,outcome:result.outcome,diagnostics:result.diagnostics});const views=opened.snapshot.normalized.files[0].document.views;for(const view of entry.views)assert.ok(views.some(v=>v.id===view.id&&v.profile===view.profile),entry.entry+' '+view.id);}finally{runtime.destroy();}}
 assert.deepEqual(failures,[]);
});
test('offline payloads exactly match downloadable SBN sources',()=>{
 for(const item of catalogue.corpus){const text=readFileSync(join(site,item.entry),'utf8'),js=readFileSync(join(site,item.entry+'.js'),'utf8'),payload=JSON.parse(js.slice('window.SBN_SITE_INITIAL='.length).trim().replace(/;$/,''));assert.equal(payload.sources.entry,item.entry);assert.equal(payload.sources.files[0].text,text);assert.deepEqual(payload.sources.files,exampleFiles(site,item.entry));}
 assert.doesNotMatch(readFileSync(join(site,'assets/sbn-runtime.js'),'utf8'),/sbn-resolved@0\.5|sbn-workspace@1|notation\/runtime|SBN\.VERSION/);
});

test('approved public gallery capture retains its safe relation without private fields or identifiers',()=>{
 const svg=readFileSync(join(site,'gallery/views/examples-basics-14-authorized-export.sbn--public.svg'),'utf8');
 assert.doesNotMatch(svg,/SALARY_SECRET_CANARY|salary|sbn\.examples\.export::model/);assert.match(svg,/approved projection/);assert.match(svg,/staff_id/);assert.match(svg,/display_name/);assert.match(svg,/>ref<|>references<|>refers to</);
});

test('the gallery groups every diagram type by audience, in plain words, and its counts are computed',()=>{
 const contracts=JSON.parse(readFileSync(join(root,'standard/codex/profile-contracts.json'),'utf8'));
 // Every profile has an example; a profile without one fails here so the gap cannot grow unnoticed.
 const gap=Object.keys(contracts).filter(id=>!catalogue.profiles.some(p=>p.id===id));
 assert.deepEqual(gap,[]);
 assert.deepEqual(catalogue.counts,{profiles:catalogue.profiles.length,sheets:catalogue.sheets.length,entries:catalogue.corpus.length,views:catalogue.corpus.reduce((n,e)=>n+e.views.length,0),audiences:catalogue.audiences.length});
 const groups=new Map(catalogue.audiences.map(a=>[a.id,a]));
 assert.equal(groups.size,15);
 const banned=/\b(?:profile|projection|notation|leverage|seamless|robust|comprehensive|streamline)\b/i;
 for(const group of catalogue.audiences){
  assert.ok(group.title&&group.blurb.split(/\s+/).length<=14,group.id);assert.doesNotMatch(group.title+' '+group.blurb,banned,group.id);
  assert.equal(group.thumbs.length,4);
  for(const id of group.thumbs)assert.equal(catalogue.profiles.find(p=>p.id===id)?.audience,group.id,id+' stands for '+group.id);
  assert.ok(catalogue.profiles.some(p=>p.audience===group.id),group.id+' has cards');
 }
 for(const p of catalogue.profiles){
  assert.ok(groups.has(p.audience),p.id);
  assert.ok(p.name&&p.name.split(/\s+/).length<=6,p.id+' name: '+p.name);
  assert.ok(p.summary&&p.summary.split(/\s+/).length<=17&&/[.]$/.test(p.summary),p.id+' summary: '+p.summary);
  assert.doesNotMatch(p.name+' '+p.summary,banned,p.id);
 }
 // Readers without JavaScript get the same groups and every card as plain links.
 const page=readFileSync(join(site,'gallery/index.html'),'utf8');
 for(const p of catalogue.profiles)assert.ok(page.includes('<span class="profile-id">'+p.id+'</span>'),p.id+' is in the static gallery');
 for(const g of catalogue.audiences)assert.ok(page.includes('<h2 data-sbn-i18n="gallery.audience.'+g.id+'.title">'+g.title.replace(/&/g,'&amp;')+'</h2>'),g.id);
});
test('every gallery card has three looks of the same data, and no two of them are the same picture',()=>{
 for(const p of catalogue.profiles){
  assert.ok(['sketch','forest'].includes(p.third),p.id+' names a third look');
  const files=[p.svg,p.svg.replace(/\.svg$/,'--night.svg'),p.svg.replace(/\.svg$/,'--'+p.third+'.svg')].map(f=>readFileSync(join(site,f),'utf8'));
  assert.equal(new Set(files).size,3,p.id+' has three different pictures');
  // A card may show Sketch only if its picture really is sketched (the build also measures this; see tooling/website/sketch-effect.mjs).
  if(p.third==='sketch'){const shapes=svg=>(svg.match(/<(?:path|polygon|polyline|line|rect|circle|ellipse)\b[^>]*>/g)??[]).join('');assert.notEqual(shapes(files[2]),shapes(files[0]),p.id+' declares Sketch but draws the standard shapes');}
  if(p.third==='sketch')assert.ok(svgWidth(files[2])<=SKETCH_MAX_WIDTH,p.id+' declares Sketch but its picture is too wide for the wobble to show at gallery size');
  for(const svg of files)assert.ok(svg.startsWith('<svg')||svg.includes('<svg'),p.id+' looks are SVG');
 }
 // The home card says the third look is "sketched or in forest green", so both must really occur, and a card keeps only the look files it shows.
 assert.deepEqual([...new Set(catalogue.profiles.map(p=>p.third))].sort(),['forest','sketch']);
 for(const p of catalogue.profiles){const other=p.third==='sketch'?'forest':'sketch';assert.ok(!existsSync(join(site,p.svg.replace(/\.svg$/,'--'+other+'.svg'))),p.id+' has no stale '+other+' picture');}
 const page=readFileSync(join(site,'gallery/index.html'),'utf8');
 for(const p of catalogue.profiles)assert.ok(page.includes(p.svg.replace(/\.svg$/,'--night.svg')),p.id+' links its night look without JavaScript');
});
test('every key a page tags for translation is in the English page text, and every language has all of it',()=>{
 const english=JSON.parse(readFileSync(join(root,'project/sbn/assets/languages/en/content.json'),'utf8'));
 const used=new Set();
 for(const file of all(site).filter(f=>f.endsWith('.html')))for(const m of readFileSync(file,'utf8').matchAll(/data-sbn-i18n(?:-html|-slots|-alt)?="((?:c\.[0-9a-f]{8})|gallery\.[^"]+)"/g))used.add(m[1]);
 for(const key of used)assert.ok(key in english,key+' is tagged in a page but missing from content.json');
 for(const key of Object.keys(english))if(key.startsWith('c.'))assert.ok(used.has(key),key+' is in content.json but no page uses it');
 // A language with more plural forms than English has more keys for a counted text, and one with fewer has fewer.
 const whole=key=>key.split('#')[0],languages=JSON.parse(readFileSync(join(root,'project/sbn/assets/languages/manifest.json'),'utf8')).languages.map(l=>l.locale).filter(l=>l!=='en');
 assert.equal(languages.length,16);
 for(const locale of languages){
  const text=JSON.parse(readFileSync(join(root,'project/sbn/assets/languages',locale,'content.json'),'utf8'));
  assert.deepEqual([...new Set(Object.keys(text).map(whole))].sort(),[...new Set(Object.keys(english).map(whole))].sort(),locale);
  assert.ok(Object.keys(english).filter(k=>text[k]===english[k]).length<40,locale+' leaves too much in English');
 }
});
