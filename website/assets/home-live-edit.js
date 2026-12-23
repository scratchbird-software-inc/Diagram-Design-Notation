/* The editor behind the home page's hero sheet. It is loaded only when a visitor first focuses, clicks or taps the sheet (see home-live.js),
   together with assets/home-live-file.js, the whole real file. Nothing here draws: it asks the real DDN verifier whether the edited file is
   valid and, if it is, asks the real DDN viewer to draw it again. Both come from the modular download (download/modular/), loaded now, not before.
   Nothing is saved or sent anywhere: the edits exist only in this page. */
window.DDN_HOME_LIVE_EDIT = host => {
    'use strict';
    const {sheet, inputs, say, root} = host, file = window.DDN_HOME_LIVE_FILE, original = file.text.split('\n');
    const figure = sheet.querySelector('.pinned'), picture = figure.querySelector('img');
    const status = sheet.querySelector('.live-status'), problem = sheet.querySelector('.live-problem');
    const first = {src: picture.getAttribute('src'), alt: picture.getAttribute('alt'), key: picture.getAttribute('data-ddn-i18n-alt')};
    let token = 0, timer = 0, blob = '', ready = false, inflight = false;

    // The night look the home page picture has: the view gets theme "night" and its fixed background is dropped, exactly as the build does for the
    // gallery (tooling/website/gallery-looks.mjs, the night look). A test compares this with that file's own output.
    const nightLook = (text, viewId) => {
        const lines = text.split('\n'), out = [], header = /^view\s+(?:"([^"]+)"|(\S+))\s+as\s/, escaped = viewId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        let done = false;
        for (let i = 0; i < lines.length;) {
            const line = lines[i], named = header.exec(line);
            if (done || !named) { out.push(line); i++; continue; }
            let end = i + 1;
            while (end < lines.length && (lines[end] === '' || /^\s/.test(lines[end]))) end++;
            const block = lines.slice(i + 1, end);
            if ((named[1] ?? named[2]) !== viewId && !block.some(row => new RegExp('^        id "' + escaped + '"$').test(row))) { out.push(line); i++; continue; }
            out.push(line); i = end;
            const style = ['        style', '            theme "night"'];
            let injected = false;
            const hasStyle = block.some(row => /^        style$/.test(row));
            if (!block.some(row => /^    with$/.test(row))) { out.push('    with', ...style); injected = true; }
            for (let k = 0; k < block.length;) {
                const row = block[k];
                if (/^        background$/.test(row)) { k++; while (k < block.length && /^            /.test(block[k])) k++; continue; }
                if (/^        style$/.test(row)) {
                    out.push(row, ...style.slice(1)); k++; injected = true;
                    while (k < block.length && /^            /.test(block[k])) { if (!/^            (theme) /.test(block[k])) out.push(block[k]); k++; }
                    continue;
                }
                out.push(row); k++;
                if (!injected && !hasStyle && /^    with$/.test(row)) { out.push(...style); injected = true; }
            }
            if (!injected) throw Error('The view ' + viewId + ' has no with block to restyle');
            done = true;
        }
        if (!done) throw Error('The view ' + viewId + ' was not found in the file');
        return out.join('\n');
    };
    window.DDN_HOME_LIVE_NIGHT = nightLook;

    const loadScript = src => new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src; script.onload = resolve; script.onerror = () => reject(Error('Unable to load ' + src));
        document.body.append(script);
    });
    // The real viewer, loaded once, drawing into a box that is off the screen and hidden from assistive technology.
    let engineStart;
    const engine = () => engineStart ??= (async () => {
        await loadScript(root + 'download/modular/ddn-loader.js');
        const DDN = await window.DDN_LOADER.loadEntry('api:viewer');
        // The page's own Inter font measures the text, as it did when the build drew the gallery.
        await document.fonts?.load('400 14px Inter');
        const runtime = DDN.createRuntime(DDN.createBrowserRuntimeOptions());
        const target = document.createElement('div');
        target.setAttribute('aria-hidden', 'true'); target.inert = true;
        target.style.cssText = 'position:fixed;left:-10000px;top:0;width:1600px;height:1000px;overflow:hidden';
        document.body.append(target);
        const viewer = DDN.createViewer(target, {runtime});
        const e = {DDN, runtime, viewer, handle: DDN.getViewerHandle(viewer)};
        // Warm up with the original file, so that the diagram type's rules and drawing code are loaded now and the first edit is quick.
        // The result is not used.
        await DDN.verifyText(file.text, {level: 'semantic'});
        await draw(e, file.text);
        return e;
    })().catch(error => { engineStart = undefined; throw error; });

    let revision = 0;
    const draw = async (e, text) => {
        const id = file.entry, source = nightLook(text, file.view);
        await e.viewer.open({entry: id, files: [{id, text: source, revision: String(++revision), encoding: 'utf-8', writable: true}]});
        await e.handle.whenRendered();
        await e.viewer.navigate({kind: 'expand-view', target: {file: id, id: file.view}});
        const result = await e.viewer.capture({scope: {kind: 'view', target: {file: id, id: file.view}}, format: 'svg', extent: 'content', includePreview: false, partial: 'reject', stale: 'reject'});
        const errors = (e.handle.diagnostics?.() || []).filter(d => d.severity === 'error');
        if (!result.ok || errors.length) throw Object.assign(Error(errors.length ? errors[0].code + ': ' + errors[0].message : 'The viewer returned no picture.'), {drawing: true});
        return result.artifacts[0].blob.text();
    };

    const lineOf = (text, offset) => text.slice(0, offset).split('\n').length;
    const current = () => { const lines = original.slice(); for (const input of inputs) lines[Number(input.dataset.line) - 1] = input.value; return lines.join('\n'); };
    const changed = () => inputs.some(input => input.value !== input.defaultValue);
    const clearProblem = () => {
        problem.hidden = true;
        for (const input of inputs) { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); input.closest('.ln').classList.remove('bad'); }
    };
    const showProblem = (line, detail, drawing) => {
        const input = inputs.find(item => Number(item.dataset.line) === line);
        problem.hidden = false;
        problem.querySelector('.live-problem-lead').textContent = drawing ? say('web.home.live.draw') : say(input ? 'web.home.live.problem' : 'web.home.live.problem.hidden', {line});
        problem.querySelector('code').textContent = detail;
        problem.querySelector('.live-problem-kept').textContent = say('web.home.live.kept');
        problem.querySelector('.live-problem-text').id ||= 'live-problem-text';
        if (input) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'live-problem-text'); input.closest('.ln').classList.add('bad'); }
        figure.classList.add('stale');
        status.textContent = '';
    };
    const restore = () => {
        if (blob) { URL.revokeObjectURL(blob); blob = ''; }
        picture.setAttribute('src', first.src); picture.setAttribute('alt', first.alt);
        if (first.key) picture.setAttribute('data-ddn-i18n-alt', first.key);
        figure.classList.remove('stale');
    };
    const show = async svg => {
        const next = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}));
        const probe = new Image(); probe.src = next;
        try { await probe.decode(); } catch { /* the picture element reports a broken image below */ }
        const old = blob; blob = next;
        picture.removeAttribute('data-ddn-i18n-alt'); // the first description no longer fits the picture
        const title = /<title[^>]*>([^<]*)<\/title>/.exec(svg)?.[1], more = /<desc[^>]*>([^<]*)<\/desc>/.exec(svg)?.[1];
        picture.setAttribute('alt', [title, more].filter(Boolean).join('. ').slice(0, 700));
        picture.setAttribute('src', next);
        if (old) URL.revokeObjectURL(old);
        figure.classList.remove('stale');
    };

    const redraw = async () => {
        const mine = ++token, text = current(), edited = changed();
        for (const input of inputs) input.closest('.ln').classList.toggle('changed', input.value !== input.defaultValue);
        sheet.classList.toggle('edited', edited);
        if (!edited) { clearProblem(); restore(); status.textContent = ''; return; }
        sheet.setAttribute('aria-busy', 'true');
        inflight = true;
        status.textContent = ready ? say('web.home.live.drawing') : say('web.home.live.loading');
        try {
            const e = await engine();
            if (mine !== token) return;
            const report = await e.DDN.verifyText(text, {level: 'semantic'});
            if (mine !== token) return;
            const errors = report.diagnostics.filter(d => d.severity === 'error'), found = errors[0] ?? (report.outcome === 'valid' ? undefined : report.diagnostics[0]);
            if (report.outcome !== 'valid' || errors.length) {
                clearProblem();
                const where = found?.source?.start;
                showProblem(where === undefined ? 0 : lineOf(text, where), found ? found.code + ': ' + found.message : report.outcome, false);
                return;
            }
            const svg = await draw(e, text);
            if (mine !== token) return;
            clearProblem();
            await show(svg);
            if (mine !== token) return;
            status.textContent = say('web.home.live.drawn') + ' ' + say('web.home.live.pins');
        } catch (error) {
            if (mine !== token) return;
            clearProblem();
            if (error.drawing) showProblem(0, error.message, true);
            else { status.textContent = say('web.home.live.failed'); figure.classList.add('stale'); host.error = error; }
        } finally {
            if (mine === token) { inflight = false; sheet.removeAttribute('aria-busy'); }
        }
    };

    // The viewer starts loading now, on the visitor's first touch of the sheet, so that the first edit does not wait for it.
    engine().then(() => {
        ready = true; sheet.dataset.ready = 'true';
        if (!inflight) { sheet.removeAttribute('aria-busy'); if (status.textContent === say('web.home.live.loading')) status.textContent = ''; }
        else if (status.textContent === say('web.home.live.loading')) status.textContent = say('web.home.live.drawing');
    }).catch(error => { host.error = error; inflight = false; sheet.removeAttribute('aria-busy'); status.textContent = say('web.home.live.failed'); });
    sheet.querySelector('.sheet-source').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(redraw, 250); });
    sheet.querySelector('.live-reset').addEventListener('click', () => {
        clearTimeout(timer); token++;
        for (const input of inputs) { input.value = input.defaultValue; input.closest('.ln').classList.remove('changed'); }
        clearProblem(); restore(); sheet.classList.remove('edited');
        status.textContent = say('web.home.live.restored');
    });
    // A visitor who focused the sheet and typed before the viewer arrived is drawn as soon as the viewer is ready.
    if (changed()) redraw();
};
