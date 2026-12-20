/**
 * ooo.record@1 (catalogue C036): the stages, the links, the counts and the checks of one 1-2-4-All record, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: a prompt and a minutes text (view options), stages (containers with x_ooo kind stage and a stage word), entries (objects with an optional
 * x_ooo who and note) held by a stage, and links (sysml.trace connectors written from the earlier entry to the later entry it fed). The four stages are always drawn in the fixed order
 * solo, pairs, fours, all. The record is the RESULT of one session drawn as a static diagram: nothing here runs a session, ranks an idea, measures participation or says that a stage was
 * completed. The only derived values are the caption counts and the link numbers (the order written). The rules are in standard/codex/OOO-RULES.md.
 */

export const OOO_STAGES = ['solo', 'pairs', 'fours', 'all'] as const;
export type OooStage = typeof OOO_STAGES[number];
export const OOO_KIND = 'stage';

export interface OooStageInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly stage?: unknown; readonly note?: unknown; readonly members: readonly string[] }
export interface OooEntryInput { readonly key: string; readonly title: string; readonly who?: unknown; readonly note?: unknown }
export interface OooLinkInput { readonly key?: string; readonly from: string; readonly to: string }
export type OooCode = 'DDN-OOO-PROMPT' | 'DDN-OOO-STAGE' | 'DDN-OOO-KIND' | 'DDN-OOO-LINK' | 'DDN-OOO-SELF' | 'DDN-OOO-DUPLICATE' | 'DDN-OOO-ORPHAN' | 'DDN-OOO-EMPTY';
/** `incomplete` marks something that is only missing (the prompt, a stage word): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. An issue with no key belongs to the whole view. */
export interface OooIssue { readonly code: OooCode; readonly message: string; readonly key?: string | undefined; readonly incomplete?: boolean | undefined; readonly error?: boolean | undefined }

export interface OooColumn {
    /** The stage of a fixed column (index 0 to 3), the word of a stage written a second time, or undefined for an unknown word, a missing word and the "no stage" column. */
    readonly stage: OooStage | undefined;
    /** The key of the container drawn here, or undefined for a stage that was not written and for the "no stage" column. */
    readonly key: string | undefined;
    /** The title and the note of the container as written (empty when none). */
    readonly title: string;
    readonly note: string;
    /** `fixed`: one of the four; `unknown`: a stage word that is not one of the four, or none; `repeat`: a stage written a second time; `loose`: entries in no stage. */
    readonly role: 'fixed' | 'unknown' | 'repeat' | 'loose';
    /** True when the author wrote the stage (always true for an extra column). */
    readonly written: boolean;
    /** The entries in this column, in the order written. */
    readonly entries: readonly string[];
}
export interface OooEntry {
    readonly key: string;
    readonly title: string;
    readonly who: string;
    readonly note: string;
    /** The index of the column that holds it in `columns`. */
    readonly column: number;
    /** The rank of its stage word (0 solo to 3 all), or undefined when the entry is in no stage or in a stage with an unknown word. */
    readonly rank: number | undefined;
    /** The position in the order written, from 0. */
    readonly index: number;
}
export interface OooLink {
    readonly key: string;
    readonly from: string;
    readonly to: string;
    /** From 1, in the order written; a repeated link takes no number and a link from an entry to itself is not kept. */
    readonly number: number;
}
export interface OooResult {
    /** The four fixed columns in the fixed order, then the extra columns in the order written. */
    readonly columns: readonly OooColumn[];
    /** In the order written. */
    readonly entries: readonly OooEntry[];
    readonly links: readonly OooLink[];
    readonly issues: readonly OooIssue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
/** The stage word with a capital letter, as drawn when the author wrote no title for it. */
export const oooStageName = (stage: OooStage): string => stage.charAt(0).toUpperCase() + stage.slice(1);

/** `known` holds the keys of every element of the view (entries, stages and notes), so that a link to something that is not an entry can be told from a link to nothing. */
export function computeOoo(stages: readonly OooStageInput[], inputs: readonly OooEntryInput[], links: readonly OooLinkInput[], prompt: unknown, known: ReadonlySet<string> = new Set()): OooResult {
    const issues: OooIssue[] = [];
    const keys = new Set(inputs.map(n => n.key));
    const fixed = new Map<OooStage, { input: OooStageInput; entries: string[] }>();
    const extras: { input: OooStageInput; role: 'unknown' | 'repeat'; stage: OooStage | undefined; entries: string[] }[] = [];
    const taken = new Set<string>();
    const columns: OooColumn[] = [];
    for (const stage of stages) {
        const kind = typeof stage.kind === 'string' ? stage.kind.trim() : stage.kind;
        if (kind !== undefined && kind !== null && kind !== '' && kind !== OOO_KIND) issues.push({ code: 'DDN-OOO-KIND', message: 'The kind of a stage must be stage', key: stage.key, error: true });
        const mine: string[] = [];
        for (const member of stage.members) {
            if (!keys.has(member) || taken.has(member)) continue;
            // (A member with two owners is refused when the file is opened, so this only guards the drawing.)
            taken.add(member); mine.push(member);
        }
        const word = clean(stage.stage), word_ = (OOO_STAGES as readonly string[]).includes(word) ? word as OooStage : undefined;
        if (!word_) { issues.push(word ? { code: 'DDN-OOO-STAGE', message: `The stage word "${word}" is not solo, pairs, fours or all: this stage is drawn after the four`, key: stage.key, error: true } : { code: 'DDN-OOO-STAGE', message: 'This stage has no x_ooo.stage: write solo, pairs, fours or all; it is drawn after the four', key: stage.key, incomplete: true }); extras.push({ input: stage, role: 'unknown', stage: undefined, entries: mine }); continue; }
        if (fixed.has(word_)) { issues.push({ code: 'DDN-OOO-STAGE', message: `The stage ${word_} is written twice: the second one is drawn after the four`, key: stage.key, error: true }); extras.push({ input: stage, role: 'repeat', stage: word_, entries: mine }); continue; }
        fixed.set(word_, { input: stage, entries: mine });
    }
    for (const word of OOO_STAGES) {
        const found = fixed.get(word);
        columns.push({ stage: word, key: found?.input.key, title: found ? found.input.title : '', note: found ? clean(found.input.note) : '', role: 'fixed', written: !!found, entries: found?.entries ?? [] });
    }
    for (const extra of extras) columns.push({ stage: extra.stage, key: extra.input.key, title: extra.input.title, note: clean(extra.input.note), role: extra.role, written: true, entries: extra.entries });
    const loose = inputs.map(n => n.key).filter(k => !taken.has(k));
    if (loose.length) columns.push({ stage: undefined, key: undefined, title: '', note: '', role: 'loose', written: true, entries: loose });
    const holder = new Map<string, number>();
    columns.forEach((column, index) => { for (const k of column.entries) holder.set(k, index); });
    const entries: OooEntry[] = inputs.map((n, index) => { const column = holder.get(n.key) ?? columns.length - 1, stage = columns[column]!.stage; return { key: n.key, title: n.title, who: clean(n.who), note: clean(n.note), column, rank: stage ? OOO_STAGES.indexOf(stage) : undefined, index }; });
    for (const n of inputs) if (!taken.has(n.key)) issues.push({ code: 'DDN-OOO-STAGE', message: 'This entry is in no stage: put it inside one; it is drawn in a column marked No stage', key: n.key, error: true });
    const rankOf = new Map(entries.map(e => [e.key, e.rank] as const));
    const seen = new Set<string>(), kept: OooLink[] = [];
    for (const link of links) {
        const at = link.key ?? link.from;
        if (!keys.has(link.from) || !keys.has(link.to)) {
            if (known.has(link.from) && known.has(link.to)) issues.push({ code: 'DDN-OOO-LINK', message: 'A link must join two entries: this link is not drawn and not counted', key: at, error: true });
            continue;
        }
        if (link.from === link.to) { issues.push({ code: 'DDN-OOO-SELF', message: 'An entry cannot feed itself: this link is not drawn and not counted', key: at, error: true }); continue; }
        const id = link.from + '\u0000' + link.to;
        if (seen.has(id)) { issues.push({ code: 'DDN-OOO-DUPLICATE', message: 'This link is written twice; it is drawn and counted once', key: at }); continue; }
        seen.add(id);
        const a = rankOf.get(link.from), z = rankOf.get(link.to);
        if (a !== undefined && z !== undefined && a >= z) issues.push({ code: 'DDN-OOO-LINK', message: 'A link must go from an earlier stage to a later one: this one goes to the same stage or back', key: at, error: true });
        kept.push({ key: link.key ?? id, from: link.from, to: link.to, number: kept.length + 1 });
    }
    const fed = new Set(kept.map(l => l.to));
    for (const e of entries) if (e.rank !== undefined && e.rank > 0 && !fed.has(e.key)) issues.push({ code: 'DDN-OOO-ORPHAN', message: 'Output with no recorded input: no link comes into this entry', key: e.key });
    if (!inputs.length) issues.push({ code: 'DDN-OOO-EMPTY', message: 'No entry is written' });
    if (!clean(prompt)) issues.push({ code: 'DDN-OOO-PROMPT', message: 'No prompt is written', incomplete: true });
    return { columns, entries, links: kept, issues };
}

/** "3 solo notes, 2 pairs, 1 fours, 1 shared (2 links)": the counts of the entries of each stage word and of the links ("1 link" when the number is 1). */
export function oooCaption(result: OooResult): string {
    const count = (word: OooStage) => result.entries.filter(e => e.rank === OOO_STAGES.indexOf(word)).length, k = result.links.length;
    return `${count('solo')} solo notes, ${count('pairs')} pairs, ${count('fours')} fours, ${count('all')} shared (${k} ${k === 1 ? 'link' : 'links'})`;
}
