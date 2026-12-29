// Reading DDN text for the exporters (DDN to another file format).
// This is NOT the DDN parser. The language package's decoder is the parser, but bundling it into the converter pack added about
// 540 KB raw and 130 KB gzip (the page then measured 257,332 gzip against its 196,608 limit), so the exporters use this small reader of
// the part of the language the DDN they export is written in: `view`, `element` (nested, with or without `as role` and `: title`),
// `connect` (counted), `with` property blocks (nested keys or dotted paths, quoted or plain values) and `//` comments.
// A line it does not understand is reported, never guessed. A test compares it with the real decoder on every sample.
import type { ConversionNote } from './common.js';

/** The result of an export: the file's text, and what the file could not hold or had to be filled in for. */
export interface TextExport {
    /** The file's text. Empty when nothing could be exported. */
    readonly text: string;
    /** The target format, for example "ids" or "xes". */
    readonly format: string;
    /** The DDN diagram type the export read, for example "bim.requirements@1". */
    readonly profile?: string;
    /** `line` is the line of the DDN text the note is about (0 when it is about the whole file). */
    readonly report: readonly ConversionNote[];
}

export interface DdnItem {
    readonly name: string;
    readonly title?: string;
    readonly role: string;
    readonly meta: Readonly<Record<string, unknown>>;
    readonly children: DdnItem[];
    readonly line: number;
}
export interface DdnViewRead {
    readonly profile: string;
    readonly name: string;
    readonly title?: string;
    /** The elements written directly in the view, in the order written (an element inside a container is in `children`). */
    readonly items: DdnItem[];
    /** Connectors and the like in the view. */
    readonly relations: number;
}

interface Row { readonly n: number; readonly indent: number; readonly text: string; readonly children: Row[] }

/** Read one scalar token or quoted text from the start of `text`; returns the value and the rest. */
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

function rowsOf(source: string, problem: (line: number, message: string) => void): Row[] {
    const root: Row = { n: 0, indent: -1, text: '', children: [] };
    const stack: Row[] = [root];
    source.replace(/^﻿/, '').split(/\r\n|\r|\n/).forEach((raw, i) => {
        if (!raw.trim() || raw.trimStart().startsWith('//')) return;
        const indent = raw.length - raw.trimStart().length + (raw.slice(0, raw.length - raw.trimStart().length).split('\t').length - 1) * 3;
        const row: Row = { n: i + 1, indent, text: raw.trim(), children: [] };
        while (stack.length > 1 && stack[stack.length - 1]!.indent >= indent) stack.pop();
        stack[stack.length - 1]!.children.push(row);
        stack.push(row);
    });
    void problem;
    return root.children;
}

/** Put the properties written under a `with` row into `into` (nested keys, dotted paths, quoted or plain values). */
function readProps(rows: Row[], into: Record<string, unknown>, path: string[], problem: (line: number, message: string) => void): void {
    for (const row of rows) {
        const k = token(row.text);
        if (!k || k.quoted) { problem(row.n, 'A property line is not understood and is ignored: ' + row.text.slice(0, 60)); continue; }
        const keys = [...path, ...k.value.split('.')];
        if (k.rest.trim()) {
            let bag = into;
            for (const key of keys.slice(path.length, -1)) { const next = bag[key]; bag = (bag[key] = typeof next === 'object' && next !== null ? next : {}) as Record<string, unknown>; }
            bag[keys[keys.length - 1]!] = scalar(k.rest);
        } else {
            let bag = into;
            for (const key of keys.slice(path.length)) { const next = bag[key]; bag = (bag[key] = typeof next === 'object' && next !== null && !Array.isArray(next) ? next : {}) as Record<string, unknown>; }
            if (row.children.length) readProps(row.children, bag, [], problem);
        }
    }
}

/**
 * Read the first view of one of the given diagram types from DDN text. Problems with the text, and any other views, are written to
 * `notes`; undefined when the text has no such view.
 */
export function readDdnView(text: string, profiles: readonly string[], notes: { problem(line: number, message: string): void }): DdnViewRead | undefined {
    const source = String(text ?? '');
    if (!source.trim()) { notes.problem(0, 'There is no DDN text'); return undefined; }
    const rows = rowsOf(source, notes.problem);
    const views = rows.filter(r => /^view\s/.test(r.text));
    if (!views.length) { notes.problem(0, 'The DDN text has no view'); return undefined; }
    let chosen: Row | undefined, profile = '', name = '';
    for (const v of views) {
        const t = token(v.text.slice(4));
        const rest = t ? splitTitle(t.rest).head : '';
        const p = /^\s*as\s+(\S+)/.exec(rest)?.[1] ?? '';
        if (!chosen && profiles.includes(p)) { chosen = v; profile = p; name = t?.value ?? ''; }
        else notes.problem(v.n, `The view "${t?.value ?? ''}" (${p || 'no diagram type'}) is not exported: one view is exported at a time (the first of the right type is used)`);
    }
    if (!chosen) {
        notes.problem(0, `The DDN text has no ${profiles.join(' or ')} view`);
        return undefined;
    }
    const props: Record<string, unknown> = {};
    let relations = 0;
    const element = (row: Row): DdnItem | undefined => {
        const t = token(row.text.replace(/^element\s+/, ''));
        if (!t) { notes.problem(row.n, 'An element line is not understood and is ignored'); return undefined; }
        const split = splitTitle(t.rest);
        const role = /^\s*as\s+(\S+)/.exec(split.head)?.[1];
        const title = split.title === undefined ? undefined : titleText(split.title);
        const meta: Record<string, unknown> = {};
        const children: DdnItem[] = [];
        for (const c of row.children) {
            if (c.text === 'with') { const bag: Record<string, unknown> = {}; readProps(c.children, bag, [], notes.problem); if (typeof bag.metadata === 'object' && bag.metadata) Object.assign(meta, bag.metadata); }
            else if (/^element\s/.test(c.text)) { const child = element(c); if (child) children.push(child); }
            else if (/^(connect|relation)\b/.test(c.text)) relations++;
            else notes.problem(c.n, 'A line inside an element is not understood and is ignored: ' + c.text.slice(0, 60));
        }
        return { name: t.value, ...(title !== undefined ? { title } : {}), role: role ?? (children.length ? 'container' : 'object'), meta, children, line: row.n };
    };
    const items: DdnItem[] = [];
    for (const c of chosen.children) {
        if (c.text === 'with') readProps(c.children, props, [], notes.problem);
        else if (/^element\s/.test(c.text)) { const item = element(c); if (item) items.push(item); }
        else if (/^(connect|relation)\b/.test(c.text)) relations++;
        else notes.problem(c.n, 'A line inside the view is not understood and is ignored: ' + c.text.slice(0, 60));
    }
    return { profile, name, ...(typeof props.title === 'string' ? { title: props.title } : {}), items, relations };
}

/** A metadata value (in the bag of the diagram type) as text: strings as written, numbers and words as written; undefined when not written. */
export function field(item: DdnItem, bag: string, key: string): string | undefined {
    const b = item.meta[bag];
    if (typeof b !== 'object' || b === null) return undefined;
    const v = (b as Record<string, unknown>)[key];
    return typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : undefined;
}
