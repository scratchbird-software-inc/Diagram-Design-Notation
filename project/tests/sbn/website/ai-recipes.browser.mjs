import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Every AI recipe example does not only verify, it draws: the view opens and its picture has text and no error.
const root=fileURLToPath(new URL('../../../../',import.meta.url)),site=join(root,'website'),dir=join(root,'tooling/website/content/ai-recipes');
const {chromium}=await import(pathToFileURL(join(root,'.work/tools/browser/node_modules/playwright/index.mjs')));
const {galleryFontEnvironment}=await import(pathToFileURL(join(root,'tooling/website/gallery-fonts.mjs')));
let browser,page;
before(async()=>{
    browser=await chromium.launch({headless:true,env:galleryFontEnvironment()});
    page=await (await browser.newContext({viewport:{width:1600,height:1000}})).newPage();
    await page.goto(pathToFileURL(join(site,'tools/index.html')).href);
    await page.waitForFunction(()=>!!window.SBN);
    await page.evaluate(async()=>{const resources=await window.SBN_LOAD_FONTS();await Promise.all(resources.map(async r=>document.fonts.add(await new FontFace(r.family,'url('+JSON.stringify(r.dataURL)+')',{weight:r.weight,style:r.style??'normal'}).load())));await document.fonts.ready;});
    await page.evaluate(()=>{
        const target=document.createElement('main');target.style.cssText='position:fixed;inset:0;background:white;z-index:1000';document.body.append(target);
        const runtime=SBN.createRuntime(SBN.createBrowserRuntimeOptions()),viewer=SBN.createViewer(target,{runtime});
        window.g={runtime,viewer,handle:SBN.getViewerHandle(viewer)};
    });
});
after(async()=>{await browser?.close();});
for(const name of readdirSync(dir).filter(f=>f.endsWith('.txt'))){
    // The map recipe reads a map file the host supplies; the gallery build draws it with the file, so it is not drawn here.
    test(`the example of the ${name.slice(0,-4)} recipe draws`,{skip:name.startsWith('geo.')},async()=>{
        const text=/EXAMPLE:\n([\s\S]*?)\nNOTES:\n/.exec(readFileSync(join(dir,name),'utf8'))[1]+'\n';
        const result=await page.evaluate(async text=>{
            const f=window.g;
            await f.viewer.open({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
            await f.handle.whenRendered();
            const ref=f.handle.scene().views[0]?.ref;
            if(!ref)return{error:'no view'};
            await f.viewer.navigate({kind:'expand-view',target:ref});
            await f.handle.whenRendered();
            const captured=await f.viewer.capture({scope:{kind:'view',target:ref},format:'svg',extent:'content',includePreview:false,partial:'reject',stale:'reject'});
            if(!captured.ok)return{error:JSON.stringify(captured).slice(0,300)};
            return{svg:await captured.artifacts[0].blob.text()};
        },text);
        assert.equal(result.error,undefined,result.error);
        assert.ok((result.svg.match(/<text\b/g)||[]).length>=2,'the picture has text');
    });
}
