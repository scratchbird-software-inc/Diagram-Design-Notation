// Draws the small SBN sources shown beside their results on the guide and developer pages (website review trial).
// Each source below is shown on a page as text and drawn here with the real viewer, so the picture is the true output.
// Run by hand (node tooling/website/render-doc-figures.mjs); the SVG files in website/docs/figures/ are kept in the repository.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {galleryFontEnvironment} from './gallery-fonts.mjs';
import {root,environment} from '../workspace/context.mjs';
const env=environment(),site=join(root,'website');
const {chromium}=await import(pathToFileURL(join(env.SBN_BUILD_WORKAREA,'tools/browser/node_modules/playwright/index.mjs')));
export const FIGURES=JSON.parse(readFileSync(join(root,'tooling/website/content/doc-figures.json'),'utf8'));
const out=join(site,'docs/figures');mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,env:galleryFontEnvironment()}),context=await browser.newContext({viewport:{width:1400,height:900}}),page=await context.newPage();
await context.route(/^https?:\/\//,r=>r.abort());
await page.clock.setFixedTime(Date.UTC(2026,9,28,12));
try{
 await page.goto(pathToFileURL(join(site,'tools/index.html')).href);await page.waitForFunction(()=>!!window.SBN);
 await page.evaluate(async()=>{const resources=await window.SBN_LOAD_FONTS();await Promise.all(resources.map(async r=>document.fonts.add(await new FontFace(r.family,'url('+JSON.stringify(r.dataURL)+')',{weight:r.weight,style:r.style??'normal'}).load())));await document.fonts.ready;});
 await page.evaluate(()=>{const target=document.createElement('main');target.style.cssText='position:fixed;inset:0;background:white;z-index:1000';document.body.append(target);const runtime=SBN.createRuntime(SBN.createBrowserRuntimeOptions()),viewer=SBN.createViewer(target,{runtime});window.fig={runtime,viewer,handle:SBN.getViewerHandle(viewer)};});
 for(const [name,figure] of Object.entries(FIGURES)){
  const text='version sbnd_v1.00\n\n'+figure.source+'\n';
  const result=await page.evaluate(async({text,view})=>{const f=window.fig;try{await f.viewer.open({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});await f.handle.whenRendered();
   const views=f.runtime.snapshot().normalized.files[0].document.views??[];const id=views.find(v=>v.name===view)?.id;if(!id)return{ok:false,error:'no view named '+view};
   await f.viewer.navigate({kind:'expand-view',target:{file:'main.sbnd',id}});
   const r=await f.viewer.capture({scope:{kind:'view',target:{file:'main.sbnd',id}},format:'svg',extent:'content',includePreview:false,partial:'reject',stale:'reject'});
   if(!r.ok)return{ok:false,error:JSON.stringify(r).slice(0,300)};return{ok:true,svg:await r.artifacts[0].blob.text()};}catch(e){return{ok:false,error:e.message};}},{text,view:figure.view});
  if(!result.ok)throw Error(name+': '+result.error);
  writeFileSync(join(out,name+'.svg'),result.svg);console.log('drew',name);
 }
}finally{await browser.close();}
