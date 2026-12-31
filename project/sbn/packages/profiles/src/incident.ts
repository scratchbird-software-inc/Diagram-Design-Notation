/**
 * incident.timeline@1 (catalogue C109): the order, the checks and the summary figures of an incident timeline, shared by the verifier and
 * the renderer. Everything comes from what the people involved wrote: entries with a time, a kind, who, a state and a runbook. Nothing is
 * inferred and no cause is asserted. The rules are in standard/codex/INCIDENT-RULES.md.
 *
 * A time is written `YYYY-MM-DDTHH:MM`, optionally with seconds (and a fraction) and an offset (`Z` or `+HH:MM`/`-HH:MM`); a space may stand
 * for the `T`. It is read by this module's own arithmetic (never by the machine's date functions, so the answer does not depend on the
 * machine's time zone). A time with an offset is a fixed instant; a time with none is read as if it were UTC, for ordering and for the minute
 * counts only: nothing is converted for display, and the text is always shown as written. (The date parser of the presentation package is not
 * used: that package imports this one.)
 */

export type IncidentKind = 'detected' | 'update' | 'hypothesis' | 'action' | 'mitigated' | 'resolved';
export type IncidentState = 'open' | 'confirmed' | 'rejected' | 'done';
export const INCIDENT_KINDS: readonly IncidentKind[] = ['detected', 'update', 'hypothesis', 'action', 'mitigated', 'resolved'];
/** The states each kind may have; the other kinds have none. */
export const INCIDENT_STATES: Readonly<Partial<Record<IncidentKind, readonly IncidentState[]>>> = { hypothesis: ['open', 'confirmed', 'rejected'], action: ['open', 'done'] };

export interface IncidentEntryInput { readonly key: string; readonly title: string; readonly time?: unknown; readonly kind?: unknown; readonly who?: unknown; readonly state?: unknown; readonly runbook?: unknown }
/** `incomplete` marks something that is only missing (a time, a kind): a warning while the file is a draft, an error in a review. */
export interface IncidentIssue { readonly code: 'DDN-INCIDENT-TIME' | 'DDN-INCIDENT-ORDER' | 'DDN-INCIDENT-KIND' | 'DDN-INCIDENT-STATE' | 'DDN-INCIDENT-NOBEGIN'; readonly message: string; readonly key?: string; readonly incomplete?: boolean }
export interface IncidentEntry {
    readonly key: string;
    readonly title: string;
    /** The time as written (trimmed), or '' when none was written. */
    readonly timeText: string;
    /** Milliseconds since 1970-01-01T00:00Z; undefined when the time is missing or cannot be read. */
    readonly instant?: number;
    /** The kind when it is one of the six; otherwise undefined, with `kindText` holding what was written ('' when nothing). */
    readonly kind?: IncidentKind;
    readonly kindText: string;
    readonly who: string;
    /** The state when it is valid for the kind; otherwise undefined. */
    readonly state?: IncidentState;
    readonly runbook: string;
}
export interface IncidentSummary {
    /** All the entries, including those whose time cannot be read. */
    readonly count: number;
    /** Whole minutes (rounded down) from the first detected entry to the first mitigated, and to the first resolved; undefined (n/a) when either is missing, unreadable, or earlier than the detected one. */
    readonly toMitigated?: number;
    readonly toResolved?: number;
    readonly openActions: number;
    readonly openHypotheses: number;
}
export interface IncidentResult {
    /** The entries in the order they are drawn: those with a readable time by time (ties in the order written), then the others in the order written. */
    readonly entries: readonly IncidentEntry[];
    readonly summary: IncidentSummary;
    readonly issues: readonly IncidentIssue[];
}

const MINUTE = 60000;
/** Days since 1970-01-01 of a proleptic Gregorian date (month 1 to 12), by integer arithmetic. */
function daysFromCivil(year: number, month: number, day: number): number {
    const y = month <= 2 ? year - 1 : year, era = Math.floor(y / 400), yoe = y - era * 400;
    const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1, doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
}
function daysInMonth(year: number, month: number): number { return month === 2 ? (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31; }

/** The instant (milliseconds since 1970-01-01T00:00Z) of a written date and time, or undefined when it cannot be read. */
export function parseIncidentTime(value: unknown): number | undefined {
    if (typeof value !== 'string') return undefined;
    const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})?$/.exec(value.trim());
    if (!m) return undefined;
    const year = Number(m[1]), month = Number(m[2]), day = Number(m[3]), hour = Number(m[4]), minute = Number(m[5]), second = m[6] === undefined ? 0 : Number(m[6]);
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month) || hour > 23 || minute > 59 || second > 59) return undefined;
    let offset = 0;
    if (m[8] && m[8] !== 'Z') {
        const oh = Number(m[8].slice(1, 3)), om = Number(m[8].slice(4, 6));
        if (oh > 23 || om > 59) return undefined;
        offset = (m[8][0] === '-' ? -1 : 1) * (oh * 60 + om) * MINUTE;
    }
    const millis = m[7] === undefined ? 0 : Number(m[7].padEnd(3, '0').slice(0, 3));
    return ((daysFromCivil(year, month, day) * 24 + hour) * 60 + minute) * MINUTE + second * 1000 + millis - offset;
}
/** The kind, or undefined when it is not one of the six. */
export function incidentKind(value: unknown): IncidentKind | undefined { return typeof value === 'string' && (INCIDENT_KINDS as readonly string[]).includes(value) ? value as IncidentKind : undefined; }
const written = (value: unknown): string => typeof value === 'string' ? value.trim() : typeof value === 'number' || typeof value === 'boolean' ? String(value) : '';

export function computeIncident(inputs: readonly IncidentEntryInput[]): IncidentResult {
    const issues: IncidentIssue[] = [];
    const staged = inputs.map((input, index) => {
        const kind = incidentKind(input.kind), kindText = written(input.kind), timeText = written(input.time), instant = parseIncidentTime(input.time);
        const stateText = written(input.state), allowed = kind ? INCIDENT_STATES[kind] : undefined;
        const state = allowed && (allowed as readonly string[]).includes(stateText) ? stateText as IncidentState : undefined;
        const name = input.title || input.key;
        if (!timeText) issues.push({ code: 'DDN-INCIDENT-TIME', key: input.key, incomplete: true, message: `"${name}" has no time: set x_incident.time to a date and time such as 2026-03-01T14:05` });
        else if (instant === undefined) issues.push({ code: 'DDN-INCIDENT-TIME', key: input.key, message: `The time "${timeText}" of "${name}" cannot be read: write YYYY-MM-DDTHH:MM, with an offset such as Z or +01:00 if you wish` });
        if (!kindText) issues.push({ code: 'DDN-INCIDENT-KIND', key: input.key, incomplete: true, message: `"${name}" has no kind: set x_incident.kind to ${INCIDENT_KINDS.join(', ')}` });
        else if (!kind) issues.push({ code: 'DDN-INCIDENT-KIND', key: input.key, incomplete: true, message: `The kind "${kindText}" of "${name}" is not one of ${INCIDENT_KINDS.join(', ')}` });
        if (allowed) {
            if (!stateText) issues.push({ code: 'DDN-INCIDENT-STATE', key: input.key, message: `The ${kind} "${name}" does not say its state: set x_incident.state to ${allowed.join(', ')}` });
            else if (!state) issues.push({ code: 'DDN-INCIDENT-STATE', key: input.key, message: `The state "${stateText}" of the ${kind} "${name}" must be ${allowed.join(', ')}` });
        }
        const entry: IncidentEntry = { key: input.key, title: input.title, timeText, ...(instant !== undefined ? { instant } : {}), ...(kind ? { kind } : {}), kindText, who: written(input.who), ...(state ? { state } : {}), runbook: written(input.runbook) };
        return { entry, index };
    });
    // Readable times by time, ties in the order written; then the others in the order written.
    const timed = staged.filter(s => s.entry.instant !== undefined).sort((a, b) => a.entry.instant! - b.entry.instant! || a.index - b.index);
    const entries = [...timed, ...staged.filter(s => s.entry.instant === undefined)].map(s => s.entry);
    const first = (kind: IncidentKind) => entries.find(e => e.kind === kind && e.instant !== undefined);
    const detected = first('detected'), mitigated = first('mitigated'), resolved = first('resolved');
    if (!entries.some(e => e.kind === 'detected') && entries.length) issues.push({ code: 'DDN-INCIDENT-NOBEGIN', message: 'No entry has the kind detected: say when the incident was detected' });
    if (detected) for (const e of entries) {
        if ((e.kind === 'mitigated' || e.kind === 'resolved') && e.instant !== undefined && e.instant < detected.instant!)
            issues.push({ code: 'DDN-INCIDENT-ORDER', key: e.key, message: `"${e.title || e.key}" (${e.kind}, ${e.timeText}) is earlier than the first detected entry (${detected.timeText})` });
    }
    const span = (to: IncidentEntry | undefined) => detected && to && to.instant! >= detected.instant! ? Math.floor((to.instant! - detected.instant!) / MINUTE) : undefined;
    const toMitigated = span(mitigated), toResolved = span(resolved);
    const summary: IncidentSummary = {
        count: entries.length,
        ...(toMitigated !== undefined ? { toMitigated } : {}), ...(toResolved !== undefined ? { toResolved } : {}),
        openActions: entries.filter(e => e.kind === 'action' && e.state === 'open').length,
        openHypotheses: entries.filter(e => e.kind === 'hypothesis' && e.state === 'open').length,
    };
    return { entries, summary, issues };
}
