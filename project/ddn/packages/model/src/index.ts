import type { Json, Ref } from '../../types/src/core.js';
export type RecordValue = Record<string, Json>;
export interface Document extends RecordValue {
}
export interface BundleFile {
    location: string;
    document: Document;
}
export interface Bundle {
    version: 'ddn-next-1';
    entry: string;
    files: BundleFile[];
}
export type RecordKind = 'workarea' | 'definition' | 'view' | 'placement' | 'appearance' | 'data' | 'source' | 'asset' | 'template' | 'publication' | 'selection' | 'note';
export interface RecordEntry {
    file: string;
    kind: RecordKind;
    record: RecordValue;
    ref: Ref;
}
export const isRecord = (value: unknown): value is RecordValue => value !== null && typeof value === 'object' && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
export const asRecord = (value: unknown): RecordValue => isRecord(value) ? value : {};
export const asArray = (value: unknown): Json[] => Array.isArray(value) ? value as Json[] : [];
export const asString = (value: unknown, fallback = ''): string => typeof value === 'string' ? value : fallback;
export const recordRef = (file: string, record: RecordValue): Ref => ({ file, id: asString(record.id) });
export function normalizedFiles(value: unknown): BundleFile[] {
    if (!isRecord(value) || !Array.isArray(value.files))
        return [];
    return value.files.filter(x => isRecord(x) && typeof x.location === 'string' && isRecord(x.document)) as unknown as BundleFile[];
}
const scheme = /^[a-z][a-z0-9+.-]*:/i;
const hierarchical = /^[a-z][a-z0-9+.-]*:\//i;
function urlPath(value: string): string {
    const remainder = value.replace(scheme, '');
    return (remainder.startsWith('//') ? remainder.slice(2).replace(/^[^/?#]*/, '') : remainder).split(/[?#]/, 1)[0]!;
}
function checkUrlNamespace(path: string): void {
    let depth = 0;
    for (const part of path.split('/').slice(path.startsWith('/') ? 1 : 0)) {
        // URL resolution recognizes encoded dots, but must not silently clamp an escape at the root.
        const dot = part.replace(/%2e/gi, '.');
        if (dot === '.')
            continue;
        if (dot === '..') {
            if (!depth)
                throw new Error('Location escapes selected file namespace');
            depth--;
        }
        else
            depth++;
    }
}
/** Canonical identity only: selecting or fetching a location remains the host's responsibility. */
export function normalizeLocation(value: string, fromFile = ''): string {
    if (typeof value !== 'string' || !value || typeof fromFile !== 'string' || /[\u0000-\u001f\u007f]/.test(value + fromFile))
        throw new Error('Location must be nonempty text without control characters');
    value = value.replaceAll('\\', '/');
    fromFile = fromFile.replaceAll('\\', '/');
    if (scheme.test(value) && !hierarchical.test(value))
        return value;
    if (hierarchical.test(value) || scheme.test(fromFile)) {
        if (!scheme.test(value) && !hierarchical.test(fromFile))
            throw new Error('Relative reference needs a hierarchical file location');
        const base = scheme.test(value) ? undefined : new URL(normalizeLocation(fromFile));
        const path = urlPath(value);
        const resolvedPath = scheme.test(value) || value.startsWith('/') || !base ? path
            : path ? base.pathname.slice(0, base.pathname.lastIndexOf('/') + 1) + path : base.pathname;
        checkUrlNamespace(resolvedPath);
        // URL() trims surrounding ASCII spaces; quoted location spaces are authored path data.
        const resolved = new URL(value.replaceAll(' ', '%20'), base);
        if (resolved.host && (scheme.test(value) || value.startsWith('//')) && !/^(?:[a-z][a-z0-9+.-]*:)?\/\/[^/?#]+/i.test(value))
            throw new Error('Hierarchical URL authority must be explicit');
        if (resolved.hostname)
            resolved.hostname = resolved.hostname.toLowerCase();
        return resolved.href;
    }
    const base = fromFile.includes('/') ? fromFile.slice(0, fromFile.lastIndexOf('/') + 1) : '';
    const parts: string[] = [];
    for (const part of (value.startsWith('/') ? value : base + value).split('/')) {
        if (!part || part === '.')
            continue;
        if (part === '..') {
            if (!parts.length)
                throw new Error('Location escapes selected file namespace');
            parts.pop();
        }
        else
            parts.push(part.normalize('NFC'));
    }
    if (!parts.length)
        throw new Error('Location must not be empty');
    return (value.startsWith('/') || base.startsWith('/') ? '/' : '') + parts.join('/');
}
const collections: readonly [
    string,
    RecordKind
][] = [['definitions', 'definition'], ['views', 'view'], ['placements', 'placement'], ['appearances', 'appearance'], ['data', 'data'], ['sources', 'source'], ['assets', 'asset'], ['templates', 'template'], ['publications', 'publication'], ['selections', 'selection']];
interface FileRecords {
    records: RecordEntry[];
    byId: Map<string, RecordEntry[]>;
    byName: Map<string, RecordEntry[]>;
}
let recordScope: { bundle: unknown; records?: RecordEntry[]; files?: Map<string, FileRecords> } | undefined;
/** Run a phase that adds, removes and renames no records of `bundle`.
 *  Inside it, record listing and reference resolution for that bundle use
 *  one lazily built index instead of rescanning every record per lookup. */
export function withRecordIndex<T>(bundle: unknown, run: () => T): T {
    const previous = recordScope;
    recordScope = { bundle };
    try {
        return run();
    }
    finally {
        recordScope = previous;
    }
}
function scopedRecords(bundle: unknown): RecordEntry[] | undefined {
    if (!recordScope || recordScope.bundle !== bundle)
        return undefined;
    return recordScope.records ??= collectRecords(bundle);
}
function scopedFile(bundle: unknown, file: string): FileRecords | undefined {
    const records = scopedRecords(bundle);
    if (!records || !recordScope)
        return undefined;
    if (!recordScope.files) {
        const files = new Map<string, FileRecords>();
        const add = (map: Map<string, RecordEntry[]>, key: string, entry: RecordEntry): void => { const list = map.get(key); if (list) list.push(entry); else map.set(key, [entry]); };
        for (const entry of records) {
            let index = files.get(entry.file);
            if (!index)
                files.set(entry.file, index = { records: [], byId: new Map(), byName: new Map() });
            index.records.push(entry);
            if (typeof entry.record.id === 'string')
                add(index.byId, entry.record.id, entry);
            if (typeof entry.record.name === 'string')
                add(index.byName, entry.record.name.normalize('NFC'), entry);
        }
        recordScope.files = files;
    }
    return recordScope.files.get(file) ?? { records: [], byId: new Map(), byName: new Map() };
}
export function listRecords(bundle: unknown): RecordEntry[] {
    const scoped = scopedRecords(bundle);
    return scoped ? scoped.slice() : collectRecords(bundle);
}
function collectRecords(bundle: unknown): RecordEntry[] {
    const records: RecordEntry[] = [];
    for (const { location: file, document } of normalizedFiles(bundle)) {
        const add = (record: RecordValue, kind: RecordKind): void => {
            records.push({ file, kind, record, ref: recordRef(file, record) });
            for (const note of asArray(record.notes))
                if (isRecord(note))
                    records.push({ file, kind: 'note', record: note, ref: recordRef(file, note) });
        };
        if (isRecord(document.workarea))
            add(document.workarea, 'workarea');
        for (const [key, kind] of collections)
            for (const record of asArray(document[key]))
                if (isRecord(record))
                    add(record, kind);
    }
    return records;
}
export function resolveReference(bundle: unknown, fromFile: string, reference: unknown): RecordEntry | undefined {
    if (!isRecord(reference))
        return undefined;
    const file = asString(reference.file, fromFile);
    const id = asString(reference.id), name = asString(reference.name).normalize('NFC');
    if (!file || (!id && !name) || (reference.id !== undefined && !id) || (reference.name !== undefined && !name)
        || (reference.file !== undefined && typeof reference.file !== 'string'))
        return undefined;
    const indexed = scopedFile(bundle, file);
    const records = indexed ? indexed.records : listRecords(bundle).filter(x => x.file === file);
    const withId = (value: string): RecordEntry[] => indexed ? indexed.byId.get(value) ?? [] : records.filter(x => x.record.id === value);
    const byId = id ? withId(id) : [];
    const byName = name ? (indexed ? indexed.byName.get(name) ?? [] : records.filter(x => typeof x.record.name === 'string' && x.record.name.normalize('NFC') === name)) : [];
    if ((id && byId.length !== 1) || (name && byName.length !== 1))
        return undefined;
    if (id && name && byId[0] !== byName[0])
        return undefined;
    const target = id ? byId[0] : byName[0];
    if (!target?.ref.id || (!id && withId(target.ref.id).length !== 1))
        return undefined;
    return target;
}
export function findRecord(bundle: unknown, ref: Ref): RecordValue | undefined {
    return resolveReference(bundle, ref.file, { file: ref.file, id: ref.id })?.record;
}
export function getPath(value: unknown, path: string): Json | undefined {
    let current: unknown = value;
    for (const key of safePath(path))
        current = isRecord(current) ? current[key] : undefined;
    return current as Json | undefined;
}
export function safePath(path: string): string[] {
    const parts = path.split('.');
    if (parts.some(x => !x || ['__proto__', 'constructor', 'prototype'].includes(x)))
        throw new Error('Unsafe or empty property path');
    return parts;
}
export function setPath(record: RecordValue, path: string, value: Json | undefined): void {
    const parts = safePath(path);
    let current = record;
    for (const key of parts.slice(0, -1)) {
        if (!isRecord(current[key]))
            current[key] = {};
        current = current[key] as RecordValue;
    }
    const key = parts[parts.length - 1]!;
    if (value === undefined)
        delete current[key];
    else
        current[key] = value;
}
export function canonicalJson(value: unknown): string {
    if (Array.isArray(value))
        return '[' + value.map(canonicalJson).join(',') + ']';
    if (isRecord(value))
        return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonicalJson(value[k])).join(',') + '}';
    return JSON.stringify(value) ?? 'null';
}
