// A narrow reader of DDN text, only for the exporters. It is NOT a second DDN parser: it reads the indentation tree and nothing
// else, for the two ways a bim.issues@1 / bim.requirements@1 view is written (the compact `element "name" as role : "title"`
// with nested elements and `with` properties, and the long `element "name" as "role"` with `members` lists), and it reports any
// line it does not understand. The real decoder (packages/language) is 150 KB gzip bigger than the whole converter pack, which
// is why the converter does not import it; the tests compare this reader with the real decoder on the same files.
export interface DdnElement { readonly id: string; readonly name: string; readonly role: string; readonly title: string; readonly line: number; readonly props: Record<string, unknown>; readonly members: readonly string[] }
export interface DdnView { readonly id: string; readonly name: string; readonly profile: string; readonly title: string; readonly line: number; readonly props: Record<string, unknown>; readonly elements: readonly DdnElement[] }
export interface DdnRead { readonly views: readonly DdnView[]; readonly problems: readonly { line: number; message: string }[] }

interface Node { text: string; line: number; indent: number; children: Node[] }

/** Read one quoted ("..." or '...', the quote doubled to write it) or bare value from the start of `text`; returns the value and the rest. */
function value(text: string): { value: string; rest: string } {
    const s = text.trimStart(), q = s[0];
    if (q === '"' || q === "'") {
        let out = '';
        for (let i = 1; i < s.length; i++) {
            if (s[i] === q) { if (s[i + 1] === q) { out += q; i++; } else return { value: out, rest: s.slice(i + 1) }; }
            else out += s[i];
        }
        return { value: out, rest: '' };
    }
    const m = /^\S+/.exec(s);
    return { value: m ? m[0] : '', rest: m ? s.slice(m[0].length) : '' };
}
/** A whole value: a quoted string or the text as written. */
const whole = (text: string): string => { const t = text.trim(); return /^["']/.test(t) ? value(t).value : t; };

/** `element "a b" as object : "Title"` after its keyword: the name, the word after `as` and the title. */
function head(text: string): { name: string; word: string; title: string | undefined } {
    let rest = text;
    const n = value(rest); rest = n.rest;
    let word = '', title: string | undefined;
    const as = /^\s+as\s+/.exec(rest);
    if (as) { const w = value(rest.slice(as[0].length)); word = w.value; rest = w.rest; }
    const colon = /^\s*:\s?/.exec(rest);
    if (colon) title = whole(rest.slice(colon[0].length));
    return { name: n.value, word, title };
}

function tree(text: string, problems: { line: number; message: string }[]): Node[] {
    const root: Node = { text: '', line: 0, indent: -1, children: [] };
    const stack = [root];
    text.replace(/^﻿/, '').split(/\r\n?|\n/).forEach((raw, i) => {
        if (!raw.trim() || /^\s*\/\//.test(raw)) return;
        const indent = /^[ \t]*/.exec(raw)![0].replace(/\t/g, '    ').length;
        const node: Node = { text: raw.trim(), line: i + 1, indent, children: [] };
        while (stack.length > 1 && stack[stack.length - 1]!.indent >= indent) stack.pop();
        stack[stack.length - 1]!.children.push(node);
        stack.push(node);
    });
    void problems;
    return root.children;
}

/** The properties of a block: `key value` lines, dotted keys (`metadata.x_bcf.kind "topic"`), nested blocks and `item` lists. */
function props(nodes: readonly Node[]): Record<string, unknown> {
    const out: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
    const set = (path: string[], v: unknown): void => {
        let at = out;
        for (let i = 0; i < path.length - 1; i++) { const k = path[i]!; if (typeof at[k] !== 'object' || at[k] === null || Array.isArray(at[k])) at[k] = Object.create(null) as Record<string, unknown>; at = at[k] as Record<string, unknown>; }
        at[path[path.length - 1]!] = v;
    };
    const block = (n: Node): unknown => {
        const kids = n.children;
        if (kids.length && kids.every(k => /^item(\s|$)/.test(k.text))) return kids.map(k => { const rest = k.text.slice(4).trim(); return k.children.length ? props(k.children) : whole(rest); });
        return props(kids);
    };
    for (const n of nodes) {
        const m = /^(\S+)\s*(.*)$/.exec(n.text);
        if (!m) continue;
        const path = m[1]!.split('.');
        if (n.children.length) set(path, block(n));
        else set(path, m[2] === '' ? true : whole(m[2]!));
    }
    return out;
}

export function readDdn(text: string): DdnRead {
    const problems: { line: number; message: string }[] = [];
    const top = tree(text, problems);
    const topElements: DdnElement[] = [];
    const elementsOf = (n: Node, into: DdnElement[]): string[] => {
        const h = head(n.text.replace(/^element\s+/, ''));
        const withNode = n.children.find(c => /^with$/.test(c.text));
        const p = withNode ? props(withNode.children) : {};
        const nested = n.children.filter(c => /^element\s/.test(c.text));
        const id = typeof p.id === 'string' ? p.id : h.name;
        const listed = Array.isArray((p as { members?: unknown }).members) ? ((p as { members: unknown[] }).members).map(m => typeof m === 'object' && m !== null ? String((m as { id?: unknown }).id ?? '') : String(m)) : [];
        const title = h.title ?? (typeof p.title === 'string' ? p.title : '');
        const known = new Set(['with', 'members']);
        for (const c of n.children) if (!known.has(c.text) && !/^element\s/.test(c.text) && c !== withNode) problems.push({ line: c.line, message: `The line "${c.text.slice(0, 40)}" is not read` });
        const element = { id, name: h.name, role: h.word, title, line: n.line, props: p, members: [] as string[] };
        into.push(element);
        element.members.push(...nested.map(c => elementsOf(c, into)[0]!), ...listed);
        return [id];
    };
    const views: DdnView[] = [];
    for (const n of top) {
        if (/^view\s/.test(n.text)) {
            const h = head(n.text.replace(/^view\s+/, ''));
            const withNode = n.children.find(c => c.text === 'with');
            const p = withNode ? props(withNode.children) : {};
            const own: DdnElement[] = [];
            for (const c of n.children) if (/^element\s/.test(c.text)) elementsOf(c, own);
            views.push({ id: typeof p.id === 'string' ? p.id : h.name, name: h.name, profile: h.word, title: typeof p.title === 'string' ? p.title : h.title ?? '', line: n.line, props: p, elements: own });
        } else if (/^element\s/.test(n.text)) elementsOf(n, topElements);
    }
    // A long-form view lists its elements in `selection.include`; one with nothing nested in it owns every element written outside it.
    const selected = (v: DdnView): readonly DdnElement[] => {
        const sel = (v.props.selection as { include?: unknown } | undefined)?.include;
        if (Array.isArray(sel)) { const ids = new Set(sel.map(s => String((s as { id?: unknown }).id ?? s))); return topElements.filter(e => ids.has(e.id)); }
        return v.elements.length ? v.elements : topElements;
    };
    return { views: views.map(v => ({ ...v, elements: selected(v) })), problems };
}
