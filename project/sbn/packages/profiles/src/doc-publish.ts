/**
 * doc.publish@1 (catalogue C129): the matrix, the lists and the checks of one conditional publication plan, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: topics (objects with x_publish required, for, variant and note), output profiles (containers with x_publish audiences, variants, policy and note) and references
 * (connectors, assoc, from one topic to another, with an optional link text). A topic is IN a profile when its audience list is empty or shares a word with the audiences of the profile AND its variant list is empty or
 * shares a word with the variants of the profile (words are compared ignoring capital letters and extra spaces). The only derived values are those matches, the counts of what is in, a required topic that a profile
 * would drop (an error: nothing is dropped silently) and a reference whose target is out of a profile whose source is in (unresolved: an error under the policy fail, a warning that names the dropped reference under
 * the policy omit). Nothing is built, published, sent, graded or certified; a reference is authored text and is never opened; an audience is only a word the author wrote and nothing is read from a person. The rules are
 * in standard/codex/DOC-PUBLISH-RULES.md.
 */
export const PUBLISH_TOPIC_KIND = 'topic', PUBLISH_PROFILE_KIND = 'profile', PUBLISH_REF_KIND = 'ref';
/** The two policy words. */
export const PUBLISH_POLICIES: readonly string[] = ['fail', 'omit'];
/** At most this many profiles (columns of the matrix) and topics (rows) are drawn; a larger plan is an error and the rest is listed, not drawn. */
export const PUBLISH_MAX_PROFILES = 6, PUBLISH_MAX_TOPICS = 40;
/** The two fixed lines of the section "How this was computed". */
export const PUBLISH_RULE: readonly string[] = [
    'A topic is in a profile when its For list is empty or shares a word with the audiences of the profile, and its Variant list is empty or shares a word with the variants of the profile. Words are compared ignoring capital letters and extra spaces.',
    'This is a plan that was written by hand: nothing is built, published, sent, graded or certified, and a reference is drawn as written and is never opened.',
];
export interface PublishTopicInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly required?: unknown; readonly for?: unknown; readonly variant?: unknown; readonly note?: unknown; readonly members?: readonly string[] }
export interface PublishProfileInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly audiences?: unknown; readonly variants?: unknown; readonly policy?: unknown; readonly note?: unknown; readonly members: readonly string[] }
export interface PublishRefInput { readonly key: string; readonly from: string; readonly to: string; readonly kind?: unknown; readonly note?: unknown }
export type PublishCode = 'SBN-PUBLISH-KIND' | 'SBN-PUBLISH-TOPIC' | 'SBN-PUBLISH-PROFILE' | 'SBN-PUBLISH-REQUIRED' | 'SBN-PUBLISH-POLICY' | 'SBN-PUBLISH-WORDS' | 'SBN-PUBLISH-LINK' | 'SBN-PUBLISH-LOSS'
    | 'SBN-PUBLISH-UNRESOLVED' | 'SBN-PUBLISH-DUPLICATE' | 'SBN-PUBLISH-UNUSED' | 'SBN-PUBLISH-OUTSIDE' | 'SBN-PUBLISH-EMPTY' | 'SBN-PUBLISH-LIMIT';
/** `error` marks a wrong value; `incomplete` marks a missing one (a warning while drafting, an error in a review); any other issue is a warning. An issue with no key belongs to the whole view. */
export interface PublishIssue { readonly code: PublishCode; readonly message: string; readonly key?: string | undefined; readonly error?: boolean | undefined; readonly incomplete?: boolean | undefined }
/** One block under the tables: a heading and its lines. */
export interface PublishSection { readonly title: string; readonly lines: readonly string[] }
export interface PublishResult {
    /** The headers and the rows of the matrix of topics by profile, and of the table of the profiles. */
    readonly matrixHeaders: readonly string[]; readonly matrix: readonly (readonly string[])[]; readonly profileHeaders: readonly string[]; readonly profileRows: readonly (readonly string[])[];
    /** One block for each profile drawn: the resolved topics, the required topics lost and the reference problems. */
    readonly resolved: readonly PublishSection[];
    readonly topicCount: number; readonly profileCount: number; readonly refCount: number;
    /** The lines of the lists under the tables, in the order written. */
    readonly references: readonly string[]; readonly notes: readonly string[]; readonly notDrawn: readonly string[];
    readonly issues: readonly PublishIssue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
const same = (text: string): string => text.trim().toLowerCase().replace(/\s+/g, ' ');
const written = (v: unknown): string => v === undefined || v === null ? '' : typeof v === 'string' ? v.trim() : String(v);
const missing = (v: unknown): boolean => written(v) === '';
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "5 topics, 3 profiles, 3 references" ("1 topic", "1 profile", "1 reference"). */
export const publishCaption = (topics: number, profiles: number, refs: number): string => `${plural(topics, 'topic', 'topics')}, ${plural(profiles, 'profile', 'profiles')}, ${plural(refs, 'reference', 'references')}`;
interface Word { readonly text: string; readonly id: string }
/** The words of a list written with ";" between them: trimmed, each run of white space made one space, in the order written; an empty word and a repeated word (ignoring capital letters) are reported and left out. */
export const publishWords = (v: unknown): { words: Word[]; empty: boolean; repeated: string[] } => {
    const out: Word[] = [], repeated: string[] = []; let empty = false;
    const text = written(v);
    if (text) for (const part of text.split(';')) {
        const t = part.trim().replace(/\s+/g, ' ');
        if (!t) { empty = true; continue; }
        if (out.some(w => w.id === same(t))) { repeated.push(t); continue; }
        out.push({ text: t, id: same(t) });
    }
    return { words: out, empty, repeated };
};

export function computePublish(profilesIn: readonly PublishProfileInput[], topicsIn: readonly PublishTopicInput[], refsIn: readonly PublishRefInput[]): PublishResult {
    const issues: PublishIssue[] = [], add = (code: PublishCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    const profileKeys = new Set(profilesIn.map(c => c.key)), topicKeys = new Set(topicsIn.map(o => o.key));
    const notDrawn: string[] = [], notTopic = new Set<string>();
    for (const c of profilesIn) { const kind = clean(c.kind); if (kind && kind !== PUBLISH_PROFILE_KIND) add('SBN-PUBLISH-KIND', 'A profile kind must be profile', c.key, true); }
    for (const o of topicsIn) { const kind = clean(o.kind); if (kind && kind !== PUBLISH_TOPIC_KIND) { add('SBN-PUBLISH-KIND', 'A topic kind must be topic', o.key, true); notTopic.add(o.key); notDrawn.push(`${clean(o.title) || 'Untitled'}, kind ${kind}: not a topic, not counted`); } }
    // Nothing is written inside a profile or inside a topic (errors, flagged once); what is written inside is still counted as what it is.
    const flagged = new Set<string>(), flag = (k: string, message: string) => { if (!flagged.has(k)) { flagged.add(k); add('SBN-PUBLISH-OUTSIDE', message, k, true); } };
    for (const c of profilesIn) for (const m of c.members) if (profileKeys.has(m)) flag(m, 'No profile inside a profile'); else if (topicKeys.has(m)) flag(m, 'No topic inside a profile');
    for (const o of topicsIn) for (const m of o.members ?? []) if (profileKeys.has(m) || topicKeys.has(m)) flag(m, 'No element inside a topic');
    // The words of a list, with the checks of the list.
    const listOf = (v: unknown, owner: string, key: string, what: string) => {
        const r = publishWords(v);
        if (r.empty) add('SBN-PUBLISH-WORDS', `${owner}: the ${what} list has an empty word`, key);
        for (const w of r.repeated) add('SBN-PUBLISH-WORDS', `${owner}: the ${what} list repeats the word ${w}`, key);
        return r.words;
    };
    // The profiles drawn: the first PUBLISH_MAX_PROFILES, in the order written.
    interface P { readonly c: PublishProfileInput; readonly title: string; readonly audiences: Word[]; readonly variants: Word[]; readonly policy: string; readonly policyText: string; readonly index: number }
    const drawnProfiles: P[] = [], profileTitleSeen = new Set<string>(); let profileNo = 0;
    for (const c of profilesIn) {
        profileNo++;
        const raw = clean(c.title), id = same(raw), title = raw || `Profile ${profileNo}`;
        if (!raw) add('SBN-PUBLISH-PROFILE', 'This profile has no title', c.key, false, true);
        else if (profileTitleSeen.has(id)) add('SBN-PUBLISH-DUPLICATE', `Two profiles have the same title: ${raw}`, c.key); else profileTitleSeen.add(id);
        const audiences = listOf(c.audiences, title, c.key, 'audiences'), variants = listOf(c.variants, title, c.key, 'variants');
        if (!audiences.length) add('SBN-PUBLISH-PROFILE', `${title} lists no audience`, c.key, false, true);
        let policy = '', policyText = 'not written';
        if (!missing(c.policy)) { const word = same(written(c.policy)); if (PUBLISH_POLICIES.includes(word)) { policy = word; policyText = word; } else { add('SBN-PUBLISH-POLICY', `The reference policy must be one of ${PUBLISH_POLICIES.join(', ')}, not ${written(c.policy)}`, c.key, true); policyText = `not read: ${written(c.policy)}`; } }
        else add('SBN-PUBLISH-POLICY', `${title} has no reference policy`, c.key, false, true);
        if (drawnProfiles.length < PUBLISH_MAX_PROFILES) drawnProfiles.push({ c, title, audiences, variants, policy, policyText, index: drawnProfiles.length });
        else notDrawn.push(`${title}, profile number ${profileNo}: beyond the ${PUBLISH_MAX_PROFILES} profiles drawn, not drawn`);
    }
    if (profilesIn.length > PUBLISH_MAX_PROFILES) add('SBN-PUBLISH-LIMIT', `At most ${PUBLISH_MAX_PROFILES} profiles are drawn; ${profilesIn.length} are written`, undefined, true);
    // The topics drawn: the first PUBLISH_MAX_TOPICS, in the order written.
    interface T { readonly o: PublishTopicInput; readonly title: string; readonly required: boolean; readonly requiredText: string; readonly forWords: Word[]; readonly variantWords: Word[]; readonly index: number }
    const drawnTopics: T[] = [], topicTitleSeen = new Set<string>(); let topicNo = 0, topicsWritten = 0;
    for (const o of topicsIn) {
        if (notTopic.has(o.key)) continue;
        topicNo++; topicsWritten++;
        const raw = clean(o.title), id = same(raw), title = raw || `Topic ${topicNo}`;
        if (!raw) add('SBN-PUBLISH-TOPIC', 'This topic has no title', o.key, false, true);
        else if (topicTitleSeen.has(id)) add('SBN-PUBLISH-DUPLICATE', `Two topics have the same title: ${raw}`, o.key); else topicTitleSeen.add(id);
        let required = false, requiredText = 'optional';
        if (!missing(o.required)) { const word = same(written(o.required)); if (word === 'yes') { required = true; requiredText = 'required'; } else if (word !== 'no') { add('SBN-PUBLISH-REQUIRED', `Required must be yes or no, not ${written(o.required)}`, o.key, true); requiredText = `not read: ${written(o.required)}`; } }
        const forWords = listOf(o.for, title, o.key, 'For'), variantWords = listOf(o.variant, title, o.key, 'Variant');
        if (drawnTopics.length < PUBLISH_MAX_TOPICS) drawnTopics.push({ o, title, required, requiredText, forWords, variantWords, index: drawnTopics.length });
        else notDrawn.push(`${title}, topic number ${topicNo}: beyond the ${PUBLISH_MAX_TOPICS} topics drawn, not drawn`);
    }
    if (topicsWritten > PUBLISH_MAX_TOPICS) add('SBN-PUBLISH-LIMIT', `At most ${PUBLISH_MAX_TOPICS} topics are drawn; ${topicsWritten} are written`, undefined, true);
    const topicAt = new Map(drawnTopics.map(t => [t.o.key, t] as const));
    const titleOf = (k: string) => { const t = topicsIn.find(o => o.key === k); return t ? clean(t.title) || 'Untitled' : profilesIn.some(c => c.key === k) ? clean(profilesIn.find(c => c.key === k)!.title) || 'Untitled' : 'Untitled'; };
    // The references: from a topic to another topic, counted once for a pair.
    const refs: { key: string; from: T; to: T; note: string }[] = [], pairSeen = new Set<string>();
    for (const l of refsIn) {
        const kind = clean(l.kind), detail = `${titleOf(l.from)} to ${titleOf(l.to)}${clean(l.note) ? ', note ' + clean(l.note) : ''}`;
        if (kind && kind !== PUBLISH_REF_KIND) { add('SBN-PUBLISH-KIND', 'A reference kind must be ref', l.key, true); notDrawn.push(`${detail}: kind ${kind}, not a reference, not counted`); continue; }
        if (!topicKeys.has(l.from) || !topicKeys.has(l.to) || notTopic.has(l.from) || notTopic.has(l.to)) { add('SBN-PUBLISH-LINK', 'A reference must go from a topic to another topic', l.key, true); notDrawn.push(`${detail}: not from a topic to a topic, not counted`); continue; }
        if (l.from === l.to) { add('SBN-PUBLISH-LINK', 'A reference cannot go from a topic to itself', l.key, true); notDrawn.push(`${detail}: from a topic to itself, not counted`); continue; }
        const a = topicAt.get(l.from), b = topicAt.get(l.to);
        if (!a || !b) { notDrawn.push(`${detail}: its source or its target is not drawn, not counted`); continue; }
        const pair = l.from + '\0' + l.to;
        if (pairSeen.has(pair)) { add('SBN-PUBLISH-DUPLICATE', `${a.title} refers to ${b.title} twice`, l.key); notDrawn.push(`${detail}: written twice, counted once`); continue; }
        pairSeen.add(pair); refs.push({ key: l.key, from: a, to: b, note: clean(l.note) });
    }
    // The match of each topic with each profile.
    interface M { readonly inside: boolean; readonly text: string }
    const match = (t: T, p: P): M => {
        const audience = t.forWords.length === 0 || t.forWords.some(w => p.audiences.some(x => x.id === w.id)), variant = t.variantWords.length === 0 || t.variantWords.some(w => p.variants.some(x => x.id === w.id));
        if (audience && variant) {
            const a = t.forWords.length === 0 ? 'all audiences' : 'audience ' + t.forWords.filter(w => p.audiences.some(x => x.id === w.id)).map(w => w.text).join(', ');
            const v = t.variantWords.length === 0 ? 'all variants' : 'variant ' + t.variantWords.filter(w => p.variants.some(x => x.id === w.id)).map(w => w.text).join(', ');
            return { inside: true, text: `in: ${a}; ${v}` };
        }
        const why = [...(audience ? [] : ['no audience match']), ...(variant ? [] : ['no variant match'])].join('; ');
        return { inside: false, text: `out: ${why}${t.required ? '; required topic lost' : ''}` };
    };
    const cell = new Map<string, M>();
    for (const t of drawnTopics) for (const p of drawnProfiles) cell.set(t.index + ',' + p.index, match(t, p));
    const isIn = (t: T, p: P) => cell.get(t.index + ',' + p.index)!.inside;
    // The checks: a required topic that a profile would drop, a reference whose target is out, a topic that is in no profile, a profile with no topic.
    const resolved: PublishSection[] = [], profileRows: string[][] = [];
    for (const p of drawnProfiles) {
        const inTopics = drawnTopics.filter(t => isIn(t, p)), lost = drawnTopics.filter(t => t.required && !isIn(t, p));
        for (const t of lost) add('SBN-PUBLISH-LOSS', `${t.title} is required but ${p.title} would drop it`, t.o.key, true);
        const problems = refs.filter(r => isIn(r.from, p) && !isIn(r.to, p));
        const lines: string[] = [`Topics (${inTopics.length} of ${drawnTopics.length}): ${inTopics.length ? inTopics.map(t => t.title).join('; ') : 'none'}`, `Required topics lost: ${lost.length ? lost.map(t => t.title).join('; ') : 'none'}`];
        if (!problems.length) lines.push('Reference problems: none');
        for (const r of problems) {
            const verdict = p.policy === 'fail' ? 'error' : p.policy === 'omit' ? 'the reference is dropped, a warning' : 'policy not read, a warning';
            lines.push(`Reference problem: ${r.from.title} refers to ${r.to.title}, which is out. Policy ${p.policyText}: ${verdict}.`);
            add('SBN-PUBLISH-UNRESOLVED', `${r.from.title} refers to ${r.to.title}, which is out of ${p.title}${p.policy === 'omit' ? ': the reference is dropped' : ''}`, r.key, p.policy === 'fail');
        }
        if (!inTopics.length && drawnTopics.length) add('SBN-PUBLISH-EMPTY', `No topic is in ${p.title}`, p.c.key);
        resolved.push({ title: p.title, lines });
        profileRows.push([p.title, p.audiences.length ? p.audiences.map(w => w.text).join('; ') : 'not written', p.variants.length ? p.variants.map(w => w.text).join('; ') : 'none', p.policyText, `${inTopics.length} of ${drawnTopics.length}`, String(lost.length), String(problems.length)]);
    }
    if (drawnProfiles.length) for (const t of drawnTopics) if (!t.required && !drawnProfiles.some(p => isIn(t, p))) add('SBN-PUBLISH-UNUSED', `${t.title} is in no profile`, t.o.key);
    if (!profilesIn.length) add('SBN-PUBLISH-EMPTY', 'No profile is written');
    if (!topicsWritten) add('SBN-PUBLISH-EMPTY', 'No topic is written');
    const matrixHeaders = ['Topic', 'Required', 'For', 'Variant', ...drawnProfiles.map(p => p.title)];
    const matrix = drawnTopics.map(t => [t.title, t.requiredText, t.forWords.length ? t.forWords.map(w => w.text).join('; ') : 'all', t.variantWords.length ? t.variantWords.map(w => w.text).join('; ') : 'all', ...drawnProfiles.map(p => cell.get(t.index + ',' + p.index)!.text)]);
    const references = refs.map(r => `${r.from.title} to ${r.to.title}${r.note ? ': ' + r.note : ''}`);
    const notes: string[] = [];
    for (const t of drawnTopics) { const n = clean(t.o.note); if (n) notes.push(`${t.title}: ${n}`); }
    for (const p of drawnProfiles) { const n = clean(p.c.note); if (n) notes.push(`${p.title}: ${n}`); }
    return { matrixHeaders, matrix, profileHeaders: ['Profile', 'Audiences', 'Variants', 'Policy', 'Topics in', 'Required lost', 'Unresolved references'], profileRows, resolved, topicCount: drawnTopics.length, profileCount: drawnProfiles.length, refCount: refs.length, references, notes, notDrawn, issues };
}
