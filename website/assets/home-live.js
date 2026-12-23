/* The home page's two live parts. This small file runs at once; it does no drawing itself.
   1. The hero sheet: each shown line of the real kanban file becomes a text box. The first time a visitor focuses, clicks or taps the sheet,
      assets/home-live-edit.js (and the whole real file) load; that file loads the real viewer and redraws the picture from the edited file.
   2. "One model, many pictures": a row of tabs swaps between pictures the build already drew from the same file (gallery/views/).
      No viewer code is used. Without script the page keeps its three still pictures and its still hero. */
(() => {
    'use strict';
    const root = document.body.dataset.siteRoot || '';
    const say = (key, params = {}) => {
        const holder = document.querySelector('[data-home-say="' + key + '"]');
        return (holder ? holder.textContent : key).replace(/\{(\w+)\}/g, (whole, name) => name in params ? String(params[name]) : whole);
    };
    const listeners = [];
    const onLanguage = listener => {
        listeners.push(listener);
        if (window.DDN_APPLY_LANGUAGE && !window.DDN_APPLY_LANGUAGE.listeners) window.DDN_APPLY_LANGUAGE.listeners = listeners;
    };

    // ----- 1. The hero sheet --------------------------------------------------------------------------------------------------
    const sheet = document.querySelector('[data-home-live]');
    if (sheet) {
        const inputs = [];
        for (const row of sheet.querySelectorAll('.ln[data-line]')) {
            const text = row.lastChild, number = Number(row.dataset.line);
            const input = document.createElement('input');
            input.type = 'text'; input.className = 'ln-input'; input.value = input.defaultValue = text.textContent;
            input.spellcheck = false; input.autocomplete = 'off'; input.setAttribute('autocapitalize', 'off'); input.setAttribute('autocorrect', 'off');
            input.dataset.line = String(number);
            input.setAttribute('aria-label', say('web.home.live.line', {line: number}));
            // As wide as its text (and never narrower than the row), so a long line scrolls with the sheet instead of being cut off inside its box.
            const fit = () => { input.style.width = (input.value.length + 1) + 'ch'; };
            fit(); input.addEventListener('input', fit);
            text.replaceWith(input);
            inputs.push(input);
        }
        onLanguage(() => { for (const input of inputs) input.setAttribute('aria-label', say('web.home.live.line', {line: input.dataset.line})); });
        sheet.querySelector('.live-tools').removeAttribute('data-pending');
        sheet.classList.add('live');
        let started = false;
        const host = {sheet, inputs, say, root, onLanguage};
        const start = () => {
            if (started) return;
            started = true;
            const status = sheet.querySelector('.live-status');
            status.textContent = say('web.home.live.loading');
            sheet.setAttribute('aria-busy', 'true');
            const load = file => new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = root + file; script.onload = resolve; script.onerror = () => reject(Error('Unable to load ' + file));
                document.body.append(script);
            });
            Promise.all([load('assets/home-live-file.js'), load('assets/home-live-edit.js')]).then(() => window.DDN_HOME_LIVE_EDIT(host)).catch(error => {
                started = false; // a later focus may try again
                sheet.removeAttribute('aria-busy');
                status.textContent = say('web.home.live.failed');
                host.error = error;
            });
        };
        // The first focus, click or tap anywhere on the sheet's lines starts the load.
        for (const type of ['focusin', 'pointerdown', 'input']) sheet.querySelector('.sheet-source').addEventListener(type, start, {passive: true});
        host.start = start;
        sheet.home = host;
    }

    // ----- 2. One model, many pictures ----------------------------------------------------------------------------------------
    const views = document.querySelector('[data-home-views]');
    if (views) {
        for (const element of document.querySelectorAll('[data-home-static]')) element.hidden = true;
        for (const element of document.querySelectorAll('[data-home-live-only]')) element.hidden = false;
        views.hidden = false;
        const tabs = [...views.querySelectorAll('[role="tab"]')], panel = views.querySelector('[role="tabpanel"]'), frame = views.querySelector('.view-frame');
        const images = [...frame.querySelectorAll('img')], caption = views.querySelector('.view-caption'), line = views.querySelector('.view-line code'), status = views.querySelector('.view-status');
        const count = Number(caption.dataset.count), pattern = views.querySelector('[role="tablist"]').dataset.picture;
        // What a tab needs besides its view, profile and title is worked out here (the page markup stays small): its number, its short
        // name, the picture the build drew for it and the line of the file that asks for it.
        tabs.forEach((tab, index) => {
            tab.id = 'view-tab-' + tab.dataset.view; tab.title = tab.dataset.title; tab.setAttribute('aria-controls', panel.id);
            tab.dataset.number = String(index + 1); tab.dataset.name = tab.dataset.title.replace(/^\d+ \/ /, '');
            tab.dataset.src = pattern.replace('{id}', tab.dataset.view); tab.dataset.declaration = 'view "' + tab.dataset.view + '" as "' + tab.dataset.profile + '"';
        });
        let current = tabs.find(tab => tab.getAttribute('aria-selected') === 'true'), front = 0, token = 0;
        const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const label = tab => say('web.home.views.caption', {number: tab.dataset.number, count, title: tab.dataset.name});
        const describe = tab => { caption.textContent = label(tab); line.textContent = tab.dataset.declaration; };
        describe(current);
        onLanguage(() => describe(current));
        const select = tab => {
            if (tab === current) return;
            const mine = ++token, from = images[front], to = images[1 - front];
            for (const other of tabs) { const on = other === tab; other.setAttribute('aria-selected', String(on)); other.tabIndex = on ? 0 : -1; }
            panel.setAttribute('aria-labelledby', tab.id);
            current = tab;
            describe(tab);
            status.textContent = '';
            to.alt = tab.dataset.title + ', ' + tab.dataset.profile;
            to.removeAttribute('aria-hidden');
            to.onerror = () => { if (mine === token) status.textContent = say('web.home.views.failed'); };
            let shown = false;
            to.onload = () => {
                if (mine !== token || shown) return;
                shown = true;
                if (reduced()) frame.classList.add('instant'); else frame.classList.remove('instant');
                to.classList.add('on'); from.classList.remove('on'); from.setAttribute('aria-hidden', 'true'); from.alt = '';
                front = 1 - front;
            };
            to.src = root + tab.dataset.src;
            if (to.complete && to.naturalWidth) to.onload();
        };
        for (const tab of tabs) tab.addEventListener('click', () => select(tab));
        views.querySelector('[role="tablist"]').addEventListener('keydown', event => {
            const here = tabs.indexOf(document.activeElement);
            if (here < 0) return;
            const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[event.key];
            const target = step ? tabs[(here + step + tabs.length) % tabs.length] : event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1) : undefined;
            if (!target) return;
            event.preventDefault();
            // Arrow keys only move between the tabs (the focus stays on the one that is in use); Enter or Space shows the one that has focus.
            for (const tab of tabs) tab.tabIndex = tab === target ? 0 : -1;
            target.focus();
            target.scrollIntoView?.({block: 'nearest', inline: 'nearest'});
        });
    }
})();
