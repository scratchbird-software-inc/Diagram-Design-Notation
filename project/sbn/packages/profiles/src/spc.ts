/**
 * spc.chart@1 (catalogue C066, initial statistical-control pack): the statistics of one individuals and moving-range chart, shared by the verifier and the renderer.
 * Everything comes from numbers the author wrote (objects with x_spc label, value, note; the view options unit and spc_baseline). The only computed values are X-bar,
 * the moving ranges, MR-bar, UCL, LCL and the flags: the formulas are in standard/codex/SPC-RULES.md. The axis ranges are drawing code and live in the presentation package.
 */
export interface SpcInput { readonly key: string; readonly title: string; readonly label?: unknown; readonly value?: unknown; readonly note?: unknown }
/** `incomplete` marks something only missing (a value, a baseline): a warning while the file is a draft, an error in a review. `error` marks a wrong value. */
export interface SpcIssue { readonly code: 'DDN-SPC-VALUE' | 'DDN-SPC-BASELINE' | 'DDN-SPC-EMPTY' | 'DDN-SPC-DUPLICATE'; readonly message: string; readonly key?: string; readonly incomplete?: boolean; readonly error?: boolean }
export interface SpcPoint {
    readonly key: string; readonly label: string; readonly note: string;
    /** The written value; undefined when absent or not a finite number (the point is not plotted). */
    readonly value: number | undefined;
    /** The moving range to the previous valid point (undefined for the first valid point and for a point not plotted). */
    readonly mr: number | undefined;
    readonly inBaseline: boolean; readonly flagged: boolean;
    /** What was written when the value is present but not a finite number (drawn under the charts); '' otherwise. */
    readonly written: string;
}
export interface SpcResult {
    readonly unit: string; readonly points: readonly SpcPoint[];
    /** Valid points, baseline points and flagged points. */
    readonly valid: number; readonly baseline: number; readonly flagged: number;
    /** X-bar, MR-bar, UCL and LCL; all undefined when no limits can be computed. */
    readonly xbar?: number | undefined; readonly mrbar?: number | undefined; readonly ucl?: number | undefined; readonly lcl?: number | undefined;
    /** The text of a spc_baseline that is not usable, as written; '' when none. */
    readonly badBaseline: string;
    readonly issues: readonly SpcIssue[];
}
const clean = (v: unknown): string => typeof v === 'string' ? v.trim() : '';
const r12 = (v: number): number => Number(v.toPrecision(12));
/** A displayed number: at most 4 decimals, trailing zeros removed, never "-0". */
export const spcNumber = (v: number): string => String(Number(v.toFixed(4)) || 0);
export const spcCaption = (n: number, b: number, k: number): string => `${n} point${n === 1 ? '' : 's'}, ${b} in the baseline, ${k} outside the limits`;
export const spcLabel = (v: unknown): string => typeof v === 'number' && Number.isFinite(v) ? String(v) : clean(v);

export function computeSpc(inputs: readonly SpcInput[], unit: unknown, baselineOption: unknown): SpcResult {
    const issues: SpcIssue[] = [], seen = new Set<string>();
    const rows = inputs.map(n => {
        const label = spcLabel(n.label) || clean(n.title), v = n.value;
        if (label) { const k = label.toLowerCase(); if (seen.has(k)) issues.push({ code: 'DDN-SPC-DUPLICATE', message: `Two points are labelled "${label}"`, key: n.key }); else seen.add(k); }
        let value: number | undefined, written = '';
        if (v === undefined || v === null) issues.push({ code: 'DDN-SPC-VALUE', message: 'This point has no value: set x_spc.value (it is not plotted)', key: n.key });
        else if (typeof v === 'number' && Number.isFinite(v)) value = v;
        else { written = typeof v === 'string' ? v : String(v); issues.push({ code: 'DDN-SPC-VALUE', message: `value must be a finite number, and ${typeof v === 'number' ? String(v) : '"' + String(v) + '"'} is not one (the point is not plotted)`, key: n.key, error: true }); }
        return { key: n.key, label, note: clean(n.note), value, written };
    });
    if (!inputs.length) issues.push({ code: 'DDN-SPC-EMPTY', message: 'This chart has no points: add one element for each measurement with x_spc.value' });
    const valid = rows.filter(r => r.value !== undefined).length;
    let size = valid, usable = true, badBaseline = '';
    if (baselineOption !== undefined && baselineOption !== null) {
        if (typeof baselineOption === 'number' && Number.isInteger(baselineOption) && baselineOption >= 2 && baselineOption <= valid) size = baselineOption;
        else { usable = false; badBaseline = String(baselineOption); issues.push({ code: 'DDN-SPC-BASELINE', message: `spc_baseline must be a whole number from 2 to the number of valid points (${valid}), and ${typeof baselineOption === 'number' ? String(baselineOption) : '"' + String(baselineOption) + '"'} is not one: no limits are computed`, error: true }); }
    } else if (valid < 2) { usable = false; if (inputs.length) issues.push({ code: 'DDN-SPC-BASELINE', message: `The baseline has ${valid} valid point${valid === 1 ? '' : 's'}; at least 2 are needed to compute the limits`, incomplete: true }); }
    // The moving ranges join consecutive VALID points (a missing point between them does not stop them being consecutive).
    let previous: number | undefined, count = 0;
    const withMr = rows.map(r => {
        if (r.value === undefined) return { ...r, mr: undefined, inBaseline: false };
        const mr = previous === undefined ? undefined : Math.abs(r.value - previous); previous = r.value; count += 1;
        return { ...r, mr, inBaseline: usable && count <= size };
    });
    const base = withMr.filter(r => r.inBaseline), mrs = base.filter(r => r.mr !== undefined).map(r => r.mr!);
    // A moving range counts when BOTH of its points are baseline points: baseline points are the first valid points, so the previous valid point of a baseline point is one too.
    const xbar = usable ? r12(base.reduce((s, r) => s + r.value!, 0) / base.length) : undefined;
    const mrbar = usable && mrs.length ? r12(mrs.reduce((s, m) => s + m, 0) / mrs.length) : undefined;
    const ucl = xbar !== undefined && mrbar !== undefined ? r12(xbar + 2.66 * mrbar) : undefined, lcl = xbar !== undefined && mrbar !== undefined ? r12(xbar - 2.66 * mrbar) : undefined;
    const points: SpcPoint[] = withMr.map(r => ({ key: r.key, label: r.label, note: r.note, value: r.value, mr: r.mr, inBaseline: r.inBaseline, written: r.written, flagged: ucl !== undefined && lcl !== undefined && r.value !== undefined && (r12(r.value) > ucl || r12(r.value) < lcl) }));
    return { unit: clean(unit), points, valid, baseline: usable ? size : 0, flagged: points.filter(p => p.flagged).length, badBaseline, ...(ucl === undefined ? {} : { xbar, mrbar, ucl, lcl }), issues };
}
