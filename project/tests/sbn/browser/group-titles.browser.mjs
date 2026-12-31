// A group's title is rotated in the viewer and in the SVG capture: -90 degrees on the left side, +90 on the right, none on top.
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../../../../',import.meta.url));
const distribution=process.env.SBN_SBN_DISTRIBUTION??join(root,'.work/builds/sbn-distribution');
const tool=process.env.SBN_PLAYWRIGHT_ROOT??join(root,'.work/tools/browser/node_modules/playwright');
const {chromium}=await import(pathToFileURL(join(tool,'index.mjs')));
let browser,page;const errors=[];
before(async()=>{
 browser=await chromium.launch({headless:true});page=await browser.newPage();
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(pathToFileURL(join(distribution,'complete/sbn-viewer.html')).href);await page.waitForFunction(()=>!!window.SBN?.createCompleteRuntimeOptions);
});
after(async()=>{await browser?.close();});
const SOURCE=`version sbnd_v1.00

view Board as sbn@1
    with
        regions
            item
                id "pool"
                name "Pool"
                title
                    side "left"
                bounds
                    x 40
                    y 40
                    width 300
                    height 200
            item
                id "right"
                name "Right"
                title
                    side "right"
                bounds
                    x 400
                    y 40
                    width 200
                    height 200
            item
                id "top"
                name "Top"
                bounds
                    x 40
                    y 300
                    width 200
                    height 100
    element "a" as object : "A"
        with
            id "a"
            symbol.mode "box"
            position
                x 100
                y 80
            size
                width 100
                height 40
            pinned true
`;
test('left titles turn -90 degrees about their anchor, right titles +90, top titles do not turn; the SVG capture keeps the rotation',async()=>{
 const result=await page.evaluate(async source=>{
  const host=document.createElement('main');host.style.cssText='position:fixed;inset:0';document.body.append(host);
  const runtime=SBN.createRuntime(SBN.createCompleteRuntimeOptions()),viewer=SBN.createViewer(host,{runtime});
  try{
   const opened=await viewer.open({entry:'main.sbnd',files:[{id:'main.sbnd',text:source,revision:'1',encoding:'utf-8',writable:true}]});if(!opened.snapshot)throw Error(JSON.stringify(opened.diagnostics));
   const handle=SBN.getViewerHandle(viewer);await handle.whenRendered();
   const turned=root=>[...root.querySelectorAll('text')].filter(t=>/^(Pool|Right|Top)$/.test(t.textContent.trim())).map(t=>({text:t.textContent.trim(),transform:t.getAttribute('transform')??''}));
   const live=turned(host);
   const request={scope:{kind:'view',target:handle.scene().views[0].ref},extent:'content',includePreview:false,partial:'reject',stale:'reject'};
   const captured=await viewer.capture({...request,format:'svg'});if(!captured.ok)throw Error(JSON.stringify(captured));
   const svg=new DOMParser().parseFromString(await captured.artifacts[0].blob.text(),'image/svg+xml');
   return {live,exported:turned(svg)};
  }finally{viewer.destroy();runtime.destroy();host.remove();}
 },SOURCE);
 for(const which of ['live','exported']){
  const by=Object.fromEntries(result[which].map(t=>[t.text,t.transform]));
  assert.match(by.Pool??'',/^rotate\(-90 /,which+': left title');assert.match(by.Right??'',/^rotate\(90 /,which+': right title');assert.equal(by.Top,'',which+': top title does not turn');
 }
 assert.deepEqual(errors,[]);
});
