/* Re-style one view of an SBN source: the colour scheme (style.theme), the look (style.look: classic or handdrawn) and the direction the layout
   runs in (layout.direction: "right" is landscape, "down" is portrait). It edits the text of the view's `with` block and touches nothing else.
   The teaching pages (guide/learn/) draw the example again from the edited text with the real viewer. Written for the files the converter and the
   examples use: `view "ID" as "PROFILE"` and an indented `with` block whose parts are four spaces further in. The same edit of theme and look is made
   at build time by tooling/website/gallery-looks.mjs; the test learn-restyle.test.mjs compares the two. */
(root => {
    'use strict';
    const DIRECTIONAL = ['tree', 'layered'];
    const restyleView = (text, viewId, options = {}) => {
        const lines = text.split('\n'), out = [], header = /^view\s+(?:"([^"]+)"|(\S+))\s+as\s/;
        const escaped = viewId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        let done = false;
        for (let i = 0; i < lines.length;) {
            const line = lines[i], named = header.exec(line);
            if (done || !named) { out.push(line); i++; continue; }
            let end = i + 1;
            while (end < lines.length && (lines[end] === '' || /^\s/.test(lines[end]))) end++;
            const block = lines.slice(i + 1, end);
            if ((named[1] ?? named[2]) !== viewId && !block.some(row => new RegExp('^        id "' + escaped + '"$').test(row))) { out.push(line); i++; continue; }
            out.push(line); i = end;
            out.push(...edit(block, options));
            done = true;
        }
        if (!done) throw Error('The view ' + viewId + ' was not found in the source');
        return out.join('\n');
    };
    /** The lines of a view (everything under its `view` line), edited. */
    const edit = (block, {theme, look, direction, dropBackground, hideLines}) => {
        let body = block.slice();
        if (!body.some(row => /^    with$/.test(row))) body = ['    with', ...body];
        // A child of `with` is a line with eight spaces; its settings have twelve. Find it, replace the settings it names, add the ones it lacks.
        const child = (name) => {
            const at = body.findIndex(row => row === '        ' + name);
            if (at < 0) return undefined;
            let stop = at + 1;
            while (stop < body.length && /^            /.test(body[stop])) stop++;
            return {at, stop};
        };
        const set = (name, settings, remove = []) => {
            let found = child(name);
            if (!found) { const withAt = body.findIndex(row => row === '    with'); body.splice(withAt + 1, 0, '        ' + name); found = {at: withAt + 1, stop: withAt + 2}; }
            const keys = Object.keys(settings);
            // Settings that have deeper lines of their own are kept whole unless named; only the named ones are replaced.
            const rows = []; let skipping = false;
            for (const row of body.slice(found.at + 1, found.stop)) {
                const key = /^            (\S+)/.exec(row)?.[1];
                if (key) skipping = keys.includes(key) || remove.includes(key);
                if (!skipping) rows.push(row);
            }
            body.splice(found.at + 1, found.stop - found.at - 1, ...Object.entries(settings).map(([key, value]) => '            ' + key + (typeof value === 'boolean' ? ' ' + value : ' "' + value + '"')), ...rows);
        };
        if (dropBackground) { const found = child('background'); if (found) body.splice(found.at, found.stop - found.at); }
        const style = {}; if (theme) style.theme = theme; if (look) style.look = look;
        if (Object.keys(style).length) set('style', style);
        // The top line (the banner with the SBN name, the diagram type and the version) and the bottom line (the diagram type) are the view's own furniture.
        if (hideLines) set('chrome', {banner: false, footer: false});
        if (direction) {
            const found = child('layout'), algorithm = found && body.slice(found.at + 1, found.stop).map(row => /^            algorithm "([^"]*)"$/.exec(row)?.[1]).find(Boolean);
            // A layout that has no direction of its own (organic, auto, none) becomes the layered layout, which runs in the direction asked for.
            if (!algorithm || !DIRECTIONAL.includes(algorithm)) set('layout', {algorithm: 'layered', direction}, ['center']); else set('layout', {direction});
        }
        return body;
    };
    /** Whether the view's layout can run in a chosen direction: a tree or layered layout, or one that can become layered (organic, auto, none). */
    const hasDirection = (text, viewId) => {
        const block = viewBlock(text, viewId);
        if (!block) return false;
        const layout = /^        layout\n((?:            .*\n?)*)/m.exec(block.join('\n') + '\n');
        const algorithm = layout && /^            algorithm "([^"]*)"$/m.exec(layout[1])?.[1];
        return !layout || !algorithm || ['tree', 'layered', 'organic', 'auto'].includes(algorithm);
    };
    const viewBlock = (text, viewId) => {
        const lines = text.split('\n'), header = /^view\s+(?:"([^"]+)"|(\S+))\s+as\s/, escaped = viewId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        for (let i = 0; i < lines.length; i++) {
            const named = header.exec(lines[i]); if (!named) continue;
            let end = i + 1; while (end < lines.length && (lines[end] === '' || /^\s/.test(lines[end]))) end++;
            const block = lines.slice(i + 1, end);
            if ((named[1] ?? named[2]) === viewId || block.some(row => new RegExp('^        id "' + escaped + '"$').test(row))) return block;
        }
        return undefined;
    };
    const api = {restyleView, hasDirection};
    if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SBN_LEARN_RESTYLE = api;
})(typeof window !== 'undefined' ? window : globalThis);
