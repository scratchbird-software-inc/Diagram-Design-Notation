/** Read one quoted ("..." or '...', the quote doubled to write it) or bare value from the start of `text`; returns the value and the rest. */
function value(text) {
    const s = text.trimStart(), q = s[0];
    if (q === '"' || q === "'") {
        let out = '';
        for (let i = 1; i < s.length; i++) {
            if (s[i] === q) {
                if (s[i + 1] === q) {
                    out += q;
                    i++;
                }
                else
                    return { value: out, rest: s.slice(i + 1) };
            }
            else
                out += s[i];
        }
        return { value: out, rest: '' };
    }
    const m = /^\S+/.exec(s);
    return { value: m ? m[0] : '', rest: m ? s.slice(m[0].length) : '' };
}
/** A whole value: a quoted string or the text as written. */
const whole = (text) => { const t = text.trim(); return /^["']/.test(t) ? value(t).value : t; };
/** `element "a b" as object : "Title"` after its keyword: the name, the word after `as` and the title. */
function head(text) {
    let rest = text;
    const n = value(rest);
    rest = n.rest;
    let word = '', title;
    const as = /^\s+as\s+/.exec(rest);
    if (as) {
        const w = value(rest.slice(as[0].length));
        word = w.value;
        rest = w.rest;
    }
    const colon = /^\s*:\s?/.exec(rest);
    if (colon)
        title = whole(rest.slice(colon[0].length));
    return { name: n.value, word, title };
}
function tree(text, problems) {
    const root = { text: '', line: 0, indent: -1, children: [] };
    const stack = [root];
    text.replace(/^﻿/, '').split(/\r\n?|\n/).forEach((raw, i) => {
        if (!raw.trim() || /^\s*\/\//.test(raw))
            return;
        const indent = /^[ \t]*/.exec(raw)[0].replace(/\t/g, '    ').length;
        const node = { text: raw.trim(), line: i + 1, indent, children: [] };
        while (stack.length > 1 && stack[stack.length - 1].indent >= indent)
            stack.pop();
        stack[stack.length - 1].children.push(node);
        stack.push(node);
    });
    void problems;
    return root.children;
}
/** The properties of a block: `key value` lines, dotted keys (`metadata.x_bcf.kind "topic"`), nested blocks and `item` lists. */
function props(nodes) {
    const out = Object.create(null);
    const set = (path, v) => {
        let at = out;
        for (let i = 0; i < path.length - 1; i++) {
            const k = path[i];
            if (typeof at[k] !== 'object' || at[k] === null || Array.isArray(at[k]))
                at[k] = Object.create(null);
            at = at[k];
        }
        at[path[path.length - 1]] = v;
    };
    const block = (n) => {
        const kids = n.children;
        if (kids.length && kids.every(k => /^item(\s|$)/.test(k.text)))
            return kids.map(k => { const rest = k.text.slice(4).trim(); return k.children.length ? props(k.children) : whole(rest); });
        return props(kids);
    };
    for (const n of nodes) {
        const m = /^(\S+)\s*(.*)$/.exec(n.text);
        if (!m)
            continue;
        const path = m[1].split('.');
        if (n.children.length)
            set(path, block(n));
        else
            set(path, m[2] === '' ? true : whole(m[2]));
    }
    return out;
}
export function readDdn(text) {
    const problems = [];
    const top = tree(text, problems);
    const topElements = [];
    const elementsOf = (n, into) => {
        const h = head(n.text.replace(/^element\s+/, ''));
        const withNode = n.children.find(c => /^with$/.test(c.text));
        const p = withNode ? props(withNode.children) : {};
        const nested = n.children.filter(c => /^element\s/.test(c.text));
        const id = typeof p.id === 'string' ? p.id : h.name;
        const listed = Array.isArray(p.members) ? (p.members).map(m => typeof m === 'object' && m !== null ? String(m.id ?? '') : String(m)) : [];
        const title = h.title ?? (typeof p.title === 'string' ? p.title : '');
        const known = new Set(['with', 'members']);
        for (const c of n.children)
            if (!known.has(c.text) && !/^element\s/.test(c.text) && c !== withNode)
                problems.push({ line: c.line, message: `The line "${c.text.slice(0, 40)}" is not read` });
        const element = { id, name: h.name, role: h.word, title, line: n.line, props: p, members: [] };
        into.push(element);
        element.members.push(...nested.map(c => elementsOf(c, into)[0]), ...listed);
        return [id];
    };
    const views = [];
    for (const n of top) {
        if (/^view\s/.test(n.text)) {
            const h = head(n.text.replace(/^view\s+/, ''));
            const withNode = n.children.find(c => c.text === 'with');
            const p = withNode ? props(withNode.children) : {};
            const own = [];
            for (const c of n.children)
                if (/^element\s/.test(c.text))
                    elementsOf(c, own);
            views.push({ id: typeof p.id === 'string' ? p.id : h.name, name: h.name, profile: h.word, title: typeof p.title === 'string' ? p.title : h.title ?? '', line: n.line, props: p, elements: own });
        }
        else if (/^element\s/.test(n.text))
            elementsOf(n, topElements);
    }
    // A long-form view lists its elements in `selection.include`; one with nothing nested in it owns every element written outside it.
    const selected = (v) => {
        const sel = v.props.selection?.include;
        if (Array.isArray(sel)) {
            const ids = new Set(sel.map(s => String(s.id ?? s)));
            return topElements.filter(e => ids.has(e.id));
        }
        return v.elements.length ? v.elements : topElements;
    };
    return { views: views.map(v => ({ ...v, elements: selected(v) })), problems };
}
//# sourceMappingURL=ddn-read.js.map