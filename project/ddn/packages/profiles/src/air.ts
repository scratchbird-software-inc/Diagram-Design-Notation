/**
 * air.risk@1 (catalogue C106): the stages, the stakeholders, the risks, the counts and the checks of one AI risk assessment record, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: the view options air_system, air_purpose and air_stages (the lifecycle stage names separated by semicolons) and the objects with x_air (kind, interest, stakeholders, stage,
 * framework, evaluation, response, action, status, note). The record only writes down what was written: it never judges a system safe, fair or legally compliant, never assigns a risk score, never supplies or validates the
 * catalogue of any framework and never says that the list of risks is complete. The only derived values are the risk numbers and the caption. The rules are in standard/codex/AIR-RULES.md.
 */
export const AIR_RESPONSES = ['mitigate', 'accept', 'transfer', 'avoid', 'monitor'] as const;
export const AIR_STATUSES = ['open', 'in progress', 'done'] as const;
export interface AirInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly interest?: unknown; readonly stakeholders?: unknown; readonly stage?: unknown; readonly framework?: unknown; readonly evaluation?: unknown; readonly response?: unknown; readonly action?: unknown; readonly status?: unknown; readonly note?: unknown }
export type AirCode = 'DDN-AIR-SYSTEM' | 'DDN-AIR-KIND' | 'DDN-AIR-RESPONSE' | 'DDN-AIR-STAKEHOLDER' | 'DDN-AIR-STAGE' | 'DDN-AIR-STAGES' | 'DDN-AIR-EVALUATION' | 'DDN-AIR-ACTION' | 'DDN-AIR-STATUS' | 'DDN-AIR-DUPLICATE' | 'DDN-AIR-EMPTY';
/** `incomplete` marks something that is only missing (the system, the purpose, a response): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. An issue with no key belongs to the whole view. */
export interface AirIssue { readonly code: AirCode; readonly message: string; readonly key?: string | undefined; readonly incomplete?: boolean | undefined; readonly error?: boolean | undefined }
export interface AirStakeholder { readonly key: string; readonly title: string; readonly interest: string }
export interface AirRisk {
    readonly key: string;
    readonly number: number;
    readonly title: string;
    /** The stakeholder names as written in the risk, in order. */
    readonly stakeholders: readonly string[];
    readonly stage: string;
    readonly framework: string;
    readonly evaluation: string;
    /** The response as written ('' when none); `known` says whether it is one of the five words. */
    readonly response: string;
    readonly known: boolean;
    readonly action: string;
    readonly status: string;
    readonly note: string;
}
export interface AirResult { readonly stages: readonly string[]; readonly stakeholders: readonly AirStakeholder[]; readonly risks: readonly AirRisk[]; readonly counts: Readonly<Record<(typeof AIR_RESPONSES)[number], number>>; readonly issues: readonly AirIssue[] }

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
/** Two texts are the same when they are equal ignoring capital letters, spaces at both ends and repeated spaces. */
export const airSame = (text: string): string => text.trim().toLowerCase().replace(/\s+/g, ' ');
/** A list: split at every semicolon, each item trimmed, empty items dropped. */
export const airList = (value: unknown): string[] => typeof value === 'string' ? value.split(';').map(s => s.trim()).filter(Boolean) : [];
export function computeAir(inputs: readonly AirInput[], system: unknown, purpose: unknown, stagesText: unknown): AirResult {
    const issues: AirIssue[] = [], stages = airList(stagesText), names = stages.map(airSame);
    if (!clean(system)) issues.push({ code: 'DDN-AIR-SYSTEM', message: 'No system name is written (air_system)', incomplete: true });
    if (!clean(purpose)) issues.push({ code: 'DDN-AIR-SYSTEM', message: 'No purpose is written (air_purpose)', incomplete: true });
    if (new Set(names).size < names.length) issues.push({ code: 'DDN-AIR-STAGES', message: 'air_stages names a stage twice', error: true });
    const stakeholders: AirStakeholder[] = [], risksIn: AirInput[] = [];
    for (const s of inputs) {
        const kind = clean(s.kind);
        if (kind === 'stakeholder') stakeholders.push({ key: s.key, title: clean(s.title), interest: clean(s.interest) });
        else { if (kind && kind !== 'risk') issues.push({ code: 'DDN-AIR-KIND', message: 'The kind of an object must be stakeholder or risk', key: s.key, error: true }); risksIn.push(s); }
    }
    const lookup = (text: string) => text.trim().toLowerCase(), known = new Set(stakeholders.map(s => lookup(s.title)).filter(Boolean));
    const seenS = new Set<string>(), seenR = new Set<string>(), counts = { mitigate: 0, accept: 0, transfer: 0, avoid: 0, monitor: 0 };
    for (const s of stakeholders) { const id = airSame(s.title); if (id) { if (seenS.has(id)) issues.push({ code: 'DDN-AIR-DUPLICATE', message: `Two stakeholders have the same title: ${s.title}`, key: s.key }); else seenS.add(id); } }
    const risks: AirRisk[] = risksIn.map((s, i) => {
        const list = airList(s.stakeholders), stage = clean(s.stage), response = clean(s.response), status = clean(s.status), evaluation = clean(s.evaluation), action = clean(s.action), title = clean(s.title);
        const ok = (AIR_RESPONSES as readonly string[]).includes(response);
        if (!list.length) issues.push({ code: 'DDN-AIR-STAKEHOLDER', message: 'This risk names no stakeholder', key: s.key });
        for (const n of list) if (!known.has(lookup(n))) issues.push({ code: 'DDN-AIR-STAKEHOLDER', message: `The stakeholder "${n}" is not a stakeholder of this view`, key: s.key, error: true });
        if (stages.length) {
            if (!stage) issues.push({ code: 'DDN-AIR-STAGE', message: 'This risk has no stage', key: s.key });
            else if (!names.includes(airSame(stage))) issues.push({ code: 'DDN-AIR-STAGE', message: `The stage "${stage}" is not one of air_stages`, key: s.key, error: true });
        }
        if (!response) issues.push({ code: 'DDN-AIR-RESPONSE', message: 'This risk has no response', key: s.key, incomplete: true });
        else if (!ok) issues.push({ code: 'DDN-AIR-RESPONSE', message: `The response "${response}" is not one of mitigate, accept, transfer, avoid, monitor`, key: s.key, error: true });
        else counts[response as keyof typeof counts]++;
        if ((response === 'accept' || response === 'monitor') && !evaluation) issues.push({ code: 'DDN-AIR-EVALUATION', message: 'A response was chosen without an evaluation', key: s.key });
        if ((response === 'mitigate' || response === 'transfer' || response === 'avoid') && !action) issues.push({ code: 'DDN-AIR-ACTION', message: `The response ${response} has no action`, key: s.key });
        if (status && !(AIR_STATUSES as readonly string[]).includes(status)) issues.push({ code: 'DDN-AIR-STATUS', message: `The status "${status}" is not one of open, in progress, done`, key: s.key, error: true });
        const id = airSame(title);
        if (id) { if (seenR.has(id)) issues.push({ code: 'DDN-AIR-DUPLICATE', message: `Two risks have the same title: ${title}`, key: s.key }); else seenR.add(id); }
        return { key: s.key, number: i + 1, title, stakeholders: list, stage, framework: clean(s.framework), evaluation, response, known: ok, action, status, note: clean(s.note) };
    });
    if (!risks.length) issues.push({ code: 'DDN-AIR-EMPTY', message: 'No risk is written' });
    return { stages, stakeholders, risks, counts, issues };
}
/** "8 risks: 3 mitigate, 2 accept, 1 transfer, 1 avoid, 1 monitor; 4 stakeholders": zero counts are left out of the list, "1 risk", "1 stakeholder"; a risk with a missing or unknown response is in the first number only. */
export function airCaption(result: AirResult): string {
    const n = result.risks.length, s = result.stakeholders.length, parts = AIR_RESPONSES.filter(w => result.counts[w]).map(w => `${result.counts[w]} ${w}`);
    return `${n} ${n === 1 ? 'risk' : 'risks'}${parts.length ? ': ' + parts.join(', ') : ''}; ${s} ${s === 1 ? 'stakeholder' : 'stakeholders'}`;
}
