import { parseExpression, evaluate, freeSymbols, dependencyOrder, formatNumber, EXPRESSION_FUNCTIONS, type ExprNode } from './expression.js';
/**
 * stock.flow@1 (catalogue C149): the model, the checks and the bounded simulation of one stock-and-flow diagram, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: stocks (an initial number and a unit), clouds (outside sources and sinks), auxiliaries (a formula) and constants (a number), all objects with a kind,
 * and flows (assoc connectors from one stock or cloud to another, each with a rate expression), and the view options step, horizon and report_every. A flow takes its rate out of the stock at its
 * start and puts it into the stock at its end; a cloud holds no value. The simulation is fixed-step RK4 over the explicit equations d(stock)/dt = (rates in) - (rates out), at most 10,000 steps,
 * and it only runs when nothing is missing or wrong. It claims nothing about the real system. The rules are in standard/codex/STOCK-FLOW-RULES.md.
 */
export const STOCKFLOW_KINDS = ['stock', 'cloud', 'auxiliary', 'constant'] as const;
export const STOCKFLOW_MAX_STEPS = 10000, STOCKFLOW_MAX_ROWS = 200, STOCKFLOW_MAX_POINTS = 200, STOCKFLOW_TABLE_TARGET = 10;
export type StockFlowKind = (typeof STOCKFLOW_KINDS)[number];
export interface StockFlowNodeInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly symbol?: unknown; readonly initial?: unknown; readonly value?: unknown; readonly formula?: unknown; readonly unit?: unknown; readonly note?: unknown; readonly members?: readonly string[] }
export interface StockFlowFlowInput { readonly key: string; readonly from: string; readonly to: string; readonly kind?: unknown; readonly rate?: unknown; readonly name?: unknown; readonly unit?: unknown; readonly note?: unknown }
export interface StockFlowOptions { readonly step?: unknown; readonly horizon?: unknown; readonly reportEvery?: unknown }
export type StockFlowCode = 'DDN-STOCKFLOW-KIND' | 'DDN-STOCKFLOW-SYMBOL' | 'DDN-STOCKFLOW-VALUE' | 'DDN-STOCKFLOW-EXPRESSION' | 'DDN-STOCKFLOW-CYCLE' | 'DDN-STOCKFLOW-FLOW' | 'DDN-STOCKFLOW-UNIT' | 'DDN-STOCKFLOW-OPTION' | 'DDN-STOCKFLOW-SIMULATION' | 'DDN-STOCKFLOW-OUTSIDE' | 'DDN-STOCKFLOW-EMPTY';
/** `error` marks a wrong value; `incomplete` marks something only missing (a warning while drafting, an error in a review). An issue with neither is a warning; one with no key belongs to the whole view. */
export interface StockFlowIssue { readonly code: StockFlowCode; readonly message: string; readonly key?: string | undefined; readonly error?: boolean | undefined; readonly incomplete?: boolean | undefined }
export interface StockFlowNode { readonly key: string; readonly kind: StockFlowKind; readonly title: string; readonly symbol: string; readonly unit: string; readonly note: string; readonly initial: number | undefined; readonly value: number | undefined; readonly formula: string; readonly extras: readonly string[] }
export interface StockFlowFlow { readonly key: string; readonly from: number; readonly to: number; readonly name: string; readonly unit: string; readonly rate: string; readonly note: string }
export interface StockFlowSeries { readonly node: number; readonly points: readonly (readonly [number, number])[]; readonly min: number; readonly max: number }
export interface StockFlowSimulation {
    readonly n: number; readonly step: number; readonly horizon: number; readonly every: number;
    /** The reported rows: the step number, the time and the value of each stock (in the order of `stocks`), all as text with 6 significant digits. */
    readonly rows: readonly { readonly step: number; readonly time: string; readonly values: readonly string[] }[];
    readonly series: readonly StockFlowSeries[];
}
export interface StockFlowResult {
    readonly nodes: readonly StockFlowNode[]; readonly flows: readonly StockFlowFlow[]; readonly stocks: readonly number[];
    readonly simulation: StockFlowSimulation | undefined;
    /** The reasons why nothing was simulated (empty when it was). */
    readonly notSimulated: readonly string[];
    readonly notes: readonly string[]; readonly notDrawn: readonly string[];
    readonly issues: readonly StockFlowIssue[];
}

const text = (v: unknown): string => v === undefined || v === null ? '' : typeof v === 'string' ? v.trim() : String(v);
const fold = (t: string): string => t.trim().toLowerCase().replace(/\s+/g, ' ');
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
const RESERVED = new Set(['time', ...Object.keys(EXPRESSION_FUNCTIONS)]);
/** A number written as text: an optional minus, digits, an optional decimal part and an optional exponent. */
export const stockFlowRead = (v: unknown): number | undefined => { const t = text(v); if (!/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(t)) return undefined; const x = Number(t); return Number.isFinite(x) ? x : undefined; };
/** The fields written on something that is not read, as one line of text: `symbol x, value 3`. */
const fieldsText = (fields: readonly (readonly [string, unknown])[]): string => fields.filter(([, v]) => text(v) !== '').map(([k, v]) => `${k} ${text(v)}`).join(', ');
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "simulated, RK4, step 0.5, horizon 10, 20 steps". */
export const stockFlowCaption = (step: number, horizon: number, n: number): string => `simulated, RK4, step ${formatNumber(step)}, horizon ${formatNumber(horizon)}, ${plural(n, 'step', 'steps')}`;
/** The steps a plot is drawn from: 0, k, 2k... and the last step n, with the smallest k that gives at most 200 points. */
export function stockFlowPlotSteps(n: number): number[] {
    let k = 1;
    const count = (j: number) => Math.floor(n / j) + 1 + (n % j ? 1 : 0);
    while (count(k) > STOCKFLOW_MAX_POINTS) k++;
    const out: number[] = [];
    for (let i = 0; i <= n; i += k) out.push(i);
    if (out[out.length - 1] !== n) out.push(n);
    return out;
}
/** The steps a table reports: 0, e, 2e... and the last step n. */
export function stockFlowReportSteps(n: number, every: number): number[] {
    const out: number[] = [];
    for (let i = 0; i <= n; i += every) out.push(i);
    if (out[out.length - 1] !== n) out.push(n);
    return out;
}
/** The default for report_every: the smallest whole number of steps that gives at most about ten intervals. */
export const stockFlowDefaultEvery = (n: number): number => Math.max(1, Math.ceil(n / STOCKFLOW_TABLE_TARGET));

class Stop { constructor(readonly message: string, readonly time: number, readonly step: number) {} }
interface Expr { readonly ast: ExprNode; readonly what: string }

export function computeStockFlow(nodesIn: readonly StockFlowNodeInput[], flowsIn: readonly StockFlowFlowInput[], options: StockFlowOptions = {}): StockFlowResult {
    const issues: StockFlowIssue[] = [], blockers: string[] = [], notDrawn: string[] = [], notes: string[] = [];
    const add = (code: StockFlowCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => { issues.push({ code, message, key, error, incomplete }); if (error || incomplete) blockers.push(message); };
    const missing = (v: unknown) => text(v) === '';
    const keys = new Set(nodesIn.map(n => n.key));
    // The nesting: an element written inside an element (an error, flagged once).
    const flagged = new Set<string>();
    for (const n of nodesIn) for (const m of n.members ?? []) if (keys.has(m) && !flagged.has(m)) { flagged.add(m); add('DDN-STOCKFLOW-OUTSIDE', 'No element inside an element', m, true); }
    // What each element is.
    const USED: Record<StockFlowKind, readonly string[]> = { stock: ['symbol', 'initial', 'unit'], cloud: [], auxiliary: ['symbol', 'formula', 'unit'], constant: ['symbol', 'value', 'unit'] };
    const nodes: StockFlowNode[] = [], index = new Map<string, number>(), exprs = new Map<number, Expr>(), symbols = new Map<string, number>();
    for (const n of nodesIn) {
        const kind = text(n.kind), title = text(n.title), label = title || 'Untitled';
        const all = fieldsText([['symbol', n.symbol], ['initial', n.initial], ['value', n.value], ['formula', n.formula], ['unit', n.unit], ['note', n.note]]), rest = all ? ` (${all})` : '';
        if (!kind) { add('DDN-STOCKFLOW-KIND', 'This element needs a kind (stock, cloud, auxiliary or constant)', n.key, false, true); notDrawn.push(`No kind written: ${label}${rest}`); continue; }
        if (kind === 'flow') { add('DDN-STOCKFLOW-OUTSIDE', 'A flow is a connector, not an element', n.key, true); notDrawn.push(`Written as an element, not read as a flow: ${label}${rest}`); continue; }
        if (!(STOCKFLOW_KINDS as readonly string[]).includes(kind)) { add('DDN-STOCKFLOW-KIND', `Unknown kind: ${kind}`, n.key, true); notDrawn.push(`${label} (kind written: ${kind}${all ? ', ' + all : ''})`); continue; }
        const k = kind as StockFlowKind, extras: string[] = [];
        const written: [string, unknown][] = [['symbol', n.symbol], ['initial', n.initial], ['value', n.value], ['formula', n.formula], ['unit', n.unit]];
        for (const [name, v] of written) if (!missing(v) && !USED[k].includes(name)) { add('DDN-STOCKFLOW-KIND', `${name} is not used by ${/^[aeiou]/.test(k) ? 'an' : 'a'} ${k} and is not drawn in the picture`, n.key); extras.push(`${name} ${text(v)}`); notDrawn.push(`${label}: ${name} ${text(v)} (not used by ${/^[aeiou]/.test(k) ? 'an' : 'a'} ${k})`); }
        if (k !== 'cloud' && !title) { add('DDN-STOCKFLOW-SYMBOL', `This ${k} has no title`, n.key, false, true); }
        let symbol = '';
        if (k !== 'cloud') {
            symbol = text(n.symbol);
            if (symbol && !IDENTIFIER.test(symbol)) { add('DDN-STOCKFLOW-SYMBOL', `The symbol ${symbol} must be letters, digits and _, not starting with a digit`, n.key, true); symbol = ''; }
            else if (!symbol && IDENTIFIER.test(title)) symbol = title;
            if (symbol && RESERVED.has(symbol)) { add('DDN-STOCKFLOW-SYMBOL', `${symbol} is reserved (time and the function names cannot be symbols)`, n.key, true); symbol = ''; }
            else if (symbol && symbols.has(symbol)) { add('DDN-STOCKFLOW-SYMBOL', `Two elements have the symbol ${symbol}`, n.key, true); symbol = ''; }
        }
        let initial: number | undefined, value: number | undefined;
        if (k === 'stock') {
            if (missing(n.initial)) add('DDN-STOCKFLOW-VALUE', `${label} needs an initial value`, n.key, false, true);
            else { initial = stockFlowRead(n.initial); if (initial === undefined) add('DDN-STOCKFLOW-VALUE', `The initial value of ${label} is not a number: ${text(n.initial)}`, n.key, true); }
        }
        if (k === 'constant') {
            if (missing(n.value)) add('DDN-STOCKFLOW-VALUE', `${label} needs a value`, n.key, false, true);
            else { value = stockFlowRead(n.value); if (value === undefined) add('DDN-STOCKFLOW-VALUE', `The value of ${label} is not a number: ${text(n.value)}`, n.key, true); }
        }
        const at = nodes.length;
        if (k === 'auxiliary') {
            if (missing(n.formula)) add('DDN-STOCKFLOW-EXPRESSION', `${label} needs a formula`, n.key, false, true);
            else { const p = parseExpression(text(n.formula)); if (p.ok) exprs.set(at, { ast: p.ast, what: `the formula of ${label}` }); else add('DDN-STOCKFLOW-EXPRESSION', `The formula of ${label} does not read: ${p.error.message} (position ${p.error.position})`, n.key, true); }
        }
        if (symbol) symbols.set(symbol, at);
        index.set(n.key, at);
        nodes.push({ key: n.key, kind: k, title, symbol, unit: k === 'cloud' ? '' : text(n.unit), note: text(n.note), initial, value, formula: k === 'auxiliary' ? text(n.formula) : '', extras });
        if (text(n.note)) notes.push(`${label}: ${text(n.note)}`);
    }
    const stocks = nodes.map((n, i) => n.kind === 'stock' ? i : -1).filter(i => i >= 0);
    if (!stocks.length) add('DDN-STOCKFLOW-EMPTY', 'No stock is written');
    // The flows.
    const flows: StockFlowFlow[] = [], flowExpr = new Map<number, Expr>();
    flowsIn.forEach((f, i) => {
        const kind = text(f.kind), name = text(f.name), label = name || `Flow ${i + 1}`;
        if (kind && kind !== 'flow') {
            if ((STOCKFLOW_KINDS as readonly string[]).includes(kind)) add('DDN-STOCKFLOW-OUTSIDE', `A connector must not have the kind ${kind}`, f.key, true); else add('DDN-STOCKFLOW-KIND', `A flow kind must be flow, not ${kind}`, f.key, true);
        }
        const a = index.get(f.from), z = index.get(f.to), ends = [a, z].map(e => e === undefined ? undefined : nodes[e]!);
        const bad = ends.some(e => !e || (e.kind !== 'stock' && e.kind !== 'cloud'));
        const rest = fieldsText([['rate', f.rate], ['unit', f.unit], ['note', f.note]]), tail = rest ? ` (${rest})` : '';
        if (bad) { add('DDN-STOCKFLOW-FLOW', `${label}: both ends of a flow must be a stock or a cloud`, f.key, true); notDrawn.push(`Flow not drawn (an end is not a stock or a cloud): ${label}${tail}`); return; }
        if (a === z) { add('DDN-STOCKFLOW-FLOW', `${label}: a flow must join two different elements`, f.key, true); notDrawn.push(`Flow not drawn (it starts and ends at the same element): ${label}${tail}`); return; }
        if (ends[0]!.kind === 'cloud' && ends[1]!.kind === 'cloud') { add('DDN-STOCKFLOW-FLOW', `${label}: a flow between two clouds changes nothing`, f.key, true); notDrawn.push(`Flow not drawn (cloud to cloud): ${label}${tail}`); return; }
        const u0 = ends[0]!.kind === 'stock' ? fold(ends[0]!.unit) : '', u1 = ends[1]!.kind === 'stock' ? fold(ends[1]!.unit) : '';
        if (u0 && u1 && u0 !== u1) add('DDN-STOCKFLOW-UNIT', `${label} joins stocks written in different units: ${ends[0]!.unit} and ${ends[1]!.unit}`, f.key);
        if (missing(f.rate)) add('DDN-STOCKFLOW-EXPRESSION', `${label} needs a rate`, f.key, false, true);
        else { const p = parseExpression(text(f.rate)); if (p.ok) flowExpr.set(flows.length, { ast: p.ast, what: `the rate of ${label}` }); else add('DDN-STOCKFLOW-EXPRESSION', `The rate of ${label} does not read: ${p.error.message} (position ${p.error.position})`, f.key, true); }
        flows.push({ key: f.key, from: a!, to: z!, name, unit: text(f.unit), rate: text(f.rate), note: text(f.note) });
        if (text(f.note)) notes.push(`${label}: ${text(f.note)}`);
    });
    // The symbols an expression reads must be written: stocks, auxiliaries, constants and time.
    const checkSymbols = (e: Expr, key: string | undefined) => { for (const s of freeSymbols(e.ast)) if (s !== 'time' && !symbols.has(s)) add('DDN-STOCKFLOW-EXPRESSION', `${e.what} reads ${s}, which is not a stock, an auxiliary or a constant`, key, true); };
    for (const [i, e] of exprs) checkSymbols(e, nodes[i]!.key);
    for (const [i, e] of flowExpr) checkSymbols(e, flows[i]!.key);
    // The auxiliaries are evaluated after what they read: a loop among them is an error.
    const auxNames = new Map<number, string>(); nodes.forEach((n, i) => { if (n.kind === 'auxiliary' && exprs.has(i)) auxNames.set(i, n.symbol || `\0aux${i}`); });
    const order = dependencyOrder([...auxNames].map(([i, name]) => [name, exprs.get(i)!.ast] as const));
    if (!order.ok) add('DDN-STOCKFLOW-CYCLE', `The auxiliaries read each other in a loop: ${order.cycle.join(' to ')}`, undefined, true);
    // The view options.
    let step: number | undefined, horizon: number | undefined, n: number | undefined, every: number | undefined;
    if (missing(options.step)) add('DDN-STOCKFLOW-OPTION', 'step needs a number', undefined, false, true);
    else { step = stockFlowRead(options.step); if (step === undefined || step <= 0) { add('DDN-STOCKFLOW-OPTION', `step must be a number above zero, not ${text(options.step)}`, undefined, true); step = undefined; } }
    if (missing(options.horizon)) add('DDN-STOCKFLOW-OPTION', 'horizon needs a number', undefined, false, true);
    else { horizon = stockFlowRead(options.horizon); if (horizon === undefined || horizon <= 0) { add('DDN-STOCKFLOW-OPTION', `horizon must be a number above zero, not ${text(options.horizon)}`, undefined, true); horizon = undefined; } }
    if (step !== undefined && horizon !== undefined) {
        const ratio = horizon / step, whole = Math.round(ratio);
        if (whole < 1 || Math.abs(ratio - whole) > 1e-9 * Math.max(1, ratio)) add('DDN-STOCKFLOW-OPTION', `horizon must be a whole number of steps: ${formatNumber(horizon)} divided by ${formatNumber(step)} is ${formatNumber(ratio)}`, undefined, true);
        else if (whole > STOCKFLOW_MAX_STEPS) add('DDN-STOCKFLOW-OPTION', `${whole} steps are more than the limit of ${STOCKFLOW_MAX_STEPS}; nothing is cut short`, undefined, true);
        else n = whole;
    }
    if (!missing(options.reportEvery)) {
        const t = text(options.reportEvery);
        if (!/^\d+$/.test(t) || Number(t) < 1) add('DDN-STOCKFLOW-OPTION', `report_every must be a whole number of steps of at least 1, not ${t}`, undefined, true);
        else every = Number(t);
    }
    if (n !== undefined) {
        every ??= stockFlowDefaultEvery(n);
        const rows = stockFlowReportSteps(n, every).length;
        if (rows > STOCKFLOW_MAX_ROWS) { add('DDN-STOCKFLOW-OPTION', `report_every ${every} gives ${rows} rows, more than the limit of ${STOCKFLOW_MAX_ROWS}`, undefined, true); every = undefined; }
    }
    // The simulation, only when nothing is missing or wrong.
    let simulation: StockFlowSimulation | undefined;
    if (!blockers.length && stocks.length && n !== undefined && step !== undefined && horizon !== undefined && every !== undefined) {
        const names = [...auxNames].map(([i]) => i), sequence = order.ok ? order.order.map(name => [...auxNames].find(([, nm]) => nm === name)![0]) : names;
        const constants = new Map<string, number>(); nodes.forEach(c => { if (c.kind === 'constant' && c.symbol) constants.set(c.symbol, c.value!); });
        const slot = new Map(stocks.map((s, j) => [s, j] as const)), h = step;
        const derive = (t: number, y: readonly number[], at: number): number[] => {
            const env = new Map(constants); env.set('time', t);
            stocks.forEach((s, j) => { if (nodes[s]!.symbol) env.set(nodes[s]!.symbol, y[j]!); });
            const run = (e: Expr): number => { const r = evaluate(e.ast, env); if (!r.ok) throw new Stop(`${e.what}: ${r.error.message}`, t, at); return r.value; };
            for (const i of sequence) { const v = run(exprs.get(i)!); if (nodes[i]!.symbol) env.set(nodes[i]!.symbol, v); }
            const d = stocks.map(() => 0);
            flows.forEach((f, i) => { const v = run(flowExpr.get(i)!), from = slot.get(f.from), to = slot.get(f.to); if (from !== undefined) d[from]! -= v; if (to !== undefined) d[to]! += v; });
            return d;
        };
        try {
            const states: number[][] = [stocks.map(s => nodes[s]!.initial!)];
            for (let k = 0; k < n; k++) {
                const t = k * h, y = states[k]!, at = k + 1;
                const k1 = derive(t, y, at), k2 = derive(t + h / 2, y.map((v, j) => v + h / 2 * k1[j]!), at), k3 = derive(t + h / 2, y.map((v, j) => v + h / 2 * k2[j]!), at), k4 = derive(t + h, y.map((v, j) => v + h * k3[j]!), at);
                const next = y.map((v, j) => v + h / 6 * (k1[j]! + 2 * k2[j]! + 2 * k3[j]! + k4[j]!));
                if (next.some(v => !Number.isFinite(v))) throw new Stop('a stock value is not a finite number', t + h, at);
                states.push(next);
            }
            const rows = stockFlowReportSteps(n, every).map(k => ({ step: k, time: formatNumber(k * h), values: states[k]!.map(formatNumber) }));
            const series = stocks.map((s, j) => { const points = stockFlowPlotSteps(n).map(k => [k * h, states[k]![j]!] as const); return { node: s, points, min: Math.min(...points.map(p => p[1])), max: Math.max(...points.map(p => p[1])) }; });
            simulation = { n, step, horizon, every, rows, series };
        } catch (e) {
            if (!(e instanceof Stop)) throw e;
            add('DDN-STOCKFLOW-SIMULATION', `The simulation stopped in step ${e.step} of ${n} at time ${formatNumber(e.time)}: ${e.message}`, undefined, true);
        }
    }
    return { nodes, flows, stocks, simulation, notSimulated: simulation ? [] : [...new Set(blockers.length ? blockers : issues.filter(x => x.code === 'DDN-STOCKFLOW-EMPTY').map(x => x.message))], notes, notDrawn, issues };
}
