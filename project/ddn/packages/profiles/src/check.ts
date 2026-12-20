/**
 * check.sheet@1 (catalogue C065): the columns, the cells, the totals and the checks of one check sheet, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: the view option check_columns (the column labels, comma separated, as written), and the rows (objects, optionally with x_check.kind category,
 * a group, a note and counts of the form "Label:number, Label:number"). A sheet records what was written: it is not a spreadsheet (no formulas, no cell references), it never sorts, orders
 * by size, computes a percentage or an average, and never claims that an observer or a measurement was reliable. The only derived values are the total of each row, the total of each column,
 * the grand total (plain sums) and the caption "c categories, k columns, n observations". The rules are in standard/codex/CHECK-RULES.md.
 */

export const CHECK_KIND = 'category';

export interface CheckRowInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly group?: unknown; readonly note?: unknown; readonly counts?: unknown }
export type CheckCode = 'DDN-CHECK-COLUMNS' | 'DDN-CHECK-COUNTS' | 'DDN-CHECK-DUPLICATE' | 'DDN-CHECK-KIND' | 'DDN-CHECK-EMPTY';
/** `incomplete` marks something that is only missing (the columns): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. An issue with no key belongs to the whole view. */
export interface CheckIssue { readonly code: CheckCode; readonly message: string; readonly key?: string | undefined; readonly incomplete?: boolean | undefined; readonly error?: boolean | undefined }

export interface CheckRow {
    readonly key: string;
    readonly title: string;
    /** The group text as written ('' when none). */
    readonly group: string;
    readonly note: string;
    /** For each column, the sum of the numbers written for it in this row; undefined when no number was written for the column. */
    readonly cells: readonly (number | undefined)[];
    /** The plain sum of the cells; undefined when the row has no number written at all. */
    readonly total: number | undefined;
    /** The counts parts that did not read, as written. */
    readonly notRead: readonly string[];
    /** The counts parts that read but name no column of the sheet, as written. */
    readonly offSheet: readonly string[];
}
export interface CheckResult {
    /** The column labels as drawn: the first spelling of each. */
    readonly columns: readonly string[];
    readonly rows: readonly CheckRow[];
    /** The plain sum of each column; undefined when no number was written in the column. */
    /** The labels of check_columns that repeat an earlier label (ignoring case), as written: they are not drawn as columns. */
    readonly repeated: readonly string[];
    readonly columnTotals: readonly (number | undefined)[];
    /** The plain sum of everything; undefined when no number was written on the sheet. */
    readonly grand: number | undefined;
    readonly issues: readonly CheckIssue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
export const same = (text: string): string => text.trim().toLowerCase().replace(/\s+/g, ' ');
const NUMBER = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;
export interface CheckCount { readonly label: string; readonly value: number; /** The part as written (trimmed). */ readonly part: string }
export interface CheckParsed { readonly counts: readonly CheckCount[]; readonly bad: readonly string[] }
/** Parses a counts text "Label:number, Label:number": split at commas, each part split at its last colon, the label before it and the number after it. A part that is not of that form, or whose number is not a finite non-negative whole number (up to 9007199254740991), is returned in `bad` (as written) and left out. */
export function checkParseCounts(value: unknown): CheckParsed {
    const text = clean(value), counts: CheckCount[] = [], bad: string[] = [];
    if (text) for (const raw of text.split(',')) {
        const part = raw.trim(), colon = part.lastIndexOf(':'), label = part.slice(0, colon).trim(), number = part.slice(colon + 1).trim();
        if (colon > 0 && label && NUMBER.test(number) && Number.isSafeInteger(Number(number)) && Number(number) >= 0) counts.push({ label, value: Number(number), part }); else bad.push(part);
    }
    return { counts, bad };
}
/** The labels of a check_columns text: split at the commas, trimmed, the empty parts left out, as written. */
export function checkParseColumns(value: unknown): string[] { return clean(value).split(',').map(p => p.trim()).filter(Boolean); }

export function computeCheck(rowsIn: readonly CheckRowInput[], columnsIn?: unknown): CheckResult {
    const issues: CheckIssue[] = [];
    const add = (code: CheckCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    for (const r of rowsIn) { const kind = clean(r.kind); if (kind && kind !== CHECK_KIND) add('DDN-CHECK-KIND', 'The kind of a row must be category', r.key, true); }
    const parsed = rowsIn.map(r => checkParseCounts(r.counts));
    // The columns: the labels of check_columns when it is written (each label once), otherwise the labels of the counts in order of first appearance.
    const written = checkParseColumns(columnsIn), columns: string[] = [], repeated: string[] = [], seen = new Set<string>();
    if (written.length) {
        for (const label of written) { const n = same(label); if (seen.has(n)) { repeated.push(label); add('DDN-CHECK-DUPLICATE', `The column ${label} is written twice`); } else { seen.add(n); columns.push(label); } }
    } else {
        for (const p of parsed) for (const c of p.counts) { const n = same(c.label); if (!seen.has(n)) { seen.add(n); columns.push(c.label); } }
    }
    const index = new Map(columns.map((c, i) => [same(c), i] as const));
    const titles = new Set<string>();
    const rows: CheckRow[] = rowsIn.map((r, i) => {
        const title = clean(r.title), group = clean(r.group), id = same(title) + '\0' + same(group);
        if (titles.has(id)) add('DDN-CHECK-DUPLICATE', `Two categories have the same title and group: ${title}`, r.key); else titles.add(id);
        const sums: (number | undefined)[] = columns.map(() => undefined), seenHere = new Set<string>(), offSheet: string[] = [], dup = new Set<string>();
        if (parsed[i]!.bad.length) add('DDN-CHECK-COUNTS', 'Counts must read Label:number with a whole number that is not negative', r.key, true);
        const unmatched = new Set<string>();
        for (const c of parsed[i]!.counts) {
            const n = same(c.label), at = index.get(n);
            if (at === undefined) { offSheet.push(c.part); if (!unmatched.has(n)) { unmatched.add(n); add('DDN-CHECK-COUNTS', `Count for a column that is not on the sheet: ${c.label}`, r.key, true); } continue; }
            if (seenHere.has(n) && !dup.has(n)) { dup.add(n); add('DDN-CHECK-DUPLICATE', `The column ${c.label} is counted twice in one row; the numbers are added`, r.key); }
            seenHere.add(n); sums[at] = (sums[at] ?? 0) + c.value;
        }
        const any = sums.some(s => s !== undefined);
        return { key: r.key, title, group, note: clean(r.note), cells: sums, total: any ? sums.reduce<number>((a, s) => a + (s ?? 0), 0) : undefined, notRead: parsed[i]!.bad, offSheet };
    });
    const columnTotals = columns.map((_, c) => { const values = rows.map(r => r.cells[c]).filter((v): v is number => v !== undefined); return values.length ? values.reduce((a, v) => a + v, 0) : undefined; });
    const all = rows.map(r => r.total).filter((v): v is number => v !== undefined);
    if (!rows.length) add('DDN-CHECK-EMPTY', 'No category is written');
    if (!columns.length) add('DDN-CHECK-COLUMNS', 'No column can be determined: write check_columns or counts', undefined, false, true);
    return { columns, rows, repeated, columnTotals, grand: all.length ? all.reduce((a, v) => a + v, 0) : undefined, issues };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "3 categories, 4 columns, 21 observations" ("1 category", "1 column", "1 observation" when the number is 1). n is the grand total (0 when nothing is counted). */
export const checkCaption = (categories: number, columns: number, observations: number): string => `${plural(categories, 'category', 'categories')}, ${plural(columns, 'column', 'columns')}, ${plural(observations, 'observation', 'observations')}`;
/** A count as drawn: the digits of the whole number. */
export const checkNumber = (value: number): string => String(value);

/** The tally marks of a whole number n from 1 to 20: g = floor(n / 5) full groups and r = n mod 5 further single strokes. Geometry, relative to the left end `x0` of the block and its top `y0`. */
export const TALLY_HEIGHT = 16, TALLY_STROKE_GAP = 6, TALLY_GROUP_PITCH = 30, TALLY_OVERSHOOT = 3;
export interface TallyStroke { readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number }
export function tallyStrokes(n: number, x0: number, y0: number): TallyStroke[] {
    const strokes: TallyStroke[] = [], groups = Math.floor(n / 5), rest = n % 5;
    for (let g = 0; g < groups; g++) {
        const ox = x0 + TALLY_GROUP_PITCH * g;
        for (let j = 0; j < 4; j++) strokes.push({ x1: ox + TALLY_STROKE_GAP * j, y1: y0, x2: ox + TALLY_STROKE_GAP * j, y2: y0 + TALLY_HEIGHT });
        strokes.push({ x1: ox - TALLY_OVERSHOOT, y1: y0 + TALLY_HEIGHT - 3, x2: ox + 3 * TALLY_STROKE_GAP + TALLY_OVERSHOOT, y2: y0 + 3 });
    }
    for (let j = 0; j < rest; j++) { const x = x0 + TALLY_GROUP_PITCH * groups + TALLY_STROKE_GAP * j; strokes.push({ x1: x, y1: y0, x2: x, y2: y0 + TALLY_HEIGHT }); }
    return strokes;
}
/** The width of the ink of the tally of n (1 to 20), measured from the left end of the first stroke `x0`: the last stroke or the end of the last diagonal. The diagonal overshoots to the left of its group by TALLY_OVERSHOOT. */
export function tallyWidth(n: number): number {
    const groups = Math.floor(n / 5), rest = n % 5;
    if (rest) return TALLY_GROUP_PITCH * groups + TALLY_STROKE_GAP * (rest - 1);
    return TALLY_GROUP_PITCH * (groups - 1) + 3 * TALLY_STROKE_GAP + TALLY_OVERSHOOT;
}
