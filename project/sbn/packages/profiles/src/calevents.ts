/**
 * calendar.events@1 (catalogue C141, "Timelines and calendar views"): a calendar of one month that names things, shared by the verifier and the renderer. Every entry is an object with x_calevent (id, title, start, end, kind, status, link);
 * four view options (month, week_start, language, today) place and label the month. Everything is whole-day arithmetic on dates written year-month-day (no clock, no time zone, no locale): the grid of weeks, the pieces of each entry
 * within each week row (a bar split at the end of the week), the lane of each piece (first fit) and the "+k more" of a cell are computed here from what was written. The rules, the order and the bounds are in
 * standard/codex/CALENDAR-EVENTS-RULES.md. Nothing is scheduled, levelled, suggested or executed, and the id and the link are data: they are kept and never drawn as an identifier.
 */
/** At most this many entries are counted; the others are an error and are not drawn. */
export const CAL_MAX_ENTRIES = 120;
/** The number of lines of one day cell. When a week row needs more lanes than this, the last line of a cell holds "+k more". */
export const CAL_LINES = 4;
export const CAL_WEEK_STARTS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export const CAL_LANGUAGES = ['en', 'cs', 'de', 'es', 'fr', 'hi', 'id', 'it', 'ja', 'ko', 'pa', 'pl', 'pt-BR', 'ru', 'sv', 'zh-Hans', 'zh-Hant'] as const;
/** The weekday names of the header, Monday first (English for every language: open point of the rules). */
export const CAL_WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
/** The colours of the kinds, in order of first appearance (rendering-chart-common.md, section 5); an entry with no kind has the neutral colour. */
export const CAL_PALETTE = ['#337DB7', '#34976E', '#AC6538', '#8259B1', '#967421', '#347D8E', '#AC5573'] as const;
export const CAL_NEUTRAL = '#64748B';
export type CalMark = '' | 'planned' | 'active' | 'done' | 'cancelled' | 'other';
export interface CalEntryInput { readonly key: string; readonly title?: unknown; readonly elementTitle?: unknown; readonly id?: unknown; readonly start?: unknown; readonly end?: unknown; readonly kind?: unknown; readonly status?: unknown; readonly link?: unknown }
export interface CalOptions { readonly month?: unknown; readonly week_start?: unknown; readonly language?: unknown; readonly today?: unknown }
export type CalCode = 'DDN-CALENDAR-MONTH' | 'DDN-CALENDAR-DATE' | 'DDN-CALENDAR-ORDER' | 'DDN-CALENDAR-NAME' | 'DDN-CALENDAR-OPTION' | 'DDN-CALENDAR-DUPLICATE' | 'DDN-CALENDAR-LIMIT' | 'DDN-CALENDAR-EMPTY';
/** `error` marks a wrong value; `incomplete` marks a missing one (a warning while drafting, an error in a review); any other issue is a warning. An issue with no key belongs to the whole view. */
export interface CalIssue { readonly code: CalCode; readonly message: string; readonly key?: string | undefined; readonly error?: boolean | undefined; readonly incomplete?: boolean | undefined }
export interface CalKind { readonly name: string; readonly colour: string; readonly none: boolean }
export interface CalMarkUse { readonly mark: Exclude<CalMark, ''>; readonly name: string }
export interface CalEntry {
    readonly key: string; readonly number: number; readonly title: string;
    /** The id as written: data for the program that reads the file, never drawn. */
    readonly id: string; readonly link: string; readonly kindName: string; readonly statusName: string;
    /** The index in `kinds` and the mark of the status. */
    readonly kind: number; readonly mark: CalMark;
    /** The first and the last day (inclusive) as day numbers (days since 1970-01-01), and as written year-month-day. */
    readonly start: number; readonly last: number; readonly startText: string; readonly lastText: string;
}
export interface CalPiece { readonly entry: number; readonly c0: number; readonly c1: number; readonly lane: number; readonly contL: boolean; readonly contR: boolean }
export interface CalRow { readonly first: number; readonly pieces: readonly CalPiece[]; readonly lanes: number; /** For each of the 7 columns, the number of pieces hidden in "+k more" (0 when none). */ readonly more: readonly number[] }
export interface CalResult {
    /** The month shown (month 0 to 11), or undefined when there is nothing to show. */
    readonly month: { readonly year: number; readonly month: number } | undefined;
    readonly language: string; readonly weekStart: number; readonly today: number | undefined;
    readonly first: number; readonly days: number; readonly offset: number; readonly rows: readonly CalRow[];
    readonly entries: readonly CalEntry[]; readonly kinds: readonly CalKind[]; readonly marks: readonly CalMarkUse[];
    readonly outside: number; readonly notDrawn: readonly string[]; readonly issues: readonly CalIssue[];
}

const clean = (v: unknown): string => typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
const same = (t: string): string => t.trim().toLowerCase().replace(/\s+/g, ' ');
const written = (v: unknown): string => v === undefined || v === null ? '' : typeof v === 'string' ? v.trim() : String(v);
const pad = (n: number, width: number): string => String(n).padStart(width, '0');
const floor = Math.floor;
const leap = (y: number): boolean => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
/** The number of days of a month (month 1 to 12) of a year. */
export const calDaysIn = (y: number, m: number): number => [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]!;
/** The day number (days since 1970-01-01) of a civil date. */
export function calDay(y: number, m: number, d: number): number {
    const yy = m <= 2 ? y - 1 : y, era = floor(yy / 400), yoe = yy - era * 400, doy = floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1, doe = yoe * 365 + floor(yoe / 4) - floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
}
/** The civil date [year, month 1 to 12, day] of a day number. */
export function calCivil(day: number): [number, number, number] {
    const z = day + 719468, era = floor(z / 146097), doe = z - era * 146097, yoe = floor((doe - floor(doe / 1460) + floor(doe / 36524) - floor(doe / 146096)) / 365), doy = doe - (365 * yoe + floor(yoe / 4) - floor(yoe / 100)), mp = floor((5 * doy + 2) / 153);
    const d = doy - floor((153 * mp + 2) / 5) + 1, m = mp + (mp < 10 ? 3 : -9);
    return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, d];
}
/** A day number as year-month-day. */
export function calIso(day: number): string { const [y, m, d] = calCivil(day); return `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}`; }
/** The weekday of a day number, Monday 0 to Sunday 6 (1970-01-01 was a Thursday). */
export const calWeekday = (day: number): number => (((day + 3) % 7) + 7) % 7;
/** A date written year-month-day that is a real calendar day, as a day number; undefined otherwise. */
export function calParseDate(v: unknown): number | undefined {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof v === 'string' ? v.trim() : '');
    if (!m) return undefined;
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    return mo >= 1 && mo <= 12 && d >= 1 && d <= calDaysIn(y, mo) ? calDay(y, mo, d) : undefined;
}
/** A month written year-month with a month of 1 to 12; undefined otherwise. */
export function calParseMonth(v: unknown): { year: number; month: number } | undefined {
    const m = /^(\d{4})-(\d{2})$/.exec(typeof v === 'string' ? v.trim() : '');
    return m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? { year: Number(m[1]), month: Number(m[2]) - 1 } : undefined;
}
/** "3 entries", "1 entry". */
export const calCount = (n: number): string => `${n} ${n === 1 ? 'entry' : 'entries'}`;
const markOf = (status: string): CalMark => { const s = same(status); return s === '' ? '' : s === 'planned' || s === 'active' || s === 'done' || s === 'cancelled' ? s : 'other'; };

export function computeCalendar(entriesIn: readonly CalEntryInput[], options: CalOptions): CalResult {
    const issues: CalIssue[] = [], add = (code: CalCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    const notDrawn: string[] = [];
    // The options.
    let language = 'en', weekStart = 0, today: number | undefined;
    const lang = written(options.language), ws = written(options.week_start), todayRaw = written(options.today);
    if (lang) { if ((CAL_LANGUAGES as readonly string[]).includes(lang)) language = lang; else add('DDN-CALENDAR-OPTION', `language must be one of the interface languages, not ${lang}: English is used`, undefined, true); }
    if (ws) { const i = (CAL_WEEK_STARTS as readonly string[]).indexOf(ws); if (i >= 0) weekStart = i; else add('DDN-CALENDAR-OPTION', `week_start must be one of the seven days written in lower case, not ${ws}: monday is used`, undefined, true); }
    if (todayRaw) { today = calParseDate(options.today); if (today === undefined) add('DDN-CALENDAR-OPTION', `today must be a date as year-month-day, not ${todayRaw}: no day is marked`, undefined, true); }
    // The entries: the limit, the dates, the order of the dates.
    const total = entriesIn.length, counted = entriesIn.slice(0, CAL_MAX_ENTRIES);
    if (total > CAL_MAX_ENTRIES) { add('DDN-CALENDAR-LIMIT', `${total} entries are written: the limit is ${CAL_MAX_ENTRIES}, the other ${total - CAL_MAX_ENTRIES} are not drawn`, undefined, true); notDrawn.push(`${calCount(total - CAL_MAX_ENTRIES)} past the limit of ${CAL_MAX_ENTRIES}, not drawn`); }
    interface Placed { readonly input: CalEntryInput; readonly number: number; readonly title: string; readonly start: number; readonly last: number }
    const placed: Placed[] = [], ids = new Set<string>();
    counted.forEach((e, i) => {
        const number = i + 1, raw = clean(e.title) || clean(e.elementTitle), title = raw || `Entry ${number}`;
        if (!raw) add('DDN-CALENDAR-NAME', `Entry ${number} has no title`, e.key);
        const id = clean(e.id);
        if (id) { if (ids.has(id)) add('DDN-CALENDAR-DUPLICATE', `Two entries have the id ${id}`, e.key); else ids.add(id); }
        const sRaw = written(e.start), eRaw = written(e.end);
        let start: number | undefined, end: number | undefined, ok = true;
        if (!sRaw) { add('DDN-CALENDAR-DATE', `${title} has no start`, e.key, false, true); notDrawn.push(`${title}: no start written, not drawn`); ok = false; }
        else if ((start = calParseDate(e.start)) === undefined) { add('DDN-CALENDAR-DATE', `The start of ${title} must be a date as year-month-day, not ${sRaw}`, e.key, true); notDrawn.push(`${title}: the start ${sRaw} is not a date, not drawn`); ok = false; }
        if (eRaw && (end = calParseDate(e.end)) === undefined) { add('DDN-CALENDAR-DATE', `The end of ${title} must be a date as year-month-day, not ${eRaw}`, e.key, true); notDrawn.push(`${title}: the end ${eRaw} is not a date, not drawn`); ok = false; }
        if (ok && start !== undefined && end !== undefined && end <= start) { add('DDN-CALENDAR-ORDER', `The end ${calIso(end)} of ${title} is not after its start ${calIso(start)}: the end is the first day after the entry`, e.key, true); notDrawn.push(`${title}: the end ${calIso(end)} is not after the start ${calIso(start)}, not drawn`); ok = false; }
        if (ok && start !== undefined) placed.push({ input: e, number, title, start, last: end === undefined ? start : end - 1 });
    });
    if (!total) add('DDN-CALENDAR-EMPTY', 'No entry is written');
    // The month: the option, or the month of the earliest start.
    let month: { year: number; month: number } | undefined;
    const monthRaw = written(options.month);
    if (monthRaw) { month = calParseMonth(options.month); if (!month) add('DDN-CALENDAR-MONTH', `month must be written year-month with a month from 01 to 12, for example 2026-03, not ${monthRaw}`, undefined, true); }
    if (!month && placed.length) { const [y, m] = calCivil(Math.min(...placed.map(p => p.start))); month = { year: y, month: m - 1 }; }
    if (!month) return { month: undefined, language, weekStart, today, first: 0, days: 0, offset: 0, rows: [], entries: [], kinds: [], marks: [], outside: 0, notDrawn, issues };
    const first = calDay(month.year, month.month + 1, 1), days = calDaysIn(month.year, month.month + 1), end = first + days - 1;
    const offset = (((calWeekday(first) - weekStart) % 7) + 7) % 7, weeks = Math.ceil((offset + days) / 7);
    // The entries of the month, their kinds and their marks.
    const kinds: CalKind[] = [], marks: CalMarkUse[] = [], entries: CalEntry[] = [];
    let outside = 0, named = 0;
    for (const p of placed) {
        if (p.last < first || p.start > end) { outside++; continue; }
        const kindName = clean(p.input.kind), statusName = clean(p.input.status), mark = markOf(statusName);
        let kind = kinds.findIndex(k => (kindName === '' ? k.none : !k.none && same(k.name) === same(kindName)));
        if (kind < 0) { kinds.push(kindName === '' ? { name: 'no kind', colour: CAL_NEUTRAL, none: true } : { name: kindName, colour: CAL_PALETTE[named++ % CAL_PALETTE.length]!, none: false }); kind = kinds.length - 1; }
        if (mark !== '' && !marks.some(m => m.mark === mark && (mark !== 'other' || same(m.name) === same(statusName)))) marks.push({ mark, name: mark === 'other' ? statusName : mark });
        entries.push({ key: p.input.key, number: p.number, title: p.title, id: clean(p.input.id), link: clean(p.input.link), kindName, statusName, kind, mark, start: p.start, last: p.last, startText: calIso(p.start), lastText: calIso(p.last) });
    }
    // The pieces of each week row: the part of an entry inside the row, sorted by first column, longer first, then the order written; first-fit lanes; the lines beyond the last visible one are counted in "+k more".
    const rows: CalRow[] = [];
    for (let r = 0; r < weeks; r++) {
        const rowFirst = first - offset + 7 * r, raw: { entry: number; c0: number; c1: number; contL: boolean; contR: boolean }[] = [];
        entries.forEach((e, i) => {
            const a = Math.max(e.start, first, rowFirst), b = Math.min(e.last, end, rowFirst + 6);
            if (a <= b) raw.push({ entry: i, c0: a - rowFirst, c1: b - rowFirst, contL: a > e.start, contR: b < e.last });
        });
        raw.sort((p, q) => p.c0 - q.c0 || (q.c1 - q.c0) - (p.c1 - p.c0) || p.entry - q.entry);
        const free: number[][] = [], laned = raw.map(p => {
            let lane = 0; while (free[lane] && free[lane]!.some(c => c >= p.c0 && c <= p.c1)) lane++;
            (free[lane] ??= []).push(...Array.from({ length: p.c1 - p.c0 + 1 }, (_, k) => p.c0 + k));
            return { ...p, lane };
        });
        const lanes = free.length, more = new Array<number>(7).fill(0), pieces: CalPiece[] = [];
        for (const p of laned) {
            if (lanes <= CAL_LINES || p.lane < CAL_LINES - 1) pieces.push(p); else for (let c = p.c0; c <= p.c1; c++) more[c]!++;
        }
        rows.push({ first: rowFirst, pieces, lanes, more });
    }
    return { month, language, weekStart, today, first, days, offset, rows, entries, kinds, marks, outside, notDrawn, issues };
}
