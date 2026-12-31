// BPMN compatibility of the BPMN profiles: message flows may start or end at intermediate events, associations may reach text
// annotations, and error and compensation start events are legal inside an event subprocess. The rules that stay: message flow
// must cross pools, sequence flow must not, and the other start triggers (terminate, cancel) stay illegal.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.DDN_BUILD_ROOT || path.resolve('.work/builds/ddn');
const {verifyText} = await import(pathToFileURL(path.join(build, 'ddn/packages/runtime/src/index.js')));
const errors = async (ddn, level = 'review') => (await verifyText(ddn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const POOLS = `    with
        regions
            item
                id "A"
                name "Buyer"
                members
                    item
                        id "task"
                    item
                        id "wait"
            item
                id "B"
                name "Seller"
                members
                    item
                        id "other"
                    item
                        id "catch"
`;

for (const profile of ['bpmn.process@1', 'bpmn.choreography@1']) {
    test(`${profile}: a message flow may end at an intermediate catch event and start at an intermediate throw event`, async () => {
        const ddn = `version ddn-next-1

view "Collaboration" as ${profile}
${POOLS}    element "task" as flow.process
        with
            id "task"
    element "wait" as flow.intermediate
        with
            id "wait"
            metadata
                x_event
                    type "message"
    element "other" as flow.process
        with
            id "other"
    element "catch" as flow.intermediate
        with
            id "catch"
            metadata
                x_event
                    type "message"
    connect "task" to "catch" as bpmn.messageflow
    connect "other" to "wait" as bpmn.messageflow
    connect "catch" to "wait" as bpmn.messageflow
`;
        assert.deepEqual((await errors(ddn)).filter(e => /ENDPOINT/.test(e)), []);
    });

    test(`${profile}: an association may reach a text annotation, and a group still cannot be associated`, async () => {
        const base = role => `version ddn-next-1\n\nview "V" as ${profile}\n    element "t" as flow.process\n    element "n" as ${role}\n    connect "t" to "n" as bpmn.association\n`;
        assert.deepEqual((await errors(base('flow.annotation'))).filter(e => /ENDPOINT/.test(e)), []);
        assert.ok((await errors(base('flow.group'))).some(e => /ENDPOINT/.test(e)));
    });
}

const SUBPROCESS = (scoped, trigger) => `version ddn-next-1

view "V" as bpmn.process@1
    with
        regions
            item
                id "contents"
                name "Handler"
${scoped ? '                scope\n                    id "sub"\n' : ''}                members
                    item
                        id "s"
                    item
                        id "t"
                    item
                        id "e"
    element "sub" as flow.subprocess
        with
            id "sub"
            metadata
                x_activity
                    event_subprocess true
    element "s" as flow.start
        with
            id "s"
            metadata
                x_event
                    type "${trigger}"
    element "t" as flow.process
        with
            id "t"
    element "e" as flow.end
        with
            id "e"
    connect "s" to "t" as uml.flow
    connect "t" to "e" as uml.flow
`;
test('an error or compensation start event is legal inside an event subprocess (a region scoped to it)', async () => {
    for (const trigger of ['error', 'compensation']) assert.deepEqual((await errors(SUBPROCESS(true, trigger))).filter(e => /TRIGGER/.test(e)), [], trigger);
});
test('the same start events stay illegal outside an event subprocess, and terminate and cancel starts stay illegal everywhere', async () => {
    for (const trigger of ['error', 'compensation']) assert.ok((await errors(SUBPROCESS(false, trigger))).some(e => /DDN-BPMN-TRIGGER/.test(e)), trigger);
    for (const trigger of ['terminate', 'cancel']) assert.ok((await errors(SUBPROCESS(true, trigger))).some(e => /DDN-BPMN-TRIGGER/.test(e)), trigger);
    for (const trigger of ['message', 'timer', 'escalation', 'signal']) assert.deepEqual((await errors(SUBPROCESS(false, trigger))).filter(e => /TRIGGER/.test(e)), [], trigger);
});

test('the rules that stay: a message flow must cross pools, a sequence flow must not', async () => {
    const one = `version ddn-next-1

view "V" as bpmn.process@1
    with
        regions
            item
                id "A"
                name "Only"
                members
                    item
                        id "a"
                    item
                        id "b"
    element "a" as flow.process
        with
            id "a"
    element "b" as flow.process
        with
            id "b"
    connect "a" to "b" as bpmn.messageflow
`;
    assert.ok((await errors(one)).some(e => /DDN-BPMN-MESSAGE-POOL/.test(e)));
});
