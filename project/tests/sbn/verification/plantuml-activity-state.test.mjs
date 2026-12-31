// Converters: PlantUML activity diagrams (uml.activity@2) and state diagrams (uml.statemachine@1) into SBN.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromPlantUml, fromMermaid} = await mod('convert/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (result, kind) => result.report.filter(n => !kind || n.kind === kind).map(n => n.message);
const has = (sbn, ...lines) => { for (const line of lines) assert.ok(sbn.includes(line), line + '\n' + sbn); };
const covers = async r => { for (const level of ['structural', 'semantic']) assert.deepEqual(await errors(r.sbnd, level), []); };

const ORDER = `@startuml
title Order
|Customer|
start
:Place order;
|Shop|
if (in stock?) then (yes)
  :Pack;
elseif (backorder?) then (later)
  :Wait;
else (no)
  :Reject;
  stop
endif
while (items left?) is (yes)
  :Scan item;
endwhile (no)
repeat
  :Read data;
backward :Retry;
repeat while (more?) is (yes) not (no)
switch (kind?)
case (A)
  :Do A;
case (B)
  :Do B;
endswitch
note right: checked twice
:Finish;
stop
@enduml
`;
test('activity: control flow becomes decisions, merges and labelled flows; lanes become groups', async () => {
    const r = fromPlantUml(ORDER);
    assert.equal(r.profile, 'uml.activity@2');
    assert.equal(r.diagram, 'activity');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r.sbnd, 'view "Order" as uml.activity@2', 'element "Start" as flow.start', 'element "in stock?" as flow.decision', 'element "Pack" as flow.process', 'element "Merge" as flow.merge',
        'connect "in stock?" to "Pack" as uml.flow : "yes"', 'connect "backorder?" to "Wait" as uml.flow : "later"', 'connect "backorder?" to "Reject" as uml.flow : "no"',
        'connect "items left?" to "Scan item" as uml.flow : "yes"', 'connect "Scan item" to "items left?" as uml.flow', 'connect "more?" to "Retry" as uml.flow : "yes"',
        'connect "type?"'.replace('type', 'kind'), 'connect "kind?" to "Do A" as uml.flow : "A"', 'name "Customer"', 'name "Shop"', 'description "checked twice"');
    assert.equal((r.sbnd.match(/as flow\.end/g) ?? []).length, 2);
    assert.ok(notes(r, 'approximated').some(m => m.includes('in stock?') && m.includes('else')));     // the unlabelled elseif branch is named, and said so
    assert.ok(notes(r, 'approximated').some(m => m.includes('Note kept')));
});

test('activity: fork, split, connectors, detach and kill, partitions, action endings', async () => {
    const r = fromPlantUml(`@startuml
start
partition Packing {
  :Pick
   the item;
}
:in<
:out>
:file/
:proc}
fork
  :Charge card;
fork again
  :Ship;
end fork
split
  :s1;
split again
  :s2;
end split
if (ok?) then (yes)
  (A)
  detach
else (no)
  kill
endif
(A)
-> sent;
#palegreen:Done;
end
@enduml`);
    assert.equal(r.profile, 'uml.activity@2');
    await covers(r);
    // A fork bar (one in, several out) passes the review rules (the join rule no longer matches "forkjoin").
    assert.deepEqual(await errors(r.sbnd), []);
    has(r.sbnd, 'element "Pick the item" as flow.process', 'name "Packing"', 'element "in" as flow.acceptsignal', 'element "out" as flow.sendsignal', 'element "file" as flow.io', 'element "proc" as flow.subprocess',
        'element "Fork" as flow.forkjoin', 'element "Join" as flow.forkjoin', 'element "Fork 2" as flow.forkjoin', 'element "A" as flow.connector', 'element "Kill" as flow.flowfinal', 'as uml.flow : "sent"');
    assert.ok(notes(r, 'approximated').some(m => m.startsWith('split')));
    assert.ok(notes(r, 'approximated').some(m => m.startsWith('detach')));
    assert.ok(notes(r, 'dropped').some(m => m.includes('#palegreen')));
});

test('activity: the legacy (*) --> "x" syntax', async () => {
    const r = fromPlantUml(`@startuml
(*) --> "Initialization"
if "Some Test" then
  -->[true] "Some Activity"
  --> "Another activity"
  -right-> (*)
else
  ->[false] "Something else"
  -->[Ending process] (*)
endif
@enduml`);
    assert.equal(r.profile, 'uml.activity@2');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r.sbnd, 'element "Initialization" as flow.process', 'element "Some Test" as flow.decision', 'connect "Some Test" to "Some Activity" as uml.flow : "true"',
        'connect "Some Test" to "Something else" as uml.flow : "false"', 'connect "Something else" to "End 2" as uml.flow : "Ending process"');
    const bars = fromPlantUml(`@startuml
(*) --> "A"
"A" --> ===B1===
===B1=== --> "B"
===B1=== --> "C"
"B" --> ===B2===
"C" --> ===B2===
===B2=== --> (*)
@enduml`);
    has(bars.sbnd, 'element "Fork" as flow.forkjoin', 'element "Join" as flow.forkjoin');
});

test('activity: odd and partial input does not throw and is reported', async () => {
    const r = fromPlantUml(`@startuml
start
goto x
endif
fork
:a;
:unfinished
@enduml`);
    assert.equal(r.profile, 'uml.activity@2');
    await covers(r);
    assert.ok(notes(r, 'unsupported').some(m => m.includes('goto')));
    assert.ok(notes(r, 'unsupported').some(m => m.includes('endif')));
    assert.ok(notes(r, 'unsupported').some(m => m.includes('fork') && m.includes('not closed')));
    assert.ok(notes(r, 'unsupported').some(m => m.includes('not closed with ";"')));
    for (const text of ['@startuml\nstart\n@enduml', '@startuml\nif (x) then\n@enduml', '@startuml\n(*) --> \n@enduml', '@startuml\nstop\nrepeat while (x)\n@enduml', '@startuml\nbackward :x;\nstart\n@enduml'])
        assert.doesNotThrow(() => fromPlantUml(text), text);
    assert.equal(fromPlantUml('@startuml\n@enduml').sbnd, '');
});

const PLAYER = `@startuml
title Player
[*] --> Stopped
Stopped --> Playing : play [mediaReady] / loadTrack()
Playing : entry / openDecoder()
Playing : exit / closeDecoder()
Playing : do / renderFrame()
Playing : log [verbose] / writeMetric()
Playing : shows the track
state "Check next" as pick <<choice>>
Playing --> pick : ended
pick --> Playing : [hasNext]
pick --> Stopped : [else]
Playing --> Paused : pause
Paused --> Playing : play
Playing --> [*] : eject
note right of Stopped : idle state
@enduml
`;
test('state: events, guards, effects, behaviours, descriptions and a choice', async () => {
    const r = fromPlantUml(PLAYER);
    assert.equal(r.profile, 'uml.statemachine@1');
    assert.equal(r.diagram, 'state');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r.sbnd, 'view "Player" as uml.statemachine@1', 'element "start" as state.initial', 'element "Playing" as state.state', 'element "Check next" as state.choice',
        'connect "Stopped" to "Playing" as state.transition : "play [mediaReady] / loadTrack()"', 'event "play"', 'guard "mediaReady"', 'effect "loadTrack()"',
        'entry "openDecoder()"', 'exit "closeDecoder()"', 'do "renderFrame()"', 'item "log [verbose] / writeMetric()"', 'description "shows the track"', 'description "Note: idle state"',
        'guard "hasNext"', 'connect "Playing" to "end" as state.transition : "eject"');
    assert.ok(notes(r, 'approximated').some(m => m.includes('Note on Stopped')));
});

test('state: composite states nest, concurrent regions split, history and fork/join are kept', async () => {
    const r = fromPlantUml(`@startuml
left to right direction
[*] --> Active
state Active {
  [*] --> NumOff
  NumOff --> NumOn : press
  --
  [*] --> CapsOff
  CapsOff --> CapsOn : press
}
state Outer {
  state Inner {
    [*] --> A
    A --> B
    B --> [H]
  }
  [*] --> Inner
  Inner --> [*]
}
Active --> Outer[H*] : go
state fork_state <<fork>>
state join_state <<join>>
Outer --> fork_state
fork_state --> Active
fork_state --> Done
Active --> join_state
Done --> join_state
join_state --> [*]
@enduml`);
    assert.equal(r.profile, 'uml.statemachine@1');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r.sbnd, 'direction "right"', 'name "Active"', 'name "Active (region 1)"', 'name "Active (region 2)"', 'name "Inner"', 'parent "Outer region"', 'element "Inner history" as state.history_shallow',
        'element "Outer deep history" as state.history_deep', 'element "fork_state" as state.forkjoin', 'element "join_state" as state.forkjoin', 'element "Active start 2" as state.initial');
    assert.ok(notes(r, 'approximated').some(m => m.includes('Concurrent regions')));
});

test('state: odd and partial input does not throw and is reported', async () => {
    const r = fromPlantUml(`@startuml
hide empty description
state A #pink {
  [*] --> B
state C <<custom>>
A -[hidden]-> C
A -- C
A --> C : [g]
%%%
@enduml`);
    assert.equal(r.profile, 'uml.statemachine@1');
    await covers(r);
    assert.ok(notes(r, 'dropped').some(m => m.includes('hidden')));
    assert.ok(notes(r, 'dropped').some(m => m.includes('colour')));
    assert.ok(notes(r, 'dropped').some(m => m.includes('«custom»')));
    assert.ok(notes(r, 'unsupported').some(m => m.includes('not closed')));
    assert.ok(notes(r, 'unsupported').some(m => m.includes('%%%')));
    for (const text of ['@startuml\nstate\n@enduml', '@startuml\n[*] --> [*]\n@enduml', '@startuml\n[H] --> A\n@enduml', '@startuml\n}\nA --> B\n@enduml', '@startuml\nnote left of\nA --> B\n@enduml'])
        assert.doesNotThrow(() => fromPlantUml(text), text);
    assert.match(notes(fromPlantUml('@startuml\n[H] --> A\n@enduml'), 'unsupported').join(), /history/);
});

test('mermaid state diagrams are written as before by the shared writer', () => {
    const r = fromMermaid('stateDiagram-v2\n[*] --> A\nA --> B : go\nB --> [*]');
    assert.equal(r.profile, 'state.flat@1');
    has(r.sbnd, 'view "States" as state.flat@1', 'element "start" as state.initial', 'connect "A" to "B" as state.transition : "go"');
});
