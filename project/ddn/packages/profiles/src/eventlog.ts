/**
 * A small, fixed reading of an event log, shared by the process-analysis profiles (discovery, conformance, performance).
 * The caller passes plain event records (no diagram model): a case key, an activity name, a finish time `at`, an optional `start` time
 * and the event's authored position. Nothing is guessed: a time that cannot be read, a missing case key or a missing activity is reported
 * as an error on that event, and the event is left out of the traces. Times are `YYYY-MM-DD`, `YYYY-MM-DDTHH:MM` or `YYYY-MM-DDTHH:MM:SS`,
 * each optionally followed by `Z`; every time is read as UTC (a zone offset is not accepted). Events of one case are ordered by `at`,
 * then by authored position. Limits: 500 events, 60 cases, 30 distinct activities; events past a limit are reported, not read.
 */
export const EVENTLOG_MAX_EVENTS = 500, EVENTLOG_MAX_CASES = 60, EVENTLOG_MAX_ACTIVITIES = 30;
export interface LogEventInput { readonly id: string; readonly caseId: string; readonly activity: string; readonly at: string; readonly start?: string; readonly order: number }
export interface LogEvent { readonly id: string; readonly caseId: string; readonly activity: string; readonly at: number; readonly atText: string; readonly start?: number; readonly startText?: string; readonly order: number }
export type EventLogErrorCode = 'no-case' | 'no-activity' | 'bad-time' | 'bad-start' | 'start-after-finish' | 'limit-events' | 'limit-cases' | 'limit-activities';
export interface EventLogError { readonly code: EventLogErrorCode; readonly eventId: string; readonly message: string }
export interface LogCase { readonly id: string; readonly events: readonly LogEvent[]; readonly trace: readonly string[]; readonly first: number; readonly last: number; readonly elapsed: number }
export interface LogVariant { readonly trace: readonly string[]; readonly cases: readonly string[]; readonly count: number }
export interface EventLog { readonly cases: readonly LogCase[]; readonly activities: readonly string[]; readonly errors: readonly EventLogError[]; readonly variants: readonly LogVariant[]; readonly eventCount: number }
export type TimeResult = { readonly ok: true; readonly ms: number } | { readonly ok: false };

const TIME = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?Z?$/;
/** Read a time as milliseconds since 1970-01-01 UTC. A date that does not exist (for example 2025-02-30) or a clock past 23:59:59 is not read. */
export function parseTimestamp(text: string): TimeResult {
    const m = TIME.exec(text.trim());
    if (!m) return { ok: false };
    const [y, mo, d, h, mi, s] = [m[1], m[2], m[3], m[4] ?? '0', m[5] ?? '0', m[6] ?? '0'].map(Number) as [number, number, number, number, number, number];
    if (mo < 1 || mo > 12 || d < 1 || h > 23 || mi > 59 || s > 59) return { ok: false };
    const ms = Date.UTC(y, mo - 1, d, h, mi, s);
    const back = new Date(ms);
    if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return { ok: false };
    return { ok: true, ms };
}

/** Write a length of time in words and numbers only, from the largest unit that fits: `2 d 3 h 5 min`, `45 min`, `30 s`, `0 s`. Seconds are shown only when the length is under one minute. */
export function formatDuration(ms: number): string {
    if (!Number.isFinite(ms) || ms < 0) return '';
    const total = Math.round(ms / 1000);
    if (total < 60) return `${total} s`;
    const minutes = Math.round(total / 60), d = Math.floor(minutes / 1440), h = Math.floor((minutes % 1440) / 60), mi = minutes % 60;
    const parts: string[] = [];
    if (d) parts.push(`${d} d`);
    if (h) parts.push(`${h} h`);
    if (mi || parts.length === 0) parts.push(`${mi} min`);
    return parts.join(' ');
}

/** Group events into cases, order them, and count the distinct activity sequences (variants). Variants are listed by count (most first), then by the authored position of their first case. */
export function buildEventLog(inputs: readonly LogEventInput[]): EventLog {
    const errors: EventLogError[] = [], good: LogEvent[] = [];
    const caseOrder: string[] = [], activities: string[] = [];
    const err = (code: EventLogErrorCode, eventId: string, message: string): void => { errors.push({ code, eventId, message }); };
    let seen = 0;
    for (const e of [...inputs].sort((a, b) => a.order - b.order)) {
        if (++seen > EVENTLOG_MAX_EVENTS) { err('limit-events', e.id, `The log is read up to ${EVENTLOG_MAX_EVENTS} events; this one is not read.`); continue; }
        const caseId = e.caseId.trim(), activity = e.activity.trim();
        if (!caseId) { err('no-case', e.id, 'The event has no case.'); continue; }
        if (!activity) { err('no-activity', e.id, 'The event has no activity.'); continue; }
        const at = parseTimestamp(e.at);
        if (!at.ok) { err('bad-time', e.id, `The time "${e.at}" cannot be read. Use YYYY-MM-DD, YYYY-MM-DDTHH:MM or YYYY-MM-DDTHH:MM:SS.`); continue; }
        let start: number | undefined;
        if (e.start !== undefined && e.start.trim() !== '') {
            const s = parseTimestamp(e.start);
            if (!s.ok) { err('bad-start', e.id, `The start time "${e.start}" cannot be read.`); continue; }
            if (s.ms > at.ms) { err('start-after-finish', e.id, 'The start time is after the finish time.'); continue; }
            start = s.ms;
        }
        if (!caseOrder.includes(caseId) && caseOrder.length >= EVENTLOG_MAX_CASES) { err('limit-cases', e.id, `The log is read up to ${EVENTLOG_MAX_CASES} cases; this event's case is not read.`); continue; }
        if (!activities.includes(activity) && activities.length >= EVENTLOG_MAX_ACTIVITIES) { err('limit-activities', e.id, `The log is read up to ${EVENTLOG_MAX_ACTIVITIES} activities; this event is not read.`); continue; }
        if (!caseOrder.includes(caseId)) caseOrder.push(caseId);
        if (!activities.includes(activity)) activities.push(activity);
        good.push({ id: e.id, caseId, activity, at: at.ms, atText: e.at.trim(), ...(start === undefined ? {} : { start, startText: (e.start ?? '').trim() }), order: e.order });
    }
    const cases: LogCase[] = caseOrder.map(id => {
        const events = good.filter(e => e.caseId === id).sort((a, b) => a.at - b.at || a.order - b.order);
        const first = events.reduce((m, e) => Math.min(m, e.start ?? e.at), Infinity), last = events[events.length - 1]!.at;
        return { id, events, trace: events.map(e => e.activity), first, last, elapsed: last - first };
    });
    const byKey = new Map<string, { trace: readonly string[]; cases: string[] }>();
    for (const c of cases) {
        const key = JSON.stringify(c.trace);
        const v = byKey.get(key);
        if (v) v.cases.push(c.id); else byKey.set(key, { trace: c.trace, cases: [c.id] });
    }
    const variants: LogVariant[] = [...byKey.values()].map(v => ({ trace: v.trace, cases: v.cases, count: v.cases.length }))
        .map((v, i) => ({ v, i })).sort((a, b) => b.v.count - a.v.count || a.i - b.i).map(x => x.v);
    return { cases, activities, errors, variants, eventCount: good.length };
}
