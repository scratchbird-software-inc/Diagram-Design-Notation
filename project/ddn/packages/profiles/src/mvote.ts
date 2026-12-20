/**
 * mvote.record@1 (catalogue C033): the rounds, the sums and the checks of one multivoting record, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: a question and an allowance text (view options), rounds (containers, optionally with x_mvote.kind round, the title being the name of the round),
 * items (objects, kind item, the title being the item text) and ballots (objects, kind ballot, with voter and votes). The record is the RESULT of a multivote drawn as a static diagram;
 * nothing here runs a vote, reads a native pin as a ballot, picks runoff items, orders the items, declares a winner, a tie or a consensus. The only derived values are the total of each item,
 * the votes used of each ballot (plain sums) and the caption "r rounds, i items, v voters". The rules are in standard/codex/MVOTE-RULES.md.
 */

export const MVOTE_ROUND_KIND = 'round';
export const MVOTE_ITEM_KIND = 'item';
export const MVOTE_BALLOT_KIND = 'ballot';

export interface MvoteRoundInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly members: readonly string[] }
export interface MvoteObjectInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly voter?: unknown; readonly votes?: unknown; readonly members?: readonly string[] }
export type MvoteCode = 'DDN-MVOTE-QUESTION' | 'DDN-MVOTE-ALLOWANCE' | 'DDN-MVOTE-KIND' | 'DDN-MVOTE-VOTES' | 'DDN-MVOTE-OVER' | 'DDN-MVOTE-DUPLICATE' | 'DDN-MVOTE-NEST' | 'DDN-MVOTE-EMPTY';
/** `incomplete` marks something that is only missing (the question, the allowance): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. An issue with no key belongs to the whole view. */
export interface MvoteIssue { readonly code: MvoteCode; readonly message: string; readonly key?: string | undefined; readonly incomplete?: boolean | undefined; readonly error?: boolean | undefined }

/** One item row of a round. `cells` holds, for each ballot of the round in the order written, the numbers that ballot put on the item (in the order written). */
export interface MvoteItem {
    readonly key: string;
    readonly text: string;
    readonly cells: readonly (readonly number[])[];
    /** The plain sum of the row; undefined when no number was written for the item. */
    readonly total: number | undefined;
}
/** A row for a title that matches no item of the round: it is drawn and counted, and the check reports it. */
export interface MvoteExtra {
    readonly text: string;
    readonly cells: readonly (readonly number[])[];
    readonly total: number | undefined;
}
export interface MvoteBallot {
    readonly key: string;
    /** The voter as written ('' when none). */
    readonly voter: string;
    /** The title of the ballot element as written. */
    readonly title: string;
    /** The plain sum of every number of the ballot that read (also those for a title that is in no item); undefined when none. */
    readonly used: number | undefined;
    /** The votes parts that did not read, as written. */
    readonly notRead: readonly string[];
}
export interface MvoteRound {
    /** The key of the container, or undefined for the unnamed round of the objects written outside every container. */
    readonly key: string | undefined;
    readonly heading: string;
    readonly items: readonly MvoteItem[];
    readonly extras: readonly MvoteExtra[];
    readonly ballots: readonly MvoteBallot[];
}
export interface MvoteResult { readonly rounds: readonly MvoteRound[]; readonly issues: readonly MvoteIssue[]; readonly allowance: number | undefined }

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
export const same = (text: string): string => text.trim().toLowerCase().replace(/\s+/g, ' ');
const NUMBER = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;
export interface MvoteVote { readonly title: string; readonly value: number }
export interface MvoteParsed { readonly votes: readonly MvoteVote[]; readonly bad: readonly string[] }
/** Parses a votes text "Title:number, Title:number": split at commas, each part split at its last colon, the title before it and the number after it. A part that is not of that form, or whose number is not finite or is negative, is returned in `bad` (as written) and left out. */
export function mvoteParseVotes(value: unknown): MvoteParsed {
    const text = clean(value), votes: MvoteVote[] = [], bad: string[] = [];
    if (text) for (const raw of text.split(',')) {
        const part = raw.trim(), colon = part.lastIndexOf(':'), title = part.slice(0, colon).trim(), number = part.slice(colon + 1).trim();
        if (colon > 0 && title && NUMBER.test(number) && Number.isFinite(Number(number)) && Number(number) >= 0) votes.push({ title, value: Number(number) }); else bad.push(part);
    }
    return { votes, bad };
}
/** The numeric allowance: the first run of digits found in the allowance text, or undefined when there is none (or it is not finite). */
export function mvoteAllowanceNumber(value: unknown): number | undefined {
    const found = /\d+/.exec(clean(value));
    if (!found) return undefined;
    const n = Number(found[0]);
    return Number.isFinite(n) ? n : undefined;
}

export function computeMvote(roundsIn: readonly MvoteRoundInput[], objectsIn: readonly MvoteObjectInput[], questionIn?: unknown, allowanceIn?: unknown): MvoteResult {
    const issues: MvoteIssue[] = [];
    const question = clean(questionIn), allowanceText = clean(allowanceIn), allowance = mvoteAllowanceNumber(allowanceIn);
    const roundKeys = new Set(roundsIn.map(r => r.key)), objectKeys = new Set(objectsIn.map(o => o.key)), byKey = new Map(objectsIn.map(o => [o.key, o] as const));
    const add = (code: MvoteCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    for (const r of roundsIn) { const kind = clean(r.kind); if (kind && kind !== MVOTE_ROUND_KIND) add('DDN-MVOTE-KIND', 'The kind of a round must be round', r.key, true); }
    for (const o of objectsIn) { const kind = clean(o.kind); if (kind && kind !== MVOTE_ITEM_KIND && kind !== MVOTE_BALLOT_KIND) add('DDN-MVOTE-KIND', 'The kind of an object must be item or ballot', o.key, true); }
    // The nesting: a round inside a round, an object inside an object. The inner one is drawn as if it stood beside the outer one.
    const nested = new Set<string>(), flag = (m: string, message: string) => { if (!nested.has(m)) { nested.add(m); add('DDN-MVOTE-NEST', message, m, true); } };
    for (const r of roundsIn) for (const m of r.members) if (roundKeys.has(m)) flag(m, 'A round cannot be inside a round');
    for (const o of objectsIn) for (const m of o.members ?? []) if (roundKeys.has(m) || objectKeys.has(m)) flag(m, 'Nothing can be inside an object');
    // The first round that lists an object holds it; an object listed by another object stays with that object's round, right after it; the rest form the unnamed round, in the order written.
    const holder = new Map<string, string>();
    for (const r of roundsIn) for (const m of r.members) if (objectKeys.has(m) && !holder.has(m)) holder.set(m, r.key);
    const inner = new Map<string, string[]>(), innerHeld = new Set<string>();
    for (const o of objectsIn) for (const m of o.members ?? []) if (objectKeys.has(m) && m !== o.key && !holder.has(m) && !innerHeld.has(m)) { innerHeld.add(m); inner.set(o.key, [...(inner.get(o.key) ?? []), m]); }
    const expand = (keys: readonly string[], seen = new Set<string>()): string[] => keys.flatMap(k => seen.has(k) ? [] : (seen.add(k), [k, ...expand(inner.get(k) ?? [], seen)]));
    const groups: { key: string | undefined; heading: string; members: string[] }[] = roundsIn.map(r => ({ key: r.key, heading: clean(r.title), members: expand(r.members.filter(m => objectKeys.has(m) && holder.get(m) === r.key)) }));
    const loose = expand(objectsIn.filter(o => !holder.has(o.key) && !innerHeld.has(o.key)).map(o => o.key));
    if (loose.length) groups.unshift({ key: undefined, heading: '', members: loose });
    const used = new Set<string>(groups.flatMap(g => g.members));
    // An object only reachable through a cycle of objects would be lost: it joins the unnamed round.
    const lost = objectsIn.filter(o => !used.has(o.key)).map(o => o.key);
    if (lost.length) { const g = groups.find(x => x.key === undefined); if (g) g.members.push(...lost); else groups.unshift({ key: undefined, heading: '', members: lost }); }
    const isBallot = (o: MvoteObjectInput): boolean => { const kind = clean(o.kind); return kind === MVOTE_BALLOT_KIND || (kind !== MVOTE_ITEM_KIND && !!(clean(o.voter) || clean(o.votes))); };
    let anyBallot = false;
    const rounds: MvoteRound[] = groups.map(g => {
        const objs = g.members.map(m => byKey.get(m)!), itemObjs = objs.filter(o => !isBallot(o)), ballotObjs = objs.filter(isBallot);
        if (ballotObjs.length) anyBallot = true;
        const itemKeyByTitle = new Map<string, string>(), itemIndex = new Map<string, number>(), seenItems = new Set<string>();
        itemObjs.forEach((o, i) => {
            const t = same(o.title);
            if (seenItems.has(t)) add('DDN-MVOTE-DUPLICATE', `Two items in this round have the same title: ${clean(o.title)}`, o.key); else { seenItems.add(t); itemKeyByTitle.set(t, o.key); }
            itemIndex.set(o.key, i);
        });
        const itemCells: number[][][] = itemObjs.map(() => ballotObjs.map(() => []));
        const extraList: { text: string; norm: string; cells: number[][] }[] = [];
        const voters = new Set<string>();
        const ballots: MvoteBallot[] = ballotObjs.map((o, b) => {
            const voter = clean(o.voter), v = same(voter);
            if (v) { if (voters.has(v)) add('DDN-MVOTE-DUPLICATE', `The voter ${voter} has two ballots in this round`, o.key); voters.add(v); }
            const { votes, bad } = mvoteParseVotes(o.votes);
            if (bad.length) add('DDN-MVOTE-VOTES', 'Votes must read Title:number with a finite number that is not negative', o.key, true);
            const unmatched = new Set<string>();
            let sum = 0, any = false;
            for (const vote of votes) {
                any = true; sum += vote.value;
                const key = itemKeyByTitle.get(same(vote.title));
                if (key !== undefined) itemCells[itemIndex.get(key)!]![b]!.push(vote.value);
                else {
                    const norm = same(vote.title);
                    let extra = extraList.find(x => x.norm === norm);
                    if (!extra) { extra = { text: vote.title, norm, cells: ballotObjs.map(() => []) }; extraList.push(extra); }
                    extra.cells[b]!.push(vote.value);
                    if (!unmatched.has(norm)) { unmatched.add(norm); add('DDN-MVOTE-VOTES', `Vote for an item that is not in this round: ${vote.title}`, o.key, true); }
                }
            }
            if (allowance !== undefined && any && sum > allowance) add('DDN-MVOTE-OVER', 'Votes used exceeds the allowance written', o.key);
            return { key: o.key, voter, title: clean(o.title), used: any ? sum : undefined, notRead: bad };
        });
        const total = (cells: readonly (readonly number[])[]): number | undefined => { const all = cells.flat(); return all.length ? all.reduce((s, x) => s + x, 0) : undefined; };
        const items: MvoteItem[] = itemObjs.map((o, i) => ({ key: o.key, text: clean(o.title), cells: itemCells[i]!, total: total(itemCells[i]!) }));
        const extras: MvoteExtra[] = extraList.map(x => ({ text: x.text, cells: x.cells, total: total(x.cells) }));
        const at = g.key ?? undefined;
        if (!itemObjs.length) add('DDN-MVOTE-EMPTY', 'This round has no item', at);
        if (!ballotObjs.length) add('DDN-MVOTE-EMPTY', 'This round has no ballot', at);
        return { key: g.key, heading: g.heading, items, extras, ballots };
    });
    if (!rounds.length) add('DDN-MVOTE-EMPTY', 'No round, item or ballot is written');
    if (!question) add('DDN-MVOTE-QUESTION', 'No question is written', undefined, false, true);
    if (anyBallot && !allowanceText) add('DDN-MVOTE-ALLOWANCE', 'Ballots are written but no allowance', undefined, false, true);
    return { rounds, issues, allowance };
}

// The words and numbers the renderer draws.
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "2 rounds, 6 items, 4 voters" ("1 round", "1 item", "1 voter" when the number is 1). */
export const mvoteCaption = (rounds: number, items: number, voters: number): string => `${plural(rounds, 'round', 'rounds')}, ${plural(items, 'item', 'items')}, ${plural(voters, 'voter', 'voters')}`;
/** i: the distinct item titles (ignoring case and the spaces at the ends) of all the rounds. */
export const mvoteItemCount = (result: MvoteResult): number => new Set(result.rounds.flatMap(r => r.items.map(i => same(i.text)).filter(Boolean))).size;
/** v: the distinct voter names (ignoring case and the spaces at the ends) of all the ballots; a ballot with no voter text is not counted. */
export const mvoteVoterCount = (result: MvoteResult): number => new Set(result.rounds.flatMap(r => r.ballots.map(b => same(b.voter)).filter(Boolean))).size;
/** A number as drawn: rounded to 4 decimals, trailing zeros and a bare point trimmed ("3", "2.5", "0.3333"); never "-0". */
export function mvoteNumber(value: number): string {
    let text = value.toFixed(4);
    if (text.includes('.')) text = text.replace(/0+$/, '').replace(/\.$/, '');
    return text === '-0' ? '0' : text;
}
