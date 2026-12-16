/**
 * backlog.list@1 (catalogues C040 and C041): the groups, the ranks and the checks of one product backlog, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: items (objects with x_backlog size, ready, sprint, note, evidence and owner, written in priority order) and the
 * view options product_goal and sprint_goal. The only derived values are an item's rank (its position in the written order, counted from 1) and the number of
 * items in each group. Nothing is added up, no capacity or velocity is computed and nobody is assigned. The rules are in standard/codex/BACKLOG-RULES.md.
 */

export interface BacklogItemInput {
    readonly key: string;
    readonly title: string;
    readonly size?: unknown;
    readonly ready?: unknown;
    readonly sprint?: unknown;
    readonly note?: unknown;
    readonly evidence?: unknown;
    readonly owner?: unknown;
}
/** `incomplete` marks something that is only missing (the product goal): a warning while the file is a draft, an error in a review. */
export interface BacklogIssue { readonly code: 'DDN-BACKLOG-GOAL' | 'DDN-BACKLOG-EMPTY' | 'DDN-BACKLOG-READY' | 'DDN-BACKLOG-VALUE' | 'DDN-BACKLOG-DUPLICATE'; readonly message: string; readonly key?: string; readonly incomplete?: boolean }
export interface BacklogItem {
    readonly key: string;
    readonly title: string;
    /** The position in the written order, counted from 1: the priority. */
    readonly rank: number;
    readonly size: string;
    /** The written mark: `yes` or `no`; '' for no mark, and for any other word. */
    readonly ready: 'yes' | 'no' | '';
    /** The name of the sprint the item is selected into; '' when it is not selected. */
    readonly sprint: string;
    readonly note: string;
    readonly evidence: string;
    readonly owner: string;
}
export interface BacklogGroup {
    /** The sprint name, or '' for the items that are not selected into a sprint (drawn under "Backlog"). */
    readonly sprint: string;
    readonly heading: string;
    readonly items: readonly BacklogItem[];
}
export interface BacklogResult {
    readonly productGoal: string;
    readonly sprintGoal: string;
    /** In the order written. */
    readonly items: readonly BacklogItem[];
    /** The sprints in the order their names first appear, then the items with no sprint. */
    readonly groups: readonly BacklogGroup[];
    readonly issues: readonly BacklogIssue[];
}

export const BACKLOG_HEADING = 'Backlog';
const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
/** "1 item", "3 items". */
export const backlogCount = (n: number): string => `${n} item${n === 1 ? '' : 's'}`;

export function computeBacklog(inputs: readonly BacklogItemInput[], productGoal: unknown, sprintGoal: unknown): BacklogResult {
    const issues: BacklogIssue[] = [];
    const goal = clean(productGoal);
    if (!goal) issues.push({ code: 'DDN-BACKLOG-GOAL', message: 'A backlog needs a product goal: set the view option product_goal', incomplete: true });
    if (!inputs.length) issues.push({ code: 'DDN-BACKLOG-EMPTY', message: 'The backlog has no items' });
    const items: BacklogItem[] = inputs.map((n, i) => {
        const written = clean(n.ready);
        return { key: n.key, title: n.title, rank: i + 1, size: clean(n.size), ready: written === 'yes' || written === 'no' ? written : '', sprint: clean(n.sprint), note: clean(n.note), evidence: clean(n.evidence), owner: clean(n.owner) };
    });
    const firstWith = new Map<string, string>();
    inputs.forEach((n, i) => {
        const written = clean(n.ready), item = items[i]!;
        if (written && written !== 'yes' && written !== 'no') issues.push({ code: 'DDN-BACKLOG-VALUE', message: 'ready is yes or no; any other word draws no mark', key: n.key });
        if (item.sprint && item.ready !== 'yes') issues.push({ code: 'DDN-BACKLOG-READY', message: `This item is selected into ${item.sprint} but is not marked ready`, key: n.key });
        const title = clean(n.title);
        if (title) { if (firstWith.has(title)) issues.push({ code: 'DDN-BACKLOG-DUPLICATE', message: `Another item already has the title "${title}"`, key: n.key }); else firstWith.set(title, n.key); }
    });
    const sprints: string[] = [];
    for (const item of items) if (item.sprint && !sprints.includes(item.sprint)) sprints.push(item.sprint);
    const groups: BacklogGroup[] = sprints.map(sprint => ({ sprint, heading: sprint, items: items.filter(i => i.sprint === sprint) }));
    const rest = items.filter(i => !i.sprint);
    if (rest.length) groups.push({ sprint: '', heading: BACKLOG_HEADING, items: rest });
    return { productGoal: goal, sprintGoal: clean(sprintGoal), items, groups, issues };
}
