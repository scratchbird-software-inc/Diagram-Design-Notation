/**
 * bim.issues@1 (catalogue C155): the topics, comments, referenced components, viewpoints and attachments of one issue record in the form of a BCF issue list, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: the topics (containers, in the order written) and what they hold (objects: comments, components, viewpoints and attachments). The derived values are only counts, the order of the comments
 * by their written time, the days from the date of `created` to the date of `due`, and the number of topics that name one component. Nothing is read from a BCF package, no geometry is read and no clash is found: this is the record of
 * the issues as written. The status, priority and type words are the author's. The rules are in standard/codex/BIM-ISSUES-RULES.md.
 */
export const BCF_MAX_TOPICS = 40;
export const BCF_MAX_ROWS = 200;
export const BCF_KINDS = ['comment', 'component', 'viewpoint', 'attachment'] as const;
/** The fields each kind of item reads (the title is the text of a comment and the name of a component, and a label of a viewpoint and an attachment). A field of another kind is not read. */
export const BCF_FIELDS: Readonly<Record<'comment' | 'component' | 'viewpoint' | 'attachment', readonly string[]>> = { comment: ['author', 'at'], component: ['ifc_guid'], viewpoint: ['snapshot', 'note'], attachment: ['file', 'supported', 'reason'] };
export type BcfKind = typeof BCF_KINDS[number];
export interface BcfTopicInput {
    readonly key: string; readonly title: string; readonly kind?: unknown; readonly status?: unknown; readonly priority?: unknown; readonly topicType?: unknown; readonly assignedTo?: unknown; readonly due?: unknown; readonly creator?: unknown; readonly created?: unknown;
    readonly members: readonly string[];
}
export interface BcfObjectInput {
    readonly key: string; readonly title: string; readonly kind?: unknown; readonly author?: unknown; readonly at?: unknown; readonly ifcGuid?: unknown; readonly snapshot?: unknown; readonly note?: unknown; readonly file?: unknown; readonly supported?: unknown; readonly reason?: unknown;
    readonly members?: readonly string[];
}
export type BcfCode = 'DDN-BCF-KIND' | 'DDN-BCF-TOPIC' | 'DDN-BCF-TIME' | 'DDN-BCF-COMMENT' | 'DDN-BCF-COMPONENT' | 'DDN-BCF-VIEWPOINT' | 'DDN-BCF-ATTACHMENT' | 'DDN-BCF-DUPLICATE' | 'DDN-BCF-OUTSIDE' | 'DDN-BCF-LIMIT' | 'DDN-BCF-EMPTY';
/** `error` marks a wrong value; `incomplete` marks something only missing (a warning while drafting, an error in a review). An issue with neither is a warning; one with no key belongs to the whole view. */
export interface BcfIssue { readonly code: BcfCode; readonly message: string; readonly key?: string | undefined; readonly error?: boolean | undefined; readonly incomplete?: boolean | undefined }
export interface BcfComment { readonly key: string; readonly no: number; readonly text: string; readonly author: string; readonly at: string; readonly sort: string }
export interface BcfComponent { readonly key: string; readonly no: number; readonly name: string; readonly guid: string; readonly topics: number }
export interface BcfViewpoint { readonly key: string; readonly no: number; readonly title: string; readonly snapshot: string; readonly note: string }
export interface BcfAttachment { readonly key: string; readonly no: number; readonly title: string; readonly file: string; readonly supported: string; readonly supportedWritten: string; readonly reason: string }
export interface BcfTopic {
    /** `no` is the number of the topic in the order written, from 1 (drawn T1, T2, ...). */
    readonly key: string; readonly no: number; readonly title: string; readonly status: string; readonly priority: string; readonly topicType: string; readonly assignedTo: string; readonly due: string; readonly creator: string; readonly created: string;
    /** Days from the date of created to the date of due (may be zero or negative); undefined when either is missing or is not a date. */
    readonly days: number | undefined;
    /** Whether the topic is drawn as a card: only the first BCF_MAX_TOPICS are; the items of every topic stand in the tables. */
    readonly drawn: boolean;
    readonly comments: readonly BcfComment[]; readonly components: readonly BcfComponent[]; readonly viewpoints: readonly BcfViewpoint[]; readonly attachments: readonly BcfAttachment[];
}
/** A group of topics with one status (the words compared ignoring capital letters and extra spaces; the first spelling written names the group); the group of topics with no status comes last and has the label ''. */
export interface BcfGroup { readonly label: string; readonly topics: readonly number[] }
export interface BcfThreadRow { readonly no: number; readonly comment: BcfComment }
export interface BcfResult {
    readonly topics: readonly BcfTopic[]; readonly groups: readonly BcfGroup[];
    readonly commentCount: number; readonly componentCount: number; readonly viewpointCount: number; readonly attachmentCount: number;
    /** The rows of the four tables (every row of the topics drawn, over the limit of rows cut off at BCF_MAX_ROWS and the rest listed in notDrawn). */
    readonly thread: readonly BcfThreadRow[]; readonly componentRows: readonly { no: number; component: BcfComponent }[]; readonly viewpointRows: readonly { no: number; viewpoint: BcfViewpoint }[]; readonly attachmentRows: readonly { no: number; attachment: BcfAttachment }[];
    /** Every attachment whose supported word is no, in the order written. */
    readonly unsupported: readonly { no: number; attachment: BcfAttachment }[];
    readonly notDrawn: readonly string[]; readonly issues: readonly BcfIssue[];
}

const text = (v: unknown): string => v === undefined || v === null ? '' : typeof v === 'string' ? v.trim() : String(v);
const fold = (t: string): string => t.trim().toLowerCase().replace(/\s+/g, ' ');
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** What a topic holds: "7 comments, 5 components, 2 viewpoints, 2 attachments" ("1 comment", "1 component", "1 viewpoint", "1 attachment"). */
export const bcfHoldText = (c: number, k: number, v: number, a: number): string => `${plural(c, 'comment', 'comments')}, ${plural(k, 'component', 'components')}, ${plural(v, 'viewpoint', 'viewpoints')}, ${plural(a, 'attachment', 'attachments')}`;
/** "3 topics, 7 comments, 5 components, 2 viewpoints, 2 attachments" ("1 topic" when there is one). */
export const bcfCaption = (t: number, c: number, k: number, v: number, a: number): string => `${plural(t, 'topic', 'topics')}, ${bcfHoldText(c, k, v, a)}`;
/** The words about the days from created to due: `14 days`, `1 day`, `-3 days`, `0 days`, or `not computed`. */
export const bcfDaysText = (days: number | undefined): string => days === undefined ? 'not computed' : `${days} ${Math.abs(days) === 1 ? 'day' : 'days'}`;
const daysIn = (y: number, m: number) => m === 2 ? (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31;
/**
 * A time as written: `YYYY-MM-DD`, `YYYY-MM-DDThh:mm` or `YYYY-MM-DDThh:mm:ss`, with a real calendar date (year 1000 to 9999) and no zone. `sort` is the same time as `YYYY-MM-DDThh:mm:ss` (a missing time of day is 00:00:00), so times are
 * ordered as text; `day` is the number of days from 1970-01-01 to the date. Undefined when the text does not read.
 */
export function parseBcfTime(written: string): { sort: string; day: number } | undefined {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(written);
    if (!m) return undefined;
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]), h = m[4] === undefined ? 0 : Number(m[4]), mi = m[5] === undefined ? 0 : Number(m[5]), s = m[6] === undefined ? 0 : Number(m[6]);
    if (y < 1000 || mo < 1 || mo > 12 || d < 1 || d > daysIn(y, mo) || h > 23 || mi > 59 || s > 59) return undefined;
    const two = (n: number) => String(n).padStart(2, '0');
    return { sort: `${m[1]}-${m[2]}-${m[3]}T${two(h)}:${two(mi)}:${two(s)}`, day: Math.round(Date.UTC(y, mo - 1, d) / 86400000) };
}
/** An IFC GUID as BCF writes it: exactly 22 characters from 0-9, A-Z, a-z, _ and $. Only the length and the alphabet are checked. */
export const isBcfGuid = (t: string): boolean => /^[0-9A-Za-z_$]{22}$/.test(t);

export function computeBcf(topicsIn: readonly BcfTopicInput[], objectsIn: readonly BcfObjectInput[]): BcfResult {
    const issues: BcfIssue[] = [], add = (code: BcfCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    const notDrawn: string[] = [];
    const topicKeys = new Set(topicsIn.map(c => c.key)), objKeys = new Set(objectsIn.map(o => o.key));
    // The nesting: a topic inside a topic, an object inside an object (errors, flagged once). The first topic that lists an object holds it.
    const flagged = new Set<string>(), flag = (k: string, message: string) => { if (!flagged.has(k)) { flagged.add(k); add('DDN-BCF-OUTSIDE', message, k, true); } };
    for (const c of topicsIn) for (const m of c.members) if (topicKeys.has(m)) flag(m, 'No topic inside a topic');
    for (const o of objectsIn) for (const m of o.members ?? []) if (topicKeys.has(m) || objKeys.has(m)) flag(m, 'No object inside an object');
    const holder = new Map<string, string>();
    for (const c of topicsIn) for (const m of c.members) if (objKeys.has(m) && !holder.has(m)) holder.set(m, c.key);
    const kinds = new Map<string, BcfKind>();
    for (const o of objectsIn) {
        const kind = text(o.kind), name = text(o.title) || 'Untitled';
        if (!holder.has(o.key)) { flag(o.key, `${(BCF_KINDS as readonly string[]).includes(kind) ? 'A ' + kind : 'An element'} must stand inside a topic`); notDrawn.push(`Outside every topic, not read${kind ? ' as ' + kind : ''}: ${name}`); }
        else if ((BCF_KINDS as readonly string[]).includes(kind)) kinds.set(o.key, kind as BcfKind);
        else if (kind === '') { add('DDN-BCF-KIND', 'This element needs a kind (comment, component, viewpoint or attachment)', o.key, false, true); notDrawn.push(`No kind written: ${name}`); }
        else { add('DDN-BCF-KIND', 'An element kind inside a topic must be comment, component, viewpoint or attachment', o.key, true); notDrawn.push(`${name} (kind written: ${kind})`); }
    }
    const byKey = new Map(objectsIn.map(o => [o.key, o] as const));
    // A time that is wrong is an error; one that is missing is the caller's to report.
    const time = (written: string, what: string, key: string) => {
        const t = parseBcfTime(written);
        if (!t) add('DDN-BCF-TIME', `${what} is not a time: ${written} (write YYYY-MM-DD, YYYY-MM-DDThh:mm or YYYY-MM-DDThh:mm:ss, a real date, no zone)`, key, true);
        return t;
    };
    const titles = new Map<string, number>(); let rows: BcfTopic[] = [];
    topicsIn.forEach((c, index) => {
        const no = index + 1, title = text(c.title), shown = title || 'a topic with no title', kind = text(c.kind);
        if (kind && kind !== 'topic') add('DDN-BCF-KIND', 'A topic kind must be topic', c.key, true);
        if (!title) add('DDN-BCF-TOPIC', 'This topic has no title', c.key, false, true);
        else if (titles.has(fold(title))) add('DDN-BCF-DUPLICATE', `Two topics have the same title: ${title}`, c.key);
        else titles.set(fold(title), no);
        const status = text(c.status), creator = text(c.creator), created = text(c.created), due = text(c.due);
        if (!status) add('DDN-BCF-TOPIC', `${shown} needs a status (the author's own word)`, c.key, false, true);
        if (!creator) add('DDN-BCF-TOPIC', `${shown} needs a creator`, c.key, false, true);
        let createdDay: number | undefined, dueDay: number | undefined;
        if (!created) add('DDN-BCF-TOPIC', `${shown} needs a created time`, c.key, false, true);
        else createdDay = time(created, `${shown}: created`, c.key)?.day;
        if (due) dueDay = time(due, `${shown}: due`, c.key)?.day;
        const comments: BcfComment[] = [], components: BcfComponent[] = [], viewpoints: BcfViewpoint[] = [], attachments: BcfAttachment[] = [], guids = new Set<string>();
        for (const m of c.members) {
            const o = byKey.get(m); if (!o || holder.get(m) !== c.key) continue;
            const k = kinds.get(m), body = text(o.title); if (!k) continue;
            // A field that belongs to another kind of item is not read: it is an error and is listed, so nothing written is lost.
            for (const [field, written] of [['author', o.author], ['at', o.at], ['ifc_guid', o.ifcGuid], ['snapshot', o.snapshot], ['note', o.note], ['file', o.file], ['supported', o.supported], ['reason', o.reason]] as const) {
                if (BCF_FIELDS[k].includes(field) || !text(written)) continue;
                const a = k === 'attachment' ? 'an' : 'a';
                add('DDN-BCF-KIND', `${field} is not a field of ${a} ${k}`, m, true);
                notDrawn.push(`T${no}, ${k} ${body ? '"' + body + '"' : 'with no title'}: ${field} is not a field of ${a} ${k} (not read): ${text(written)}`);
            }
            if (k === 'comment') {
                const author = text(o.author), at = text(o.at);
                if (!body) add('DDN-BCF-COMMENT', `A comment of ${shown} needs its text (the title)`, m, false, true);
                if (!author) add('DDN-BCF-COMMENT', `A comment of ${shown} needs an author`, m, false, true);
                let sort = '';
                if (!at) add('DDN-BCF-COMMENT', `A comment of ${shown} needs a time (at)`, m, false, true);
                else sort = time(at, `A comment of ${shown}: at`, m)?.sort ?? '';
                comments.push({ key: m, no, text: body, author, at, sort });
            } else if (k === 'component') {
                const guid = text(o.ifcGuid);
                if (!body) add('DDN-BCF-COMPONENT', `A component of ${shown} needs its name (the title)`, m, false, true);
                if (!guid) add('DDN-BCF-COMPONENT', `A component of ${shown} needs an ifc_guid`, m, false, true);
                else if (!isBcfGuid(guid)) add('DDN-BCF-COMPONENT', `${body ? '"' + body + '"' : 'A component'} of ${shown}: ifc_guid must have 22 characters from 0-9, A-Z, a-z, _ and $ (it has ${[...guid].length}: ${guid})`, m, true);
                else if (guids.has(guid)) add('DDN-BCF-DUPLICATE', `${shown} names the component ${guid} twice`, m);
                if (guid) guids.add(guid);
                components.push({ key: m, no, name: body, guid, topics: 0 });
            } else if (k === 'viewpoint') {
                const snapshot = text(o.snapshot);
                if (!snapshot) add('DDN-BCF-VIEWPOINT', `A viewpoint of ${shown} needs its snapshot (a file name)`, m, false, true);
                else if (!/\.(png|jpe?g)$/i.test(snapshot)) add('DDN-BCF-VIEWPOINT', `A snapshot is a .png, .jpg or .jpeg file: ${snapshot}`, m);
                viewpoints.push({ key: m, no, title: body, snapshot, note: text(o.note) });
            } else {
                const file = text(o.file), sw = text(o.supported), reason = text(o.reason);
                if (!file) add('DDN-BCF-ATTACHMENT', `An attachment of ${shown} needs its file`, m, false, true);
                let supported = '';
                if (!sw) add('DDN-BCF-ATTACHMENT', `${file || 'An attachment'} of ${shown} needs supported (yes or no)`, m, false, true);
                else if (sw !== 'yes' && sw !== 'no') add('DDN-BCF-ATTACHMENT', `${file || 'An attachment'} of ${shown}: supported must be yes or no (written: ${sw})`, m, true);
                else supported = sw;
                if (supported === 'no' && !reason) add('DDN-BCF-ATTACHMENT', `${file || 'An attachment'} of ${shown} is marked supported no and needs a reason`, m, false, true);
                attachments.push({ key: m, no, title: body, file, supported, supportedWritten: sw, reason });
            }
        }
        const days = createdDay !== undefined && dueDay !== undefined ? dueDay - createdDay : undefined;
        rows.push({ key: c.key, no, title, status, priority: text(c.priority), topicType: text(c.topicType), assignedTo: text(c.assignedTo), due, creator, created, days, drawn: index < BCF_MAX_TOPICS, comments, components, viewpoints, attachments });
    });
    if (topicsIn.length > BCF_MAX_TOPICS) {
        add('DDN-BCF-LIMIT', `A view draws at most ${BCF_MAX_TOPICS} topics as cards (${topicsIn.length} are written): the others are listed under the picture and their items stand in the tables`);
        for (const t of rows.slice(BCF_MAX_TOPICS)) notDrawn.push(`Not drawn as a card (more than ${BCF_MAX_TOPICS} topics): T${t.no} ${t.title || 'no title'}`);
    }
    if (!topicsIn.length) add('DDN-BCF-EMPTY', 'No topic is written');
    // The groups by status.
    const groups: { label: string; key: string; topics: number[] }[] = [];
    rows.forEach((t, i) => {
        if (!t.drawn) return;
        const key = fold(t.status), g = groups.find(x => x.key === key);
        if (g) g.topics.push(i); else groups.push({ label: t.status, key, topics: [i] });
    });
    const noStatus = groups.findIndex(g => g.key === '');
    if (noStatus >= 0 && noStatus !== groups.length - 1) groups.push(groups.splice(noStatus, 1)[0]!);
    // The component named by how many topics.
    const topicsOf = new Map<string, Set<number>>();
    for (const t of rows) for (const k of t.components) if (k.guid) { const s = topicsOf.get(k.guid) ?? new Set<number>(); s.add(t.no); topicsOf.set(k.guid, s); }
    rows = rows.map(t => ({ ...t, components: t.components.map(k => ({ ...k, topics: k.guid ? topicsOf.get(k.guid)!.size : 0 })) }));
    // The four tables: the comments of each topic by their written time (a time that does not read goes last, in the order written), the others in the order written; each is cut at BCF_MAX_ROWS rows.
    const cut = <T,>(all: T[], what: string, describe: (r: T) => string): T[] => {
        if (all.length <= BCF_MAX_ROWS) return all;
        add('DDN-BCF-LIMIT', `A table lists at most ${BCF_MAX_ROWS} rows (${all.length} ${what} are written): the others are listed under the picture`);
        for (const r of all.slice(BCF_MAX_ROWS)) notDrawn.push(`Not drawn (more than ${BCF_MAX_ROWS} ${what}): ${describe(r)}`);
        return all.slice(0, BCF_MAX_ROWS);
    };
    const threadAll: BcfThreadRow[] = [];
    for (const t of rows) {
        const ordered = t.comments.map((c, i) => ({ c, i })).sort((a, b) => (a.c.sort && b.c.sort ? (a.c.sort < b.c.sort ? -1 : a.c.sort > b.c.sort ? 1 : 0) : a.c.sort ? -1 : b.c.sort ? 1 : 0) || a.i - b.i);
        for (const { c } of ordered) threadAll.push({ no: t.no, comment: c });
    }
    const thread = cut(threadAll, 'comments', r => `T${r.no}, ${r.comment.at || 'no time'}, ${r.comment.author || 'no author'}, ${r.comment.text || 'no text'}`);
    const componentRows = cut(rows.flatMap(t => t.components.map(component => ({ no: t.no, component }))), 'components', r => `T${r.no}, ${r.component.guid || 'no guid'}, ${r.component.name || 'no name'}`);
    const viewpointRows = cut(rows.flatMap(t => t.viewpoints.map(viewpoint => ({ no: t.no, viewpoint }))), 'viewpoints', r => `T${r.no}, ${r.viewpoint.snapshot || 'no snapshot'}`);
    const attachmentRows = cut(rows.flatMap(t => t.attachments.map(attachment => ({ no: t.no, attachment }))), 'attachments', r => `T${r.no}, ${r.attachment.file || 'no file'}`);
    const unsupported = rows.flatMap(t => t.attachments.filter(a => a.supported === 'no').map(attachment => ({ no: t.no, attachment })));
    const sum = (f: (t: BcfTopic) => number) => rows.reduce((a, t) => a + f(t), 0);
    return { topics: rows, groups, commentCount: sum(t => t.comments.length), componentCount: sum(t => t.components.length), viewpointCount: sum(t => t.viewpoints.length), attachmentCount: sum(t => t.attachments.length), thread, componentRows, viewpointRows, attachmentRows, unsupported, notDrawn, issues };
}
