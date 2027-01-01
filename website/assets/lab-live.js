/* The Look laboratory (home page, features/appearance, SBN in action). The two rows of buttons choose one of 18 pictures the build drew. The two extra
   choices, the direction (landscape runs left to right, portrait runs top to bottom) and removing the top and bottom lines, need a picture that was not
   drawn ahead, so the real viewer draws the same five boxes again from the looks file with the view edited by assets/learn-restyle.js. The viewer and the
   file load the first time a choice is made. With the extra choices left alone the build's picture is shown, and without script they stay hidden. */
(() => {
    'use strict';
    if (!window.SBN_LEARN_RESTYLE || !window.SBN_LIVE_DRAW) return;
    const {restyleView} = window.SBN_LEARN_RESTYLE;
    const root = document.body.dataset.siteRoot || '';
    const whenFile = () => window.SBN_LAB_FILE ? Promise.resolve(window.SBN_LAB_FILE) : window.SBN_LIVE_DRAW.loadScript(root + 'assets/lab-file.js').then(() => window.SBN_LAB_FILE);

    for (const lab of document.querySelectorAll('.pg-lab')) {
        const extra = lab.querySelector('[data-lab-extra]'), box = lab.querySelector('[data-switch]'), holder = box?.querySelector(':scope script[data-states]');
        if (!extra || !holder) continue;
        const states = JSON.parse(holder.textContent), rows = [...box.querySelectorAll(':scope > .pg-row')];
        const direction = extra.querySelector('[data-labx="direction"]'), lines = extra.querySelector('[data-labx="lines"]'), status = extra.querySelector('[data-labx="status"]');
        const picture = lab.querySelector('[data-out="img"]'), code = lab.querySelector('[data-out="code"]'), note = lab.querySelector('[data-out="note"]');
        const message = name => extra.querySelector('[data-lab-msg="' + name + '"]')?.textContent ?? '';
        const current = () => rows.map(row => row.querySelector('button[aria-pressed=true]')?.dataset.value).join('_');
        const wanted = () => ({direction: direction.value, hideLines: lines.checked});
        extra.hidden = false;
        // The size the build gave the first picture; the pictures of the 18 states are drawn to the same box.
        const first = picture.width && picture.height ? [picture.width, picture.height] : undefined;
        let token = 0, address = '';

        const show = (svg, state, {direction: way, hideLines}) => {
            const url = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}));
            const box = /viewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/.exec(svg);
            if (address) URL.revokeObjectURL(address);
            address = url; picture.src = url; picture.alt = state.alt;
            if (box) { picture.width = Math.round(+box[1]); picture.height = Math.round(+box[2]); }
            // The lines that set the picture: the style lines of the view, and the two settings this page added.
            const added = [];
            if (way) added.push('        layout', '            direction "' + way + '"');
            if (hideLines) added.push('        chrome', '            banner false', '            footer false');
            code.textContent = state.code + (added.length ? '\n' + added.join('\n') : '');
        };
        const update = async () => {
            const mine = ++token, state = states[current()], choice = wanted();
            if (!state) return;
            // Nothing extra asked for: the picture the build drew, exactly as the buttons alone give it.
            if (!choice.direction && !choice.hideLines) {
                if (address) { URL.revokeObjectURL(address); address = ''; }
                picture.src = root + state.img; picture.alt = state.alt; code.textContent = state.code; status.textContent = '';
                if (first) { picture.width = first[0]; picture.height = first[1]; }
                return;
            }
            status.textContent = message('drawing');
            try {
                const file = await whenFile(), view = current();
                const svg = await window.SBN_LIVE_DRAW.draw(file.entry, view, restyleView(file.text, view, choice));
                if (mine !== token) return;
                show(svg, state, choice); status.textContent = '';
            } catch (error) {
                if (mine === token) status.textContent = message('error').replace('{message}', error.message);
            }
        };
        direction.addEventListener('change', update);
        lines.addEventListener('change', update);
        // The buttons of review-a.js put the build's picture in first; this runs after it and draws over it when an extra choice is on.
        box.addEventListener('click', event => { if (event.target.closest('.pg-row button[data-value]')) update(); });
    }
})();
