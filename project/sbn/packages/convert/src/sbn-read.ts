// Reading SBN text for the exporters (SBN to another file format): ONE shared reader for IDS, CSV events, XES and BCF
// (decided by the owner, 2026-12-29: one shared reader, not two copies).
// This is NOT the SBN parser. The language package's decoder is the parser, but bundling it into the converter pack added about
// 540 KB raw and 130 KB gzip (the page then measured 257,332 gzip against its 196,608 limit), so the exporters use this small reader of
// the part of the language the SBN they export is written in: `view`, `element` (nested, in the compact form `element "name" as role : "title"`
// or the long form `element "name" as "role"` with `members` lists and a view's `selection.include`), `connect` (counted), `with` property
// blocks (nested keys or dotted paths, `item` lists, quoted or plain values) and `//` comments.
// A line it does not understand is reported, never guessed. Tests compare it with the real decoder on the samples of every exporter.
import type { ConversionNote } from './common.js';

/** The result of an export: the file's text, and what the file could not hold or had to be filled in for. */
export interface TextExport {
    /** The file's text. Empty when nothing could be exported. */
    readonly text: string;
    /** The target format, for example "ids" or "xes". */
    readonly format: string;
    /** The SBN diagram type the export read, for example "bim.requirements@1". */
    readonly profile?: string;
    /** `line` is the line of the SBN text the note is about (0 when it is about the whole file). */
    readonly report: readonly ConversionNote[];
}

export interface SbnItem {
    /** The name written after `element`. */
    readonly name: string;
    /** `with id`, else the name. */
    readonly id: string;
    /** The title after ` : `, else `with title`. */
    readonly title?: string;
    /** The word after `as` (quotes removed); `container` when elements are nested in it, else `object`, when none is written. */
    readonly role: string;
    /** Everything under the element's `with` (dotted keys become nested objects). */
    readonly props: Record<string, unknown>;
    /** `props.metadata` when it is an object. */
    readonly meta: Readonly<Record<string, unknown>>;
    /** Elements written nested in this one. */
    readonly children: SbnItem[];
    /** The ids of the nested elements, then the ids listed in `with members`. */
    readonly members: readonly string[];
    readonly line: number;
}
export interface SbnViewRead {
    readonly profile: string;
    readonly name: string;
    readonly title?: string;
    /** The elements written directly in the view, in the order written (an element inside a container is in `children`). */
    readonly items: SbnItem[];
    /** Connectors and the like in the view. */
    readonly relations: number;
}
/** What `readSbn` returns for the exporters that need every view and the long form. */
export interface SbnElement { readonly id: string; readonly name: string; readonly role: string; readonly title: string; readonly line: number; readonly props: Record<string, unknown>; readonly members: readonly string[] }
export interface SbnView { readonly id: string; readonly name: string; readonly profile: string; readonly title: string; readonly line: number; readonly props: Record<string, unknown>; readonly elements: readonly SbnElement[] }
export interface SbnRead { readonly views: readonly SbnView[]; readonly problems: readonly { line: number; message: string }[] }

type Problem = (line: number, message: string) => void;
interface Row { readonly n: number; readonly indent: number; readonly text: string; readonly children: Row[] }

/** Read one scalar token or quoted text ('...' or "..." with the quote doubled to write it) from the start of `text`; returns the value and the rest. */
function token(text: string): { value: string; quoted: boolean; rest: string } | undefined {
    const t = text.trimStart();
    const quote = t[0];
    if (quote === '"' || quote === "'") {
        let out = '';
        for (let i = 1; i < t.length; i++) {
            if (t[i] === quote) { if (t[i + 1] === quote) { out += quote; i++; } else return { value: out, quoted: true, rest: t.slice(i + 1) }; }
            else out += t[i];
        }
        return undefined;
    }
    const m = /^(\S+)(.*)$/.exec(t);
    return m ? { value: m[1]!, quoted: false, rest: m[2]! } : undefined;
}
/** The text after a header's ` : ` (outside quotes), and the head before it. */
function splitTitle(text: string): { head: string; title?: string } {
    let quote = '';
    for (let i = 0; i < text.length; i++) {
        const c = text[i]!;
        if (quote) { if (c === quote) { if (text[i + 1] === quote) i++; else quote = ''; } continue; }
        if ((c === '"' || c === "'") && (i === 0 || /\s/.test(text[i - 1]!))) { quote = c; continue; }
        if (c === ':' && /\s/.test(text[i - 1] ?? ' ') && /\s|$/.test(text[i + 1] ?? '')) return { head: text.slice(0, i), title: text.slice(i + 1) };
    }
    return { head: text };
}
/** A title: quoted text is decoded, plain text is taken whole (a title may be several words). */
const titleText = (raw: string): string => { const t = token(raw); return t && t.quoted && !t.rest.trim() ? t.value : raw.trim(); };
const scalar = (raw: string): unknown => {
    const t = token(raw);
    if (!t) return raw.trim();
    if (t.quoted || t.rest.trim()) return t.quoted ? t.value : raw.trim();
    if (/^-?\d+(\.\d+)?$/.test(t.value)) return Number(t.value);
    return t.value === 'true' ? true : t.value === 'false' ? false : t.value;
};

function rowsOf(source: string): Row[] {
    const root: Row = { n: 0, indent: -1, text: '', children: [] };
    const stack: Row[] = [root];
    source.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).forEach((raw, i) => {
        if (!raw.trim() || raw.trimStart().startsWith('//')) return;
        const lead = /^[ \t]*/.exec(raw)![0];
        const indent = lead.replace(/\t/g, '    ').length;
        const row: Row = { n: i + 1, indent, text: raw.trim(), children: [] };
        while (stack.length > 1 && stack[stack.length - 1]!.indent >= indent) stack.pop();
        stack[stack.length - 1]!.children.push(row);
        stack.push(row);
    });
    return root.children;
}

const UNSAFE = new Set(['__proto__', 'constructor', 'prototype']);
const bag = (parent: Record<string, unknown>, key: string): Record<string, unknown> => {
    const next = parent[key];
    return (parent[key] = typeof next === 'object' && next !== null && !Array.isArray(next) ? next : {}) as Record<string, unknown>;
};
/** Put the properties written under a `with` row into `into`: `key value` lines, dotted keys, nested blocks and `item` lists. */
function readProps(rows: readonly Row[], into: Record<string, unknown>, problem: Problem): void {
    const listOf = (row: Row): unknown => {
        const kids = row.children;
        if (kids.length && kids.every(k => /^item(\s|$)/.test(k.text))) return kids.map(k => { const rest = k.text.slice(4).trim(); if (k.children.length) { const o: Record<string, unknown> = {}; readProps(k.children, o, problem); return o; } return scalar(rest); });
        return undefined;
    };
    for (const row of rows) {
        const k = token(row.text);
        if (!k || k.quoted) { problem(row.n, 'A property line is not understood and is ignored: ' + row.text.slice(0, 60)); continue; }
        const keys = k.value.split('.');
        if (keys.some(x => UNSAFE.has(x))) { problem(row.n, 'A property name is not allowed and is ignored: ' + k.value.slice(0, 40)); continue; }
        let at = into;
        for (const key of keys.slice(0, -1)) at = bag(at, key);
        const last = keys[keys.length - 1]!;
        if (k.rest.trim()) at[last] = scalar(k.rest);
        else if (row.children.length) {
            const list = listOf(row);
            if (list !== undefined) at[last] = list; else readProps(row.children, bag(at, last), problem);
        } else at[last] = {};
    }
}

const isConnector = (text: string): boolean => /^(connect|relation)\b/.test(text);

/** Read one `element` row (and the elements nested in it). */
function readElement(row: Row, problem: Problem, count: { relations: number }): SbnItem | undefined {
    const t = token(row.text.replace(/^element\s+/, ''));
    if (!t) { problem(row.n, 'An element line is not understood and is ignored'); return undefined; }
    const split = splitTitle(t.rest);
    const asMatch = /^\s*as\s+(.*)$/s.exec(split.head);
    const word = asMatch ? token(asMatch[1]!)?.value : undefined;
    const props: Record<string, unknown> = {};
    const children: SbnItem[] = [];
    for (const c of row.children) {
        if (c.text === 'with') readProps(c.children, props, problem);
        else if (/^element\s/.test(c.text)) { const child = readElement(c, problem, count); if (child) children.push(child); }
        else if (isConnector(c.text)) count.relations++;
        else problem(c.n, 'A line inside an element is not understood and is ignored: ' + c.text.slice(0, 60));
    }
    const header = split.title === undefined ? undefined : titleText(split.title);
    const title = header ?? (typeof props.title === 'string' ? props.title : undefined);
    const id = typeof props.id === 'string' ? props.id : t.value;
    const listed = Array.isArray(props.members) ? (props.members as unknown[]).map(m => typeof m === 'object' && m !== null ? String((m as { id?: unknown }).id ?? '') : String(m)) : [];
    const meta = typeof props.metadata === 'object' && props.metadata !== null && !Array.isArray(props.metadata) ? props.metadata as Record<string, unknown> : {};
    return { name: t.value, id, ...(title !== undefined ? { title } : {}), role: word || (children.length ? 'container' : 'object'), props, meta, children, members: [...children.map(c => c.id), ...listed], line: row.n };
}

const viewHeader = (row: Row): { name: string; profile: string; title?: string } => {
    const t = token(row.text.slice(4));
    const split = splitTitle(t ? t.rest : '');
    const asMatch = /^\s*as\s+(.*)$/s.exec(split.head);
    const title = split.title === undefined ? undefined : titleText(split.title);
    return { name: t?.value ?? '', profile: (asMatch ? token(asMatch[1]!)?.value : undefined) ?? '', ...(title !== undefined ? { title } : {}) };
};

/** The elements a view owns: those listed in its `selection.include` (from the elements written outside it), else those nested in it, else every one written outside it. */
function selectOwned<T extends { id: string }>(props: Record<string, unknown>, own: readonly T[], outside: readonly T[]): T[] {
    const sel = (props.selection as { include?: unknown } | undefined)?.include;
    if (Array.isArray(sel)) { const ids = new Set(sel.map(s => String((s as { id?: unknown }).id ?? s))); return outside.filter(e => ids.has(e.id)); }
    return [...(own.length ? own : outside)];
}

/**
 * Read the first view of one of the given diagram types from SBN text. Problems with the text, and any other views, are written to
 * `notes`; undefined when the text has no such view.
 */
export function readSbnView(text: string, profiles: readonly string[], notes: { problem(line: number, message: string): void }): SbnViewRead | undefined {
    const source = String(text ?? '');
    if (!source.trim()) { notes.problem(0, 'There is no SBN text'); return undefined; }
    const rows = rowsOf(source);
    const views = rows.filter(r => /^view\s/.test(r.text));
    if (!views.length) { notes.problem(0, 'The SBN text has no view'); return undefined; }
    let chosen: Row | undefined, header: ReturnType<typeof viewHeader> | undefined;
    for (const v of views) {
        const h = viewHeader(v);
        if (!chosen && profiles.includes(h.profile)) { chosen = v; header = h; }
        else notes.problem(v.n, `The view "${h.name}" (${h.profile || 'no diagram type'}) is not exported: one view is exported at a time (the first of the right type is used)`);
    }
    if (!chosen || !header) {
        notes.problem(0, `The SBN text has no ${profiles.join(' or ')} view`);
        return undefined;
    }
    const props: Record<string, unknown> = {};
    const count = { relations: 0 };
    const items: SbnItem[] = [];
    for (const c of chosen.children) {
        if (c.text === 'with') readProps(c.children, props, notes.problem);
        else if (/^element\s/.test(c.text)) { const item = readElement(c, notes.problem, count); if (item) items.push(item); }
        else if (isConnector(c.text)) count.relations++;
        else notes.problem(c.n, 'A line inside the view is not understood and is ignored: ' + c.text.slice(0, 60));
    }
    // A long-form view lists its elements in `selection.include`, written outside the view.
    if (Array.isArray((props.selection as { include?: unknown } | undefined)?.include)) {
        const outside: SbnItem[] = [];
        for (const r of rows) if (/^element\s/.test(r.text)) { const item = readElement(r, () => {}, { relations: 0 }); if (item) outside.push(item); }
        items.splice(0, items.length, ...selectOwned(props, items, outside));
    }
    return { profile: header.profile, name: header.name, ...(typeof props.title === 'string' ? { title: props.title } : header.title !== undefined ? { title: header.title } : {}), items, relations: count.relations };
}

/** Every view of the SBN text, with the elements of each (a long-form view lists them in `selection.include`), for the exporters that choose among views. */
export function readSbn(text: string): SbnRead {
    const problems: { line: number; message: string }[] = [];
    const problem: Problem = (line, message) => { problems.push({ line, message }); };
    const count = { relations: 0 };
    const flat = (items: readonly SbnItem[]): SbnElement[] => items.flatMap(i => [{ id: i.id, name: i.name, role: i.role, title: i.title ?? '', line: i.line, props: i.props, members: i.members }, ...flat(i.children)]);
    const topElements: SbnElement[] = [];
    const views: SbnView[] = [];
    for (const row of rowsOf(String(text ?? ''))) {
        if (/^view\s/.test(row.text)) {
            const h = viewHeader(row);
            const props: Record<string, unknown> = {};
            const own: SbnItem[] = [];
            for (const c of row.children) {
                if (c.text === 'with') readProps(c.children, props, problem);
                else if (/^element\s/.test(c.text)) { const item = readElement(c, problem, count); if (item) own.push(item); }
            }
            views.push({ id: typeof props.id === 'string' ? props.id : h.name, name: h.name, profile: h.profile, title: typeof props.title === 'string' ? props.title : h.title ?? '', line: row.n, props, elements: flat(own) });
        } else if (/^element\s/.test(row.text)) { const item = readElement(row, problem, count); if (item) topElements.push(...flat([item])); }
    }
    return { views: views.map(v => ({ ...v, elements: selectOwned(v.props, v.elements, topElements) })), problems };
}

/** A metadata value (in the bag of the diagram type) as text: strings as written, numbers and words as written; undefined when not written. */
export function field(item: SbnItem, bagName: string, key: string): string | undefined {
    const b = item.meta[bagName];
    if (typeof b !== 'object' || b === null) return undefined;
    const v = (b as Record<string, unknown>)[key];
    return typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : undefined;
}
