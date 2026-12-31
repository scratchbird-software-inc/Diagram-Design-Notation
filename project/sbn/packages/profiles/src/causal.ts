/**
 * causal.loop@1 (catalogue C148): the links, the loops and the checks of one causal-loop diagram, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: variables (objects) and causal links (assoc connectors from the cause to the effect) with a polarity (positive or +, negative or -),
 * an optional delay and an optional note. The only derived values are the simple directed loops of the links that have a polarity, each named R1, R2... (reinforcing: an even number of
 * negative links) or B1, B2... (balancing: an odd number), and the caption. It never simulates, never claims that a cause is proven and never calls a loop good or bad.
 * The rules, the order of the loops and the bounds are in standard/codex/CAUSAL-LOOP-RULES.md.
 */
export interface CausalVariableInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly note?: unknown; readonly members?: readonly string[] }
export interface CausalLinkInput { readonly key: string; readonly from: string; readonly to: string; readonly kind?: unknown; readonly polarity?: unknown; readonly delay?: unknown; readonly note?: unknown }
export type CausalCode = 'SBN-CAUSAL-POLARITY' | 'SBN-CAUSAL-VARIABLE' | 'SBN-CAUSAL-LINK' | 'SBN-CAUSAL-LIMIT' | 'SBN-CAUSAL-KIND' | 'SBN-CAUSAL-OUTSIDE' | 'SBN-CAUSAL-EMPTY';
/** `error` marks a wrong value; `incomplete` marks something only missing (a warning while drafting, an error in a review). An issue with neither is a warning; one with no key belongs to the whole view. */
export interface CausalIssue { readonly code: CausalCode; readonly message: string; readonly key?: string | undefined; readonly error?: boolean | undefined; readonly incomplete?: boolean | undefined }
/** `sign` is +1, -1, or 0 when the polarity is missing or wrong (the link is drawn with a question mark and is in no loop). `delay` is '' (none), 'delay' (a bar only) or the text. */
export interface CausalLink { readonly key: string; readonly from: number; readonly to: number; readonly sign: 1 | -1 | 0; readonly written: string; readonly delay: string; readonly note: string }
export interface CausalLoop { readonly name: string; readonly path: readonly number[]; readonly negatives: number; readonly kind: 'reinforcing' | 'balancing' }
export interface CausalResult {
    /** The variables (objects with a readable place) in the order written, as the keys given. */
    readonly variables: readonly { readonly key: string; readonly title: string; readonly note: string }[];
    /** The links drawn: both ends are variables and the same two variables in the same direction appear once (the first written is kept). */
    readonly links: readonly CausalLink[];
    readonly loops: readonly CausalLoop[];
    /** More loops exist than the limit (a line is written under the list). */
    readonly more: boolean;
    /** Written but not drawn as a link: a repeated link, a link whose end is not a variable. */
    readonly notDrawn: readonly string[];
    readonly issues: readonly CausalIssue[];
}

/** At most this many variables take part in the loop search and at most this many loops are listed. */
export const CAUSAL_MAX_VARIABLES = 40, CAUSAL_MAX_LOOPS = 64;
const text = (v: unknown): string => v === undefined || v === null ? '' : typeof v === 'string' ? v.trim() : String(v);
const fold = (t: string): string => t.trim().toLowerCase().replace(/\s+/g, ' ');
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "5 variables, 7 links, 3 loops (2 reinforcing, 1 balancing)"; when the limit is reached "loops listed". */
export const causalCaption = (v: number, l: number, loops: readonly CausalLoop[], more: boolean): string => {
    const r = loops.filter(x => x.kind === 'reinforcing').length;
    return `${plural(v, 'variable', 'variables')}, ${plural(l, 'link', 'links')}, ${loops.length} ${more ? 'loops listed' : loops.length === 1 ? 'loop' : 'loops'} (${r} reinforcing, ${loops.length - r} balancing)`;
};
/** The sign of a polarity as written: positive or + is 1, negative or - is -1, anything else 0. */
export const causalSign = (v: unknown): 1 | -1 | 0 => { const t = fold(text(v)); return t === 'positive' || t === '+' ? 1 : t === 'negative' || t === '-' ? -1 : 0; };

/**
 * The simple directed loops of the readable links over the first variables (at most CAUSAL_MAX_VARIABLES, in the order written), each as the written indexes of its variables starting
 * at the lowest one, in this order: by the first index, then by the sequence of indexes (a sequence that is the start of a longer one comes first). Found by a depth-first search with an
 * explicit stack that steps only to a variable from which the start can still be reached, so every step leads to a loop and the search stops after the loop that follows the limit.
 * Returns the loops found (at most limit + 1).
 */
export function causalLoops(count: number, edges: readonly (readonly [number, number])[], limit: number): number[][] {
    const next: number[][] = Array.from({ length: count }, () => []);
    for (const [a, b] of edges) if (a < count && b < count && !next[a]!.includes(b)) next[a]!.push(b);
    for (const list of next) list.sort((x, y) => x - y);
    const found: number[][] = [];
    for (let s = 0; s < count && found.length <= limit; s++) {
        // Can `from` reach s through variables above s that are not on the path?
        const reaches = (from: number, blocked: ReadonlySet<number>): boolean => {
            const seen = new Set<number>([from]), queue = [from];
            for (let i = 0; i < queue.length; i++) for (const w of next[queue[i]!]!) { if (w === s) return true; if (w > s && !blocked.has(w) && !seen.has(w)) { seen.add(w); queue.push(w); } }
            return false;
        };
        const path = [s], onPath = new Set<number>([s]), cursor = [0];
        if (next[s]!.includes(s)) found.push([s]);
        while (path.length && found.length <= limit) {
            const u = path[path.length - 1]!, list = next[u]!;
            let i = cursor[cursor.length - 1]!;
            while (i < list.length && !(list[i]! > s && !onPath.has(list[i]!) && reaches(list[i]!, onPath))) i++;
            if (i >= list.length) { path.pop(); cursor.pop(); onPath.delete(u); continue; }
            cursor[cursor.length - 1] = i + 1;
            const w = list[i]!;
            path.push(w); onPath.add(w); cursor.push(0);
            if (next[w]!.includes(s)) found.push([...path]);
        }
    }
    return found;
}

export function computeCausal(variablesIn: readonly CausalVariableInput[], linksIn: readonly CausalLinkInput[]): CausalResult {
    const issues: CausalIssue[] = [], add = (code: CausalCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    const notDrawn: string[] = [], index = new Map(variablesIn.map((v, i) => [v.key, i] as const)), name = (i: number) => variablesIn[i]!.title || '(no name)';
    // Variables: the kind, the nesting, the title, repeated titles.
    const flagged = new Set<string>();
    for (const v of variablesIn) {
        const kind = text(v.kind);
        if (kind === 'link') add('SBN-CAUSAL-OUTSIDE', 'A variable cannot have the kind link', v.key, true);
        else if (kind && kind !== 'variable') add('SBN-CAUSAL-KIND', 'A variable kind must be variable', v.key, true);
        if (!v.title) add('SBN-CAUSAL-VARIABLE', 'A variable has no name', v.key, false, true);
        for (const m of v.members ?? []) if (index.has(m) && !flagged.has(m)) { flagged.add(m); add('SBN-CAUSAL-OUTSIDE', 'No variable inside a variable', m, true); }
    }
    const firstOf = new Map<string, number>();
    variablesIn.forEach((v, i) => { const f = fold(v.title); if (!f) return; if (firstOf.has(f)) add('SBN-CAUSAL-VARIABLE', `Two variables are called ${v.title}: a path in the list of loops cannot tell them apart`, v.key); else firstOf.set(f, i); });
    // Links: the kind, the ends, repeats, the polarity and the delay.
    const links: CausalLink[] = [], seen = new Set<string>(), degree = new Array<number>(variablesIn.length).fill(0);
    for (const l of linksIn) {
        const kind = text(l.kind);
        if (kind === 'variable') add('SBN-CAUSAL-OUTSIDE', 'A link cannot have the kind variable', l.key, true);
        else if (kind && kind !== 'link') add('SBN-CAUSAL-KIND', 'A link kind must be link', l.key, true);
        const a = index.get(l.from), b = index.get(l.to), written = text(l.polarity), sign = causalSign(written);
        if (a === undefined || b === undefined) { add('SBN-CAUSAL-LINK', 'Both ends of a link must be variables: the link is not drawn', l.key, true); notDrawn.push(`Link not drawn, an end is not a variable${written ? ', polarity ' + written : ''}${text(l.note) ? ': ' + text(l.note) : ''}`); continue; }
        const id = a + '/' + b;
        if (seen.has(id)) { add('SBN-CAUSAL-LINK', 'The same link is written twice; the first one written is drawn and used', l.key); notDrawn.push(`Link written twice, not drawn: ${name(a)} to ${name(b)}${written ? ', polarity ' + written : ''}${text(l.delay) ? ', delay ' + text(l.delay) : ''}${text(l.note) ? ': ' + text(l.note) : ''}`); continue; }
        seen.add(id); degree[a]!++; degree[b]!++;
        if (!written) add('SBN-CAUSAL-POLARITY', 'A link needs a polarity (positive, negative, + or -): it is drawn with a question mark and is in no loop', l.key, false, true);
        else if (!sign) add('SBN-CAUSAL-POLARITY', `The polarity ${written} is not positive, negative, + or -: the link is drawn with a question mark and is in no loop`, l.key, true);
        links.push({ key: l.key, from: a, to: b, sign, written, delay: text(l.delay), note: text(l.note) });
    }
    variablesIn.forEach((v, i) => { if (!degree[i]) add('SBN-CAUSAL-VARIABLE', 'This variable has no link', v.key); });
    if (!variablesIn.length) add('SBN-CAUSAL-EMPTY', 'A causal-loop diagram needs at least one variable');
    // Loops: only the links with a polarity, only the first variables.
    const signOf = new Map(links.map(l => [l.from + '/' + l.to, l.sign] as const));
    const covered = Math.min(variablesIn.length, CAUSAL_MAX_VARIABLES);
    const raw = causalLoops(covered, links.filter(l => l.sign).map(l => [l.from, l.to] as const), CAUSAL_MAX_LOOPS), more = raw.length > CAUSAL_MAX_LOOPS;
    const loops: CausalLoop[] = []; let r = 0, bal = 0;
    for (const path of raw.slice(0, CAUSAL_MAX_LOOPS)) {
        const negatives = path.filter((v, i) => signOf.get(v + '/' + path[(i + 1) % path.length]!) === -1).length, kind = negatives % 2 ? 'balancing' : 'reinforcing';
        loops.push({ name: (kind === 'balancing' ? 'B' : 'R') + (kind === 'balancing' ? ++bal : ++r), path, negatives, kind });
    }
    if (more) add('SBN-CAUSAL-LIMIT', `More loops exist than are listed (limit ${CAUSAL_MAX_LOOPS})`);
    if (variablesIn.length > CAUSAL_MAX_VARIABLES) add('SBN-CAUSAL-LIMIT', `Only the first ${CAUSAL_MAX_VARIABLES} variables are searched for loops; the others are drawn but are in no loop`, variablesIn[CAUSAL_MAX_VARIABLES]!.key);
    return { variables: variablesIn.map(v => ({ key: v.key, title: v.title, note: text(v.note) })), links, loops, more, notDrawn, issues };
}
