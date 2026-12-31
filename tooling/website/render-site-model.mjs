#!/usr/bin/env node
// Draw SBN files with the real viewer and write one SVG next to each. Usage (from the repository root, with the website served):
//   node tooling/website/render-site-model.mjs <baseUrl> <file.sbnd>:<view id> [<file.sbnd>:<view id> ...]
// Used for website/examples/site/. Not part of the build; run it again after changing a source and commit the SVG.
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium} = await import(pathToFileURL(join(process.cwd(), '.work/tools/browser/node_modules/playwright/index.mjs')));
const [base, ...jobs] = process.argv.slice(2);
const browser = await chromium.launch(), page = await (await browser.newContext({viewport: {width: 1600, height: 1000}})).newPage();
await page.goto(base + '/tools/index.html');
await page.waitForFunction(() => !!window.SBN);
await page.evaluate(async () => {
  const resources = await window.SBN_LOAD_FONTS();
  await Promise.all(resources.map(async r => document.fonts.add(await new FontFace(r.family, 'url(' + JSON.stringify(r.dataURL) + ')', {weight: r.weight, style: r.style ?? 'normal'}).load())));
  await document.fonts.ready;
  const target = document.createElement('main'); target.style.cssText = 'position:fixed;inset:0;background:white;z-index:1000'; document.body.append(target);
  const runtime = SBN.createRuntime(SBN.createBrowserRuntimeOptions()), viewer = SBN.createViewer(target, {runtime});
  window.site = {runtime, viewer, handle: SBN.getViewerHandle(viewer)};
});
for (const job of jobs) {
  const [file, id] = job.split(':');
  const text = readFileSync(file, 'utf8');
  const result = await page.evaluate(async ({entry, text, id}) => {
    const f = window.site;
    try {
      await f.viewer.open({entry, files: [{id: entry, text, revision: '1', encoding: 'utf-8', writable: true}]});
      await f.handle.whenRendered();
      await f.viewer.navigate({kind: 'expand-view', target: {file: entry, id}});
      const r = await f.viewer.capture({scope: {kind: 'view', target: {file: entry, id}}, format: 'svg', extent: 'content', includePreview: false, partial: 'reject', stale: 'reject'});
      if (!r.ok) return {ok: false, error: JSON.stringify(r).slice(0, 400)};
      return {ok: true, svg: await r.artifacts[0].blob.text(), errors: (f.handle.diagnostics() || []).filter(d => d.severity === 'error').map(d => d.code + ' ' + d.message)};
    } catch (e) { return {ok: false, error: e.message}; }
  }, {entry: 'main.sbnd', text, id});
  if (!result.ok) { console.error(file, 'FAILED', result.error); process.exitCode = 1; continue; }
  writeFileSync(file.replace(/\.sbnd$/, '.svg'), result.svg);
  console.log(file, 'ok', result.svg.length, 'bytes', result.errors.length ? 'diagnostics: ' + result.errors.join('; ') : '');
}
await browser.close();
