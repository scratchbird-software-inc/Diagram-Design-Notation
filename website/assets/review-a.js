/* Website review trial (agent A). Small, local, no network. Three widgets, all of which only switch between pictures and texts the build
   already wrote into the page:
   1. [data-switch]  rows of buttons choose a state; the state's picture, source lines, note and link replace the shown ones.
   2. [data-lab]     a sheet of notes: choose a sheet, click a note on it, read the lines that make that note.
   3. [data-convert] choose a format and an example; the original text and the SBN it becomes are shown side by side.
   Without script the first state of each widget stays on the page and the controls stay hidden. */
(() => {
    'use strict';
    const root = document.body.dataset.siteRoot || '';

    const apply = (box, state) => {
        for (const [key, value] of Object.entries(state)) {
            for (const node of box.querySelectorAll('[data-out="' + key + '"]')) {
                if (node.tagName === 'IMG') {
                    node.src = root + value;
                    if (state.alt) node.alt = state.alt;
                } else if (node.tagName === 'A') node.href = value;
                else node.textContent = value;
            }
        }
    };
    const press = (row, button) => {
        for (const other of row.querySelectorAll('button[data-value]')) other.setAttribute('aria-pressed', String(other === button));
    };

    for (const box of document.querySelectorAll('[data-switch]')) {
        const holder = box.querySelector(':scope script[data-states]');
        if (!holder) continue;
        const states = JSON.parse(holder.textContent);
        const rows = [...box.querySelectorAll(':scope > .pg-row')];
        for (const row of rows) row.hidden = false;
        const current = () => rows.map(row => row.querySelector('button[aria-pressed=true]')?.dataset.value).join('_');
        for (const row of rows) {
            row.addEventListener('click', event => {
                const button = event.target.closest('button[data-value]');
                if (!button) return;
                press(row, button);
                const state = states[current()];
                if (state) apply(box, state);
            });
        }
    }

    for (const box of document.querySelectorAll('[data-lab]')) {
        const sheets = JSON.parse(box.querySelector('script[data-states]').textContent);
        const row = box.querySelector(':scope > .pg-row');
        const frame = box.querySelector('[data-out="frame"]');
        const img = frame.querySelector('img');
        const hint = box.querySelector('[data-out="hint"]');
        let sheetId = row ? row.querySelector('button[aria-pressed=true]').dataset.value : Object.keys(sheets)[0];
        const choose = (sheet, index) => {
            const item = sheet.items[index];
            for (const [i, spot] of [...frame.querySelectorAll('.pg-hot')].entries()) spot.setAttribute('aria-pressed', String(i === index));
            apply(box, {title: item.title, code: item.code, open: sheet.open, file: sheet.file});
            if (hint) hint.textContent = 'Selected: ' + item.title + '.';
        };
        const show = id => {
            const sheet = sheets[id];
            sheetId = id;
            img.src = root + sheet.img;
            img.alt = sheet.alt;
            img.width = Math.round(sheet.vb[2]);
            img.height = Math.round(sheet.vb[3]);
            for (const old of frame.querySelectorAll('.pg-hot')) old.remove();
            const [vx, vy, vw, vh] = sheet.vb;
            sheet.items.forEach((item, index) => {
                const [x, y, w, h] = item.rect;
                const spot = document.createElement('button');
                spot.type = 'button';
                spot.className = 'pg-hot';
                spot.setAttribute('aria-label', item.title + ': show its source');
                spot.setAttribute('aria-pressed', 'false');
                spot.style.left = ((x - vx) / vw * 100) + '%';
                spot.style.top = ((y - vy) / vh * 100) + '%';
                spot.style.width = (w / vw * 100) + '%';
                spot.style.height = (h / vh * 100) + '%';
                spot.addEventListener('click', () => choose(sheet, index));
                frame.append(spot);
            });
            choose(sheet, 0);
        };
        if (row) {
            row.hidden = false;
            row.addEventListener('click', event => {
                const button = event.target.closest('button[data-value]');
                if (!button) return;
                press(row, button);
                show(button.dataset.value);
            });
        }
        show(sheetId);
    }

    for (const box of document.querySelectorAll('[data-convert]')) {
        const data = JSON.parse(box.querySelector('script[data-conv-data]').textContent);
        const controls = box.querySelector('.pg-conv-controls');
        const formatSelect = box.querySelector('[data-conv-format]');
        const exampleSelect = box.querySelector('[data-conv-example]');
        const original = box.querySelector('[data-conv-original]');
        const sbn = box.querySelector('[data-conv-sbn]');
        const guide = box.querySelector('[data-conv-guide]');
        const fillExamples = () => {
            const format = data.find(f => f.id === formatSelect.value);
            exampleSelect.replaceChildren(...format.examples.map((example, index) => {
                const option = document.createElement('option');
                option.value = String(index);
                option.textContent = example.title;
                return option;
            }));
            guide.href = '../guide/' + format.guide;
            showExample();
        };
        const showExample = () => {
            const format = data.find(f => f.id === formatSelect.value);
            const example = format.examples[Number(exampleSelect.value) || 0];
            original.textContent = example.original;
            sbn.textContent = example.sbnd;
        };
        controls.hidden = false;
        formatSelect.addEventListener('change', fillExamples);
        exampleSelect.addEventListener('change', showExample);
        fillExamples();
    }
})();
