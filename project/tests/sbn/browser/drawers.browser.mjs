import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../../../../',import.meta.url));
const distribution=process.env.SBN_SBN_DISTRIBUTION??resolve(root,'.work/builds/sbn-distribution');
const tool=process.env.SBN_PLAYWRIGHT_ROOT??resolve(root,'.work/tools/browser/node_modules/playwright');
const {chromium}=await import(pathToFileURL(join(tool,'index.mjs')));
let browser;
before(async()=>{browser=await chromium.launch({headless:true});});
after(async()=>{await browser?.close();});
async function session(text='erd Studio\n    Customer\n    Order\n    connect Customer to Order\n'){
    const context=await browser.newContext({viewport:{width:1500,height:1050}}),page=await context.newPage(),errors=[];
    context.on('page',child=>child.on('pageerror',error=>errors.push(error.message)));page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(8000);
    await page.goto(pathToFileURL(join(distribution,'sbn-visual-designer.html')).href);await page.waitForFunction(()=>!!window.SBN?.createDesigner);
    await page.evaluate(async text=>{
        const host=document.createElement('main');host.id='drawer-fixture';host.style.cssText='position:fixed;inset:0;z-index:1000;background:white';document.body.append(host);
        const runtime=SBN.createRuntime(SBN.createNativeRuntimeOptions()),viewer=SBN.createViewer(host,{runtime});
        const result=await viewer.open({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'one',encoding:'utf-8',writable:true}]});if(!result.snapshot)throw Error(JSON.stringify(result.diagnostics));
        const authority={authorize:async action=>({allowed:true,principal:'test',grants:[action]})},designer=SBN.createDesigner(viewer,{authority}),handle=SBN.getViewerHandle(viewer);
        window.fixture={host,runtime,viewer,designer,handle,authority};await viewer.navigate({kind:'fit-workarea'});await handle.whenRendered();
    },text);
    return {page,context,host:page.locator('#drawer-fixture'),async close(){await context.close();assert.deepEqual(errors,[]);}};
}
async function select(page,name){await page.evaluate(name=>{const item=fixture.handle.scene().entries.find(e=>e.definition.record.name===name&&e.definition.owner==='definition');fixture.handle.select(item.definition.ref,item.item.occurrence);},name);}
const text=page=>page.evaluate(()=>fixture.runtime.sources().files[0].text);

test('palette tabs group admitted catalog roles and search works across sections',async()=>{
    const s=await session();const {page,host}=s;
    try{
        await host.getByRole('button',{name:'Add element',exact:true}).click();const palette=host.getByRole('region',{name:'Element palette',exact:true});
        for(const name of ['SQL objects','System infrastructure','File types','Cluster objects'])assert.equal(await palette.getByRole('tab',{name,exact:true}).count(),1);
        await palette.getByRole('tab',{name:'SQL objects',exact:true}).click();assert.ok(await palette.locator('.sbn-palette-id').filter({hasText:/^table$/}).count());assert.equal(await palette.locator('.sbn-palette-id').filter({hasText:/^cluster$/}).count(),0);
        await palette.getByRole('tab',{name:'Cluster objects',exact:true}).click();assert.ok(await palette.locator('.sbn-palette-id').filter({hasText:/^cluster$/}).count());
        await palette.getByRole('searchbox').fill('table');assert.ok(await palette.locator('.sbn-palette-id').filter({hasText:/^table$/}).count());
        await palette.getByRole('button',{name:'Close the palette',exact:true}).click();await host.getByRole('button',{name:'Show Element palette',exact:true}).click();assert.equal(await palette.getByRole('searchbox').inputValue(),'table');
        await palette.getByRole('searchbox').fill('');await palette.getByRole('tab',{name:'SQL objects',exact:true}).focus();await page.keyboard.press('ArrowDown');assert.notEqual(await palette.getByRole('tab',{selected:true}).getAttribute('aria-label'),'SQL objects');
    }finally{await s.close();}
});

test('palette float and dock retain state; the floating palette edits the document; no pop-out is offered',async()=>{
    const s=await session();const {page,host}=s;
    try{
        await host.getByRole('button',{name:'Add element',exact:true}).click();
        assert.equal(await host.getByRole('button',{name:'Pop out Element palette',exact:true}).count(),0,'pop-out windows were removed (designer plan D2)');
        await host.getByRole('button',{name:'Float Element palette',exact:true}).click();
        const floating=page.locator('.sbn-float').filter({has:page.locator('[data-sbn-drawer=palette]')});await floating.waitFor();assert.equal(await host.locator('[data-sbn-dock-left]').count(),0);
        await floating.getByRole('searchbox').fill('note');
        await floating.locator('button').filter({has:page.locator('.sbn-palette-id').filter({hasText:/^note$/})}).dblclick();await host.getByRole('textbox',{name:'Element name',exact:true}).waitFor();await host.getByRole('textbox',{name:'Element name',exact:true}).press('Escape');assert.match(await text(page),/as "note"/);
        await floating.getByRole('button',{name:'Dock Element palette',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#drawer-fixture [data-sbn-drawer=palette]')?.dataset.sbnDrawerMode==='docked');
        assert.equal(await page.locator('#drawer-fixture [data-sbn-drawer=palette]').getByRole('searchbox').inputValue(),'note','search kept after docking');
    }finally{await s.close();}
});

test('inspector sliders update the diagram while focused, and undo restores the settings session',async()=>{
    const s=await session('element Customer as entity\nerd Studio\n    use Customer named Here\n        with\n            opacity 0.123456\n');const {page,host}=s;
    try{
        await select(page,'Customer');const before=await text(page);await host.getByRole('button',{name:'Properties',exact:true}).click();
        const inspector=host.getByRole('region',{name:'Inspector',exact:true});await inspector.getByRole('tab',{name:'Appearance',exact:true}).click();const size=inspector.getByRole('spinbutton',{name:'Font size (pt)',exact:true});
        await size.fill('21');await page.waitForFunction(()=>fixture.runtime.sources().files[0].text.includes('font_size 28'));assert.equal(await size.evaluate(input=>input===input.ownerDocument.activeElement),true);
        const opacity=inspector.getByRole('slider',{name:'Opacity (0–1) slider',exact:true});await opacity.fill('0.4');await page.waitForFunction(()=>fixture.runtime.sources().files[0].text.includes('opacity 0.4'));
        await host.getByRole('button',{name:'Undo',exact:true}).click();await page.waitForFunction(before=>fixture.runtime.sources().files[0].text===before,before);
    }finally{await s.close();}
});

test('navigator tabs filter views and relations, and its drawer can reopen',async()=>{
    const s=await session();const {host}=s;
    try{
        const nav=host.getByRole('navigation',{name:'Semantic outline'});await nav.getByRole('tab',{name:'Connections',exact:true}).click();assert.equal(await nav.getByRole('tabpanel').getByRole('button').count(),1);
        await nav.getByRole('tab',{name:'Views',exact:true}).click();assert.equal(await nav.getByRole('tabpanel').getByRole('button').count(),1);
        await nav.getByRole('button',{name:'Close Navigator',exact:true}).click();await host.getByRole('button',{name:'Show Navigator',exact:true}).click();assert.equal(await nav.getByRole('tab',{name:'Views',selected:true}).count(),1);
    }finally{await s.close();}
});


test('profile-specific palettes do not offer unrelated catalog sections',async()=>{
    const s=await session('mindmap Plan\n    Research\n');
    try{await s.host.getByRole('button',{name:'Add element',exact:true}).click();const palette=s.host.locator('[data-sbn-drawer=palette]');assert.equal(await palette.getByRole('tab',{name:'SQL objects',exact:true}).count(),0);assert.equal(await palette.getByRole('tab',{name:'Cluster objects',exact:true}).count(),0);const roles=await palette.locator('.sbn-palette-id').allTextContents();assert.ok(roles.length>0);assert.ok(roles.every(role=>['entity','object','domain','term'].includes(role)));}
    finally{await s.close();}
});

test('standalone source and navigator expose panel controls and share Window menu state',async()=>{
    const s=await session();const {page}=s;
    try{
        await page.evaluate(()=>{fixture.designer.destroy();fixture.viewer.destroy();fixture.runtime.destroy();fixture.host.remove();});
        await page.locator('input[type=file]').setInputFiles({name:'source.sbnd',mimeType:'text/plain',buffer:Buffer.from('erd SourceTest\n    Customer\n')});
        await page.waitForFunction(()=>document.querySelector('#sbn-source')?.value.includes('SourceTest'));
        assert.equal(await page.getByRole('button',{name:'Pop out source',exact:true}).count(),0,'pop-out windows were removed (designer plan D2)');
        await page.getByRole('button',{name:'Float source',exact:true}).click();
        const editor=page.locator('.sbn-float').getByRole('textbox',{name:'SBN source',exact:true});await editor.fill('erd ChangedFromOtherMonitor\n    Customer\n');await editor.press('Control+Enter');
        await page.waitForFunction(()=>document.querySelector('.sbn-viewer-stage')?.textContent.includes('ChangedFromOtherMonitor'));
        await page.locator('.sbn-float').getByRole('button',{name:'Dock source',exact:true}).first().click();
        assert.match(await page.locator('#sbn-source').inputValue(),/ChangedFromOtherMonitor/);
        await page.getByRole('button',{name:'Hide source',exact:true}).click();await page.getByRole('button',{name:'Show source',exact:true}).click();
        await page.getByRole('button',{name:'Float Navigator',exact:true}).click();await page.locator('.sbn-float [data-sbn-drawer=navigator]').waitFor();
        await page.getByRole('menubar').getByRole('menuitem',{name:'Window',exact:true}).click();await page.getByRole('menuitem',{name:'Dock all',exact:true}).click();await page.locator('.app-surface [data-sbn-drawer=navigator][data-sbn-drawer-mode=docked]').waitFor();
    }finally{await s.close();}
});


test('switching shared-element occurrences cancels pending edits to the previous appearance',async()=>{
    const s=await session('element Customer as entity\nerd FirstView\n    use Customer named First\nerd SecondView\n    use Customer named Second\n');const {page,host}=s;
    try{
        await page.evaluate(()=>{const item=fixture.handle.scene().entries.find(e=>e.appearance?.record.name==='First');fixture.handle.select(item.definition.ref,item.item.occurrence);});
        await host.getByRole('button',{name:'Properties',exact:true}).click();const inspector=host.locator('[data-sbn-drawer=inspector]');
        await page.evaluate(()=>{const original=fixture.authority.authorize;let first=true;fixture.authority.authorize=async(...args)=>{if(first){first=false;await new Promise(resolve=>{fixture.releaseEdit=resolve;});}return original(...args);};});
        await inspector.getByRole('spinbutton',{name:'Font size (pt)',exact:true}).fill('21');await page.waitForFunction(()=>!!fixture.releaseEdit);
        await page.evaluate(()=>{const item=fixture.handle.scene().entries.find(e=>e.appearance?.record.name==='Second');fixture.handle.select(item.definition.ref,item.item.occurrence);fixture.releaseEdit();});
        await inspector.getByRole('spinbutton',{name:'Font size (pt)',exact:true}).fill('18');await page.waitForFunction(()=>fixture.runtime.sources().files[0].text.includes('font_size 24'));
        const current=await text(page);assert.doesNotMatch(current,/font_size 28/);assert.match(current,/named Second[\s\S]*font_size 24/);assert.doesNotMatch(current.split('erd SecondView')[0],/font_size/);
    }finally{await s.close();}
});


test('independent embedded designers keep separate floating palettes and edit their own documents',async()=>{
    const s=await session('erd FirstBoard\n    Customer\n');const {page,host}=s;
    try{
        await host.getByRole('button',{name:'Add element',exact:true}).click();await host.getByRole('button',{name:'Float Element palette',exact:true}).click();
        await page.evaluate(async()=>{
            const host=document.createElement('main');host.id='second-drawer-fixture';host.style.cssText='position:fixed;inset:0;z-index:1001;background:white';document.body.append(host);
            const runtime=SBN.createRuntime(SBN.createNativeRuntimeOptions()),viewer=SBN.createViewer(host,{runtime});
            await viewer.open({entry:'second.sbnd',files:[{id:'second.sbnd',text:'erd SecondBoard\n    Order\n',revision:'one',encoding:'utf-8',writable:true}]});
            const designer=SBN.createDesigner(viewer,{authority:{authorize:async action=>({allowed:true,principal:'test',grants:[action]})}}),handle=SBN.getViewerHandle(viewer);
            window.secondFixture={host,runtime,viewer,designer,handle};await handle.whenRendered();
        });
        const secondHost=page.locator('#second-drawer-fixture');await secondHost.getByRole('button',{name:'Add element',exact:true}).click();await secondHost.getByRole('button',{name:'Float Element palette',exact:true}).click();
        const floats=page.locator('.sbn-float').filter({has:page.locator('[data-sbn-drawer=palette]')});await page.waitForFunction(()=>document.querySelectorAll('.sbn-float [data-sbn-drawer=palette]').length===2);
        // Both open at the remembered spot; move the first aside, as a user would drag it.
        await floats.nth(0).evaluate(frame=>{frame.style.left='40px';frame.style.top='120px';frame.style.zIndex='1003';});
        for(const [index,role] of [[0,'note'],[1,'table']]){
            const palette=floats.nth(index).locator('[data-sbn-drawer=palette]');await palette.getByRole('searchbox').fill(role);
            await palette.locator('button').filter({has:page.locator('.sbn-palette-id').filter({hasText:new RegExp('^'+role+'$')})}).dblclick();
            const name=page.getByRole('textbox',{name:'Element name',exact:true});await name.waitFor();await name.press('Escape');
        }
        await page.waitForFunction(()=>fixture.runtime.sources().files[0].text.includes('as "note"')&&secondFixture.runtime.sources().files[0].text.includes('as "table"'));
        assert.doesNotMatch(await text(page),/as "table"/);
        assert.doesNotMatch(await page.evaluate(()=>secondFixture.runtime.sources().files[0].text),/as "note"/);
        await page.evaluate(()=>{secondFixture.designer.destroy();secondFixture.viewer.destroy();secondFixture.runtime.destroy();secondFixture.host.remove();});
        await page.waitForFunction(()=>document.querySelectorAll('.sbn-float [data-sbn-drawer=palette]').length===1);
    }finally{await s.close();}
});


test('a floating palette follows active views',async()=>{
    const s=await session('erd Database\n    Customer\nmindmap Plan\n    Research\n');const {page,host}=s;
    try{
        await page.evaluate(async()=>{const view=fixture.handle.scene().views.find(v=>v.record.name==='Database');await fixture.viewer.navigate({kind:'fit-view',target:view.ref});});
        await host.getByRole('button',{name:'Add element',exact:true}).click();await host.getByRole('button',{name:'Float Element palette',exact:true}).click();
        const palette=page.locator('.sbn-float [data-sbn-drawer=palette]');await palette.waitFor();assert.equal(await palette.getByRole('tab',{name:'SQL objects',exact:true}).count(),1);
        await page.evaluate(async()=>{const view=fixture.handle.scene().views.find(v=>v.record.name==='Plan');await fixture.viewer.navigate({kind:'fit-view',target:view.ref});await fixture.handle.whenRendered();});
        await palette.getByRole('tab',{name:'Concepts & notes',exact:true}).waitFor();assert.equal(await palette.getByRole('tab',{name:'SQL objects',exact:true}).count(),0);
        await palette.getByRole('searchbox').fill('object');await palette.locator('button').filter({has:page.locator('.sbn-palette-id').filter({hasText:/^object$/})}).dblclick();await page.waitForFunction(()=>fixture.runtime.sources().files[0].text.includes('as "object"'));
        assert.match(await text(page),/mindmap Plan[\s\S]*as "object"/);
    }finally{await s.close();}
});


test('navigator tabs stack icons above intact labels at desktop and mobile widths',async()=>{
    const s=await session();const {page,host}=s;
    try{
        for(const width of [1440,390]){
            await page.setViewportSize({width,height:900});
            const dimensions=await host.getByRole('tab',{name:'Connections',exact:true}).evaluate(button=>{
                const style=getComputedStyle(button),icon=button.querySelector('svg').getBoundingClientRect(),label=button.querySelector('.sbn-side-tab-label'),box=label.getBoundingClientRect();
                return {display:style.display,direction:style.flexDirection,iconBottom:icon.bottom,labelTop:box.top,labelHeight:box.height,lineHeight:parseFloat(getComputedStyle(label).lineHeight),textWidth:label.scrollWidth,space:label.clientWidth};
            });
            assert.equal(dimensions.display,'flex');assert.equal(dimensions.direction,'column');assert.ok(dimensions.iconBottom<=dimensions.labelTop);assert.ok(dimensions.labelHeight<=dimensions.lineHeight+1);assert.ok(dimensions.textWidth<=dimensions.space);
        }
    }finally{await s.close();}
});

// Designer plan D3b: a designer embedded without the shell has its own live "SBN source" drawer.
test('an embedded designer has a live SBN source drawer with Copy and undo',async()=>{
    const s=await session();const {page,host,context}=s;
    try{
        await context.grantPermissions(['clipboard-read','clipboard-write']);
        await host.getByRole('button',{name:'Source',exact:true}).click();
        const drawer=page.locator('.sbn-designer-source');await drawer.waitFor();
        const editor=drawer.getByRole('textbox',{name:'SBN source',exact:true});
        assert.equal(await editor.inputValue(),await text(page));
        await editor.fill('erd Studio\n    Customer\n    Order\n    Invoice\n    connect Customer to Order\n');
        await page.waitForFunction(()=>fixture.runtime.sources().files[0].text.includes('Invoice'));
        await host.locator('.sbn-viewer-stage [data-ref][aria-label="Invoice"]').waitFor();
        await editor.fill('erd Studio\n    Customer\n    connect Customer to\n');
        await drawer.locator('.sbn-designer-source-diagnostics p').first().waitFor();await page.waitForTimeout(1200);
        assert.match(await text(page),/Invoice/,'invalid text leaves the diagram unchanged');
        await editor.fill(await text(page));await page.waitForTimeout(900);
        await host.getByRole('button',{name:'Undo',exact:true}).click();
        await page.waitForFunction(()=>!fixture.runtime.sources().files[0].text.includes('Invoice'));
        await page.waitForFunction(()=>!document.querySelector('.sbn-designer-source textarea').value.includes('Invoice'));
        await drawer.getByRole('button',{name:'Copy source',exact:true}).click();
        assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),await editor.inputValue());
    }finally{await s.close();}
});

test('hosts with their own source panel can turn the drawer off',async()=>{
    const s=await session();const {page}=s;
    try{
        const hasSource=await page.evaluate(async()=>{
            const host=document.createElement('main');host.style.cssText='position:fixed;inset:0;z-index:1002;background:white';document.body.append(host);
            const runtime=SBN.createRuntime(SBN.createNativeRuntimeOptions()),viewer=SBN.createViewer(host,{runtime});
            await viewer.open({entry:'x.sbnd',files:[{id:'x.sbnd',text:'erd X\n    A\n',revision:'one',encoding:'utf-8',writable:true}]});
            const designer=SBN.createDesigner(viewer,{sourcePanel:false,authority:{authorize:async action=>({allowed:true,principal:'test',grants:[action]})}});
            const found=[...host.querySelectorAll('button')].some(b=>b.textContent.trim()==='Source');designer.destroy();viewer.destroy();runtime.destroy();host.remove();return found;
        });
        assert.equal(hasSource,false);
    }finally{await s.close();}
});
