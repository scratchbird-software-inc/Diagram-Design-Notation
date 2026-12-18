/** The cases of the rendering conformance set (standard/conformance). Each case is a small view described as data; build-conformance.mjs
 *  turns it into DDN text, draws it with the reference code and writes the scene. A case names the rules it exercises. */
const NS = 'conf::';
const el = (id, role, title, extra = {}) => ({ id, role, title, ...extra });
const rel = (id, role, from, to, title, extra = {}) => ({ id, role, from, to, title, ...extra });
const at = (x, y, w = 150, h = 70) => ({ position: { x, y }, pinned: true, size: { width: w, height: h } });
const cases = [];
const add = (slug, title, rules, body) => cases.push({ slug, title, rules, ...body });
const chain = (n, role = 'dataset', titles) => Array.from({ length: n }, (_, i) => el('n' + (i + 1), role, titles?.[i] ?? 'Node ' + 'ABCDEFGHIJ'[i]));
const links = (pairs, role = 'flow') => pairs.map(([a, b], i) => rel('r' + (i + 1), role, a, b, ''));

// 1. Text on a card (rendering-foundations, rendering-card).
for (const [slug, title, text] of [
    ['card-short', 'A short title', 'Alpha'],
    ['card-two-words', 'A title of two words', 'Order capture'],
    ['card-wraps', 'A title that wraps at spaces', 'Customer onboarding and verification flow'],
    ['card-long-word', 'A word wider than the card grows the card', 'Internationalisation'],
    ['card-slash', 'A break after a slash', 'north/south/east/west gateway'],
    ['card-unicode', 'Text outside Latin', '日本語の表題'],
    ['card-empty', 'An empty title draws no text', ''],
    ['card-bold-edge', 'Bold measured at its own weight', 'Quarterly reconciliation'],
]) add(slug, title, ['rendering-foundations §4', 'rendering-card'], { elements: [el('n1', 'dataset', text, { app: at(0, 0, 150, 70) })] });
add('card-no-title', 'No title: the identifier is shown', ['rendering-card'], { elements: [el('n1', 'dataset', undefined, { app: at(0, 0, 150, 70) })] });
add('card-fixed-size', 'A fixed size clips an overlong title', ['rendering-card'], { elements: [el('n1', 'dataset', 'A title far too long for the fixed width given to this card', { app: { ...at(0, 0, 120, 60), text: { fit: 'shrink' } } })] });
add('card-max-width', 'text.max_width limits the card width', ['rendering-card'], { elements: [el('n1', 'dataset', 'A title longer than the maximum width allows on one line', { app: { size: { width: 150, height: 70 }, text: { max_width: 180 } } })] });
add('card-service', 'A second role: type label and colour', ['rendering-card', 'rendering-roles'], { elements: [el('n1', 'service', 'Billing', { app: at(0, 0, 150, 70) })] });

// 2. Named shapes (rendering-shapes): each at the same box.
for (const shape of ['rectangle', 'rounded', 'ellipse', 'circle', 'diamond', 'hexagon', 'parallelogram', 'trapezoid', 'cylinder', 'document', 'triangle', 'cloud', 'actor'])
    add('shape-' + shape, 'symbol.shape ' + shape, ['rendering-shapes'], { elements: [el('n1', 'dataset', shape, { app: { ...at(0, 0, 150, 90), symbol: { shape } } })] });
add('shape-like', 'symbol.like draws one role in the glyph of another', ['rendering-shapes'], { elements: [el('n1', 'dataset', 'Like', { app: { ...at(0, 0, 150, 90), symbol: { like: 'state.initial' } } })] });
add('shape-box-small', 'A compact box of 24 by 24', ['rendering-shapes'], { elements: [el('n1', 'dataset', 'x', { app: { ...at(0, 0, 24, 24), symbol: { mode: 'box' } } })] });

// 3. Tables (rendering-tables).
const table = (columns, rows) => ({ data: { columns: columns.map(c => ({ id: c.toLowerCase(), label: c })), rows } });
add('table-small', 'A table of two columns and two rows', ['rendering-tables'], { elements: [el('n1', 'dataset', 'Customers', { def: table(['Id', 'Name'], [['1', 'Ada'], ['2', 'Grace']]) })] });
add('table-wide', 'A column widens to its longest word', ['rendering-tables'], { elements: [el('n1', 'dataset', 'Accounts', { def: table(['Id', 'Description'], [['1', 'Reconciliation'], ['2', 'Intercompany']]) })] });
add('table-wrap', 'A long cell wraps at spaces', ['rendering-tables'], { elements: [el('n1', 'dataset', 'Notes', { def: table(['Id', 'Note'], [['1', 'Posted after the approval by the second reviewer'], ['2', 'Short']]) })] });
add('table-many', 'Six columns', ['rendering-tables'], { elements: [el('n1', 'dataset', 'Wide', { def: table(['A', 'B', 'C', 'D', 'E', 'F'], [['1', '2', '3', '4', '5', '6']]) })] });
add('table-empty-rows', 'Columns and no rows', ['rendering-tables'], { elements: [el('n1', 'dataset', 'Empty', { def: table(['Id', 'Name'], []) })] });
add('table-numbers', 'Numeric cells', ['rendering-tables'], { elements: [el('n1', 'dataset', 'Figures', { def: table(['Item', 'Qty', 'Price'], [['Bolt', '120', '0.35'], ['Nut', '8', '1200.50']]) })] });

// 4. Roles with their own glyph (rendering-roles).
for (const role of ['state.initial', 'state.state', 'flow.decision', 'flow.forkjoin', 'uml.actor', 'uml.usecase', 'uml.class', 'petri.place', 'petri.transition', 'dfd.store', 'dfd.process', 'note'])
    add('role-' + role.replace('.', '-'), 'The role ' + role, ['rendering-roles'], { elements: [el('n1', role, 'Name', { app: at(0, 0, 150, 90) })] });

// 5. Connectors (rendering-planner, rendering-route-geometry, rendering-attachment).
const pair = (slug, title, rules, boxes, r, extra = {}) => add(slug, title, rules, { elements: boxes, relations: r, ...extra });
const A = (x, y) => ({ app: at(x, y, 100, 50) });
pair('route-straight', 'Two boxes side by side', ['rendering-planner §7'], [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(300, 0))], [rel('r1', 'flow', 'a', 'b', '')]);
pair('route-offset', 'One box lower: two turns', ['rendering-planner §7'], [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(300, 150))], [rel('r1', 'flow', 'a', 'b', '')]);
pair('route-obstacle', 'A box in the way', ['rendering-planner §7'], [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(300, 0)), el('c', 'dataset', 'C', { app: at(150, -10, 60, 70) })], [rel('r1', 'flow', 'a', 'b', '')]);
pair('route-pair', 'A pair between the same boxes', ['rendering-planner §4'], [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(300, 0))], [rel('r1', 'flow', 'a', 'b', ''), rel('r2', 'flow', 'b', 'a', '')]);
pair('route-three', 'Three connectors between the same boxes', ['rendering-planner §4'], [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(300, 0))], [rel('r1', 'flow', 'a', 'b', ''), rel('r2', 'flow', 'a', 'b', ''), rel('r3', 'flow', 'a', 'b', '')]);
pair('route-side-fraction', 'An authored side and fraction', ['rendering-attachment'], [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(300, 0))], [rel('r1', 'flow', 'a', 'b', '', { app: { route: { source_side: 'south', source_fraction: 0.25, target_side: 'north', target_fraction: 0.75 } } })]);
pair('route-via', 'Authored waypoints', ['rendering-route-geometry'], [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(300, 0))], [rel('r1', 'flow', 'a', 'b', '', { app: { route: { source_side: 'east', target_side: 'west', via: [{ x: 200, y: 25 }, { x: 200, y: 120 }, { x: 260, y: 120 }, { x: 260, y: 25 }] } } })]);
pair('route-fan-out', 'One box to three', ['rendering-planner §3'], [el('a', 'dataset', 'A', A(0, 100)), el('b', 'dataset', 'B', A(300, 0)), el('c', 'dataset', 'C', A(300, 100)), el('d', 'dataset', 'D', A(300, 200))], [rel('r1', 'flow', 'a', 'b', ''), rel('r2', 'flow', 'a', 'c', ''), rel('r3', 'flow', 'a', 'd', '')]);
pair('route-crossing', 'Two connectors that must cross', ['rendering-route-geometry', 'rendering-planner §3'], [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(300, 0)), el('c', 'dataset', 'C', A(0, 200)), el('d', 'dataset', 'D', A(300, 200))], [rel('r1', 'flow', 'a', 'd', ''), rel('r2', 'flow', 'c', 'b', '')]);
pair('route-diamond', 'Two connectors on one side of a diamond', ['rendering-planner §2.1'], [el('d', 'flow.decision', 'Ok?', { app: at(200, 100, 88, 80) }), el('a', 'dataset', 'A', A(200, 0)), el('b', 'dataset', 'B', A(200, 300))], [rel('r1', 'flow', 'd', 'b', ''), rel('r2', 'flow', 'b', 'd', '')]);
pair('route-curved', 'Curved routing', ['rendering-route-geometry'], [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(300, 150))], [rel('r1', 'flow', 'a', 'b', '')], { layout: { routing: 'curved' } });
pair('route-straight-line', 'Straight routing', ['rendering-route-geometry'], [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(300, 150))], [rel('r1', 'flow', 'a', 'b', '')], { layout: { routing: 'straight' } });
pair('route-self', 'A connector from a box to itself', ['rendering-planner §1'], [el('a', 'dataset', 'A', A(0, 0))], [rel('r1', 'flow', 'a', 'a', '')]);
pair('route-rounded-pair', 'A pair between rounded boxes', ['rendering-planner §2'], [el('a', 'state.state', 'A', { app: at(0, 0, 120, 50) }), el('b', 'state.state', 'B', { app: at(0, 150, 120, 50) })], [rel('r1', 'state.transition', 'a', 'b', ''), rel('r2', 'state.transition', 'b', 'a', '')]);

// 6. Labels (rendering-labels).
const lab = (slug, title, text, role = 'flow', extra = {}, rules = ['rendering-labels']) => pair(slug, title, rules, [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(300, 0))], [rel('r1', role, 'a', 'b', text, extra)]);
lab('label-short', 'A short caption', 'sends');
lab('label-wrap', 'A caption broken into lines', 'sends the signed order to the warehouse', 'flow');
lab('label-stereotype', 'A stereotype in front of the text', 'Includes evidence', 'uml.include');
lab('label-numbers', 'Numbers mode', 'sends', 'flow', {}, ['rendering-labels §1']);
cases.at(-1).view = { legend: { mode: 'numbers' } };
lab('label-callout', 'route.callout replaces the text', 'ignored', 'flow', { app: { route: { callout: 'Callout text' } } });
lab('label-end', 'End labels', '', 'uml.association', { def: { metadata: { x_endlabels: { source: { role: 'owner', multiplicity: '1' }, target: { role: 'items', multiplicity: '0..*' } } } } });
add('label-crowded', 'A label with no room beside its line goes on it', ['rendering-labels §4'], { elements: [el('a', 'dataset', 'A', A(0, 100)), el('b', 'dataset', 'B', A(300, 100)), el('c', 'dataset', 'C', { app: at(80, 0, 140, 90) }), el('d', 'dataset', 'D', { app: at(80, 160, 140, 90) })], relations: [rel('r1', 'flow', 'a', 'b', 'passes')] });
add('label-hidden', 'label.visible false hides the caption', ['rendering-labels §1'], { elements: [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(300, 0))], relations: [rel('r1', 'flow', 'a', 'b', 'hidden', { app: { label: { visible: false } } })] });

// 7. Marks at the ends of a connector (rendering-roles, relation roles).
for (const role of ['uml.association', 'uml.generalization', 'uml.realization', 'uml.dependency', 'uml.extension', 'sysml.composition', 'petri.arc'])
    pair('mark-' + role.replace('.', '-'), 'The relation role ' + role, ['rendering-roles'], [el('a', 'dataset', 'A', A(0, 0)), el('b', 'dataset', 'B', A(260, 0))], [rel('r1', role, 'a', 'b', '')]);

// 8. Layout (rendering-layout): four nodes, links A-B, A-C, B-D, C-D.
const four = () => ({ elements: chain(4, 'dataset', ['A', 'B', 'C', 'D']).map(e => ({ ...e, app: { size: { width: 100, height: 50 } } })), relations: links([['n1', 'n2'], ['n1', 'n3'], ['n2', 'n4'], ['n3', 'n4']]) });
for (const [slug, layout] of [
    ['grid', { algorithm: 'grid' }], ['grid-2', { algorithm: 'grid', columns: 2, gap: 20, row_gap: 30 }], ['ladder', { algorithm: 'ladder' }], ['circular', { algorithm: 'circular' }],
    ['layered-right', { algorithm: 'layered' }], ['layered-down', { algorithm: 'layered', direction: 'down' }], ['layered-left', { algorithm: 'layered', direction: 'left' }], ['layered-up', { algorithm: 'layered', direction: 'up' }],
    ['tree-down', { algorithm: 'tree', direction: 'down' }], ['tree-right', { algorithm: 'tree' }], ['spanning-tree', { algorithm: 'spanning_tree' }], ['mindmap', { algorithm: 'mindmap' }],
    ['radial', { algorithm: 'radial' }], ['fit-grid', { algorithm: 'fit_grid' }], ['organic', { algorithm: 'organic' }],
]) add('layout-' + slug, 'Layout ' + (layout.algorithm ?? slug) + (layout.direction ? ', ' + layout.direction : ''), ['rendering-layout'], { ...four(), layout });
add('layout-loop', 'A loop stays in one rank', ['rendering-layout §6'], { ...four(), relations: links([['n1', 'n2'], ['n1', 'n3'], ['n2', 'n4'], ['n3', 'n4'], ['n4', 'n1']]), layout: { algorithm: 'layered' } });
add('layout-pinned', 'A pinned element keeps its place', ['rendering-layout §3'], { ...four(), elements: four().elements.map((e, i) => i ? e : { ...e, app: { size: { width: 100, height: 50 }, position: { x: 10, y: 10 }, pinned: true } }), layout: { algorithm: 'layered' } });
add('layout-grouped', 'Grouped layout', ['rendering-layout §4'], { ...four(), layout: { algorithm: 'grouped', columns: 2, group_by: 'role' }, elements: four().elements.map((e, i) => ({ ...e, role: i < 3 ? 'dataset' : 'service' })) });
add('layout-star', 'A star around one hub', ['rendering-layout §7'], { ...four(), layout: { algorithm: 'star' } });

// 9. Groups and their titles (rendering group titles).
const region = (side, align, extra = {}) => ({ regions: [{ id: 'g1', name: 'Group', members: ['n1', 'n2'], title: { ...(side ? { side } : {}), ...(align ? { align } : {}) }, ...extra }] });
for (const [slug, side, align] of [['top', undefined, undefined], ['top-center', 'top', 'center'], ['left', 'left', undefined], ['right', 'right', 'center'], ['bottom', 'bottom', 'start']])
    add('group-' + slug, 'A group with its title ' + (side ?? 'top') + (align ? ', ' + align : ''), ['group titles'], { elements: [el('n1', 'dataset', 'A', { app: at(60, 60, 100, 50) }), el('n2', 'dataset', 'B', { app: at(200, 60, 100, 50) })], ...region(side, align) });
add('group-unnamed', 'A group without a name draws no title', ['group titles'], { elements: [el('n1', 'dataset', 'A', { app: at(60, 60, 100, 50) })], regions: [{ id: 'g1', members: ['n1'] }] });
add('group-long-title', 'A long title is drawn in full', ['group titles'], { elements: [el('n1', 'dataset', 'A', { app: at(60, 60, 100, 50) })], regions: [{ id: 'g1', name: 'A group title that is a good deal longer than its frame', members: ['n1'] }] });

// 10. Sequence diagrams (rendering-sequence).
const lifelines = n => ['Customer', 'Checkout', 'Payments'].slice(0, n).map((t, i) => el('p' + (i + 1), i ? 'service' : 'application', t));
const msg = (id, from, to, title, message, extra = {}) => rel(id, 'uml.message', from, to, title, { def: { metadata: { ...(message ? { x_message: message } : {}), ...extra } } });
const seq = (slug, title, rules, elements, relations, extra = {}) => add(slug, title, rules, { profile: 'uml.sequence@2', elements, relations, ...extra });
seq('seq-two', 'Two lifelines and one message', ['rendering-sequence §2'], lifelines(2), [msg('m1', 'p1', 'p2', 'Submit order')]);
seq('seq-call-reply', 'A call and its reply give an activation', ['rendering-sequence §4'], lifelines(2), [msg('m1', 'p1', 'p2', 'Submit order', { sort: 'synch' }), msg('m2', 'p2', 'p1', 'Accepted', { sort: 'reply' })]);
seq('seq-asynch', 'An asynchronous message has an open arrowhead', ['rendering-sequence §5'], lifelines(2), [msg('m1', 'p1', 'p2', 'Notify', { sort: 'asynch' })]);
seq('seq-three', 'Three lifelines, numbered messages', ['rendering-sequence §2', 'rendering-sequence §5'], lifelines(3), [msg('m1', 'p1', 'p2', 'Submit order'), msg('m2', 'p2', 'p3', 'Charge card'), msg('m3', 'p3', 'p2', 'Paid', { sort: 'reply' }), msg('m4', 'p2', 'p1', 'Confirmed', { sort: 'reply' })]);
seq('seq-explicit-seq', 'A message with its own sequence number is not numbered again', ['rendering-sequence §5'], lifelines(2), [msg('m1', 'p1', 'p2', 'Submit order', { sort: 'synch', seq: 1 })]);
seq('seq-self', 'A message to the same lifeline', ['rendering-sequence §5'], lifelines(2), [msg('m1', 'p1', 'p2', 'Submit order'), msg('m2', 'p2', 'p2', 'Validate')]);
seq('seq-create-delete', 'A lifeline created and deleted by messages', ['rendering-sequence §3'], lifelines(2), [msg('m1', 'p1', 'p2', 'Spawn', { sort: 'create' }), msg('m2', 'p1', 'p2', 'Work', { sort: 'synch' }), msg('m3', 'p1', 'p2', 'Stop', { sort: 'delete' })]);
seq('seq-lost-found', 'Lost and found messages', ['rendering-sequence §5'], lifelines(2), [msg('m1', 'p1', 'p2', 'Lost', { sort: 'lost' }), msg('m2', 'p1', 'p2', 'Found', { sort: 'found' })]);
seq('seq-activation', 'An activation named by its messages', ['rendering-sequence §4'], [el('p1', 'application', 'Customer'), el('p2', 'service', 'Checkout', { def: { metadata: { x_activation: [{ from: { id: NS + 'm1' }, to: { id: NS + 'm2' } }] } } })], [msg('m1', 'p1', 'p2', 'Start', { sort: 'synch' }), msg('m2', 'p1', 'p2', 'Finish', { sort: 'synch' })]);
seq('seq-invariant', 'A state invariant on a lifeline', ['rendering-sequence §6'], [el('p1', 'application', 'Customer'), el('p2', 'service', 'Checkout', { def: { metadata: { x_invariant: [{ after: { id: NS + 'm1' }, label: 'idle', role: 'setting' }] } } })], [msg('m1', 'p1', 'p2', 'Submit order')]);
seq('seq-fragment-alt', 'A combined fragment with two operands', ['rendering-sequence §7'], lifelines(3), [
    msg('m1', 'p1', 'p2', 'Charge card', { sort: 'synch' }, { x_fragment: { operator: 'alt', operands: [{ guard: 'card valid', messages: [{ id: NS + 'm1' }, { id: NS + 'm2' }] }, { guard: 'else', messages: [{ id: NS + 'm3' }] }] } }),
    msg('m2', 'p2', 'p3', 'Capture', { sort: 'synch' }), msg('m3', 'p2', 'p1', 'Declined', { sort: 'reply' })]);
seq('seq-fragment-nested', 'A fragment inside a fragment', ['rendering-sequence §7'], lifelines(2), [
    msg('m1', 'p1', 'p2', 'Poll', { sort: 'synch' }, { x_fragment: { operator: 'loop', operands: [{ guard: 'until done', messages: [{ id: NS + 'm1' }, { id: NS + 'm2' }], fragments: [{ operator: 'opt', operands: [{ guard: 'retry', messages: [{ id: NS + 'm2' }] }] }] }] } }),
    msg('m2', 'p2', 'p1', 'Result', { sort: 'reply' })]);

// 11. Timing diagrams (rendering-timing).
const signal = (id, title, states, extra = {}) => el(id, 'application', title, { def: { metadata: { x_states: states.map(([at, state, more]) => ({ at, state, ...(more ?? {}) })), ...extra } } });
const timing = (slug, title, rules, elements, relations = [], extra = {}) => add(slug, title, rules, { profile: 'uml.timing@1', elements, relations, ...extra });
timing('timing-two', 'Two signals', ['rendering-timing §2'], [signal('s1', 'Controller', [[0, 'red'], [25, 'green'], [55, 'amber']]), signal('s2', 'Pedestrian', [[0, 'wait'], [25, 'walk'], [45, 'wait']])]);
timing('timing-one-state', 'One state for the whole time', ['rendering-timing §3'], [signal('s1', 'Idle', [[0, 'idle']])]);
timing('timing-scale', 'The time axis follows the largest time', ['rendering-timing §2'], [signal('s1', 'Clock', [[0, 'low'], [500, 'high'], [1000, 'low']])]);
timing('timing-negative', 'A time before zero extends the axis', ['rendering-timing §2'], [signal('s1', 'Pulse', [[-10, 'low'], [0, 'high'], [10, 'low']])]);
timing('timing-duration-slew', 'A duration and a slew on a state', ['rendering-timing §3'], [signal('s1', 'Link', [[0, 'down'], [20, 'up', { duration: '{3..5}' }], [60, 'down', { slew: '2ns' }]])]);
timing('timing-constraint', 'A time constraint under the plot', ['rendering-timing §4'], [signal('s1', 'Timer', [[0, 'idle'], [40, 'busy']], { x_timeconstraint: ['{0..40}'] })]);
timing('timing-message', 'A message at a time between two signals', ['rendering-timing §5'], [signal('s1', 'Card', [[0, 'idle'], [30, 'reading']]), signal('s2', 'Reader', [[0, 'wait'], [30, 'busy']])], [rel('r1', 'uml.message', 's1', 's2', 'insert', { def: { metadata: { x_message: { at: 15 } } } })]);
timing('timing-invalid', 'States that are not in increasing time are reported', ['rendering-timing §6'], [signal('s1', 'Bad', [[10, 'a'], [5, 'b']])]);

// 12. Railroad syntax diagrams (rendering-railroad).
const rule = (id, title, syntax) => el(id, 'rr.rule', title, { def: { properties: { syntax } } });
const railroad = (slug, title, rules, elements) => add(slug, title, rules, { profile: 'railroad.syntax@1', elements });
railroad('rr-terminal', 'A terminal', ['rendering-railroad §3'], [rule('r1', 'plus', "'+'")]);
railroad('rr-rule-ref', 'A reference to another rule', ['rendering-railroad §3'], [rule('r1', 'expr', 'term')]);
railroad('rr-sequence', 'A sequence', ['rendering-railroad §3'], [rule('r1', 'pair', "'(' number ')'")]);
railroad('rr-choice', 'A choice of three', ['rendering-railroad §3'], [rule('r1', 'sign', "'+' | '-' | 'none'")]);
railroad('rr-optional', 'An optional part has a bypass above', ['rendering-railroad §3'], [rule('r1', 'number', "digit ('.' digit)?")]);
railroad('rr-zero-or-more', 'Zero or more has a bypass and a loop', ['rendering-railroad §3'], [rule('r1', 'list', "item (',' item)*")]);
railroad('rr-one-or-more', 'One or more has a loop below', ['rendering-railroad §3'], [rule('r1', 'digits', 'digit+')]);
railroad('rr-nested', 'Nested choices and repetitions', ['rendering-railroad §3'], [rule('r1', 'expression', "term (('+' | '-') term)*")]);
railroad('rr-two-rules', 'Rules are stacked and share the left column', ['rendering-railroad §4'], [rule('r1', 'expression', "term (('+' | '-') term)*"), rule('r2', 'term', "factor (('*' | '/') factor)*")]);
railroad('rr-error', 'A syntax error is reported under an empty track', ['rendering-railroad §2'], [rule('r1', 'broken', "'open' (")]);
railroad('rr-note', 'Elements that are not rules stand to the right as notes', ['rendering-railroad §4'], [rule('r1', 'digit', "'0' | '1'"), el('n1', 'note', 'A note', { app: { size: { width: 220, height: 80 } } })]);

// 13. Chen entity-relationship diagrams (rendering-chen).
const entity = (id, title, extra = {}) => el(id, 'entity', title, { def: { metadata: extra.meta ?? {}, members: (extra.fields ?? []).map(f => ({ id: NS + f })) } });
const field = (id, owner, title, ordinal, chen = {}) => el(id, 'field', title, { hidden: true, def: { content: { parent: { id: NS + owner }, ordinal }, ...(Object.keys(chen).length ? { metadata: { x_chen: chen } } : {}) } });
const chenView = (slug, title, rules, elements, relations = [], profile = 'chen.basic@1') => add(slug, title, rules, { profile, elements, relations });
const cardinality = (from, to, extra = {}) => ({ def: { metadata: { x_chen: { from, to, ...extra } } } });
chenView('chen-entity', 'An entity and its attributes', ['rendering-chen §3'], [entity('e1', 'Customer', { fields: ['a1', 'a2', 'a3'] }), field('a1', 'e1', 'id', 0, { key: true }), field('a2', 'e1', 'name', 1), field('a3', 'e1', 'email', 2)]);
chenView('chen-attribute-kinds', 'Key, derived, multivalued and partial-key attributes', ['rendering-chen §3'], [entity('e1', 'Order', { fields: ['a1', 'a2', 'a3', 'a4'] }), field('a1', 'e1', 'number', 0, { key: true }), field('a2', 'e1', 'total', 1, { derived: true }), field('a3', 'e1', 'phones', 2, { multivalued: true }), field('a4', 'e1', 'line', 3, { partial_key: true })]);
chenView('chen-weak', 'A weak entity has a second outline', ['rendering-chen §2'], [entity('e1', 'Dependent', { meta: { x_chen: { weak: true } }, fields: ['a1'] }), field('a1', 'e1', 'name', 0)]);
chenView('chen-composite', 'An attribute with attributes of its own', ['rendering-chen §3'], [entity('e1', 'Person', { fields: ['a1', 'a2'] }), field('a1', 'e1', 'name', 0), field('a2', 'e1', 'address', 1), el('a3', 'field', 'street', { hidden: true, def: { content: { parent: { id: NS + 'a2' }, ordinal: 0 } } }), el('a4', 'field', 'city', { hidden: true, def: { content: { parent: { id: NS + 'a2' }, ordinal: 1 } } })]);
chenView('chen-relationship', 'A relationship between two entities with cardinalities', ['rendering-chen §4'], [entity('e1', 'Customer', { fields: ['a1'] }), field('a1', 'e1', 'id', 0, { key: true }), entity('e2', 'Order', { fields: ['a2'] }), field('a2', 'e2', 'number', 0, { key: true })], [rel('r1', 'assoc', 'e1', 'e2', 'places', cardinality({ min: 0, max: 'many' }, { min: 1, max: 1 }))]);
chenView('chen-identifying', 'An identifying relationship has a second diamond', ['rendering-chen §4'], [entity('e1', 'Order', { fields: ['a1'] }), field('a1', 'e1', 'number', 0, { key: true }), entity('e2', 'Line', { meta: { x_chen: { weak: true } }, fields: ['a2'] }), field('a2', 'e2', 'item', 0)], [rel('r1', 'assoc', 'e1', 'e2', 'has', cardinality({ min: 1, max: 1 }, { min: 1, max: 'many' }, { identifying: true }))]);
chenView('chen-nary', 'A relationship among three entities', ['rendering-chen §4'], [entity('e1', 'Supplier'), entity('e2', 'Part'), entity('e3', 'Project')], [rel('r1', 'assoc', 'e1', 'e2', 'supplies', { def: { metadata: { x_nary: { ends: [{ element: { id: NS + 'e3' }, role: 'for', multiplicity: '(1..N)' }] }, x_chen: { from: { min: 0, max: 'many' }, to: { min: 0, max: 'many' } } } } })], 'chen.nary@3');
chenView('chen-two-entities', 'Two entities with no relationship', ['rendering-chen §1'], [entity('e1', 'Alpha', { fields: ['a1'] }), field('a1', 'e1', 'one', 0), entity('e2', 'Beta', { fields: ['a2', 'a3'] }), field('a2', 'e2', 'two', 0), field('a3', 'e2', 'three', 1)]);

// 14. Fishbone (cause and effect) diagrams (rendering-fishbone).
const fish = (slug, title, rules, elements, relations) => add(slug, title, rules, { profile: 'fishbone.basic@1', elements, relations });
const effectEl = el('ef', 'quality.effect', 'Late delivery');
const cat = (id, title) => el(id, 'quality.category', title);
const cause = (id, title) => el(id, 'quality.cause', title);
const bone = (id, child, parent, title = '') => rel(id, 'quality.cause', child, parent, title);
fish('fish-one-category', 'One category with two causes', ['rendering-fishbone §3'], [effectEl, cat('c1', 'People'), cause('k1', 'Training'), cause('k2', 'Staffing')], [bone('b0', 'c1', 'ef'), bone('b1', 'k1', 'c1'), bone('b2', 'k2', 'c1')]);
fish('fish-two-categories', 'Two categories: one above the spine, one below', ['rendering-fishbone §3'], [effectEl, cat('c1', 'People'), cat('c2', 'Process'), cause('k1', 'Training'), cause('k2', 'Handover')], [bone('b0', 'c1', 'ef'), bone('b9', 'c2', 'ef'), bone('b1', 'k1', 'c1'), bone('b2', 'k2', 'c2')]);
fish('fish-three-categories', 'A third category starts a second column', ['rendering-fishbone §4'], [effectEl, cat('c1', 'People'), cat('c2', 'Process'), cat('c3', 'Tools'), cause('k1', 'Training'), cause('k2', 'Handover'), cause('k3', 'Software')], [bone('b0', 'c1', 'ef'), bone('b9', 'c2', 'ef'), bone('b8', 'c3', 'ef'), bone('b1', 'k1', 'c1'), bone('b2', 'k2', 'c2'), bone('b3', 'k3', 'c3')]);
fish('fish-nested', 'A cause with sub-causes', ['rendering-fishbone §3'], [effectEl, cat('c1', 'People'), cause('k1', 'Training'), cause('k2', 'No onboarding'), cause('k3', 'No budget')], [bone('b0', 'c1', 'ef'), bone('b1', 'k1', 'c1'), bone('b2', 'k2', 'k1'), bone('b3', 'k3', 'k1')]);
fish('fish-nested-below', 'Sub-causes of a category below the spine', ['rendering-fishbone §3'], [effectEl, cat('c1', 'People'), cat('c2', 'Process'), cause('k1', 'Handover'), cause('k2', 'No checklist'), cause('k3', 'No owner')], [bone('b0', 'c1', 'ef'), bone('b9', 'c2', 'ef'), bone('b1', 'k1', 'c2'), bone('b2', 'k2', 'k1'), bone('b3', 'k3', 'k1')]);
fish('fish-caption', 'A caption on a bone (shown only when label.visible is true)', ['rendering-fishbone §5'], [effectEl, cat('c1', 'People'), cause('k1', 'Training')], [bone('b0', 'c1', 'ef'), { ...bone('b1', 'k1', 'c1', 'often'), app: { label: { visible: true } } }]);
fish('fish-no-category', 'An effect with no categories', ['rendering-fishbone §2'], [effectEl], []);
fish('fish-no-effect', 'No effect is reported', ['rendering-fishbone §2'], [cat('c1', 'People')], []);

// 15. Tree profiles (rendering-trees).
const tree = (slug, title, rules, profile, elements, relations, layout) => add(slug, title, rules, { profile, elements, relations, ...(layout ? { layout } : {}) });
const orgs = (ids) => ids.map(([id, t]) => el(id, 'role', t));
const reports = (pairs) => pairs.map(([a, b], i) => rel('r' + (i + 1), 'reports_to', a, b, ''));
tree('tree-org', 'An organisation chart: one head, three reports', ['rendering-trees §2'], 'org.tree@1', orgs([['a', 'Director'], ['b', 'Sales'], ['c', 'Delivery'], ['d', 'Support']]), reports([['a', 'b'], ['a', 'c'], ['a', 'd']]));
tree('tree-org-deep', 'Three levels', ['rendering-trees §2'], 'org.tree@1', orgs([['a', 'Director'], ['b', 'Sales'], ['c', 'Delivery'], ['d', 'North'], ['e', 'South']]), reports([['a', 'b'], ['a', 'c'], ['b', 'd'], ['b', 'e']]));
tree('tree-org-right', 'direction right grows the tree to the right', ['rendering-trees §2'], 'org.tree@1', orgs([['a', 'Director'], ['b', 'Sales'], ['c', 'Delivery']]), reports([['a', 'b'], ['a', 'c']]), { direction: 'right' });
tree('tree-wbs', 'A work breakdown structure', ['rendering-trees §2'], 'wbs.tree@1', ['a', 'b', 'c', 'd'].map((id, i) => el(id, 'analysis.task', ['Project', 'Design', 'Build', 'Test'][i])), [rel('r1', 'analysis.decomposes', 'a', 'b', ''), rel('r2', 'analysis.decomposes', 'a', 'c', ''), rel('r3', 'analysis.decomposes', 'a', 'd', '')]);
tree('tree-family', 'A family tree with dates and a union', ['rendering-trees §3'], 'family.tree@1', [
    el('a', 'family.person', 'Alex', { def: { metadata: { x_birth: 1948, x_death: 2019 } } }), el('b', 'family.person', 'Miriam', { def: { metadata: { x_birth: 1951 } } }),
    el('u', 'family.union', 'A+M'), el('c', 'family.person', 'Sam', { def: { metadata: { x_birth: 1976 } } })],
    [rel('r1', 'family.partner_of', 'a', 'u', ''), rel('r2', 'family.partner_of', 'b', 'u', ''), rel('r3', 'family.parent_of', 'u', 'c', '')]);
tree('tree-fault', 'A fault tree with an OR gate and an AND gate', ['rendering-trees §2'], 'fault.tree@1', [
    el('g1', 'tree.gate', 'Outage', { def: { metadata: { x_gate: { type: 'or' } } } }), el('g2', 'tree.gate', 'Power cut', { def: { metadata: { x_gate: { type: 'and' } } } }), el('e1', 'tree.event', 'Grid down'), el('e2', 'tree.event', 'Generator fails'), el('e3', 'tree.event', 'Operator error')],
    [rel('r1', 'tree.input', 'g1', 'g2', ''), rel('r2', 'tree.input', 'g1', 'e3', ''), rel('r3', 'tree.input', 'g2', 'e1', ''), rel('r4', 'tree.input', 'g2', 'e2', '')]);
tree('tree-event', 'An event tree', ['rendering-trees §2'], 'event.tree@1', [el('e1', 'tree.event', 'Initiating event'), el('e2', 'tree.event', 'Success'), el('e3', 'tree.event', 'Failure')], [rel('r1', 'tree.input', 'e1', 'e2', ''), rel('r2', 'tree.input', 'e1', 'e3', '')]);

// 16. Event modeling (rendering-trees, part B).
const em = (id, role, title, lane) => el(id, role, title, lane ? { def: { metadata: { x_em: { lane } } } } : {});
const flow = (pairs) => pairs.map(([a, b], i) => rel('r' + (i + 1), 'em.flow', a, b, ''));
const model = (slug, title, rules, elements, relations) => add(slug, title, rules, { profile: 'event.model@1', elements, relations });
model('em-slice', 'One slice: a screen, its command, its event and a view', ['rendering-trees §6'], [em('s', 'em.screen', 'Sign-up form', 'Customer'), em('c', 'em.command', 'Register'), em('e', 'em.event', 'Customer registered', 'Account'), em('v', 'em.view', 'Customer profile')], flow([['s', 'c'], ['c', 'e'], ['e', 'v']]));
model('em-two-slices', 'Two slices side by side', ['rendering-trees §6'], [em('s1', 'em.screen', 'Sign-up form', 'Customer'), em('c1', 'em.command', 'Register'), em('e1', 'em.event', 'Customer registered', 'Account'), em('s2', 'em.screen', 'Shop page', 'Customer'), em('c2', 'em.command', 'Place order'), em('e2', 'em.event', 'Order placed', 'Orders')], flow([['s1', 'c1'], ['c1', 'e1'], ['e1', 's2'], ['s2', 'c2'], ['c2', 'e2']]));
model('em-automation', 'An automation is wider and has a gear', ['rendering-trees §6'], [em('e1', 'em.event', 'Order placed', 'Orders'), el('a1', 'em.automation', 'Send receipt'), em('c1', 'em.command', 'Mail receipt')], flow([['e1', 'a1'], ['a1', 'c1']]));
model('em-backward', 'An arrow back to an earlier column', ['rendering-trees §6'], [em('s', 'em.screen', 'Form', 'Customer'), em('c', 'em.command', 'Submit'), em('e', 'em.event', 'Submitted', 'Events'), em('c2', 'em.command', 'Retry')], flow([['s', 'c'], ['c', 'e'], ['e', 'c2'], ['c2', 's']]));
model('em-skip', 'A forward arrow over a blocked row goes through the channel above', ['rendering-trees §6'], [em('s1', 'em.screen', 'A', 'Customer'), em('c1', 'em.command', 'B'), em('e1', 'em.event', 'C', 'Events'), em('s2', 'em.screen', 'D', 'Customer'), em('s3', 'em.screen', 'E', 'Customer')], flow([['s1', 'c1'], ['c1', 'e1'], ['s1', 's3']]));
model('em-note', 'Other elements stand to the right as notes', ['rendering-trees §6'], [em('s', 'em.screen', 'Form', 'Customer'), em('c', 'em.command', 'Submit'), el('n', 'note', 'A note')], flow([['s', 'c']]));

// 17. Added after the first cuts, so that the numbers of the earlier cases do not change.
timing('timing-span', 'A duration span above the plot', ['rendering-timing §3'], [signal('s1', 'Timer', [[0, 'idle'], [40, 'busy']], { x_duration: [{ from: 0, to: 40, label: 'cycle' }] })]);
add('group-left-long', 'A long title on the left is cut with an ellipsis', ['group titles'], { elements: [el('n1', 'dataset', 'A', { app: at(60, 60, 100, 50) })], regions: [{ id: 'g1', name: 'A group title that is a good deal longer than its frame is high', members: ['n1'], title: { side: 'left' } }] });

// 18. Mind maps (rendering-mindmap).
const mm = (slug, title, rules, elements, relations = [], extra = {}) => add(slug, title, rules, { profile: 'mindmap.basic@1', elements, relations, ...extra });
const topic = (id, title, extra = {}) => el(id, 'object', title, extra);
const branch = (id, from, to, extra = {}) => rel(id, 'assoc', from, to, '', extra);
mm('mm-root-only', 'A mind map of one topic', ['rendering-mindmap §2'], [topic('r', 'Plan')]);
mm('mm-one-branch', 'One branch goes to the right', ['rendering-mindmap §2'], [topic('r', 'Plan'), topic('a', 'Scope')], [branch('q1', 'r', 'a')]);
mm('mm-two-branches', 'Two branches: right, then left', ['rendering-mindmap §2'], [topic('r', 'Plan'), topic('a', 'Scope'), topic('b', 'Budget')], [branch('q1', 'r', 'a'), branch('q2', 'r', 'b')]);
mm('mm-four-branches', 'Four branches alternate sides', ['rendering-mindmap §2'], [topic('r', 'Plan'), topic('a', 'Scope'), topic('b', 'Budget'), topic('c', 'Risks'), topic('d', 'Team')], [branch('q1', 'r', 'a'), branch('q2', 'r', 'b'), branch('q3', 'r', 'c'), branch('q4', 'r', 'd')]);
mm('mm-deep', 'Sub-topics grow away from the root', ['rendering-mindmap §2'], [topic('r', 'Plan'), topic('a', 'Scope'), topic('a1', 'In'), topic('a2', 'Out'), topic('b', 'Budget'), topic('b1', 'Travel')], [branch('q1', 'r', 'a'), branch('q2', 'r', 'b'), branch('q3', 'a', 'a1'), branch('q4', 'a', 'a2'), branch('q5', 'b', 'b1')]);
mm('mm-side-west', 'An authored side puts the first branch on the left', ['rendering-mindmap §2'], [topic('r', 'Plan'), topic('a', 'Scope'), topic('b', 'Budget')], [branch('q1', 'r', 'a', { app: { route: { source_side: 'west' } } }), branch('q2', 'r', 'b')]);
mm('mm-leaf-first', 'Relations declared leaf to root give the same map', ['rendering-mindmap §2'], [topic('r', 'Plan'), topic('a', 'Scope'), topic('a1', 'In')], [branch('q2', 'a', 'a1'), branch('q1', 'r', 'a')]);
mm('mm-context', 'A context element linked to a topic is not a branch', ['rendering-mindmap §4'], [topic('r', 'Plan'), topic('a', 'Scope'), el('x', 'service', 'Billing')], [branch('q1', 'r', 'a'), rel('q9', 'assoc', 'a', 'x', '')]);
mm('mm-pinned', 'A pinned topic keeps its place', ['rendering-mindmap §2'], [topic('r', 'Plan'), topic('a', 'Scope', { app: at(600, 300, 150, 60) }), topic('b', 'Budget')], [branch('q1', 'r', 'a'), branch('q2', 'r', 'b')]);
mm('mm-left', 'direction left reverses the sides', ['rendering-mindmap §2'], [topic('r', 'Plan'), topic('a', 'Scope'), topic('b', 'Budget')], [branch('q1', 'r', 'a'), branch('q2', 'r', 'b')], { layout: { direction: 'left' } });
mm('mm-title', 'A branch with a title', ['rendering-mindmap §3'], [topic('r', 'Plan'), topic('a', 'Scope')], [rel('q1', 'assoc', 'r', 'a', 'covers')]);
mm('mm-style', 'A branch with its own colour, weight and dash', ['rendering-mindmap §3'], [topic('r', 'Plan'), topic('a', 'Scope')], [branch('q1', 'r', 'a', { app: { stroke: { color: '#b91c1c', weight: 4, dash: 'dashed' } } })]);
mm('mm-three-right', 'Three sub-topics share the right side of a topic', ['rendering-mindmap §3'], [topic('r', 'Plan'), topic('a', 'Scope'), topic('a1', 'In'), topic('a2', 'Out'), topic('a3', 'Later')], [branch('q1', 'r', 'a'), branch('q2', 'a', 'a1'), branch('q3', 'a', 'a2'), branch('q4', 'a', 'a3')]);
mm('mm-two-context', 'Two context elements', ['rendering-mindmap §4'], [topic('r', 'Plan'), topic('a', 'Scope'), el('x', 'service', 'Billing'), el('y', 'service', 'Support')], [branch('q1', 'r', 'a'), rel('q8', 'assoc', 'a', 'x', ''), rel('q9', 'assoc', 'r', 'y', '')]);
mm('mm-context-north', 'A context link attached to the top of the root', ['rendering-mindmap §4'], [topic('r', 'Plan'), topic('a', 'Scope'), el('x', 'service', 'Billing')], [branch('q1', 'r', 'a'), rel('q9', 'assoc', 'x', 'r', '', { app: { route: { target_side: 'north' } } })]);
mm('mm-cycle', 'A relation back to an ancestor', ['rendering-mindmap §2'], [topic('r', 'Plan'), topic('a', 'Scope'), topic('a1', 'In')], [branch('q1', 'r', 'a'), branch('q2', 'a', 'a1'), branch('q3', 'a1', 'r')]);
mm('mm-context-label', 'A context relation keeps its caption', ['rendering-mindmap §4'], [topic('r', 'Plan'), topic('a', 'Scope'), el('x', 'service', 'Billing')], [branch('q1', 'r', 'a'), rel('q9', 'assoc', 'a', 'x', 'billed by')]);

// 19. Rack elevations (rendering-rack).
const rackEl = (id, title, units) => el(id, 'network.rack', title, units ? { def: { metadata: { x_rack: { units } } } } : {});
const unitEl = (id, role, title, unit) => el(id, role, title, unit ? { def: { metadata: { x_rack: { unit } } } } : {});
const rackView = (slug, title, rules, elements, members = elements.filter(e => e.role !== 'network.rack').map(e => e.id)) => add(slug, title, rules, { profile: 'network.rack@1', elements, regions: [{ id: 'g1', name: 'Rack', scope: { id: NS + 'rk' }, members }] });
rackView('rack-empty', 'A rack of four units', ['rendering-rack §2'], [rackEl('rk', 'Rack A', 4)]);
rackView('rack-default', 'A rack without units has 42', ['rendering-rack §2'], [rackEl('rk', 'Rack A')]);
rackView('rack-two', 'Two devices at units 1 and 3', ['rendering-rack §3'], [rackEl('rk', 'Rack A', 4), unitEl('s1', 'network.server', 'File server', 1), unitEl('s2', 'network.switch', 'Core switch', 3)]);
rackView('rack-top', 'A device in the top unit', ['rendering-rack §3'], [rackEl('rk', 'Rack A', 4), unitEl('s1', 'network.server', 'Top', 4)]);
rackView('rack-no-unit', 'A device with no unit is laid out as an ordinary node', ['rendering-rack §3'], [rackEl('rk', 'Rack A', 4), unitEl('s1', 'network.server', 'Loose')]);
rackView('rack-big', 'A tall rack of 42 units', ['rendering-rack §2'], [rackEl('rk', 'Rack A', 42), unitEl('s1', 'network.server', 'Server', 20)]);
rackView('rack-over', 'A unit above the rack is drawn above its frame', ['rendering-rack §3'], [rackEl('rk', 'Rack A', 4), unitEl('s1', 'network.server', 'Too high', 6)]);

// 20. Charts (rendering-chart-common, rendering-chart-bar).
const chart = (slug, title, rules, rows, options = {}, extra = {}) => add(slug, title, rules, { profile: 'chart.basic@1', elements: rows.map((r, i) => el('r' + (i + 1), 'record', r.label, { def: { metadata: { x_record: r } } })), view: { projection: { options: { records: rows.map((_, i) => ({ id: NS + 'r' + (i + 1) })), mark: 'bar', x: 'metadata.x_record.label', y: 'metadata.x_record.value', ...options } } }, ...extra });
const rowsOf = (pairs) => pairs.map(([label, value, series]) => ({ label, value, ...(series ? { series } : {}) }));
chart('chart-bar', 'Three bars', ['rendering-chart-bar §2'], rowsOf([['Mon', 3], ['Tue', 7], ['Wed', 5]]));
chart('chart-bar-unit', 'A unit names the axis', ['rendering-chart-common §3'], rowsOf([['Mon', 3], ['Tue', 7], ['Wed', 5]]), { unit: 'ms' });
chart('chart-bar-negative', 'A negative bar hangs below zero', ['rendering-chart-bar §2'], rowsOf([['Mon', 3], ['Tue', -2], ['Wed', 5]]));
chart('chart-bar-one', 'One bar', ['rendering-chart-bar §2'], rowsOf([['Mon', 4]]));
chart('chart-bar-zero', 'All values zero', ['rendering-chart-common §4'], rowsOf([['Mon', 0], ['Tue', 0]]));
chart('chart-bar-group', 'Two series side by side', ['rendering-chart-bar §3'], rowsOf([['Mon', 3, 'A'], ['Mon', 4, 'B'], ['Tue', 6, 'A'], ['Tue', 2, 'B']]), { series: 'metadata.x_record.series' });
chart('chart-bar-stack', 'Two series stacked', ['rendering-chart-bar §3'], rowsOf([['Mon', 3, 'A'], ['Mon', 4, 'B'], ['Tue', 6, 'A'], ['Tue', 2, 'B']]), { series: 'metadata.x_record.series', arrangement: 'stack' });
chart('chart-bar-percent', 'Two series as percent of the total', ['rendering-chart-bar §3'], rowsOf([['Mon', 3, 'A'], ['Mon', 1, 'B'], ['Tue', 2, 'A'], ['Tue', 2, 'B']]), { series: 'metadata.x_record.series', arrangement: 'percent' });
chart('chart-bar-topk', 'The top two of four, the rest as Others', ['rendering-chart-bar §4'], rowsOf([['A', 5], ['B', 9], ['C', 2], ['D', 4]]), { mark: 'topk', k: 2 });
chart('chart-bar-duplicate', 'Two records at one coordinate are an error', ['rendering-chart-common §2'], rowsOf([['Mon', 3], ['Mon', 4]]));
chart('chart-bar-sum', 'sum adds the records of one coordinate', ['rendering-chart-common §2'], rowsOf([['Mon', 3], ['Mon', 4], ['Tue', 1]]), { aggregate: 'sum' });
chart('chart-bar-error', 'An error interval on each bar', ['rendering-chart-bar §5'], rowsOf([['Mon', 3], ['Tue', 7]]).map(r => ({ ...r, err: 1 })), { error: { value: 'metadata.x_record.err' } });
chart('chart-bar-order', 'order sorts the records', ['rendering-chart-common §2'], rowsOf([['B', 2], ['A', 9], ['C', 5]]), { order: [{ key: 'metadata.x_record.value', direction: 'desc' }] });
chart('chart-bar-width', 'width and height set the plot size', ['rendering-chart-common §3'], rowsOf([['Mon', 3], ['Tue', 7]]), { width: 500, height: 300 });
chart('chart-bar-gap', 'missing gap marks a record with no value', ['rendering-chart-common §2'], [{ label: 'Mon', value: 3 }, { label: 'Tue' }, { label: 'Wed', value: 5 }], { missing: 'gap' });
chart('chart-bar-skip', 'missing skip leaves such a record out', ['rendering-chart-common §2'], [{ label: 'Mon', value: 3 }, { label: 'Tue' }, { label: 'Wed', value: 5 }], { missing: 'skip' });
chart('chart-bar-missing', 'A record with no value is an error by default', ['rendering-chart-common §2'], [{ label: 'Mon', value: 3 }, { label: 'Tue' }]);
chart('chart-bar-nobinding', 'No x or y binding is an error', ['rendering-chart-common §2'], rowsOf([['Mon', 3]]), { x: undefined, y: undefined });
chart('chart-bar-stack-gap', 'A stack with a missing series is an error', ['rendering-chart-bar §3'], rowsOf([['Mon', 3, 'A'], ['Mon', 4, 'B'], ['Tue', 6, 'A']]), { series: 'metadata.x_record.series', arrangement: 'stack' });
chart('chart-bar-stack-zero', 'series_missing zero fills the stack', ['rendering-chart-bar §3'], rowsOf([['Mon', 3, 'A'], ['Mon', 4, 'B'], ['Tue', 6, 'A']]), { series: 'metadata.x_record.series', arrangement: 'stack', series_missing: 'zero' });
chart('chart-bar-log', 'transform log', ['rendering-chart-bar §2'], rowsOf([['Mon', 1], ['Tue', 10], ['Wed', 100]]), { transform: 'log' });
chart('chart-bar-count', 'count counts the records of a coordinate', ['rendering-chart-common §2'], rowsOf([['Mon', 3], ['Mon', 4], ['Tue', 1]]), { aggregate: 'count' });

// 21. Line, area and point charts (rendering-chart-line).
const num = (pairs, series) => pairs.map(([x, y, sr]) => ({ label: x, value: y, ...(sr ? { series: sr } : {}) }));
const S = { series: 'metadata.x_record.series' };
chart('chart-line', 'A line through three categories', ['rendering-chart-line §2'], rowsOf([['Mon', 3], ['Tue', 7], ['Wed', 5]]), { mark: 'line' });
chart('chart-line-number', 'A line on a numeric x axis', ['rendering-chart-line §3'], num([[0, 1], [10, 5], [20, 3]]), { mark: 'line', x_type: 'number' });
chart('chart-line-date', 'A line on a date axis', ['rendering-chart-line §3'], rowsOf([['2026-01-01', 2], ['2026-01-11', 6], ['2026-01-21', 4]]), { mark: 'line', x_type: 'date' });
chart('chart-line-series', 'Two series: the second is dashed', ['rendering-chart-line §2'], rowsOf([['Mon', 3, 'A'], ['Tue', 7, 'A'], ['Mon', 5, 'B'], ['Tue', 2, 'B']]), { mark: 'line', ...S });
chart('chart-line-gap', 'A gap breaks the line', ['rendering-chart-line §4'], [{ label: 'Mon', value: 3 }, { label: 'Tue', value: 6 }, { label: 'Wed' }, { label: 'Thu', value: 4 }, { label: 'Fri', value: 5 }], { mark: 'line', missing: 'gap' });
chart('chart-line-zero', 'series_missing zero fills an absent point with 0', ['rendering-chart-line §4'], rowsOf([['Mon', 3, 'A'], ['Tue', 7, 'A'], ['Mon', 5, 'B']]), { mark: 'line', ...S, series_missing: 'zero' });
chart('chart-line-absent', 'An absent point breaks the line by default', ['rendering-chart-line §4'], rowsOf([['Mon', 3, 'A'], ['Tue', 7, 'A'], ['Wed', 2, 'A'], ['Mon', 5, 'B'], ['Wed', 4, 'B']]), { mark: 'line', ...S });
chart('chart-line-absent-error', 'series_missing error reports an absent point', ['rendering-chart-line §4'], rowsOf([['Mon', 3, 'A'], ['Tue', 7, 'A'], ['Mon', 5, 'B']]), { mark: 'line', ...S, series_missing: 'error' });
chart('chart-area', 'An area under a line', ['rendering-chart-line §5'], rowsOf([['Mon', 3], ['Tue', 7], ['Wed', 5]]), { mark: 'area' });
chart('chart-area-stack', 'Two stacked areas', ['rendering-chart-line §5'], rowsOf([['Mon', 3, 'A'], ['Tue', 6, 'A'], ['Mon', 4, 'B'], ['Tue', 2, 'B']]), { mark: 'area', ...S, arrangement: 'stack' });
chart('chart-point', 'Points', ['rendering-chart-line §6'], rowsOf([['Mon', 3], ['Tue', 7], ['Wed', 5]]), { mark: 'point' });
chart('chart-point-number', 'Points on numeric axes', ['rendering-chart-line §6'], num([[1, 1], [4, 5], [9, 3]]), { mark: 'point', x_type: 'number' });
chart('chart-point-size', 'A size field gives the radius', ['rendering-chart-line §6'], rowsOf([['Mon', 3], ['Tue', 7]]).map((r, i) => ({ ...r, area: [100, 400][i] })), { mark: 'point', size: 'metadata.x_record.area' });
chart('chart-trend', 'A linear trend on points', ['rendering-chart-line §7'], num([[1, 2], [2, 3], [3, 5], [4, 4], [5, 7]]), { mark: 'point', x_type: 'number', trend: { method: 'linear' } });
chart('chart-line-duplicate', 'Two points at one x of a series are an error', ['rendering-chart-line §2'], rowsOf([['Mon', 3], ['Mon', 4]]), { mark: 'line' });
chart('chart-layers', 'A bar layer and a line layer', ['rendering-chart-line §8'], rowsOf([['Mon', 3], ['Tue', 7], ['Wed', 5]]).map(r => ({ ...r, other: r.value + 1 })), { layers: [{ mark: 'bar', x: 'metadata.x_record.label', y: 'metadata.x_record.value' }, { mark: 'line', x: 'metadata.x_record.label', y: 'metadata.x_record.other' }] });
chart('chart-trend-loess', 'A local (LOESS) trend', ['rendering-chart-line §7'], num([[1, 2], [2, 3], [3, 5], [4, 4], [5, 7]]), { mark: 'point', x_type: 'number', trend: { method: 'loess' } });
chart('chart-trend-hidden', 'trend show false draws no trend', ['rendering-chart-line §7'], num([[1, 2], [2, 3], [3, 5]]), { mark: 'point', x_type: 'number', trend: { method: 'linear', show: false } });

// 22. Pie, donut, funnel and gauge charts (rendering-chart-pie).
const ABC = rowsOf([['A', 30], ['B', 20], ['C', 50]]);
chart('chart-pie', 'A pie of three shares', ['rendering-chart-pie §2'], ABC, { mark: 'pie' });
chart('chart-pie-small', 'A slice under 5 percent has no label', ['rendering-chart-pie §2'], rowsOf([['A', 96], ['B', 4]]), { mark: 'pie' });
chart('chart-pie-one', 'One slice is a whole circle', ['rendering-chart-pie §2'], rowsOf([['A', 7]]), { mark: 'pie' });
chart('chart-pie-zero', 'A zero slice is not drawn', ['rendering-chart-pie §2'], rowsOf([['A', 5], ['B', 0], ['C', 5]]), { mark: 'pie' });
chart('chart-pie-unit', 'A unit follows the values', ['rendering-chart-pie §3'], ABC, { mark: 'pie', unit: 'ms' });
chart('chart-pie-sum', 'aggregate sum adds records of one label', ['rendering-chart-pie §1'], rowsOf([['A', 10], ['A', 20], ['B', 30]]), { mark: 'pie', aggregate: 'sum' });
chart('chart-pie-negative', 'A negative value is an error', ['rendering-chart-pie §1'], rowsOf([['A', 10], ['B', -2]]), { mark: 'pie' });
chart('chart-pie-total', 'A zero total is an error', ['rendering-chart-pie §1'], rowsOf([['A', 0], ['B', 0]]), { mark: 'pie' });
chart('chart-pie-series', 'A pie with a series is an error', ['rendering-chart-pie §1'], rowsOf([['A', 10, 'S'], ['B', 5, 'S']]), { mark: 'pie', ...S });
chart('chart-pie-duplicate', 'Two records of one label are an error', ['rendering-chart-pie §1'], rowsOf([['A', 10], ['A', 20]]), { mark: 'pie' });
chart('chart-donut', 'A donut of three shares', ['rendering-chart-pie §4'], ABC, { mark: 'donut' });
chart('chart-donut-inner', 'inner_radius sets the hole', ['rendering-chart-pie §4'], ABC, { mark: 'donut', inner_radius: 40 });
chart('chart-donut-wide', 'A hole larger than 90 percent is cut to 90 percent', ['rendering-chart-pie §4'], ABC, { mark: 'donut', inner_radius: 900 });
chart('chart-funnel', 'A funnel of four stages', ['rendering-chart-pie §5'], rowsOf([['Visit', 1000], ['Sign up', 600], ['Trial', 300], ['Pay', 90]]), { mark: 'funnel' });
chart('chart-funnel-unit', 'A unit follows the stage values', ['rendering-chart-pie §5'], rowsOf([['Visit', 1000], ['Pay', 90]]), { mark: 'funnel', unit: 'users' });
chart('chart-funnel-many', 'Many stages keep a minimum height of 20', ['rendering-chart-pie §5'], rowsOf([['a', 90], ['b', 80], ['c', 70], ['d', 60], ['e', 50], ['f', 40], ['g', 30], ['h', 20]]), { mark: 'funnel' });
chart('chart-funnel-one', 'One stage is an error', ['rendering-chart-pie §5'], rowsOf([['Visit', 1000]]), { mark: 'funnel' });
chart('chart-funnel-negative', 'A negative stage is an error', ['rendering-chart-pie §5'], rowsOf([['Visit', 10], ['Pay', -1]]), { mark: 'funnel' });
chart('chart-gauge', 'A gauge at 62 percent', ['rendering-chart-pie §6'], rowsOf([['CPU', 62]]), { mark: 'gauge' });
chart('chart-gauge-target', 'A gauge with a target mark', ['rendering-chart-pie §6'], rowsOf([['CPU', 62]]), { mark: 'gauge', target: 80 });
chart('chart-gauge-zero', 'A gauge at zero', ['rendering-chart-pie §6'], rowsOf([['CPU', 0]]), { mark: 'gauge' });
chart('chart-gauge-range', 'A value above 100 is an error', ['rendering-chart-pie §6'], rowsOf([['CPU', 120]]), { mark: 'gauge' });
chart('chart-gauge-two', 'Two values are an error', ['rendering-chart-pie §6'], rowsOf([['CPU', 20], ['Disk', 30]]), { mark: 'gauge' });

// 23. Radar, parallel coordinates and candlestick charts (rendering-chart-radar).
const RAD = rowsOf([['Speed', 4, 'A'], ['Power', 8, 'A'], ['Range', 6, 'A'], ['Speed', 7, 'B'], ['Power', 3, 'B'], ['Range', 5, 'B']]);
chart('chart-radar', 'A radar of two series on three axes', ['rendering-chart-radar §2'], RAD, { mark: 'radar', ...S });
chart('chart-radar-single', 'A radar without a series binding', ['rendering-chart-radar §2'], rowsOf([['Speed', 4], ['Power', 8], ['Range', 6], ['Cost', 2]]), { mark: 'radar' });
chart('chart-radar-unit', 'A unit follows the radial scale', ['rendering-chart-radar §2'], rowsOf([['Speed', 4], ['Power', 8], ['Range', 6]]), { mark: 'radar', unit: 'pts' });
chart('chart-radar-two', 'Two axes are too few for a radar', ['rendering-chart-radar §2'], rowsOf([['Speed', 4], ['Power', 8]]), { mark: 'radar' });
chart('chart-radar-negative', 'A negative radar value is an error', ['rendering-chart-radar §2'], rowsOf([['Speed', 4], ['Power', -8], ['Range', 6]]), { mark: 'radar' });
chart('chart-radar-absent', 'A series with no value on an axis is an error', ['rendering-chart-radar §2'], rowsOf([['Speed', 4, 'A'], ['Power', 8, 'A'], ['Range', 6, 'A'], ['Speed', 7, 'B'], ['Power', 3, 'B']]), { mark: 'radar', ...S });
chart('chart-parallel', 'Parallel coordinates of two series on three axes', ['rendering-chart-radar §4'], RAD, { mark: 'parallelcoords', ...S });
chart('chart-parallel-flat', 'An axis with one value is placed at mid-height', ['rendering-chart-radar §4'], rowsOf([['Speed', 4, 'A'], ['Power', 5, 'A'], ['Speed', 7, 'B'], ['Power', 5, 'B']]), { mark: 'parallelcoords', ...S });
chart('chart-parallel-absent', 'A series with no value on an axis is a warning', ['rendering-chart-radar §4'], rowsOf([['Speed', 4, 'A'], ['Power', 8, 'A'], ['Range', 6, 'A'], ['Speed', 7, 'B'], ['Power', 3, 'B']]), { mark: 'parallelcoords', ...S });
chart('chart-parallel-noseries', 'Parallel coordinates need a series', ['rendering-chart-radar §4'], rowsOf([['Speed', 4], ['Power', 8]]), { mark: 'parallelcoords' });
const OHLC = [['Mon', 10, 14, 9, 13], ['Tue', 13, 15, 11, 12], ['Wed', 12, 12, 12, 12]].map(([label, open, high, low, close]) => ({ label, value: close, open, high, low, close }));
chart('chart-candle', 'Three candles: a rise, a fall and a flat day', ['rendering-chart-radar §5'], OHLC, { mark: 'candlestick' });
chart('chart-candle-fields', 'open, high, low and close name other fields', ['rendering-chart-radar §5'], OHLC.map(r => ({ label: r.label, value: 0, o: r.open, h: r.high, l: r.low, c: r.close })), { mark: 'candlestick', open: 'metadata.x_record.o', high: 'metadata.x_record.h', low: 'metadata.x_record.l', close: 'metadata.x_record.c' });
chart('chart-candle-date', 'Candles on dates', ['rendering-chart-radar §5'], OHLC.map((r, i) => ({ ...r, label: '2026-03-0' + (i + 1) })), { mark: 'candlestick', x_type: 'date' });
chart('chart-candle-invalid', 'A low above the open is an error', ['rendering-chart-radar §5'], [{ label: 'Mon', value: 1, open: 10, high: 14, low: 11, close: 13 }], { mark: 'candlestick' });
chart('chart-candle-number', 'A number x is an error for candles', ['rendering-chart-radar §5'], OHLC.map((r, i) => ({ ...r, label: i + 1 })), { mark: 'candlestick', x_type: 'number' });
chart('chart-candle-duplicate', 'Two candles on one x are an error', ['rendering-chart-radar §5'], [OHLC[0], OHLC[0]], { mark: 'candlestick' });

// 24. Quality transforms: histogram, pareto and waterfall (rendering-chart-quality).
const HV = [1, 2, 2, 3, 5, 8, 9, 12].map((v, i) => ({ label: 'm' + (i + 1), value: v }));
const H = { transform: 'histogram', bins: [0, 4, 8, 12] };
chart('chart-hist', 'A histogram with explicit boundaries', ['rendering-chart-quality §2'], HV, H);
chart('chart-hist-probability', 'A histogram of probabilities', ['rendering-chart-quality §2'], HV, { ...H, normalize: 'probability' });
chart('chart-hist-density', 'A histogram of densities', ['rendering-chart-quality §2'], HV, { ...H, normalize: 'density' });
chart('chart-hist-outside', 'A sample outside the boundaries is an error', ['rendering-chart-quality §2'], [...HV, { label: 'm9', value: 20 }], H);
chart('chart-hist-drop', 'outside drop leaves such a sample out', ['rendering-chart-quality §2'], [...HV, { label: 'm9', value: 20 }], { ...H, outside: 'drop' });
chart('chart-hist-clip', 'outside clip moves such a sample to the nearest end', ['rendering-chart-quality §2'], [...HV, { label: 'm9', value: 20 }], { ...H, outside: 'clip' });
chart('chart-hist-nobins', 'A histogram needs explicit boundaries', ['rendering-chart-quality §2'], HV, { transform: 'histogram' });
chart('chart-hist-order', 'Boundaries must increase', ['rendering-chart-quality §2'], HV, { transform: 'histogram', bins: [0, 8, 4, 12] });
const PV = [['A', 5], ['B', 20], ['C', 10], ['A', 5]].map(([label, value]) => ({ label, value }));
chart('chart-pareto', 'A Pareto chart: totals by category, largest first, with the cumulative line', ['rendering-chart-quality §3'], PV, { transform: 'pareto' });
chart('chart-pareto-negative', 'A negative measurement is an error', ['rendering-chart-quality §3'], [{ label: 'A', value: 5 }, { label: 'B', value: -1 }], { transform: 'pareto' });
const WV = [['Start', 100, 'delta'], ['Sales', 50, 'delta'], ['Costs', -30, 'delta'], ['Subtotal', 120, 'subtotal'], ['Tax', -20, 'delta'], ['Total', 100, 'total']].map(([label, value, step]) => ({ label, value, step }));
const W = { transform: 'waterfall', step: 'metadata.x_record.step' };
chart('chart-waterfall', 'A waterfall with deltas, a subtotal and a total', ['rendering-chart-quality §4'], WV, W);
chart('chart-waterfall-baseline', 'A baseline starts the running total', ['rendering-chart-quality §4'], WV.map((r, i) => i === 3 ? { ...r, value: 130 } : i === 5 ? { ...r, value: 110 } : r), { ...W, baseline: 10 });
chart('chart-waterfall-mismatch', 'A subtotal that differs from the running total is an error', ['rendering-chart-quality §4'], WV.map(r => r.step === 'subtotal' ? { ...r, value: 99 } : r), W);
chart('chart-waterfall-step', 'An unknown step kind is an error', ['rendering-chart-quality §4'], WV.map((r, i) => i === 1 ? { ...r, step: 'jump' } : r), W);
chart('chart-waterfall-nostep', 'A waterfall needs a step field', ['rendering-chart-quality §4'], WV, { transform: 'waterfall' });
chart('chart-waterfall-duplicate', 'Stage labels must be distinct', ['rendering-chart-quality §4'], WV.map((r, i) => i === 2 ? { ...r, label: 'Sales' } : r), W);
chart('chart-quality-series', 'A quality transform does not take a series', ['rendering-chart-quality §1'], PV, { transform: 'pareto', series: 'metadata.x_record.label' });

// 25. Sample charts: histogram, density, Q-Q and quantile dots (rendering-chart-samples).
const samp = (values) => values.map((v, i) => ({ label: 's' + (i + 1), value: v }));
const SO = { x: 'metadata.x_record.value', y: undefined };
const SV = samp([2, 3, 3, 4, 5, 5, 5, 6, 8, 9]);
chart('chart-hist-auto', 'A histogram with the automatic bin count', ['rendering-chart-samples §2'], SV, { mark: 'histogram', ...SO });
chart('chart-hist-count', 'bin_count sets the number of bins', ['rendering-chart-samples §2'], SV, { mark: 'histogram', ...SO, bin_count: 4 });
chart('chart-hist-domain', 'bins with min and max fix the domain', ['rendering-chart-samples §2'], SV, { mark: 'histogram', ...SO, bins: { min: 0, max: 10, count: 5 } });
chart('chart-hist-step', 'step gives equal bins over the domain', ['rendering-chart-samples §2'], SV, { mark: 'histogram', ...SO, bins: { min: 0, max: 10 }, step: 2 });
chart('chart-hist-probability-direct', 'normalize probability', ['rendering-chart-samples §2'], SV, { mark: 'histogram', ...SO, bin_count: 4, normalize: 'probability' });
chart('chart-hist-density-direct', 'normalize density', ['rendering-chart-samples §2'], SV, { mark: 'histogram', ...SO, bin_count: 4, normalize: 'density' });
chart('chart-hist-outside-error', 'A sample outside the declared domain is an error', ['rendering-chart-samples §2'], SV, { mark: 'histogram', ...SO, bins: { min: 3, max: 8 }, bin_count: 5 });
chart('chart-hist-outside-clip', 'outside clip counts it in the end bin', ['rendering-chart-samples §2'], SV, { mark: 'histogram', ...SO, bins: { min: 3, max: 8 }, bin_count: 5, outside: 'clip' });
chart('chart-hist-outside-drop', 'outside drop leaves it out', ['rendering-chart-samples §2'], SV, { mark: 'histogram', ...SO, bins: { min: 3, max: 8 }, bin_count: 5, outside: 'drop' });
chart('chart-hist-flat', 'Equal samples get a domain of one unit', ['rendering-chart-samples §2'], samp([4, 4, 4]), { mark: 'histogram', ...SO });
chart('chart-hist-one', 'One sample is too few', ['rendering-chart-samples §1'], samp([4]), { mark: 'histogram', ...SO });
chart('chart-hist-list', 'A list of boundaries belongs to the transform', ['rendering-chart-samples §2'], SV, { mark: 'histogram', ...SO, bins: [0, 5, 10] });
chart('chart-hist-y', 'A sample chart takes no y binding', ['rendering-chart-samples §1'], SV, { mark: 'histogram', x: 'metadata.x_record.value' });
chart('chart-hist-date', 'A sample chart needs a number x', ['rendering-chart-samples §1'], SV, { mark: 'histogram', ...SO, x_type: 'date' });
chart('chart-density', 'A Gaussian density estimate', ['rendering-chart-samples §3'], SV, { mark: 'density', ...SO });
chart('chart-density-flat', 'A density of equal samples is unknown', ['rendering-chart-samples §3'], samp([4, 4, 4]), { mark: 'density', ...SO });
chart('chart-qq', 'A normal Q-Q plot', ['rendering-chart-samples §4'], SV, { mark: 'qq', ...SO });
chart('chart-qq-unit', 'A unit follows the Q-Q caption', ['rendering-chart-samples §4'], SV, { mark: 'qq', ...SO, unit: 'ms' });
chart('chart-qq-flat', 'A Q-Q plot of equal samples is unknown', ['rendering-chart-samples §4'], samp([4, 4, 4]), { mark: 'qq', ...SO });
chart('chart-quantiledot', 'Quantile dots of ten samples', ['rendering-chart-samples §5'], SV, { mark: 'quantiledot', ...SO });
chart('chart-quantiledot-many', 'Quantile dots of forty samples: twenty dots in lanes', ['rendering-chart-samples §5'], samp(Array.from({ length: 40 }, (_, i) => Math.round(20 + 15 * Math.sin(i))).map(v => v + 0)), { mark: 'quantiledot', ...SO, unit: 'ms' });
chart('chart-hist-category', 'A sample chart with a category x is an error', ['rendering-chart-samples §1'], SV, { mark: 'histogram', ...SO, x_type: 'category' });
chart('chart-hist-normalize-true', 'normalize true is probability', ['rendering-chart-samples §2'], SV, { mark: 'histogram', ...SO, bin_count: 4, normalize: true });

// 26. Distribution charts: box, violin, dot plot and beeswarm (rendering-chart-distributions).
const grp = (name, values) => values.map(v => [name, v]);
const DA = grp('A', [2, 4, 5, 6, 9, 30]), DB = grp('B', [1, 2, 3, 4, 5]);
const DIST = rowsOf([...DA, ...DB]);
chart('chart-box', 'Two boxes, one with an outlier', ['rendering-chart-distributions §2'], DIST, { mark: 'boxplot' });
chart('chart-box-transform', 'The boxplot transform with Tukey whiskers', ['rendering-chart-distributions §2'], DIST, { mark: 'boxplot', transform: 'boxplot' });
chart('chart-box-minmax', 'The boxplot transform with min and max whiskers', ['rendering-chart-distributions §2'], DIST, { mark: 'boxplot', transform: 'boxplot', whiskers: 'minmax' });
chart('chart-box-one', 'A box of one value', ['rendering-chart-distributions §2'], rowsOf([['A', 4]]), { mark: 'boxplot' });
chart('chart-box-unit', 'A unit names the axis', ['rendering-chart-distributions §1'], DIST, { mark: 'boxplot', unit: 'ms' });
chart('chart-box-series', 'A series is not admitted', ['rendering-chart-distributions §1'], DIST.map(r => ({ ...r, series: 'S' })), { mark: 'boxplot', ...S });
chart('chart-box-bar', 'The boxplot transform needs the boxplot mark', ['rendering-chart-distributions §2'], DIST, { transform: 'boxplot' });
chart('chart-box-many', 'More than 40 categories are an error', ['rendering-chart-distributions §1'], rowsOf(Array.from({ length: 41 }, (_, i) => ['c' + i, i])), { mark: 'boxplot' });
chart('chart-violin', 'Two violins on a common density scale', ['rendering-chart-distributions §3'], rowsOf([...grp('A', [2, 4, 5, 6, 9, 10]), ...grp('B', [1, 2, 3, 4, 5, 5])]), { mark: 'violin' });
chart('chart-violin-flat', 'A violin of equal values is unknown', ['rendering-chart-distributions §3'], rowsOf([...grp('A', [4, 4, 4]), ...grp('B', [1, 2, 3])]), { mark: 'violin' });
chart('chart-dotplot', 'A dot plot: equal values side by side', ['rendering-chart-distributions §4'], rowsOf([...grp('A', [1, 2, 2, 2, 5]), ...grp('B', [3, 3, 4])]), { mark: 'dotplot' });
chart('chart-beeswarm', 'A beeswarm: close values pushed aside', ['rendering-chart-distributions §5'], rowsOf([...grp('A', [1, 1.1, 1.2, 1.3, 5]), ...grp('B', [3, 3.05, 4])]), { mark: 'beeswarm' });
chart('chart-beeswarm-wide', 'A swarm too wide for its lane is a warning', ['rendering-chart-distributions §5'], rowsOf([...grp('A', Array(14).fill(3)), ...grp('B', [1, 5]), ...grp('C', [2, 4])]), { mark: 'beeswarm' });
chart('chart-box-whiskers', 'min and max whiskers need the boxplot transform', ['rendering-chart-distributions §2'], DIST, { mark: 'boxplot', whiskers: 'minmax' });

// 27. Hierarchy charts: treemap, trees, sunburst, circle packing and packed bubbles (rendering-chart-hierarchy).
const HH = rowsOf([['A.x', 30], ['A.y', 10], ['B.z', 20], ['B.w', 40]]);
const H3 = rowsOf([['A.x.p', 20], ['A.x.q', 10], ['A.y', 10], ['B.z', 60]]);
const HF = rowsOf([['A', 30], ['B', 10], ['C', 20]]);
chart('chart-treemap', 'A treemap of two groups', ['rendering-chart-hierarchy §2'], HH, { mark: 'treemap' });
chart('chart-treemap-three', 'A treemap of three levels', ['rendering-chart-hierarchy §2'], H3, { mark: 'treemap' });
chart('chart-treemap-depth', 'depth 1 shows only the first level', ['rendering-chart-hierarchy §1'], H3, { mark: 'treemap', depth: 1 });
chart('chart-treemap-flat', 'A treemap of one level', ['rendering-chart-hierarchy §2'], HF, { mark: 'treemap', unit: 'ms' });
chart('chart-treemap-small', 'A tiny share has no room for text', ['rendering-chart-hierarchy §2'], rowsOf([['A', 500], ['B', 1], ['C', 20]]), { mark: 'treemap' });
chart('chart-treemap-zero', 'A leaf of zero weight is not drawn', ['rendering-chart-hierarchy §2'], rowsOf([['A', 5], ['B', 0], ['C', 5]]), { mark: 'treemap' });
chart('chart-hierarchy-summary', 'depth 0 shows only the total', ['rendering-chart-hierarchy §1'], HH, { mark: 'treemap', depth: 0 });
chart('chart-tidytree', 'A tidy tree', ['rendering-chart-hierarchy §3'], HH, { mark: 'tidytree' });
chart('chart-tidytree-flat', 'A tidy tree of one level', ['rendering-chart-hierarchy §3'], HF, { mark: 'tidytree' });
chart('chart-radialtree', 'A radial tree', ['rendering-chart-hierarchy §3'], HH, { mark: 'radialtree' });
chart('chart-sunburst', 'A sunburst of two groups', ['rendering-chart-hierarchy §4'], HH, { mark: 'sunburst' });
chart('chart-sunburst-three', 'A sunburst of three levels', ['rendering-chart-hierarchy §4'], H3, { mark: 'sunburst' });
chart('chart-circlepack', 'Circle packing of two groups', ['rendering-chart-hierarchy §5'], HH, { mark: 'circlepack' });
chart('chart-circlepack-flat', 'Circle packing of one level', ['rendering-chart-hierarchy §5'], HF, { mark: 'circlepack' });
chart('chart-packedbubble', 'Packed bubbles of one level', ['rendering-chart-hierarchy §5'], HF, { mark: 'packedbubble' });
chart('chart-packedbubble-grouped', 'Packed bubbles grouped by the first path part', ['rendering-chart-hierarchy §5'], HH, { mark: 'packedbubble' });
chart('chart-hierarchy-parent', 'A leaf that is also a parent is an error', ['rendering-chart-hierarchy §1'], rowsOf([['A', 5], ['A.x', 5]]), { mark: 'treemap' });
chart('chart-hierarchy-deep', 'More than three levels are an error', ['rendering-chart-hierarchy §1'], rowsOf([['A.b.c.d', 5]]), { mark: 'treemap' });
chart('chart-hierarchy-total', 'A zero total is an error', ['rendering-chart-hierarchy §1'], rowsOf([['A', 0], ['B', 0]]), { mark: 'treemap' });
chart('chart-hierarchy-negative', 'A negative weight is an error', ['rendering-chart-hierarchy §1'], rowsOf([['A', 5], ['B', -1]]), { mark: 'treemap' });
chart('chart-hierarchy-depth', 'A depth over 3 is an error', ['rendering-chart-hierarchy §1'], HH, { mark: 'treemap', depth: 4 });

// 28. Link charts: sankey, arc, force and edge bundle (rendering-chart-links).
const lk = (triples) => triples.map(([label, to, value]) => ({ label, to, value }));
const LO = { target: 'metadata.x_record.to' };
const LL = lk([['A', 'B', 5], ['A', 'C', 3], ['B', 'D', 4], ['C', 'D', 2]]);
chart('chart-sankey', 'A Sankey of four flows', ['rendering-chart-links §2'], LL, { mark: 'sankey', ...LO });
chart('chart-sankey-unit', 'A unit follows the node totals', ['rendering-chart-links §2'], LL, { mark: 'sankey', ...LO, unit: 'GB' });
chart('chart-sankey-one', 'One flow', ['rendering-chart-links §2'], lk([['A', 'B', 5]]), { mark: 'sankey', ...LO });
chart('chart-sankey-cycle', 'A cycle is an error', ['rendering-chart-links §2'], lk([['A', 'B', 1], ['B', 'A', 1]]), { mark: 'sankey', ...LO });
chart('chart-arc', 'An arc diagram with arcs above and below', ['rendering-chart-links §3'], LL, { mark: 'arc', ...LO });
chart('chart-force', 'A force-directed layout', ['rendering-chart-links §4'], LL, { mark: 'force', ...LO });
const EB = lk([['g1.a', 'g2.c', 3], ['g1.b', 'g2.d', 2], ['g1.a', 'g1.b', 1], ['g2.c', 'g3.e', 4]]);
chart('chart-edgebundle', 'An edge bundle on a two-level hierarchy', ['rendering-chart-links §5'], EB, { mark: 'edgebundle', ...LO });
chart('chart-edgebundle-deep', 'More than three levels are an error', ['rendering-chart-links §5'], lk([['a.b.c.d', 'x', 1]]), { mark: 'edgebundle', ...LO });
chart('chart-links-self', 'A link to itself is an error', ['rendering-chart-links §1'], lk([['A', 'A', 1]]), { mark: 'sankey', ...LO });
chart('chart-links-zero', 'A link of weight 0 is an error', ['rendering-chart-links §1'], lk([['A', 'B', 0]]), { mark: 'arc', ...LO });
chart('chart-links-notarget', 'A record with no target is an error', ['rendering-chart-links §1'], rowsOf([['A', 1]]), { mark: 'arc', target: 'metadata.x_record.to' });
chart('chart-links-many', 'More than 200 nodes are an error', ['rendering-chart-links §1'], lk(Array.from({ length: 101 }, (_, i) => ['n' + i, 'm' + i, 1])), { mark: 'arc', ...LO });

// 29. Dense charts: heatmap, density heatmap, calendar and word cloud (rendering-chart-dense).
chart('chart-heatmap', 'A heatmap of two columns by two rows', ['rendering-chart-dense §2'], rowsOf([['Mon', 1, 'A'], ['Tue', 5, 'A'], ['Mon', 3, 'B'], ['Tue', 9, 'B']]), { mark: 'heatmap', ...S });
chart('chart-heatmap-unit', 'A unit follows the colour scale', ['rendering-chart-dense §2'], rowsOf([['Mon', 1, 'A'], ['Tue', 5, 'A'], ['Mon', 3, 'B'], ['Tue', 9, 'B']]), { mark: 'heatmap', ...S, unit: 'ms' });
chart('chart-heatmap-missing', 'A missing pair is blank', ['rendering-chart-dense §2'], rowsOf([['Mon', 1, 'A'], ['Tue', 5, 'A'], ['Mon', 3, 'B']]), { mark: 'heatmap', ...S });
chart('chart-heatmap-flat', 'Equal values take the middle colour', ['rendering-chart-dense §2'], rowsOf([['Mon', 4, 'A'], ['Tue', 4, 'A']]), { mark: 'heatmap', ...S });
chart('chart-heatmap-duplicate', 'A repeated cell is an error', ['rendering-chart-dense §2'], rowsOf([['Mon', 1, 'A'], ['Mon', 2, 'A']]), { mark: 'heatmap', ...S });
chart('chart-heatmap-noseries', 'A heatmap needs a series', ['rendering-chart-dense §2'], rowsOf([['Mon', 1], ['Tue', 2]]), { mark: 'heatmap' });
const XY = [[1, 1], [1.5, 2], [2, 2], [2.5, 3], [3, 3], [3.5, 3], [4, 4], [8, 9], [9, 9], [10, 10]].map(([x, y]) => ({ label: x, value: y }));
chart('chart-density-heatmap', 'A density heatmap of ten points in 4 by 4 bins', ['rendering-chart-dense §3'], XY, { mark: 'densityheatmap', x_type: 'number', bin_count: 4 });
chart('chart-density-heatmap-auto', 'The default is 20 by 20 bins', ['rendering-chart-dense §3'], XY, { mark: 'densityheatmap', x_type: 'number' });
chart('chart-density-heatmap-flat', 'A zero range is unknown', ['rendering-chart-dense §3'], [{ label: 1, value: 2 }, { label: 1, value: 3 }], { mark: 'densityheatmap', x_type: 'number' });
chart('chart-density-heatmap-bins', 'Fewer than 2 bins is an error', ['rendering-chart-dense §3'], XY, { mark: 'densityheatmap', x_type: 'number', bin_count: 1 });
const CAL = ['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02', '2026-03-04', '2026-03-05', '2026-03-08', '2026-03-09'].map((d, i) => ({ label: d, value: [3, 8, 1, 5, 9, 2, 6, 4][i] }));
chart('chart-calendar', 'A calendar over a month boundary', ['rendering-chart-dense §4'], CAL, { mark: 'calendar', x_type: 'date' });
chart('chart-calendar-iso', 'iso adds the week numbers', ['rendering-chart-dense §4'], CAL, { mark: 'calendar', x_type: 'date', iso: true });
chart('chart-calendar-year', 'A calendar over a year boundary', ['rendering-chart-dense §4'], [{ label: '2025-12-29', value: 1 }, { label: '2026-01-04', value: 2 }, { label: '2026-01-05', value: 3 }], { mark: 'calendar', x_type: 'date', iso: true });
chart('chart-calendar-duplicate', 'Two values for one day are an error', ['rendering-chart-dense §4'], [{ label: '2026-03-01', value: 1 }, { label: '2026-03-01T10:00:00Z', value: 2 }], { mark: 'calendar', x_type: 'date' });
const WC = rowsOf([['alpha', 10], ['beta', 6], ['gamma', 4], ['delta', 2], ['epsilon', 1]]);
chart('chart-wordcloud', 'A word cloud of five words', ['rendering-chart-dense §5'], WC, { mark: 'wordcloud' });
chart('chart-wordcloud-one', 'One word', ['rendering-chart-dense §5'], rowsOf([['alpha', 3]]), { mark: 'wordcloud' });
chart('chart-wordcloud-zero', 'A weight of 0 is an error', ['rendering-chart-dense §5'], rowsOf([['alpha', 3], ['beta', 0]]), { mark: 'wordcloud' });
chart('chart-wordcloud-duplicate', 'A repeated word is an error', ['rendering-chart-dense §5'], rowsOf([['alpha', 3], ['alpha', 2]]), { mark: 'wordcloud' });

// 30. Decisions of the chart review, part A: axis titles, zero line, gridlines (2026-12-10).
chart('chart-candle-unit', 'A candlestick title is the unit', ['rendering-chart-bar §6'], OHLC, { mark: 'candlestick', unit: 'USD' });
chart('chart-pareto-thirds', 'Cumulative percentages are rounded in their names', ['rendering-chart-quality §3'], [{ label: 'A', value: 1 }, { label: 'B', value: 1 }, { label: 'C', value: 1 }], { transform: 'pareto' });
chart('chart-waterfall-negative', 'A waterfall below zero has a zero line', ['rendering-chart-quality §4'], [['Start', 10, 'delta'], ['Loss', -30, 'delta'], ['Total', -20, 'total']].map(([label, value, step]) => ({ label, value, step })), W);
chart('chart-line-negative', 'A line below zero has a zero line', ['rendering-chart-common §3'], rowsOf([['Mon', 3], ['Tue', -2], ['Wed', 5]]), { mark: 'line' });

// 31. Decisions of the chart review, part B: bars, pies, gauges, radars (2026-12-10).
chart('chart-bar-error-group', 'An error interval is centred on its own bar in a grouped chart', ['rendering-chart-bar §5'], rowsOf([['Mon', 3, 'A'], ['Mon', 4, 'B'], ['Tue', 6, 'A'], ['Tue', 2, 'B']]).map(r => ({ ...r, err: 1 })), { series: 'metadata.x_record.series', error: { value: 'metadata.x_record.err' } });
chart('chart-donut-one', 'A donut of one slice is a ring', ['rendering-chart-pie §4'], rowsOf([['A', 7]]), { mark: 'donut' });
chart('chart-sunburst-single', 'A sunburst of one group is a full ring', ['rendering-chart-hierarchy §4'], rowsOf([['A.x', 5], ['A.y', 5]]), { mark: 'sunburst' });

// 32. Decisions of the chart review, part C: distributions, hierarchies, links and dense charts (2026-12-10).
chart('chart-violin-one', 'A violin group of one value is drawn as its median', ['rendering-chart-distributions §3'], rowsOf([...grp('A', [4]), ...grp('B', [1, 2, 3, 4, 5])]), { mark: 'violin' });
chart('chart-circlepack-zero', 'A leaf of weight 0 is not drawn in a packing', ['rendering-chart-hierarchy §5'], rowsOf([['A', 5], ['B', 0], ['C', 5]]), { mark: 'circlepack' });
chart('chart-packedbubble-zero', 'A bubble of weight 0 is not drawn', ['rendering-chart-hierarchy §5'], rowsOf([['A', 5], ['B', 0], ['C', 5]]), { mark: 'packedbubble' });
chart('chart-heatmap-many', 'More than 60 columns are an error with a message', ['rendering-chart-dense §2'], rowsOf(Array.from({ length: 61 }, (_, i) => ['c' + i, i, 'S'])), { mark: 'heatmap', ...S });
chart('chart-calendar-century', 'A span over 100 years is an error with a message', ['rendering-chart-dense §4'], [{ label: '1900-01-01', value: 1 }, { label: '2100-01-01', value: 2 }], { mark: 'calendar', x_type: 'date' });
chart('chart-wordcloud-full', 'Words with no room are named in the caption', ['rendering-chart-dense §5'], rowsOf(Array.from({ length: 40 }, (_, i) => ['word' + String(i + 1).padStart(2, '0'), 5])), { mark: 'wordcloud' });

// 33. Gauge bands (owner, 2026-12-10; registered in the codex as projection.options.bands).
chart('chart-gauge-bands', 'A gauge with three bands of its own', ['rendering-chart-pie §6'], rowsOf([['CPU', 62]]), { mark: 'gauge', bands: [{ to: 60, color: 2 }, { to: 90, color: '#f59e0b' }, { to: 100, color: '#dc2626' }] });
chart('chart-gauge-bands-end', 'Bands that do not end at 100 are an error', ['rendering-chart-pie §6'], rowsOf([['CPU', 62]]), { mark: 'gauge', bands: [{ to: 60 }, { to: 90 }] });
chart('chart-gauge-bands-order', 'Bands that do not rise are an error', ['rendering-chart-pie §6'], rowsOf([['CPU', 62]]), { mark: 'gauge', bands: [{ to: 60 }, { to: 40 }, { to: 100 }] });
// Extruded charts (rendering-chart-extruded.md): iso adds depth faces behind the marks; the top faces keep the geometry of the flat chart.
const withDepth = (rows, depths) => rows.map((r, i) => ({ ...r, d: depths[i] }));
const DEPTH = { depth: 'metadata.x_record.d' };
chart('chart-iso-bar', 'Extruded bars: a depth of 18 behind each', ['rendering-chart-extruded §2'], rowsOf([['Mon', 3], ['Tue', 7], ['Wed', 5]]), { iso: true });
chart('chart-iso-bar-depth', 'Extruded bars with a declared depth of 40', ['rendering-chart-extruded §2'], rowsOf([['Mon', 3], ['Tue', 7], ['Wed', 5]]), { iso: true, depth: 40 });
chart('chart-iso-bar-channel', 'The depth of each bar from a field; a depth of 0 draws no wall', ['rendering-chart-extruded §3'], withDepth(rowsOf([['Mon', 3], ['Tue', 7], ['Wed', 5]]), [10, 0, 30]), { iso: true, ...DEPTH });
chart('chart-iso-bar-negative', 'A bar below zero is extruded from its own rectangle', ['rendering-chart-extruded §4'], rowsOf([['Mon', 3], ['Tue', -2], ['Wed', 5]]), { iso: true });
chart('chart-iso-bar-group', 'Two series side by side, each bar with its wall', ['rendering-chart-extruded §4'], rowsOf([['Mon', 3, 'A'], ['Mon', 4, 'B'], ['Tue', 6, 'A'], ['Tue', 2, 'B']]), { series: 'metadata.x_record.series', iso: true });
chart('chart-iso-area', 'An extruded area: a ribbon along the upper edge', ['rendering-chart-extruded §5'], rowsOf([['Mon', 3], ['Tue', 7], ['Wed', 5]]), { mark: 'area', iso: true });
chart('chart-iso-area-stack', 'Two stacked areas, a ribbon for each', ['rendering-chart-extruded §5'], rowsOf([['Mon', 3, 'A'], ['Tue', 6, 'A'], ['Mon', 4, 'B'], ['Tue', 2, 'B']]), { mark: 'area', ...S, arrangement: 'stack', iso: true });
chart('chart-iso-pie', 'An extruded pie: twelve copies of the slices behind it', ['rendering-chart-extruded §6'], ABC, { mark: 'pie', iso: true });
chart('chart-iso-donut', 'An extruded donut keeps its hole', ['rendering-chart-extruded §6'], ABC, { mark: 'donut', iso: true });
chart('chart-iso-treemap', 'An extruded treemap: a wall behind each tile', ['rendering-chart-extruded §4'], HH, { mark: 'treemap', iso: true });
chart('chart-iso-zero', 'A depth of 0 is the flat chart with a caption', ['rendering-chart-extruded §3'], rowsOf([['Mon', 3], ['Tue', 7]]), { iso: true, depth: 0 });
chart('chart-iso-error-depth', 'A depth above 2000 in a field is an error', ['rendering-chart-extruded §3'], withDepth(rowsOf([['Mon', 3], ['Tue', 7]]), [10, 5000]), { iso: true, ...DEPTH });

// 34. Matrices (rendering-matrices): the eight matrix profiles.
const MATRIX_ROLES = { raci: ['analysis.task', 'analysis.role', 'analysis.assignment'], crud: ['analysis.task', 'entity', 'analysis.access'], storymap: ['activity', 'object', 'assoc'] };
const matrix = (slug, title, rules, kind, rowTitles, colTitles, cells, options = {}, extra = {}) => {
    const [rowRole, colRole, relRole] = MATRIX_ROLES[kind] ?? ['record', 'record', 'assoc'];
    const rows = rowTitles.map((t, i) => el('row' + (i + 1), rowRole, t, kind === 'bcg' || kind === 'ansoff' || kind === 'tows' ? { def: { metadata: { x_category: { axis: { bcg: 'growth', ansoff: 'market', tows: 'internal' }[kind], level: options.levels?.[0]?.[i] } } } } : {}));
    const cols = colTitles.map((t, i) => el('col' + (i + 1), colRole, t, kind === 'bcg' || kind === 'ansoff' || kind === 'tows' ? { def: { metadata: { x_category: { axis: { bcg: 'share', ansoff: 'product', tows: 'external' }[kind], level: options.levels?.[1]?.[i] } } } } : {}));
    const relations = cells.map(([ri, ci, metadata, name], i) => rel('cell' + (i + 1), relRole, 'row' + (ri + 1), 'col' + (ci + 1), name ?? '', { def: { metadata } }));
    const { levels, ...rest } = options;
    return add(slug, title, rules, { profile: `matrix.${kind}@1`, elements: [...rows, ...cols, ...(extra._stories ?? [])], relations, view: { projection: { options: { rows: rows.map(r => ({ id: NS + r.id })), columns: cols.map(c => ({ id: NS + c.id })), relation: relRole, ...rest } } } });
};
const code = (c) => ({ x_assignment: { code: c } });
const val = (v) => ({ x_record: { value: v } });
const RW = ['Draft the plan', 'Review the plan', 'Publish the plan'], CL = ['Ada', 'Grace', 'Edsger'];
const RACI_OK = [[0, 0, code('A')], [0, 1, code('R')], [0, 2, code('I')], [1, 0, code('C')], [1, 1, code('A')], [1, 2, code('R')], [2, 0, code('R')], [2, 2, code('A')]];
matrix('matrix-raci', 'A RACI matrix of three activities and three roles', ['rendering-matrices §3'], 'raci', RW, CL, RACI_OK, { value: 'metadata.x_assignment.code' });
matrix('matrix-raci-two-a', 'A row with two A is a warning', ['rendering-matrices §3'], 'raci', RW.slice(0, 2), CL.slice(0, 2), [[0, 0, code('A')], [0, 1, code('A')], [1, 0, code('A')], [1, 1, code('R')]], { value: 'metadata.x_assignment.code' });
matrix('matrix-raci-no-r', 'A row with no R is a warning', ['rendering-matrices §3'], 'raci', RW.slice(0, 2), CL.slice(0, 2), [[0, 0, code('A')], [0, 1, code('C')], [1, 0, code('A')], [1, 1, code('R')]], { value: 'metadata.x_assignment.code' });
matrix('matrix-raci-bad', 'An assignment other than R, A, C or I is an error', ['rendering-matrices §3'], 'raci', RW.slice(0, 2), CL.slice(0, 2), [[0, 0, code('A')], [0, 1, code('X')], [1, 0, code('A')], [1, 1, code('R')]], { value: 'metadata.x_assignment.code' });
matrix('matrix-raci-duplicate', 'Two assignments in one cell are an error', ['rendering-matrices §3'], 'raci', RW.slice(0, 2), CL.slice(0, 2), [[0, 0, code('A')], [0, 0, code('R')], [1, 0, code('A')], [1, 1, code('R')]], { value: 'metadata.x_assignment.code' });
matrix('matrix-raci-join', 'RACI cannot join duplicates', ['rendering-matrices §3'], 'raci', RW.slice(0, 2), CL.slice(0, 2), [[0, 0, code('A')], [0, 1, code('R')], [1, 0, code('A')], [1, 1, code('R')]], { value: 'metadata.x_assignment.code', duplicates: 'join' });
matrix('matrix-crud', 'A CRUD matrix', ['rendering-matrices §4'], 'crud', ['Place order', 'Ship order'], ['Order', 'Customer', 'Stock'], [[0, 0, code('CU')], [0, 1, code('R')], [1, 0, code('RU')], [1, 2, code('UD')]], { value: 'metadata.x_assignment.code' });
matrix('matrix-crud-bad', 'A letter other than C, R, U, D is an error', ['rendering-matrices §4'], 'crud', ['Place order'], ['Order'], [[0, 0, code('CX')]], { value: 'metadata.x_assignment.code' });
matrix('matrix-crud-repeat', 'A repeated letter is an error', ['rendering-matrices §4'], 'crud', ['Place order'], ['Order'], [[0, 0, code('CC')]], { value: 'metadata.x_assignment.code' });
const REL = [[0, 0, val('uses'), 'a'], [0, 1, val(3), 'b'], [1, 1, val('feeds'), 'c']];
matrix('matrix-relations', 'A relationship matrix: values and an empty cell', ['rendering-matrices §5'], 'relations', ['Billing', 'Orders'], ['Ledger', 'Stock'], REL);
matrix('matrix-relations-title', 'A cell without a value shows the title of its relation', ['rendering-matrices §5'], 'relations', ['Billing', 'Orders'], ['Ledger', 'Stock'], [[0, 0, {}, 'posts to'], [1, 1, {}, 'reads']]);
const TWO = [[0, 0, val(2), 'a'], [0, 0, val(5), 'b'], [1, 1, val(4), 'c']];
matrix('matrix-relations-join', 'Two relations in a cell are joined with a slash', ['rendering-matrices §5'], 'relations', ['Billing', 'Orders'], ['Ledger', 'Stock'], TWO, { duplicates: 'join' });
matrix('matrix-relations-first', 'duplicates first keeps the first', ['rendering-matrices §5'], 'relations', ['Billing', 'Orders'], ['Ledger', 'Stock'], TWO, { duplicates: 'first' });
matrix('matrix-relations-last', 'duplicates last keeps the last', ['rendering-matrices §5'], 'relations', ['Billing', 'Orders'], ['Ledger', 'Stock'], TWO, { duplicates: 'last' });
matrix('matrix-relations-sum', 'duplicates sum adds the values', ['rendering-matrices §5'], 'relations', ['Billing', 'Orders'], ['Ledger', 'Stock'], TWO, { duplicates: 'sum' });
matrix('matrix-relations-sum-text', 'duplicates sum of text is an error', ['rendering-matrices §5'], 'relations', ['Billing', 'Orders'], ['Ledger', 'Stock'], [[0, 0, val('x'), 'a'], [0, 0, val('y'), 'b']], { duplicates: 'sum' });
matrix('matrix-relations-error', 'duplicates error (the default) rejects two relations in a cell', ['rendering-matrices §5'], 'relations', ['Billing', 'Orders'], ['Ledger', 'Stock'], TWO, { duplicates: 'error' });
matrix('matrix-relations-long', 'A long row title widens the heading column; a long column title wraps', ['rendering-matrices §2'], 'relations', ['Customer onboarding and identity verification'], ['Quarterly reconciliation of intercompany balances', 'Stock'], [[0, 0, val('x'), 'a']]);
const HEAT = [[0, 0, val(1), 'a'], [0, 1, val(4), 'b'], [1, 0, val(9), 'c']];
matrix('matrix-heatmap', 'A heatmap matrix: numeric ramp, a missing cell and the scale', ['rendering-matrices §6'], 'heatmap', ['North', 'South'], ['Q1', 'Q2'], HEAT, { value: 'value', encoding: { mode: 'numeric' } });
matrix('matrix-heatmap-domain', 'A declared domain fixes the ends of the ramp', ['rendering-matrices §6'], 'heatmap', ['North', 'South'], ['Q1', 'Q2'], HEAT, { value: 'value', encoding: { mode: 'numeric', domain: { min: 0, max: 20 } } });
matrix('matrix-heatmap-diverging', 'The diverging scale', ['rendering-matrices §6'], 'heatmap', ['North', 'South'], ['Q1', 'Q2'], [[0, 0, val(-5), 'a'], [0, 1, val(0), 'b'], [1, 0, val(5), 'c']], { value: 'value', encoding: { mode: 'numeric', scale: 'diverging' } });
matrix('matrix-heatmap-colors', 'Declared colours replace the ramp ends', ['rendering-matrices §6'], 'heatmap', ['North', 'South'], ['Q1', 'Q2'], HEAT, { value: 'value', encoding: { mode: 'numeric', colors: ['#fef3c7', '#b45309'] } });
matrix('matrix-heatmap-categorical', 'A categorical heatmap in the order of its labels', ['rendering-matrices §6'], 'heatmap', ['North', 'South'], ['Q1', 'Q2'], [[0, 0, val('low'), 'a'], [0, 1, val('high'), 'b'], [1, 0, val('mid'), 'c']], { value: 'value', encoding: { mode: 'categorical', labels: ['low', 'mid', 'high'] } });
matrix('matrix-heatmap-categorical-unknown', 'A value outside the declared labels is an error', ['rendering-matrices §6'], 'heatmap', ['North', 'South'], ['Q1', 'Q2'], [[0, 0, val('low'), 'a'], [0, 1, val('other'), 'b']], { value: 'value', encoding: { mode: 'categorical', labels: ['low', 'high'] } });
matrix('matrix-heatmap-threshold', 'A threshold heatmap with three bands from a range', ['rendering-matrices §6'], 'heatmap', ['North', 'South'], ['Q1', 'Q2'], HEAT, { value: 'value', encoding: { mode: 'threshold', range: { min: 3, max: 8 }, labels: ['low', 'mid', 'high'] } });
matrix('matrix-heatmap-boundaries', 'A threshold heatmap with declared boundaries', ['rendering-matrices §6'], 'heatmap', ['North', 'South'], ['Q1', 'Q2'], HEAT, { value: 'value', encoding: { mode: 'threshold', boundaries: [0, 2, 5, 9], labels: ['a', 'b', 'c'] } });
matrix('matrix-heatmap-outside', 'A value outside the declared domain is an error', ['rendering-matrices §6'], 'heatmap', ['North', 'South'], ['Q1', 'Q2'], HEAT, { value: 'value', encoding: { mode: 'numeric', domain: { min: 0, max: 5 } } });
matrix('matrix-heatmap-two', 'Two relations in an encoded cell are an error', ['rendering-matrices §6'], 'heatmap', ['North', 'South'], ['Q1', 'Q2'], TWO, { value: 'value', encoding: { mode: 'numeric' } });
matrix('matrix-heatmap-mode', 'An unknown mode is an error', ['rendering-matrices §6'], 'heatmap', ['North', 'South'], ['Q1', 'Q2'], HEAT, { value: 'value', encoding: { mode: 'sizes' } });
matrix('matrix-bcg', 'A growth and share matrix', ['rendering-matrices §7'], 'bcg', ['High growth', 'Low growth'], ['High share', 'Low share'], [[0, 0, val('Star product'), 'a'], [1, 0, val('Cash cow'), 'b'], [1, 1, val('Dog'), 'c']], { levels: [['high', 'low'], ['high', 'low']] });
matrix('matrix-ansoff', 'A product and market matrix', ['rendering-matrices §7'], 'ansoff', ['Existing markets', 'New markets'], ['Existing products', 'New products'], [[0, 0, val('Penetration'), 'a'], [0, 1, val('Development'), 'b'], [1, 0, val('Market entry'), 'c'], [1, 1, val('Diversification'), 'd']], { levels: [['existing', 'new'], ['existing', 'new']] });
matrix('matrix-tows', 'A TOWS strategy matrix with two notes in a cell', ['rendering-matrices §7'], 'tows', ['Strengths', 'Weaknesses'], ['Opportunities', 'Threats'], [[0, 0, val('Use brand'), 'a'], [0, 0, val('Expand'), 'b'], [1, 1, val('Defend'), 'c']], { levels: [['strength', 'weakness'], ['opportunity', 'threat']] });
matrix('matrix-bcg-three', 'A strategy matrix needs exactly two rows and two columns', ['rendering-matrices §7'], 'bcg', ['High growth', 'Low growth', 'None'], ['High share', 'Low share'], [[0, 0, val('Star'), 'a']], { levels: [['high', 'low', 'none'], ['high', 'low']] });
const story = (id, title, role = 'analysis.task') => el(id, role, title);
const taskRef = (id) => ({ x_story: { task: { id: NS + id } } });
const SM_STORIES = [story('s1', 'Sign up'), story('s2', 'Log in'), story('s3', 'Search'), story('s4', 'Pay')];
matrix('matrix-storymap', 'A story map: releases by backbone activities, two stories in one cell', ['rendering-matrices §8'], 'storymap', ['Release 1', 'Release 2'], ['Join', 'Browse', 'Buy'], [[0, 0, taskRef('s1'), 'a'], [0, 0, taskRef('s2'), 'b'], [0, 1, taskRef('s3'), 'c'], [1, 2, taskRef('s4'), 'd']], { value: 'value' }, { _stories: SM_STORIES });
matrix('matrix-storymap-note', 'A story that is not an analysis.task is an error', ['rendering-matrices §8'], 'storymap', ['Release 1'], ['Join'], [[0, 0, taskRef('s1'), 'a']], { value: 'value' }, { _stories: [story('s1', 'Sign up', 'note')] });
matrix('matrix-storymap-twice', 'A story in two cells is an error', ['rendering-matrices §8'], 'storymap', ['Release 1', 'Release 2'], ['Join'], [[0, 0, taskRef('s1'), 'a'], [1, 0, taskRef('s1'), 'b']], { value: 'value' }, { _stories: [story('s1', 'Sign up')] });
matrix('matrix-no-relation', 'Without a relation role the view is an error', ['rendering-matrices §2'], 'relations', ['Billing'], ['Ledger'], [[0, 0, val('x'), 'a']], { relation: undefined });
matrix('matrix-columns-many', 'More than 40 columns are an error', ['rendering-matrices §2'], 'relations', ['Billing'], Array.from({ length: 41 }, (_, i) => 'C' + (i + 1)), [[0, 0, val('x'), 'a']]);
matrix('matrix-relations-width', 'A declared width spreads the cells', ['rendering-matrices §2'], 'relations', ['Billing', 'Orders'], ['Ledger', 'Stock'], REL, { width: 1200 });
matrix('matrix-heatmap-named', 'A colour that is not #rgb or #rrggbb is an error', ['rendering-matrices §6'], 'heatmap', ['North', 'South'], ['Q1', 'Q2'], HEAT, { value: 'value', encoding: { mode: 'numeric', colors: ['red', 'blue'] } });

// 35. Timelines (rendering-timelines).
const timeline = (slug, title, rules, rows, options = {}, extra = {}) => {
    const { relations, view, hidden = [], profile = 'timeline.basic@1', ...rest } = extra;
    return add(slug, title, rules, { profile, elements: [...rows.map((r, i) => el('t' + (i + 1), 'record', r.label ?? r.name ?? 'Item ' + (i + 1), { def: { metadata: { x_record: r } } })), ...hidden], relations, view: { projection: { options: { records: rows.map((_, i) => ({ id: NS + 't' + (i + 1) })), ...options } }, ...view }, ...rest });
};
const D = (label, start, end) => ({ label, start, ...(end === undefined ? {} : { end }) });
const PLAN = [D('Design', '2026-01-05', '2026-01-16'), D('Build', '2026-01-12', '2026-02-13'), D('Test', '2026-02-02', '2026-02-27')];
timeline('timeline-basic', 'Three intervals on a date axis', ['rendering-timelines §2'], PLAN);
timeline('timeline-single', 'One interval', ['rendering-timelines §2'], [D('Only', '2026-03-02', '2026-03-06')]);
timeline('timeline-milestone', 'A milestone is a diamond; no end is a milestone', ['rendering-timelines §3'], [D('Kick-off', '2026-04-01', '2026-04-01'), D('Build', '2026-04-01', '2026-04-20'), D('Launch', '2026-04-20')]);
timeline('timeline-order-error', 'An end before the start is an error', ['rendering-timelines §1'], [D('Backwards', '2026-05-10', '2026-05-01')]);
timeline('timeline-date-error', 'A date that is not ISO is an error', ['rendering-timelines §1'], [D('Soon', 'next week', '2026-05-01')]);
timeline('timeline-calendar-error', 'An unknown calendar is an error', ['rendering-timelines §1'], PLAN, { calendar: 'lunar' });
timeline('timeline-zone-error', 'An unknown time zone is an error', ['rendering-timelines §1'], PLAN, { timezone: 'Mars/Olympus' });
timeline('timeline-hours', 'Within one day the axis shows the hours', ['rendering-timelines §4'], [D('Stand-up', '2026-06-01T09:00:00Z', '2026-06-01T09:30:00Z'), D('Review', '2026-06-01T10:00:00Z', '2026-06-01T12:00:00Z'), D('Demo', '2026-06-01T15:00:00Z', '2026-06-01T16:00:00Z')]);
timeline('timeline-newyork', 'Timestamps are shown in the chosen zone', ['rendering-timelines §4'], [D('Stand-up', '2026-06-01T13:00:00Z', '2026-06-01T13:30:00Z'), D('Review', '2026-06-01T14:00:00Z', '2026-06-01T16:00:00Z')], { timezone: 'America/New_York' });
timeline('timeline-zone-dates', 'Dates in a zone: the start of the day in that zone', ['rendering-timelines §4'], [D('Migration', '2026-03-07', '2026-03-09'), D('Freeze', '2026-03-08', '2026-03-10')], { timezone: 'America/New_York' });
timeline('timeline-fiscal', 'A fiscal calendar writes the fiscal year and quarter', ['rendering-timelines §6'], PLAN, { calendar: 'fiscal', fiscal_year_start: 7 });
timeline('timeline-fiscal-view', 'A fiscal year starting in January', ['rendering-timelines §6'], [D('Plan', '2026-01-05', '2026-03-31'), D('Run', '2026-04-01', '2026-11-30')], { calendar: 'fiscal' });
timeline('timeline-business', 'A business calendar counts only working days', ['rendering-timelines §7'], [D('Review', '2026-01-05', '2026-01-09'), D('Wait', '2026-01-09', '2026-01-19'), D('Ship', '2026-01-19', '2026-01-23')], { calendar: 'business' });
timeline('timeline-business-holiday', 'Holidays are not working days', ['rendering-timelines §7'], [D('Review', '2026-01-05', '2026-01-09'), D('Wait', '2026-01-09', '2026-01-19'), D('Ship', '2026-01-19', '2026-01-23')], { calendar: 'business' }, { view: { calendar: { holidays: ['2026-01-12', '2026-01-13'] } } });
timeline('timeline-business-days', 'The working weekdays can be chosen', ['rendering-timelines §7'], [D('Shift', '2026-01-05', '2026-01-12')], { calendar: 'business' }, { view: { calendar: { weekdays: [1, 2, 3] } } });
timeline('timeline-label-long', 'A long label wraps in the label column', ['rendering-timelines §5'], [D('Quarterly reconciliation of intercompany balances across all regions', '2026-01-05', '2026-01-23'), D('Close', '2026-01-26', '2026-01-30')]);
timeline('timeline-label-capped', 'The label column is never wider than 300', ['rendering-timelines §5'], [D('A'.repeat(1) + ' very long label that goes on and on and on and on and on and on and on and on', '2026-01-05', '2026-01-23'), D('Close', '2026-01-26', '2026-01-30')]);
timeline('timeline-many', 'More than seven intervals reuse the colours', ['rendering-timelines §5'], Array.from({ length: 9 }, (_, i) => D('Step ' + (i + 1), `2026-02-${String(i * 3 + 1).padStart(2, '0')}`, `2026-02-${String(i * 3 + 4).padStart(2, '0')}`)));
timeline('timeline-width', 'A declared width spreads the axis', ['rendering-timelines §5'], PLAN, { width: 1200 });
timeline('timeline-narrow', 'The axis is never narrower than 360', ['rendering-timelines §5'], [D('A very long label that goes on and on and on and on and on and on and on and on', '2026-01-05', '2026-01-23'), D('Close', '2026-01-26', '2026-01-30')], { width: 500 });
timeline('timeline-years', 'Several years: ticks are whole days apart', ['rendering-timelines §4'], [D('Phase 1', '2024-01-01', '2025-06-30'), D('Phase 2', '2025-07-01', '2027-12-31')]);
timeline('timeline-keys', 'The fields can be named', ['rendering-timelines §2'], [{ name: 'Build', from: '2026-01-05', to: '2026-01-20' }, { name: 'Test', from: '2026-01-15', to: '2026-01-30' }], { start: 'from', end: 'to', label: 'name' });
timeline('timeline-order', 'Records can be ordered', ['rendering-timelines §2'], PLAN, { order: [{ key: 'start', direction: 'desc' }] });
timeline('timeline-filter', 'Records can be filtered', ['rendering-timelines §2'], [{ ...PLAN[0], team: 'a' }, { ...PLAN[1], team: 'b' }, { ...PLAN[2], team: 'a' }], { filter: [{ key: 'team', op: 'eq', value: 'a' }] });
timeline('timeline-dependency', 'A dependency joins the end of one interval to the start of another', ['rendering-timelines §8'], PLAN, { dependencies: [{ id: NS + 'd1' }, { id: NS + 'd2' }] }, { relations: [rel('d1', 'depends', 't1', 't2', 'Design before build'), rel('d2', 'depends', 't2', 't3', 'Build before test')] });
timeline('timeline-dependency-outside', 'A dependency whose end is not drawn is an error', ['rendering-timelines §8'], PLAN.slice(0, 2), { dependencies: [{ id: NS + 'd1' }] }, { relations: [rel('d1', 'depends', 't2', 't3', 'Build before test')], hidden: [el('t3', 'record', 'Test', { def: { metadata: { x_record: PLAN[2] } } })] });

// 36. Maps (rendering-maps).
const GEO_ID = 'geography';
const geo = (slug, title, rules, profile, geography, options = {}, rows = [], extra = {}) => add(slug, title, rules, { profile, elements: [el(GEO_ID, 'record', 'Geography', { plain: true, hidden: true, def: { metadata: { x_record: { geography } } } }), ...rows.map((r, i) => el('r' + (i + 1), 'record', String(r.region ?? r.name ?? 'Record ' + (i + 1)), { def: { metadata: { x_record: r } } }))], view: { projection: { options: { geography: GEO_ID, ...(rows.length ? { records: rows.map((_, i) => ({ id: NS + 'r' + (i + 1) })) } : {}), ...options } } }, ...extra });
const feat = (id, geometry, properties = {}) => ({ type: 'Feature', ...(id === undefined ? {} : { id }), properties, geometry });
const FC = (...features) => ({ type: 'FeatureCollection', features });
const poly = (ring, ...holes) => ({ type: 'Polygon', coordinates: [ring, ...holes] });
const sq = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
const LAND = FC(feat('A', poly(sq(-20, 10, 30, 25))), feat('B', poly(sq(20, -20, 40, 30))), feat('C', poly([[-60, -40], [-30, -40], [-45, -10], [-60, -40]])));
geo('geo-outline', 'Outlines in the default Mercator projection', ['rendering-maps §3'], 'geo.outline@1', LAND);
for (const m of ['equirectangular', 'albers', 'orthographic', 'equalEarth']) geo('geo-projection-' + m.toLowerCase(), 'Outlines in the ' + m + ' projection', ['rendering-maps §2'], 'geo.outline@1', LAND, { method: m });
geo('geo-graticule', 'A graticule under the outlines', ['rendering-maps §3'], 'geo.outline@1', LAND, { method: 'equirectangular', graticule: true });
geo('geo-graticule-ortho', 'A graticule on the globe stops at the horizon', ['rendering-maps §3'], 'geo.outline@1', LAND, { method: 'orthographic', graticule: true });
geo('geo-hole', 'A polygon with a hole is drawn with the even-odd rule', ['rendering-maps §3'], 'geo.outline@1', FC(feat('Ring', poly(sq(0, 0, 40), sq(10, 10, 20)))));
geo('geo-multi', 'Several polygons, a line and points', ['rendering-maps §3'], 'geo.outline@1', FC(feat('Islands', { type: 'MultiPolygon', coordinates: [[sq(0, 0, 10)], [sq(20, 5, 10)]] }), feat('Road', { type: 'LineString', coordinates: [[-10, -10], [0, -5], [15, -12]] }), feat('Towns', { type: 'MultiPoint', coordinates: [[-5, 5], [5, 20]] })));
geo('geo-antimeridian', 'A polygon across the antimeridian is split', ['rendering-maps §4'], 'geo.outline@1', FC(feat('Pacific', poly([[170, -10], [-170, -10], [-170, 10], [170, 10], [170, -10]]))), { method: 'equirectangular' });
geo('geo-line-antimeridian', 'A line across the antimeridian is split', ['rendering-maps §4'], 'geo.outline@1', FC(feat('Flight', { type: 'LineString', coordinates: [[170, 20], [-170, 30]] })), { method: 'equirectangular' });
geo('geo-hidden', 'On the globe, the far side is not drawn', ['rendering-maps §4'], 'geo.outline@1', FC(feat('Near', poly(sq(-20, -10, 30, 20))), feat('Far', poly(sq(150, -10, 20, 20)))), { method: 'orthographic' });
geo('geo-invisible', 'Nothing visible in the projection is an error', ['rendering-maps §4'], 'geo.outline@1', FC(feat('Far', poly(sq(150, -10, 20, 20)))), { method: 'orthographic' });
geo('geo-cartesian', 'Cartesian: plain x and y, y up', ['rendering-maps §2'], 'geo.outline@1', FC(feat('Plan', poly([[0, 0], [400, 0], [400, 250], [0, 250], [0, 0]])), feat('Door', { type: 'Point', coordinates: [200, 0] })), { method: 'cartesian' });
geo('geo-cartesian-large', 'Cartesian values outside longitude and latitude', ['rendering-maps §2'], 'geo.outline@1', FC(feat('Hall', poly([[0, 0], [5000, 0], [5000, 2000], [0, 2000], [0, 0]]))), { method: 'cartesian' });
geo('geo-collection', 'A geometry collection and a feature named by its properties', ['rendering-maps §5'], 'geo.outline@1', { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { name: 'Pair' }, geometry: { type: 'GeometryCollection', geometries: [poly(sq(0, 0, 10)), { type: 'Point', coordinates: [30, 5] }] } }] });
const DATA = [{ region: 'A', value: 10 }, { region: 'B', value: 30 }, { region: 'C', value: 20 }];
geo('geo-choropleth', 'A choropleth: the colour follows the value', ['rendering-maps §6'], 'geo.choropleth@1', LAND, { value: 'value' }, DATA);
geo('geo-choropleth-unit', 'A unit follows the legend', ['rendering-maps §6'], 'geo.choropleth@1', LAND, { value: 'value', unit: 'people per km²' }, DATA);
geo('geo-choropleth-keys', 'The key and value fields can be named', ['rendering-maps §6'], 'geo.choropleth@1', LAND, { x: 'code', y: 'score' }, [{ code: 'A', score: 1 }, { code: 'B', score: 4 }, { code: 'C', score: 2 }]);
geo('geo-choropleth-gaps', 'A feature without a record is neutral; a record without a feature is reported', ['rendering-maps §6'], 'geo.choropleth@1', LAND, { value: 'value' }, [{ region: 'A', value: 10 }, { region: 'B', value: 30 }, { region: 'Z', value: 5 }]);
geo('geo-choropleth-one', 'One value gives a one-colour scale', ['rendering-maps §6'], 'geo.choropleth@1', LAND, { value: 'value' }, [{ region: 'A', value: 10 }]);
geo('geo-choropleth-duplicate', 'Two records for a feature are an error', ['rendering-maps §6'], 'geo.choropleth@1', LAND, { value: 'value' }, [{ region: 'A', value: 10 }, { region: 'A', value: 12 }]);
geo('geo-choropleth-text', 'A value that is not a number is an error', ['rendering-maps §6'], 'geo.choropleth@1', LAND, { value: 'value' }, [{ region: 'A', value: 'high' }]);
const CITIES = [{ name: 'North', longitude: -10, latitude: 25, size: 400 }, { name: 'East', longitude: 40, latitude: -5, size: 100 }, { name: 'South', longitude: -45, latitude: -30, size: 25 }];
geo('geo-symbols', 'Symbols mark coordinates', ['rendering-maps §7'], 'geo.symbols@1', LAND, {}, CITIES);
geo('geo-symbols-size', 'Symbol area follows a size field, with a scale', ['rendering-maps §7'], 'geo.symbols@1', LAND, { size: 'size' }, CITIES);
geo('geo-symbols-cartesian', 'Cartesian symbols', ['rendering-maps §7'], 'geo.symbols@1', FC(feat('Plan', poly([[0, 0], [400, 0], [400, 250], [0, 250], [0, 0]]))), { method: 'cartesian', size: 'size' }, [{ x: 100, y: 50, size: 4 }, { x: 300, y: 200, size: 16 }]);
geo('geo-symbols-hidden', 'A symbol on the far side of the globe is not drawn', ['rendering-maps §7'], 'geo.symbols@1', LAND, { method: 'orthographic' }, [{ longitude: 0, latitude: 0 }, { longitude: 170, latitude: 0 }]);
geo('geo-symbols-range', 'A longitude outside the range is an error for that symbol', ['rendering-maps §7'], 'geo.symbols@1', LAND, {}, [{ longitude: 200, latitude: 0 }, { longitude: 10, latitude: 20 }]);
geo('geo-symbols-negative', 'A negative size is an error for that symbol', ['rendering-maps §7'], 'geo.symbols@1', LAND, { size: 'size' }, [{ longitude: 0, latitude: 0, size: -4 }, { longitude: 10, latitude: 20, size: 4 }]);
geo('geo-missing', 'A geography that is not supplied is an error', ['rendering-maps §1'], 'geo.outline@1', undefined);
geo('geo-badjson', 'A geography that is not valid JSON is an error', ['rendering-maps §5'], 'geo.outline@1', '{not json');
geo('geo-range', 'A longitude outside -180 to 180 is an error', ['rendering-maps §5'], 'geo.outline@1', FC(feat('Off', { type: 'Point', coordinates: [500, 0] })));
geo('geo-open-ring', 'A ring that is not closed is an error', ['rendering-maps §5'], 'geo.outline@1', FC(feat('Open', poly([[0, 0], [10, 0], [10, 10], [0, 10]]))));
geo('geo-short-line', 'A line of one coordinate is an error', ['rendering-maps §5'], 'geo.outline@1', FC(feat('Short', { type: 'LineString', coordinates: [[0, 0]] })));
geo('geo-geometry-error', 'An unsupported geometry is an error', ['rendering-maps §5'], 'geo.outline@1', FC(feat('Odd', { type: 'Circle', coordinates: [0, 0] })));

// 37. Panels and canvases (rendering-panels).
// A panel is an element whose x_record gives its id, its place in the grid and its items; an item is an element with a content text.
const panels = (slug, title, rules, profile, list, options = {}, extra = {}) => {
    const { child, more = [], ...rest } = extra, elements = [], inclusion = [], seen = new Set();
    list.forEach((p, i) => {
        const items = (p.items ?? []).map((it, j) => { const o = typeof it === 'string' ? { title: it } : it; return { ...o, id: o.shared ? 's_' + o.shared : 'c' + (i + 1) + '_' + (j + 1) }; });
        const record = { ...(p.key !== undefined ? { id: p.key } : {}), ...Object.fromEntries(['row', 'column', 'rowspan', 'colspan'].filter(k => p[k] !== undefined).map(k => [k, p[k]])), ...(items.length ? { items: items.map(it => ({ id: NS + it.id })) } : {}) };
        elements.push(el('p' + (i + 1), 'note', p.title, { def: { metadata: { x_record: record } } }));
        for (const it of items) if (!seen.has(it.id)) { seen.add(it.id); elements.push(el(it.id, 'note', it.title, { def: { ...(it.text !== undefined ? { content: { text: it.text } } : {}), ...(it.record || it.sets ? { metadata: { ...(it.record ? { x_record: it.record } : {}), ...(it.sets ? { x_sets: it.sets } : {}) } } : {}) } })); }
        inclusion.push({ target: { id: p.view ? 'child' : NS + 'p' + (i + 1) }, kind: p.view ? 'view' : 'text', title: p.heading ?? p.title, ...(p.condition !== undefined ? { condition: p.condition } : {}), ...(p.layout ? { layout: p.layout } : {}) });
    });
    return add(slug, title, rules, { profile, elements: [...elements, ...more], child, view: { projection: { options: { ...(list.length ? { panels: inclusion } : {}), ...options } } }, ...rest });
};
const G = [{ key: 'goals', title: 'Goals', row: 0, column: 0, items: [{ title: 'Ship the beta', text: 'By the end of the quarter, with the two pilot customers.' }, { title: 'Cut costs', text: 'Ten percent.' }] }, { key: 'risks', title: 'Risks', row: 0, column: 1, items: [{ title: 'Staffing', text: 'One engineer is leaving in March.' }] }, { key: 'plan', title: 'Plan', row: 1, column: 0, colspan: 2, items: [{ title: 'Phase 1' }, { title: 'Phase 2', text: 'Starts after the review.' }] }];
panels('panels-basic', 'Three panels on a grid of two columns', ['rendering-panels §2'], 'panels.basic@1', G, { columns: 2 });
panels('panels-one-column', 'One column', ['rendering-panels §2'], 'panels.basic@1', G.slice(0, 2).map((p, i) => ({ ...p, row: i, column: 0 })));
panels('panels-rowspan', 'A panel spans two rows', ['rendering-panels §2'], 'panels.basic@1', [{ key: 'tall', title: 'Tall', row: 0, column: 0, rowspan: 2, items: [{ title: 'Notes', text: 'Several lines of text that make this panel taller than its neighbours would need.' }] }, { key: 'a', title: 'Top', row: 0, column: 1, items: ['One'] }, { key: 'b', title: 'Bottom', row: 1, column: 1, items: ['Two'] }], { columns: 2 });
panels('panels-placed', 'Panels without a place are put in order', ['rendering-panels §2'], 'panels.basic@1', [{ title: 'First', items: ['a'] }, { title: 'Second', items: ['b'] }, { title: 'Third', items: ['c'] }], { columns: 2 });
panels('panels-long', 'A long title and a long text make the panel taller', ['rendering-panels §3'], 'panels.basic@1', [{ key: 'long', title: 'A heading that is long enough to need more than one line in a panel', items: [{ title: 'Item', text: 'A body text that runs on and on, with many words, so that it wraps over several lines inside the panel and the row has to grow to hold all of it.' }] }, { key: 'short', title: 'Short', items: ['x'] }], { columns: 2 });
panels('panels-width', 'A declared width and height are minimums', ['rendering-panels §3'], 'panels.basic@1', G, { columns: 2, width: 1400, height: 800 });
panels('panels-columns', 'Four narrow columns', ['rendering-panels §2'], 'panels.basic@1', [{ title: 'One', items: ['a'] }, { title: 'Two', items: ['b'] }, { title: 'Three', items: ['c'] }, { title: 'Four', items: ['d'] }], { columns: 4 });
panels('panels-condition', 'A panel whose condition is false is left out', ['rendering-panels §2'], 'panels.basic@1', [{ title: 'Shown', condition: true, items: ['a'] }, { title: 'Hidden', condition: false, items: ['b'] }, { title: 'Also shown', items: ['c'] }], { columns: 2 });
panels('panels-overlap', 'Two panels in one cell are an error', ['rendering-panels §2'], 'panels.basic@1', [{ key: 'a', title: 'A', row: 0, column: 0, items: ['a'] }, { key: 'b', title: 'B', row: 0, column: 0, items: ['b'] }], { columns: 2 });
panels('panels-outside', 'A panel beyond the last column is an error', ['rendering-panels §2'], 'panels.basic@1', [{ key: 'a', title: 'A', row: 0, column: 1, colspan: 2, items: ['a'] }], { columns: 2 });
for (const [id, profile] of [['bmc', 'canvas.bmc@1'], ['lean', 'canvas.lean@1'], ['pest', 'canvas.pest@1'], ['pestle', 'canvas.pestle@1'], ['empathy', 'canvas.empathy@1'], ['scorecard', 'canvas.scorecard@1']]) panels('canvas-' + id, 'The ' + id + ' canvas: its blocks without content', ['rendering-panels §4'], profile, []);
const BMC = [['kp', 'Key partners'], ['ka', 'Key activities'], ['kr', 'Key resources'], ['vp', 'Value proposition'], ['cr', 'Customer relationships'], ['ch', 'Channels'], ['cs', 'Customer segments'], ['cost', 'Cost structure'], ['rev', 'Revenue streams']];
panels('canvas-bmc-filled', 'A business model canvas with content and a renamed block', ['rendering-panels §4'], 'canvas.bmc@1', BMC.map(([key, title], i) => ({ key, title, heading: key === 'vp' ? 'WHY US' : title, items: i % 3 === 0 ? [{ title: 'Note ' + (i + 1), text: 'Something to remember here.' }] : [] })));
panels('canvas-missing', 'A canvas without all its blocks is an error', ['rendering-panels §4'], 'canvas.lean@1', [{ key: 'problem', title: 'Problem', items: ['a'] }, { key: 'solution', title: 'Solution', items: ['b'] }]);
panels('canvas-scorecard-filled', 'A scorecard with a note in each perspective', ['rendering-panels §4'], 'canvas.scorecard@1', ['financial', 'customer', 'internal', 'learning'].map(key => ({ key, title: key[0].toUpperCase() + key.slice(1), items: [{ title: 'Goal', text: 'A measure and a target.' }] })));
const TIERS = [['top', 'Vision'], ['mid', 'Strategy'], ['low', 'Tactics']];
panels('pyramid-three', 'A pyramid of three bands, with notes beside them', ['rendering-panels §5'], 'panels.pyramid@1', TIERS.map(([key, title], i) => ({ key, title, row: i, column: 0, items: [{ title: 'Note ' + (i + 1), text: 'Text for the ' + title.toLowerCase() + '.' }] })), { columns: 1 });
panels('pyramid-five', 'A pyramid of five bands', ['rendering-panels §5'], 'panels.pyramid@1', ['One', 'Two', 'Three', 'Four', 'Five'].map((title, i) => ({ key: 'b' + i, title, row: i, column: 0, items: i % 2 ? [] : [title] })), { columns: 1 });
panels('pyramid-two', 'A pyramid needs three to five bands', ['rendering-panels §5'], 'panels.pyramid@1', TIERS.slice(0, 2).map(([key, title], i) => ({ key, title, row: i, column: 0 })), { columns: 1 });
panels('pyramid-gap', 'Bands must follow one another', ['rendering-panels §5'], 'panels.pyramid@1', TIERS.map(([key, title], i) => ({ key, title, row: i === 2 ? 3 : i, column: 0 })), { columns: 1 });
const grace = { shared: 'grace', title: 'Grace', sets: ['a', 'b'] };
const SETS2 = [{ key: 'a', title: 'Designers', items: [{ shared: 'ada', title: 'Ada', sets: ['a'] }, grace] }, { key: 'b', title: 'Engineers', items: [grace, { shared: 'edsger', title: 'Edsger', sets: ['b'] }] }];
panels('venn-two', 'A Venn diagram of two sets', ['rendering-panels §6'], 'panels.venn@1', SETS2.map((p, i) => ({ ...p, row: 0, column: i })), { columns: 2 });
const vX = { shared: 'x', title: 'X', sets: ['a'] }, vXY = { shared: 'xy', title: 'XY', sets: ['a', 'b'] }, vXYZ = { shared: 'xyz', title: 'XYZ', sets: ['a', 'b', 'c'] }, vYZ = { shared: 'yz', title: 'YZ', sets: ['b', 'c'] }, vZ = { shared: 'z', title: 'Z', sets: ['c'] };
panels('venn-three', 'A Venn diagram of three sets', ['rendering-panels §6'], 'panels.venn@1', [{ key: 'a', title: 'Fast', items: [vX, vXY, vXYZ] }, { key: 'b', title: 'Cheap', items: [vXY, vXYZ, vYZ] }, { key: 'c', title: 'Good', items: [vXYZ, vYZ, vZ] }].map((p, i) => ({ ...p, row: 0, column: i })), { columns: 3 });
panels('venn-one', 'A Venn diagram needs two or three sets', ['rendering-panels §6'], 'panels.venn@1', [SETS2[0]].map(p => ({ ...p, row: 0, column: 0 })), { columns: 1 });
panels('venn-unknown', 'A member of a set that does not exist is an error', ['rendering-panels §6'], 'panels.venn@1', [{ key: 'a', title: 'Designers', row: 0, column: 0, items: [{ title: 'Ada', sets: ['a', 'z'] }] }, { key: 'b', title: 'Engineers', row: 0, column: 1, items: [{ title: 'Edsger', sets: ['b'] }] }], { columns: 2 });
const PH = ['order', 'ship', 'receive'];
const JOURNEY = [...PH.flatMap((slug, c) => ['phase', 'actions', 'touchpoints', 'opportunities'].map((prefix, r) => ({ key: prefix + '-' + slug, title: prefix === 'phase' ? slug[0].toUpperCase() + slug.slice(1) : prefix[0].toUpperCase() + prefix.slice(1) + ' / ' + slug, row: r, column: c, items: prefix === 'phase' ? [] : [{ title: prefix + ' ' + slug, text: 'A note.' }] }))), { key: 'emotions', title: 'Emotions', row: 4, column: 0, colspan: 3, items: PH.map((slug, i) => ({ title: 'Mood ' + slug, record: { phase: slug, value: [4, 2, 5][i] } })) }];
panels('journey-basic', 'A journey map with three phases and an emotion curve', ['rendering-panels §7'], 'panels.journey@1', JOURNEY, { columns: 3 });
panels('journey-bad', 'An emotion that is not 1 to 5 is an error', ['rendering-panels §7'], 'panels.journey@1', JOURNEY.map(p => p.key === 'emotions' ? { ...p, items: p.items.map((it, i) => i === 1 ? { ...it, record: { phase: 'ship', value: 9 } } : it) } : p), { columns: 3 });
const COMPOSED_ROWS = [{ label: 'Mon', value: 3 }, { label: 'Tue', value: 7 }, { label: 'Wed', value: 5 }];
panels('panels-composed', 'A panel that holds another view', ['rendering-panels §8'], 'panels.composed@1', [{ key: 'chart', title: 'Orders', view: true, row: 0, column: 0 }, { key: 'note', title: 'Notes', row: 0, column: 1, items: [{ title: 'Reading', text: 'Tuesday is the peak.' }] }], { columns: 2 }, { child: { profile: 'chart.basic@1', title: 'Orders', projection: { options: { records: COMPOSED_ROWS.map((_, i) => ({ id: NS + 'q' + (i + 1) })), mark: 'bar', x: 'metadata.x_record.label', y: 'metadata.x_record.value' } } }, more: COMPOSED_ROWS.map((r, i) => el('q' + (i + 1), 'record', r.label, { def: { metadata: { x_record: r } } })) });

// 38. The grid settings of panels and canvases (rendering-grid).
const grid = (slug, title, rules, settings, list = G, options = { columns: 2 }) => panels(slug, title, rules, 'panels.basic@1', list, { ...options, grid: settings });
const LONG = [{ key: 'goals', title: 'Goals', row: 0, column: 0, items: [{ title: 'Ship the beta', text: 'By the end of the quarter, with the two pilot customers and the new billing screen, before the holidays begin.' }] }, { key: 'risks', title: 'Risks', row: 0, column: 1, items: [{ title: 'Staffing', text: 'One engineer is leaving in March and the replacement has not been found.' }] }, { key: 'plan', title: 'Plan', row: 1, column: 0, colspan: 2, items: [{ title: 'Phase', text: 'Short.' }] }];
grid('grid-fixed', 'Fixed column widths', ['rendering-grid §3'], { column_width: 200 });
grid('grid-fill', 'Fill columns share the width by weight', ['rendering-grid §3'], { width: 'fill', columns: [{ index: 0, width: { mode: 'fill', weight: 2 } }, { index: 1, width: 'fill' }] });
grid('grid-max', 'An auto column is at most its maximum, then it wraps', ['rendering-grid §3'], { column_width: { mode: 'auto', max: 150 } }, LONG);
grid('grid-min', 'An auto column is at least its minimum', ['rendering-grid §3'], { column_width: { mode: 'auto', min: 300 } });
grid('grid-shrink', 'A grid wider than its width shrinks its auto columns down to the longest word', ['rendering-grid §3'], { width: 500 }, LONG);
grid('grid-max-width', 'The grid is never wider than max_width', ['rendering-grid §3'], { max_width: 420 }, LONG);
grid('grid-no-wrap', 'Without wrapping a long line ends with an ellipsis', ['rendering-grid §4'], { wrap: false, column_width: 170 }, LONG);
grid('grid-clip', 'Without wrapping a long line can be clipped instead', ['rendering-grid §4'], { wrap: false, overflow: 'clip', column_width: 170 }, LONG);
grid('grid-max-lines', 'At most so many lines, the last ending with an ellipsis', ['rendering-grid §4'], { column_width: 190, max_lines: 2 }, LONG);
grid('grid-rows-fixed', 'Fixed row heights and a row of its own', ['rendering-grid §5'], { row_height: 120, rows: [{ index: 1, height: 90 }] });
grid('grid-rows-limits', 'An auto row between a minimum and a maximum', ['rendering-grid §5'], { row_height: { mode: 'auto', min: 100, max: 150 } }, LONG);
grid('grid-padding-gap', 'Padding and gaps', ['rendering-grid §2'], { padding: 6, gap: { x: 10, y: 40 } });
grid('grid-padding-sides', 'Padding on each side: more at the left and the bottom', ['rendering-grid §5'], { padding: { left: 30, right: 6, top: 4, bottom: 20 } });
grid('grid-border-dashed', 'A dashed outline and a dotted rule under the heading', ['rendering-grid §5'], { borders: { style: 'dashed', color: '#1e3a8a', width: 2 }, header: { border: { style: 'dotted', color: '#1e3a8a', width: 2 } } });
grid('grid-border-dash', 'A dash of two lengths replaces the dash of the style', ['rendering-grid §5'], { borders: { dash: [2, 6], color: '#334155', width: 2 } });
grid('grid-border-none', 'No outline and no rule', ['rendering-grid §5'], { borders: { style: 'none' }, header: { border: { style: 'none' } } });
grid('grid-error-dash', 'A dash of no length is an error', ['rendering-grid §5'], { borders: { dash: [0, 0] } });
grid('grid-header', 'A styled header', ['rendering-grid §6'], { header: { font: { size: 18, weight: 400, color: '#ffffff' }, background: '#1e3a8a', height: 40, align: 'center', valign: 'middle', border: { color: '#1e3a8a', width: 3 } } });
grid('grid-font', 'The font of the items', ['rendering-grid §6'], { font: { size: 14, color: '#334155' } });
grid('grid-align', 'Alignment of the items: left, centre, right, justified; top, middle, bottom', ['rendering-grid §7'], { row_height: 200, cells: [{ id: 'goals', align: 'center', valign: 'middle' }, { id: 'risks', align: 'right', valign: 'bottom' }, { id: 'plan', align: 'justify' }] }, LONG);
grid('grid-align-columns', 'Alignment set for a column', ['rendering-grid §7'], { columns: [{ index: 1, align: 'right', valign: 'middle', background: '#f1f5f9' }], row_height: 140 });
grid('grid-stripes', 'Odd and even rows', ['rendering-grid §6'], { stripes: { odd: '#f8fafc', even: '#e2e8f0' } }, [{ key: 'a', title: 'First', row: 0, column: 0, items: ['one'] }, { key: 'b', title: 'Second', row: 1, column: 0, items: ['two'] }, { key: 'c', title: 'Third', row: 2, column: 0, items: ['three'] }], { columns: 1 });
grid('grid-borders', 'The border of the panels', ['rendering-grid §6'], { borders: { color: '#b91c1c', width: 3 } });
grid('grid-overrides', 'A column, a row and a cell have the last word', ['rendering-grid §8'], { stripes: { odd: '#f8fafc', even: '#e2e8f0' }, columns: [{ index: 0, width: 140, background: '#fef9c3' }], rows: [{ index: 1, background: '#dcfce7' }], cells: [{ id: 'risks', background: '#fee2e2', color: '#7f1d1d' }] });
grid('grid-span', 'A panel across two columns can widen both', ['rendering-grid §3'], {}, [{ key: 'a', title: 'A short heading', row: 0, column: 0, items: ['x'] }, { key: 'b', title: 'Short', row: 0, column: 1, items: ['y'] }, { key: 'c', title: 'A heading across two columns that is much longer than the two above it', row: 1, column: 0, colspan: 2, items: ['z'] }]);
grid('grid-error-size', 'A minimum above the maximum is an error', ['rendering-grid §3'], { column_width: { mode: 'auto', min: 400, max: 100 } });
grid('grid-error-column', 'A column index beyond the grid is an error', ['rendering-grid §8'], { columns: [{ index: 5, width: 100 }] });
grid('grid-error-cell', 'A cell that names no panel is an error', ['rendering-grid §8'], { cells: [{ id: 'nowhere', background: '#fee2e2' }] });
panels('canvas-porter5', 'The five forces canvas: its blocks without content', ['rendering-panels §4'], 'canvas.porter5@1', []);

// 39. Tables and matrices on the grid (rendering-grid, sections 10 and 11).
const gridTable = (slug, title, rules, columns, rows, grid = {}, extra = {}) => add(slug, title, rules, { profile: 'table.records@1', elements: [el('d1', 'dataset', 'Data', { def: { data: { columns, rows } } })], view: { projection: { options: { records: [{ id: NS + 'd1' }], ...(Object.keys(grid).length ? { grid } : {}), ...extra } } } });
const TC = [{ id: 'id', label: 'Id' }, { id: 'name', label: 'Name' }, { id: 'note', label: 'Note' }];
const TR = [['1', 'Ada', 'Wrote the first program'], ['2', 'Grace', 'Built the first compiler'], ['3', 'Edsger', 'Shortest paths'], ['4', 'Barbara', 'Liskov substitution']];
gridTable('gridtable-basic', 'A record table is as wide as its text', ['rendering-grid §10'], TC, TR);
gridTable('gridtable-header', 'A styled header', ['rendering-grid §10'], TC, TR, { header: { font: { size: 16, weight: 700, color: '#ffffff' }, background: '#1e3a8a', align: 'center', valign: 'middle', height: 36 } });
gridTable('gridtable-stripes', 'Odd and even rows', ['rendering-grid §10'], TC, TR, { stripes: { odd: '#ffffff', even: '#e0f2fe' }, borders: { color: '#94a3b8', width: 1 } });
gridTable('gridtable-border-dashed', 'A dashed outline of the cells', ['rendering-grid §10'], TC, TR, { borders: { style: 'dashed', color: '#475569', width: 1 }, padding: { left: 16, right: 4, top: 8, bottom: 2 } });
gridTable('gridtable-wrap', 'A long cell wraps at the maximum width', ['rendering-grid §10'], TC, [['1', 'Ada', 'Wrote the first program for a machine that was never built in her lifetime, in a set of notes longer than the paper she translated'], ['2', 'Grace', 'Short']]);
gridTable('gridtable-widths', 'Fixed and filling columns across a declared width', ['rendering-grid §10'], TC, TR, { width: 'fill', columns: [{ field: 'id', width: 60 }, { field: 'name', width: { mode: 'fill', weight: 1 } }, { field: 'note', width: { mode: 'fill', weight: 2 } }] });
gridTable('gridtable-align', 'Alignment across and down, with fixed rows', ['rendering-grid §10'], TC, TR, { row_height: 56, columns: [{ field: 'id', align: 'right', valign: 'middle' }, { field: 'name', align: 'center', valign: 'bottom' }, { field: 'note', align: 'justify' }] });
gridTable('gridtable-merge', 'Merged cells: across two columns and down two rows', ['rendering-grid §10'], TC, TR, { cells: [{ row: 0, column: 1, colspan: 2 }, { row: 2, column: 0, rowspan: 2 }] });
gridTable('gridtable-columns', 'The old column settings are read as grid settings', ['rendering-grid §10'], [{ id: 'id', label: 'Id', percentage: 10, alignment: 'rt' }, { id: 'name', label: 'Name', percentage: 30, min_chars: 12 }, { id: 'note', label: 'Note', percentage: 60, max_lines: 1 }], TR);
gridTable('gridtable-no-header', 'A table without its header row', ['rendering-grid §10'], TC, TR, { header: { visible: false } });
gridTable('gridtable-overrides', 'Cell, row and column colours, titles and font', ['rendering-grid §10'], TC, TR, { font: { size: 14, color: '#334155' }, columns: [{ field: 'name', background: '#fef9c3', title: 'Person' }], rows: [{ index: 1, background: '#dcfce7' }], cells: [{ row: 2, column: 2, background: '#fee2e2', color: '#7f1d1d' }] });
gridTable('gridtable-error-field', 'A column that is not in the table is an error', ['rendering-grid §10'], TC, TR, { columns: [{ field: 'nowhere', width: 100 }] });
gridTable('gridtable-error-merge', 'Merged cells that overlap are an error', ['rendering-grid §10'], TC, TR, { cells: [{ row: 0, column: 0, colspan: 2 }, { row: 0, column: 1, rowspan: 2 }] });
gridTable('gridtable-error-beyond', 'A merge beyond the table is an error', ['rendering-grid §10'], TC, TR, { cells: [{ row: 3, column: 0, rowspan: 2 }] });
const GRID_REL = [[0, 0, val('uses'), 'a'], [0, 1, val(3), 'b'], [1, 1, val('feeds'), 'c']];
const gridMatrix = (slug, title, grid, cells = GRID_REL, kind = 'relations') => matrix(slug, title, ['rendering-grid §11'], kind, ['Billing', 'Orders'], ['Ledger', 'Stock'], cells, { grid });
gridMatrix('matrix-grid-header', 'A styled header and row header', { header: { font: { size: 15, weight: 700, color: '#ffffff' }, background: '#1e3a8a', align: 'center' }, row_header: { background: '#e2e8f0', font: { weight: 700 } } });
gridMatrix('matrix-grid-stripes', 'Odd and even rows', { stripes: { odd: '#f8fafc', even: '#fef9c3' } });
gridMatrix('matrix-grid-border-dashed', 'A dotted outline of the cells', { borders: { style: 'dotted', color: '#475569', width: 1.5 } });
gridMatrix('matrix-grid-padding-sides', 'Padding on each side', { padding: { left: 24, right: 4, top: 4, bottom: 18 } });
gridMatrix('matrix-grid-widths', 'Fixed and filling columns', { width: 'fill', row_header: { width: 120 }, columns: [{ index: 0, width: 200 }, { index: 1, width: 'fill' }] });
gridMatrix('matrix-grid-align', 'Alignment of the cells', { row_height: 80, align: 'left', valign: 'top', columns: [{ index: 1, align: 'right', valign: 'bottom' }] });
gridMatrix('matrix-grid-no-header', 'A matrix without its header row', { header: { visible: false } });
gridMatrix('matrix-grid-merge', 'Merged cells', { cells: [{ row: 0, column: 0, colspan: 2 }] }, [[0, 0, val('both'), 'a'], [1, 0, val('x'), 'b'], [1, 1, val('y'), 'c']]);
gridMatrix('matrix-grid-overrides', 'Cell, row and column colours', { columns: [{ index: 0, background: '#fef9c3' }], rows: [{ index: 1, background: '#dcfce7' }], cells: [{ row: 0, column: 1, background: '#fee2e2', color: '#7f1d1d' }] });
gridMatrix('matrix-grid-error-merge', 'Merged cells that overlap are an error', { cells: [{ row: 0, column: 0, colspan: 2 }, { row: 0, column: 1, rowspan: 2 }] });
gridMatrix('matrix-grid-error-beyond', 'A merge beyond the matrix is an error', { cells: [{ row: 1, column: 1, colspan: 2 }] });
gridMatrix('matrix-grid-error-column', 'A column beyond the matrix is an error', { columns: [{ index: 7, width: 100 }] });

// 40. The label column of a timeline is a grid (rendering-grid §13).
const LONGPLAN = [D('Design the billing screen and its export to the ledger, with the review of the pilot customers', '2026-01-05', '2026-01-16'), D('Build', '2026-01-12', '2026-02-13'), D('Test', '2026-02-02', '2026-02-27')];
const timelineGrid = (slug, title, grid, rows = PLAN, options = {}) => timeline(slug, title, ['rendering-grid §13'], rows, { grid, ...options });
timelineGrid('timeline-grid-wrap', 'A long label wraps at the maximum width, rows as tall as their lines', {}, LONGPLAN);
timelineGrid('timeline-grid-stripes', 'Odd and even rows', { stripes: { odd: '#f8fafc', even: '#e0f2fe' } });
timelineGrid('timeline-grid-header', 'A header over the label column', { header: { visible: true, font: { size: 11, weight: 700, color: '#334155' }, background: '#f3f4f6', valign: 'middle' }, columns: [{ index: 0, title: 'TASK' }] });
timelineGrid('timeline-grid-widths', 'A fixed label column and fixed rows', { row_height: 56, columns: [{ index: 0, width: 140 }] }, LONGPLAN);
timelineGrid('timeline-grid-max', 'A maximum width for the label column', { columns: [{ index: 0, max_width: 120 }] }, LONGPLAN);
timelineGrid('timeline-grid-align', 'Alignment of the labels', { align: 'right', valign: 'top', row_height: 60 });
timelineGrid('timeline-grid-border-dashed', 'Dashed row lines', { borders: { style: 'dashed', color: '#475569', width: 1 } });
timelineGrid('timeline-grid-padding-sides', 'Padding on each side of the labels', { padding: { left: 24, right: 4, top: 14, bottom: 3 } });
timelineGrid('timeline-grid-overrides', 'Colours of a column, a row and a cell, and the font', { font: { size: 14, weight: 600, color: '#1e3a8a' }, columns: [{ index: 0, background: '#fef9c3' }], rows: [{ index: 1, background: '#dcfce7' }], cells: [{ row: 2, column: 0, background: '#fee2e2', color: '#7f1d1d', align: 'center' }] });
timelineGrid('timeline-grid-error-merge', 'A merged row is an error', { cells: [{ row: 0, column: 0, rowspan: 2 }] });
timelineGrid('timeline-grid-error-column', 'A column beyond the label column is an error', { columns: [{ index: 1, width: 100 }] });
timelineGrid('timeline-grid-error-field', 'A column named by a field is an error', { columns: [{ field: 'label', width: 100 }] });
timelineGrid('timeline-grid-error-cell', 'A cell outside the rows is an error', { cells: [{ row: 9, column: 0 }] });

// 41. The gantt chart: a tree of records on a grid beside the bars (rendering-grid §14).
const GT = (id, label, start, end, parent, progress, more = {}) => ({ id, label, start, ...(end === undefined ? {} : { end }), ...(parent ? { parent } : {}), ...(progress === undefined ? {} : { progress }), ...more });
const RELEASE = [
    GT('g1', 'Analytics dashboard', '2026-10-05', '2026-10-30'),
    GT('a1', 'Define the metrics', '2026-10-05', '2026-10-09', 'g1', 100),
    GT('a2', 'Build the charts', '2026-10-08', '2026-10-23', 'g1', 60),
    GT('a3', 'Review with the pilot team', '2026-10-21', '2026-10-30', 'g1', 0),
    GT('g2', 'Billing export', '2026-10-12', '2026-11-06'),
    GT('b1', 'Design the file format', '2026-10-12', '2026-10-16', 'g2', 100),
    GT('b2', 'Write the exporter', '2026-10-15', '2026-10-30', 'g2', 45),
    GT('b3', 'Ledger tests', '2026-10-28', '2026-11-06', 'g2', 10),
];
const PIC = { header: { background: '#f3f4f6', font: { size: 11, weight: 700, color: '#374151' }, valign: 'middle' }, columns: [{ field: 'label', title: 'RELEASE', kind: 'hierarchy', max_width: 260 }, { field: 'progress', title: 'Progress', kind: 'progress_ring' }], hierarchy: { parent: 'parent' } };
const gantt = (slug, title, rows = RELEASE, options = {}, extra = {}) => timeline(slug, title, ['rendering-grid §14'], rows, { progress: 'progress', ...options }, { profile: 'timeline.gantt@1', ...extra });
gantt('gantt-release', 'A release plan: groups, tasks, progress rings, bars coloured by group', RELEASE, { grid: PIC });
gantt('gantt-default', 'Without grid settings the first column is the label; no tree is drawn', RELEASE, {});
gantt('gantt-tree', 'A tree with the default columns: the label column shows the hierarchy', RELEASE, { grid: { hierarchy: { parent: 'parent' } } });
gantt('gantt-marker-none', 'No marker, a deeper indent', RELEASE, { grid: { ...PIC, hierarchy: { parent: 'parent', marker: 'none', indent: 24 } } });
gantt('gantt-collapsed', 'A collapsed group hides its children; its summary bar stays', RELEASE, { grid: { ...PIC, hierarchy: { parent: 'parent', collapsed: ['g2'] } } });
gantt('gantt-bar', 'The shape of the bars: taller, square, progress lighter', RELEASE, { grid: PIC, bar: { height: 24, radius: 0, progress: 'lighter' } });
gantt('gantt-bar-none', 'No progress fill', RELEASE, { grid: PIC, bar: { progress: 'none' } });
gantt('gantt-colour-field', 'Bars coloured by a field', [...RELEASE.map((r, i) => ({ ...r, team: ['north', 'south'][i % 2] }))], { grid: PIC, bar: { color: 'team' } });
gantt('gantt-weighted', 'A group shows the mean progress of its tasks weighted by their length', [GT('g', 'Group', '2026-01-05', '2026-01-30'), GT('t1', 'Short', '2026-01-05', '2026-01-06', 'g', 100), GT('t2', 'Long', '2026-01-06', '2026-01-30', 'g', 0)], { grid: PIC });
gantt('gantt-milestone', 'A milestone in a group is a diamond', RELEASE.concat([GT('m', 'Go live', '2026-11-09', undefined, 'g2', 0)]), { grid: PIC });
gantt('gantt-header-off', 'The header can be left out', RELEASE, { grid: { ...PIC, header: { visible: false } } });
gantt('gantt-dependency', 'A dependency to a group or to a hidden task ends on the group summary bar', RELEASE, { grid: { ...PIC, hierarchy: { parent: 'parent', collapsed: ['g2'] } }, dependencies: [{ id: NS + 'd1' }, { id: NS + 'd2' }] }, { relations: [rel('d1', 'depends', 't3', 't5', 'Charts before export'), rel('d2', 'depends', 't3', 't7', 'Charts before the exporter')] });
gantt('gantt-error-parent', 'A parent that is not one of the records is an error', [GT('a', 'A', '2026-01-05', '2026-01-09', 'nowhere')], { grid: PIC });
gantt('gantt-error-cycle', 'Parents that form a cycle are an error', [GT('a', 'A', '2026-01-05', '2026-01-09', 'b'), GT('b', 'B', '2026-01-05', '2026-01-09', 'a')], { grid: PIC });
timelineGrid('timeline-grid-error-kind', 'A column kind belongs to the gantt chart', { columns: [{ index: 0, kind: 'hierarchy' }] });
timelineGrid('timeline-grid-error-hierarchy', 'A hierarchy belongs to the gantt chart', { hierarchy: { parent: 'parent' } });

// 42. The gantt axis: weeks under a band of months, the declared today, and elbow dependencies (rendering-grid §14.6-14.8).
const YEAR = [GT('y1', 'Foundations', '2026-01-05', '2026-04-10'), GT('y2', 'Build', '2026-03-02', '2026-09-18'), GT('y3', 'Launch', '2026-09-21', '2026-12-18')];
const ELBOW = { dependencies: [{ id: NS + 'd1' }, { id: NS + 'd2' }, { id: NS + 'd3' }] };
const ELBOWS = { relations: [rel('d1', 'depends', 't2', 't4', 'Forward'), rel('d2', 'depends', 't3', 't4', 'Backward, below'), rel('d3', 'depends', 't8', 't6', 'Backward, above')] };
gantt('gantt-scale-auto', 'The automatic scale, as any timeline', RELEASE, { grid: PIC, scale: 'auto' });
gantt('gantt-weeks-year', 'A year of weeks: only every few Mondays are marked', YEAR, { grid: PIC });
gantt('gantt-weeks-short', 'Fewer than two Mondays: the automatic scale', [GT('s', 'Short', '2026-10-06', '2026-10-10')], { grid: PIC });
gantt('gantt-weeks-business', 'Weeks on the business calendar', RELEASE, { grid: PIC, calendar: 'business' });
gantt('gantt-week-sunday', 'Weeks that start on a Sunday', RELEASE, { grid: PIC, week_start: 'sunday' });
gantt('gantt-today', 'A line at a declared day', RELEASE, { grid: PIC, today: '2026-10-14' });
gantt('gantt-today-timestamp', 'A declared moment in the zone of the chart', RELEASE, { grid: PIC, today: '2026-10-14T12:00:00Z', timezone: 'UTC' });
gantt('gantt-today-outside', 'A day outside the axis draws no line', RELEASE, { grid: PIC, today: '2027-01-01' });
gantt('gantt-elbows', 'Elbow dependencies: forward, then backward to a row below and above', RELEASE, { grid: PIC, ...ELBOW }, ELBOWS);
gantt('gantt-error-today', 'A today that is not a date is an error', RELEASE, { grid: PIC, today: 'tomorrow' });
gantt('gantt-language-de', 'Month names in German', RELEASE, { grid: PIC, language: 'de' });

// 44. Dark themes on drawn surfaces (vision-aids, "Dark themes on drawn surfaces").
const theme = (name) => { const c = cases.at(-1); c.view = { ...c.view, style: { theme: name } }; };
gridMatrix('dark-matrix', 'A matrix under the night theme', {}); theme('night');
gridTable('dark-table', 'A table under the night theme', ['vision-aids'], TC, TR); theme('night');
grid('dark-panels', 'A grid of panels under the dark theme', ['vision-aids'], {}); theme('dark');
panels('dark-canvas', 'A business model canvas under the night theme', ['vision-aids'], 'canvas.bmc@1', BMC.map(([key, title], i) => ({ key, title, heading: key === 'vp' ? 'WHY US' : title, items: i % 3 === 0 ? [{ title: 'Note ' + (i + 1), text: 'Something to remember here.' }] : [] }))); theme('night');
gridMatrix('dark-matrix-high-contrast', 'A matrix under the high-contrast dark theme', {}); theme('high-contrast-dark');
gridMatrix('dark-matrix-own-colour', 'A pale cell colour the file chose follows the night theme', { columns: [{ index: 0, background: '#fef9c3' }] }); theme('night');

// 45. Kanban boards (rendering-kanban): columns of cards, the WIP limit, blocked cards, cards in no column.
const column = (id, title, kind, wip, cards) => el(id, 'container', title, { def: { metadata: { x_kanban: { ...(kind ? { kind } : {}), ...(wip ? { wip } : {}) } }, members: cards.map(c => ({ id: NS + c })) } });
const card = (id, title, x = {}) => el(id, 'object', title, Object.keys(x).length ? { def: { metadata: { x_kanban: x } } } : {});
const kanban = (slug, title, elements) => add(slug, title, ['rendering-kanban'], { profile: 'kanban.board@1', elements });
const SPRINT = [column('c1', 'To do', 'start', 0, ['k1']), column('c2', 'Doing', '', 3, ['k2', 'k3']), column('c3', 'Done', 'done', 0, ['k4']),
    card('k1', 'Write the guide', { size: 'M' }), card('k2', 'Fix the login page', { owner: 'AB', size: 'S' }), card('k3', 'Order emails', { owner: 'JM' }), card('k4', 'Set up the build', { owner: 'SK', size: 'L' })];
kanban('kanban-board', 'A board of three columns: a start column, a column with a limit, a done column', SPRINT);
kanban('kanban-over-limit', 'A column over its limit draws its count in a warning pill', [column('c1', 'Doing', '', 2, ['k1', 'k2', 'k3']), card('k1', 'One'), card('k2', 'Two'), card('k3', 'Three')]);
kanban('kanban-at-limit', 'A column at its limit shows the limit without the warning', [column('c1', 'Doing', '', 2, ['k1', 'k2']), card('k1', 'One'), card('k2', 'Two')]);
kanban('kanban-blocked', 'A blocked card has a red stripe and the word blocked, with or without an owner and a size', [column('c1', 'Doing', '', 0, ['k1', 'k2', 'k3']), card('k1', 'Waiting for a reply', { blocked: true }), card('k2', 'Refund backlog', { owner: 'SK', size: 'L', blocked: true }), card('k3', 'Not blocked', { owner: 'AB', blocked: false })]);
kanban('kanban-no-column', 'A card in no column is listed under the board', [column('c1', 'Doing', '', 0, ['k1']), card('k1', 'In a column'), card('k2', 'Not in any column'), card('k3', 'Another loose card')]);
kanban('kanban-done', 'A done column has a check mark; a long column title wraps', [column('c1', 'Waiting for the customer to answer', '', 0, ['k1']), column('c2', 'Done and released', 'done', 0, ['k2']), card('k1', 'Reply to the survey and the follow-up question about the invoice'), card('k2', 'Internationalisation')]);
kanban('kanban-empty', 'Columns with no cards keep the minimum height', [column('c1', 'To do', 'start', 0, []), column('c2', 'Done', 'done', 0, [])]);
add('kanban-note', 'A note stands to the right of the board', ['rendering-kanban'], { profile: 'kanban.board@1', elements: [...SPRINT, el('n1', 'note', 'Limit of three agreed on Monday')] });

// 46. Flow metrics (rendering-flow-metrics): the four figures and the bar list from dates the author wrote.
const flowItem = (id, title, x) => el(id, 'object', title, { def: { metadata: { x_flow: x } } });
const flowView = (slug, title, items, options, extra = {}) => add(slug, title, ['rendering-flow-metrics'], { profile: 'flow.metrics@1', elements: items, view: { projection: { options } }, ...extra });
const WORK = [flowItem('w1', 'Fix the order emails', { class: 'bug', arrived: '2026-03-02', started: '2026-03-04', finished: '2026-03-09' }), flowItem('w2', 'Rewrite the help search', { class: 'feature', arrived: '2026-03-02', started: '2026-03-10' }),
    flowItem('w3', 'Refund backlog', { class: 'bug', arrived: '2026-03-03', started: '2026-03-05', finished: '2026-03-17' }), flowItem('w4', 'Welcome message', { class: 'feature', arrived: '2026-03-12', started: '2026-03-23' }),
    flowItem('w5', 'Train two new agents', { arrived: '2026-03-24' }), flowItem('w6', 'Update the holiday hours', { class: 'chore', arrived: '2026-03-25', started: '2026-03-26', finished: '2026-03-26' })];
flowView('flow-board', 'A board of items that are done, in progress and waiting, with a class colour for each kind', WORK, { cutoff: '2026-03-31' });
flowView('flow-none-finished', 'No item finished: the average cycle time is n/a', [WORK[1], WORK[3], WORK[4]], { cutoff: '2026-03-31' });
flowView('flow-oldest', 'The oldest item in progress is named under its age; a long title wraps', [flowItem('o1', 'Quick fix', { started: '2026-03-20' }), flowItem('o2', 'Replace the billing system and move every customer record to the new database', { started: '2026-02-10' }), flowItem('o3', 'Small change', { started: '2026-03-25' })], { cutoff: '2026-03-31' });
flowView('flow-waiting', 'Items that have only arrived are thin outlined stubs', [flowItem('q1', 'Request one', { arrived: '2026-03-02' }), flowItem('q2', 'Request two', { arrived: '2026-03-16' }), flowItem('q3', 'Request three', { arrived: '2026-03-30' })], { cutoff: '2026-03-31' });
flowView('flow-same-day', 'An item finished on the day it started has a cycle time of 0 and a bar 2 pixels wide', [flowItem('s1', 'Quick job', { started: '2026-03-10', finished: '2026-03-10' }), flowItem('s2', 'Long job', { started: '2026-03-01', finished: '2026-03-30' })], { cutoff: '2026-03-31' });
flowView('flow-window', 'A window start after some finishes leaves them out of the throughput and the average', WORK, { cutoff: '2026-03-31', window_start: '2026-03-10' });
flowView('flow-after-cutoff', 'An item with a date after the cutoff is ignored and not drawn', [...WORK.slice(0, 2), flowItem('a1', 'Future item', { started: '2026-04-05' })], { cutoff: '2026-03-31' });
flowView('flow-error-no-start', 'An item with a finish date and no start date is an error and has no bar', [WORK[0], flowItem('e1', 'Finished without a start', { arrived: '2026-03-02', finished: '2026-03-12' })], { cutoff: '2026-03-31' });
flowView('flow-no-cutoff', 'A view with no cutoff shows a message instead of the figures', WORK.slice(0, 2), {});
flowView('flow-many-days', 'A long span: ticks are further apart', [flowItem('m1', 'Early item', { started: '2025-01-06', finished: '2025-02-20' }), flowItem('m2', 'Late item', { started: '2026-01-12' })], { cutoff: '2026-03-31' });
flowView('flow-dark', 'The flow picture under the night theme', WORK, { cutoff: '2026-03-31' }); theme('night');

// 47. Resource load (rendering-resource-load): who is booked when, from the capacity and the assignments the author wrote.
const resource = (id, title, capacity, unit, assignments) => el(id, 'container', title, { def: { metadata: { x_load: { ...(capacity === undefined ? {} : { capacity }), ...(unit ? { unit } : {}) } }, members: assignments.map(a => ({ id: NS + a })) } });
const assignment = (id, title, from, to, amount) => el(id, 'object', title, { def: { metadata: { x_load: { from, to, amount } } } });
const loadView = (slug, title, elements, options = {}) => add(slug, title, ['rendering-resource-load'], { profile: 'resource.load@1', elements, view: { projection: { options } } });
const TEAM = [resource('p', 'Priya Shah', 40, 'hours', ['a1', 'a2']), resource('m', 'Marcus Webb', 40, 'hours', ['a3', 'a4']), resource('k', 'Aisha Khan', 20, 'hours', ['a5', 'a6']),
    assignment('a1', 'Website redesign', '2026-03-02', '2026-03-20', 24), assignment('a2', 'Customer support rota', '2026-03-09', '2026-03-27', 20), assignment('a3', 'Data migration', '2026-03-02', '2026-03-13', 30),
    assignment('a4', 'Staff training', '2026-03-16', '2026-03-27', 16), assignment('a5', 'Survey analysis', '2026-03-09', '2026-03-20', 20), assignment('a6', 'Year-end report', '2026-03-16', '2026-03-30', 10)];
loadView('load-board', 'A team of three over five weeks: loads within capacity, at capacity and over it', TEAM);
loadView('load-at-capacity', 'A load exactly at capacity is plain, not a warning', [resource('r', 'Dana Cruz', 40, 'hours', ['a1', 'a2']), assignment('a1', 'Audit', '2026-03-02', '2026-03-13', 25), assignment('a2', 'Handover', '2026-03-09', '2026-03-13', 15)]);
loadView('load-over', 'A load over capacity is a number in a red-outlined pill', [resource('r', 'Dana Cruz', 40, 'hours', ['a1', 'a2']), assignment('a1', 'Audit', '2026-03-02', '2026-03-13', 30), assignment('a2', 'Handover', '2026-03-09', '2026-03-13', 20)]);
loadView('load-lanes', 'Assignments that share a bucket are stacked in lanes; a lane is used again when it is free', [resource('r', 'Tomas Reyes', 40, 'hours', ['a1', 'a2', 'a3', 'a4']), assignment('a1', 'Platform upgrade for the billing system', '2026-03-02', '2026-03-20', 10), assignment('a2', 'Security review', '2026-03-09', '2026-03-20', 10), assignment('a3', 'Onboarding', '2026-03-02', '2026-03-06', 10), assignment('a4', 'Release', '2026-03-23', '2026-03-27', 10)]);
loadView('load-clipped', 'An assignment past the range is clipped; one wholly outside is listed and not drawn', [resource('r', 'Dana Cruz', 40, 'hours', ['a1', 'a2', 'a3']), assignment('a1', 'Long project', '2026-03-02', '2026-03-27', 20), assignment('a2', 'Later project', '2026-03-23', '2026-03-27', 20), assignment('a3', 'Inside', '2026-03-10', '2026-03-12', 10)], { range_start: '2026-03-09', range_end: '2026-03-20' });
loadView('load-error-dates', 'An assignment that ends before it starts is an error; it is listed and counts nowhere', [resource('r', 'Dana Cruz', 40, 'hours', ['a1', 'a2']), assignment('a1', 'Audit', '2026-03-02', '2026-03-13', 25), assignment('a2', 'Backwards', '2026-03-20', '2026-03-10', 20)]);
loadView('load-day', 'Day buckets', [resource('r', 'Dana Cruz', 8, 'hours', ['a1', 'a2']), assignment('a1', 'Audit', '2026-03-02', '2026-03-04', 5), assignment('a2', 'Calls', '2026-03-04', '2026-03-06', 4)], { bucket: 'day' });
loadView('load-week-start', 'A week starts on Monday: Sunday 8 March and Monday 9 March are in different weeks', [resource('r', 'Dana Cruz', 40, 'hours', ['a1', 'a2']), assignment('a1', 'Weekend cover', '2026-03-07', '2026-03-08', 10), assignment('a2', 'Monday start', '2026-03-09', '2026-03-09', 10)]);
loadView('load-month', 'Month buckets, with capacity as a percentage', [resource('r', 'Helena Ortiz', 100, '%', ['a1', 'a2']), assignment('a1', 'Launch planning', '2026-01-12', '2026-02-27', 80), assignment('a2', 'Partner programme', '2026-02-10', '2026-04-15', 40)], { bucket: 'month' });
loadView('load-no-resource', 'An assignment under no resource is an error and is listed', [resource('r', 'Dana Cruz', 40, 'hours', ['a1']), assignment('a1', 'Audit', '2026-03-02', '2026-03-13', 25), assignment('a2', 'Nobody has this', '2026-03-02', '2026-03-13', 25)]);
loadView('load-no-capacity', 'A resource with no capacity is an error; it is drawn with its loads and is never over capacity', [resource('r', 'Dana Cruz', undefined, '', ['a1']), assignment('a1', 'Audit', '2026-03-02', '2026-03-13', 25)]);
loadView('load-empty', 'No assignments and no range: a line says what to add', [resource('r', 'Dana Cruz', 40, 'hours', [])]);
add('load-note', 'A note stands to the right of the picture', ['rendering-resource-load'], { profile: 'resource.load@1', elements: [...TEAM, el('n1', 'note', 'Capacity is agreed hours')], view: { projection: { options: {} } } });
loadView('load-dark', 'The load picture under the night theme', TEAM); theme('night');

// 48. Dataset lineage (rendering-lineage): where data came from, from the datasets and the links the author wrote.
const dset = (id, title, x = {}) => el(id, 'dataset', title, Object.keys(x).length ? { def: { metadata: { x_lineage: x } } } : {});
const derive = (id, from, to, title, x = {}) => rel(id, 'derives', from, to, title, Object.keys(x).length ? { def: { metadata: { x_lineage: x } } } : {});
const lineageView = (slug, title, elements, relations) => add(slug, title, ['rendering-lineage'], { profile: 'lineage.dataset@1', elements, relations });
const CHAIN = [dset('a', 'Orders export', { kind: 'source', version: '2026-03', owner: 'Sales operations' }), dset('b', 'Clean orders'), dset('c', 'Monthly report', { kind: 'output', owner: 'Finance' })];
const CHAIN_LINKS = [derive('r1', 'a', 'b', '', { transform: 'Remove test orders', confidence: 'observed' }), derive('r2', 'b', 'c', '', { transform: 'Sum by month', confidence: 'observed' })];
lineageView('lineage-chain', 'A chain from a source through a derived dataset to an output, with version and owner', CHAIN, CHAIN_LINKS);
lineageView('lineage-diamond', 'Two sources flowing into one dataset', [dset('a', 'Orders export', { kind: 'source' }), dset('v', 'Web visits', { kind: 'source' }), dset('j', 'Orders with visits'), dset('r', 'Revenue report', { kind: 'output' })], [derive('r1', 'a', 'j', '', { transform: 'Join on customer', confidence: 'declared' }), derive('r2', 'v', 'j', '', { transform: 'Match by session', confidence: 'inferred' }), derive('r3', 'j', 'r', '', { transform: 'Sum by month', confidence: 'observed' })]);
for (const confidence of ['observed', 'declared', 'inferred'])
    lineageView('lineage-' + confidence, `An arrow whose link is ${confidence}: ${confidence === 'observed' ? 'a solid line' : confidence === 'declared' ? 'a dashed line' : 'a dotted line'}`, [dset('a', 'Source table', { kind: 'source' }), dset('b', 'Derived table')], [derive('r1', 'a', 'b', '', { transform: 'Copy rows', confidence })]);
lineageView('lineage-detail', 'A link with a transform, the day it was recorded and where the claim comes from', [dset('a', 'Source table', { kind: 'source' }), dset('b', 'Derived table')], [derive('r1', 'a', 'b', '', { transform: 'Remove test orders', source: 'Nightly job log', extracted: '2026-03-01', confidence: 'observed' })]);
lineageView('lineage-source-only', 'A link with a source and a day but no transform: the small text stands alone', [dset('a', 'Source table', { kind: 'source' }), dset('b', 'Derived table')], [derive('r1', 'a', 'b', ' ', { source: 'Data team wiki', extracted: '2026-02-15', confidence: 'declared' })]);
lineageView('lineage-title-fallback', 'With no transform, the connector\'s own title is the caption', [dset('a', 'Source table', { kind: 'source' }), dset('b', 'Derived table')], [derive('r1', 'a', 'b', 'copied nightly', { confidence: 'observed' })]);
lineageView('lineage-no-confidence', 'A link with no confidence: its own line, and a fourth entry in the key', [dset('a', 'Source table', { kind: 'source' }), dset('b', 'Derived table'), dset('c', 'Report', { kind: 'output' })], [derive('r1', 'a', 'b', '', { transform: 'Copy rows', confidence: 'observed' }), derive('r2', 'b', 'c', '', { transform: 'Sum by month' })]);
lineageView('lineage-cycle', 'Datasets derived from one another are an error; they stay together in one column', [dset('a', 'Orders'), dset('b', 'Invoices'), dset('c', 'Payments')], [derive('r1', 'a', 'b', '', { transform: 'Bill', confidence: 'declared' }), derive('r2', 'b', 'c', '', { transform: 'Pay', confidence: 'declared' }), derive('r3', 'c', 'a', '', { transform: 'Reconcile', confidence: 'declared' })]);
lineageView('lineage-error-date', 'A day that is not a real day is an error; the text is drawn as written', [dset('a', 'Source table', { kind: 'source' }), dset('b', 'Derived table')], [derive('r1', 'a', 'b', '', { transform: 'Copy rows', extracted: '2026-02-30', confidence: 'observed' })]);
lineageView('lineage-orphan', 'A dataset with no links is drawn alone, in the first column', [...CHAIN, dset('d', 'Unused extract')], CHAIN_LINKS);
lineageView('lineage-dark', 'The lineage picture under the night theme', CHAIN, CHAIN_LINKS); theme('night');

// 49. Incident timeline (rendering-incident): a record of an incident as the people involved wrote it, in time order.
const entryOf = (id, title, time, kind, x = {}) => el(id, 'object', title, { def: { metadata: { x_incident: { ...(time === undefined ? {} : { time }), ...(kind === undefined ? {} : { kind }), ...x } } } });
const incidentView = (slug, title, elements, options = {}) => add(slug, title, ['rendering-incident'], { profile: 'incident.timeline@1', elements, view: { projection: { options } } });
const HEAD = { severity: 'sev2', status: 'resolved', impact: 'About 30 percent of card payments failed for 47 minutes', lead: 'Maria Santos' };
const SMALL = [entryOf('a', 'Payment errors alert fires', '2026-03-03T14:05:00Z', 'detected', { who: 'On-call engineer' }), entryOf('b', 'The 13:50 release broke the gateway client', '2026-03-03T14:12:00Z', 'hypothesis', { state: 'rejected', who: 'Maria Santos' }),
    entryOf('c', 'Switch traffic to the backup card network', '2026-03-03T14:28:00Z', 'action', { state: 'done', who: 'Ken Ito', runbook: 'RB-12 Switch card network' }), entryOf('d', 'Card payments are working again', '2026-03-03T14:52:00Z', 'mitigated'),
    entryOf('e', 'Backup network switched off', '2026-03-03T16:15:00Z', 'resolved', { who: 'Ken Ito' })];
incidentView('incident-complete', 'A small complete incident: header, summary with both spans, entries in time order', SMALL, HEAD);
incidentView('incident-open', 'An open incident with no mitigated or resolved entry: both spans are n/a', [SMALL[0], SMALL[1], entryOf('c2', 'Switch traffic to the backup card network', '2026-03-03T14:28:00Z', 'action', { state: 'open' })], { severity: 'sev1', status: 'open', impact: 'Card payments are failing' });
incidentView('incident-kinds', 'Each kind has its own badge', [entryOf('k1', 'Alert', '2026-03-03T10:00', 'detected'), entryOf('k2', 'Status update sent', '2026-03-03T10:10', 'update'), entryOf('k3', 'A possible cause', '2026-03-03T10:20', 'hypothesis', { state: 'open' }), entryOf('k4', 'A step taken', '2026-03-03T10:30', 'action', { state: 'open' }), entryOf('k5', 'Impact reduced', '2026-03-03T10:40', 'mitigated'), entryOf('k6', 'Back to normal', '2026-03-03T10:50', 'resolved')]);
incidentView('incident-states', 'Each state: open is an empty circle, done and confirmed a filled one, rejected a crossed one', [entryOf('s0', 'Alert', '2026-03-03T10:00', 'detected'), entryOf('s1', 'Hypothesis still open', '2026-03-03T10:05', 'hypothesis', { state: 'open' }), entryOf('s2', 'Hypothesis confirmed', '2026-03-03T10:10', 'hypothesis', { state: 'confirmed' }), entryOf('s3', 'Hypothesis rejected', '2026-03-03T10:15', 'hypothesis', { state: 'rejected' }), entryOf('s4', 'Action open', '2026-03-03T10:20', 'action', { state: 'open' }), entryOf('s5', 'Action done', '2026-03-03T10:25', 'action', { state: 'done' })]);
incidentView('incident-rejected', 'A rejected hypothesis: its title is struck through and its marker is a crossed circle', [entryOf('a', 'Alert', '2026-03-03T10:00', 'detected'), entryOf('b', 'The 13:50 release broke the payment gateway client for every customer', '2026-03-03T10:10', 'hypothesis', { state: 'rejected' })]);
incidentView('incident-same-time', 'Two entries at the same time keep the order written; an entry written first but later in time moves down', [entryOf('a', 'Alert', '2026-03-03T10:00', 'detected'), entryOf('c', 'Written third, but later in time', '2026-03-03T10:30', 'update'), entryOf('b1', 'Written second, same time as the next', '2026-03-03T10:10', 'update'), entryOf('b2', 'Written fourth, same time as the one before', '2026-03-03T10:10', 'update')]);
incidentView('incident-runbook', 'A runbook is a small line of text, never a link', [entryOf('a', 'Alert', '2026-03-03T10:00', 'detected'), entryOf('b', 'Restart the queue workers', '2026-03-03T10:10', 'action', { state: 'done', who: 'Ken Ito', runbook: 'RB-07 Restart queue workers, then check the backlog on the status page' })]);
incidentView('incident-out-of-order', 'A mitigated entry earlier than detected is a warning; the span is n/a', [entryOf('a', 'Alert', '2026-03-03T10:00', 'detected'), entryOf('b', 'Fixed, as written', '2026-03-03T09:00', 'mitigated')]);
incidentView('incident-error-time', 'A time that cannot be read is an error; the entry is drawn last, with an empty red dot on the rail', [entryOf('a', 'Alert', '2026-03-03T10:00', 'detected'), entryOf('b', 'Update', '2026-03-03T10:20', 'update'), entryOf('c', 'Unreadable time', '2026-02-30T10:10', 'update')]);
incidentView('incident-long-titles', 'Long titles wrap at spaces; the row grows with them', [entryOf('a', 'The monitoring system raised an alert about payment errors on the checkout page for customers in several countries', '2026-03-03T10:00', 'detected', { who: 'On-call engineer for the payments platform team' }), entryOf('b', 'Short', '2026-03-03T10:05', 'update')], { impact: 'Customers in Canada, the United States and the United Kingdom could not pay by card at checkout, and some saw an error page' });
incidentView('incident-no-kind', 'An entry with no kind has a dashed grey badge: a warning while drafting, an error in a review', [entryOf('a', 'Alert', '2026-03-03T10:00', 'detected'), entryOf('b', 'No kind written', '2026-03-03T10:05', undefined), entryOf('c', 'A kind that is not known', '2026-03-03T10:10', 'cause')]);
incidentView('incident-offsets', 'Times with offsets are shown as written and ordered by the instant they name', [entryOf('a', 'Alert at 15:05 in Paris', '2026-03-03T15:05+01:00', 'detected'), entryOf('b', 'Update at 09:30 in Toronto, which is 14:30 in Paris', '2026-03-03T09:30-05:00', 'update'), entryOf('c', 'Back at 14:35 UTC', '2026-03-03T14:35:30Z', 'mitigated')]);
incidentView('incident-no-header', 'No header options: the summary strip comes first', [entryOf('a', 'Alert', '2026-03-03T10:00', 'detected')]);
incidentView('incident-empty', 'No entries, only a note: the summary shows zeros and a line says what to add', [el('n1', 'note', 'Nothing has been written yet')]);
add('incident-note', 'A note stands to the right of the picture', ['rendering-incident'], { profile: 'incident.timeline@1', elements: [...SMALL.slice(0, 2), el('n1', 'note', 'Times are as the team wrote them')], view: { projection: { options: HEAD } } });
incidentView('incident-dark', 'The incident timeline under the night theme', SMALL, HEAD); theme('night');

export default cases;

// 50. SIPOC table (rendering-sipoc): the boundary of a process in five fixed columns, from what the author wrote.
const sipocColumn = (id, column, members) => el(id, 'container', column, { def: { metadata: { x_sipoc: column ? { column } : {} }, members: members.map(m => ({ id: NS + m })) } });
const sipocEntry = (id, title, note) => el(id, 'object', title, note ? { def: { metadata: { x_sipoc: { note } } } } : {});
const sipocLink = (id, from, to) => rel(id, 'assoc', from, to, '');
const sipocView = (slug, title, elements, options = {}, relations = []) => add(slug, title, ['rendering-sipoc'], { profile: 'sipoc.table@1', elements, relations, view: { projection: { options } } });
const sipocSteps = (n) => Array.from({ length: n }, (_, i) => sipocEntry('p' + (i + 1), ['Check the order', 'Pick the items', 'Pack the parcel', 'Hand over to the courier', 'Send the tracking email', 'Close the order', 'Archive the paperwork', 'Review the month', 'Report the totals'][i]));
const sipocBase = (steps = 4, extra = {}) => [sipocColumn('cs', 'supplier', ['s1', 's2']), sipocColumn('ci', 'input', ['i1', 'i2']), sipocColumn('cp', 'process', sipocSteps(steps).map(s => s.id)), sipocColumn('co', 'output', ['o1']), sipocColumn('cc', 'customer', ['c1']),
    sipocEntry('s1', 'Warehouse team', 'Stock and packing materials'), sipocEntry('s2', 'Courier company'), sipocEntry('i1', 'Customer order'), sipocEntry('i2', 'Items in stock'), ...sipocSteps(steps),
    sipocEntry('o1', 'Packed parcel', 'With a packing slip'), sipocEntry('c1', 'The customer'), ...(extra.more ?? [])];
sipocView('sipoc-full', 'A full SIPOC: five columns, notes under two entries, a four-step process', sipocBase());
sipocView('sipoc-steps-two', 'A process of two steps is a warning: the chain is drawn as written', sipocBase(2));
sipocView('sipoc-steps-nine', 'A process of nine steps is a warning: the chain is drawn as written', sipocBase(9));
sipocView('sipoc-empty-column', 'A column with no entries shows a dashed box saying None written', [sipocColumn('cs', 'supplier', ['s1']), sipocColumn('ci', 'input', []), sipocColumn('cp', 'process', ['p1', 'p2', 'p3']), sipocColumn('co', 'output', ['o1']), sipocColumn('cc', 'customer', ['c1']), sipocEntry('s1', 'Warehouse team'), ...sipocSteps(3), sipocEntry('o1', 'Packed parcel'), sipocEntry('c1', 'The customer')]);
sipocView('sipoc-no-container', 'A column that no container names is drawn empty', sipocBase().filter(e => !['ci', 'i1', 'i2'].includes(e.id)));
sipocView('sipoc-captions', 'The captions above and below the chain come from starts_when and ends_when; long ones wrap', sipocBase(), { starts_when: 'A customer places an order on the website', ends_when: 'The customer has the parcel in their hands' });
sipocView('sipoc-links', 'Links join entries of adjacent columns: a thin line across the gap', sipocBase(), {}, [sipocLink('r1', 's1', 'i2'), sipocLink('r2', 'i1', 'p1'), sipocLink('r3', 'p3', 'o1'), sipocLink('r4', 'o1', 'c1')]);
sipocView('sipoc-link-far', 'A link between columns that are not neighbours is a warning and is not drawn', sipocBase(), {}, [sipocLink('r1', 's1', 'i2'), sipocLink('r2', 's2', 'p1')]);
sipocView('sipoc-duplicate-column', 'Two containers for the same column are an error; their entries are drawn together in the one column', [...sipocBase(), sipocColumn('cs2', 'supplier', ['s3']), sipocEntry('s3', 'Packaging supplier')]);
sipocView('sipoc-long-titles', 'Long titles and notes wrap at spaces; the box grows with them', [sipocColumn('cs', 'supplier', ['s1']), sipocColumn('ci', 'input', ['i1']), sipocColumn('cp', 'process', ['p1', 'p2', 'p3']), sipocColumn('co', 'output', ['o1']), sipocColumn('cc', 'customer', ['c1']),
    sipocEntry('s1', 'The regional distribution warehouse and its night shift team', 'Also keeps the spare packing materials for the whole season'), sipocEntry('i1', 'Customer order with the delivery address and the payment details'), sipocEntry('p1', 'Check that the delivery address is complete and the payment has cleared', 'Done by the first shift'), sipocEntry('p2', 'Pick'), sipocEntry('p3', 'Hand the parcel to the courier at the loading dock'), sipocEntry('o1', 'Packed parcel with the packing slip and the returns label'), sipocEntry('c1', 'The customer who placed the order')]);
sipocView('sipoc-written-order', 'Containers written in any order are still drawn left to right in the fixed order', [sipocColumn('cc', 'customer', ['c1']), sipocColumn('cp', 'process', ['p1', 'p2', 'p3']), sipocColumn('cs', 'supplier', ['s1']), sipocColumn('co', 'output', ['o1']), sipocColumn('ci', 'input', ['i1']), sipocEntry('s1', 'Warehouse team'), sipocEntry('i1', 'Customer order'), ...sipocSteps(3), sipocEntry('o1', 'Packed parcel'), sipocEntry('c1', 'The customer')]);
sipocView('sipoc-no-column', 'An entry in no column is listed under the table', sipocBase(4, { more: [sipocEntry('x1', 'Loose entry')] }));
add('sipoc-note', 'A note stands to the right of the picture', ['rendering-sipoc'], { profile: 'sipoc.table@1', elements: [...sipocBase(), el('n1', 'note', 'Agreed with the shipping team in March')], view: { projection: { options: {} } } });
sipocView('sipoc-dark', 'The SIPOC table under the night theme', sipocBase(), { starts_when: 'A customer places an order', ends_when: 'The customer has the parcel' }); theme('night');

// 51. PDCA cycle (rendering-pdca): one turn of an improvement cycle as four stages in a loop, from what the author wrote.
const pdcaStage = (id, stage, members) => el(id, 'container', stage || 'Stage', { def: { metadata: { x_pdca: stage ? { stage } : {} }, members: members.map(m => ({ id: NS + m })) } });
const pdcaEntry = (id, title, x = {}) => el(id, 'object', title, Object.keys(x).length ? { def: { metadata: { x_pdca: x } } } : {});
const pdcaView = (slug, title, elements, options = {}) => add(slug, title, ['rendering-pdca'], { profile: 'pdca.cycle@1', elements, relations: [], view: { projection: { options } } });
const pdcaBase = (extra = {}) => [pdcaStage('sp', 'plan', ['p1', 'p2']), pdcaStage('sd', 'do', ['d1', 'd2']), pdcaStage('sc', 'check', ['c1', 'c2']), pdcaStage('sa', 'act', ['a1']),
    pdcaEntry('p1', 'Can a second check-in desk cut the morning wait?', { note: 'Today the wait is about 12 minutes' }), pdcaEntry('p2', 'We expect the wait to fall below 8 minutes'),
    pdcaEntry('d1', 'Opened a second desk from 8 to 10 am', { note: 'Two weeks, same two people' }), pdcaEntry('d2', 'Front staff wrote down each wait'),
    pdcaEntry('c1', 'Average wait in the morning', { measure: 'Minutes from arrival to being seen', target: 8, observed: 6.5, direction: 'lower' }), pdcaEntry('c2', 'Patients who rated the visit good', { measure: 'Share of ratings', target: 90, observed: 84 }),
    pdcaEntry('a1', 'Keep the second desk in the mornings', { decision: 'adapt', note: 'Add a sign for the new desk' }), ...(extra.more ?? [])];
const pdcaOnly = (ids, list = pdcaBase()) => list.filter(e => !ids.includes(e.id));
pdcaView('pdca-full', 'A complete PDCA loop: four stages, four arrows, a met and a not met mark, a decision', pdcaBase());
pdcaView('pdca-pdsa', 'The PDSA variant titles the third stage Study', pdcaBase(), { variant: 'pdsa' });
pdcaView('pdca-met', 'A Check entry whose observed number reaches its target is marked met', [pdcaStage('sp', 'plan', ['p1']), pdcaStage('sd', 'do', ['d1']), pdcaStage('sc', 'check', ['c1']), pdcaStage('sa', 'act', ['a1']), pdcaEntry('p1', 'Raise the share of on-time orders'), pdcaEntry('d1', 'Packed orders in two shifts'), pdcaEntry('c1', 'On-time orders', { measure: 'Percent shipped the same day', target: 80, observed: 92 }), pdcaEntry('a1', 'Keep two shifts', { decision: 'adopt' })]);
pdcaView('pdca-not-met', 'A Check entry whose observed number falls short of its target is marked not met', [pdcaStage('sp', 'plan', ['p1']), pdcaStage('sd', 'do', ['d1']), pdcaStage('sc', 'check', ['c1']), pdcaStage('sa', 'act', ['a1']), pdcaEntry('p1', 'Raise the share of on-time orders'), pdcaEntry('d1', 'Packed orders in two shifts'), pdcaEntry('c1', 'On-time orders', { measure: 'Percent shipped the same day', target: 80, observed: 64 }), pdcaEntry('a1', 'Go back to one shift', { decision: 'abandon' })]);
pdcaView('pdca-lower', 'With direction lower, an observed number at or below the target is met; equal is met', [pdcaStage('sp', 'plan', ['p1']), pdcaStage('sd', 'do', ['d1']), pdcaStage('sc', 'check', ['c1', 'c2', 'c3']), pdcaStage('sa', 'act', ['a1']), pdcaEntry('p1', 'Cut the waiting time'), pdcaEntry('d1', 'Opened a second desk'),
    pdcaEntry('c1', 'Average wait', { measure: 'Minutes', target: 8, observed: 6.5, direction: 'lower' }), pdcaEntry('c2', 'Longest wait', { measure: 'Minutes', target: 20, observed: 20, direction: 'lower' }), pdcaEntry('c3', 'Complaints', { measure: 'In two weeks', target: 2, observed: 3, direction: 'lower' }), pdcaEntry('a1', 'Keep the second desk', { decision: 'adapt' })]);
pdcaView('pdca-target-only', 'A target without an observed value, or the other way round, is a warning; no mark is drawn', [pdcaStage('sp', 'plan', ['p1']), pdcaStage('sd', 'do', ['d1']), pdcaStage('sc', 'check', ['c1', 'c2']), pdcaStage('sa', 'act', ['a1']), pdcaEntry('p1', 'Cut the waiting time'), pdcaEntry('d1', 'Opened a second desk'),
    pdcaEntry('c1', 'Average wait', { measure: 'Minutes', target: 8, direction: 'lower' }), pdcaEntry('c2', 'Patients seen', { observed: 140 }), pdcaEntry('a1', 'Count the patients again')]);
pdcaView('pdca-error-number', 'An observed value that is not a number is an error; the text is not drawn and no mark is shown', [pdcaStage('sp', 'plan', ['p1']), pdcaStage('sd', 'do', ['d1']), pdcaStage('sc', 'check', ['c1']), pdcaStage('sa', 'act', ['a1']), pdcaEntry('p1', 'Cut the waiting time'), pdcaEntry('d1', 'Opened a second desk'),
    pdcaEntry('c1', 'Average wait', { measure: 'Minutes', target: 8, observed: 'about half', direction: 'lower' }), pdcaEntry('a1', 'Measure again')]);
pdcaView('pdca-empty-stage', 'A stage with a container but no entries shows a dashed box saying None written', [...pdcaOnly(['sd', 'd1', 'd2']), pdcaStage('sd', 'do', [])]);
pdcaView('pdca-no-stage', 'A container with no stage is an error in a review; it is listed under the picture and its stage is drawn empty', [...pdcaOnly(['sd']), pdcaStage('sd', '', ['d1', 'd2'])]);
pdcaView('pdca-duplicate-stage', 'Two containers for the same stage are an error; their entries are drawn together in the one stage', [...pdcaBase(), pdcaStage('sp2', 'plan', ['p3']), pdcaEntry('p3', 'Ask the front desk team what slows them down')]);
pdcaView('pdca-unplaced', 'An entry in no stage is listed under the picture', pdcaBase({ more: [pdcaEntry('x1', 'Loose entry')] }));
pdcaView('pdca-decisions', 'The three decision words, each as a small pill', [...pdcaOnly(['sa', 'a1']), pdcaStage('sa', 'act', ['a1', 'a2', 'a3']), pdcaEntry('a1', 'Keep the second desk in the mornings', { decision: 'adopt' }), pdcaEntry('a2', 'Move the second desk to the afternoon', { decision: 'adapt' }), pdcaEntry('a3', 'Close the second desk', { decision: 'abandon' })]);
pdcaView('pdca-decision-unknown', 'A decision that is not adopt, adapt or abandon is a warning; the word is drawn as written in a dashed pill', [...pdcaOnly(['sa', 'a1']), pdcaStage('sa', 'act', ['a1']), pdcaEntry('a1', 'Keep the second desk in the mornings', { decision: 'maybe' })]);
pdcaView('pdca-long-titles', 'Long titles, notes and measures wrap at spaces; the boxes and the rows grow with them', [pdcaStage('sp', 'plan', ['p1']), pdcaStage('sd', 'do', ['d1']), pdcaStage('sc', 'check', ['c1']), pdcaStage('sa', 'act', ['a1']),
    pdcaEntry('p1', 'Can a second check-in desk, staffed by the same two people, cut the morning wait for patients who arrive without an appointment?', { note: 'Today the wait is about twelve minutes and the queue reaches the door' }), pdcaEntry('d1', 'Opened a second check-in desk between eight and ten in the morning for two weeks and wrote down every wait'),
    pdcaEntry('c1', 'Average wait in the morning for patients who arrive without an appointment', { measure: 'Minutes from arrival at the front door to being seen by a member of the clinic staff', target: 8, observed: 6.5, direction: 'lower' }), pdcaEntry('a1', 'Keep the second check-in desk open in the mornings and add a sign that says which desk to use', { decision: 'adapt', note: 'Review again after the winter holidays' })]);
add('pdca-note', 'A note stands to the right of the picture', ['rendering-pdca'], { profile: 'pdca.cycle@1', elements: [...pdcaBase(), el('n1', 'note', 'Agreed with the clinic manager in March')], relations: [], view: { projection: { options: {} } } });
pdcaView('pdca-dark', 'The PDCA cycle under the night theme', pdcaBase()); theme('night');

// 52. DMAIC project (rendering-dmaic): one improvement project as five chevrons with review gates between them, from what the author wrote.
const dmaicPhase = (id, phase, members, x = {}) => el(id, 'container', phase || 'Phase', { def: { metadata: { x_dmaic: { ...(phase ? { phase } : {}), ...x } }, members: members.map(m => ({ id: NS + m })) } });
const dmaicEntry = (id, title, x = {}) => el(id, 'object', title, Object.keys(x).length ? { def: { metadata: { x_dmaic: x } } } : {});
const dmaicView = (slug, title, elements) => add(slug, title, ['rendering-dmaic'], { profile: 'dmaic.project@1', elements, relations: [], view: { projection: { options: {} } } });
const dmaicBase = (more = []) => [dmaicPhase('sd', 'define', ['d1', 'd2'], { gate: 'passed', gate_note: 'Sponsor reviewed, 4 March' }), dmaicPhase('sm', 'measure', ['m1', 'm2'], { gate: 'passed', gate_note: 'Data checked, 18 March' }), dmaicPhase('sa', 'analyze', ['a1', 'a2'], { gate: 'passed', gate_note: 'Findings reviewed, 1 April' }), dmaicPhase('si', 'improve', ['i1', 'i2']), dmaicPhase('sc', 'control', ['c1', 'c2']),
    dmaicEntry('d1', 'Project charter', { kind: 'artifact', note: 'Goal: cut late deliveries by a third' }), dmaicEntry('d2', 'Customer complaints', { kind: 'evidence', note: 'Late arrivals are the top complaint' }),
    dmaicEntry('m1', 'Average delay per delivery', { kind: 'measure', baseline: 12.5, target: 8, unit: 'min' }), dmaicEntry('m2', 'Two weeks of delivery logs', { kind: 'evidence' }),
    dmaicEntry('a1', 'Delays grouped by loading dock', { kind: 'analysis' }), dmaicEntry('a2', 'Dock 3 holds most late loads', { kind: 'evidence', note: 'Only one person loads it' }),
    dmaicEntry('i1', 'Add a second loader at dock 3', { kind: 'action' }), dmaicEntry('i2', 'Delay during the pilot', { kind: 'measure', baseline: 12.5, target: 8, unit: 'min' }),
    dmaicEntry('c1', 'Check late deliveries every week', { kind: 'action' }), dmaicEntry('c2', 'Control plan', { kind: 'artifact' }), ...more];
const dmaicWith = (id, x, list = dmaicBase()) => list.map(e => e.id === id ? { ...e, def: { ...e.def, metadata: { x_dmaic: { ...e.def.metadata.x_dmaic, ...x } } } } : e);
const dmaicOnly = (ids, list = dmaicBase()) => list.filter(e => !ids.includes(e.id));
dmaicView('dmaic-full', 'A complete DMAIC project: five chevrons, three passed gates and one open gate, entries with kind badges, two measures and two evidence marks', dmaicBase());
dmaicView('dmaic-gates', 'A passed gate is a filled tick, an open gate an outlined circle; the note stands under each', dmaicWith('sm', { gate: 'open', gate_note: 'Waiting for the second month of data' }, dmaicWith('sa', { gate: 'open' }, dmaicBase())));
dmaicView('dmaic-order', 'A passed gate after an open one is a warning; both are drawn as written', dmaicWith('sd', { gate: 'open', gate_note: 'Charter not yet signed' }, dmaicBase()));
dmaicView('dmaic-measure', 'A measure shows its baseline and target as written, with the unit after them: 12.5 -> 8 min', [dmaicPhase('sd', 'define', ['d1']), dmaicPhase('sm', 'measure', ['m1', 'm2', 'm3']), dmaicPhase('sa', 'analyze', ['a1']), dmaicPhase('si', 'improve', ['i1']), dmaicPhase('sc', 'control', ['c1']),
    dmaicEntry('d1', 'Cut the delay'), dmaicEntry('m1', 'Average delay per delivery', { kind: 'measure', baseline: 12.5, target: 8, unit: 'min' }), dmaicEntry('m2', 'Late deliveries a week', { kind: 'measure', baseline: 40, target: 15 }), dmaicEntry('m3', 'Deliveries a day', { kind: 'measure', baseline: 1200, target: 1200.5, unit: 'boxes' }),
    dmaicEntry('a1', 'Delays by dock'), dmaicEntry('i1', 'Add a loader'), dmaicEntry('c1', 'Weekly check')]);
dmaicView('dmaic-measure-one', 'A baseline alone or a target alone is shown with its word; a unit with no number is not drawn; other kinds ignore the numbers', [dmaicPhase('sd', 'define', ['d1']), dmaicPhase('sm', 'measure', ['m1', 'm2', 'm3']), dmaicPhase('sa', 'analyze', ['a1']), dmaicPhase('si', 'improve', ['i1']), dmaicPhase('sc', 'control', ['c1']),
    dmaicEntry('d1', 'Cut the delay', { baseline: 3, target: 4 }), dmaicEntry('m1', 'Average delay', { kind: 'measure', baseline: 12.5, unit: 'min' }), dmaicEntry('m2', 'Complaints a month', { kind: 'measure', target: 5 }), dmaicEntry('m3', 'Mood of the team', { kind: 'measure', unit: 'points' }),
    dmaicEntry('a1', 'Delays by dock'), dmaicEntry('i1', 'Add a loader'), dmaicEntry('c1', 'Weekly check')]);
dmaicView('dmaic-error-number', 'A target that is not a number is an error; the number is not drawn', dmaicWith('m1', { target: 'eight' }));
dmaicView('dmaic-empty-phase', 'A phase with a container but no entries shows a dashed box saying None written', [...dmaicOnly(['sa', 'a1', 'a2']), dmaicPhase('sa', 'analyze', [])]);
dmaicView('dmaic-no-phase', 'A container with no phase is an error in a review; it is listed under the picture and its phase is drawn empty', [...dmaicOnly(['si']), dmaicPhase('si', '', ['i1', 'i2'])]);
dmaicView('dmaic-duplicate-phase', 'Two containers for the same phase are an error; their entries are drawn together in the one phase', [...dmaicBase(), dmaicPhase('sm2', 'measure', ['m3']), dmaicEntry('m3', 'Late deliveries a week', { kind: 'measure', baseline: 40, target: 15 })]);
dmaicView('dmaic-no-evidence', 'A passed gate on a phase with no evidence or artifact entry is a warning', [...dmaicOnly(['sd', 'd1', 'd2']), dmaicPhase('sd', 'define', ['d3'], { gate: 'passed', gate_note: 'Sponsor reviewed' }), dmaicEntry('d3', 'Cut late deliveries', { kind: 'action' })]);
dmaicView('dmaic-kinds', 'The five kinds, each a small word badge; evidence also has a small magnifier; an entry with no kind has no badge', [dmaicPhase('sd', 'define', ['k1', 'k2', 'k3', 'k4', 'k5', 'k6']), dmaicPhase('sm', 'measure', ['m1']), dmaicPhase('sa', 'analyze', ['a1']), dmaicPhase('si', 'improve', ['i1']), dmaicPhase('sc', 'control', ['c1']),
    dmaicEntry('k1', 'Project charter', { kind: 'artifact' }), dmaicEntry('k2', 'Average delay', { kind: 'measure', baseline: 12.5, target: 8, unit: 'min' }), dmaicEntry('k3', 'Delays by dock', { kind: 'analysis' }), dmaicEntry('k4', 'Add a second loader', { kind: 'action' }), dmaicEntry('k5', 'Delivery logs', { kind: 'evidence', note: 'Two weeks' }), dmaicEntry('k6', 'A thought with no kind'),
    dmaicEntry('m1', 'Collect delays'), dmaicEntry('a1', 'Group delays'), dmaicEntry('i1', 'Add a loader'), dmaicEntry('c1', 'Weekly check')]);
dmaicView('dmaic-unplaced', 'An entry in no phase is listed under the picture', dmaicBase([dmaicEntry('x1', 'Loose entry')]));
dmaicView('dmaic-long-titles', 'Long titles, notes, measures and gate notes wrap at spaces; the columns grow with the tallest phase and the gate note grows down the gap', [dmaicPhase('sd', 'define', ['d1'], { gate: 'passed', gate_note: 'Reviewed by the sponsor and the operations lead on the fourth of March after the second meeting' }), dmaicPhase('sm', 'measure', ['m1']), dmaicPhase('sa', 'analyze', ['a1']), dmaicPhase('si', 'improve', ['i1']), dmaicPhase('sc', 'control', ['c1']),
    dmaicEntry('d1', 'Project charter agreed with the sponsor, the operations lead and the two dock supervisors before any data was collected', { kind: 'artifact', note: 'Goal: cut late deliveries by a third before the winter holidays begin' }),
    dmaicEntry('m1', 'Average delay per delivery measured from the moment a truck is ready to the moment it leaves the yard', { kind: 'measure', baseline: 12.5, target: 8, unit: 'minutes per delivery, all docks together' }), dmaicEntry('a1', 'Delays grouped by loading dock, shift and day of the week'), dmaicEntry('i1', 'Add a second loader at dock 3'), dmaicEntry('c1', 'Check late deliveries every week')]);
add('dmaic-note', 'A note stands to the right of the picture', ['rendering-dmaic'], { profile: 'dmaic.project@1', elements: [...dmaicBase(), el('n1', 'note', 'Agreed with the sponsor in March')], relations: [], view: { projection: { options: {} } } });
dmaicView('dmaic-dark', 'The DMAIC project under the night theme', dmaicBase()); theme('night');

// 53. Eight disciplines report (rendering-eight-disciplines): one investigation as eight numbered panels in two rows of four, from what the author wrote.
const eightdDisc = (id, discipline, members, x = {}) => el(id, 'container', discipline || 'Discipline', { def: { metadata: { x_eightd: { ...(discipline ? { discipline } : {}), ...x } }, members: members.map(m => ({ id: NS + m })) } });
const eightdEntry = (id, title, x = {}) => el(id, 'object', title, Object.keys(x).length ? { def: { metadata: { x_eightd: x } } } : {});
const eightdView = (slug, title, elements) => add(slug, title, ['rendering-eight-disciplines'], { profile: 'eightd.report@1', elements, relations: [], view: { projection: { options: {} } } });
const eightdBase = (more = []) => [eightdDisc('s1', 'd1', ['m1', 'm2'], { status: 'done' }), eightdDisc('s2', 'd2', ['f1'], { status: 'done' }), eightdDisc('s3', 'd3', ['c1'], { status: 'done' }), eightdDisc('s4', 'd4', ['k1', 'k2'], { status: 'active' }), eightdDisc('s5', 'd5', ['a1'], { status: 'active' }), eightdDisc('s6', 'd6', []), eightdDisc('s7', 'd7', ['p1']), eightdDisc('s8', 'd8', []),
    eightdEntry('m1', 'Dana Reyes, quality lead', { kind: 'member', owner: 'Dana' }), eightdEntry('m2', 'Omar Haddad, line supervisor', { kind: 'member' }),
    eightdEntry('f1', 'Housings cracked at the side screw', { kind: 'fact', note: '14 of 600 units in one week' }), eightdEntry('c1', 'Sort the stock in the warehouse', { kind: 'containment', owner: 'Omar' }),
    eightdEntry('k1', 'Screw torque set too high', { kind: 'cause', verified: 'yes', note: 'Tested at three settings' }), eightdEntry('k2', 'Mould temperature drifts', { kind: 'cause', verified: 'no' }),
    eightdEntry('a1', 'Lower the torque limit', { kind: 'action', owner: 'Dana' }), eightdEntry('p1', 'Add a torque check to the work sheet', { kind: 'prevention' }), ...more];
const eightdWith = (id, x, list = eightdBase()) => list.map(e => e.id === id ? { ...e, def: { ...e.def, metadata: { x_eightd: { ...e.def.metadata.x_eightd, ...x } } } } : e);
const eightdOnly = (ids, list = eightdBase()) => list.filter(e => !ids.includes(e.id));
eightdView('eightd-full', 'A complete eight disciplines report: two rows of four panels, three done, two active, three open, a verified and an unverified cause', eightdBase());
eightdView('eightd-status', 'The three statuses: open is an outlined circle, active a half-filled circle, done a filled circle with a tick', [eightdDisc('s1', 'd1', ['m1'], { status: 'done' }), eightdDisc('s2', 'd2', ['f1'], { status: 'active' }), eightdDisc('s3', 'd3', ['c1'], { status: 'open' }), eightdDisc('s4', 'd4', ['k1']), eightdDisc('s5', 'd5', []), eightdDisc('s6', 'd6', []), eightdDisc('s7', 'd7', []), eightdDisc('s8', 'd8', []),
    eightdEntry('m1', 'Dana Reyes, quality lead', { kind: 'member' }), eightdEntry('f1', 'Housings cracked at the side screw', { kind: 'fact' }), eightdEntry('c1', 'Sort the stock', { kind: 'containment' }), eightdEntry('k1', 'Screw torque set too high', { kind: 'cause' })]);
eightdView('eightd-kinds', 'The seven kinds, each a small word badge; an entry with no kind has no badge; a note and an owner are drawn under the title', [eightdDisc('s1', 'd1', ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8']), eightdDisc('s2', 'd2', []), eightdDisc('s3', 'd3', []), eightdDisc('s4', 'd4', []), eightdDisc('s5', 'd5', []), eightdDisc('s6', 'd6', []), eightdDisc('s7', 'd7', []), eightdDisc('s8', 'd8', []),
    eightdEntry('e1', 'Dana Reyes', { kind: 'member', owner: 'Dana' }), eightdEntry('e2', 'Housings cracked', { kind: 'fact', note: 'Two weeks of reports' }), eightdEntry('e3', 'Sort the stock', { kind: 'containment' }), eightdEntry('e4', 'Torque too high', { kind: 'cause', verified: 'yes' }),
    eightdEntry('e5', 'Lower the limit', { kind: 'action' }), eightdEntry('e6', 'Test a hundred units', { kind: 'validation' }), eightdEntry('e7', 'Add a torque check', { kind: 'prevention' }), eightdEntry('e8', 'A thought with no kind')]);
eightdView('eightd-causes', 'In D4 the count says how many causes are verified: a verified cause has a filled tick, an unverified or unmarked cause an outlined circle; verified on another kind is not drawn', [eightdDisc('s1', 'd1', ['m1'], { status: 'done' }), eightdDisc('s2', 'd2', []), eightdDisc('s3', 'd3', []), eightdDisc('s4', 'd4', ['k1', 'k2', 'k3', 'k4'], { status: 'active' }), eightdDisc('s5', 'd5', []), eightdDisc('s6', 'd6', []), eightdDisc('s7', 'd7', []), eightdDisc('s8', 'd8', []),
    eightdEntry('m1', 'Dana Reyes', { kind: 'member', verified: 'yes' }), eightdEntry('k1', 'Screw torque set too high', { kind: 'cause', verified: 'yes' }), eightdEntry('k2', 'Mould temperature drifts', { kind: 'cause', verified: 'no' }), eightdEntry('k3', 'Operators skip the torque check', { kind: 'cause' }), eightdEntry('k4', 'Supplier changed the resin', { kind: 'cause', verified: 'yes', note: 'Lot numbers match' })]);
eightdView('eightd-cause-warning', 'Corrective actions with no verified cause are a warning; both are drawn as written', eightdWith('k1', { verified: 'no' }));
eightdView('eightd-validation', 'D6 done with no validation entry is a warning: completing the form does not prove the fix worked', [...eightdWith('s5', { status: 'done' }, eightdWith('s4', { status: 'done' }, eightdOnly(['s6']))), eightdDisc('s6', 'd6', ['v1'], { status: 'done' }), eightdEntry('v1', 'Torque limit lowered on line 2', { kind: 'action' })]);
eightdView('eightd-order', 'A later discipline done while an earlier one is not is a warning; both are drawn as written', eightdWith('s2', { status: 'active' }));
eightdView('eightd-no-member', 'D1 with no entry of kind member is a warning', eightdWith('m1', { kind: 'fact' }, eightdWith('m2', { kind: 'fact' })));
eightdView('eightd-empty-active', 'A discipline that is active with no entries is a warning and shows a dashed box saying None written', [...eightdOnly(['s3', 'c1']), eightdDisc('s3', 'd3', [], { status: 'active' })]);
eightdView('eightd-no-discipline', 'A container with no discipline is an error in a review; it is listed under the picture and its panel is drawn empty', [...eightdOnly(['s5']), eightdDisc('s5', '', ['a1'])]);
eightdView('eightd-duplicate', 'Two containers for the same discipline are an error; their entries are drawn together in the one panel', [...eightdBase(), eightdDisc('s4b', 'd4', ['k3']), eightdEntry('k3', 'Operators skip the torque check', { kind: 'cause' })]);
eightdView('eightd-unknown', 'A container that names a discipline that does not exist is an error; it is listed under the picture', [...eightdBase(), eightdDisc('s9', 'd9', ['x9']), eightdEntry('x9', 'An extra step', { kind: 'action' })]);
eightdView('eightd-unplaced', 'An entry in no discipline is listed under the picture', eightdBase([eightdEntry('x1', 'Loose entry')]));
eightdView('eightd-long-titles', 'Long titles, notes and owners wrap at spaces; both rows grow with the tallest panel in them', [eightdDisc('s1', 'd1', ['m1'], { status: 'done' }), eightdDisc('s2', 'd2', ['f1'], { status: 'done' }), eightdDisc('s3', 'd3', []), eightdDisc('s4', 'd4', ['k1'], { status: 'active' }), eightdDisc('s5', 'd5', ['a1']), eightdDisc('s6', 'd6', []), eightdDisc('s7', 'd7', []), eightdDisc('s8', 'd8', []),
    eightdEntry('m1', 'Dana Reyes, quality lead for the whole plant, with Omar Haddad from the night shift', { kind: 'member', owner: 'Dana Reyes, ext. 4410, plant quality office' }),
    eightdEntry('f1', 'Housings cracked at the side screw during final assembly on the second line, mostly on the night shift', { kind: 'fact', note: 'Fourteen of six hundred units in one week, all from the same mould' }),
    eightdEntry('k1', 'Screw torque set too high after the tool was changed last month', { kind: 'cause', verified: 'yes', note: 'Tested at three settings with fifty units at each setting' }), eightdEntry('a1', 'Lower the torque limit on every tool in the plant and check it each shift', { kind: 'action' })]);
add('eightd-note', 'A note stands to the right of the picture', ['rendering-eight-disciplines'], { profile: 'eightd.report@1', elements: [...eightdBase(), el('n1', 'note', 'Agreed with the customer in March')], relations: [], view: { projection: { options: {} } } });
eightdView('eightd-dark', 'The eight disciplines report under the night theme', eightdBase()); theme('night');

// 54. Five whys (rendering-five-whys): one why-tree, from the problem at the left to the answers, evidence and actions, from what the author wrote.
const whyNode = (id, title, x = {}) => el(id, 'object', title, Object.keys(x).length ? { def: { metadata: { x_whys: x } } } : {});
const whyLink = (id, from, to) => rel(id, 'assoc', from, to, '');
const whysView = (slug, title, elements, relations) => add(slug, title, ['rendering-five-whys'], { profile: 'whys.tree@1', elements, relations, view: { projection: { options: {} } } });
const WHY_CHAIN_NODES = [whyNode('p', 'Trucks leave the yard late', { kind: 'problem' }), whyNode('w1', 'Loading takes too long', { kind: 'why' }), whyNode('w2', 'Orders are picked in the wrong order', { kind: 'why' }), whyNode('w3', 'The pick sheet lists items by product code', { kind: 'why' }), whyNode('w4', 'Nobody has looked at the sheet since the move', { kind: 'why' })];
const WHY_CHAIN_LINKS = [whyLink('l1', 'p', 'w1'), whyLink('l2', 'w1', 'w2'), whyLink('l3', 'w2', 'w3'), whyLink('l4', 'w3', 'w4')];
const WHY_BRANCH_NODES = [whyNode('p', 'Trucks leave the yard late', { kind: 'problem' }), whyNode('a', 'Loading takes too long', { kind: 'why' }), whyNode('b', 'Drivers arrive after the slot', { kind: 'why' }), whyNode('c', 'Bad weather slows the trucks', { kind: 'why' }),
    whyNode('a1', 'Orders are picked in the wrong order', { kind: 'why' }), whyNode('a2', 'Only one dock door is open', { kind: 'why' }), whyNode('b1', 'The slot list is sent too late', { kind: 'why' })];
const WHY_BRANCH_LINKS = [whyLink('l1', 'p', 'a'), whyLink('l2', 'p', 'b'), whyLink('l3', 'p', 'c'), whyLink('l4', 'a', 'a1'), whyLink('l5', 'a', 'a2'), whyLink('l6', 'b', 'b1')];
whysView('whys-chain', 'A single chain: the problem and four whys, each level numbered from 1 and the caption saying the deepest level is 4', WHY_CHAIN_NODES, WHY_CHAIN_LINKS);
whysView('whys-branch', 'Competing explanations: a why with two or three answers branches, the parents centred on their children', WHY_BRANCH_NODES, WHY_BRANCH_LINKS);
whysView('whys-status', 'The three statuses: proposed is an outlined circle, supported a filled circle with a tick, rejected a circle with a cross and a struck title', [whyNode('p', 'Trucks leave the yard late', { kind: 'problem' }), whyNode('a', 'Loading takes too long', { kind: 'why', status: 'supported' }), whyNode('b', 'Drivers arrive after the slot', { kind: 'why', status: 'proposed' }), whyNode('c', 'Bad weather slows the trucks', { kind: 'why', status: 'rejected' }), whyNode('e', 'Dock log for the week', { kind: 'evidence' })],
    [whyLink('l1', 'p', 'a'), whyLink('l2', 'p', 'b'), whyLink('l3', 'p', 'c'), whyLink('l4', 'a', 'e')]);
whysView('whys-kinds', 'Evidence is a small box with a document mark, an action a box with an arrow mark and its owner; a note is drawn under the title of any node', [whyNode('p', 'Trucks leave the yard late', { kind: 'problem', note: 'Eleven late departures last week' }), whyNode('a', 'Orders are picked in the wrong order', { kind: 'why', status: 'supported', note: 'Seen on three shifts' }), whyNode('e', 'Time study of 40 picks', { kind: 'evidence', note: 'Walking took 38 percent of the time' }), whyNode('x', 'Sort the pick sheet by aisle', { kind: 'action', owner: 'Omar', note: 'Start on the night shift' })],
    [whyLink('l1', 'p', 'a'), whyLink('l2', 'a', 'e'), whyLink('l3', 'a', 'x')]);
whysView('whys-deep', 'A chain of seven levels is allowed: the caption says 7 and there is no warning, because the tree has no fixed depth', [whyNode('p', 'The report was sent to the wrong customer', { kind: 'problem' }), ...[1, 2, 3, 4, 5, 6, 7].map(i => whyNode('w' + i, ['The address was copied from an old order', 'The order was copied to save time', 'The form has no search', 'The search was removed in an update', 'The update was not tested with real data', 'There is no test data set', 'Nobody owns the test data'][i - 1], { kind: 'why' }))],
    [whyLink('l0', 'p', 'w1'), ...[1, 2, 3, 4, 5, 6].map(i => whyLink('l' + i, 'w' + i, 'w' + (i + 1)))]);
whysView('whys-no-evidence', 'A supported why with no evidence under it is a warning; it is drawn as written', [whyNode('p', 'Trucks leave the yard late', { kind: 'problem' }), whyNode('a', 'Loading takes too long', { kind: 'why', status: 'supported' })], [whyLink('l1', 'p', 'a')]);
whysView('whys-action-warning', 'An action whose parent is not a supported why is a warning; it is drawn as written', [whyNode('p', 'Trucks leave the yard late', { kind: 'problem' }), whyNode('a', 'Loading takes too long', { kind: 'why' }), whyNode('x', 'Open a second dock door', { kind: 'action', owner: 'Omar' })], [whyLink('l1', 'p', 'a'), whyLink('l2', 'a', 'x')]);
whysView('whys-two-problems', 'Two nodes of kind problem are an error; both start a tree of their own', [whyNode('p', 'Trucks leave the yard late', { kind: 'problem' }), whyNode('q', 'Pickers work overtime', { kind: 'problem' }), whyNode('a', 'Loading takes too long', { kind: 'why' }), whyNode('b', 'Shifts start late', { kind: 'why' })], [whyLink('l1', 'p', 'a'), whyLink('l2', 'q', 'b')]);
whysView('whys-cycle', 'Links that go round in a circle are an error; the nodes in the circle have no level', [whyNode('p', 'Trucks leave the yard late', { kind: 'problem' }), whyNode('a', 'Loading takes too long', { kind: 'why' }), whyNode('b', 'Orders are picked in the wrong order', { kind: 'why' }), whyNode('c', 'The sheet is out of date', { kind: 'why' })], [whyLink('l1', 'p', 'a'), whyLink('l2', 'b', 'c'), whyLink('l3', 'c', 'b')]);
whysView('whys-two-parents', 'A node with two parents is an error; it is drawn under the first parent that reaches it and both links are drawn', [whyNode('p', 'Trucks leave the yard late', { kind: 'problem' }), whyNode('a', 'Loading takes too long', { kind: 'why' }), whyNode('b', 'Drivers arrive after the slot', { kind: 'why' }), whyNode('c', 'The slot list is wrong', { kind: 'why' })], [whyLink('l1', 'p', 'a'), whyLink('l2', 'p', 'b'), whyLink('l3', 'a', 'c'), whyLink('l4', 'b', 'c')]);
whysView('whys-no-parent', 'A node other than the problem with no parent is a warning while drafting and an error in a review; it is drawn as a tree of its own', [...WHY_CHAIN_NODES.slice(0, 3), whyNode('s', 'The dock door sticks', { kind: 'why' })], [whyLink('l1', 'p', 'w1'), whyLink('l2', 'w1', 'w2')]);
whysView('whys-no-problem', 'No node of kind problem is a warning while drafting and an error in a review; the whys are drawn and the levels are unknown', [whyNode('a', 'Loading takes too long', { kind: 'why' }), whyNode('b', 'Orders are picked in the wrong order', { kind: 'why' })], [whyLink('l1', 'a', 'b')]);
whysView('whys-status-warning', 'A status on a node that is not a why is a warning; it is not drawn', [whyNode('p', 'Trucks leave the yard late', { kind: 'problem' }), whyNode('a', 'Loading takes too long', { kind: 'why', status: 'supported' }), whyNode('e', 'Dock log for the week', { kind: 'evidence', status: 'supported' })], [whyLink('l1', 'p', 'a'), whyLink('l2', 'a', 'e')]);
whysView('whys-long-titles', 'Long titles, notes and owners wrap at spaces; the rows grow with the tallest node', [whyNode('p', 'Trucks leave the yard more than fifteen minutes late on most days of the week', { kind: 'problem', note: 'Eleven late departures last week, nine of them on the night shift' }), whyNode('a', 'Loading takes too long because the pick sheet sends the pickers back and forth across the whole warehouse', { kind: 'why', status: 'supported', note: 'Confirmed with the shift leads and the dock supervisor' }), whyNode('e', 'Time study of forty picks on the second shift with a stopwatch', { kind: 'evidence' }), whyNode('x', 'Sort the pick sheet by aisle and check it again after one month', { kind: 'action', owner: 'Omar Haddad, night shift supervisor, ext. 4410' })],
    [whyLink('l1', 'p', 'a'), whyLink('l2', 'a', 'e'), whyLink('l3', 'a', 'x')]);
add('whys-note', 'A note stands to the right of the picture', ['rendering-five-whys'], { profile: 'whys.tree@1', elements: [...WHY_CHAIN_NODES, el('n1', 'note', 'Agreed with the shift leads in March')], relations: WHY_CHAIN_LINKS, view: { projection: { options: {} } } });
whysView('whys-dark', 'The why-tree under the night theme', WHY_BRANCH_NODES, WHY_BRANCH_LINKS); theme('night');

// 55. A3 problem-solving sheet (rendering-a3): one sheet with seven numbered sections in two columns, from what the author wrote.
const a3Sec = (id, section, members, x = {}) => el(id, 'container', section || 'Section', { def: { metadata: { x_a3: { ...(section ? { section } : {}), ...x } }, members: members.map(m => ({ id: NS + m })) } });
const a3Entry = (id, title, x = {}) => el(id, 'object', title, Object.keys(x).length ? { def: { metadata: { x_a3: x } } } : {});
const a3View = (slug, title, elements, options = {}) => add(slug, title, ['rendering-a3'], { profile: 'a3.sheet@1', elements, relations: [], view: { projection: { options } } });
const A3_HEAD = { owner: 'Priya Nair, operations', date: '2026-12-01' };
const a3Base = (more = []) => [a3Sec('s1', 'background', ['f1', 'f2']), a3Sec('s2', 'current', ['m1']), a3Sec('s3', 'target', ['t1']), a3Sec('s4', 'analysis', ['e1', 'e2']), a3Sec('s5', 'countermeasures', ['a1', 'a2']), a3Sec('s6', 'plan', ['p1']), a3Sec('s7', 'followup', ['r1']),
    a3Entry('f1', 'Customers have complained about late orders since September', { kind: 'fact' }), a3Entry('f2', 'The company promises delivery within two days', { kind: 'fact' }),
    a3Entry('m1', 'Orders delivered late', { kind: 'measure', baseline: 18, unit: 'percent', note: 'Average of the last eight weeks' }), a3Entry('t1', 'Orders delivered late', { kind: 'measure', baseline: 18, target: 5, unit: 'percent' }),
    a3Entry('e1', 'Pickers wait for the lift at the start of each shift', { kind: 'evidence', note: 'Time study on four mornings' }), a3Entry('e2', 'The courier collection time is 15:00', { kind: 'fact' }),
    a3Entry('a1', 'Stagger the first pick of the shift', { kind: 'action', owner: 'Omar', due: '2026-12-15' }), a3Entry('a2', 'Ask the courier for a 16:00 collection', { kind: 'action', owner: 'Priya', due: '2026-12-18' }),
    a3Entry('p1', 'Run the new pick order for two weeks', { kind: 'action', owner: 'Dana', due: '2026-12-22' }), a3Entry('r1', 'Check the late-order rate each Monday', { kind: 'measure', target: 5, unit: 'percent' }), ...more];
const a3With = (id, x, list = a3Base()) => list.map(e => e.id === id ? { ...e, def: { ...e.def, metadata: { x_a3: { ...e.def.metadata.x_a3, ...x } } } } : e);
const a3Only = (ids, list = a3Base()) => list.filter(e => !ids.includes(e.id));
a3View('a3-full', 'A complete A3 sheet: a header strip, four sections in the left column, three in the right, each as high as its own content', a3Base(), A3_HEAD);
a3View('a3-header', 'The header strip shows the owner and the date as written, the owner at the left and the date at the right', [a3Sec('s1', 'background', ['f1']), a3Entry('f1', 'Customers have complained about late orders', { kind: 'fact' })], { owner: 'Priya Nair, operations', date: 'First week of December' });
a3View('a3-no-header', 'With no owner and no date there is no header strip and the sections start higher', a3Base());
a3View('a3-kinds', 'The four kinds, each a small word badge; an entry with no kind has no badge; a note, an owner and a due date are drawn under the title', [a3Sec('s1', 'background', ['k1', 'k2', 'k3', 'k4', 'k5']), a3Sec('s2', 'current', []), a3Sec('s3', 'target', []), a3Sec('s4', 'analysis', []), a3Sec('s5', 'countermeasures', []), a3Sec('s6', 'plan', []), a3Sec('s7', 'followup', []),
    a3Entry('k1', 'Customers have complained about late orders', { kind: 'fact', owner: 'Priya' }), a3Entry('k2', 'Orders delivered late', { kind: 'measure', baseline: 18, target: 5, unit: 'percent' }), a3Entry('k3', 'Stagger the first pick of the shift', { kind: 'action', owner: 'Omar', due: '2026-12-15', note: 'Trial on the early shift' }),
    a3Entry('k4', 'Time study on four mornings', { kind: 'evidence' }), a3Entry('k5', 'A thought with no kind')]);
a3View('a3-measure', 'A measure is drawn as written: baseline and target with the unit, a baseline alone, a target alone; no arithmetic', [a3Sec('s1', 'background', []), a3Sec('s2', 'current', ['m1', 'm2']), a3Sec('s3', 'target', ['m3', 'm4']), a3Sec('s4', 'analysis', []), a3Sec('s5', 'countermeasures', []), a3Sec('s6', 'plan', []), a3Sec('s7', 'followup', []),
    a3Entry('m1', 'Time to pick an order', { kind: 'measure', baseline: 12.5, target: 8, unit: 'min' }), a3Entry('m2', 'Orders delivered late', { kind: 'measure', baseline: 18, unit: 'percent' }), a3Entry('m3', 'Time to pick an order', { kind: 'measure', baseline: 12.5, target: 8, unit: 'min' }), a3Entry('m4', 'Orders delivered late', { kind: 'measure', target: 5 })]);
a3View('a3-target-warning', 'A Target section with no measure that has a numeric target is a warning; it is drawn as written', a3With('t1', { target: undefined }), A3_HEAD);
a3View('a3-analysis-warning', 'Countermeasures with an empty Analysis section are a warning; the empty section shows None written', [...a3Only(['s4', 'e1', 'e2']), a3Sec('s4', 'analysis', [])], A3_HEAD);
a3View('a3-owner-warning', 'An action with no owner is a warning; the counts say 1 of 2 and 2 of 3 actions have an owner', [...a3With('a2', { owner: undefined }, a3Only(['s6', 'p1'])), a3Sec('s6', 'plan', ['p1', 'p2', 'p3']), a3Entry('p1', 'Run the new pick order for two weeks', { kind: 'action', owner: 'Dana', due: '2026-12-22' }), a3Entry('p2', 'Tell the pickers about the change', { kind: 'action' }), a3Entry('p3', 'Print the new pick sheet', { kind: 'action', owner: 'Omar' })], A3_HEAD);
a3View('a3-date-error', 'A due date that is not a real date is an error; it is drawn as written', a3With('a1', { due: 'next Friday' }), A3_HEAD);
a3View('a3-number-error', 'A target that is not a number is an error; it is drawn as written', a3With('t1', { target: 'low' }), A3_HEAD);
a3View('a3-no-section', 'A container with no section is an error in a review; it is listed under the sheet and its section is drawn empty', [...a3Only(['s6']), a3Sec('s6', '', ['p1'])], A3_HEAD);
a3View('a3-duplicate', 'Two containers for the same section are an error; their entries are drawn together in the one section', [...a3Base(), a3Sec('s2b', 'current', ['m2']), a3Entry('m2', 'Orders delivered late in the last week', { kind: 'measure', baseline: 22, unit: 'percent' })], A3_HEAD);
a3View('a3-unknown', 'A container that names a section that does not exist is an error; it is listed under the sheet', [...a3Base(), a3Sec('s9', 'results', ['x9']), a3Entry('x9', 'An extra step', { kind: 'action', owner: 'Omar' })], A3_HEAD);
a3View('a3-unplaced', 'An entry in no section is listed under the sheet', a3Base([a3Entry('x1', 'Loose entry')]), A3_HEAD);
a3View('a3-empty', 'A section with no entries, and a section no container names, are warnings; each is drawn with a dashed box saying None written', [a3Sec('s1', 'background', ['f1']), a3Sec('s2', 'current', []), a3Sec('s4', 'analysis', []), a3Sec('s5', 'countermeasures', []), a3Entry('f1', 'Customers have complained about late orders', { kind: 'fact' })], A3_HEAD);
a3View('a3-uneven', 'Section heights follow their content: three entries in Background and Plan, one in the others, so the columns end at different heights', [a3Sec('s1', 'background', ['f1', 'f2', 'f3']), a3Sec('s2', 'current', ['m1']), a3Sec('s3', 'target', ['t1']), a3Sec('s4', 'analysis', ['e1']), a3Sec('s5', 'countermeasures', ['a1']), a3Sec('s6', 'plan', ['p1', 'p2', 'p3']), a3Sec('s7', 'followup', []),
    a3Entry('f1', 'Customers have complained about late orders since September', { kind: 'fact' }), a3Entry('f2', 'The company promises delivery within two days', { kind: 'fact' }), a3Entry('f3', 'Two large customers have threatened to leave', { kind: 'fact' }),
    a3Entry('m1', 'Orders delivered late', { kind: 'measure', baseline: 18, unit: 'percent' }), a3Entry('t1', 'Orders delivered late', { kind: 'measure', baseline: 18, target: 5, unit: 'percent' }), a3Entry('e1', 'Pickers wait for the lift', { kind: 'evidence' }),
    a3Entry('a1', 'Stagger the first pick', { kind: 'action', owner: 'Omar' }), a3Entry('p1', 'Run the new pick order for two weeks', { kind: 'action', owner: 'Dana', due: '2026-12-22' }), a3Entry('p2', 'Review the courier contract', { kind: 'action', owner: 'Priya' }), a3Entry('p3', 'Brief the night shift', { kind: 'action', owner: 'Omar', due: '2026-12-19' })], A3_HEAD);
a3View('a3-long-titles', 'Long titles, notes, owners and due dates wrap at spaces; each section grows with its content', [a3Sec('s1', 'background', ['f1']), a3Sec('s2', 'current', []), a3Sec('s3', 'target', []), a3Sec('s4', 'analysis', []), a3Sec('s5', 'countermeasures', ['a1']), a3Sec('s6', 'plan', []), a3Sec('s7', 'followup', []),
    a3Entry('f1', 'Customers in the north and east regions have complained about late orders every week since the new warehouse opened in September, and two large customers have threatened to leave', { kind: 'fact', note: 'From the complaints log kept by the customer service team since the first of September' }),
    a3Entry('a1', 'Stagger the first pick of the shift so that the pickers do not all wait for the lift at the start of the morning', { kind: 'action', owner: 'Omar Haddad, night shift supervisor, east warehouse', due: '2026-12-15' })], A3_HEAD);
add('a3-note', 'A note stands to the right of the sheet', ['rendering-a3'], { profile: 'a3.sheet@1', elements: [...a3Base(), el('n1', 'note', 'Agreed with the shift leads in March')], relations: [], view: { projection: { options: A3_HEAD } } });
a3View('a3-dark', 'The A3 sheet under the night theme', a3Base(), A3_HEAD); theme('night');

// 56. Force-field analysis (rendering-force-field): a centre box, driving forces at the left, restraining forces at the right, one horizontal arrow per force.
const fSide = (id, side, members, x = {}) => el(id, 'container', side || 'Side', { def: { metadata: { x_force: { ...(side ? { side } : {}), ...x } }, members: members.map(m => ({ id: NS + m })) } });
const fForce = (id, title, x = {}) => el(id, 'object', title, Object.keys(x).length ? { def: { metadata: { x_force: x } } } : {});
const fView = (slug, title, elements, options = FORCE_OPTIONS) => add(slug, title, ['rendering-force-field'], { profile: 'force.field@1', elements, relations: [], view: { projection: { options } } });
const FORCE_OPTIONS = { change: 'Open the shop on Sundays', goal: 'Raise monthly sales by one tenth' };
const forceBase = () => [fSide('s1', 'driving', ['d1', 'd2', 'd3']), fSide('s2', 'restraining', ['r1', 'r2']),
    fForce('d1', 'Many shoppers come to town on Sundays', { score: 4, evidence: 'Footfall count, last six Sundays', note: 'Market day brings visitors' }), fForce('d2', 'The shop across the road already opens', { score: 3, evidence: 'Seen on their window sign' }), fForce('d3', 'Regular customers keep asking for it', { score: 5, evidence: 'Eleven requests in the suggestion box' }),
    fForce('r1', 'Staff want their Sundays free', { score: 4, evidence: 'Survey of the team in October' }), fForce('r2', 'Opening costs extra in wages', { score: 2, evidence: 'Rota drawn up by the manager', note: 'More than on a weekday' })];
const forceWith = (id, x, list = forceBase()) => list.map(e => e.id === id ? { ...e, def: { ...e.def, metadata: { x_force: { ...e.def.metadata.x_force, ...x } } } } : e);
const forceOnly = (ids, list = forceBase()) => list.filter(e => !ids.includes(e.id));
fView('force-full', 'A balanced picture: scored forces on both sides, each arrow drawn with the weight of its score, the counts under each heading', forceBase());
fView('force-weights', 'All five line weights: scores 1 to 5 on the driving side, and no score on the restraining side (drawn with the weight of score 1 and no badge)', [fSide('s1', 'driving', ['d1', 'd2', 'd3', 'd4', 'd5']), fSide('s2', 'restraining', ['r1']),
    ...[1, 2, 3, 4, 5].map(n => fForce('d' + n, 'Force scored ' + n, { score: n, evidence: 'Written down' })), fForce('r1', 'A force with no score', { evidence: 'Written down' })], { change: 'Open the shop on Sundays' });
fView('force-unscored', 'Forces with no scores: every arrow has the same thin weight and no force has a badge', [fSide('s1', 'driving', ['d1', 'd2']), fSide('s2', 'restraining', ['r1', 'r2']), fForce('d1', 'Many shoppers come to town', { evidence: 'Footfall count' }), fForce('d2', 'A rival already opens', { evidence: 'Window sign' }), fForce('r1', 'Staff want Sundays free', { evidence: 'Survey' }), fForce('r2', 'Extra wages', { evidence: 'Rota' })]);
fView('force-mixed', 'Some forces on a side have a score and some do not: a warning, since an unscored force looks weaker; the picture is drawn as written', forceWith('d2', { score: undefined }));
fView('force-uneven', 'An uneven count: three driving forces and one restraining force; the counts say 3 forces and 1 force', forceOnly(['r2']).map(e => e.id === 's2' ? fSide('s2', 'restraining', ['r1']) : e));
fView('force-no-evidence', 'A force with no evidence text is a warning; it is drawn without an Evidence line', forceWith('d2', { evidence: undefined }));
fView('force-score-six', 'A score of 6 is an error; the force is drawn with the weight of score 1 and no badge', forceWith('d3', { score: 6 }));
fView('force-score-decimal', 'A score of 2.5 is an error; the force is drawn with the weight of score 1 and no badge', forceWith('r2', { score: 2.5 }));
fView('force-no-change', 'No change option is a warning in a draft and an error in a review; the centre box says No change written', forceBase(), {});
fView('force-no-side', 'A container with no side is an error in a review; it is listed under the picture and its side is drawn empty', [...forceOnly(['s2', 'r1', 'r2']), fSide('s2', '', ['r1', 'r2']), fForce('r1', 'Staff want their Sundays free', { score: 4, evidence: 'Survey of the team in October' }), fForce('r2', 'Opening costs extra in wages', { score: 2, evidence: 'Rota drawn up by the manager' })]);
fView('force-duplicate-side', 'Two containers for the driving side are an error; their forces are drawn together on the one side', [...forceBase(), fSide('s1b', 'driving', ['d4']), fForce('d4', 'Online orders ask for Sunday delivery', { score: 2, evidence: 'Orders page' })]);
fView('force-unknown-side', 'A container that names a side that does not exist is an error; it is listed under the picture', [...forceBase(), fSide('s9', 'against', ['x9']), fForce('x9', 'A stray force', { score: 1, evidence: 'Hearsay' })]);
fView('force-unplaced', 'A force on no side is listed under the picture', [...forceBase(), fForce('x1', 'Loose force')]);
fView('force-empty', 'A side with no forces is a warning; it shows a dashed box saying None written and the count 0 forces', [fSide('s1', 'driving', ['d1', 'd2']), fSide('s2', 'restraining', []), forceBase()[2], forceBase()[3]]);
fView('force-goal', 'The goal is drawn under the change, in the centre box', forceBase(), { change: 'Open the shop on Sundays', goal: 'Raise monthly sales by one tenth without losing any of the weekday regulars' });
fView('force-long-titles', 'Long titles, notes and evidence wrap at spaces; each force box grows and the picture takes the height of the taller side', [fSide('s1', 'driving', ['d1']), fSide('s2', 'restraining', ['r1']),
    fForce('d1', 'Customers in the north and east of the town have asked for Sunday opening every week since the market moved to Sundays in September', { score: 4, note: 'From the suggestion box kept by the counter staff since the first of September', evidence: 'The suggestion box log, kept by the shop manager and checked by the owner each Monday morning' }), fForce('r1', 'Staff', { score: 2, evidence: 'Survey' })], { change: 'Open the shop on Sundays throughout the whole of the winter season and the spring holidays' });
add('force-note', 'A note stands to the right of the picture', ['rendering-force-field'], { profile: 'force.field@1', elements: [...forceBase(), el('n1', 'note', 'Agreed with the owner in March')], relations: [], view: { projection: { options: FORCE_OPTIONS } } });
fView('force-dark', 'The force field under the night theme', forceBase()); theme('night');

// 57. Interrelationship diagram (rendering-interrelationship): issues as boxes on a circle, an arrow for each declared influence, and the badges out n and in m on every box.
const irIssue = (id, title, x = {}) => el(id, 'object', title, Object.keys(x).length ? { def: { metadata: { x_irel: x } } } : {});
const irLink = (id, from, to, title = '', x = {}) => rel(id, 'sysml.trace', from, to, title, Object.keys(x).length ? { def: { metadata: { x_irel: x } } } : {});
const irView = (slug, title, elements, relations) => add(slug, title, ['rendering-interrelationship'], { profile: 'irel.diagram@1', elements, relations, view: { projection: { options: {} } } });
const IR_FIVE = [irIssue('a', 'Late deliveries'), irIssue('b', 'Staff turnover'), irIssue('c', 'Rushed packing'), irIssue('d', 'Unclear schedules'), irIssue('e', 'Customer complaints')];
const IR_FIVE_LINKS = [irLink('l1', 'b', 'd'), irLink('l2', 'b', 'c'), irLink('l3', 'd', 'c'), irLink('l4', 'd', 'a'), irLink('l5', 'c', 'e'), irLink('l6', 'a', 'e'), irLink('l7', 'b', 'a')];
const irRing = (n) => [Array.from({ length: n }, (_, i) => irIssue('i' + (i + 1), 'Issue ' + (i + 1))), Array.from({ length: n }, (_, i) => irLink('l' + (i + 1), 'i' + (i + 1), 'i' + ((i + 1) % n + 1)))];
irView('irel-five', 'Five issues on the circle with seven influences: the first at the top, the others clockwise, and the badges out n and in m on every box', IR_FIVE, IR_FIVE_LINKS);
irView('irel-two', 'The smallest case: two issues, one above the other, and one influence', [irIssue('a', 'Staff turnover'), irIssue('b', 'Rushed packing')], [irLink('l1', 'a', 'b')]);
irView('irel-twelve', 'Twelve issues, the largest allowed with no warning: each influences the next one', ...irRing(12));
irView('irel-opposite', 'Two issues that influence each other: two separate arcs, each bulging to the right of the way it goes, with a label each', [irIssue('a', 'Staff turnover'), irIssue('b', 'Rushed packing'), irIssue('c', 'Late deliveries')], [irLink('l1', 'a', 'b', 'slower work'), irLink('l2', 'b', 'a', 'stress'), irLink('l3', 'b', 'c')]);
irView('irel-label', 'A label is drawn on its arrow, in a small white box at the middle of the line', IR_FIVE, [irLink('l1', 'b', 'd', 'plans change'), irLink('l2', 'd', 'c'), irLink('l3', 'c', 'e', 'damaged parcels'), irLink('l4', 'a', 'e')]);
irView('irel-orphan', 'An issue with no influence at all is a warning; it is drawn with out 0 and in 0', [...IR_FIVE.slice(0, 4), irIssue('e', 'Parking is full')], [irLink('l1', 'b', 'd'), irLink('l2', 'b', 'c'), irLink('l3', 'd', 'c'), irLink('l4', 'd', 'a')]);
irView('irel-self', 'An influence from an issue to itself is an error; it is not drawn and not counted', IR_FIVE, [...IR_FIVE_LINKS, irLink('l8', 'c', 'c')]);
irView('irel-duplicate', 'The same influence written twice is a warning; it is drawn once and counted once', IR_FIVE, [...IR_FIVE_LINKS, irLink('l8', 'b', 'd')]);
irView('irel-thirteen', 'Thirteen issues are a warning, because the circle is hard to read; the picture is drawn as written', ...irRing(13));
irView('irel-one', 'One issue is a warning; it is drawn in the middle with out 0 and in 0', [irIssue('a', 'Late deliveries')], []);
irView('irel-long-titles', 'Long titles and notes wrap at spaces; each box grows, and the radius follows the tallest box', [irIssue('a', 'Customers in the north and east of the town wait far too long for a reply to a simple question', { note: 'Taken from the complaints log kept by the counter staff since September' }), irIssue('b', 'Staff turnover'), irIssue('c', 'A very long word: internationalisation of the invoicing system'), irIssue('d', 'Short')], [irLink('l1', 'b', 'a'), irLink('l2', 'c', 'a'), irLink('l3', 'd', 'b')]);
irView('irel-issue-note', 'A note on an issue is drawn under its title; a note on an influence is not drawn', [irIssue('a', 'Staff turnover', { note: 'Eight leavers this year' }), irIssue('b', 'Rushed packing'), irIssue('c', 'Late deliveries')], [irLink('l1', 'a', 'b', '', { note: 'New staff pack more slowly' }), irLink('l2', 'b', 'c')]);
add('irel-note', 'A note stands to the right of the picture', ['rendering-interrelationship'], { profile: 'irel.diagram@1', elements: [...IR_FIVE, el('n1', 'note', 'Drawn up with the shift leads in March')], relations: IR_FIVE_LINKS, view: { projection: { options: {} } } });
irView('irel-dark', 'The interrelationship diagram under the night theme', IR_FIVE, IR_FIVE_LINKS); theme('night');

// 58. Process decision program chart (rendering-pdpc): the objective at the top, a row of steps, the failures stacked under each step and the countermeasures under each failure.
const pdNode = (id, kind, title, x = {}) => el(id, 'object', title, { def: { metadata: { x_pdpc: { kind, ...x } } } });
const pdLink = (id, from, to) => rel(id, 'assoc', from, to, '');
const pdView = (slug, title, elements, relations) => add(slug, title, ['rendering-pdpc'], { profile: 'pdpc.chart@1', elements, relations, view: { projection: { options: {} } } });
const PD_TOP = [pdNode('o', 'objective', 'Open the new warehouse on 1 March'), pdNode('s1', 'step', 'Sign the lease'), pdNode('s2', 'step', 'Fit out the racking'), pdNode('s3', 'step', 'Move the stock over a weekend')];
const PD_TOP_LINKS = [pdLink('l1', 'o', 's1'), pdLink('l2', 'o', 's2'), pdLink('l3', 'o', 's3')];
const PD_BASE = [...PD_TOP, pdNode('f1', 'failure', 'The landlord signs late'), pdNode('c1', 'countermeasure', 'Pay the deposit before the final papers', { feasible: 'yes' }), pdNode('f2', 'failure', 'The racking arrives two weeks late'),
    pdNode('c2', 'countermeasure', 'Order from a second supplier now', { feasible: 'yes', note: 'Costs about 8% more' }), pdNode('c3', 'countermeasure', 'Rent loose racking for the first month', { feasible: 'no', note: 'No supplier has enough in stock' }),
    pdNode('f3', 'failure', 'Rain on moving day'), pdNode('c4', 'countermeasure', 'Book a covered loading bay'), pdNode('f4', 'failure', 'Too few people to carry the stock'), pdNode('c5', 'countermeasure', 'Ask a temp agency for six extra workers', { feasible: 'yes' })];
const PD_BASE_LINKS = [...PD_TOP_LINKS, pdLink('l4', 's1', 'f1'), pdLink('l5', 'f1', 'c1'), pdLink('l6', 's2', 'f2'), pdLink('l7', 'f2', 'c2'), pdLink('l8', 'f2', 'c3'), pdLink('l9', 's3', 'f3'), pdLink('l10', 'f3', 'c4'), pdLink('l11', 's3', 'f4'), pdLink('l12', 'f4', 'c5')];
pdView('pdpc-three-steps', 'An objective with three steps in a row, joined by sequence arrows; failures stacked under their step and countermeasures under their failure; the caption counts the nodes', PD_BASE, PD_BASE_LINKS);
pdView('pdpc-feasible', 'The three feasible marks on a countermeasure: a circle for yes, a cross for no, and nothing when it is absent', [PD_TOP[0], PD_TOP[1], pdNode('f1', 'failure', 'The landlord signs late'), pdNode('c1', 'countermeasure', 'Pay the deposit early', { feasible: 'yes' }), pdNode('c2', 'countermeasure', 'Change the landlord', { feasible: 'no' }), pdNode('c3', 'countermeasure', 'Ask the bank for a letter')], [pdLink('l1', 'o', 's1'), pdLink('l2', 's1', 'f1'), pdLink('l3', 'f1', 'c1'), pdLink('l4', 'f1', 'c2'), pdLink('l5', 'f1', 'c3')]);
pdView('pdpc-no-failures', 'A step with no failure under it is not reported: the chart does not say the list is complete, and its count reads 0', [...PD_TOP, pdNode('f1', 'failure', 'The landlord signs late'), pdNode('c1', 'countermeasure', 'Pay the deposit early', { feasible: 'yes' })], [...PD_TOP_LINKS, pdLink('l4', 's1', 'f1'), pdLink('l5', 'f1', 'c1')]);
pdView('pdpc-uncovered', 'A failure with no countermeasure is a warning; it is drawn as written', [...PD_TOP, pdNode('f1', 'failure', 'The landlord signs late'), pdNode('f2', 'failure', 'The racking arrives two weeks late'), pdNode('c2', 'countermeasure', 'Order from a second supplier now')], [...PD_TOP_LINKS, pdLink('l4', 's1', 'f1'), pdLink('l5', 's2', 'f2'), pdLink('l6', 'f2', 'c2')]);
pdView('pdpc-straight', 'A countermeasure linked straight to a step is an error; it stands in the extra column and its link is a dashed red line', [...PD_TOP, pdNode('f1', 'failure', 'The landlord signs late'), pdNode('c1', 'countermeasure', 'Pay the deposit early')], [...PD_TOP_LINKS, pdLink('l4', 's1', 'f1'), pdLink('l5', 's2', 'c1')]);
pdView('pdpc-two-parents', 'A node with two parents is an error; it hangs under the first step and both links are drawn', [...PD_TOP, pdNode('f1', 'failure', 'The supplier changes the price'), pdNode('c1', 'countermeasure', 'Agree a fixed price in writing')], [...PD_TOP_LINKS, pdLink('l4', 's1', 'f1'), pdLink('l5', 's2', 'f1'), pdLink('l6', 'f1', 'c1')]);
pdView('pdpc-cycle', 'Links that go round in a circle are an error; the drawing still finishes', [PD_TOP[0], PD_TOP[1], PD_TOP[2], pdNode('f1', 'failure', 'The landlord signs late')], [pdLink('l1', 'o', 's1'), pdLink('l2', 's1', 's2'), pdLink('l3', 's2', 's1'), pdLink('l4', 's1', 'f1')]);
pdView('pdpc-two-objectives', 'Two objectives are an error; the first stands at the top and the second in the extra column', [...PD_TOP.slice(0, 2), pdNode('o2', 'objective', 'Keep the old warehouse open'), pdNode('s9', 'step', 'Keep the old lease')], [pdLink('l1', 'o', 's1'), pdLink('l2', 'o2', 's9')]);
pdView('pdpc-no-objective', 'No objective is a warning while drafting and an error in a review; the steps are drawn in a row', PD_TOP.slice(1), []);
pdView('pdpc-feasible-warning', 'A feasible mark on a step, or a word other than yes or no, is a warning; neither is drawn', [PD_TOP[0], pdNode('s1', 'step', 'Sign the lease', { feasible: 'yes' }), pdNode('f1', 'failure', 'The landlord signs late'), pdNode('c1', 'countermeasure', 'Pay the deposit early', { feasible: 'maybe' })], [pdLink('l1', 'o', 's1'), pdLink('l2', 's1', 'f1'), pdLink('l3', 'f1', 'c1')]);
pdView('pdpc-orphan', 'A node with no parent is a warning; it is drawn in the extra column, followed by what hangs under it', [...PD_TOP, pdNode('f1', 'failure', 'The landlord signs late'), pdNode('c1', 'countermeasure', 'Pay the deposit early'), pdNode('f9', 'failure', 'The van breaks down'), pdNode('c9', 'countermeasure', 'Hire a second van')], [...PD_TOP_LINKS, pdLink('l4', 's1', 'f1'), pdLink('l5', 'f1', 'c1'), pdLink('l6', 'f9', 'c9')]);
pdView('pdpc-long-titles', 'Long titles and notes wrap at spaces inside boxes of fixed width; each box grows, and the rows start below the tallest step', [pdNode('o', 'objective', 'Open the new regional warehouse in the north of the city on the first of March with all the stock moved', { note: 'Agreed by the board in November' }), pdNode('s1', 'step', 'Sign the lease for the building and the car park behind it', { note: 'Legal has the draft' }), pdNode('s2', 'step', 'Fit out'),
    pdNode('f1', 'failure', 'The landlord signs the papers more than two weeks after the date we agreed with the bank', { note: 'Happened with the last site' }), pdNode('c1', 'countermeasure', 'Pay the deposit before the final papers are ready and ask the bank for a letter', { feasible: 'yes', note: 'Needs the finance director to approve' }), pdNode('f2', 'failure', 'Short')],
    [pdLink('l1', 'o', 's1'), pdLink('l2', 'o', 's2'), pdLink('l3', 's1', 'f1'), pdLink('l4', 'f1', 'c1'), pdLink('l5', 's1', 'f2')]);
pdView('pdpc-small', 'The smallest chart: an objective and one step', [PD_TOP[0], PD_TOP[1]], [pdLink('l1', 'o', 's1')]);
add('pdpc-note', 'A note stands to the right of the picture', ['rendering-pdpc'], { profile: 'pdpc.chart@1', elements: [...PD_BASE, el('n1', 'note', 'Drawn up with the site manager in February')], relations: PD_BASE_LINKS, view: { projection: { options: {} } } });
pdView('pdpc-dark', 'The process decision program chart under the night theme', PD_BASE, PD_BASE_LINKS); theme('night');

// 59. Product backlog (rendering-backlog): a header band with the product goal, then the items in the order written as numbered rows, grouped under the sprint they were selected into and then "Backlog".
const blItem = (id, title, x = {}) => el(id, 'object', title, Object.keys(x).length ? { def: { metadata: { x_backlog: x } } } : {});
const BL_GOAL = { product_goal: 'Shoppers can find, buy and track an order without help' };
const blView = (slug, title, elements, options = BL_GOAL) => add(slug, title, ['rendering-backlog'], { profile: 'backlog.list@1', elements, relations: [], view: { projection: { options } } });
const BL_FIVE = [blItem('i1', 'Pay with a saved card', { size: '5', ready: 'yes' }), blItem('i2', 'Email a receipt after payment', { size: '2', ready: 'yes' }), blItem('i3', 'Track a parcel from the order page', { size: '8', ready: 'no' }), blItem('i4', 'Search the shop by colour', { size: '3', ready: 'yes' }), blItem('i5', 'Keep a wish list', { size: '13' })];
blView('backlog-plain', 'A plain backlog: a product goal and five items in priority order, numbered, with a size badge and a ready mark; one Backlog heading counts the items', BL_FIVE);
blView('backlog-scales', 'Sizes are drawn as written, in any scale: story points on some items, T-shirt sizes on others, and a long size cut with an ellipsis', [blItem('i1', 'Pay with a saved card', { size: '5' }), blItem('i2', 'Email a receipt', { size: 'S' }), blItem('i3', 'Track a parcel', { size: 'XL' }), blItem('i4', 'Search by colour', { size: '3 to 5 points' }), blItem('i5', 'Keep a wish list', { size: 'Needs a spike before anyone can say how big this really is' }), blItem('i6', 'Print a label')]);
blView('backlog-ready', 'The ready mark: a tick for yes, an open circle for no, and nothing when it is absent', [blItem('i1', 'Ready to start', { ready: 'yes' }), blItem('i2', 'Not ready yet', { ready: 'no' }), blItem('i3', 'No judgement written')]);
blView('backlog-sprint', 'Items selected into a sprint are drawn together under its name, with the sprint goal in the header; the items that are not selected follow under Backlog, and the rank numbers run on', [blItem('i1', 'Pay with a saved card', { size: '5', ready: 'yes', sprint: 'Sprint 12' }), blItem('i2', 'Email a receipt after payment', { size: '2', ready: 'yes', sprint: 'Sprint 12' }), ...BL_FIVE.slice(2)], { ...BL_GOAL, sprint_goal: 'Customers can pay with a saved card' });
blView('backlog-two-sprints', 'Two sprints: the groups follow the order the sprint names first appear, then Backlog; each heading counts its own items', [blItem('i1', 'Pay with a saved card', { size: '5', ready: 'yes', sprint: 'Sprint 12' }), blItem('i2', 'Email a receipt after payment', { size: '2', ready: 'yes', sprint: 'Sprint 12' }), blItem('i3', 'Track a parcel from the order page', { size: '8', ready: 'yes', sprint: 'Sprint 13' }), blItem('i4', 'Search the shop by colour', { size: '3', ready: 'yes', sprint: 'Sprint 13' }), blItem('i5', 'Show stock on the product page', { size: '3', ready: 'yes', sprint: 'Sprint 13' }), blItem('i6', 'Keep a wish list', { size: '13' })]);
blView('backlog-rank-order', 'The rank is the written position: an item written after an unselected one keeps its own number although it is drawn in the sprint group above', [blItem('i1', 'Keep a wish list', { size: '13' }), blItem('i2', 'Pay with a saved card', { size: '5', ready: 'yes', sprint: 'Sprint 12' }), blItem('i3', 'Search the shop by colour', { size: '3' }), blItem('i4', 'Email a receipt after payment', { size: '2', ready: 'yes', sprint: 'Sprint 12' })]);
blView('backlog-not-ready-selected', 'An item selected into a sprint that is not ready is a warning: the ready mark is no, or absent; the picture is the same', [blItem('i1', 'Pay with a saved card', { size: '5', ready: 'yes', sprint: 'Sprint 12' }), blItem('i2', 'Track a parcel', { size: '8', ready: 'no', sprint: 'Sprint 12' }), blItem('i3', 'Search the shop by colour', { size: '3', sprint: 'Sprint 12' })]);
blView('backlog-no-goal', 'No product goal is a warning while drafting and an error in a review; the band is dashed and says so', BL_FIVE.slice(0, 2), {});
blView('backlog-empty', 'No items is a warning; a dashed box says so (the note stands to the right)', [el('n1', 'note', 'Items are added after the workshop')]);
blView('backlog-bad-ready', 'A ready that is neither yes nor no is a warning; it draws no mark', [blItem('i1', 'Pay with a saved card', { ready: 'maybe' }), blItem('i2', 'Email a receipt', { ready: 'yes' })]);
blView('backlog-duplicate', 'Two items with the same title are a warning; both are drawn', [blItem('i1', 'Email a receipt', { size: '2' }), blItem('i2', 'Search the shop by colour', { size: '3' }), blItem('i3', 'Email a receipt', { size: '3' })]);
blView('backlog-details', 'The owner, the refinement note and the evidence are drawn in small type under the title, in that order, as written', [blItem('i1', 'Pay with a saved card', { size: '5', ready: 'yes', owner: 'Dana', note: 'Card details stay with the payment provider', evidence: 'Support tickets 410 to 436' }), blItem('i2', 'Track a parcel from the order page', { size: '8', ready: 'no', note: "Waiting for the courier's data feed", evidence: 'Courier call, 3 March' }), blItem('i3', 'Email a receipt', { owner: 'Sam' })]);
blView('backlog-long-titles', 'Long titles, notes, goals and sprint names wrap at spaces; each row grows with its lines and a long heading grows with its lines', [blItem('i1', 'Let a shopper who is not signed in finish an order by giving only an email address and a delivery address', { size: '8', ready: 'yes', sprint: 'The third sprint of the spring release, after the audit of the payment pages', owner: 'Dana Whitfield-Okafor', note: 'The payment provider asked for a written description of how the address is stored', evidence: 'Notes of the call with the provider, kept in the shared folder for the release' }), blItem('i2', 'Short')],
    { product_goal: 'Shoppers in every region can find what they want, pay in their own currency and follow the order to their door without calling anyone', sprint_goal: 'A shopper can check out as a guest and still receive every email about the order' });
add('backlog-note', 'A note stands to the right of the picture', ['rendering-backlog'], { profile: 'backlog.list@1', elements: [...BL_FIVE, el('n1', 'note', 'Reordered with the shop owner in March')], relations: [], view: { projection: { options: BL_GOAL } } });
blView('backlog-dark', 'The product backlog under the night theme', [blItem('i1', 'Pay with a saved card', { size: '5', ready: 'yes', sprint: 'Sprint 12', owner: 'Dana', note: 'Card details stay with the payment provider' }), blItem('i2', 'Email a receipt after payment', { size: '2', ready: 'yes', sprint: 'Sprint 12' }), ...BL_FIVE.slice(2)], { ...BL_GOAL, sprint_goal: 'Customers can pay with a saved card' }); theme('night');

// 60. Daily progress inspection (rendering-daily): a header band with the sprint goal and the day, then three columns of cards (work in progress, impediments, updates), links from impediments to work items, and a caption.
const dyItem = (id, kind, title, x = {}) => el(id, 'object', title, { def: { metadata: { x_daily: { kind, ...x } } } });
const dyLink = (id, from, to) => rel(id, 'assoc', from, to, '');
const DY_OPTIONS = { sprint_goal: 'Customers can pay with a saved card', day: 'Day 4 of 10' };
const dyView = (slug, title, elements, relations = [], options = DY_OPTIONS) => add(slug, title, ['rendering-daily'], { profile: 'daily.board@1', elements, relations, view: { projection: { options } } });
const DY_FULL = [dyItem('w1', 'work', 'Saved card form', { state: 'in progress', owner: 'Dana' }), dyItem('w2', 'work', 'Receipt email', { state: 'waiting for review', owner: 'Sam', note: 'Wording is with support' }), dyItem('w3', 'work', 'Refund screen', { state: 'not started' }),
    dyItem('i1', 'impediment', 'Payment sandbox is down', { status: 'open', raised: 'Day 3', owner: 'Dana' }), dyItem('i2', 'impediment', 'Test licence expired', { status: 'resolved', raised: 'Day 2' }),
    dyItem('u1', 'update', 'Plan changed to a smaller first step', { note: 'Agreed with the product owner' }), dyItem('u2', 'update', 'Support will test the receipt wording', { owner: 'Sam' })];
dyView('daily-full', 'A full board: the sprint goal and the day in the header, three work items, an open and a resolved impediment and two updates in their columns; the caption counts them', DY_FULL);
dyView('daily-link', 'Impediments linked to the work items they block: a plain line between each pair of cards; the lines run between the facing edges of the cards', DY_FULL, [dyLink('l1', 'i1', 'w1'), dyLink('l2', 'i2', 'w2'), dyLink('l3', 'i1', 'w3')]);
dyView('daily-empty-column', 'An empty column is drawn and is not a diagnostic: no impediments today', [DY_FULL[0], DY_FULL[1], DY_FULL[5]]);
dyView('daily-no-goal', 'No sprint goal is a warning while drafting and an error in a review; the band is dashed and says so', [DY_FULL[0], DY_FULL[3]], [], { day: 'Day 1 of 10' });
dyView('daily-no-kind', 'An entry with no kind is a warning while drafting and an error in a review; it stands in a dashed column Unsorted after the three, and the caption does not count it', [DY_FULL[0], el('x1', 'object', 'Something nobody sorted yet'), DY_FULL[5]]);
dyView('daily-unknown-kind', 'A kind that is not work, impediment or update is an error; the entry stands in the column Unsorted', [DY_FULL[0], dyItem('x1', 'standup', 'Said at the stand-up'), DY_FULL[5]]);
dyView('daily-status-on-work', 'A status on something that is not an impediment is a warning; it draws no mark', [dyItem('w1', 'work', 'Saved card form', { state: 'in progress', status: 'open' }), DY_FULL[3]]);
dyView('daily-bad-status', 'A status other than open or resolved is a warning; it draws no mark', [dyItem('i1', 'impediment', 'Payment sandbox is down', { status: 'stuck', raised: 'Day 3' }), DY_FULL[4], DY_FULL[0]]);
dyView('daily-bad-link', 'A link that does not run from an impediment to a work item is an error; it is drawn dashed and red', [DY_FULL[0], DY_FULL[3], DY_FULL[5]], [dyLink('l1', 'w1', 'i1'), dyLink('l2', 'i1', 'u1')]);
dyView('daily-stale', 'An open impediment with no raised text is a warning; the card shows Open and no date', [dyItem('i1', 'impediment', 'Payment sandbox is down', { status: 'open' }), dyItem('i2', 'impediment', 'Test licence expired', { status: 'open', raised: 'Day 2' }), DY_FULL[0]]);
dyView('daily-owners', 'Owners, states and notes are drawn exactly as written, in small type under the title; nobody is assigned', [dyItem('w1', 'work', 'Saved card form', { state: 'in progress', owner: 'Dana and Sam', note: 'Pairing until Thursday' }), dyItem('w2', 'work', 'Receipt email', { owner: 'Sam' }), dyItem('u1', 'update', 'Support will test the receipt wording', { owner: 'Priya' })]);
dyView('daily-long-titles', 'Long titles, states, notes and a long goal wrap at spaces; each card grows with its lines and the columns are as tall as the tallest', [dyItem('w1', 'work', 'Let a shopper who is not signed in finish an order by giving only an email address and a delivery address', { state: 'in progress, but the address form is not finished', owner: 'Dana Whitfield-Okafor', note: 'The payment provider asked for a written description of how the address is stored' }), dyItem('w2', 'work', 'Short'), dyItem('i1', 'impediment', 'The staging server has been unavailable since the certificate was renewed on Monday', { status: 'open', raised: 'Day 3 of 10, found at the morning check' })],
    [], { sprint_goal: 'A shopper can check out as a guest and still receive every email about the order, in their own language and currency', day: 'Day 4 of 10' });
dyView('daily-many', 'Many entries stack down their column with a gap of 8; the other columns stay as tall as the longest', [...Array.from({ length: 6 }, (_, i) => dyItem('w' + (i + 1), 'work', 'Work item ' + (i + 1), { state: i % 2 ? 'in progress' : 'not started' })), DY_FULL[3], DY_FULL[5]]);
add('daily-note', 'A note stands to the right of the picture', ['rendering-daily'], { profile: 'daily.board@1', elements: [...DY_FULL, el('n1', 'note', 'Stand-up moved to 9:30 for the week')], relations: [dyLink('l1', 'i1', 'w1')], view: { projection: { options: DY_OPTIONS } } });
dyView('daily-dark', 'The daily progress inspection under the night theme', DY_FULL, [dyLink('l1', 'i1', 'w1')]); theme('night');

// 61. Sprint review sheet (rendering-review): a header band with the sprint goal and the sprint label, then four columns of cards (evidence, outcomes, feedback, proposed backlog changes), links from evidence to an outcome and from feedback to a change, and a caption.
const rvItem = (id, kind, title, x = {}) => el(id, 'object', title, { def: { metadata: { x_review: { kind, ...x } } } });
const rvLink = (id, from, to) => rel(id, 'assoc', from, to, '');
const RV_OPTIONS = { sprint_goal: 'Customers can pay with a saved card', sprint: 'Sprint 7' };
const rvView = (slug, title, elements, relations = [], options = RV_OPTIONS) => add(slug, title, ['rendering-review'], { profile: 'review.sheet@1', elements, relations, view: { projection: { options } } });
const RV_FULL = [rvItem('e1', 'evidence', 'Saved card paid in the demo', { source: 'Live demo' }), rvItem('e2', 'evidence', 'Test report for the receipt email', { source: 'Support team' }),
    rvItem('o1', 'outcome', 'A saved card can pay for an order', { note: 'Refunds are not part of this outcome' }), rvItem('o2', 'outcome', 'Receipt email is sent after payment'),
    rvItem('f1', 'feedback', 'The receipt wording is confusing', { source: 'Shop owner' }), rvItem('f2', 'feedback', 'Customers want to delete a saved card', { source: 'Customer interview' }),
    rvItem('c1', 'change', 'Rewrite the receipt wording', { status: 'accepted' }), rvItem('c2', 'change', 'Add a screen to delete a saved card', { status: 'proposed', note: 'Needs sizing' }), rvItem('c3', 'change', 'Support more card brands', { status: 'declined' })];
const RV_SUPPORT = [rvLink('s1', 'e1', 'o1'), rvLink('s2', 'e2', 'o2')];
rvView('review-full', 'A full review: the sprint goal and the sprint label in the header, evidence, outcomes with evidence linked, feedback and changes with each status in their columns; the caption counts them', RV_FULL, RV_SUPPORT);
rvView('review-link', 'Evidence linked to outcomes and feedback linked to changes: a plain line between each pair of cards, between the facing edges of the cards', RV_FULL, [...RV_SUPPORT, rvLink('l1', 'f1', 'c1'), rvLink('l2', 'f2', 'c2'), rvLink('l3', 'f2', 'c3')]);
rvView('review-empty-column', 'An empty column is drawn and is not a diagnostic: no feedback was received', [RV_FULL[0], RV_FULL[2], RV_FULL[6]], [rvLink('s1', 'e1', 'o1')]);
rvView('review-no-goal', 'No sprint goal is a warning while drafting and an error in a review; the band is dashed and says so', [RV_FULL[0], RV_FULL[2]], [rvLink('s1', 'e1', 'o1')], { sprint: 'Sprint 7' });
rvView('review-no-kind', 'An entry with no kind is a warning while drafting and an error in a review; it stands in a dashed column Unsorted after the four, and the caption does not count it', [RV_FULL[0], el('x1', 'object', 'Something nobody sorted yet'), RV_FULL[6]]);
rvView('review-unknown-kind', 'A kind that is not evidence, outcome, feedback or change is an error; the entry stands in the column Unsorted', [RV_FULL[0], rvItem('x1', 'demo', 'Shown at the end of the sprint'), RV_FULL[4]]);
rvView('review-status-on-feedback', 'A status on something that is not a change is a warning; it is not drawn', [rvItem('f1', 'feedback', 'The receipt wording is confusing', { source: 'Shop owner', status: 'accepted' }), RV_FULL[6]]);
rvView('review-bad-status', 'A status other than proposed, accepted or declined is a warning; it is not drawn', [rvItem('c1', 'change', 'Rewrite the receipt wording', { status: 'maybe' }), RV_FULL[7], RV_FULL[4]]);
rvView('review-bad-link', 'A link between any other pair of kinds is an error; it is drawn dashed and red', [RV_FULL[0], RV_FULL[2], RV_FULL[4], RV_FULL[6]], [rvLink('s1', 'e1', 'o1'), rvLink('l1', 'c1', 'f1'), rvLink('l2', 'o1', 'c1')]);
rvView('review-no-evidence', 'An outcome with no evidence linked to it is a warning: outcome claimed without linked evidence; the card is drawn as any other', [RV_FULL[0], RV_FULL[2], RV_FULL[3]], [rvLink('s1', 'e1', 'o1')]);
rvView('review-sources', 'Sources and notes are drawn exactly as written, in small type under the title; nothing says who attended', [rvItem('e1', 'evidence', 'Saved card paid in the demo', { source: 'Live demo, run by Dana and Sam', note: 'Shown on the staging shop' }), rvItem('f1', 'feedback', 'The receipt wording is confusing', { source: 'Shop owner' }), rvItem('f2', 'feedback', 'Checkout feels quick', { source: 'Three customers' })]);
rvView('review-long-titles', 'Long titles, sources, notes and a long goal wrap at spaces; each card grows with its lines and the columns are as tall as the tallest', [rvItem('e1', 'evidence', 'A shopper who is not signed in finished an order by giving only an email address and a delivery address', { source: 'Recorded demonstration to the shop owner and two customers', note: 'The payment provider asked for a written description of how the address is stored' }), rvItem('o1', 'outcome', 'Short'), rvItem('c1', 'change', 'Ask the payment provider whether a delivery address can be stored with the order instead of with the card', { status: 'proposed' })],
    [], { sprint_goal: 'A shopper can check out as a guest and still receive every email about the order, in their own language and currency', sprint: 'Sprint 7' });
rvView('review-many', 'Many entries stack down their column with a gap of 8; the other columns stay as tall as the longest', [...Array.from({ length: 6 }, (_, i) => rvItem('f' + (i + 1), 'feedback', 'Feedback item ' + (i + 1), { source: i % 2 ? 'Shop owner' : 'Customer' })), RV_FULL[0], RV_FULL[6]]);
add('review-note', 'A note stands to the right of the picture', ['rendering-review'], { profile: 'review.sheet@1', elements: [...RV_FULL, el('n1', 'note', 'Review held with the shop owner on Friday')], relations: RV_SUPPORT, view: { projection: { options: RV_OPTIONS } } });
rvView('review-dark', 'The sprint review sheet under the night theme', RV_FULL, [...RV_SUPPORT, rvLink('l1', 'f1', 'c1')]); theme('night');

// 62. Retrospective board (rendering-retro): a header band with the sprint label, then four columns of cards (prompts, contributions, themes, actions), links from a contribution to a prompt or a theme and from a theme to an action, and a caption.
const rtItem = (id, kind, title, x = {}) => el(id, 'object', title, { def: { metadata: { x_retro: { kind, ...x } } } });
const rtLink = (id, from, to) => rel(id, 'assoc', from, to, '');
const RT_OPTIONS = { sprint: 'Sprint 7' };
const rtView = (slug, title, elements, relations = [], options = RT_OPTIONS) => add(slug, title, ['rendering-retro'], { profile: 'retro.board@1', elements, relations, view: { projection: { options } } });
const RT_FULL = [rtItem('p1', 'prompt', 'What went well?'), rtItem('p2', 'prompt', 'What should we change?'),
    rtItem('c1', 'contribution', 'Pairing on the payment code was a big help', { author: 'Priya' }), rtItem('c2', 'contribution', 'Code reviews waited two days for a reply', { author: 'anonymous' }), rtItem('c3', 'contribution', 'The handover notes left out the test accounts', { author: 'Tom', note: 'Raised again from Sprint 5' }),
    rtItem('t1', 'theme', 'Working together'), rtItem('t2', 'theme', 'Review speed'),
    rtItem('a1', 'action', 'Pair on every payment story', { owner: 'Priya', due: '2027-01-15', status: 'done', followup: 'Started in Sprint 8' }), rtItem('a2', 'action', 'Set up a review rota', { owner: 'Tom', status: 'open' }), rtItem('a3', 'action', 'Write a handover checklist', { status: 'dropped' })];
const RT_LINKS = [rtLink('l1', 'c1', 'p1'), rtLink('l2', 'c2', 'p2'), rtLink('l3', 'c3', 'p2'), rtLink('l4', 'c1', 't1'), rtLink('l5', 'c2', 't2'), rtLink('l6', 't1', 'a1'), rtLink('l7', 't2', 'a2')];
rtView('retro-full', 'A full retrospective: the sprint label in the header, prompts, contributions linked to prompts and themes, themes linked to actions, actions with each status; the caption counts them', RT_FULL, RT_LINKS);
rtView('retro-anonymous', 'An author called anonymous is drawn as written and nothing more: no marker, no diagnostic', [RT_FULL[0], rtItem('c1', 'contribution', 'Code reviews waited two days for a reply', { author: 'anonymous' }), rtItem('c2', 'contribution', 'Pairing helped', { author: 'Priya' })], [rtLink('l1', 'c1', 'p1'), rtLink('l2', 'c2', 'p1')]);
rtView('retro-action-owner', 'An action shows its status, owner and due text as written; the due text is never computed', [RT_FULL[1], RT_FULL[3], RT_FULL[6], rtItem('a1', 'action', 'Set up a review rota', { owner: 'Tom', due: 'before the next planning', status: 'open' })], [rtLink('l1', 'c2', 'p2'), rtLink('l2', 'c2', 't2'), rtLink('l3', 't2', 'a1')]);
rtView('retro-no-owner', 'An open action with no owner is a warning; the card is drawn as any other', [RT_FULL[1], RT_FULL[3], RT_FULL[6], rtItem('a1', 'action', 'Set up a review rota', { status: 'open' })], [rtLink('l1', 'c2', 'p2'), rtLink('l2', 'c2', 't2'), rtLink('l3', 't2', 'a1')]);
rtView('retro-done-no-followup', 'A done action with no follow-up is a warning: claimed done without a recorded follow-up', [RT_FULL[0], RT_FULL[2], RT_FULL[5], rtItem('a1', 'action', 'Pair on every payment story', { owner: 'Priya', status: 'done' })], [rtLink('l1', 'c1', 'p1'), rtLink('l2', 'c1', 't1'), rtLink('l3', 't1', 'a1')]);
rtView('retro-done-followup', 'A done action with a follow-up shows the follow-up text as written; there is no warning', [RT_FULL[0], RT_FULL[2], RT_FULL[5], RT_FULL[7]], [rtLink('l1', 'c1', 'p1'), rtLink('l2', 'c1', 't1'), rtLink('l3', 't1', 'a1')]);
rtView('retro-theme-empty', 'A theme with no contributions linked into it is a warning; the card is drawn as any other', [RT_FULL[0], RT_FULL[2], RT_FULL[5], RT_FULL[6]], [rtLink('l1', 'c1', 'p1'), rtLink('l2', 'c1', 't1')]);
rtView('retro-bad-link', 'A link in the wrong direction, or between another pair of kinds, is an error; it is drawn dashed and red', [RT_FULL[0], RT_FULL[2], RT_FULL[5], RT_FULL[7]], [rtLink('l1', 'c1', 'p1'), rtLink('l2', 'c1', 't1'), rtLink('l3', 't1', 'a1'), rtLink('l4', 'p1', 'c1'), rtLink('l5', 'a1', 'c1')]);
rtView('retro-unknown-kind', 'A kind that is not prompt, contribution, theme or action is an error; the entry stands in the column Unsorted', [RT_FULL[0], rtItem('x1', 'vote', 'Three people agreed with this'), RT_FULL[2]], [rtLink('l1', 'c1', 'p1')]);
rtView('retro-no-kind', 'An entry with no kind is a warning while drafting and an error in a review; it stands in a dashed column Unsorted after the four, and the caption does not count it', [RT_FULL[0], el('x1', 'object', 'Something nobody sorted yet'), RT_FULL[2]], [rtLink('l1', 'c1', 'p1')]);
rtView('retro-bad-status', 'A status other than open, done or dropped is a warning; it is not drawn', [rtItem('a1', 'action', 'Set up a review rota', { owner: 'Tom', status: 'maybe' }), rtItem('a2', 'action', 'Write a handover checklist', { owner: 'Tom', status: 'open' }), RT_FULL[2]]);
rtView('retro-empty-column', 'An empty column is drawn and is not a diagnostic: no themes were grouped yet', [RT_FULL[0], RT_FULL[2], RT_FULL[3]], [rtLink('l1', 'c1', 'p1')]);
rtView('retro-long-titles', 'Long titles, authors, owners, follow-ups and notes wrap at spaces; each card grows with its lines and the columns are as tall as the tallest', [rtItem('p1', 'prompt', 'What slowed the team down enough that we noticed it during the sprint, and what could we change about it?'), rtItem('c1', 'contribution', 'A shopper who is not signed in finished an order by giving only an email address and a delivery address', { author: 'Priya and the support team', note: 'The payment provider asked for a written description of how the address is stored' }), rtItem('t1', 'theme', 'Short'),
    rtItem('a1', 'action', 'Ask the payment provider whether a delivery address can be stored with the order instead of with the card', { owner: 'Tom, with help from the shop owner', due: 'before the next planning meeting', status: 'done', followup: 'The provider confirmed in writing that the address can be stored with the order' })]);
rtView('retro-many', 'Many entries stack down their column with a gap of 8; the other columns stay as tall as the longest', [...Array.from({ length: 6 }, (_, i) => rtItem('c' + (i + 1), 'contribution', 'Contribution ' + (i + 1), { author: i % 2 ? 'Tom' : 'Priya' })), RT_FULL[0], RT_FULL[7]]);
add('retro-note', 'A note stands to the right of the picture', ['rendering-retro'], { profile: 'retro.board@1', elements: [...RT_FULL, el('n1', 'note', 'Retrospective held on Friday afternoon')], relations: RT_LINKS, view: { projection: { options: RT_OPTIONS } } });
rtView('retro-dark', 'The retrospective board under the night theme', RT_FULL, RT_LINKS); theme('night');

// 63. Definition of Done sheet (rendering-dod): a header band with the version and the increment label, then three columns of cards (scope, criteria, evidence), links from evidence and from scope to criteria, the author's tick or open box on a criterion, and a caption.
const ddItem = (id, kind, title, x = {}) => el(id, 'object', title, { def: { metadata: { x_dod: { kind, ...x } } } });
const ddLink = (id, from, to) => rel(id, 'assoc', from, to, '');
const DD_OPTIONS = { version: '3.2', increment: 'Release 12' };
const ddView = (slug, title, elements, relations = [], options = DD_OPTIONS) => add(slug, title, ['rendering-dod'], { profile: 'dod.sheet@1', elements, relations, view: { projection: { options } } });
const DD_FULL = [ddItem('s1', 'scope', 'Express checkout'), ddItem('s2', 'scope', 'Refund by email', { note: 'Added late in the sprint' }),
    ddItem('c1', 'criterion', 'Automated tests pass', { checked: 'yes' }), ddItem('c2', 'criterion', 'A second person reviewed the change', { checked: 'yes' }), ddItem('c3', 'criterion', 'Help pages are updated', { checked: 'no' }), ddItem('c4', 'criterion', 'Checked with a screen reader'),
    ddItem('e1', 'evidence', 'Test run 482 passed', { source: 'build server, run 482' }), ddItem('e2', 'evidence', 'Review comments resolved', { source: 'pull request 311' })];
const DD_LINKS = [ddLink('l1', 's1', 'c1'), ddLink('l2', 's2', 'c1'), ddLink('l3', 's1', 'c2'), ddLink('l4', 'e1', 'c1'), ddLink('l5', 'e2', 'c2')];
ddView('dod-full', 'A full sheet: the version and increment in the header, scope items, criteria with a ticked box, an open box and no mark, evidence with its source; the caption counts them', DD_FULL, DD_LINKS);
ddView('dod-checked-evidence', 'A criterion the author marked checked, with evidence linked to it: a ticked box and no warning', [DD_FULL[2], DD_FULL[6]], [ddLink('l1', 'e1', 'c1')]);
ddView('dod-checked-no-evidence', 'A criterion marked checked with no evidence linked to it is a warning, checked without recorded evidence; the card is drawn as any other', [DD_FULL[0], DD_FULL[2]], [ddLink('l1', 's1', 'c1')]);
ddView('dod-unchecked', 'An open box for no and no mark when nothing was written; neither is a diagnostic', [DD_FULL[4], DD_FULL[5], DD_FULL[2], DD_FULL[6]], [ddLink('l1', 'e1', 'c1')]);
ddView('dod-scope-links', 'Scope items linked to the criteria they are checked against: plain lines from the Scope column to the Criteria column', [DD_FULL[0], DD_FULL[1], DD_FULL[2], DD_FULL[3], DD_FULL[7]], [ddLink('l1', 's1', 'c1'), ddLink('l2', 's1', 'c2'), ddLink('l3', 's2', 'c2'), ddLink('l4', 'e2', 'c2')]);
ddView('dod-bad-link', 'A link in the wrong direction, or between another pair of kinds, is an error; it is drawn dashed and red', [DD_FULL[0], DD_FULL[2], DD_FULL[6]], [ddLink('l1', 's1', 'c1'), ddLink('l2', 'e1', 'c1'), ddLink('l3', 'c1', 'e1'), ddLink('l4', 'c1', 's1'), ddLink('l5', 's1', 'e1')]);
ddView('dod-unknown-kind', 'A kind that is not scope, criterion or evidence is an error; the entry stands in the column Unsorted', [DD_FULL[0], ddItem('x1', 'verdict', 'Ready to release'), DD_FULL[2]], [ddLink('l1', 's1', 'c1')]);
ddView('dod-no-kind', 'An entry with no kind is a warning while drafting and an error in a review; it stands in a dashed column Unsorted after the three, and the caption does not count it', [DD_FULL[0], el('x1', 'object', 'Something nobody sorted yet'), DD_FULL[3]], [ddLink('l1', 's1', 'c2')]);
ddView('dod-bad-checked', 'A checked that is not yes or no, or is written on something that is not a criterion, is a warning; it is not drawn', [ddItem('c1', 'criterion', 'Automated tests pass', { checked: 'maybe' }), ddItem('e1', 'evidence', 'Test run 482 passed', { checked: 'yes' }), DD_FULL[5]]);
ddView('dod-no-version', 'A sheet with no version is a warning while drafting and an error in a review; the header says only Definition of Done', [DD_FULL[2], DD_FULL[6]], [ddLink('l1', 'e1', 'c1')], { increment: 'Release 12' });
ddView('dod-no-criteria', 'A sheet with no criteria is a warning; the Criteria column says no entries were written', [DD_FULL[0], DD_FULL[6]]);
ddView('dod-empty-column', 'An empty column is drawn and is not a diagnostic: no evidence was written yet', [DD_FULL[0], DD_FULL[3], DD_FULL[4]], [ddLink('l1', 's1', 'c2')]);
ddView('dod-source', 'The source of evidence is drawn as written, a link or a test name, and is never followed', [ddItem('c1', 'criterion', 'Automated tests pass', { checked: 'yes' }), ddItem('e1', 'evidence', 'Test run 482 passed', { source: 'https://builds.example.com/run/482' }), ddItem('e2', 'evidence', 'Unit tests', { source: 'tests/checkout.test', note: 'Run on the build server' })], [ddLink('l1', 'e1', 'c1'), ddLink('l2', 'e2', 'c1')]);
ddView('dod-long-titles', 'Long titles, sources and notes wrap at spaces; a criterion with a box wraps earlier to leave room for it; each card grows with its lines and the columns are as tall as the tallest', [ddItem('s1', 'scope', 'A shopper who is not signed in can finish an order by giving only an email address and a delivery address'), ddItem('c1', 'criterion', 'Every change that touches payment has been read by a second person who did not write it', { checked: 'yes', note: 'Applies to every release, not only to this one' }), ddItem('c2', 'criterion', 'Short'),
    ddItem('e1', 'evidence', 'The payment provider confirmed in writing that the address can be stored with the order', { source: 'Message from the payment provider to the shop owner on the third of March', note: 'Kept with the release notes' })], [ddLink('l1', 's1', 'c1'), ddLink('l2', 'e1', 'c1')]);
ddView('dod-many', 'Many entries stack down their column with a gap of 8; the other columns stay as tall as the longest', [...Array.from({ length: 6 }, (_, i) => ddItem('c' + (i + 1), 'criterion', 'Criterion ' + (i + 1), i % 3 === 0 ? { checked: 'yes' } : i % 3 === 1 ? { checked: 'no' } : {})), DD_FULL[0], DD_FULL[6]], [ddLink('l1', 'e1', 'c1')]);
add('dod-note', 'A note stands to the right of the picture', ['rendering-dod'], { profile: 'dod.sheet@1', elements: [...DD_FULL, el('n1', 'note', 'Agreed with the whole team on Monday')], relations: DD_LINKS, view: { projection: { options: DD_OPTIONS } } });
ddView('dod-dark', 'The Definition of Done sheet under the night theme', DD_FULL, DD_LINKS); theme('night');

// 64. Burndown chart (rendering-burndown): a plot with a vertical axis from 0 to a nice maximum, one slot for each day in the order written, the remaining series as a solid line with a point and its number at each day, the author's ideal series as a dashed line, a legend and the caption "n days".
const bdDay = (id, day, x = {}) => el(id, 'object', 'Day ' + id, { def: { metadata: { x_burndown: { ...(day === undefined ? {} : { day }), ...x } } } });
const BD_OPTIONS = { unit: 'story points', sprint: 'Sprint 7' };
const bdView = (slug, title, elements, options = BD_OPTIONS) => add(slug, title, ['rendering-burndown'], { profile: 'burndown.chart@1', elements, relations: [], view: { projection: { options } } });
const BD_REMAINING = [40, 38, 35, 36, 28, 22, 17, 9, 4, 0], BD_IDEAL = [40, 36, 32, 28, 24, 20, 16, 12, 8, 4];
const BD_FULL = BD_REMAINING.map((r, i) => bdDay('d' + (i + 1), String(i + 1), { remaining: r, ideal: BD_IDEAL[i] }));
bdView('burndown-full', 'A ten-day sprint with the remaining and the ideal series: the axis goes from 0 to 40 in steps of 10, the points and their numbers lie where the numbers say, the ideal line is dashed, the caption says 10 days', BD_FULL);
bdView('burndown-no-ideal', 'A chart with no ideal series: one solid line, and the legend names only Remaining', BD_FULL.slice(0, 6).map((d, i) => bdDay('d' + (i + 1), String(i + 1), { remaining: BD_REMAINING[i] })));
bdView('burndown-one-day', 'One day: one point in the middle of a plot 280 wide, no line, the caption says 1 day', [bdDay('d1', '1', { remaining: 12, ideal: 12 })]);
bdView('burndown-goes-up', 'The remaining numbers go up on day 3: drawn as written, no diagnostic', [bdDay('d1', '1', { remaining: 20 }), bdDay('d2', '2', { remaining: 15 }), bdDay('d3', '3', { remaining: 18 }), bdDay('d4', '4', { remaining: 10 }), bdDay('d5', '5', { remaining: 6 })]);
bdView('burndown-bad-remaining', 'A remaining that is not a number is an error and the day is not plotted: the line has a gap and nothing is interpolated', [bdDay('d1', '1', { remaining: 20, ideal: 20 }), bdDay('d2', '2', { remaining: 17, ideal: 15 }), bdDay('d3', '3', { remaining: 'ten', ideal: 10 }), bdDay('d4', '4', { remaining: 8, ideal: 5 }), bdDay('d5', '5', { remaining: 3, ideal: 0 })]);
bdView('burndown-negative', 'A negative number is an error and is not plotted, whether it is a remaining or an ideal value', [bdDay('d1', '1', { remaining: 10, ideal: 10 }), bdDay('d2', '2', { remaining: -4, ideal: 7 }), bdDay('d3', '3', { remaining: 5, ideal: -2 }), bdDay('d4', '4', { remaining: 2, ideal: 2 })]);
bdView('burndown-no-day', 'A day with no label is a warning while drafting and an error in a review; it is still plotted and its slot has no label', [bdDay('d1', '1', { remaining: 9 }), bdDay('d2', undefined, { remaining: 6 }), bdDay('d3', '3', { remaining: 2 })]);
add('burndown-empty', 'A chart with no days is a warning: the empty plot says No days written and the caption says 0 days', ['rendering-burndown'], { profile: 'burndown.chart@1', elements: [el('n1', 'note', 'Nothing was written for this sprint yet')], relations: [], view: { projection: { options: BD_OPTIONS } } });
bdView('burndown-duplicate', 'Two days with the same label are a warning; both are plotted in the order written', [bdDay('d1', '1', { remaining: 8 }), bdDay('d2', '2', { remaining: 6 }), bdDay('d3', '2', { remaining: 5 }), bdDay('d4', '4', { remaining: 1 })]);
bdView('burndown-partial-ideal', 'Ideal values on some days only are a warning: the dashed line is drawn in runs and a single value is a short dash', [bdDay('d1', '1', { remaining: 12, ideal: 12 }), bdDay('d2', '2', { remaining: 10, ideal: 9 }), bdDay('d3', '3', { remaining: 9 }), bdDay('d4', '4', { remaining: 6, ideal: 4 }), bdDay('d5', '5', { remaining: 3 }), bdDay('d6', '6', { remaining: 1, ideal: 0 }), bdDay('d7', '7', { remaining: 0, ideal: 0 })]);
bdView('burndown-future', 'Days still to come have no remaining: they are not plotted, they are not an error, and their ideal values are still drawn', [bdDay('d1', '1', { remaining: 10, ideal: 10 }), bdDay('d2', '2', { remaining: 8, ideal: 8 }), bdDay('d3', '3', { remaining: 7, ideal: 6 }), bdDay('d4', '4', { ideal: 4 }), bdDay('d5', '5', { ideal: 2 }), bdDay('d6', '6', { ideal: 0 })]);
bdView('burndown-large', 'Large numbers: the largest is 1234, so the step is 500 and the axis goes to 1500; the numbers are shown as written', [bdDay('d1', 'Mon', { remaining: 1234, ideal: 1200 }), bdDay('d2', 'Tue', { remaining: 980, ideal: 900 }), bdDay('d3', 'Wed', { remaining: 760, ideal: 600 }), bdDay('d4', 'Thu', { remaining: 410, ideal: 300 }), bdDay('d5', 'Fri', { remaining: 120, ideal: 0 })]);
bdView('burndown-zero', 'Every number is zero: the step is 1 and the axis goes from 0 to 1; the points lie on the bottom line', [bdDay('d1', '1', { remaining: 0, ideal: 0 }), bdDay('d2', '2', { remaining: 0, ideal: 0 }), bdDay('d3', '3', { remaining: 0, ideal: 0 })]);
bdView('burndown-decimal', 'Small numbers: the largest is 0.3, so the step is 0.1 and the axis goes to 0.3; the tick labels are the numbers as written', [bdDay('d1', '1', { remaining: 0.3, ideal: 0.3 }), bdDay('d2', '2', { remaining: 0.2, ideal: 0.2 }), bdDay('d3', '3', { remaining: 0.1, ideal: 0.1 })]);
bdView('burndown-unit', 'A unit label is drawn as written above the vertical axis; with no sprint label the header row holds only the legend', BD_FULL.slice(0, 5).map((d, i) => bdDay('d' + (i + 1), String(i + 1), { remaining: [20, 16, 11, 7, 2][i], ideal: [20, 15, 10, 5, 0][i] })), { unit: 'hours' });
bdView('burndown-long-labels', 'A day label longer than its slot is cut with an ellipsis; the narrow slots of a long sprint do not overlap', Array.from({ length: 12 }, (_, i) => bdDay('d' + (i + 1), ['Monday the first', 'Tue', 'Wednesday', 'Thursday the fourth', '5', '6', 'Weekend', '8', '9', 'The tenth working day', '11', '12'][i], { remaining: 24 - 2 * i, ideal: 24 - 2 * i })));
add('burndown-note', 'A note stands to the right of the picture', ['rendering-burndown'], { profile: 'burndown.chart@1', elements: [...BD_FULL.slice(0, 5).map((d, i) => bdDay('d' + (i + 1), String(i + 1), { remaining: [20, 16, 11, 7, 2][i], ideal: [20, 15, 10, 5, 0][i] })), el('n1', 'note', 'Two people were away on day 4')], relations: [], view: { projection: { options: BD_OPTIONS } } });
bdView('burndown-dark', 'The burndown chart under the night theme', BD_FULL); theme('night');

// 65. OKR tree (rendering-okr): a band with the review period, the objectives in a row, under each its key results and initiatives stacked in the order written, the linear progress of each key result, and the caption "o objectives, r key results, i initiatives".
const okNode = (id, kind, title, x = {}) => el(id, 'object', title, { def: { metadata: { x_okr: { ...(kind === undefined ? {} : { kind }), ...x } } } });
const okLink = (id, from, to) => rel(id, 'assoc', from, to, '');
const OK_OPTIONS = { period: '2026 Q1' };
const okView = (slug, title, elements, relations, options = OK_OPTIONS) => add(slug, title, ['rendering-okr'], { profile: 'okr.tree@1', elements, relations, view: { projection: { options } } });
const OK_BASE = [okNode('o1', 'objective', 'Make checkout quick and easy', { owner: 'Maria' }), okNode('r1', 'result', 'Cut the median checkout time', { start: 90, current: 63, target: 45, unit: 'seconds', owner: 'Tom' }),
    okNode('r2', 'result', 'Raise the share of paid orders', { start: 62, current: 68, target: 80, unit: 'percent' }), okNode('i1', 'initiative', 'Remove the address step', { status: 'In progress', owner: 'Tom' }), okNode('i2', 'initiative', 'Offer saved cards', { status: 'Planned' }),
    okNode('o2', 'objective', 'Make support easy to reach', { owner: 'Priya' }), okNode('r3', 'result', 'Reduce old open tickets', { start: 120, current: 66, target: 30, unit: 'tickets' }), okNode('r4', 'result', 'Reach a better customer rating', { start: 3.8, current: 4, target: 4.5, unit: 'stars' }),
    okNode('i3', 'initiative', 'Hire two support agents', { status: 'Done', note: 'Both started in January' })];
const OK_BASE_LINKS = [okLink('l1', 'o1', 'r1'), okLink('l2', 'o1', 'r2'), okLink('l3', 'r1', 'i1'), okLink('l4', 'r2', 'i2'), okLink('l5', 'o2', 'r3'), okLink('l6', 'o2', 'r4'), okLink('l7', 'o2', 'i3')];
const OK_O = okNode('o', 'objective', 'Keep customers longer', { owner: 'Maria' });
const okResult = (id, title, x) => okNode(id, 'result', title, x);
okView('okr-full', 'Two objectives with key results and initiatives: the period band above, the progress under each measured key result, the caption counts the nodes of each kind', OK_BASE, OK_BASE_LINKS);
okView('okr-small', 'The smallest tree: one objective and one key result', [OK_O, okResult('r', 'Raise renewals', { start: 40, current: 50, target: 60, unit: 'percent' })], [okLink('l1', 'o', 'r')]);
okView('okr-progress-values', 'Progress by the linear formula for a positive value (50%), no movement (0%), more than the target (150%) and a value that went the wrong way (-20%): nothing is clamped', [OK_O, okResult('r1', 'Halfway there', { start: 0, current: 30, target: 60 }), okResult('r2', 'Not started', { start: 20, current: 20, target: 80 }), okResult('r3', 'Beyond the target', { start: 0, current: 150, target: 100 }), okResult('r4', 'Moved backwards', { start: 50, current: 40, target: 100 })], ['r1', 'r2', 'r3', 'r4'].map((r, i) => okLink('l' + (i + 1), 'o', r)));
okView('okr-rounding', 'Rounding to a whole number, a half rounding up: 1 of 3 is 33%, 2 of 3 is 67%, 12.5 is 13% and -12.5 is -12%', [OK_O, okResult('r1', 'One third', { start: 0, current: 1, target: 3 }), okResult('r2', 'Two thirds', { start: 0, current: 2, target: 3 }), okResult('r3', 'Twelve and a half', { start: 0, current: 1, target: 8 }), okResult('r4', 'Minus twelve and a half', { start: 0, current: -1, target: 8 })], ['r1', 'r2', 'r3', 'r4'].map((r, i) => okLink('l' + (i + 1), 'o', r)));
okView('okr-decreasing', 'A target below the start (errors reduced from 40 to 10): the same formula gives 50% at 25 errors', [OK_O, okResult('r1', 'Reduce the errors in the monthly report', { start: 40, current: 25, target: 10, unit: 'errors' })], [okLink('l1', 'o', 'r1')]);
okView('okr-no-numbers', 'A key result with no numbers draws no progress line and no numbers line, and says nothing about it', [OK_O, okNode('r1', 'result', 'Customers say they feel looked after', { owner: 'Tom' }), okResult('r2', 'Raise renewals', { start: 40, current: 50, target: 60 })], [okLink('l1', 'o', 'r1'), okLink('l2', 'o', 'r2')]);
okView('okr-no-target', 'A key result with no target is a warning (not measurable as written); the numbers it has are drawn and no progress line', [OK_O, okResult('r1', 'Raise renewals', { start: 40, current: 50, unit: 'percent' })], [okLink('l1', 'o', 'r1')]);
okView('okr-target-equals-start', 'A target equal to the start is an error: the formula would divide by zero, and no progress line is drawn', [OK_O, okResult('r1', 'Hold the renewal rate', { start: 50, current: 55, target: 50, unit: 'percent' })], [okLink('l1', 'o', 'r1')]);
okView('okr-bad-number', 'A current value that is not a number is an error: the numbers line leaves it out and no progress line is drawn', [OK_O, okResult('r1', 'Raise renewals', { start: 40, current: 'about half', target: 60, unit: 'percent' })], [okLink('l1', 'o', 'r1')]);
okView('okr-initiative-under-objective', 'An initiative may hang directly under an objective: it stands in the stack in the order written, with its rail running to its own left edge', [OK_O, okResult('r1', 'Raise renewals', { start: 40, current: 50, target: 60 }), okNode('i1', 'initiative', 'Call every lapsed customer', { status: 'Started' }), okNode('i2', 'initiative', 'Send a thank-you card', { status: 'Planned' })], [okLink('l1', 'o', 'r1'), okLink('l2', 'o', 'i1'), okLink('l3', 'r1', 'i2')]);
okView('okr-result-under-result', 'A key result under a key result is an error; it stands in the extra column and its link is a dashed red line', [OK_O, okResult('r1', 'Raise renewals', { start: 40, current: 50, target: 60 }), okResult('r2', 'Raise first renewals', { start: 20, current: 30, target: 40 })], [okLink('l1', 'o', 'r1'), okLink('l2', 'r1', 'r2')]);
okView('okr-two-parents', 'A key result linked from two objectives is an error; it hangs under the first and both links are drawn', [OK_O, okNode('o2', 'objective', 'Grow the shop', { owner: 'Priya' }), okResult('r1', 'Raise renewals', { start: 40, current: 50, target: 60 })], [okLink('l1', 'o', 'r1'), okLink('l2', 'o2', 'r1')]);
okView('okr-cycle', 'Links that go round in a circle are an error; the drawing still finishes', [OK_O, okResult('r1', 'Raise renewals', { start: 40, current: 50, target: 60 }), okNode('i1', 'initiative', 'Call every lapsed customer'), okNode('i2', 'initiative', 'Send a thank-you card')], [okLink('l1', 'o', 'r1'), okLink('l2', 'r1', 'i1'), okLink('l3', 'i1', 'i2'), okLink('l4', 'i2', 'i1')]);
okView('okr-no-owner', 'An objective with no owner is a warning; nothing is drawn for the missing owner', [okNode('o', 'objective', 'Keep customers longer'), okResult('r1', 'Raise renewals', { start: 40, current: 50, target: 60 })], [okLink('l1', 'o', 'r1')]);
okView('okr-orphan', 'A key result and an initiative with no parent are warnings; they stand in the extra column, the initiative under its key result', [OK_O, okResult('r1', 'Raise renewals', { start: 40, current: 50, target: 60 }), okResult('r2', 'Cut the cost of a call', { start: 8, current: 7, target: 5, unit: 'euros' }), okNode('i1', 'initiative', 'Move calls to chat')], [okLink('l1', 'o', 'r1'), okLink('l2', 'r2', 'i1')]);
okView('okr-no-period', 'No review period is a warning while drafting and an error in a review; there is no band and the objectives start higher', OK_BASE.slice(0, 5), OK_BASE_LINKS.slice(0, 4), {});
okView('okr-unknown-kind', 'A kind that is not objective, result or initiative is an error; the node is drawn as a key result', [OK_O, okNode('r1', 'milestone', 'Open the new shop', { owner: 'Tom' })], [okLink('l1', 'o', 'r1')]);
okView('okr-no-kind', 'A node with no kind is a warning while drafting and an error in a review; it is drawn as a key result', [OK_O, okNode('r1', undefined, 'Open the new shop')], [okLink('l1', 'o', 'r1')]);
okView('okr-long-titles', 'Long titles, owners, notes and statuses wrap at spaces inside boxes of fixed width; every box grows to fit', [okNode('o', 'objective', 'Become the first choice for small shops in the whole of the northern region by the end of the year', { owner: 'Maria and the whole regional sales team', note: 'Agreed with the board in November' }), okResult('r1', 'Raise the number of shops that order every single month without being reminded by our team', { start: 120, current: 210, target: 400, unit: 'shops that order every month', owner: 'Tom' }), okNode('i1', 'initiative', 'Visit every shop that has not ordered in the last three months and ask why', { status: 'Started in January, two thirds finished', note: 'Two visits a week' })], [okLink('l1', 'o', 'r1'), okLink('l2', 'r1', 'i1')]);
add('okr-note', 'A note stands to the right of the picture', ['rendering-okr'], { profile: 'okr.tree@1', elements: [...OK_BASE, el('n1', 'note', 'Agreed with the whole team on Monday')], relations: OK_BASE_LINKS, view: { projection: { options: OK_OPTIONS } } });
okView('okr-dark', 'The OKR tree under the night theme', OK_BASE, OK_BASE_LINKS); theme('night');

// 66. Strategy map (rendering-strategy-map): perspective bands stacked top to bottom, each labelled on the left, the objectives inside them left to right (four to a row), the author's hypotheses as straight arrows with their text on the arrow when it fits in free space, the fixed note under the title, and the caption "p perspectives, o objectives, h hypotheses".
const smBand = (id, title, objectives, kind = 'perspective') => el(id, 'container', title, { def: { metadata: { x_smap: kind === null ? {} : { kind } }, members: objectives.map(o => ({ id: NS + o })) } });
const smObj = (id, title, x = {}, kind = 'objective') => el(id, 'object', title, { def: { metadata: { x_smap: { ...(kind === null ? {} : { kind }), ...x } } } });
const smLink = (id, from, to, x = {}) => rel(id, 'sysml.trace', from, to, '', Object.keys(x).length ? { def: { metadata: { x_smap: x } } } : {});
const smView = (slug, title, elements, relations) => add(slug, title, ['rendering-strategy-map'], { profile: 'smap.map@1', elements, relations, view: { projection: { options: {} } } });
const SM_FULL = [smBand('p1', 'Money', ['o1', 'o2']), smBand('p2', 'Customers', ['o3', 'o4']), smBand('p3', 'Daily work', ['o5', 'o6']), smBand('p4', 'Team', ['o7']),
    smObj('o1', 'Grow shop revenue', { owner: 'Maria' }), smObj('o2', 'Keep waste low', { owner: 'Tom' }), smObj('o3', 'More repeat customers', { note: 'Measured by the loyalty card' }), smObj('o4', 'Be known in the street'),
    smObj('o5', 'Bake to order', { owner: 'Sam' }), smObj('o6', 'Serve in under two minutes'), smObj('o7', 'Train every baker on the new oven', { owner: 'Priya' })];
const SM_LINKS = [smLink('l1', 'o3', 'o1', { hypothesis: 'Regulars spend more', strength: 'strong' }), smLink('l2', 'o4', 'o3', { hypothesis: 'People who know us come back' }), smLink('l3', 'o5', 'o3', { hypothesis: 'Fresh bread draws regulars', strength: 'medium' }),
    smLink('l4', 'o5', 'o2', { hypothesis: 'Less is left over' }), smLink('l5', 'o6', 'o4', { hypothesis: 'Queues put people off' }), smLink('l6', 'o7', 'o5', { hypothesis: 'The new oven needs skill' }), smLink('l7', 'o7', 'o6', { hypothesis: 'Trained bakers work faster' })];
smView('smap-full', 'Four perspectives with seven objectives and seven hypotheses: the bands in the order written, the fixed note under the title, the text on each arrow that has room, and the caption counts', SM_FULL, SM_LINKS);
smView('smap-small', 'The smallest map: one perspective with one objective, no hypothesis and no warning about it', [smBand('p1', 'Money', ['o1']), smObj('o1', 'Grow shop revenue')], []);
smView('smap-wrap', 'A perspective with six objectives: four in the first row, the fifth and sixth in a second row; every band is as wide as the widest', [smBand('p1', 'Customers', ['a', 'b', 'c', 'd', 'e', 'f']), smBand('p2', 'Team', ['g']), ...'abcdef'.split('').map((k, i) => smObj(k, ['More repeat customers', 'Be known in the street', 'Happy regulars', 'Fewer complaints', 'A loyalty card', 'A friendly welcome'][i])), smObj('g', 'Train every baker')],
    [smLink('l1', 'g', 'e', { hypothesis: 'Training helps' }), smLink('l2', 'e', 'a', { hypothesis: 'Cards bring people back' }), smLink('l3', 'f', 'c', { hypothesis: 'Kind words' })]);
smView('smap-directions', 'A hypothesis may run up, down or sideways: upward (a daily task helps a result), downward (a result is believed to help a daily task) and sideways in one band; none is a warning', [smBand('p1', 'Money', ['a']), smBand('p2', 'Daily work', ['b', 'c']), smObj('a', 'Grow shop revenue'), smObj('b', 'Bake to order'), smObj('c', 'Serve in two minutes')],
    [smLink('l1', 'b', 'a', { hypothesis: 'Fresh bread sells' }), smLink('l2', 'a', 'c', { hypothesis: 'More money pays for a second till' }), smLink('l3', 'b', 'c', { hypothesis: 'A calm kitchen is quicker' })]);
smView('smap-text', 'The text on a hypothesis: the belief with its strength as written (nothing computed or coloured), the strength alone, a text too long for the arrow (kept only in the description) and a text with no room beside two boxes', [smBand('p1', 'Money', ['a', 'b']), smBand('p2', 'Daily work', ['c', 'd']), smObj('a', 'Grow shop revenue'), smObj('b', 'Keep waste low'), smObj('c', 'Bake to order'), smObj('d', 'Serve in two minutes')],
    [smLink('l1', 'c', 'a', { hypothesis: 'Fresh bread sells', strength: 'strong' }), smLink('l2', 'd', 'b', { strength: 'weak' }), smLink('l3', 'c', 'b', { hypothesis: 'Baking only what has been ordered means that very little is left over at the end of the day' }), smLink('l4', 'c', 'd', { hypothesis: 'Calm kitchen' })]);
smView('smap-no-hypothesis', 'A link with no hypothesis text is a warning while drafting and an error in a review, because a bare arrow could be read as proven; the arrow is drawn with no text', [smBand('p1', 'Money', ['a']), smBand('p2', 'Daily work', ['b']), smObj('a', 'Grow shop revenue'), smObj('b', 'Bake to order')], [smLink('l1', 'b', 'a')]);
smView('smap-outside', 'An objective inside no perspective is an error; it is drawn in a dashed band marked No perspective under the others, and its arrows are drawn', [smBand('p1', 'Money', ['a']), smObj('a', 'Grow shop revenue'), smObj('b', 'Open a second shop')], [smLink('l1', 'b', 'a', { hypothesis: 'More shops, more sales' })]);
smView('smap-self', 'A hypothesis from an objective to itself is an error; it is not drawn and not counted', [smBand('p1', 'Money', ['a', 'b']), smObj('a', 'Grow shop revenue'), smObj('b', 'Keep waste low')], [smLink('l1', 'b', 'a', { hypothesis: 'Savings pay for growth' }), smLink('l2', 'a', 'a', { hypothesis: 'Growth causes growth' })]);
smView('smap-duplicate', 'The same hypothesis written twice in the same direction is a warning; it is drawn once and counted once', [smBand('p1', 'Money', ['a', 'b']), smObj('a', 'Grow shop revenue'), smObj('b', 'Keep waste low')], [smLink('l1', 'b', 'a', { hypothesis: 'Savings pay for growth' }), smLink('l2', 'b', 'a', { hypothesis: 'Saving money helps us grow' })]);
smView('smap-opposite', 'Two hypotheses between the same two objectives, one each way, are not an error: each is moved 6 to the right of the way it goes, so the two arrows run side by side', [smBand('p1', 'Money', ['a']), smBand('p2', 'Customers', ['b']), smObj('a', 'Grow shop revenue'), smObj('b', 'More repeat customers')], [smLink('l1', 'b', 'a', { hypothesis: 'Regulars spend more' }), smLink('l2', 'a', 'b', { hypothesis: 'A bigger shop draws people' })]);
smView('smap-empty', 'A perspective with no objectives is a warning; its band is drawn at the least height with its label', [smBand('p1', 'Money', ['a', 'b']), smBand('p2', 'Customers', []), smObj('a', 'Grow shop revenue'), smObj('b', 'Keep waste low')], [smLink('l1', 'b', 'a', { hypothesis: 'Savings pay for growth' })]);
smView('smap-orphan', 'An objective with no hypothesis in or out is a warning when there are two or more objectives; it is drawn like any other', [smBand('p1', 'Money', ['a', 'b', 'c']), smObj('a', 'Grow shop revenue'), smObj('b', 'Keep waste low'), smObj('c', 'Win a local award')], [smLink('l1', 'b', 'a', { hypothesis: 'Savings pay for growth' })]);
smView('smap-unknown-kind', 'A kind that is not perspective or objective is an error; the element is drawn in its place all the same', [smBand('p1', 'Money', ['a', 'b']), smObj('a', 'Grow shop revenue'), smObj('b', 'Keep waste low', {}, 'target')], [smLink('l1', 'b', 'a', { hypothesis: 'Savings pay for growth' })]);
smView('smap-wrong-kind', 'A kind that is known but in the wrong place is an error: an objective that says it is a perspective, and a perspective that says it is an objective', [smBand('p1', 'Money', ['a', 'b'], 'objective'), smObj('a', 'Grow shop revenue', {}, 'perspective'), smObj('b', 'Keep waste low')], [smLink('l1', 'b', 'a', { hypothesis: 'Savings pay for growth' })]);
smView('smap-no-kind', 'A perspective or an objective with no kind is a warning while drafting and an error in a review; both are drawn as usual', [smBand('p1', 'Money', ['a', 'b'], null), smObj('a', 'Grow shop revenue', {}, null), smObj('b', 'Keep waste low')], [smLink('l1', 'b', 'a', { hypothesis: 'Savings pay for growth' })]);
smView('smap-long-titles', 'Long perspective names, titles, owners and notes wrap at spaces; the label column and the boxes keep their width, and every box in a row grows to the tallest', [smBand('p1', 'Money and the long-term health of the whole business', ['a', 'b']), smBand('p2', 'Customers', ['c']),
    smObj('a', 'Become the first choice for small shops in the whole of the northern region by the end of the year', { owner: 'Maria and the whole regional sales team', note: 'Agreed with the board in November' }), smObj('b', 'Short'), smObj('c', 'A very long word: internationalisation of the invoicing system')],
    [smLink('l1', 'c', 'a', { hypothesis: 'More orders' }), smLink('l2', 'c', 'b', { hypothesis: 'Fewer returns' })]);
add('smap-note', 'A note stands to the right of the picture', ['rendering-strategy-map'], { profile: 'smap.map@1', elements: [...SM_FULL, el('n1', 'note', 'Agreed with the whole team on Monday')], relations: SM_LINKS, view: { projection: { options: {} } } });
smView('smap-dark', 'The strategy map under the night theme', SM_FULL, SM_LINKS); theme('night');

// 67. Scenario board (rendering-scenario): a baseline and scenarios side by side as columns, with rows in three groups (Assumptions, Measures, Narratives) in the order the labels first appear, the plain difference of each scenario's supplied measure from the baseline's, a "-" for an absent cell, and the caption "n scenarios, a assumptions, m measures". All text is drawn: cells wrap and rows grow.
const scCol = (id, title, members, kind = 'baseline', x = {}) => el(id, 'container', title, { def: { metadata: { x_scen: kind === null ? { ...x } : { kind, ...x } }, members: members.map(m => ({ id: NS + m })) } });
const scEnt = (id, title, kind, x = {}) => el(id, 'object', title, { def: { metadata: { x_scen: kind === null ? { ...x } : { kind, ...x } } } });
const scAss = (id, label, value, x = {}) => scEnt(id, label, 'assumption', { label, value, ...x });
const scMea = (id, label, value, unit, x = {}) => scEnt(id, label, 'measure', { label, value, ...(unit ? { unit } : {}), ...x });
const scNar = (id, text, x = {}) => scEnt(id, 'Story', 'narrative', { text, ...x });
const scView = (slug, title, elements) => add(slug, title, ['rendering-scenario'], { profile: 'scen.board@1', elements, relations: [], view: { projection: { options: {} } } });
const SC_FULL = [scCol('b', 'Today', ['b1', 'b2', 'b3', 'b4', 'b5', 'b6']), scCol('s1', 'Second shop', ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7'], 'scenario'), scCol('s2', 'Online orders', ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'], 'scenario'), scCol('s3', 'Quiet year', ['d1', 'd2', 'd3'], 'scenario'),
    scAss('b1', 'Rent', 'One shop on Main Street'), scAss('b2', 'Staff', '4 bakers'), scMea('b3', 'Monthly sales', 42000, 'euros'), scMea('b4', 'Bread thrown away', 6.5, 'percent'), scMea('b5', 'Orders a month', 1200), scNar('b6', 'We bake for one street and sell out most days.'),
    scAss('a1', 'Rent', 'Two shops, the new one by the station'), scAss('a2', 'Staff', '6 bakers'), scAss('a3', 'Delivery', 'A van and a part-time driver'), scMea('a4', 'Monthly sales', 58500, 'euros'), scMea('a5', 'Bread thrown away', 8.25, 'percent'), scMea('a6', 'Orders a month', 1190), scNar('a7', 'Commuters buy breakfast on the way to the train.'),
    scAss('c1', 'Rent', 'One shop on Main Street'), scAss('c2', 'Staff', '5 bakers'), scMea('c3', 'Monthly sales', 45300, 'euros'), scMea('c4', 'Bread thrown away', 6.5, 'percent'), scMea('c5', 'Orders a month', 1200), scNar('c6', 'Orders are placed the night before, so we bake only what is ordered.'),
    scAss('d1', 'Staff', '3 bakers'), scMea('d2', 'Monthly sales', 37800, 'euros'), scNar('d3', 'Fewer people walk past because of the road works.')];
scView('scen-full', 'A baseline with three scenarios: shared assumption and measure rows, differences with plus, minus and zero signs, a row (Delivery) written in one scenario and not in the baseline, cells that are absent shown as a dash, and the caption counts', SC_FULL);
scView('scen-baseline-only', 'The smallest board: only a baseline with one assumption; no difference, no warning, and the caption counts no scenario', [scCol('b', 'Today', ['b1']), scAss('b1', 'Staff', '4 bakers')]);
scView('scen-one-scenario', 'One scenario only: the baseline and one scenario side by side, with one assumption row and one measure row', [scCol('b', 'Today', ['b1', 'b2', 'b3']), scCol('s', 'Second shop', ['a1', 'a2', 'a3'], 'scenario'), scAss('b1', 'Staff', '4 bakers'), scMea('b2', 'Monthly sales', 42000, 'euros'), scNar('b3', 'One shop, sold out most days'), scAss('a1', 'Staff', '6 bakers'), scMea('a2', 'Monthly sales', 58500, 'euros'), scNar('a3', 'A second shop by the station')]);
scView('scen-differences', 'The difference is the scenario number minus the baseline number, with an explicit sign and at most four decimals with no trailing zeros: +0.2 (0.3 minus 0.1, not 0.19999999999999998), a difference too small to show (0.00004) is 0, +1.2654 (rounded to four decimals), -2.75, +0.5 and a zero difference is 0 with no sign', [scCol('b', 'Today', ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7']), scCol('s', 'Later', ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'], 'scenario'),
    scMea('b1', 'A', 0.1), scMea('b2', 'B', 10), scMea('b3', 'C', 1.23456), scMea('b4', 'D', 5), scMea('b5', 'E', 1000000), scMea('b6', 'F', 7), scMea('b7', 'G', -4),
    scMea('a1', 'A', 0.3), scMea('a2', 'B', 10.00004), scMea('a3', 'C', 2.5), scMea('a4', 'D', 2.25), scMea('a5', 'E', 1000000.5), scMea('a6', 'F', 7), scMea('a7', 'G', -9.5), scNar('a8', 'Numbers only')]);
scView('scen-unit-differs', 'A measure with different units in different columns is a warning; the difference is still drawn but marked with a question mark, and a measure with the same unit is not marked', [scCol('b', 'Today', ['b1', 'b2']), scCol('s', 'Later', ['a1', 'a2', 'a3'], 'scenario'), scMea('b1', 'Sales', 42000, 'euros'), scMea('b2', 'Staff', 4, 'people'), scMea('a1', 'Sales', 58, 'thousand euros'), scMea('a2', 'Staff', 6, 'people'), scNar('a3', 'Two measures')]);
scView('scen-not-number', 'A measure value that is not a finite number is an error; it is drawn as written, with a dash for its difference', [scCol('b', 'Today', ['b1', 'b2']), scCol('s', 'Later', ['a1', 'a2', 'a3'], 'scenario'), scMea('b1', 'Sales', 42000, 'euros'), scMea('b2', 'Staff', 4, 'people'), scMea('a1', 'Sales', 'about 50000', 'euros'), scMea('a2', 'Staff', 6, 'people'), scNar('a3', 'One value is words')]);
scView('scen-no-baseline', 'No baseline column is a warning while drafting and an error in a review; the columns are drawn and every difference is a dash', [scCol('s1', 'First idea', ['a1', 'a2', 'a3'], 'scenario'), scCol('s2', 'Second idea', ['c1', 'c2', 'c3'], 'scenario'), scAss('a1', 'Staff', '6 bakers'), scMea('a2', 'Monthly sales', 58500, 'euros'), scNar('a3', 'The first idea'), scAss('c1', 'Staff', '5 bakers'), scMea('c2', 'Monthly sales', 45300, 'euros'), scNar('c3', 'The second idea')]);
scView('scen-two-baselines', 'More than one baseline is a warning while drafting and an error in a review; the differences are taken from the first baseline and the second baseline shows none', [scCol('b1', 'Today', ['x1']), scCol('b2', 'Last year', ['y1']), scCol('s', 'Later', ['a1', 'a2'], 'scenario'), scMea('x1', 'Monthly sales', 42000, 'euros'), scMea('y1', 'Monthly sales', 39000, 'euros'), scMea('a1', 'Monthly sales', 58500, 'euros'), scNar('a2', 'Later')]);
scView('scen-outside', 'An entry that is in no column is an error; it is drawn in a dashed column marked No column after the others, and its text is not hidden', [scCol('b', 'Today', ['b1']), scAss('b1', 'Staff', '4 bakers'), scAss('o1', 'Staff', '9 bakers'), scNar('o2', 'This note belongs in a column')]);
scView('scen-nested', 'A column inside another column is an error; both are drawn as columns, the inner one after the outer one, with the entries each holds', [scCol('b', 'Today', ['b1', 's']), scCol('s', 'Inside', ['a1', 'a2'], 'scenario'), scAss('b1', 'Staff', '4 bakers'), scAss('a1', 'Staff', '6 bakers'), scNar('a2', 'x')]);
scView('scen-unknown-kind', 'A kind that is not known is an error: a column of kind plan has no tag, and an entry of kind forecast is drawn under Other entries with its text', [scCol('b', 'Today', ['b1', 'b2']), scCol('s', 'Later', ['a1', 'a2'], 'plan'), scAss('b1', 'Staff', '4 bakers'), scEnt('b2', 'Mood', 'forecast', { value: 'Hopeful' }), scAss('a1', 'Staff', '6 bakers'), scNar('a2', 'A plan')]);
scView('scen-no-kind', 'A column or an entry with no kind is a warning while drafting and an error in a review; both are drawn, the column with no tag and the entry under Other entries', [scCol('b', 'Today', ['b1', 'b2']), scCol('s', 'Later', ['a1'], null), scAss('b1', 'Staff', '4 bakers'), scEnt('b2', 'Mood', null, { label: 'Mood', value: 'Calm' }), scAss('a1', 'Staff', '6 bakers')]);
scView('scen-duplicate', 'The same label twice in one column is a warning; the second one is drawn on a row of its own, lined up with the second occurrence of that label in the other columns', [scCol('b', 'Today', ['b1', 'b2']), scCol('s', 'Later', ['a1', 'a2', 'a3', 'a4'], 'scenario'), scAss('b1', 'Staff', '4 bakers'), scNar('b2', 'Today'), scAss('a1', 'Staff', '6 bakers'), scAss('a2', 'Staff', 'and a trainee'), scMea('a3', 'Sales', 58500, 'euros'), scNar('a4', 'Later')]);
scView('scen-no-narrative', 'A scenario with no narrative is a warning; its narrative cell shows a dash', [scCol('b', 'Today', ['b1', 'b2']), scCol('s', 'Later', ['a1'], 'scenario'), scAss('b1', 'Staff', '4 bakers'), scNar('b2', 'Today'), scAss('a1', 'Staff', '6 bakers')]);
scView('scen-no-change', 'A scenario whose assumptions are all equal to the baseline\'s is a warning (nothing changed); it is drawn as written', [scCol('b', 'Today', ['b1', 'b2']), scCol('s', 'Same again', ['a1', 'a2'], 'scenario'), scAss('b1', 'Staff', '4 bakers'), scMea('b2', 'Sales', 42000, 'euros'), scAss('a1', 'Staff', '4 bakers'), scNar('a2', 'Only the sales differ')]);
scView('scen-long-text', 'Long narratives, long labels, long values, owners and notes wrap at spaces; the label column and the cells keep their width and every row grows to the tallest cell', [scCol('b', 'Today in the whole of the northern region', ['b1', 'b2', 'b3'], 'baseline', { owner: 'Maria and the whole regional sales team', note: 'Agreed with the board in November' }), scCol('s', 'A very long word: internationalisation', ['a1', 'a2', 'a3'], 'scenario'),
    scAss('b1', 'The number of bakers that we plan to employ in the main bakery', '4 full-time bakers and two apprentices who work in the mornings', { note: 'Counted in November' }), scMea('b2', 'Monthly sales across every shop and every online order', 42000, 'euros earned every month'), scNar('b3', 'We bake for one street and sell out most days, and the queue at the door shows that more people would like to buy our bread than we can make with one oven.', { owner: 'Tom' }),
    scAss('a1', 'The number of bakers that we plan to employ in the main bakery', 'Six bakers'), scMea('a2', 'Monthly sales across every shop and every online order', 58500, 'euros earned every month'), scNar('a3', 'A second shop by the station, open from six in the morning, serving commuters who now buy breakfast on the way to the train.')]);
add('scen-note', 'A note stands to the right of the picture', ['rendering-scenario'], { profile: 'scen.board@1', elements: [...SC_FULL, el('n1', 'note', 'Agreed with the whole team on Monday')], relations: [], view: { projection: { options: {} } } });
scView('scen-dark', 'The scenario board under the night theme', SC_FULL); theme('night');

// 68. Double Diamond (rendering-double-diamond): four phase columns in the fixed order under a strip with two diamond outlines and the phase names, the records as cards stacked in their column, straight arrows with number badges near their start, the caption "r records, a arrows, k rounds" and the numbered list of the reasons under it. All text is drawn: the list wraps and grows.
const dblPhase = (id, title, phase, members, extra = {}, kind = 'phase') => el(id, 'container', title, { def: { metadata: { x_dd: { ...(kind === null ? {} : { kind }), ...(phase === null ? {} : { phase }), ...extra } }, members: members.map(m => ({ id: NS + m })) } });
const dblRec = (id, title, kind, x = {}) => el(id, 'object', title, { def: { metadata: { x_dd: { ...(kind === null ? {} : { kind }), ...x } } } });
const dblLink = (id, from, to, why) => rel(id, 'sysml.trace', from, to, '', why === undefined ? {} : { def: { metadata: { x_dd: { why } } } });
const dblView = (slug, title, elements, relations) => add(slug, title, ['rendering-double-diamond'], { profile: 'dd.diamond@1', elements, relations, view: { projection: { options: {} } } });
const DBL_FULL = [dblPhase('p1', 'Discover', 'discover', ['r1', 'r2']), dblPhase('p2', 'Define', 'define', ['r3', 'r4']), dblPhase('p3', 'Develop', 'develop', ['r5', 'r6']), dblPhase('p4', 'Deliver', 'deliver', ['r7']),
    dblRec('r1', 'Customers say they forget their cards', 'research', { source: 'Ten street interviews' }), dblRec('r2', 'Half the stamps are never used', 'research', { source: 'Till records for March' }),
    dblRec('r3', 'Regulars want a reward that needs no card', 'problem', { round: '1' }), dblRec('r4', 'The reward must be easy to explain at the till', 'problem', { round: '2', note: 'Added after the first test' }),
    dblRec('r5', 'Phone number as the card', 'concept', { round: '1' }), dblRec('r6', 'Every tenth coffee is free', 'concept', { round: '2' }), dblRec('r7', 'Two-week trial in the Main Street shop', 'evidence', { round: '2', note: 'Sales of coffee rose by a tenth' })];
const DBL_LINKS = [dblLink('l1', 'r1', 'r3', 'Forgotten cards showed what regulars need'), dblLink('l2', 'r2', 'r3', 'Unused stamps show the card is a burden'), dblLink('l3', 'r3', 'r5', 'A phone number is always with the customer'),
    dblLink('l4', 'r5', 'r4', 'Staff found the phone idea hard to explain, so we went back and sharpened the problem'), dblLink('l5', 'r4', 'r6', 'A free coffee is easy to say at the till'), dblLink('l6', 'r6', 'r7', 'We tested it for two weeks')];
dblView('dd-full', 'All four phases with seven records and six arrows: the columns in the fixed order under the two diamonds, kind words and stripes, rounds, sources and notes on the cards, number badges on the arrows, the caption counts and the numbered list of the reasons', DBL_FULL, DBL_LINKS);
dblView('dd-small', 'The smallest record: one phase with one record and no arrow; the other three phases are empty dashed columns labelled with their phase word, and nothing is warned about', [dblPhase('p1', 'Discover', 'discover', ['r1']), dblRec('r1', 'Customers say they forget their cards', 'research')], []);
dblView('dd-iteration', 'An arrow that goes back to an earlier phase (arrow 3, from a concept to the problem) is iteration and is not a warning; it is drawn like any other, with its own badge and its line in the list', [dblPhase('p1', 'Discover', 'discover', ['a']), dblPhase('p2', 'Define', 'define', ['b']), dblPhase('p3', 'Develop', 'develop', ['c']), dblRec('a', 'Customers forget their cards', 'research'), dblRec('b', 'Regulars want a card-free reward', 'problem', { round: '1' }), dblRec('c', 'Phone number as the card', 'concept', { round: '1' })],
    [dblLink('l1', 'a', 'b', 'The interviews named the problem'), dblLink('l2', 'b', 'c', 'A phone number is always with the customer'), dblLink('l3', 'c', 'b', 'Staff found the idea hard to explain, so we went back to the problem')]);
dblView('dd-skip', 'An arrow that skips a phase (arrow 2, from research straight to a concept) is not a warning either', [dblPhase('p1', 'Discover', 'discover', ['a']), dblPhase('p2', 'Define', 'define', ['b']), dblPhase('p3', 'Develop', 'develop', ['c']), dblRec('a', 'Customers forget their cards', 'research'), dblRec('b', 'Regulars want a card-free reward', 'problem'), dblRec('c', 'Every tenth coffee is free', 'concept')],
    [dblLink('l1', 'a', 'b', 'The interviews named the problem'), dblLink('l2', 'a', 'c', 'One customer suggested the idea straight away')]);
dblView('dd-missing-phase', 'A phase that is not written (Develop) is drawn as an empty dashed column labelled with its phase word; the diamonds and the order do not change and nothing is warned about', [dblPhase('p1', 'Discover', 'discover', ['a']), dblPhase('p2', 'Define', 'define', ['b']), dblPhase('p4', 'Deliver', 'deliver', ['c']), dblRec('a', 'Customers forget their cards', 'research'), dblRec('b', 'Regulars want a card-free reward', 'problem'), dblRec('c', 'Trial in the Main Street shop', 'evidence')],
    [dblLink('l1', 'a', 'b', 'The interviews named the problem'), dblLink('l2', 'b', 'c', 'We went straight to a trial')]);
dblView('dd-out-of-order', 'Phases written in the order Deliver, Discover, Develop, Define are drawn in the fixed order Discover, Define, Develop, Deliver; the arrows are numbered in the order written', [dblPhase('p4', 'Deliver', 'deliver', ['d']), dblPhase('p1', 'Discover', 'discover', ['a']), dblPhase('p3', 'Develop', 'develop', ['c']), dblPhase('p2', 'Define', 'define', ['b']),
    dblRec('d', 'Trial in the Main Street shop', 'evidence'), dblRec('a', 'Customers forget their cards', 'research'), dblRec('c', 'Every tenth coffee is free', 'concept'), dblRec('b', 'Regulars want a card-free reward', 'problem')],
    [dblLink('l1', 'c', 'd', 'We tested it for two weeks'), dblLink('l2', 'a', 'b', 'The interviews named the problem'), dblLink('l3', 'b', 'c', 'A free coffee is easy to say at the till')]);
dblView('dd-phase-twice', 'A phase written twice is an error; the first one is the column, the second one stands in a dashed extra column after the four with its own title and records', [dblPhase('p1', 'Discover', 'discover', ['a']), dblPhase('p1b', 'More discovery', 'discover', ['b']), dblRec('a', 'Customers forget their cards', 'research'), dblRec('b', 'Staff say the same', 'research')], [dblLink('l1', 'a', 'b', 'The staff confirmed it')]);
dblView('dd-unknown-phase', 'A phase word that is not discover, define, develop or deliver is an error; the phase stands in a dashed extra column after the four with its own title and records, and the four stay empty', [dblPhase('p1', 'Explore', 'explore', ['a']), dblRec('a', 'Customers forget their cards', 'research')], []);
dblView('dd-outside', 'A record inside no phase is an error; it is drawn in a dashed column marked No phase after the four, and its arrow is drawn', [dblPhase('p1', 'Discover', 'discover', ['a']), dblRec('a', 'Customers forget their cards', 'research'), dblRec('b', 'A thought nobody placed', 'concept')], [dblLink('l1', 'a', 'b', 'It came up in the interviews')]);
dblView('dd-rounds', 'Rounds are shown on the cards as written and counted as different non-empty texts: the texts 1, 1 and round 2 are two rounds, and a card with no round counts for none', [dblPhase('p1', 'Define', 'define', ['a', 'b', 'c', 'd']), dblRec('a', 'First problem', 'problem', { round: '1' }), dblRec('b', 'Second problem', 'problem', { round: '1' }), dblRec('c', 'Third problem', 'problem', { round: 'round 2' }), dblRec('d', 'Fourth problem', 'problem')],
    [dblLink('l1', 'a', 'b', 'The first led to the second'), dblLink('l2', 'b', 'c', 'The second led to the third'), dblLink('l3', 'c', 'd', 'The third led to the fourth')]);
dblView('dd-no-why', 'An arrow with no why text is a warning while drafting and an error in a review; it has its badge and no line in the list', [dblPhase('p1', 'Discover', 'discover', ['a']), dblPhase('p2', 'Define', 'define', ['b']), dblRec('a', 'Customers forget their cards', 'research'), dblRec('b', 'Regulars want a card-free reward', 'problem')], [dblLink('l1', 'a', 'b')]);
dblView('dd-self', 'An arrow from a record to itself is an error; it is not drawn, not numbered and not counted', [dblPhase('p1', 'Discover', 'discover', ['a', 'b']), dblRec('a', 'Customers forget their cards', 'research'), dblRec('b', 'Half the stamps are never used', 'research')], [dblLink('l1', 'a', 'b', 'Both came from the interviews'), dblLink('l2', 'a', 'a', 'It led to itself')]);
dblView('dd-duplicate', 'The same arrow written twice in the same direction is a warning; it is drawn, numbered and counted once', [dblPhase('p1', 'Discover', 'discover', ['a']), dblPhase('p2', 'Define', 'define', ['b']), dblRec('a', 'Customers forget their cards', 'research'), dblRec('b', 'Regulars want a card-free reward', 'problem')], [dblLink('l1', 'a', 'b', 'The interviews named the problem'), dblLink('l2', 'a', 'b', 'The same thing said again')]);
dblView('dd-no-evidence', 'A Deliver phase with records but no evidence record is a warning; it is drawn as written', [dblPhase('p1', 'Develop', 'develop', ['a']), dblPhase('p2', 'Deliver', 'deliver', ['b']), dblRec('a', 'Every tenth coffee is free', 'concept'), dblRec('b', 'Launch in all shops', 'concept')], [dblLink('l1', 'a', 'b', 'We went ahead')]);
dblView('dd-orphan', 'A record with no arrow in or out is a warning when there are two or more records; it is drawn like any other', [dblPhase('p1', 'Discover', 'discover', ['a', 'b', 'c']), dblRec('a', 'Customers forget their cards', 'research'), dblRec('b', 'Half the stamps are never used', 'research'), dblRec('c', 'A rumour about the competition', 'research')], [dblLink('l1', 'a', 'b', 'Both came from the interviews')]);
dblView('dd-unknown-kind', 'A record kind that is not research, problem, concept or evidence is an error; the card is drawn with the kind word as written and a grey stripe', [dblPhase('p1', 'Discover', 'discover', ['a', 'b']), dblRec('a', 'Customers forget their cards', 'research'), dblRec('b', 'Half the stamps are never used', 'rumour')], [dblLink('l1', 'a', 'b', 'Both came from the interviews')]);
dblView('dd-no-kind', 'A phase or a record with no kind is a warning while drafting and an error in a review; the card has no kind line and a grey stripe', [dblPhase('p1', 'Discover', 'discover', ['a', 'b'], {}, null), dblRec('a', 'Customers forget their cards', 'research'), dblRec('b', 'Half the stamps are never used', null)], [dblLink('l1', 'a', 'b', 'Both came from the interviews')]);
dblView('dd-opposite', 'Two arrows between the same two records, one each way, are not an error: each is moved 6 to the right of the way it goes, so the two run side by side, each with its own badge', [dblPhase('p1', 'Define', 'define', ['a']), dblPhase('p2', 'Develop', 'develop', ['b']), dblRec('a', 'Regulars want a card-free reward', 'problem'), dblRec('b', 'Every tenth coffee is free', 'concept')], [dblLink('l1', 'a', 'b', 'The problem led to the idea'), dblLink('l2', 'b', 'a', 'The idea changed how we framed the problem')]);
dblView('dd-crowded', 'Many arrows leaving one card: a badge that would touch an earlier badge is moved 20 further along its arrow; every badge stays apart', [dblPhase('p1', 'Discover', 'discover', ['a']), dblPhase('p2', 'Define', 'define', ['b', 'c', 'd', 'e']), dblRec('a', 'A long interview with the owner', 'research'), dblRec('b', 'First finding', 'problem'), dblRec('c', 'Second finding', 'problem'), dblRec('d', 'Third finding', 'problem'), dblRec('e', 'Fourth finding', 'problem')],
    [dblLink('l1', 'a', 'b', 'The owner raised it first'), dblLink('l2', 'a', 'c', 'The owner raised it second'), dblLink('l3', 'a', 'd', 'The owner raised it third'), dblLink('l4', 'a', 'e', 'The owner raised it last')]);
dblView('dd-long-text', 'Long titles, sources, notes, rounds, phase titles and reasons wrap at spaces; the cards and the columns keep their width, every column grows to the longest, and the numbered list wraps and grows', [dblPhase('p1', 'Discover and listen to everyone in the northern region', 'discover', ['a', 'b'], { note: 'Run in March by the whole regional sales team' }), dblPhase('p2', 'Define', 'define', ['c']),
    dblRec('a', 'Become the first choice for small shops in the whole of the northern region by the end of the year', 'research', { source: 'Forty interviews with shop owners across the whole of the northern region', round: 'The first round of interviews in the spring', note: 'Agreed with the board in November' }), dblRec('b', 'Short', 'research'), dblRec('c', 'A very long word: internationalisation of the invoicing system', 'problem')],
    [dblLink('l1', 'a', 'c', 'The interviews with the shop owners across the whole of the northern region showed again and again that the invoicing system was the first thing they wanted changed, ahead of price and delivery times, and that no other topic came close.'), dblLink('l2', 'b', 'c', 'Short reason')]);
add('dd-note', 'A note stands to the right of the picture', ['rendering-double-diamond'], { profile: 'dd.diamond@1', elements: [...DBL_FULL, el('n1', 'note', 'Agreed with the whole team on Monday')], relations: DBL_LINKS, view: { projection: { options: {} } } });
dblView('dd-dark', 'The Double Diamond under the night theme', DBL_FULL, DBL_LINKS); theme('night');
