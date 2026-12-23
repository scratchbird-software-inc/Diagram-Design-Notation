/* Converted examples are supplied by catalogue.js; this page never fetches files. */
(() => {
    'use strict';
    const root = document.body.dataset.siteRoot || '../';
    const catalogue = window.DDN_WEBSITE_CATALOGUE;
    const host = document.querySelector('#gallery-results');
    const search = document.querySelector('#gallery-search');
    const family = document.querySelector('#gallery-family');
    const count = document.querySelector('#gallery-count');
    const status = document.querySelector('#gallery-status');
    const buttons = [...document.querySelectorAll('[data-gallery-tab]')];
    const slug = value => String(value).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
    const element = (tag, text, className) => {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        if (className) node.className = className;
        return node;
    };
    const lookNames = { standard: 'Standard', night: 'Night', sketch: 'Sketch', forest: 'Forest' };
    const lookSvg = (item, look) => look === 'standard' ? item.svg : item.svg.replace(/\.svg$/, `--${look}.svg`);
    // Text that has a translation key (page text the language pack can replace): the card's name and summary, the groups and the looks.
    const tr = (node, key) => { node.dataset.ddnI18n = key; return node; };
    const tool = (entry, view, mode) => `${root}tools/index.html?${new URLSearchParams({ example: entry, view: view || '', mode })}`;
    if (!catalogue) {
        status.textContent = 'The converted example catalogue has not been loaded. Rebuild the review website to install its catalogue and previews.';
        return;
    }
    const profiles = Array.isArray(catalogue.profiles) ? catalogue.profiles : Object.entries(catalogue.profiles || {}).map(([id, value]) => ({ id, ...value }));
    const sheets = Array.isArray(catalogue.sheets) ? catalogue.sheets : Object.entries(catalogue.sheets || {}).map(([id, value]) => ({ id, ...value }));
    const corpus = catalogue.corpus || [];
    const audiences = Array.isArray(catalogue.audiences) ? catalogue.audiences : [];
    let tab = audiences.length ? 'audience' : 'profiles';
    let page = 0;
    // Wide pictures get wide tiles: a picture at least WIDE_RATIO times wider than it is tall spans two columns, and at least
    // BANNER_RATIO spans three (never more columns than fit: two on a tablet, one on a phone). Change the numbers here.
    const WIDE_RATIO = 2.4, BANNER_RATIO = 3.4, MAX_COLUMNS = 3, MIN_TILE = 280, COLUMN_GAP = 16, ROW_UNIT = 8, TILE_MARGIN = 16;
    const ratios = window.DDN_GALLERY_RATIOS || {};
    const columnsFor = width => Math.max(1, Math.min(MAX_COLUMNS, Math.floor((width + COLUMN_GAP) / (MIN_TILE + COLUMN_GAP))));
    const spanFor = (ratio, columns) => Math.min(columns, ratio >= BANNER_RATIO ? 3 : ratio >= WIDE_RATIO ? 2 : 1);
    const fitted = new Set();
    let fitQueued = false;
    function fitGrid(grid) {
        const columns = columnsFor(grid.clientWidth);
        grid.style.setProperty('--cols', String(columns));
        grid.classList.add('fitted');
        const cards = [...grid.children];
        for (const card of cards) card.style.gridColumn = 'span ' + spanFor(card.dataset.ratio ? Number(card.dataset.ratio) : 0, columns);
        const heights = cards.map(card => card.getBoundingClientRect().height);
        cards.forEach((card, index) => { card.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil((heights[index] + TILE_MARGIN) / ROW_UNIT)); });
    }
    function fitAll() {
        fitQueued = false;
        for (const grid of fitted) { if (!grid.isConnected) { fitted.delete(grid); continue; } fitGrid(grid); }
    }
    function queueFit() { if (!fitQueued) { fitQueued = true; requestAnimationFrame(fitAll); } }
    const watcher = typeof ResizeObserver === 'function' ? new ResizeObserver(queueFit) : undefined;
    /** Take a grid of cards under the fitting rules and keep it fitted as widths, pictures and texts change. */
    function fit(grid) {
        fitted.add(grid);
        watcher?.observe(grid);
        grid.addEventListener('load', event => {
            const img = event.target;
            const card = img.closest('.gallery-card');
            if (card && !card.dataset.ratio && img.naturalWidth) { card.dataset.ratio = String(img.naturalWidth / img.naturalHeight); }
            queueFit();
        }, true);
        for (const card of grid.children) watcher?.observe(card);
        fitGrid(grid);
    }
    window.addEventListener('resize', queueFit);
    document.fonts?.ready.then(queueFit);
    const pageSize = 36;
    const families = [...new Set(profiles.map(item => item.id.split(/[.@]/)[0]))].sort();
    for (const id of families) {
        const option = element('option', id);
        option.value = id;
        family.append(option);
    }
    const all = {
        profiles: profiles.map(item => ({ ...item, key: `profile-${slug(item.id)}`, profile: item.id })),
        sheets: sheets.flatMap(sheet => (sheet.items || sheet.views || []).map(item => ({ ...item, entry: item.entry || sheet.entry || sheet.source, view: item.view || item.id, key: `sheet-${slug(sheet.id)}-${slug(item.view || item.id)}`, group: sheet.title, profile: item.profile || '' }))),
        corpus: corpus.map(item => ({ ...item, key: `corpus-${slug(item.id || item.entry)}`, view: item.view || item.views?.[0]?.id, profile: item.profile || item.views?.[0]?.profile || '', description: item.description || `${item.views?.length || 1} view${item.views?.length === 1 ? '' : 's'} from this converted example.` })),
    };
    document.querySelector('#profile-total').textContent = String(profiles.length);
    document.querySelector('#sheet-total').textContent = String(sheets.length);
    const audienceTotal = document.querySelector('#audience-total');
    if (audienceTotal) audienceTotal.textContent = String(audiences.length);
    document.querySelector('#corpus-total').textContent = String(corpus.length);
    status.textContent = 'Previews and source use the new DDN implementation. Open a view to inspect it, edit a copy, or run verification.';
    function card(item) {
        const figure = element('figure', undefined, 'gallery-card');
        figure.id = item.key;
        const picture = element('a', undefined, 'gallery-image');
        picture.href = tool(item.entry, item.view, 'view');
        picture.setAttribute('aria-label', `Open ${item.title || item.id} in the viewer`);
        if (item.svg) {
            const img = document.createElement('img');
            img.src = root + item.svg;
            img.alt = item.title || item.id;
            img.loading = 'lazy';
            if (ratios[item.svg]) { figure.dataset.ratio = String(ratios[item.svg]); img.style.aspectRatio = String(ratios[item.svg]); }
            picture.append(img);
        } else picture.append(element('span', 'Open live preview', 'muted'));
        let switcher = null;
        if (item.third && item.svg) {
            const img = picture.querySelector('img');
            switcher = element('div', undefined, 'look-switch');
            switcher.setAttribute('role', 'group');
            switcher.setAttribute('aria-label', `Three looks of ${item.name || item.title}: the same data drawn three ways`);
            for (const look of ['standard', 'night', item.third]) {
                const button = tr(element('button', lookNames[look]), `gallery.look.${look}`);
                button.type = 'button';
                button.setAttribute('aria-pressed', String(look === 'standard'));
                button.addEventListener('click', () => {
                    img.src = root + lookSvg(item, look);
                    for (const other of switcher.children) other.setAttribute('aria-pressed', String(other === button));
                });
                switcher.append(button);
            }
        }
        const caption = element('figcaption');
        const heading = element('h3', item.name || item.title || item.id || item.entry), summary = (item.summary || item.description) && element('p', item.summary || item.description, 'description');
        if (item.audience) { tr(heading, `gallery.${item.profile}.name`); if (summary) tr(summary, `gallery.${item.profile}.summary`); }
        caption.append(heading);
        if (summary) caption.append(summary);
        caption.append(element('span', item.profile || item.group || 'DDN example', 'profile-id'));
        if (item.views?.length > 1) {
            const label = element('label', 'View ');
            label.className = 'count';
            const select = document.createElement('select');
            select.setAttribute('aria-label', `Choose a view in ${item.title}`);
            for (const view of item.views) {
                const option = element('option', view.title || view.id);
                option.value = view.id;
                option.selected = view.id === item.view;
                select.append(option);
            }
            select.addEventListener('change', () => {
                picture.href = tool(item.entry, select.value, 'view');
                for (const link of caption.querySelectorAll('[data-mode]')) link.href = tool(item.entry, select.value, link.dataset.mode);
            });
            label.append(select);
            caption.append(label);
        }
        const actions = element('div', undefined, 'gallery-actions');
        for (const [mode, name] of [['view', 'Viewer'], ['design', 'Designer'], ['verify', 'Verifier']]) {
            const link = element('a', name);
            link.href = tool(item.entry, item.view, mode);
            link.dataset.mode = mode;
            actions.append(link);
        }
        const source = element('a', 'DDN source');
        source.href = root + item.entry;
        source.setAttribute('download', item.entry.split('/').at(-1));
        actions.append(source);
        caption.append(actions, element('p', item.entry, 'source-name'));
        figure.append(...(switcher ? [picture, switcher, caption] : [picture, caption]));
        return figure;
    }
    // The Browse tree: all diagram types, then each audience group, then the diagram types in it. The selected group is the one shown.
    let selected = '';
    const tree = document.querySelector('#gallery-tree');
    const rowFor = (label, count, href, options = {}) => {
        const row = element('div', undefined, 'row');
        const toggle = element('button', options.open ? '−' : '+', 'x');
        toggle.type = 'button';
        if (options.leaf) { toggle.classList.add('none'); toggle.disabled = true; toggle.tabIndex = -1; toggle.setAttribute('aria-hidden', 'true'); } else toggle.setAttribute('aria-expanded', String(!!options.open));
        const link = element('a', label);
        link.href = href;
        if (options.key) tr(link, options.key);
        row.append(toggle, link);
        if (count !== undefined) row.append(element('span', String(count), 'cnt'));
        return {row, toggle, link};
    };
    function buildTree() {
        if (!tree) return;
        tree.replaceChildren();
        tree.append(tr(element('h2', 'Browse'), 'gallery.tree.title'));
        const root = element('ul'), top = element('li');
        const all = rowFor('All diagram types', profiles.length, '#audience-all', {open: true, key: 'gallery.tree.all'});
        all.row.dataset.group = '';
        const groups = element('ul');
        top.append(all.row, groups);
        for (const group of audiences) {
            const members = profiles.filter(item => item.audience === group.id);
            const item = element('li'), entry = rowFor(group.title, members.length, '#audience-' + group.id, {key: `gallery.audience.${group.id}.title`});
            entry.row.dataset.group = group.id;
            const leaves = element('ul');
            leaves.hidden = true;
            for (const member of members) {
                const leaf = element('li'), line = rowFor(member.name || member.title, undefined, '#profile-' + slug(member.id), {leaf: true, key: `gallery.${member.id}.name`});
                leaf.append(line.row);
                leaves.append(leaf);
            }
            entry.toggle.addEventListener('click', () => {
                const open = entry.toggle.getAttribute('aria-expanded') !== 'true';
                entry.toggle.setAttribute('aria-expanded', String(open));
                entry.toggle.textContent = open ? '−' : '+';
                leaves.hidden = !open;
            });
            item.append(entry.row, leaves);
            item._leaves = leaves; item._toggle = entry.toggle;
            groups.append(item);
        }
        all.toggle.addEventListener('click', () => {
            const open = all.toggle.getAttribute('aria-expanded') !== 'true';
            all.toggle.setAttribute('aria-expanded', String(open));
            all.toggle.textContent = open ? '−' : '+';
            groups.hidden = !open;
        });
        root.append(top);
        tree.append(root);
    }
    function syncTree() {
        if (!tree) return;
        for (const row of tree.querySelectorAll('.row[data-group]')) {
            const on = row.dataset.group === selected && tab === 'audience';
            row.classList.toggle('sel', on);
            const link = row.querySelector('a');
            if (on) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
            if (on && row.dataset.group) {
                const toggle = row.querySelector('.x');
                if (toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
            }
        }
    }
    function renderAudiences() {
        for (const group of audiences) {
            if (selected && group.id !== selected) continue;
            const section = element('section', undefined, 'audience-section');
            section.id = 'audience-' + group.id;
            const members = all.profiles.filter(item => item.audience === group.id);
            section.append(tr(element('h2', group.title), `gallery.audience.${group.id}.title`), tr(element('p', group.blurb, 'lede'), `gallery.audience.${group.id}.blurb`), element('p', `${members.length} diagram types`, 'count'));
            const grid = element('div', undefined, 'gallery-grid');
            grid.append(...members.map(card));
            section.append(grid);
            host.append(section);
            fit(grid);
        }
    }
    function render(scroll) {
        draw(scroll);
        syncTree();
        window.DDN_APPLY_LANGUAGE?.();
    }
    function draw(scroll) {
        if (tab === 'audience' && !search.value.trim() && !family.value) {
            host.replaceChildren();
            renderAudiences();
            count.textContent = selected ? `${all.profiles.filter(item => item.audience === selected).length} diagram types in this group` : `${all.profiles.length} diagram types in ${audiences.length} groups`;
            if (scroll) document.querySelector('#gallery-count').scrollIntoView({ block: 'start' });
            return;
        }
        const source = tab === 'audience' ? 'profiles' : tab;
        const query = search.value.trim().toLocaleLowerCase();
        const items = all[source].filter(item => (!family.value || String(item.profile).split(/[.@]/)[0] === family.value) && [item.id, item.name, item.summary, item.title, item.profile, item.description, item.entry, item.group].join(' ').toLocaleLowerCase().includes(query));
        page = Math.max(0, Math.min(page, Math.ceil(items.length / pageSize) - 1));
        host.replaceChildren();
        if (!items.length) host.append(element('p', 'No examples match these filters.', 'empty-state'));
        const grid = element('div', undefined, 'gallery-grid');
        grid.append(...items.slice(page * pageSize, (page + 1) * pageSize).map(card));
        host.append(grid);
        fit(grid);
        count.textContent = `${items.length} matching ${source === 'profiles' ? 'diagram types' : source === 'sheets' ? 'variations' : 'examples'}${items.length > pageSize ? ` · showing ${page * pageSize + 1}–${Math.min(items.length, (page + 1) * pageSize)}` : ''}`;
        if (items.length > pageSize) {
            const paging = element('nav', undefined, 'pagination');
            paging.setAttribute('aria-label', 'Gallery pages');
            for (const [delta, name] of [[-1, 'Previous'], [1, 'Next']]) {
                const button = element('button', name);
                button.disabled = delta < 0 ? page === 0 : (page + 1) * pageSize >= items.length;
                button.addEventListener('click', () => { page += delta; render(true); });
                paging.append(button);
                if (delta < 0) paging.append(element('span', `Page ${page + 1} of ${Math.ceil(items.length / pageSize)}`));
            }
            host.append(paging);
        }
        if (scroll) document.querySelector('#gallery-count').scrollIntoView({ block: 'start' });
    }
    for (const button of buttons) button.addEventListener('click', () => {
        tab = button.dataset.galleryTab;
        selected = '';
        page = 0;
        family.value = '';
        for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
        history.replaceState(null, '', location.pathname + location.search);
        render(false);
    });
    search.addEventListener('input', () => { page = 0; render(false); });
    family.addEventListener('change', () => { page = 0; render(false); });
    function fromHash() {
        const key = decodeURIComponent(location.hash.slice(1));
        if (key.startsWith('audience-')) {
            const id = key.slice(9);
            selected = audiences.some(group => group.id === id) ? id : '';
            tab = 'audience';
            search.value = '';
            family.value = '';
            for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.galleryTab === tab));
            render(false);
            host.scrollIntoView({ block: 'start' });
            return;
        }
        const match = all.profiles.find(item => item.key === key);
        if (match && tab === 'audience' && selected && match.audience !== selected) selected = '';
        if (match && tab === 'audience' && !search.value.trim() && !family.value) {
            render(false);
            document.getElementById(match.key)?.scrollIntoView({ block: 'center' });
            return;
        }
        if (match) {
            tab = 'profiles';
            search.value = match.profile;
            family.value = '';
            for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.galleryTab === tab));
        }
        render(false);
    }
    buildTree();
    window.addEventListener('hashchange', fromHash);
    fromHash();
})();
