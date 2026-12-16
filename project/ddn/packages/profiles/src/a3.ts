/**
 * a3.sheet@1 (catalogue C057): the placing, the checks and the figures of one A3 problem-solving sheet, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: seven sections (a container each, with x_a3.section) and the entries written inside them (objects, each with
 * an optional x_a3.note, kind and owner, on an action a due date, and on a measure a baseline, a target and a unit). The only derived value is, in
 * Countermeasures and in Plan, how many actions have an owner. The rules are in standard/codex/A3-RULES.md. It records the team's thinking; it never
 * claims that the analysis found the true root cause.
 */
import { parseDay } from './flow-metrics.js';

export type A3Section = 'background' | 'current' | 'target' | 'analysis' | 'countermeasures' | 'plan' | 'followup';
/** The seven sections, in the order of the sheet: the first four in the left column, the last three in the right. */
export const A3_SECTIONS: readonly A3Section[] = ['background', 'current', 'target', 'analysis', 'countermeasures', 'plan', 'followup'];
export type A3Kind = 'fact' | 'measure' | 'action' | 'evidence';
export const A3_KINDS: readonly A3Kind[] = ['fact', 'measure', 'action', 'evidence'];

export interface A3ContainerInput { readonly key: string; readonly title: string; readonly section?: unknown; readonly members: readonly string[] }
export interface A3EntryInput { readonly key: string; readonly title: string; readonly note?: unknown; readonly kind?: unknown; readonly owner?: unknown; readonly due?: unknown; readonly baseline?: unknown; readonly target?: unknown; readonly unit?: unknown }
/** `incomplete` marks something that is only missing (a section name or a placing): a warning while the file is a draft, an error in a review. */
export interface A3Issue { readonly code: 'DDN-A3-SECTION' | 'DDN-A3-EMPTY' | 'DDN-A3-TARGET' | 'DDN-A3-ANALYSIS' | 'DDN-A3-OWNER' | 'DDN-A3-DATE' | 'DDN-A3-NUMBER'; readonly message: string; readonly key?: string; readonly incomplete?: boolean }
export interface A3Entry {
    readonly key: string; readonly title: string;
    /** The note as written (trimmed), or '' when none. */
    readonly note: string;
    /** The owner as written (trimmed), or '' when none. */
    readonly owner: string;
    /** The kind, or '' when none (or not one of the four). */
    readonly kind: A3Kind | '';
    /** Action entries only: the due date as written (trimmed), '' when none. */
    readonly due: string;
    /** Measure entries only: the numbers as written, when they are numbers, and the unit (trimmed), '' when none. */
    readonly baseline?: number; readonly target?: number; readonly unit: string;
}
export interface A3SectionResult {
    readonly section: A3Section;
    /** The entries in the order written (the entries of every container that names this section, in the order those containers are written). */
    readonly entries: readonly A3Entry[];
    /** True when a container names this section. */
    readonly claimed: boolean;
    /** The entries of kind action, and how many of them have an owner. */
    readonly actions: number; readonly owned: number;
}
export interface A3Result {
    /** Always seven, in the order of the sheet. */
    readonly sections: readonly A3SectionResult[];
    /** Entries that are in no section, in the order written: they are listed under the sheet. */
    readonly unplaced: readonly A3Entry[];
    readonly issues: readonly A3Issue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const known = (value: string): value is A3Section => (A3_SECTIONS as readonly string[]).includes(value);
const given = (value: unknown): boolean => value !== undefined && value !== null && !(typeof value === 'string' && value.trim() === '');
/** A number as written by the author: a finite number (a text such as "12" is not one). */
export const a3Number = (value: unknown): number | undefined => typeof value === 'number' && Number.isFinite(value) ? value : undefined;
/** The plain name of a section, as drawn. */
export function a3Name(section: A3Section): string {
    return { background: 'Background', current: 'Current condition', target: 'Target', analysis: 'Analysis', countermeasures: 'Countermeasures', plan: 'Plan', followup: 'Follow-up' }[section];
}
/** The one-line plain description under the name, as drawn. */
export function a3Description(section: A3Section): string {
    return { background: 'Why this matters', current: 'What is happening now', target: 'What we want to reach', analysis: 'Why it is happening', countermeasures: 'What we will change', plan: 'Who does what, and by when', followup: 'How we will check it worked' }[section];
}
/** "2 of 3 actions have an owner". */
export const a3OwnerText = (owned: number, actions: number): string => `${owned} of ${actions} ${actions === 1 ? 'action has' : 'actions have'} an owner`;
/** The text of a measure entry: "12.5 -> 8 min", "Baseline 12.5 min" or "Target 8 min", with the unit after the numbers; '' when it has no number. */
export function a3MeasureText(entry: Pick<A3Entry, 'baseline' | 'target' | 'unit'>): string {
    const { baseline, target, unit } = entry;
    const text = baseline !== undefined && target !== undefined ? `${baseline} -> ${target}` : baseline !== undefined ? `Baseline ${baseline}` : target !== undefined ? `Target ${target}` : '';
    return text && unit ? `${text} ${unit}` : text;
}
/** Only these two sections count their actions in a line of their own. */
export const a3CountsActions = (section: A3Section): boolean => section === 'countermeasures' || section === 'plan';

export function computeA3(containers: readonly A3ContainerInput[], entries: readonly A3EntryInput[]): A3Result {
    const issues: A3Issue[] = [];
    const built = new Map<string, A3Entry>();
    const placedIn = new Map<string, A3Section>(), inContainer = new Set<string>(), claimed = new Map<A3Section, A3ContainerInput>();
    const held = new Map<A3Section, A3Entry[]>(A3_SECTIONS.map(s => [s, []] as const));
    for (const container of containers) {
        const written = clean(container.section);
        let section: A3Section | undefined;
        if (!written) issues.push({ code: 'DDN-A3-SECTION', message: 'A section needs x_a3.section: background, current, target, analysis, countermeasures, plan or followup', key: container.key, incomplete: true });
        else if (!known(written)) issues.push({ code: 'DDN-A3-SECTION', message: `"${written}" is not an A3 section: use background, current, target, analysis, countermeasures, plan or followup`, key: container.key });
        else if (claimed.has(written)) { issues.push({ code: 'DDN-A3-SECTION', message: `Two containers are the ${written} section; their entries are drawn together in it`, key: container.key }); section = written; }
        else { claimed.set(written, container); section = written; }
        for (const member of container.members) {
            const input = entries.find(e => e.key === member);
            if (!input) continue;
            if (inContainer.has(member)) { issues.push({ code: 'DDN-A3-SECTION', message: 'An entry can be in only one section', key: container.key }); continue; }
            inContainer.add(member);
            const entry = buildEntry(input, issues);
            built.set(member, entry);
            if (section) { held.get(section)!.push(entry); placedIn.set(member, section); }
        }
    }
    const unplaced: A3Entry[] = [];
    for (const input of entries) {
        if (placedIn.has(input.key)) continue;
        const entry = built.get(input.key) ?? buildEntry(input, issues);
        unplaced.push(entry);
        // An entry inside a container that could not be placed is already reported through that container.
        if (!inContainer.has(input.key)) issues.push({ code: 'DDN-A3-SECTION', message: 'This entry is in no section; it is listed under the sheet', key: input.key, incomplete: true });
    }
    const sections: A3SectionResult[] = A3_SECTIONS.map(section => {
        const list = held.get(section)!, actions = list.filter(e => e.kind === 'action');
        return { section, entries: list, claimed: claimed.has(section), actions: actions.length, owned: actions.filter(e => e.owner).length };
    });
    const at = (s: A3Section) => sections[A3_SECTIONS.indexOf(s)]!;
    for (const { section, entries: list } of sections) if (!list.length) issues.push({ code: 'DDN-A3-EMPTY', message: `The ${a3Name(section)} section has no entries`, ...(claimed.has(section) ? { key: claimed.get(section)!.key } : {}) });
    if (at('target').claimed && !at('target').entries.some(e => e.kind === 'measure' && e.target !== undefined)) issues.push({ code: 'DDN-A3-TARGET', message: 'The Target section has no measure entry with a numeric target', key: claimed.get('target')!.key });
    if (at('countermeasures').entries.length && !at('analysis').entries.length) issues.push({ code: 'DDN-A3-ANALYSIS', message: 'Countermeasures are written but the Analysis section has no entries: countermeasures need some analysis behind them', key: claimed.get('countermeasures')!.key });
    for (const { entries: list } of sections) for (const e of list) if (e.kind === 'action' && !e.owner) issues.push({ code: 'DDN-A3-OWNER', message: `The action "${e.title}" has no owner`, key: e.key });
    for (const e of unplaced) if (e.kind === 'action' && !e.owner) issues.push({ code: 'DDN-A3-OWNER', message: `The action "${e.title}" has no owner`, key: e.key });
    return { sections, unplaced, issues };
}

function buildEntry(input: A3EntryInput, issues: A3Issue[]): A3Entry {
    const written = clean(input.kind), kind = (A3_KINDS as readonly string[]).includes(written) ? written as A3Kind : '';
    const base = { key: input.key, title: input.title, note: clean(input.note), owner: clean(input.owner), kind } as const;
    if (kind === 'action') {
        const due = clean(input.due);
        if (due && parseDay(due) === undefined) issues.push({ code: 'DDN-A3-DATE', message: `${input.title}: the due date "${due}" is not a date (use YYYY-MM-DD)`, key: input.key });
        return { ...base, due, unit: '' };
    }
    if (kind !== 'measure') return { ...base, due: '', unit: '' };
    const baseline = a3Number(input.baseline), target = a3Number(input.target);
    for (const [name, raw, value] of [['baseline', input.baseline, baseline], ['target', input.target, target]] as const)
        if (given(raw) && value === undefined) issues.push({ code: 'DDN-A3-NUMBER', message: `${input.title}: the ${name} must be a number`, key: input.key });
    return { ...base, due: '', ...(baseline !== undefined ? { baseline } : {}), ...(target !== undefined ? { target } : {}), unit: clean(input.unit) };
}
