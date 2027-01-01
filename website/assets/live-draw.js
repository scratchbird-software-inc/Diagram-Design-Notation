/* Draws SBN text with the real viewer from the modular download, for the pages that let a reader change a picture (the teaching pages in guide/learn/
   and the Look laboratory). The viewer is loaded once, on the first picture asked for, and draws into a box that is off the screen and hidden from
   assistive technology. draw(entry, view, text) returns the picture as SVG text, or throws with the first error the viewer reported. */
(() => {
    'use strict';
    const root = document.body.dataset.siteRoot || '';
    const loadScript = src => new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src; script.onload = resolve; script.onerror = () => reject(Error('Unable to load ' + src));
        document.body.append(script);
    });
    let engineStart, revision = 0;
    const engine = () => engineStart ??= (async () => {
        await loadScript(root + 'download/modular/sbn-loader.js');
        const SBN = await window.SBN_LOADER.loadEntry('api:viewer');
        await document.fonts?.load('400 14px Inter');
        const runtime = SBN.createRuntime(SBN.createBrowserRuntimeOptions());
        const target = document.createElement('div');
        target.setAttribute('aria-hidden', 'true'); target.inert = true;
        target.style.cssText = 'position:fixed;left:-10000px;top:0;width:1600px;height:1000px;overflow:hidden';
        document.body.append(target);
        const viewer = SBN.createViewer(target, {runtime});
        return {SBN, viewer, handle: SBN.getViewerHandle(viewer)};
    })().catch(error => { engineStart = undefined; throw error; });
    const draw = async (id, view, text) => {
        const e = await engine();
        await e.viewer.open({entry: id, files: [{id, text, revision: String(++revision), encoding: 'utf-8', writable: true}]});
        await e.handle.whenRendered();
        await e.viewer.navigate({kind: 'expand-view', target: {file: id, id: view}});
        const result = await e.viewer.capture({scope: {kind: 'view', target: {file: id, id: view}}, format: 'svg', extent: 'content', includePreview: false, partial: 'reject', stale: 'reject'});
        const errors = (e.handle.diagnostics?.() || []).filter(d => d.severity === 'error');
        if (!result.ok || errors.length) throw Error(errors.length ? errors[0].code + ': ' + errors[0].message : 'The viewer returned no picture.');
        return result.artifacts[0].blob.text();
    };
    window.SBN_LIVE_DRAW = {draw, loadScript};
})();
