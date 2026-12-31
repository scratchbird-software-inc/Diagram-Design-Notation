import { buildEventLog, type EventLog } from './eventlog.js';
/**
 * process.conformance@1 (catalogue C146): an event log replayed against an explicitly written, deterministic finite-state model, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: events (objects of kind `event` with a case, an activity and a finish time), states (objects of kind `state`, with the flags `initial` and `final` written as `yes`) and
 * steps (`assoc` connectors from a state to a state with an activity). Each case is replayed from the initial state, one event after the other; the result of a case is `conforms`, `first invalid event` or `incomplete`.
 * Nothing is aligned, repaired, scored or inferred. The reading of the log (cases, order, times) is the shared module eventlog.ts. The rules are in standard/codex/PROCESS-CONFORMANCE-RULES.md.
 */
export const PCONF_KINDS = ['event', 'state'] as const;
export const PCONF_MAX_STATES = 16, PCONF_MAX_STEPS = 40;
export type PconfKind = (typeof PCONF_KINDS)[number];
export interface PconfNodeInput {
    readonly key: string; readonly title: string; readonly kind?: unknown; readonly case?: unknown; readonly activity?: unknown; readonly at?: unknown; readonly start?: unknown;
    readonly initial?: unknown; readonly final?: unknown; readonly note?: unknown; readonly members?: readonly string[];
}
export interface PconfLinkInput { readonly key: string; readonly from: string; readonly to: string; readonly kind?: unknown; readonly activity?: unknown; readonly note?: unknown }
export type PconfCode = 'DDN-PCONFORMANCE-TITLE' | 'DDN-PCONFORMANCE-KIND' | 'DDN-PCONFORMANCE-EVENT' | 'DDN-PCONFORMANCE-STATE' | 'DDN-PCONFORMANCE-MODEL' | 'DDN-PCONFORMANCE-STEP' | 'DDN-PCONFORMANCE-OUTSIDE' | 'DDN-PCONFORMANCE-EMPTY';
/** `error` marks a wrong value; `incomplete` marks something only missing (a warning while drafting, an error in a review). An issue with neither is a warning; one with no key belongs to the whole view. */
export interface PconfIssue { readonly code: PconfCode; readonly message: string; readonly key?: string | undefined; readonly error?: boolean | undefined; readonly incomplete?: boolean | undefined }
export interface PconfState { readonly key: string; readonly title: string; readonly initial: boolean; readonly final: boolean; readonly note: string }
/** A step as read: `from` and `to` are indexes into `states`; there is one step for each state and activity, in the order written. */
export interface PconfStep { readonly key: string; readonly from: number; readonly to: number; readonly activity: string; readonly note: string }
export type PconfVerdict = 'conforms' | 'invalid' | 'incomplete' | 'not-replayed';
export const PCONF_WORDS: Readonly<Record<PconfVerdict, string>> = { conforms: 'conforms', invalid: 'first invalid event', incomplete: 'incomplete', 'not-replayed': 'not replayed' };
export interface PconfCase {
    readonly id: string; readonly events: number; readonly trace: readonly string[]; readonly verdict: PconfVerdict;
    /** For `invalid`: the 1-based position of the first invalid event in the case, its activity and the title of the state the case was in. */
    readonly position: number; readonly activity: string; readonly state: string;
    /** The title of the state the replay stopped in (the state of the last valid event; for `invalid` the same as `state`), or '' when it was not replayed. */
    readonly ended: string; readonly detail: string;
}
export interface PconfResult {
    readonly title: string; readonly states: readonly PconfState[]; readonly steps: readonly PconfStep[]; readonly cases: readonly PconfCase[]; readonly events: number;
    /** Index into `states` of the initial state, or -1 when there is not exactly one. */ readonly initial: number;
    /** The cases with each verdict, in the order conforms, invalid, incomplete, not-replayed. */ readonly counts: readonly number[];
    readonly log: EventLog; readonly notes: readonly string[]; readonly notDrawn: readonly string[]; readonly issues: readonly PconfIssue[];
}

const log0 = (nodes: readonly PconfNodeInput[], kindOf: ReadonlyMap<string, PconfKind>): boolean => nodes.some(n => kindOf.get(n.key) === 'event');
const text = (v: unknown): string => v === undefined || v === null ? '' : typeof v === 'string' ? v.trim() : String(v);
const fold = (t: string): string => t.trim().toLowerCase().replace(/\s+/g, ' ');
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "3 states, 5 steps, 12 events in 4 cases: conforms 2, first invalid event 1, incomplete 1" (and ", not replayed n" when a case was not replayed). */
export const pconformanceCaption = (s: number, t: number, e: number, c: number, counts: readonly number[]): string =>
    `${plural(s, 'state', 'states')}, ${plural(t, 'step', 'steps')}, ${plural(e, 'event', 'events')} in ${plural(c, 'case', 'cases')}: conforms ${counts[0]}, first invalid event ${counts[1]}, incomplete ${counts[2]}` + (counts[3] ? `, not replayed ${counts[3]}` : '');
/** The fields each kind uses (the others are a warning and are listed). The note is used by every kind. */
const USED: Record<PconfKind, readonly string[]> = { event: ['case', 'activity', 'at', 'start'], state: ['initial', 'final'] };

export function computePconformance(nodesIn: readonly PconfNodeInput[], linksIn: readonly PconfLinkInput[], viewTitle: unknown): PconfResult {
    const issues: PconfIssue[] = [], add = (code: PconfCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    const notDrawn: string[] = [], notes: string[] = [], missing = (v: unknown) => text(v) === '';
    const title = text(viewTitle);
    if (!title) add('DDN-PCONFORMANCE-TITLE', 'The view has no title', undefined, false, true);
    const keys = new Set(nodesIn.map(n => n.key)), flagged = new Set<string>();
    for (const n of nodesIn) for (const m of n.members ?? []) if (keys.has(m) && !flagged.has(m)) { flagged.add(m); add('DDN-PCONFORMANCE-OUTSIDE', 'No element inside an element', m, true); }
    const kindOf = new Map<string, PconfKind>();
    const tail = (n: PconfNodeInput) => [['case', n.case], ['activity', n.activity], ['at', n.at], ['start', n.start], ['initial', n.initial], ['final', n.final], ['note', n.note]].filter(([, v]) => text(v) !== '').map(([k, v]) => `${k} ${text(v)}`).join(', ');
    for (const n of nodesIn) {
        const kind = text(n.kind), label = text(n.title) || 'Untitled';
        if (!kind) { add('DDN-PCONFORMANCE-KIND', 'This element needs a kind (event or state)', n.key, false, true); notDrawn.push(`No kind written: ${label}${tail(n) ? ` (${tail(n)})` : ''}`); continue; }
        if (!(PCONF_KINDS as readonly string[]).includes(kind)) { add('DDN-PCONFORMANCE-KIND', `Unknown kind: ${kind}`, n.key, true); notDrawn.push(`${label} (kind written: ${kind}${tail(n) ? ', ' + tail(n) : ''})`); continue; }
        const k = kind as PconfKind;
        kindOf.set(n.key, k);
        const written: [string, unknown][] = [['case', n.case], ['activity', n.activity], ['at', n.at], ['start', n.start], ['initial', n.initial], ['final', n.final]];
        for (const [name, v] of written) if (!missing(v) && !USED[k].includes(name)) { add('DDN-PCONFORMANCE-KIND', `${name} is not used by ${k === 'event' ? 'an' : 'a'} ${k} and is not drawn`, n.key); notDrawn.push(`${label}: ${name} ${text(v)} (not used by ${k === 'event' ? 'an' : 'a'} ${k})`); }
    }
    // The states: a title (one for each state), the flags, the limit.
    const states: { key: string; title: string; initial: boolean; final: boolean; note: string }[] = [], stateAt = new Map<string, number>(), titles = new Set<string>();
    for (const n of nodesIn) {
        if (kindOf.get(n.key) !== 'state') continue;
        const t = text(n.title);
        if (!t) { add('DDN-PCONFORMANCE-STATE', 'This state has no title', n.key, false, true); notDrawn.push(`A state with no title${tail(n) ? ` (${tail(n)})` : ''}`); continue; }
        if (titles.has(fold(t))) { add('DDN-PCONFORMANCE-STATE', `Two states have the same title: ${t}`, n.key, true); notDrawn.push(`State left out (same title as another): ${t}`); continue; }
        if (states.length >= PCONF_MAX_STATES) { add('DDN-PCONFORMANCE-STATE', `A model is read up to ${PCONF_MAX_STATES} states; the state ${t} is not read`, n.key, true); notDrawn.push(`State not read (more than ${PCONF_MAX_STATES} states): ${t}`); continue; }
        const flag = (name: string, v: unknown): boolean => { if (missing(v)) return false; if (text(v) === 'yes') return true; add('DDN-PCONFORMANCE-STATE', `The state ${t}: ${name} is written as ${text(v)}; write yes, or leave it out`, n.key, true); return false; };
        titles.add(fold(t)); stateAt.set(n.key, states.length);
        states.push({ key: n.key, title: t, initial: flag('initial', n.initial), final: flag('final', n.final), note: text(n.note) });
        if (text(n.note)) notes.push(`State ${t}: ${text(n.note)}`);
    }
    // The steps: from a state to a state, an activity, at most one step for each state and activity.
    const steps: { key: string; from: number; to: number; activity: string; note: string }[] = [], seenStep = new Set<string>();
    const stateName = (key: string) => { const i = stateAt.get(key); return i !== undefined ? states[i]!.title : kindOf.get(key) ? `an element that is not a state` : 'something that is not an element read'; };
    for (const l of linksIn) {
        const a = stateAt.get(l.from), z = stateAt.get(l.to), act = text(l.activity), kind = text(l.kind), label = `${stateName(l.from)} to ${stateName(l.to)}`, tailText = act ? ` (activity ${act})` : '';
        let bad = false;
        if (kind && kind !== 'step') { add('DDN-PCONFORMANCE-STEP', `A connector kind must be step, not ${kind}`, l.key, true); bad = true; }
        if (a === undefined || z === undefined) { add('DDN-PCONFORMANCE-STEP', `A step goes from a state to a state: ${label}`, l.key, true); bad = true; }
        else if (!act) { add('DDN-PCONFORMANCE-STEP', `The step from ${states[a]!.title} to ${states[z]!.title} needs an activity`, l.key, false, true); bad = true; }
        else if (seenStep.has(a + '\0' + act)) { add('DDN-PCONFORMANCE-STEP', `The model is not deterministic: two steps from ${states[a]!.title} have the activity ${act}`, l.key, true); bad = true; }
        else if (steps.length >= PCONF_MAX_STEPS) { add('DDN-PCONFORMANCE-STEP', `A model is read up to ${PCONF_MAX_STEPS} steps; the step from ${states[a]!.title} to ${states[z]!.title} is not read`, l.key, true); bad = true; }
        if (bad || a === undefined || z === undefined) { notDrawn.push(`Step not read: ${label}${tailText}${text(l.note) ? ': ' + text(l.note) : ''}`); continue; }
        seenStep.add(a + '\0' + act); steps.push({ key: l.key, from: a, to: z, activity: act, note: text(l.note) });
        if (text(l.note)) notes.push(`Step ${act} from ${states[a]!.title} to ${states[z]!.title}: ${text(l.note)}`);
    }
    // The model: exactly one initial state; at least one final state.
    const initials = states.map((s, i) => s.initial ? i : -1).filter(i => i >= 0);
    if (!states.length && log0(nodesIn, kindOf)) add('DDN-PCONFORMANCE-MODEL', 'The model has no state; no case is replayed', undefined, false, true);
    if (states.length) {
        if (!initials.length) add('DDN-PCONFORMANCE-MODEL', 'The model has no initial state (write initial yes on one state); no case is replayed', undefined, false, true);
        else if (initials.length > 1) add('DDN-PCONFORMANCE-MODEL', `The model has ${initials.length} initial states (${initials.map(i => states[i]!.title).join(', ')}); it needs exactly one, so no case is replayed`, states[initials[1]!]!.key, true);
        if (!states.some(s => s.final)) add('DDN-PCONFORMANCE-MODEL', 'The model has no final state (write final yes on at least one state); every case that is replayed ends incomplete', undefined, false, true);
    }
    const initial = initials.length === 1 ? initials[0]! : -1;
    // The events: a case, an activity and a finish time; the reading itself is eventlog.ts.
    const eventNodes = nodesIn.filter(n => kindOf.get(n.key) === 'event'), inputs: { id: string; caseId: string; activity: string; at: string; start?: string; order: number }[] = [], title_ = (n: PconfNodeInput) => text(n.title);
    eventNodes.forEach((n, order) => {
        const label = `${text(n.case) || 'no case'} / ${text(n.activity) || 'no activity'}`;
        let ok = true;
        if (missing(n.case)) { add('DDN-PCONFORMANCE-EVENT', 'The event needs a case', n.key, false, true); ok = false; }
        if (missing(n.activity)) { add('DDN-PCONFORMANCE-EVENT', `The event ${label} needs an activity`, n.key, false, true); ok = false; }
        if (missing(n.at)) { add('DDN-PCONFORMANCE-EVENT', `The event ${label} needs a finish time (at)`, n.key, false, true); ok = false; }
        if (!ok) { notDrawn.push(`Event not read (something is not written): ${label}${text(n.at) ? ' at ' + text(n.at) : ''}`); return; }
        if (title_(n)) { add('DDN-PCONFORMANCE-EVENT', `The title of the event ${label} is not used and is not drawn`, n.key); notDrawn.push(`Event title not drawn: ${title_(n)} (event ${label})`); }
        if (text(n.note)) notes.push(`Event ${label} at ${text(n.at)}: ${text(n.note)}`);
        inputs.push({ id: n.key, caseId: text(n.case), activity: text(n.activity), at: text(n.at), ...(missing(n.start) ? {} : { start: text(n.start) }), order });
    });
    const log = buildEventLog(inputs), byKey = new Map(inputs.map(i => [i.id, i]));
    for (const e of log.errors) {
        const i = byKey.get(e.eventId), label = i ? `${i.caseId} / ${i.activity}` : 'an event';
        add('DDN-PCONFORMANCE-EVENT', `${e.message} (${label})`, e.eventId, true);
        notDrawn.push(`Event not read: ${label}${i ? ' at ' + i.at : ''}: ${e.message}`);
    }
    // The replay of each case, one event after the other. The activity is compared exactly (after trimming), capital letters included.
    const next = new Map<string, number>();
    for (const s of steps) next.set(s.from + '\0' + s.activity, s.to);
    const cases: PconfCase[] = log.cases.map(c => {
        const trace = c.trace, base = { id: c.id, events: trace.length, trace };
        if (initial < 0) return { ...base, verdict: 'not-replayed' as const, position: 0, activity: '', state: '', ended: '', detail: states.length ? initials.length ? 'More than one initial state' : 'No initial state' : 'No states written' };
        let at = initial;
        for (let i = 0; i < trace.length; i++) {
            const to = next.get(at + '\0' + trace[i]!);
            if (to === undefined) return { ...base, verdict: 'invalid' as const, position: i + 1, activity: trace[i]!, state: states[at]!.title, ended: states[at]!.title, detail: `Event ${i + 1} (${trace[i]}) in state ${states[at]!.title}: no step with this activity` };
            at = to;
        }
        if (states[at]!.final) return { ...base, verdict: 'conforms' as const, position: 0, activity: '', state: '', ended: states[at]!.title, detail: `Ended in ${states[at]!.title}` };
        return { ...base, verdict: 'incomplete' as const, position: 0, activity: '', state: '', ended: states[at]!.title, detail: `Ended in ${states[at]!.title}, which is not a final state` };
    });
    const order: PconfVerdict[] = ['conforms', 'invalid', 'incomplete', 'not-replayed'];
    const counts = order.map(v => cases.filter(c => c.verdict === v).length);
    if (!states.length && !steps.length && !log.cases.length && !kindOf.size && !nodesIn.length) add('DDN-PCONFORMANCE-EMPTY', 'Nothing is written: no state, step or event');
    return { title, states, steps, cases, events: log.eventCount, initial, counts, log, notes, notDrawn, issues };
}
