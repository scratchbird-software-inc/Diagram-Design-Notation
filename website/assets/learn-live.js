/* The picture on a teaching page (guide/learn/). The page shows the still picture the build drew. The first time a reader changes the colour scheme, the
   style (regular or sketch) or the direction (landscape runs left to right, portrait runs top to bottom), the real SBN viewer from the modular download is
   loaded, the example is re-styled by assets/learn-restyle.js, and the picture is drawn again with the layout placing every item afresh. Nothing is pinned.
   The frame has a resize handle, and Smaller and Larger buttons for people who cannot drag. Without script the page keeps its still picture and no controls. */
(() => {
    'use strict';
    const live = document.querySelector('[data-learn-live]'), source = document.getElementById('learn-source');
    if (!live || !source || !window.SBN_LEARN_RESTYLE) return;
    const {restyleView} = window.SBN_LEARN_RESTYLE;
    const root = document.body.dataset.siteRoot || '', data = JSON.parse(source.textContent);
    const frame = live.querySelector('.learn-frame'), picture = frame.querySelector('img'), controls = live.querySelector('.learn-controls');
    const pick = name => live.querySelector('[data-learn="' + name + '"]'), status = pick('status');
    const still = {src: picture.getAttribute('src')};
    controls.hidden = false;

    const loadScript = src => new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src; script.onload = resolve; script.onerror = () => reject(Error('Unable to load ' + src));
        document.body.append(script);
    });
    // The real viewer, loaded once, drawing into a box that is off the screen and hidden from assistive technology.
    let engineStart;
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

    let revision = 0, token = 0, address = '';
    const draw = async (text) => {
        const e = await engine(), id = data.entry;
        await e.viewer.open({entry: id, files: [{id, text, revision: String(++revision), encoding: 'utf-8', writable: true}]});
        await e.handle.whenRendered();
        await e.viewer.navigate({kind: 'expand-view', target: {file: id, id: data.view}});
        const result = await e.viewer.capture({scope: {kind: 'view', target: {file: id, id: data.view}}, format: 'svg', extent: 'content', includePreview: false, partial: 'reject', stale: 'reject'});
        const errors = (e.handle.diagnostics?.() || []).filter(d => d.severity === 'error');
        if (!result.ok || errors.length) throw Error(errors.length ? errors[0].code + ': ' + errors[0].message : 'The viewer returned no picture.');
        return result.artifacts[0].blob.text();
    };
    const show = svg => {
        const blob = new Blob([svg], {type: 'image/svg+xml'}), url = URL.createObjectURL(blob);
        const box = /viewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/.exec(svg) ?? /width="([\d.]+)[^"]*"\s+height="([\d.]+)/.exec(svg);
        if (address.startsWith('blob:')) URL.revokeObjectURL(address);
        address = url; picture.src = url;
        // The frame takes the shape of the picture until the reader drags it to a shape of their own.
        if (box && !frame.dataset.sized) frame.style.aspectRatio = (+box[1]) + ' / ' + (+box[2]);
    };

    // The words come from the page (translated there), so this script holds none of its own.
    const message = name => live.querySelector(`[data-learn-msg="${name}"]`)?.textContent ?? '';
    const settings = () => ({theme: pick('theme').value, look: pick('look').value, direction: pick('direction')?.value ?? ''});
    const update = async () => {
        const mine = ++token, now = settings();
        if (!now.theme && !now.look && !now.direction) { picture.src = still.src; status.textContent = ''; return; }
        status.textContent = message('drawing');
        try {
            const text = restyleView(data.text, data.view, {theme: now.theme || undefined, look: now.look || undefined, direction: now.direction || undefined, dropBackground: !!now.theme});
            const svg = await draw(text);
            if (mine !== token) return;
            show(svg); status.textContent = '';
        } catch (error) {
            if (mine === token) status.textContent = message('error').replace('{message}', error.message);
        }
    };
    for (const name of ['theme', 'look', 'direction']) pick(name)?.addEventListener('change', update);

    // Size: the frame has its own resize handle (CSS). The buttons do the same for a keyboard or a touch screen.
    const resize = factor => {
        const width = Math.max(260, Math.min(frame.parentElement.clientWidth * 1.0, frame.clientWidth * factor));
        frame.dataset.sized = '1'; frame.style.width = width + 'px'; frame.style.height = Math.max(160, frame.clientHeight * factor) + 'px'; frame.style.aspectRatio = 'auto';
    };
    pick('smaller').addEventListener('click', () => resize(0.8));
    pick('larger').addEventListener('click', () => resize(1.25));
    pick('reset').addEventListener('click', () => {
        for (const name of ['theme', 'look', 'direction']) { const select = pick(name); if (select) select.value = ''; }
        frame.removeAttribute('style'); delete frame.dataset.sized; update();
    });
    frame.addEventListener('pointerup', () => { if (frame.style.width || frame.style.height) frame.dataset.sized = '1'; });
})();
