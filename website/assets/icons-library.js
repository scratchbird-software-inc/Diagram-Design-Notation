/* The symbol library (website review trial, agent A). Reads window.SBN_ICON_LIBRARY (assets/icons-library-data.js, written by the build from the
   adopted codex, the mark reference and the icon manifest). It shows only what that data holds: a field the data does not have is left out. */
(() => {
    'use strict';
    const lib = window.SBN_ICON_LIBRARY;
    const host = document.querySelector('[data-icon-library]');
    if (!lib || !host) return;
    const root = document.body.dataset.siteRoot || '';
    const SVG = 'http://www.w3.org/2000/svg';
    const PAGE = 60;
    const search = host.querySelector('#icon-search');
    const familySelect = host.querySelector('#icon-family');
    const familyLabel = host.querySelector('[data-family-label]');
    const count = host.querySelector('#icon-count');
    const tiles = host.querySelector('#icon-tiles');
    const more = host.querySelector('#icon-more');
    const detail = host.querySelector('#icon-detail');
    const tabs = [...host.querySelectorAll('[role=tab]')];
    const names = {element: 'semantic elements', connector: 'connectors', marker: 'end marks', decor: 'decorative symbols', art: 'illustrations', icon: 'imported icons'};
    const state = {cat: 'element', family: '', shown: PAGE, selected: null};
    const slug = value => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

    const el = (tag, text, className) => {
        const node = document.createElement(tag);
        if (text !== undefined && text !== null) node.textContent = text;
        if (className) node.className = className;
        return node;
    };
    for (const family of lib.families) familySelect.append(Object.assign(el('option', family), {value: family}));

    const markSvg = (item, large) => {
        const svg = document.createElementNS(SVG, 'svg');
        svg.setAttribute('viewBox', '-48 -18 60 36');
        svg.setAttribute('class', 'pg-mark' + (large ? ' large' : ''));
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'The ' + item.name + ' end mark');
        const line = document.createElementNS(SVG, 'path');
        line.setAttribute('d', 'M-48,0L0,0');
        line.setAttribute('class', 'pg-mark-line');
        svg.append(line);
        for (const primitive of item.prims) {
            const shape = primitive.kind === 'ellipse' ? document.createElementNS(SVG, 'ellipse') : document.createElementNS(SVG, 'path');
            if (primitive.kind === 'ellipse') {
                const b = primitive.bounds;
                shape.setAttribute('cx', b.x + b.width / 2);
                shape.setAttribute('cy', b.y + b.height / 2);
                shape.setAttribute('rx', b.width / 2);
                shape.setAttribute('ry', b.height / 2);
            } else shape.setAttribute('d', primitive.d);
            const fill = primitive.paint.fill;
            shape.setAttribute('class', fill === 'none' ? 'pg-mark-open' : fill === '#fff' ? 'pg-mark-hollow' : 'pg-mark-solid');
            svg.append(shape);
        }
        return svg;
    };
    const cropBox = item => {
        const box = el('span', undefined, 'pg-crop');
        const [vx, vy, vw, vh] = item.vb;
        const [x, y, w, h] = item.rect;
        box.style.aspectRatio = w + ' / ' + h;
        const picture = document.createElement('img');
        picture.src = root + item.img;
        picture.alt = '';
        picture.loading = 'lazy';
        picture.style.width = (vw / w * 100) + '%';
        picture.style.left = (-(x - vx) / w * 100) + '%';
        picture.style.top = (-(y - vy) / h * 100) + '%';
        box.append(picture);
        return box;
    };
    const picture = (item, large) => {
        if (item.k === 'marker') return markSvg(item, large);
        if (item.k === 'decor') return cropBox(item);
        const image = document.createElement('img');
        image.src = root + item.img;
        image.alt = (item.k === 'element' || item.k === 'connector') ? item.id + ' base contour' : item.name;
        image.loading = 'lazy';
        return image;
    };

    const matches = item => {
        if (item.k !== state.cat) return false;
        if (state.family && item.family !== state.family) return false;
        const query = search.value.trim().toLowerCase();
        return !query || [item.id, item.name, item.meaning, item.family, item.lib, ...(item.tags || [])].join(' ').toLowerCase().includes(query);
    };
    const list = (values, linkFor) => {
        const wrap = el('span', undefined, 'pg-chips');
        for (const value of values) {
            const code = el('code', value);
            if (linkFor) {
                const a = el('a');
                a.href = linkFor(value);
                a.append(code);
                wrap.append(a);
            } else wrap.append(code);
        }
        return wrap;
    };
    const row = (dl, name, content) => {
        if (content === undefined || content === null || content === '' || (Array.isArray(content) && !content.length)) return;
        dl.append(el('dt', name));
        const dd = el('dd');
        dd.append(content instanceof Node ? content : document.createTextNode(String(content)));
        dl.append(dd);
    };
    const capped = (group, linkFor) => {
        if (!group || !group.list.length) return null;
        const wrap = el('span');
        wrap.append(list(group.list, linkFor));
        if (group.more) wrap.append(el('span', ' and ' + group.more + ' more', 'pg-more'));
        return wrap;
    };
    const code = text => {
        const pre = el('pre');
        pre.tabIndex = 0;
        pre.append(el('code', text));
        return pre;
    };
    const profileLink = id => root + 'reference/profiles/' + slug(id) + '.html';
    const roleLink = id => root + 'reference/roles/' + slug(id) + '.html';

    function show(item, user) {
        state.selected = item;
        for (const tile of tiles.querySelectorAll('.pg-tile')) tile.setAttribute('aria-pressed', String(tile.dataset.key === item.k + ':' + item.id));
        detail.replaceChildren();
        const head = el('div', undefined, 'pg-detail-head');
        const art = el('div', undefined, 'pg-detail-art');
        art.append(picture(item, true));
        head.append(art, el('h2', item.name));
        detail.append(head);
        const dl = el('dl', undefined, 'pg-dl');
        const kindName = {element: 'Semantic element', connector: 'Connector', marker: 'End mark', decor: 'Decorative symbol', art: 'Illustration', icon: 'Imported icon'}[item.k];
        row(dl, 'Kind', kindName + (item.family ? ' · ' + item.family : ''));
        if (item.k === 'element' || item.k === 'connector') {
            row(dl, 'Identifier', el('code', item.id));
            row(dl, 'Short code', item.code);
            row(dl, 'Meaning', item.meaning);
            row(dl, 'Written as', code(item.k === 'element' ? 'element Example as ' + item.id : 'connect Source to Target as ' + item.id));
            if (item.keyword && item.keyword !== item.id) row(dl, 'Keyword', el('code', item.keyword));
            row(dl, 'Other spellings', item.aliases && item.aliases.length ? list(item.aliases) : null);
            row(dl, 'Core pattern', item.core);
            if (item.k === 'element') {
                row(dl, 'Standard look', [item.shape && 'shape ' + item.shape, item.colour && 'line ' + item.colour, item.fill && 'fill ' + item.fill].filter(Boolean).join(', '));
                row(dl, 'Allowed in these diagram types', capped(item.profiles, profileLink));
                row(dl, 'Connectors it can start', capped(item.starts, roleLink2));
                row(dl, 'Connectors it can end', capped(item.ends, roleLink2));
            } else {
                const l = item.line || {};
                row(dl, 'Line', [l.width && 'width ' + l.width, l.pattern, l.colour].filter(Boolean).join(', '));
                row(dl, 'End marks', [l.start && 'start: ' + l.start, l.end && 'end: ' + l.end].filter(Boolean).join(', '));
                row(dl, 'May start at', item.src && item.src.length ? (item.src[0] === '*' ? 'any element' : list(item.src)) : null);
                row(dl, 'May end at', item.dst && item.dst.length ? (item.dst[0] === '*' ? 'any element' : list(item.dst)) : null);
                if (item.self !== undefined && item.self !== null) row(dl, 'Joins a thing to itself', item.self ? 'allowed' : 'not allowed');
                row(dl, 'Allowed in these diagram types', capped(item.profiles, profileLink));
                row(dl, 'Elements its diagram types allow at the start', capped(item.srcP));
                row(dl, 'Elements its diagram types allow at the end', capped(item.dstP));
            }
            row(dl, 'Settings you can change', capped(item.props));
            if (item.metadata) row(dl, 'Extra records', item.metadata + ' registered metadata fields');
            const links = el('p');
            const full = el('a', 'Full contract');
            full.href = roleLink(item.slug);
            const props = el('a', 'Search its properties');
            props.href = root + 'reference/properties.html?q=' + encodeURIComponent((item.k === 'connector' ? 'relation::' : '') + item.id);
            links.append(full, document.createTextNode(' · '), props);
            detail.append(dl, links);
        } else if (item.k === 'marker') {
            row(dl, 'Identifier', el('code', item.id));
            row(dl, 'Meaning', item.meaning);
            row(dl, 'Used by connectors', capped(item.used, roleLink2));
            if (['one', 'zeroone', 'many', 'zeromany'].includes(item.id)) row(dl, 'Written as', code('properties\n    source_mark "' + item.id + '"'));
            detail.append(dl);
            const links = el('p');
            const ref = el('a', 'Exact geometry of every mark');
            ref.href = root + 'standard/rendering/reference-marks.html';
            links.append(ref);
            detail.append(links);
        } else if (item.k === 'decor') {
            row(dl, 'Identifier', el('code', item.id));
            row(dl, 'Meaning', item.meaning);
            row(dl, 'Written as', code(item.code));
            row(dl, 'Settings', list(['kind', 'color', 'size', 'position', 'rotation']));
            row(dl, 'Source', item.file);
            detail.append(dl);
            const links = el('p');
            const more = el('a', 'Paper laboratory');
            more.href = root + 'features/paper.html';
            links.append(more);
            detail.append(links);
        } else {
            row(dl, 'Identifier', el('code', item.id));
            row(dl, 'Library', item.lib);
            row(dl, 'Licence', item.licence);
            row(dl, 'Credit', item.by);
            row(dl, 'Size', item.size.join(' × '));
            row(dl, 'Tags', item.tags && item.tags.length ? list(item.tags) : null);
            row(dl, 'Written as', code(item.decl));
            if (item.examples.length) {
                const wrap = el('span', undefined, 'pg-chips');
                for (const example of item.examples) {
                    const a = el('a', example.name);
                    a.href = root + example.href;
                    wrap.append(a);
                }
                row(dl, 'Used in', wrap);
            }
            detail.append(dl);
            const links = el('p');
            const notice = el('a', 'Original notice');
            notice.href = root + item.notice;
            links.append(notice);
            if (item.from) {
                const origin = el('a', 'Original artwork source');
                origin.href = item.from;
                origin.rel = 'noopener';
                links.append(document.createTextNode(' · '), origin);
            }
            detail.append(links);
        }
        if (user && matchMedia('(max-width: 1000px)').matches) detail.scrollIntoView({block: 'nearest'});
    }
    function roleLink2(id) { return roleLink('relation::' + id); }

    function render() {
        const items = lib.items.filter(matches);
        tiles.replaceChildren();
        for (const item of items.slice(0, state.shown)) {
            const tile = el('button', undefined, 'pg-tile');
            tile.type = 'button';
            tile.dataset.key = item.k + ':' + item.id;
            tile.title = item.id;
            tile.setAttribute('aria-pressed', String(!!state.selected && state.selected === item));
            const art = el('span', undefined, 'pg-tile-art');
            art.append(picture(item, false));
            const name = el('span', item.name, 'pg-tile-name');
            const id = el('code', item.id);
            tile.append(art, name, id);
            tile.addEventListener('click', () => show(item, true));
            tiles.append(tile);
        }
        count.textContent = items.length + ' ' + names[state.cat] + (items.length > state.shown ? ' · showing ' + state.shown : '');
        more.hidden = items.length <= state.shown;
        familySelect.disabled = !(state.cat === 'element' || state.cat === 'connector');
        familyLabel.hidden = familySelect.disabled;
        if (!items.length) tiles.append(el('p', 'No matching symbols.', 'empty-state'));
    }
    for (const tab of tabs) {
        tab.addEventListener('click', () => {
            state.cat = tab.dataset.cat;
            state.shown = PAGE;
            state.family = '';
            familySelect.value = '';
            for (const other of tabs) other.setAttribute('aria-selected', String(other === tab));
            render();
        });
    }
    search.addEventListener('input', () => { state.shown = PAGE; render(); });
    familySelect.addEventListener('change', () => { state.family = familySelect.value; state.shown = PAGE; render(); });
    more.addEventListener('click', () => { state.shown += PAGE; render(); });
    render();
    const first = lib.items.find(item => item.id === 'entity' && item.k === 'element') || lib.items[0];
    show(first);
})();
