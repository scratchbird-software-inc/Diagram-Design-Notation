// Converters: PlantUML use case, component, deployment and C4 diagrams into SBN.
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
const has = (r, ...lines) => { for (const line of lines) assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd); };
const lacks = (r, ...lines) => { for (const line of lines) assert.ok(!r.sbnd.includes(line), 'unexpected: ' + line + '\n' + r.sbnd); };
const clean = async r => { assert.ok(r.sbnd, JSON.stringify(r.report)); for (const level of ['structural', 'semantic', 'review']) assert.deepEqual(await errors(r.sbnd, level), [], level + '\n' + r.sbnd); };
const said = (r, kind, re) => assert.ok(notes(r, kind).some(m => re.test(m)), `${kind} ${re}\n${notes(r).join('\n')}`);

const SHOP_UC = `@startuml
title Shop use cases
left to right direction
skinparam packageStyle rectangle
actor Customer as C
actor "Support Agent" as S
actor Admin
:Bank: as B
S <|-- Admin
rectangle "Shop system" {
  usecase "Browse" as UC1
  usecase "Pay" as UC2
  (Login) as UC3
  (Refund) as UC4
  package Inner {
    usecase Audit
  }
}
C --> UC1
C --> UC2 : pays
UC2 .> UC3 : <<include>>
UC4 .> UC2 : <<extend>>
S -- UC4
UC2 -- B
Admin --> Audit
UC1 --> UC3
Visitor --> UC1
note left of C : a note
@enduml`;
test('use case: actors, use cases, frames, include / extend / generalization, associations', async () => {
    const r = fromPlantUml(SHOP_UC);
    assert.equal(r.diagram, 'usecase'); assert.equal(r.profile, 'uml.usecase@1');
    await clean(r);
    has(r, 'view "Shop use cases" as uml.usecase@1', 'direction "right"', 'element "Customer" as uml.actor', 'element "Bank" as uml.actor', 'element "Pay" as uml.usecase',
        'name "Shop system"', 'name "Inner"', 'connect "Admin" to "Support Agent" as uml.generalization', 'connect "Customer" to "Pay" as uml.uses : "pays"',
        'connect "Pay" to "Login" as uml.include', 'connect "Refund" to "Pay" as uml.extend', 'connect "Support Agent" to "Refund" as uml.uses', 'connect "Bank" to "Pay" as uml.uses');
    said(r, 'dropped', /skinparam/); said(r, 'dropped', /note/i);
    said(r, 'approximated', /"Visitor" is used in a link but not declared; drawn as an actor/);
    said(r, 'approximated', /plain frame.*not as the system boundary/);
    said(r, 'unsupported', /Browse to Login: SBN joins two use cases only by include, extend or generalization/);
});

test('use case: include and extend written as plain labels, a frame named like a use case, a business actor, cycles', async () => {
    const r = fromPlantUml('@startuml\nactor/ clerk\nrectangle checkout {\n  clerk -- (checkout)\n  (checkout) .> (payment) : include\n  (help) .> (checkout) : extends\n}\n(payment) .> (checkout) : <<include>>\n@enduml');
    await clean(r);
    has(r, 'connect "checkout" to "payment" as uml.include', 'connect "help" to "checkout" as uml.extend', 'connect "clerk" to "checkout" as uml.uses');
    said(r, 'approximated', /the label "include" is read as the <<include>> relationship/);
    said(r, 'dropped', /business variant/);
    said(r, 'unsupported', /payment to checkout: this include would close a cycle/);
});

test('use case: edge cases do not throw and are reported', async () => {
    const odd = fromPlantUml('@startuml\nactor A\nA --> A\n(x) --> (x)\nA -[#red]-> (Z)\nA -[hidden]-> (Z)\nnonsense here\npackage P {\n@enduml');
    await clean(odd);
    said(odd, 'unsupported', /A to A: a link from an element to itself/); said(odd, 'unsupported', /Statement not understood: nonsense here/);
    said(odd, 'unsupported', /"P" is not closed/); said(odd, 'dropped', /hidden link/); said(odd, 'dropped', /Colour or line style on the link/);
    const mixed = fromPlantUml('@startuml\nactor A\ncomponent X\ninterface I\nA -- (U)\nA -- X\n@enduml');
    await clean(mixed); lacks(mixed, 'element "X"'); said(mixed, 'unsupported', /component "X" is not an actor or use case/);
    const note = fromPlantUml('@startuml\nactor A\n(U)\nnote "t" as N2\nA -- (U)\nN2 .. A\n@enduml');
    await clean(note); lacks(note, 'N2'); said(note, 'dropped', /link to the note "N2"/);
    const none = fromPlantUml('@startuml\nusecase\n@enduml');
    assert.equal(none.sbnd, ''); assert.ok(none.report.length >= 1);
});

const SHOP_COMP = `@startuml
title Web shop
left to right direction
package "Frontend" {
  [Web UI] as UI
  [Mobile App]
}
rectangle "Backend" {
  component "Order Service" as OS <<service>> #lightblue
  [Payment]
  interface "REST API" as API
}
database "Orders DB" as DB
() "Legacy" as LG
UI --> API : calls
[Mobile App] ..> API
OS -- API
OS ..> [Payment] : uses
[Payment] ..|> LG
OS --> DB
note right of OS : the core
foo
@enduml`;
test('component: components, interfaces, groups as frames, dependencies, provided and realization', async () => {
    const r = fromPlantUml(SHOP_COMP);
    assert.equal(r.diagram, 'component'); assert.equal(r.profile, 'uml.structure@2');
    await clean(r);
    has(r, 'view "Web shop" as uml.structure@2', 'direction "right"', 'name "Frontend"', 'name "Backend"', 'element "Order Service" as uml.component', 'element "REST API" as uml.interface',
        'element "Legacy" as uml.interface', 'connect "Web UI" to "REST API" as uml.dependency : "calls"', 'connect "Order Service" to "REST API" as uml.provided',
        'connect "Order Service" to "Payment" as uml.dependency : "uses"', 'connect "Payment" to "Legacy" as uml.realization', 'element "Orders DB" as uml.component');
    said(r, 'dropped', /Stereotype on "Order Service"/); said(r, 'dropped', /Colour or line style on "Order Service"/);
    said(r, 'approximated', /database "Orders DB" is drawn as a component/); said(r, 'approximated', /plain link between a component and an interface is drawn as the interface the component provides/);
    said(r, 'unsupported', /Statement not understood: foo/);
});

test('component: ports make a composite structure; assembly joins ports, connectors keep end multiplicities', async () => {
    const r = fromPlantUml('@startuml\ncomponent Shop {\n  portin orders\n  portout events\n  [Cart]\n}\ncomponent Warehouse {\n  port stock\n}\ninterface Billing\norders --> stock\nShop - Billing\n[Cart] "1" -- "*" [Warehouse] : holds\n@enduml');
    assert.equal(r.profile, 'uml.composite@1');
    await clean(r);
    has(r, 'element "orders" as core::Port', 'direction "input"', 'direction "output"', 'element "stock" as core::Port', 'connect "Shop" to "Warehouse" as uml.assembly', 'connect "Shop" to "Billing" as uml.provided',
        'connect "Cart" to "Warehouse" as uml.connector : "holds"', 'multiplicity "1"', 'multiplicity "*"');
    assert.ok(r.sbnd.indexOf('core::Port') < r.sbnd.indexOf('view "Component diagram"'));
    said(r, 'approximated', /assembly connector has no arrowhead/);
});

test('component: a bare undeclared name is an interface, a bracketed one a component; edge cases', async () => {
    const r = fromPlantUml('@startuml\nDataAccess - [First Component]\n[First Component] ..> HTTP : use\n@enduml');
    await clean(r);
    has(r, 'element "DataAccess" as uml.interface', 'element "HTTP" as uml.interface', 'connect "First Component" to "DataAccess" as uml.provided', 'connect "First Component" to "HTTP" as uml.dependency : "use"');
    said(r, 'approximated', /"DataAccess" is used in a link but not declared; drawn as an interface/);
    const odd = fromPlantUml('@startuml\ncomponent A {\n component B {\n  component C\n }\n}\npackage P {\n}\nport lost\nA --> C\nP --> A\nA --> A\n[A] -- [B] : x\n@enduml');
    await clean(odd);
    said(odd, 'unsupported', /port "lost" is outside a component|The port "lost" is outside a component/); said(odd, 'unsupported', /the package "P" is a group/); said(odd, 'unsupported', /link from an element to itself/);
    assert.equal(fromPlantUml('@startuml\ncomponent\n@enduml').sbnd, '');
    const note = fromPlantUml('@startuml\n[A]\nnote as N1\n x\nend note\nN1 .. [A]\n@enduml');
    await clean(note); lacks(note, 'N1', 'connect'); said(note, 'dropped', /link to the note "N1"/);
});

const SHOP_DEP = `@startuml
title Shop deployment
cloud "Internet" as net
node "Web Server" as web {
  node "Tomcat" as tc {
    artifact "shop.war" as war
    component "Cart" as cart
  }
  folder "config" {
    file "app.yml" as yml
  }
}
database "Orders DB" as db
queue "Events" as q
node "Load Balancer" as lb
actor Bob
net "1" -- "*" lb : https
lb --> web : <<TCP>>
web -down-> db
tc ..> q
war ..> web : <<deploy>>
war ..> yml : <<manifest>>
war --> db
note right of db : data
@enduml`;
test('deployment: nodes nest as scoped frames, artifacts and components, communication paths, deploy and manifest', async () => {
    const r = fromPlantUml(SHOP_DEP);
    assert.equal(r.diagram, 'deployment'); assert.equal(r.profile, 'uml.deployment@1');
    await clean(r);
    has(r, 'view "Shop deployment" as uml.deployment@1', 'element "Web Server" as uml.node', 'element "Tomcat" as uml.node', 'element "shop.war" as uml.artifact', 'element "Cart" as uml.component',
        'element "app.yml" as uml.artifact', 'element "Orders DB" as uml.node', 'connect "Internet" to "Load Balancer" as uml.commpath : "https"', 'multiplicity "*"',
        'connect "Load Balancer" to "Web Server" as uml.commpath : "«TCP»"', 'connect "shop.war" to "Web Server" as uml.deploy', 'connect "shop.war" to "app.yml" as uml.manifest');
    assert.equal((r.sbnd.match(/scope\n\s+id "(Web Server|Tomcat)"/g) ?? []).length, 2);
    said(r, 'approximated', /cloud "Internet" is drawn as a node/); said(r, 'approximated', /file "app.yml" is drawn as an artifact/); said(r, 'approximated', /communication path has no direction/);
    said(r, 'unsupported', /actor "Bob" has no shape in a deployment diagram/); said(r, 'unsupported', /shop.war to Orders DB: .*artifact and a node says none/);
    said(r, 'dropped', /Direction hint "down"/);
});

test('deployment: edge cases (body text, self links, cycles of groups, empty) do not throw', async () => {
    const r = fromPlantUml('@startuml\nnode N [\n line one\n line two\n]\ncard K\nN -- K\nN -> N\nN <-> K : both\nrectangle R {\n}\n@enduml');
    await clean(r);
    has(r, 'element "line one line two" as uml.node'); said(r, 'unsupported', /link from an element to itself/); said(r, 'approximated', /mark at both ends/); said(r, 'approximated', /rectangle "R" holds no element/);
    assert.equal(fromPlantUml('@startuml\nnode\n@enduml').sbnd, '');
    const nothing = fromPlantUml('@startuml\nfolder F {\n actor A\n}\n@enduml');
    assert.equal(nothing.sbnd, ''); said(nothing, 'unsupported', /no element SBN can draw/);
    assert.equal(fromPlantUml('@startuml\nnode A\nartifact B\nA .. B\n@enduml').profile, 'uml.deployment@1');
});

const BANK = `@startuml
!include <C4/C4_Container>
title Internet Banking
LAYOUT_WITH_LEGEND()
Person(customer, "Customer", "A bank customer")
System_Ext(mail, "E-mail", "Sends mail")
System_Boundary(bank, "Internet Banking") {
  Container(web, "Web App", "Java, Spring", "Delivers the pages")
  ContainerDb(db, "Database", $techn="PostgreSQL", $descr="Stores accounts", $tags="x")
  ContainerQueue(q, "Queue", "Kafka")
}
Rel(customer, web, "Uses", "HTTPS")
Rel_D(web, db, "Reads from and writes to", "JDBC")
Rel_Back(db, web, "x")
BiRel(web, q, "sync")
Rel(web, mail, "Sends e-mail using", "SMTP")
Lay_R(web, db)
@enduml`;
test('C4: a container view; the level is read from the macros, named arguments carry, layout and styling are reported', async () => {
    const r = fromPlantUml(BANK);
    assert.equal(r.diagram, 'c4'); assert.equal(r.profile, 'c4.container@1');
    await clean(r);
    has(r, 'view "Internet Banking" as c4.container@1', 'element "Customer" as c4.person', 'element "E-mail" as c4.system', 'x_c4tag', 'element "Web App" as c4.container', 'description "[Java, Spring] Delivers the pages"',
        'element "Database" as c4.store', 'description "[PostgreSQL] Stores accounts"', 'element "Queue" as c4.queue', 'connect "Customer" to "Web App" as c4.rel : "Uses"', 'description "[HTTPS]"',
        'connect "Web App" to "Queue" as c4.rel : "sync"', 'connect "Queue" to "Web App" as c4.rel : "sync"', 'name "Internet Banking"');
    said(r, 'dropped', /"LAYOUT_WITH_LEGEND" is a styling/); said(r, 'dropped', /\$tags/); said(r, 'dropped', /Rel_D: the direction hint/); said(r, 'approximated', /BiRel: a two-way relationship is drawn as two/);
    // The include line names the level (C4_Container), so nothing is guessed and nothing is reported about it.
    assert.ok(!r.report.some(n => /C4 level is not written|!include/.test(n.message)));
});

test('C4: context, component, deployment and dynamic levels pick their SBN profiles', async () => {
    const ctx = fromPlantUml('@startuml\nPerson(u, "User")\nSystem(s, "Shop", "Sells things")\nSystemDb_Ext(erp, "ERP")\nRel(u, s, "uses")\nRel_Neighbor(s, erp, "syncs")\n@enduml');
    assert.equal(ctx.profile, 'c4.context@1'); await clean(ctx); has(ctx, 'connect "Shop" to "ERP" as c4.rel : "syncs"');
    const cmp = fromPlantUml('@startuml\nContainer_Boundary(api, "API") {\n  Component(c1, "Controller", "Spring MVC")\n  Component(c2, "Service", "Spring")\n}\nRel(c1, c2, "calls")\n@enduml');
    assert.equal(cmp.profile, 'c4.component@1'); await clean(cmp); has(cmp, 'element "Controller" as c4.component');
    const dep = fromPlantUml('@startuml\nDeployment_Node(dc, "Data centre", "Ubuntu") {\n  Deployment_Node(app, "App server", "Tomcat") {\n    Container(api, "API", "Java")\n  }\n}\nNode(dbn, "DB server") {\n  ContainerDb(db, "DB", "PG")\n}\nRel(api, db, "reads")\n@enduml');
    assert.equal(dep.profile, 'c4.deployment@1'); await clean(dep); has(dep, 'element "App server" as uml.node', 'connect "API" to "DB" as uml.dependency : "reads"');
    const dyn = fromPlantUml('@startuml\nContainer(a, "A", "Java")\nContainer(b, "B", "Go")\nRelIndex(1, a, b, "calls")\nRelIndex(2, b, a, "replies")\n@enduml');
    assert.equal(dyn.profile, 'c4.dynamic@1'); await clean(dyn); has(dyn, 'seq "1"', 'seq "2"');
});

test('C4: multi-line calls, unknown macros, unbalanced braces and empty diagrams do not throw', async () => {
    const r = fromPlantUml('@startuml\nPerson(u, "U",\n  "desc")\nSystem(s, "S")\nRel(u, s,\n "uses")\nRel(u, zz, "x")\nBogus(x)\n}\n@enduml');
    await clean(r); has(r, 'description "desc"', 'connect "U" to "S" as c4.rel : "uses"');
    said(r, 'unsupported', /"Bogus" is not a C4 macro/); said(r, 'unsupported', /"}" with no open boundary/); said(r, 'unsupported', /zz is not an element/);
    const open = fromPlantUml('@startuml\nSystem_Boundary(a, "A") {\nContainer(b, "B")\n@enduml');
    said(open, 'unsupported', /boundary "A" is not closed/);
    const empty = fromPlantUml('@startuml\nPerson()\n@enduml');
    assert.equal(empty.sbnd, ''); said(empty, 'unsupported', /no elements to convert/);
});

test('the Mermaid C4 converter still writes the same SBN after its writer was shared', async () => {
    const r = fromMermaid('C4Context\n  title Banking\n  Person(c, "Customer", "A customer")\n  System(s, "Banking", "Holds accounts")\n  Rel(c, s, "Uses", "HTTPS")');
    assert.equal(r.profile, 'c4.context@1'); await clean(r);
    has(r, 'view "Banking" as c4.context@1', 'element "Customer" as c4.person', 'connect "Customer" to "Banking 2" as c4.rel : "Uses"');
});
