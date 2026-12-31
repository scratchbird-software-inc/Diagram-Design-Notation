// Converters: BPMN 2.0 XML into SBN (bpmn.process@1, bpmn.choreography@1, bpmn.conversation@1).
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromBpmn} = await mod('convert/src/bpmn/bpmn.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async sbn => { const out = []; for (const level of ['structural', 'semantic', 'review']) out.push(...(await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => level + ' ' + d.code + ': ' + d.message)); return out; };
const notes = (r, kind) => r.report.filter(n => !kind || n.kind === kind);
const said = (r, re, kind) => notes(r, kind).some(n => re.test(n.message));
const NS = 'xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI"';
const defs = (body, extra = '') => `<?xml version="1.0" encoding="UTF-8"?>\n<definitions ${NS} ${extra} id="D">\n${body}\n</definitions>`;
const proc = (body, attrs = 'id="P" name="Order"') => `<process ${attrs}>\n${body}\n</process>`;
const flow = (id, a, b, inner = '', attrs = '') => `<sequenceFlow id="${id}" sourceRef="${a}" targetRef="${b}" ${attrs}>${inner}</sequenceFlow>`;
const shape = (el, x, y, w, h, attrs = '') => `<bpmndi:BPMNShape bpmnElement="${el}" ${attrs}><dc:Bounds x="${x}" y="${y}" width="${w}" height="${h}"/></bpmndi:BPMNShape>`;
const plane = (el, shapes) => `<bpmndi:BPMNDiagram id="DG"><bpmndi:BPMNPlane id="PL" bpmnElement="${el}">${shapes}</bpmndi:BPMNPlane></bpmndi:BPMNDiagram>`;
const element = (sbn, name) => new RegExp(`    element "${name}" as [\\s\\S]*?(?=\\n    (?:element|connect|use) |\\s*$)`).exec(sbn)?.[0] ?? '';
const ok = async (r, profile) => { assert.ok(r.sbnd, JSON.stringify(r.report)); if (profile) assert.equal(r.profile, profile); assert.deepEqual(await errors(r.sbnd), []); };

const SIMPLE = defs(proc(`<startEvent id="s" name="Order received"/>
<userTask id="t1" name="Check stock"><documentation>Look at the shelf</documentation></userTask>
<exclusiveGateway id="g" name="In stock?" default="f4"/><serviceTask id="t2" name="Ship"/><task id="t3" name="Order from supplier"/>
<endEvent id="e1" name="Done"/><endEvent id="e2"/>
${flow('f1', 's', 't1')}${flow('f2', 't1', 'g')}${flow('f3', 'g', 't2', '<conditionExpression>${stock &gt; 0}</conditionExpression>', 'name="yes"')}${flow('f4', 'g', 't3', '', 'name="no"')}${flow('f5', 't2', 'e1')}${flow('f6', 't3', 'e2')}`));

test('a simple process: profile, roles, flows, labels; task kinds go in the description; default and conditional flows are marked', async () => {
    const r = fromBpmn(SIMPLE);
    await ok(r, 'bpmn.process@1');
    assert.equal(r.diagram, 'process');
    for (const line of ['view "Order" as bpmn.process@1', 'element "Order received" as flow.start', 'element "Check stock" as flow.process', 'element "In stock?" as flow.gateway', 'element "Done" as flow.end',
        'connect "Order received" to "Check stock" as uml.flow', 'connect "In stock?" to "Ship" as uml.flow : "yes"', 'connect "In stock?" to "Order from supplier" as uml.flow : "no"'])
        assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd);
    assert.match(element(r.sbnd, 'Check stock'), /description "User task\. Look at the shelf"/);
    assert.match(element(r.sbnd, 'Ship'), /description "Service task"/);
    assert.match(r.sbnd, /connect "In stock\?" to "Order from supplier"[\s\S]*?mark "slash"/);
    assert.match(r.sbnd, /description "Condition: \$\{stock > 0\}"/);
    assert.ok(!/use "|layout|pinned/.test(r.sbnd), 'a file without diagram interchange gets SBN\'s own layout, with nothing pinned');
    assert.deepEqual(notes(r).map(n => n.message), ['Condition expressions on named flows are kept in the flow description, not drawn'], 'nothing else to report for a plain semantic model');
    assert.equal(fromBpmn(SIMPLE).sbnd, r.sbnd, 'deterministic');
});

test('every event kind and trigger; boundary events attach to their activity; illegal triggers are repaired and reported', async () => {
    const trig = {message: '<messageEventDefinition/>', timer: '<timerEventDefinition><timeDuration>PT5M</timeDuration></timerEventDefinition>', signal: '<signalEventDefinition/>', error: '<errorEventDefinition/>', escalation: '<escalationEventDefinition/>', conditional: '<conditionalEventDefinition><condition>x</condition></conditionalEventDefinition>', link: '<linkEventDefinition name="L"/>', compensate: '<compensateEventDefinition/>', cancel: '<cancelEventDefinition/>', terminate: '<terminateEventDefinition/>'};
    const body = [`<task id="T" name="Work"/>`,
        ...['message', 'timer', 'signal', 'conditional'].map(k => `<startEvent id="s_${k}">${trig[k]}</startEvent>`),
        ...['message', 'timer', 'signal', 'escalation', 'conditional', 'link', 'compensate'].map(k => `<intermediateCatchEvent id="c_${k}">${trig[k]}</intermediateCatchEvent>`),
        ...['message', 'error', 'escalation', 'signal', 'terminate', 'cancel', 'compensate'].map(k => `<endEvent id="e_${k}">${trig[k]}</endEvent>`),
        `<startEvent id="s_multi">${trig.message}${trig.timer}</startEvent>`, `<startEvent id="s_par" parallelMultiple="true">${trig.message}${trig.signal}</startEvent>`,
        `<boundaryEvent id="b1" name="Late" attachedToRef="T" cancelActivity="false">${trig.timer}</boundaryEvent>`, `<boundaryEvent id="b2" attachedToRef="T">${trig.error}</boundaryEvent>`,
        `<subProcess id="Ev" triggeredByEvent="true"><startEvent id="es" name="On error" isInterrupting="false">${trig.error}</startEvent><endEvent id="ee"/>${flow('ef', 'es', 'ee')}</subProcess>`,
        `<boundaryEvent id="lost" attachedToRef="Nowhere">${trig.message}</boundaryEvent>`, `<endEvent id="e_timer">${trig.timer}</endEvent>`].join('\n');
    const r = fromBpmn(defs(proc(body)));
    await ok(r, 'bpmn.process@1');
    const type = (name, t) => assert.match(element(r.sbnd, name), new RegExp(`x_event\\s+type "${t}"`), name);
    type('s_message', 'message'); type('s_timer', 'timer'); type('c_link', 'link'); type('c_compensate', 'compensation'); type('e_error', 'error'); type('e_terminate', 'terminate'); type('e_cancel', 'cancel');
    type('s_multi', 'multiple'); type('s_par', 'parallel_multiple');
    assert.match(element(r.sbnd, 'Late'), /type "timer"\s+position "boundary"\s+interrupting false\s+on\s+id "Work"/);
    assert.match(element(r.sbnd, 'b2'), /position "boundary"\s+on\s+id "Work"/);
    assert.match(element(r.sbnd, 'c_timer'), /description "Timer: duration PT5M"/);
    assert.match(element(r.sbnd, 'On error'), /as flow\.start/);
    // An error start event inside an event subprocess is legal BPMN, and SBN accepts it there: carried with its trigger, in a region scoped to the subprocess.
    assert.match(element(r.sbnd, 'On error'), /x_event\s+type "error"\s+interrupting false/);
    assert.doesNotMatch(element(r.sbnd, 'On error'), /trigger not drawn/);
    assert.match(r.sbnd, /id "[^"]*contents"[\s\S]*?scope\s+id "Timeout handler|id "[^"]*contents"[\s\S]*?scope\s+id "[^"]+"/);
    assert.ok(!said(r, /On error: SBN does not allow/, 'approximated'));
    assert.match(element(r.sbnd, 'e_timer'), /trigger not drawn/);
    assert.ok(!r.sbnd.includes('"lost"'), 'a boundary event on an unknown activity is left out');
    assert.ok(said(r, /lost: the activity it is attached to \("Nowhere"\)/, 'unsupported'));
});

test('gateways: all six types; a gateway that neither splits nor joins is removed or left out, and said so', async () => {
    const gws = ['exclusive', 'inclusive', 'parallel', 'complex'].map(k => `<${k}Gateway id="g_${k}" name="${k}"/>`).join('') + '<eventBasedGateway id="g_event"/><eventBasedGateway id="g_par" eventGatewayType="Parallel"/>';
    const fan = id => ['a', 'b'].map(n => `<task id="${id}_${n}"/>${flow(`${id}_o${n}`, id, `${id}_${n}`)}`).join('') + `<task id="${id}_in"/>${flow(`${id}_i`, `${id}_in`, id)}`;
    const body = gws + ['g_exclusive', 'g_inclusive', 'g_parallel', 'g_complex', 'g_event', 'g_par'].map(fan).join('') +
        `<exclusiveGateway id="pass" name="Pass"/><task id="p1"/><task id="p2"/>${flow('pf1', 'p1', 'pass')}${flow('pf2', 'pass', 'p2', '', 'name="kept"')}` +
        `<parallelGateway id="lonely" name="Lonely"/><task id="l1"/>${flow('lf', 'l1', 'lonely')}` +
        `<eventBasedGateway id="bad" name="Bad"/><task id="b1"/><task id="b2"/><task id="b3"/>${flow('bf1', 'b1', 'bad')}${flow('bf2', 'b2', 'bad')}${flow('bf3', 'bad', 'b3')}${flow('bf4', 'bad', 'b1')}`;
    const r = fromBpmn(defs(proc(body)));
    await ok(r);
    for (const [name, t] of [['exclusive', 'exclusive'], ['inclusive', 'inclusive'], ['parallel', 'parallel'], ['complex', 'complex'], ['g_event', 'event_exclusive'], ['g_par', 'event']])
        assert.match(element(r.sbnd, name.startsWith('g_') ? name : name), new RegExp(`x_gateway\\s+type "${t}"`), name);
    assert.ok(!r.sbnd.includes('as flow.gateway\n        with\n            id "Pass"'), 'a pass-through gateway is removed');
    assert.match(r.sbnd, /connect "p1" to "p2" as uml\.flow : "kept"/);
    assert.ok(said(r, /Pass: this exclusive gateway has one flow in and one out/, 'approximated'));
    assert.ok(said(r, /Lonely: a gateway needs flow coming in and going out/, 'unsupported'));
    assert.ok(said(r, /Bad: SBN requires an event-based gateway/, 'unsupported'));
});

test('sub-processes, activity kinds and markers', async () => {
    const body = `<subProcess id="sub" name="Prepare"><startEvent id="ss"/><task id="in" name="Inner"/><endEvent id="se"/>${flow('i1', 'ss', 'in')}${flow('i2', 'in', 'se')}</subProcess>
<transaction id="tx" name="Pay"/><adHocSubProcess id="ah" name="Fix"/><callActivity id="call" name="Billing"><standardLoopCharacteristics/></callActivity>
<task id="mi" name="Each"><multiInstanceLoopCharacteristics isSequential="true"><loopCardinality>3</loopCardinality></multiInstanceLoopCharacteristics></task>
<task id="mp" name="All"><multiInstanceLoopCharacteristics/></task><task id="comp" name="Undo" isForCompensation="true"/><scriptTask id="sc" name="Calc"><script>x=1</script></scriptTask>
<startEvent id="s"/><endEvent id="e"/>${flow('f1', 's', 'sub')}${flow('f2', 'sub', 'tx')}${flow('f3', 'tx', 'ah')}${flow('f4', 'ah', 'call')}${flow('f5', 'call', 'e')}`;
    const r = fromBpmn(defs(proc(body)));
    await ok(r);
    assert.match(element(r.sbnd, 'Prepare'), /as flow\.subprocess/);
    assert.match(r.sbnd, /regions\s+item\s+id "Prepare contents"[\s\S]*?members\s+item\s+id "ss"/);
    assert.match(r.sbnd, /id "Prepare contents"\s+name "Prepare"\s+title\s+side "top"/, 'the contents of a sub-process keep their title on top');
    assert.match(element(r.sbnd, 'Pay'), /transaction true/); assert.match(element(r.sbnd, 'Fix'), /adhoc true/);
    assert.match(element(r.sbnd, 'Billing'), /call true[\s\S]*markers\s+item "loop"/);
    assert.match(element(r.sbnd, 'Each'), /item "sequential"/); assert.match(element(r.sbnd, 'All'), /item "parallel"/); assert.match(element(r.sbnd, 'Undo'), /item "compensation"/);
    assert.match(element(r.sbnd, 'Calc'), /description "Script task"/);
    assert.ok(said(r, /Script bodies are not carried/, 'dropped') && said(r, /Loop conditions/, 'dropped'));
});

const COLLAB = defs(`<message id="m" name="Order"/><collaboration id="C" name="Buying">
<participant id="pa" name="Buyer" processRef="PA"/><participant id="pb" name="Seller" processRef="PB"/><participant id="pc" name="Bank"/>
<messageFlow id="mf1" sourceRef="send" targetRef="ps" messageRef="m"/><messageFlow id="mf2" sourceRef="send" targetRef="pc"/><messageFlow id="mf3" sourceRef="send" targetRef="catch"/><messageFlow id="mf4" sourceRef="send" targetRef="end_a"/>
<textAnnotation id="ann"><text>Within 5 days</text></textAnnotation><association id="as" sourceRef="ann" targetRef="send"/></collaboration>
<process id="PA"><laneSet><lane id="L1" name="Requester"><flowNodeRef>st</flowNodeRef><flowNodeRef>send</flowNodeRef></lane><lane id="L2" name="Finance"><flowNodeRef>catch</flowNodeRef><flowNodeRef>end_a</flowNodeRef></lane></laneSet>
<startEvent id="st"/><task id="send" name="Send order"/><intermediateCatchEvent id="catch"><messageEventDefinition/></intermediateCatchEvent><endEvent id="end_a"/>${flow('a', 'st', 'send')}${flow('b', 'send', 'catch')}${flow('c', 'catch', 'end_a')}${flow('x', 'send', 'ps')}</process>
<process id="PB"><startEvent id="ps"><messageEventDefinition/></startEvent><endEvent id="pe"/>${flow('d', 'ps', 'pe')}</process>` +
    plane('C', shape('pa', 100, 40, 600, 300) + shape('L1', 130, 40, 570, 150) + shape('L2', 130, 190, 570, 150) + shape('pb', 100, 400, 600, 100) + shape('pc', 100, 560, 600, 60) + shape('st', 180, 92, 36, 36) + shape('send', 270, 70, 100, 80) + shape('catch', 430, 232, 36, 36) + shape('end_a', 520, 232, 36, 36) + shape('ps', 180, 432, 36, 36) + shape('pe', 300, 432, 36, 36)));

test('a collaboration: pools and lanes are regions with their bounds, message flows cross pools, a collapsed pool gets one box to connect to', async () => {
    const r = fromBpmn(COLLAB);
    await ok(r, 'bpmn.process@1');
    assert.equal(r.diagram, 'collaboration');
    assert.match(r.sbnd, /id "Buyer pool"\s+name "Buyer"\s+bounds\s+x 100\s+y 40\s+width 600\s+height 300/);
    assert.match(r.sbnd, /id "Requester lane"\s+name "Requester"\s+parent "Buyer pool"\s+bounds\s+x 130\s+y 40\s+width 570\s+height 150\s+members\s+item\s+id "st"/);
    assert.match(r.sbnd, /id "Bank pool"[\s\S]*?members\s+item\s+id "Bank"/, 'the collapsed pool holds one box named like the pool');
    assert.match(r.sbnd, /connect "Send order" to "ps" as bpmn\.messageflow : "Order"/);
    assert.match(r.sbnd, /connect "Send order" to "Bank" as bpmn\.messageflow/);
    assert.ok(said(r, /Collapsed pool "Bank" is drawn as a pool holding one box/, 'approximated'));
    // BPMN views default group titles to the left, so a pool and a lane say nothing; a collapsed pool is a short bar, so its title stays on top.
    assert.match(r.sbnd, /id "Bank pool"\s+name "[^"]*"\s+title\s+side "top"/);
    assert.doesNotMatch(r.sbnd, /id "Buyer pool"\s+name "Buyer"\s+title/);
    assert.doesNotMatch(r.sbnd, /id "Requester lane"[^\n]*\n\s+name "Requester"\s+parent "Buyer pool"\s+title/);
    assert.ok(said(r, /Message flow "mf3" stays inside one pool/, 'unsupported'), 'catch is in the same pool as send');
    assert.ok(said(r, /Message flow "mf4" stays inside one pool/, 'unsupported'));
    assert.ok(said(r, /Sequence flow "x" crosses from the pool/, 'unsupported'));
    assert.ok(!said(r, /association line between an annotation/), 'an association to an annotation is drawn');
    assert.match(r.sbnd, /as bpmn\.association/);
});

test('positions are pinned: the source x, y, width and height are written on the element; events and gateways keep their centre', async () => {
    const body = proc(`<startEvent id="s" name="Go"/><task id="t" name="Check stock"/><exclusiveGateway id="g" name="Ok?"/><endEvent id="e"/><dataObjectReference id="d" name="Stock"/>${flow('f1', 's', 't')}${flow('f2', 't', 'g')}${flow('f3', 'g', 'e')}${flow('f4', 'g', 't')}` +
        `<association id="a" sourceRef="d" targetRef="t"/>`) + plane('P', shape('s', 152, 102, 36, 36) + shape('t', 240, 80, 100, 80) + shape('g', 395, 95, 50, 50) + shape('e', 500, 102, 36, 36) + shape('d', 260, 220, 36, 50) +
        '<bpmndi:BPMNEdge bpmnElement="f1"><di:waypoint x="188" y="120"/><di:waypoint x="240" y="120"/></bpmndi:BPMNEdge>');
    const r = fromBpmn(defs(body));
    await ok(r);
    assert.match(r.sbnd, /layout\s+algorithm "manual"\s+routing "orthogonal"/);
    assert.match(element(r.sbnd, 'Check stock'), /position\s+x 240\s+y 80\s+size\s+width 100\s+height 80\s+pinned true/);
    assert.match(element(r.sbnd, 'Go'), /position\s+x 143\s+y 93\s+pinned true/, 'centre (170,120) kept at SBN\'s 54 x 54');
    assert.ok(!/size/.test(element(r.sbnd, 'Go')) && !/size/.test(element(r.sbnd, 'Ok\\?')));
    assert.match(element(r.sbnd, 'Ok\\?'), /position\s+x 376\s+y 80\s+pinned true/);
    assert.match(element(r.sbnd, 'Stock'), /position[\s\S]*pinned true/);
    assert.ok(!/^    use /m.test(r.sbnd), 'no separate use occurrence: that would add a second, automatically placed one');
    assert.ok(said(r, /Connection routes \(waypoints\) are not carried/, 'approximated'));
    assert.ok(said(r, /Events and gateways are drawn at SBN's own size/, 'approximated'));
});

test('mixed positions: shapes with bounds are pinned, the rest left to SBN, and the report says so', async () => {
    const r = fromBpmn(defs(proc(`<startEvent id="s"/><task id="a" name="A"/><task id="b" name="B"/><endEvent id="e"/>${flow('f1', 's', 'a')}${flow('f2', 'a', 'b')}${flow('f3', 'b', 'e')}`) + plane('P', shape('a', 100, 100, 100, 80) + shape('b', 260, 100, 100, 80))));
    await ok(r);
    assert.match(element(r.sbnd, 'A'), /position\s+x 100\s+y 100\s+size\s+width 100\s+height 80\s+pinned true/); assert.match(element(r.sbnd, 'B'), /pinned true/);
    assert.ok(element(r.sbnd, 'e') && !/pinned|position/.test(element(r.sbnd, 'e')), 'an element without a shape is left to SBN');
    assert.ok(said(r, /2 elements have no position in the file/, 'approximated'));
});

test('data objects, stores, associations, annotations and groups', async () => {
    const body = `<dataStore id="DS" name="Orders DB"/><category id="cat"><categoryValue id="cv" value="Phase one"/></category>` + proc(`<dataObject id="o1" name="Invoice"/><dataObjectReference id="r1" dataObjectRef="o1"><dataState name="approved"/></dataObjectReference><dataStoreReference id="sr" dataStoreRef="DS"/>
<startEvent id="s"/><task id="t" name="Create"><dataOutputAssociation id="oa"><sourceRef>x</sourceRef><targetRef>r1</targetRef></dataOutputAssociation><dataInputAssociation id="ia"><sourceRef>sr</sourceRef><targetRef>y</targetRef></dataInputAssociation></task><endEvent id="e"/>
<textAnnotation id="ta"><text>Check
  amounts</text></textAnnotation><association id="as" sourceRef="t" targetRef="ta"/><group id="g" categoryValueRef="cv"/>${flow('f1', 's', 't')}${flow('f2', 't', 'e')}`);
    const r = fromBpmn(defs(body));
    await ok(r);
    assert.match(element(r.sbnd, 'Invoice'), /as flow\.dataobject[\s\S]*description "State: approved"/);
    assert.match(r.sbnd, /element "Orders DB" as flow\.datastore/);
    assert.match(r.sbnd, /connect "Create" to "Invoice" as bpmn\.association/); assert.match(r.sbnd, /connect "Orders DB" to "Create" as bpmn\.association/);
    assert.match(r.sbnd, /connect "Create" to "Check amounts" as bpmn\.association/); assert.match(r.sbnd, /element "Check amounts" as flow\.annotation/); assert.match(r.sbnd, /element "Phase one" as flow\.group/);
});

test('extensions and styling are reported once per kind, with the first line', async () => {
    const r = fromBpmn(defs(proc(`<startEvent id="s" camunda:formKey="a"><extensionElements><camunda:x/></extensionElements></startEvent><task id="t" camunda:assignee="x" zeebe:foo="y"/><task id="u" camunda:assignee="x"/><endEvent id="e"/>${flow('f1', 's', 't')}${flow('f2', 't', 'u')}${flow('f3', 'u', 'e')}`) +
        plane('P', shape('s', 1, 1, 36, 36, 'bioc:fill="#fff"') + shape('t', 80, 1, 100, 80, 'bioc:fill="#eee"') + shape('u', 220, 1, 100, 80) + shape('e', 360, 1, 36, 36) + '<bpmndi:BPMNLabel><dc:Bounds x="1" y="1" width="1" height="1"/></bpmndi:BPMNLabel>'),
    'xmlns:camunda="http://camunda.org/schema/1.0/bpmn" xmlns:zeebe="http://camunda.org/schema/zeebe/1.0" xmlns:bioc="http://bpmn.io/schema/bpmn/biocolor/1.0"'));
    await ok(r);
    const dropped = notes(r, 'dropped').map(n => n.message);
    for (const re of [/\(camunda:\)/, /\(zeebe:\)/, /Colours/, /Extension elements/, /Label positions/]) assert.equal(dropped.filter(m => re.test(m)).length, 1, String(re));
    assert.equal(notes(r, 'dropped').find(n => /\(camunda:\)/.test(n.message)).line, 4, 'the first line where the extension is used');
});

test('several diagrams in one file: the option picks one by number or id, the others are reported', async () => {
    const file = defs(proc('<startEvent id="s1"/><endEvent id="e1"/>' + flow('f', 's1', 'e1'), 'id="P1" name="First"') + proc('<startEvent id="s2" name="Second start"/><endEvent id="e2"/>' + flow('g', 's2', 'e2'), 'id="P2" name="Second"'));
    const first = fromBpmn(file), second = fromBpmn(file, {diagram: 2}), byId = fromBpmn(file, {diagram: 'P2'});
    assert.ok(first.sbnd.includes('view "First"') && !first.sbnd.includes('Second start'));
    assert.ok(second.sbnd.includes('view "Second"') && byId.sbnd === second.sbnd);
    assert.ok(said(first, /process "Second" \(P2\) was not converted; choose it with the diagram option \(2\)/, 'dropped'));
    const none = fromBpmn(file, {diagram: 7});
    assert.equal(none.sbnd, ''); assert.ok(said(none, /Diagram 7 does not exist; the file has 2/, 'unsupported'));
    await ok(second);
});

test('a choreography and a conversation use their own profiles', async () => {
    const ch = fromBpmn(defs(`<choreography id="Ch" name="Order to cash"><participant id="a" name="Shop"/><participant id="b" name="Carrier"/><participant id="c" name="Bank"/><startEvent id="s"/>
<choreographyTask id="t1" name="Ship order" initiatingParticipantRef="a"><participantRef>a</participantRef><participantRef>b</participantRef></choreographyTask>
<choreographyTask id="t2" name="Pay" loopType="MultiInstanceParallel"><participantRef>a</participantRef><participantRef>c</participantRef></choreographyTask>
<choreographyTask id="t3" name="Alone"><participantRef>a</participantRef></choreographyTask><endEvent id="e"/>${flow('f1', 's', 't1')}${flow('f2', 't1', 't2')}${flow('f3', 't2', 'e')}${flow('f4', 't1', 't3')}</choreography>`));
    await ok(ch, 'bpmn.choreography@1');
    assert.equal(ch.diagram, 'choreography');
    assert.match(element(ch.sbnd, 'Ship order'), /as flow\.choreotask[\s\S]*x_bands\s+item "Shop"\s+item "Carrier"/);
    assert.ok(!ch.sbnd.includes('"Alone"') && said(ch, /Alone: a choreography task needs at least two participants/, 'unsupported'));
    const cv = fromBpmn(defs(`<collaboration id="Cv"><participant id="p1" name="Shop"/><participant id="p2" name="Supplier"/><conversation id="c1" name="Ordering"/><subConversation id="c2" name="Payment"/><callConversation id="c3" name="Billing"/>
<conversationLink id="l1" sourceRef="p1" targetRef="c1"/><conversationLink id="l2" sourceRef="c1" targetRef="p2"/><conversationLink id="l3" sourceRef="p2" targetRef="c3"/><conversationLink id="l4" sourceRef="c1" targetRef="c2"/></collaboration>` + plane('Cv', shape('p1', 60, 100, 100, 116) + shape('c1', 285, 120, 90, 80))));
    await ok(cv, 'bpmn.conversation@1');
    assert.equal(cv.diagram, 'conversation');
    for (const line of ['element "Shop" as uml.actor', 'element "Ordering" as flow.conversation', 'element "Payment" as flow.subconversation', 'element "Billing" as flow.callconversation', 'connect "Shop" to "Ordering" as bpmn.conversationlink', 'connect "Supplier" to "Ordering" as bpmn.conversationlink'])
        assert.ok(cv.sbnd.includes(line), line);
    assert.ok(said(cv, /Conversation link "l4" does not join a participant and a conversation/, 'unsupported'));
});

test('robust input: malformed XML, bad encodings, DOCTYPE with entities, deep and huge files never throw', async () => {
    const small = defs(proc(`<startEvent id="s"/><task id="t" name="x &xxe; &#65;&#x42; &amp; &lt;"/><endEvent id="e"/>${flow('f', 's', 't')}${flow('g', 't', 'e')}`));
    for (const [name, text] of [['empty', ''], ['spaces', '  \n'], ['text', 'not xml'], ['svg', '<svg xmlns="x"/>'], ['null', null], ['undefined', undefined]]) {
        const r = fromBpmn(text); assert.equal(r.sbnd, '', name); assert.equal(r.report.length, 1, name);
    }
    assert.match(fromBpmn('<svg/>').report[0].message, /Not a BPMN 2\.0 file/);
    const bom = fromBpmn('﻿' + small.replace('UTF-8', 'ISO-8859-1'));
    await ok(bom); assert.ok(bom.sbnd.includes('x &xxe; AB & <'), 'only predefined and numeric entities are decoded');
    const dt = fromBpmn(small.replace('<definitions', '<!DOCTYPE definitions [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>\n<definitions'));
    await ok(dt); assert.ok(!dt.sbnd.includes('root:') && said(dt, /DOCTYPE with entity declarations was ignored/, 'dropped'));
    assert.ok(said(dt, /Entity &xxe; is not defined/, 'unsupported'));
    for (const cut of [30, 120, 260, small.length - 40]) { const r = fromBpmn(small.slice(0, cut)); assert.ok(r.report.length > 0); if (r.sbnd) assert.deepEqual(await errors(r.sbnd), [], 'cut at ' + cut); }
    const partial = fromBpmn(small.slice(0, small.indexOf('<endEvent')));
    assert.ok(partial.sbnd.includes('element "s"') && said(partial, /is not closed/, 'unsupported'));
    let deep = '<definitions ' + NS + '><process id="p"><startEvent id="s"/>'; for (let i = 0; i < 400; i++) deep += '<subProcess id="x' + i + '">'; deep += '</process></definitions>';
    const d = fromBpmn(deep); assert.ok(said(d, /deeper than 100 levels/, 'unsupported'));
    let many = '<definitions ' + NS + '><process id="p">'; for (let i = 0; i < 25000; i++) many += `<task id="t${i}"/>`; many += '</process></definitions>';
    assert.ok(said(fromBpmn(many), /more than 20000 elements/, 'unsupported'));
    assert.ok(said(fromBpmn('<definitions ' + NS + '><process id="p"><task id="t" name="' + 'x'.repeat(6e6) + '"/></process></definitions>'), /larger than 5 MB/, 'unsupported'));
    const proto = fromBpmn(defs(proc(`<task id="t" name="&constructor; &__proto__; &toString;" toString="x" constructor="y"/><constructor id="x"/><startEvent id="s"/><endEvent id="e"/>${flow('f', 's', 't')}${flow('g', 't', 'e')}`)));
    await ok(proto); assert.ok(proto.sbnd.includes('&constructor; &__proto__; &toString;') && !/function|\[object/.test(proto.sbnd), 'names from the file are never looked up as object properties');
    const twice = fromBpmn(defs(proc('<task id="a" name="A"/><task id="a" name="B"/>')));
    assert.ok(said(twice, /id "a" is used twice/, 'unsupported'));
    const flowless = fromBpmn(defs(proc('<task id="a" name="A"/>' + flow('f', 'a', 'gone'))));
    assert.ok(said(flowless, /refers to a missing target "gone"/, 'unsupported'));
});

test('the "Coming from BPMN tools?" page shows exactly what the converter writes, and it verifies', async () => {
    const {readFileSync} = await import('node:fs');
    const pairs = JSON.parse(readFileSync('tooling/website/content/from-bpmn.json', 'utf8'));
    assert.ok(pairs.length >= 3);
    for (const pair of pairs) {
        assert.equal(fromBpmn(pair.bpmn).sbnd, pair.sbnd, pair.title + ': regenerate tooling/website/content/from-bpmn.json');
        const found = (await verifyText(pair.sbnd, {level: 'review'})).diagnostics.filter(d => d.severity === 'error');
        assert.deepEqual(found.map(d => d.code), [], pair.title);
    }
});

test('an error start event outside an event subprocess is still drawn without its trigger, and reported', async () => {
    const r = fromBpmn(defs(proc(`<startEvent id="s" name="Failed"><errorEventDefinition id="x"/></startEvent><task id="t" name="Fix"/><endEvent id="e"/>${flow('a', 's', 't')}${flow('b', 't', 'e')}`)));
    await ok(r, 'bpmn.process@1');
    assert.ok(said(r, /Failed: SBN does not allow a error trigger on a start event/, 'approximated'));
});

test('a message flow may end at, and start from, an intermediate event in the other pool (SBN accepts it now)', async () => {
    const r = fromBpmn(defs(`<collaboration id="C"><participant id="pa" name="Buyer" processRef="PA"/><participant id="pb" name="Seller" processRef="PB"/>
<messageFlow id="m1" sourceRef="send" targetRef="catch"/><messageFlow id="m2" sourceRef="throw" targetRef="wait"/></collaboration>
<process id="PA"><startEvent id="s1"/><task id="send" name="Send order"/><intermediateCatchEvent id="wait" name="Wait for reply"><messageEventDefinition/></intermediateCatchEvent><endEvent id="e1"/>${flow('a1', 's1', 'send')}${flow('a2', 'send', 'wait')}${flow('a3', 'wait', 'e1')}</process>
<process id="PB"><startEvent id="s2"/><intermediateCatchEvent id="catch" name="Order arrives"><messageEventDefinition/></intermediateCatchEvent><intermediateThrowEvent id="throw" name="Reply"><messageEventDefinition/></intermediateThrowEvent><endEvent id="e2"/>${flow('b1', 's2', 'catch')}${flow('b2', 'catch', 'throw')}${flow('b3', 'throw', 'e2')}</process>`));
    await ok(r, 'bpmn.process@1');
    assert.match(r.sbnd, /connect "Send order" to "Order arrives" as bpmn\.messageflow/);
    assert.match(r.sbnd, /connect "Reply" to "Wait for reply" as bpmn\.messageflow/);
    assert.ok(!notes(r, 'unsupported').some(n => /Message flow/.test(n.message)));
});
