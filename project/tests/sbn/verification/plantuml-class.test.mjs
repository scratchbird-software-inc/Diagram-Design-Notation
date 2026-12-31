// Converters: PlantUML class diagrams, object diagrams and entity (IE) diagrams into SBN.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromPlantUml} = await mod('convert/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (result, kind) => result.report.filter(n => !kind || n.kind === kind).map(n => n.message);
const has = (r, ...lines) => { for (const line of lines) assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd); };
const clean = async r => { for (const level of ['structural', 'semantic', 'review']) assert.deepEqual(await errors(r.sbnd, level), [], level + '\n' + r.sbnd); };

const SHOP = `@startuml
title Menagerie
left to right direction
skinparam shadowing false
package "Domain" {
  abstract class Animal<T> <<Entity>> {
    - name : String
    # age : int
    + {static} count : int
    + {abstract} speak() : void
    ~ String describe(int x)
    --
    +getName() : String
  }
  interface Flyer {
    fly()
  }
  class Duck extends Animal implements Flyer
  enum Color {
    RED
    GREEN
  }
}
class "Zoo Keeper" as Keeper #pink
Animal <|-- Dog
Zoo "1" *-- "0..*" Animal : houses >
Keeper o-- Zoo
Keeper ..> Zoo : visits
Keeper --> Color
note left of Dog : A good boy
note "floating" as N1
N1 .. Animal
@enduml`;
test('class: classes, interfaces, enums, members, generics, packages, relations, notes; styling is reported', async () => {
    const r = fromPlantUml(SHOP);
    assert.equal(r.profile, 'uml.structure@2'); assert.equal(r.diagram, 'class');
    await clean(r);
    has(r, 'view "Menagerie" as uml.structure@2', 'direction "right"', 'element "Animal" as uml.class : "«abstract, Entity» Animal"', 'element "Flyer" as uml.interface', 'element "Color" as uml.enumeration', 'element "Keeper" as uml.class : "Zoo Keeper"',
        'element "Domain" as uml.package', 'scope', 'visibility "private"', 'visibility "protected"', 'visibility "package"', 'static true', 'abstract true', 'kind "literal"', 'kind "operation"', 'datatype "String"',
        'element "Animal speak" as field : "speak()"', 'element "Animal describe" as field : "describe(int x)"',
        'x_template', 'item "T"', 'connect "Duck" to "Animal" as uml.generalization', 'connect "Duck" to "Flyer" as uml.realization', 'connect "Dog" to "Animal" as uml.generalization',
        'connect "Zoo" to "Animal" as uml.association : "houses"', 'source_mark "diamond"', 'multiplicity "0..*"', 'mark "hollow-diamond"', 'connect "Keeper" to "Zoo" as uml.dependency : "visits"', 'target_mark "open"', 'text "A good boy"', 'text "floating"');
    assert.ok(notes(r, 'dropped').some(m => /skinparam/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /Colour "#pink"/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /separator "--"/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /reading-direction arrow/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /stereotype «abstract, Entity»/.test(m)));
});

test('class: every arrow form maps to a SBN role with its marks, whichever end the arrowhead is on', async () => {
    const r = fromPlantUml('@startuml\ninterface I\nA <|-- B\nC --|> D\nE ^-- F\nG *-- H\nJ --* K\nL o-- M\nN --o O\nP --> Q\nR <-- S\nT <--> U\nV ..> W\nX <.. Y\nZ ..|> I\nI <|.. A1\nB1 -- C1\nD1 .. E1\nF1 -up-> G1\nH1 -[#red,bold]-> J1\n@enduml');
    await clean(r);
    const connects = r.sbnd.split('\n').filter(l => /connect/.test(l)).map(l => l.trim());
    for (const c of ['connect "B" to "A" as uml.generalization', 'connect "C" to "D" as uml.generalization', 'connect "F" to "E" as uml.generalization', 'connect "Z" to "I" as uml.realization', 'connect "A1" to "I" as uml.realization', 'connect "V" to "W" as uml.dependency', 'connect "Y" to "X" as uml.dependency', 'connect "S" to "R" as uml.association', 'connect "D1" to "E1" as uml.dependency'])
        assert.ok(connects.includes(c), c + '\n' + connects.join('\n'));
    has(r, 'source_mark "diamond"', 'target_mark "diamond"', 'target_mark "open"', 'source_mark "open"', 'mark "hollow-diamond"');
    assert.ok(notes(r, 'dropped').some(m => /Link style/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /dashed link without an arrow is drawn as a dependency/.test(m)));
});

test('class: association classes, lollipop interfaces, extends/implements, other end marks are reported', async () => {
    const r = fromPlantUml('@startuml\nclass Student\nclass Course\nStudent "*" -- "*" Course\n(Student, Course) .. Enrollment\nclass Enrollment\nService ()-- Repo\nFoo x-- Bar\nFoo +-- Bar\nFoo #-- Bar\ninterface Reader<T>\nclass File<T extends Number> implements Reader\n@enduml');
    await clean(r);
    has(r, 'x_association_class', 'id "Enrollment"', 'connect "Repo" to "Service" as uml.provided', 'element "Service" as uml.interface', 'item "T extends Number"', 'connect "File" to "Reader" as uml.realization');
    assert.ok(notes(r, 'dropped').some(m => /not navigable/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /square end/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /nested/.test(m)));
});

test('class: kinds SBN cannot hold are reported, never guessed (self and cyclic inheritance, junctions, hidden links)', async () => {
    const r = fromPlantUml('@startuml\nclass A\nclass B\nA <|-- B\nB <|-- A\nA --|> A\ndiamond D\nD -- A\nA -[hidden]-> B\nstruct S\ntogether {\n class X\n}\nrandom junk\n@enduml');
    await clean(r);
    assert.equal((r.sbnd.match(/uml\.generalization/g) ?? []).length, 1);
    for (const re of [/cycle/, /to itself/, /junction point/, /Hidden link/, /together/, /not understood: random junk/]) assert.ok(r.report.some(n => re.test(n.message)), String(re));
    has(r, 'element "S" as uml.class : "«struct» S"');
});

test('class: every arrow between a class, an interface and an enum still verifies (enum and kind mismatches are downgraded and reported)', async () => {
    const arrows = ['<|--', '--|>', '..|>', '<|..', '*--', 'o--', '-->', '..>', '--', '..', '<-->', '()--'];
    const lines = ['@startuml', 'class C', 'interface I', 'enum E'];
    for (const a of arrows) for (const x of 'CIE') for (const y of 'CIE') if (x !== y || a === '--') lines.push(`${x} ${a} ${y}`);
    const r = fromPlantUml(lines.concat('@enduml').join('\n'));
    await clean(r);
    assert.ok(notes(r, 'approximated').length > 10);
});

test('class: empty, unclosed and odd input never throws and says what it could not convert', async () => {
    for (const text of ['@startuml\nclass\n@enduml', '@startuml\nclass A {\n+x\n@enduml', '@startuml\nclass A\nA --\nnote\nnote left of\n@enduml', '@startuml\nclass A<T,\n@enduml', '@startuml\npackage p {\nclass A\n@enduml']) {
        const r = fromPlantUml(text);
        assert.ok(r.report.length > 0 || r.sbnd, text);
        if (r.sbnd) await clean(r);
    }
    const open = fromPlantUml('@startuml\nclass A {\n+x\n@enduml');
    assert.ok(open.report.some(n => /not closed/.test(n.message))); has(open, 'element "A x" as field : "x"');
    const empty = fromPlantUml('@startuml\nenum E {\n}\n@enduml');
    assert.equal(empty.profile, 'uml.structure@2');
});

const OBJECTS = `@startuml
title Snapshot
object "alice : Person" as alice <<actor>> #pink {
  name = "Ada"
  age = 36
}
object bob
map CapitalCities {
  UK => London
  Germany *-> bob
}
bob : mood = happy
alice "1" --> "0..*" bob : knows >
alice o-- bob
alice --> alice
CapitalCities::UK --> alice
note right of alice : a person
@enduml`;
test('object: objects and maps become records with a slot table, links keep marks, multiplicities and labels', async () => {
    const r = fromPlantUml(OBJECTS);
    assert.equal(r.profile, 'uml.object@2'); assert.equal(r.diagram, 'object');
    await clean(r);
    has(r, 'view "Snapshot" as uml.object@2', 'element "alice" as record : "«actor» alice : Person"', 'field.value', '"name"."""Ada"""', '"age"."36"', '"mood"."happy"', '"UK"."London"',
        'connect "alice" to "bob" as uml.link : "knows"', 'multiplicity "0..*"', 'target_mark "open"', 'mark "hollow-diamond"', 'connect "CapitalCities" to "bob" as uml.link : "Germany"', 'text "a person"');
    assert.ok(notes(r, 'unsupported').some(m => /itself/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /entry link "Germany"/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /link to a single field/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /Colour "#pink"/.test(m)));
});

test('object: empty and odd input never throws', async () => {
    for (const text of ['@startuml\nobject\n@enduml', '@startuml\nobject o {\n@enduml', '@startuml\nmap m {\n=>\n*->\n}\nobject a\na ->\n@enduml', '@startuml\nobject a\nobject b\na -[hidden]- b\nunknown\n@enduml']) {
        const r = fromPlantUml(text);
        if (r.sbnd) await clean(r);
    }
    const r = fromPlantUml('@startuml\nobject a\nunknown stuff\n@enduml');
    assert.ok(r.report.some(n => /not understood: unknown stuff/.test(n.message)));
});

const ENTITIES = `@startuml
title Orders
entity "Customer Account" as Customer <<Table>> #lightblue {
  *id : int <<PK>>
  --
  *name : varchar(100)
  email : varchar(200)
  *created : date <<generated>>
}
entity Line {
  *order_id : int <<PK, FK>>
  qty : int
}
entity Product
entity Order
Customer ||--o{ Order : places
Order ||--|{ Line
Line }o..o| Product : "refers to"
Customer }|--|| Product
note right of Order : an order
Customer -- Product
@enduml`;
test('er: entities, keys, stereotypes, every IE mark, dashed links and notes; a link without marks is reported', async () => {
    const r = fromPlantUml(ENTITIES);
    assert.equal(r.profile, 'erd.crowfoot@1'); assert.equal(r.diagram, 'er');
    await clean(r);
    has(r, 'view "Orders" as erd.crowfoot@1', 'element "Customer" as entity : "Customer Account"', 'field.type.key.comment', '"id"."int".primary."mandatory"', '"email"."varchar(200)"', '"created"."date".."mandatory, generated"', '"order_id"."int".primary."mandatory, FK"',
        'connect "Customer" to "Order" as ref : "places"', 'connect "Line" to "Product" as ref : "refers to"', 'text "an order"');
    const marks = [...r.sbnd.matchAll(/source_mark "(\w+)"\s+target_mark "(\w+)"/g)].map(m => m[1] + '>' + m[2]);
    assert.deepEqual(marks, ['one>zeromany', 'one>many', 'zeromany>zeroone', 'many>one']);
    assert.ok(notes(r, 'unsupported').some(m => /without crow's-foot marks/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /mandatory markers/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /dashed\) relationship/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /stereotype <<Table>>/.test(m)) && notes(r, 'dropped').some(m => /separator/.test(m)));
});

test('er: odd input never throws, the other IE forms verify, and a diagram with no links still converts', async () => {
    for (const text of ['@startuml\nentity E {\n*\n<<PK>>\n}\nA ||--o{ B\n@enduml', '@startuml\nentity A\nentity B\nA |o--o| B\nA ||..|| B\nB }|--|{ A\nA ||--o{ A\n@enduml', '@startuml\nentity A {\n*x\n@enduml\n']) {
        const r = fromPlantUml(text);
        if (r.sbnd) await clean(r);
    }
    const solo = fromPlantUml('@startuml\nentity A\nentity B\nA ||--o{ B\nentity C {\n  id\n}\n@enduml');
    assert.equal(solo.profile, 'erd.crowfoot@1'); await clean(solo);
});
