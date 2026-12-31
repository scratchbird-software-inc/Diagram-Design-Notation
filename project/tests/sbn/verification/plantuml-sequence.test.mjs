// Converters: PlantUML sequence diagrams into SBN (uml.sequence@2).
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromPlantUml, fromMermaid} = await mod('convert/src/index.js');
const {splitBlocks, prepare} = await mod('convert/src/plantuml/common.js');
const {fromPlantUmlSequence} = await mod('convert/src/plantuml/sequence.js');
const {Notes} = await mod('convert/src/common.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (result, kind) => result.report.filter(n => !kind || n.kind === kind).map(n => n.message);
// The sequence converter called directly, so these tests do not depend on how the front end detects the kind.
const seq = text => {
    const notes = new Notes(), prepared = prepare(splitBlocks(text)[0], notes);
    return fromPlantUmlSequence(prepared.lines, {notes, kind: 'sequence', index: 1, count: 1, ...(prepared.title ? {title: prepared.title} : {})});
};
/** The `connect` block of a message by its text, up to the next connect. */
const message = (sbn, text) => { const i = sbn.indexOf(`: "${text}"\n`); assert.ok(i >= 0, 'no message ' + text); const j = sbn.indexOf('    connect', i); return sbn.slice(i, j < 0 ? undefined : j); };
const head = (sbn, text) => { const i = sbn.indexOf(`: "${text}"\n`); return sbn.slice(sbn.lastIndexOf('connect', i), i); };

const SHOP = `@startuml
title Order flow
autonumber
actor "Customer Name" as C #lightblue
participant Web <<Frontend>>
boundary B
database DB
collections Col
queue Q
entity Ent
C -> Web : place order
activate Web
Web -> DB : save
DB --> Web : ok
Web ->> Q : enqueue
Web <-> C : both
[-> Web : incoming
Web ->] : outgoing
Web -> Web : self
deactivate Web
@enduml`;
test('participants, arrow forms, autonumber, gates and activations carry their meaning', async () => {
    const r = seq(SHOP);
    assert.equal(r.profile, 'uml.sequence@2'); assert.equal(r.diagram, 'sequence');
    assert.deepEqual(await errors(r.sbnd), []);
    for (const line of ['view "Order flow" as uml.sequence@2', 'element "C" as uml.actor : "Customer Name"', 'element "Web" as object', 'element "B" as object', 'element "DB" as database', 'element "Col" as collection', 'element "Q" as queue', 'element "Ent" as entity'])
        assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd);
    assert.match(message(r.sbnd, 'place order'), /sort "synch"\s+seq "1"/);
    assert.match(message(r.sbnd, 'ok'), /sort "reply"\s+seq "3"/);
    assert.match(message(r.sbnd, 'enqueue'), /sort "asynch"/);
    assert.ok(head(r.sbnd, 'ok').includes('connect "DB" to "Web"'));
    assert.ok(head(r.sbnd, 'both').includes('connect "Web" to "C"'));
    assert.match(message(r.sbnd, 'incoming'), /sort "synch"\s+gate "source"/);
    assert.match(message(r.sbnd, 'outgoing'), /sort "synch"\s+gate "target"/);
    assert.ok(head(r.sbnd, 'self').includes('connect "Web" to "Web"'));
    assert.match(r.sbnd, /element "Web" as object\s+with\s+id "Web"\s+metadata\s+x_activation\s+item\s+from\s+id "message 1"\s+to\s+id "message 8"/);
    assert.ok(notes(r, 'dropped').some(m => /colour/.test(m)) && notes(r, 'dropped').some(m => /Stereotype/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /boundary lifeline/.test(m)) && notes(r, 'approximated').some(m => /two-way/.test(m)));
});

test('autonumber start, step and format; quoted names, aliases and participant order', async () => {
    const r = seq(`@startuml
autonumber 10 5 "<b>[000]"
participant "Long Name" as L
participant Z as "Zed Zed" order 5
Alice -> "Long Name" : call
L -> Z : two
@enduml`);
    assert.deepEqual(await errors(r.sbnd), []);
    assert.ok(r.sbnd.indexOf('element "Z"') < r.sbnd.indexOf('element "L"'), 'order 5 comes first');
    assert.ok(r.sbnd.includes('element "Z" as object : "Zed Zed"') && r.sbnd.includes('element "L" as object : "Long Name"'));
    assert.match(message(r.sbnd, 'call'), /seq "\[010\]"/); assert.match(message(r.sbnd, 'two'), /seq "\[015\]"/);
    assert.ok(head(r.sbnd, 'call').includes('connect "Alice" to "L"'));
    assert.equal(r.sbnd.match(/element "/g).length, 3);
});

const FRAMES = `@startuml
participant A
participant B
A -> B : start
alt payment ok
  B -> A : charge
  loop 3 times
    A -> B : retry
  end
else payment failed
  B --> A : sorry
end
opt maybe
  A -> B : extra
end
par
  A -> B : left
also
  A -> B : right
end
critical Region
  A -> B : locked
end
break stop
  A -> B : leave
end
group My label [more]
  A -> B : grouped
end
ref over A, B : see other
note right of A : remember
note over A, B
  two lines
  of note
end note
== Phase two ==
... later ...
|||
box "Internal"
participant C
end box
A -> C : last
@enduml`;
test('frames become combined fragments with guards and operands; notes, dividers, delays and boxes become comments', async () => {
    const r = seq(FRAMES);
    assert.deepEqual(await errors(r.sbnd), []);
    const alt = message(r.sbnd, 'charge');
    assert.match(alt, /operator "alt"[\s\S]*guard "payment ok"[\s\S]*guard "payment failed"[\s\S]*id "message 4"/);
    assert.match(alt, /fragments\s+item\s+operator "loop"\s+operands\s+item\s+guard "3 times"[\s\S]*id "message 3"/);
    assert.match(message(r.sbnd, 'extra'), /operator "opt"[\s\S]*guard "maybe"/);
    assert.match(message(r.sbnd, 'left'), /operator "par"[\s\S]*id "message 6"[\s\S]*id "message 7"/);
    assert.match(message(r.sbnd, 'locked'), /operator "critical"[\s\S]*guard "Region"/);
    assert.match(message(r.sbnd, 'leave'), /operator "break"[\s\S]*guard "stop"/);
    assert.match(message(r.sbnd, 'grouped'), /operator "seq"[\s\S]*guard "My label: more"/);
    for (const comment of ['// Interaction reference over A, B: see other', '// Note right of A: remember', '// Note over A, B: two lines of note', '// Divider: Phase two', '// Delay: later', '// Box "Internal" groups lifelines: C'])
        assert.ok(r.sbnd.includes(comment), comment + '\n' + r.sbnd);
    assert.ok(notes(r, 'approximated').some(m => /group frame/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /spacing/.test(m)));
});

test('activation shorthand, return, create and destroy', async () => {
    const r = seq(`@startuml
Alice -> Bob ++ : ask
Bob -> Carol ** : make
Bob -> Bob ++ : inner
return inner done
return answer
Alice -> Bob !! : kill
Alice -> Dan : plain
destroy Dan
@enduml`);
    assert.deepEqual(await errors(r.sbnd), []);
    assert.match(message(r.sbnd, 'make'), /sort "create"/);
    assert.ok(head(r.sbnd, 'inner done').includes('connect "Bob" to "Bob"'));
    const answer = head(r.sbnd, 'answer'); assert.ok(answer.includes('connect "Bob" to "Alice"'));
    assert.match(message(r.sbnd, 'answer'), /sort "reply"\s+x_return true/);
    assert.match(message(r.sbnd, 'kill'), /sort "delete"/);
    assert.match(message(r.sbnd, 'plain'), /sort "delete"/);
    assert.match(r.sbnd, /element "Bob" as object\s+with[\s\S]*x_activation[\s\S]*from\s+id "message 1"\s+to\s+id "message 5"/);
    assert.ok(notes(r, 'approximated').some(m => /marked "delete"/.test(m)));
});

test('lost messages at a gateway, hidden arrows, half heads and unknown statements are reported, never invented', async () => {
    const r = seq(`@startuml
participant A
participant B
A ->x] : gone
A ->x B : crossed
A ->o B : circle
A -\\ B : half
A -[hidden]-> B : layout
A -[#red]> B : coloured
this is not a message
else nothing
end
@enduml`);
    assert.deepEqual(await errors(r.sbnd), []);
    assert.match(message(r.sbnd, 'gone'), /sort "lost"\s+gate "target"/);
    assert.match(message(r.sbnd, 'crossed'), /sort "synch"/);
    assert.ok(!r.sbnd.includes('"layout"'));
    assert.ok(notes(r, 'approximated').some(m => /lost message/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /Circle/.test(m)) && notes(r, 'dropped').some(m => /Half arrowhead/.test(m)) && notes(r, 'dropped').some(m => /hidden/.test(m)) && notes(r, 'dropped').some(m => /Arrow colour/.test(m)));
    for (const text of ['Statement not understood: this is not a message', '"else" outside a matching block', '"end" with no open block']) assert.ok(notes(r, 'unsupported').includes(text), text);
});

test('empty, lifeline-only, unclosed and nonsense input does not throw', async () => {
    const empty = seq('@startuml\n@enduml');
    assert.equal(empty.sbnd, ''); assert.equal(empty.report.length, 1);
    const only = seq('@startuml\nparticipant A\nparticipant B as "Bee"\n@enduml');
    assert.deepEqual(await errors(only.sbnd), []);
    assert.ok(only.sbnd.includes('element "B" as object : "Bee"'));
    const open = seq('@startuml\nalt x\nA -> B : m\nnote left\nnever closed\n@enduml');
    assert.deepEqual(await errors(open.sbnd), []);
    assert.ok(notes(open, 'unsupported').some(m => /not closed/.test(m)));
    assert.ok(open.sbnd.includes('operator "alt"'));
    for (const text of ['A -> ', '-> B', 'A -x- B', '[-> ]', 'autonumber 1.1.1', 'return', 'A -> B ++ ++', 'note over', '..', '== x', 'ref over', '& A -> B']) assert.doesNotThrow(() => seq(`@startuml\n${text}\n@enduml`), text);
    assert.deepEqual(seq(SHOP).sbnd, seq(SHOP).sbnd);
});

test('autonumber stop and inc are reported, and a header is dropped', async () => {
    const r = seq('@startuml\nautonumber\nA -> B : one\nautonumber inc A\nA -> B : two\n@enduml');
    assert.deepEqual(await errors(r.sbnd), []);
    assert.ok(notes(r, 'unsupported').some(m => /autonumber inc/.test(m)));
    const t = seq('@startuml\nA -> B : one\nautonumber 1.1.1\nA -> B : two\n@enduml');
    assert.ok(notes(t, 'unsupported').some(m => /whole numbers/.test(m)));
});

test('a plain PlantUML file converts through fromPlantUml, and the Mermaid converter still writes the same SBN', async () => {
    const r = fromPlantUml('@startuml\nAlice -> Bob: hello\nBob --> Alice: hi\n@enduml');
    assert.equal(r.profile, 'uml.sequence@2');
    assert.deepEqual(await errors(r.sbnd), []);
    assert.ok(r.sbnd.includes('connect "Bob" to "Alice" as uml.message named "message 2" : "hi"'));
    const m = fromMermaid('sequenceDiagram\n    actor A as Alice\n    A->>B: hello\n    alt ok\n      B-->>A: fine\n    end');
    assert.ok(m.sbnd.includes('element "A" as uml.actor : "Alice"') && m.sbnd.includes('operator "alt"') && !m.sbnd.includes('seq "'));
    assert.deepEqual(await errors(m.sbnd), []);
});
