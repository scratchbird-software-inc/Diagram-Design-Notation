// Converters, step 1: Mermaid flowchart, sequence, class, state and ER diagrams into SBN.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromMermaid, MERMAID_TYPES} = await mod('convert/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (result, kind) => result.report.filter(n => !kind || n.kind === kind).map(n => n.message);

const FLOW = `---
title: Checkout
---
flowchart LR
    %% a comment
    A([Start]) --> B[Check basket]
    B --> C{In stock?}
    C -->|yes| D[/Enter card/]
    C -- no --> E[(Orders DB)]
    subgraph pay [Payment]
        D
    end
    D --> F[[Ship order]] & G>Flag]
    F -.-> H((End))
    G --- H
    E --> H
    classDef hot fill:#f96
`;
test('flowchart: shapes become flowchart symbols, labels and groups are kept, styling is reported', async () => {
    const r = fromMermaid(FLOW);
    assert.equal(r.profile, 'flow.documented@2');
    assert.deepEqual(await errors(r.sbnd), []);
    for (const line of ['view "Checkout" as flow.documented@2', 'direction "right"', 'element "A" as flow.start : "Start"', 'element "C" as flow.decision : "In stock?"', 'element "D" as flow.io : "Enter card"',
        'element "E" as flow.storage : "Orders DB"', 'element "F" as flow.subprocess : "Ship order"', 'element "H" as flow.end : "End"', 'connect "C" to "D" as flow.next : "yes"', 'connect "C" to "E" as flow.next : "no"',
        'connect "D" to "F" as flow.next', 'connect "D" to "G" as flow.next', 'name "Payment"'])
        assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd);
    assert.ok(!r.sbnd.includes('a comment'));
    assert.ok(notes(r).some(m => m.includes('classDef')));
    assert.ok(notes(r, 'dropped').some(m => /dotted line style/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /G --- H/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /flag shape/.test(m)));
});

test('flowchart: dead ends convert, and the report says what SBN review will ask for', async () => {
    const r = fromMermaid('graph TD\n    A[Start here] --> B[Work]\n    A --> C{Choose}\n');
    assert.deepEqual(await errors(r.sbnd, 'semantic'), []);
    assert.ok(notes(r).some(m => /B leads nowhere/.test(m)));
    assert.ok(notes(r).some(m => /C: SBN's review check asks a decision/.test(m)));
});

const SEQ = `sequenceDiagram
    title Checkout
    actor U as User
    participant S as Shop
    participant B as Bank
    U->>S: Place order
    Note right of S: validates basket
    alt card valid
        S->>B: Charge
        B-->>S: OK
    else declined
        B--)S: Declined
    end
    loop every minute
        S-)B: Poll
    end
`;
test('sequence: participants, message order and kinds, and alt/loop blocks', async () => {
    const r = fromMermaid(SEQ);
    assert.equal(r.profile, 'uml.sequence@2');
    assert.deepEqual(await errors(r.sbnd), []);
    assert.ok(r.sbnd.includes('element "U" as uml.actor : "User"'));
    assert.ok(r.sbnd.includes('element "S" as object : "Shop"'));
    const order = [...r.sbnd.matchAll(/connect "(\w)" to "(\w)" as uml\.message named "message (\d)" : "([^"]+)"/g)].map(m => m[4]);
    assert.deepEqual(order, ['Place order', 'Charge', 'OK', 'Declined', 'Poll']);
    assert.match(r.sbnd, /named "message 3"[\s\S]*?sort "reply"/);
    assert.match(r.sbnd, /named "message 4"[\s\S]*?sort "asynch"/);
    assert.match(r.sbnd, /operator "alt"[\s\S]*guard "card valid"[\s\S]*id "message 2"[\s\S]*id "message 3"[\s\S]*guard "declined"[\s\S]*id "message 4"/);
    assert.match(r.sbnd, /operator "loop"[\s\S]*guard "every minute"/);
    assert.ok(r.sbnd.includes('// Note right of S: validates basket'));
});

const CLASS = `classDiagram
    class Animal {
        +String name
        -int age
        +makeSound()* void
        +count()$ int
    }
    Duck : +swim()
    class Flyer {
        <<interface>>
        +fly()
    }
    class Color {
        <<enumeration>>
        RED
    }
    Animal <|-- Duck
    Duck ..|> Flyer
    Zoo "1" *-- "many" Animal : houses
    Zoo o-- Keeper
    Duck --> Color
    Keeper ..> Zoo
`;
test('class: classes, interfaces, enumerations, members with visibility, and every relation kind', async () => {
    const r = fromMermaid(CLASS);
    assert.equal(r.profile, 'uml.structure@2');
    assert.deepEqual(await errors(r.sbnd), []);
    for (const line of ['element "Flyer" as uml.interface', 'element "Color" as uml.enumeration', 'connect "Duck" to "Animal" as uml.generalization', 'connect "Duck" to "Flyer" as uml.realization',
        'connect "Zoo" to "Animal" as uml.association : "houses"', 'source_mark "diamond"', 'mark "hollow-diamond"', 'multiplicity "many"', 'target_mark "open"', 'connect "Keeper" to "Zoo" as uml.dependency'])
        assert.ok(r.sbnd.includes(line), line);
    assert.match(r.sbnd, /element "Animal age" as field : "age"[\s\S]*?datatype "int"[\s\S]*?visibility "private"/);
    assert.match(r.sbnd, /element "Animal makeSound" as field : "makeSound\(\)"[\s\S]*?kind "operation"[\s\S]*?abstract true/);
    assert.match(r.sbnd, /element "Animal count" as field : "count\(\)"[\s\S]*?static true/);
    assert.match(r.sbnd, /element "Color RED" as field : "RED"[\s\S]*?kind "literal"/);
});

const STATE = `stateDiagram-v2
    [*] --> Draft
    Draft --> Fulfilment : submit [paid]
    state Fulfilment {
        [*] --> Packing
        Packing --> [*]
    }
    state "Order closed" as Closed
    Fulfilment --> Closed
    Closed --> [*]
`;
test('state: starts and ends per level, composite states as regions, transition labels', async () => {
    const r = fromMermaid(STATE);
    assert.equal(r.profile, 'state.composite@1');
    assert.deepEqual(await errors(r.sbnd), []);
    for (const line of ['element "start" as state.initial', 'element "Fulfilment start" as state.initial', 'element "Fulfilment end" as state.final', 'element "Closed" as state.state : "Order closed"', 'connect "Draft" to "Fulfilment" as state.transition : "submit [paid]"', 'scope'])
        assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd);
    assert.equal(fromMermaid('stateDiagram\n    [*] --> A\n    A --> [*]\n').profile, 'state.flat@1');
});

const ER = `erDiagram
    CUSTOMER ||--o{ ORDER : places
    ORDER ||--|{ LINE-ITEM : contains
    CUSTOMER }|..|{ DELIVERY-ADDRESS : uses
    CUSTOMER {
        string name PK "full name"
        string email UK
    }
`;
test('ER: entities, attributes with keys and comments, crow\'s-foot cardinality on both ends', async () => {
    const r = fromMermaid(ER);
    assert.equal(r.profile, 'erd.crowfoot@1');
    assert.deepEqual(await errors(r.sbnd), []);
    for (const line of ['element "LINE-ITEM" as entity', 'field.type.key.comment', '"name"."string".primary."full name"', '"email"."string".candidate', 'connect "CUSTOMER" to "ORDER" as ref : "places"', 'source_mark "one"', 'target_mark "zeromany"', 'target_mark "many"'])
        assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd);
    assert.ok(notes(r, 'approximated').some(m => /non-identifying/.test(m)));
});

test('unsupported types and empty input explain themselves', () => {
    // Step 2 added the other Mermaid types; the ones SBN has no counterpart for yet are still reported, never guessed.
    for (const word of ['architecture-beta', 'kanban', 'zenuml']) {
        const r = fromMermaid(word + '\n    title Plan\n');
        assert.equal(r.sbnd, '');
        assert.equal(r.report[0].kind, 'unsupported');
        assert.match(r.report[0].message, new RegExp(`"${word}" diagram is not supported yet`));
    }
    assert.equal(fromMermaid('').report[0].message, 'No Mermaid diagram found');
    for (const word of ['flowchart', 'graph', 'sequenceDiagram', 'classDiagram', 'stateDiagram', 'stateDiagram-v2', 'erDiagram']) assert.ok(MERMAID_TYPES.includes(word), word);
});

test('the "Coming from Mermaid?" page shows exactly what the converter writes, and it verifies', async () => {
    const {readFileSync} = await import('node:fs');
    const pairs = JSON.parse(readFileSync('tooling/website/content/from-mermaid.json', 'utf8'));
    assert.ok(pairs.length >= 3);
    for (const pair of pairs) {
        assert.equal(fromMermaid(pair.mermaid).sbnd, pair.sbnd, pair.title + ': regenerate tooling/website/content/from-mermaid.json');
        assert.deepEqual(await errors(pair.sbnd), [], pair.title);
    }
});
