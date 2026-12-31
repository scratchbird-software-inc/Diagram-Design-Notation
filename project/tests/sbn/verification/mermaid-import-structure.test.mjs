// Converters, step 2 (structure): Mermaid block, packet, requirement and C4 diagrams into SBN.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromMermaid} = await mod('convert/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (result, kind) => result.report.filter(n => !kind || n.kind === kind).map(n => n.message);
const clean = async r => { for (const level of ['structural', 'semantic', 'review']) assert.deepEqual(await errors(r.sbnd, level), [], level + '\n' + r.sbnd); };
const has = (r, ...lines) => { for (const line of lines) assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd); };

test('block: columns, spans, a nested group, arrows with labels; shapes, space and styling are reported', async () => {
    const r = fromMermaid(`block-beta
  columns 3
  Web["Web app"]:2 Api(("API"))
  space:3
  block:services:2
    columns 2
    Orders Payments["Payments svc"]
    Search:2
  end
  Db[("Database")]
  Web --> Api
  Api -- "orders" --> Orders
  Orders -->|sql| Db
  Payments --- Db
  Db <--> Search
  style Web fill:#f9f
`);
    assert.equal(r.profile, 'block.grid@1');
    await clean(r);
    has(r, 'view "Blocks" as block.grid@1', 'columns 3', 'element "Web" as object : "Web app"', 'element "services" as container', 'element "Payments" : "Payments svc"', 'span 2',
        'connect "Web" to "Api"', 'connect "Api" to "Orders"', 'title "orders"', 'title "sql"', 'connect "Db" to "Search"');
    assert.ok(/columns 2/.test(r.sbnd));
    assert.ok(notes(r, 'approximated').some(m => /circle shape/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /cylinder shape/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /Payments --- Db/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /two-way/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /space:3/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /style/.test(m)));
});

test('block: unclosed groups, stray end, block arrows, unknown text and an empty diagram do not throw', async () => {
    const r = fromMermaid('block\n  A B C:9\n  block\n    X Y\n  end\n  end\n  Z<["go"]>(right)\n  ???\n  A --> Q\n');
    await clean(r);
    has(r, 'element "group 1" as container', 'element "Z" as object : "go"', 'connect "A" to "Q"');
    assert.ok(notes(r, 'approximated').some(m => /no name/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /block arrow/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /no open block group/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /\?\?\?/.test(m)));
    const empty = fromMermaid('block-beta\n  columns 2\n');
    assert.equal(empty.sbnd, '');
    assert.ok(notes(empty, 'unsupported').some(m => /no blocks/.test(m)));
});

test('packet: ranges and single bits become one record with widths; a gap adds start bits', async () => {
    const r = fromMermaid(`---
title: TCP Packet
---
packet-beta
0-15: "Source Port"
16-31: "Destination Port"
32-63: "Sequence Number"
96-99: "Data Offset"
100-105: "Reserved"
106: "URG"
107: "ACK"
`);
    assert.equal(r.profile, 'packet.layout@1');
    await clean(r);
    has(r, 'view "TCP Packet" as packet.layout@1', 'as record', 'shape "record"', 'field.bits:integer.start:integer', '"Source Port".16.0', '"Sequence Number".32.32', '"Data Offset".4.96', '"URG".1.106');
    const tight = fromMermaid('packet\ntitle UDP\n+16: "Source"\n+16: "Dest"\n');
    await clean(tight);
    has(tight, 'field.bits:integer\n', '"Source".16', '"Dest".16');
    assert.ok(!tight.sbnd.includes('start'));
});

test('packet: an overlap, a backwards range, an unknown line and no fields are reported, never thrown', async () => {
    const r = fromMermaid('packet-beta\n0-15: "A"\n8-23: "B"\n40-30: "C"\nnonsense\n');
    await clean(r);
    assert.ok(r.sbnd.includes('"A".16'));
    assert.ok(!r.sbnd.includes('"B"'));
    assert.ok(notes(r, 'unsupported').some(m => /overlaps/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /ends before it starts/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /nonsense/.test(m)));
    const empty = fromMermaid('packet-beta\ntitle Nothing\n');
    assert.equal(empty.sbnd, '');
    assert.ok(notes(empty, 'unsupported').some(m => /no fields/.test(m)));
});

const REQ = `requirementDiagram
    requirement test_req {
    id: 1
    text: the test text.
    risk: high
    verifymethod: test
    }
    functionalRequirement test_req2 {
    id: 1.1
    text: the second test text.
    risk: low
    verifymethod: inspection
    }
    element test_entity {
    type: simulation
    docref: reqs/test_entity
    }
    element test_entity2 {
    type: word doc
    }
    test_entity - satisfies -> test_req2
    test_req - traces -> test_req2
    test_req - contains -> test_req2
    test_entity2 - verifies -> test_req
    test_req <- copies - test_entity2
    classDef x fill:#f9f
`;
test('requirement: requirements, elements and the seven relations map to SysML roles; risk and method are kept in the description', async () => {
    const r = fromMermaid(REQ);
    assert.equal(r.profile, 'sysml.requirements@1');
    await clean(r);
    has(r, 'element "test_req" as req.requirement', 'code "1"', 'text "the test text."', 'code "1.1"', 'stereotype "Functional requirement"', 'description "Risk: high. Verification method: test"',
        'element "test_entity" as req.implementation', 'description "Type: simulation. Document reference: reqs/test_entity"', 'element "test_entity2" as req.test',
        'connect "test_entity" to "test_req2" as sysml.satisfy', 'connect "test_req" to "test_req2" as sysml.trace', 'connect "test_req" to "test_req2" as sysml.composition',
        'connect "test_entity2" to "test_req" as sysml.verify', 'connect "test_entity2" to "test_req" as sysml.copy');
    assert.ok(notes(r, 'approximated').some(m => /test_req: risk and verification method/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /test_entity2 is drawn as a verification case/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /classDef/.test(m)));
});

test('requirement: unknown relations, undefined names, a requirement that verifies, missing ids and empty input are reported', async () => {
    const r = fromMermaid('requirementDiagram\nrequirement a {\n  risk: high\n}\nrequirement b {\n  id: 1\n  text: x\n}\na - weird -> b\na - contains -> zzz\nb - verifies -> a\nbogus line\n');
    await clean(r);
    const bad = notes(r, 'unsupported');
    for (const re of [/weird/, /zzz/, /only a verification case/, /bogus line/, /a: id is missing/]) assert.ok(bad.some(m => re.test(m)), String(re));
    assert.ok(!r.sbnd.includes('connect'));
    const empty = fromMermaid('requirementDiagram\n');
    assert.equal(empty.sbnd, '');
    assert.ok(notes(empty, 'unsupported').some(m => /nothing to convert/.test(m)));
});

test('c4 context: people and systems, external tags, relations with technology; boundaries and styling are reported', async () => {
    const r = fromMermaid(`C4Context
  title Banking
  Enterprise_Boundary(b0, "Bank") {
    Person(a, "Customer", "Uses the bank")
    System(s, "Internet Banking", "Shows accounts")
    SystemDb_Ext(m, "Mainframe", "Core data")
  }
  Person_Ext(b, "Visitor")
  BiRel(a, s, "Uses")
  Rel_D(s, m, "Gets data from", "HTTPS")
  UpdateLayoutConfig($c4ShapeInRow="3")
`);
    assert.equal(r.profile, 'c4.context@1');
    await clean(r);
    has(r, 'view "Banking" as c4.context@1', 'element "Customer" as c4.person', 'description "Uses the bank"', 'element "Mainframe" as c4.system', 'item "external"', 'element "Visitor" as c4.person',
        'connect "Customer" to "Internet Banking" as c4.rel : "Uses"', 'connect "Internet Banking" to "Customer" as c4.rel : "Uses"', 'connect "Internet Banking" to "Mainframe" as c4.rel : "Gets data from"', 'description "[HTTPS]"');
    assert.ok(notes(r, 'approximated').some(m => /BiRel/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /database shape/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /Boundary "Bank"/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /UpdateLayoutConfig/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /Rel_D/.test(m)));
});

test('c4 container and component: the system or container boundary becomes the one frame with its members', async () => {
    const c = fromMermaid(`C4Container
  Person(u, "Customer")
  System_Ext(mail, "E-Mail")
  System_Boundary(sb, "Banking") {
    Container(web, "Web App", "Java", "Serves pages")
    ContainerDb(db, "Database", "SQL")
    ContainerQueue(q, "Events", "Kafka")
  }
  Container(x, "Stray")
  Rel(u, web, "Uses", "HTTPS")
  Rel(web, db, "Reads")
  Rel_Back(mail, web, "Sends mail to")
`);
    assert.equal(c.profile, 'c4.container@1');
    await clean(c);
    has(c, 'regions', 'name "Banking"', 'element "Banking" as c4.system', 'element "Web App" as c4.container', 'element "Database" as c4.store', 'element "Events" as c4.queue', 'description "[Java] Serves pages"',
        'element "Stray" as c4.system', 'connect "Web App" to "E-Mail" as c4.rel : "Sends mail to"');
    assert.ok(notes(c, 'approximated').some(m => /Stray|x: outside the framing/.test(m)));
    const k = fromMermaid(`C4Component
  Container(spa, "SPA", "JavaScript")
  ContainerDb(db, "Database")
  Container_Boundary(api, "API") {
    Component(a, "Sign In", "Spring", "Signs in")
    Component(b, "Security")
  }
  Rel(spa, a, "Uses")
  Rel(a, b, "Calls")
  Rel(b, db, "Reads")
`);
    assert.equal(k.profile, 'c4.component@1');
    await clean(k);
    has(k, 'element "API" as c4.container', 'element "Sign In" as c4.component', 'element "Database" as c4.store', 'name "API"');
});

test('c4 dynamic and deployment: numbered messages; nested nodes become frames and relations get node or component roles', async () => {
    const d = fromMermaid(`C4Dynamic
  Container(c1, "SPA", "JS")
  ContainerDb(c4, "Database")
  Component(c2, "Controller")
  Rel(c1, c2, "Submits")
  RelIndex(1, c2, c4, "Reads", "JDBC")
  Rel(c2, c1, "Replies")
`);
    assert.equal(d.profile, 'c4.dynamic@1');
    await clean(d);
    has(d, 'element "Database" as database', 'element "Controller" as uml.component', 'as uml.message : "Reads"', 'seq "1"', 'seq "2"', 'seq "3"');
    assert.ok(notes(d, 'approximated').some(m => /no index given/.test(m)));
    const p = fromMermaid(`C4Deployment
  Deployment_Node(dc, "Data centre", "Rack") {
    Deployment_Node(srv, "Server", "Ubuntu") {
      Container(api, "API", "Java")
    }
    Deployment_Node(dbs, "DB server") {
      ContainerDb(db, "Database", "SQL")
    }
  }
  Rel(api, db, "Reads", "JDBC")
  Rel(srv, dbs, "Network")
  Rel(srv, db, "mixed")
`);
    assert.equal(p.profile, 'c4.deployment@1');
    await clean(p);
    has(p, 'element "Data centre" as uml.node', 'element "API" as uml.component', 'name "Server"', 'as uml.dependency : "Reads"', 'as uml.commpath : "Network"');
    assert.ok(notes(p, 'unsupported').some(m => /node to node or component to component/.test(m)));
    assert.ok(notes(p, 'approximated').some(m => /database shape/.test(m)));
});

test('c4: an empty diagram, an unknown function and an undefined relation endpoint are reported without throwing', async () => {
    const empty = fromMermaid('C4Context\n');
    assert.equal(empty.sbnd, '');
    assert.ok(notes(empty, 'unsupported').some(m => /no elements/.test(m)));
    const r = fromMermaid('C4Container\n  Container(a, "App")\n  Foo(1)\n  Rel(a, nobody, "bad")\n  oops\n');
    await clean(r);
    assert.ok(notes(r, 'approximated').some(m => /no frame is drawn/.test(m)));
    for (const re of [/"Foo"/, /nobody/, /oops/]) assert.ok(notes(r, 'unsupported').some(m => re.test(m)), String(re));
});
