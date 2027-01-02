import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../../../../',import.meta.url));
const site=join(root,'website'),reports=join(root,'.work/reports/sbn-modern-ui/site');
const {chromium}=await import(pathToFileURL(join(root,'.work/tools/browser/node_modules/playwright/index.mjs')));
let browser,context,page;const errors=[],network=[];
before(async()=>{await mkdir(reports,{recursive:true});browser=await chromium.launch({headless:true});context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce',colorScheme:'dark'});await context.route(/^https?:\/\//,route=>{network.push(route.request().url());return route.abort();});page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));});
after(async()=>{await context?.close();await browser?.close();});
const url=path=>pathToFileURL(join(site,path)).href;

test('modern website uses local brand variants and four persistent interface themes',async()=>{
 await page.goto(url('index.html'));await page.evaluate(()=>localStorage.removeItem('sbn.interface.v1'));await page.reload();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
 assert.equal(await page.locator('svg.logo').count(),1,'the header mark is drawn inline so its tones can follow the theme');
 for(const theme of ['dark','light','midnight','warm','forest','graphite','contrast-light','contrast-dark']){
  await page.getByLabel('Website theme',{exact:true}).selectOption(theme);assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('sbn.interface.v1')).name),theme);
  const tones=await page.evaluate(()=>{const probe=document.createElement('i');document.body.append(probe);const paint=name=>{probe.style.color='var(--'+name+')';return getComputedStyle(probe).color};const out={a:paint('logo-a'),b:paint('logo-b'),upper:getComputedStyle(document.querySelector('.logo .la')).fill,lower:getComputedStyle(document.querySelector('.logo .lb')).fill};probe.remove();return out});assert.equal(tones.upper,tones.a,theme+' upper feathers follow --logo-a');assert.equal(tones.lower,tones.b,theme+' lower body follows --logo-b');assert.notEqual(tones.a,tones.b);
  const iframe=new URL(await page.locator('iframe.live-embed').getAttribute('src'));assert.equal(iframe.searchParams.get('theme'),theme);
  await page.screenshot({path:join(reports,'home-'+theme+'.png')});
 }
 await page.goto(url('features/index.html'));assert.equal(await page.locator('html').getAttribute('data-theme'),'contrast-dark');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
});

test('mobile navigation, theme handoff and explicit tool themes remain usable offline',async()=>{
 await page.setViewportSize({width:390,height:844});await page.goto(url('index.html')+'?theme=midnight');
 assert.equal(await page.locator('html').getAttribute('data-theme'),'midnight');await page.getByRole('button',{name:'Menu',exact:true}).click();
 assert.equal(await page.getByRole('button',{name:'Menu',exact:true}).getAttribute('aria-expanded'),'true');assert.equal(await page.getByRole('navigation',{name:'Main',exact:true}).isVisible(),true);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:join(reports,'mobile-navigation.png')});
 await page.keyboard.press('Escape');assert.equal(await page.getByRole('button',{name:'Menu',exact:true}).getAttribute('aria-expanded'),'false');
 await page.getByRole('link',{name:'Open the designer',exact:true}).first().click();await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');assert.equal(new URL(page.url()).searchParams.get('theme'),'midnight');assert.equal(await page.locator('body').getAttribute('data-sbn-ui-theme'),'midnight');
 await page.goto(url('features/appearance.html')+'?theme=warm');await page.getByRole('link',{name:'Dark designer',exact:true}).click();await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');assert.equal(await page.locator('body').getAttribute('data-sbn-ui-theme'),'dark');
 assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
});

test('the tools open in the website theme and language, and a theme chosen in a tool is kept for the website',async()=>{
 await page.goto(url('index.html'));
 await page.evaluate(()=>{localStorage.setItem('sbn.interface.v1',JSON.stringify({name:'warm',overrides:{}}));localStorage.setItem('sbn.language.v1','de');localStorage.removeItem('sbn.display.v1');});
 // A tool opened directly, with no ?theme=, still follows the website's saved theme.
 await page.goto(url('tools/viewer/index.html'));await page.waitForFunction(()=>document.body.dataset.sbnUiTheme||document.documentElement.dataset.sbnUiTheme);
 assert.equal(await page.evaluate(()=>document.body.dataset.sbnUiTheme||document.documentElement.dataset.sbnUiTheme),'warm');
 // A website link to a tool carries the saved language beside the theme.
 await page.goto(url('index.html'));
 const href=await page.evaluate(()=>{const link=document.querySelectorAll('a[href*="tools/index.html"]')[0];link.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));return link.href;});
 assert.equal(new URL(href).searchParams.get('lang'),'de');
});

test('no page runs off the side of a phone screen, in any language',async()=>{
 const locales=['en',...JSON.parse(readFileSync(join(root,'project/sbn/assets/languages/manifest.json'),'utf8')).languages.map(l=>l.locale)],wide=[];
 const paths=['index.html','adopt/index.html','status/index.html','status/releases.html','status/diagram-types.html','download/index.html','guide/learn/flowchart.html','gallery/index.html'];
 let next=0;
 await Promise.all(Array.from({length:3},async()=>{while(next<locales.length){const locale=locales[next++],context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage();
  for(const path of paths){await page.goto(url(path)+'?lang='+locale);await page.waitForFunction(l=>document.documentElement.lang===l,locale);await page.waitForTimeout(150);
   const width=await page.evaluate(()=>document.documentElement.scrollWidth);if(width>390)wide.push(`${locale} ${path} ${width}`);}
  await context.close();}}));
 assert.equal(locales.length,17);assert.deepEqual(wide,[]);
});
