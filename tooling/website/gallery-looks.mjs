/**
 * The three looks of a gallery card: the same data drawn three ways.
 *   standard: the example as written.
 *   night:    the view gets `style.theme "night"`, and its fixed background colour is dropped so the theme paints it.
 *   sketch:   the view gets `style.look "handdrawn"` and the black-on-white `neutral` theme, like a pen drawing. A card may use it as its
 *             third look only if the sketch picture is visibly hand drawn: the build measures it (sketch-effect.mjs) and fails otherwise.
 *             The hand-drawn look (rendering-handdrawn.md) redraws every shape of every diagram type with a wobble of up to about 2.5 pixels, so almost every
 *             card passes the measure; a card whose picture is wider than SKETCH_MAX_WIDTH units shows too little of it at gallery size and stays on Forest.
 *             Which cards use it is set in the catalogue (`third`); the guard fails the build for a card that declares it without a visible effect.
 *   forest:   the view gets `style.theme "forest"`; the third look of every card that is not shown sketched (not visibly changed, or too wide).
 * The sources are the converted examples, where a view is `view "ID" as "PROFILE"` followed by an indented `with` block.
 */
export const LOOKS = {
    standard: null,
    night: {theme: 'night', look: null, dropBackground: true},
    sketch: {theme: 'neutral', look: 'handdrawn', dropBackground: true},
    forest: {theme: 'forest', look: null, dropBackground: true},
    // Not shown: the sketch look without the hand-drawn part, to tell whether the hand-drawn look changes a diagram at all.
    plain: {theme: 'neutral', look: null, dropBackground: true},
};
export const LOOK_LABELS = {standard: 'Standard', night: 'Night', sketch: 'Sketch', forest: 'Forest'};

/** Source text of the example with one view drawn in the given look. */
export function lookText(text, viewId, look) {
    const spec = LOOKS[look];
    if (!spec) return text;
    const lines = text.split('\n'), out = [], header = /^view\s+(?:"([^"]+)"|(\S+))\s+as\s/;
    const escaped = viewId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let done = false;
    for (let i = 0; i < lines.length;) {
        const line = lines[i], named = header.exec(line);
        if (done || !named) { out.push(line); i++; continue; }
        let end = i + 1;
        while (end < lines.length && (lines[end] === '' || /^\s/.test(lines[end]))) end++;
        const block = lines.slice(i + 1, end);
        // A view is named by its declaration (`view "ID" as ...`) or by an `id "ID"` line in its block (`view Name as ...`).
        if ((named[1] ?? named[2]) !== viewId && !block.some(row => new RegExp('^        id "' + escaped + '"$').test(row))) { out.push(line); i++; continue; }
        out.push(line); i = end;
        const style = ['        style'];
        if (spec.theme) style.push('            theme "' + spec.theme + '"');
        if (spec.look) style.push('            look "' + spec.look + '"');
        let injected = false;
        const hasStyle = block.some(row => /^        style$/.test(row));
        if (!block.some(row => /^    with$/.test(row))) { out.push('    with', ...style); injected = true; }
        for (let k = 0; k < block.length;) {
            const row = block[k];
            if (spec.dropBackground && /^        background$/.test(row)) { k++; while (k < block.length && /^            /.test(block[k])) k++; continue; }
            if (/^        style$/.test(row)) {
                out.push(row, ...style.slice(1)); k++; injected = true;
                while (k < block.length && /^            /.test(block[k])) { if (!new RegExp('^            (' + [spec.theme && 'theme', spec.look && 'look'].filter(Boolean).join('|') + ') ').test(block[k])) out.push(block[k]); k++; }
                continue;
            }
            out.push(row); k++;
            if (!injected && !hasStyle && /^    with$/.test(row)) { out.push(...style); injected = true; }
        }
        if (!injected) throw Error('The view ' + viewId + ' has no with block to restyle');
        done = true;
    }
    if (!done) throw Error('The view ' + viewId + ' was not found in the example');
    return out.join('\n');
}
