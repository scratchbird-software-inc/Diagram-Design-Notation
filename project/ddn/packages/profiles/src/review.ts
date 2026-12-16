/**
 * review.sheet@1 (catalogue C043): the columns, the counts and the checks of one sprint review sheet, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: entries (objects with x_review kind, note, source and status), links (assoc connectors written from
 * evidence to an outcome or from feedback to a change) and the view options sprint_goal and sprint. The only derived values are the number of entries in
 * each column and the caption "n evidence, o outcomes, f feedback, c proposed changes". Nothing is computed from sprint (it is text shown as written),
 * and the sheet never decides that a review took place, that the increment is accepted or that the goal was met: it records what the team wrote down.
 * The rules are in standard/codex/REVIEW-RULES.md.
 */

export type ReviewKind = 'evidence' | 'outcome' | 'feedback' | 'change';
export const REVIEW_KINDS: readonly ReviewKind[] = ['evidence', 'outcome', 'feedback', 'change'];
export type ReviewStatus = 'proposed' | 'accepted' | 'declined';
export const REVIEW_STATUSES: readonly ReviewStatus[] = ['proposed', 'accepted', 'declined'];

export interface ReviewEntryInput {
    readonly key: string;
    readonly title: string;
    readonly kind?: unknown;
    readonly note?: unknown;
    readonly source?: unknown;
    readonly status?: unknown;
}
export interface ReviewLinkInput { readonly from: string; readonly to: string }
/** `incomplete` marks something that is only missing (the sprint goal, a kind): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. */
export interface ReviewIssue {
    readonly code: 'DDN-REVIEW-GOAL' | 'DDN-REVIEW-KIND' | 'DDN-REVIEW-STATUS' | 'DDN-REVIEW-LINK' | 'DDN-REVIEW-EVIDENCE';
    readonly message: string;
    readonly key?: string;
    readonly incomplete?: boolean;
    readonly error?: boolean;
}
export interface ReviewEntry {
    readonly key: string;
    readonly title: string;
    /** The written kind; '' when it is missing or not one of the four (such an entry is drawn in the column "Unsorted"). */
    readonly kind: ReviewKind | '';
    readonly note: string;
    /** Who or what the entry came from, as written. Read on evidence and feedback only; '' otherwise. */
    readonly source: string;
    /** The written status of a change: `proposed`, `accepted` or `declined`; '' for no status, for any other word and for any other kind. */
    readonly status: ReviewStatus | '';
}
export interface ReviewColumn {
    /** The kind the column holds; '' for the column "Unsorted". */
    readonly kind: ReviewKind | '';
    readonly heading: string;
    readonly entries: readonly ReviewEntry[];
}
export interface ReviewResult {
    readonly sprintGoal: string;
    readonly sprint: string;
    /** In the order written. */
    readonly entries: readonly ReviewEntry[];
    /** Evidence, Outcomes, Feedback, Proposed backlog changes (always, in that order), then Unsorted only when it holds an entry. */
    readonly columns: readonly ReviewColumn[];
    readonly evidence: number;
    readonly outcomes: number;
    readonly feedback: number;
    readonly changes: number;
    readonly issues: readonly ReviewIssue[];
}

export const REVIEW_HEADINGS: Readonly<Record<ReviewKind | 'unsorted', string>> = { evidence: 'Evidence', outcome: 'Outcomes', feedback: 'Feedback', change: 'Proposed backlog changes', unsorted: 'Unsorted' };
/** The two pairs of kinds a link may join, written from the first to the second. */
export const REVIEW_LINKS: readonly (readonly [ReviewKind, ReviewKind])[] = [['evidence', 'outcome'], ['feedback', 'change']];
const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
/** "1 entry", "3 entries". */
export const reviewCount = (n: number): string => n === 1 ? '1 entry' : `${n} entries`;
/** "4 evidence, 2 outcomes, 3 feedback, 1 proposed change" ("1 outcome", "1 proposed change" when the number is 1; "evidence" and "feedback" never change). */
export const reviewCaption = (evidence: number, outcomes: number, feedback: number, changes: number): string => `${evidence} evidence, ${outcomes} outcome${outcomes === 1 ? '' : 's'}, ${feedback} feedback, ${changes} proposed change${changes === 1 ? '' : 's'}`;

export function computeReview(inputs: readonly ReviewEntryInput[], links: readonly ReviewLinkInput[], sprintGoal: unknown, sprint: unknown): ReviewResult {
    const issues: ReviewIssue[] = [];
    const goal = clean(sprintGoal);
    if (!goal) issues.push({ code: 'DDN-REVIEW-GOAL', message: 'A review sheet needs a sprint goal: set the view option sprint_goal', incomplete: true });
    const entries: ReviewEntry[] = inputs.map(n => {
        const k = clean(n.kind), kind = (REVIEW_KINDS as readonly string[]).includes(k) ? k as ReviewKind : '', s = clean(n.status);
        return { key: n.key, title: n.title, kind, note: clean(n.note), source: kind === 'evidence' || kind === 'feedback' ? clean(n.source) : '', status: kind === 'change' && (REVIEW_STATUSES as readonly string[]).includes(s) ? s as ReviewStatus : '' };
    });
    const byKey = new Map(entries.map(e => [e.key, e] as const));
    inputs.forEach((n, i) => {
        const written = clean(n.kind), e = entries[i]!, status = clean(n.status);
        if (!written) issues.push({ code: 'DDN-REVIEW-KIND', message: 'This entry has no kind: set x_review.kind to evidence, outcome, feedback or change', key: n.key, incomplete: true });
        else if (!e.kind) issues.push({ code: 'DDN-REVIEW-KIND', message: `kind is evidence, outcome, feedback or change, and "${written}" is none of them`, key: n.key, error: true });
        if (status) {
            if (e.kind && e.kind !== 'change') issues.push({ code: 'DDN-REVIEW-STATUS', message: 'A status is read on a proposed backlog change only', key: n.key });
            else if (!(REVIEW_STATUSES as readonly string[]).includes(status)) issues.push({ code: 'DDN-REVIEW-STATUS', message: 'status is proposed, accepted or declined; any other word is not drawn', key: n.key });
        }
    });
    // A link is written from evidence to the outcome it supports, or from feedback to the change it prompted. A repeated link is checked once.
    const seen = new Set<string>(), supported = new Set<string>();
    for (const link of links) {
        const a = byKey.get(link.from), z = byKey.get(link.to), id = link.from + '\0' + link.to;
        if (!a || !z || seen.has(id)) continue;
        seen.add(id);
        if (REVIEW_LINKS.some(([from, to]) => a.kind === from && z.kind === to)) { if (z.kind === 'outcome') supported.add(z.key); continue; }
        issues.push({ code: 'DDN-REVIEW-LINK', message: 'A link goes from evidence to an outcome or from feedback to a change, and this one joins another pair', key: link.from, error: true });
    }
    for (const e of entries) if (e.kind === 'outcome' && !supported.has(e.key)) issues.push({ code: 'DDN-REVIEW-EVIDENCE', message: 'Outcome claimed without linked evidence: link evidence to this outcome', key: e.key });
    const columns: ReviewColumn[] = REVIEW_KINDS.map(kind => ({ kind, heading: REVIEW_HEADINGS[kind], entries: entries.filter(e => e.kind === kind) }));
    const unsorted = entries.filter(e => !e.kind);
    if (unsorted.length) columns.push({ kind: '', heading: REVIEW_HEADINGS.unsorted, entries: unsorted });
    const count = (kind: ReviewKind) => entries.filter(e => e.kind === kind).length;
    return { sprintGoal: goal, sprint: clean(sprint), entries, columns, evidence: count('evidence'), outcomes: count('outcome'), feedback: count('feedback'), changes: count('change'), issues };
}
