// Converters: PlantUML timing, nwdiag, Chen, Salt and EBNF diagrams into SBN.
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
const verified = async r => { for (const level of ['structural', 'semantic', 'review']) assert.deepEqual(await errors(r.sbnd, level), [], level); };

const TIMING = `@startuml
title Web request
clock "Clock" as C with period 50
robust "Web Browser" as WB
concise "Web User" as WU
binary "Enable" as EN
@0
WU is Idle
WB is Idle
EN is low
@100
WU -> WB : URL
WU is Waiting
WB is Processing
EN is high
@300
WB is Waiting
WB@100 <-> @300 : {200 ms}
@+200
WU is ok
highlight 100 to 200 #Gold : busy
@enduml`;
test('timing: players become participants with states, messages are placed in time, constraints and clocks are kept', async () => {
    const r = fromPlantUml(TIMING);
    assert.equal(r.profile, 'uml.timing@2'); assert.equal(r.diagram, 'timing');
    await verified(r);
    has(r, 'view "Web request" as uml.timing@2', 'element "Web Browser" as object', 'state "Processing"', 'at 300', 'item "{200 ms} (from 100 to 300)"',
        'connect "Web User" to "Web Browser" as uml.message named "message 1" : "URL"', 'x_message', 'at 100');
    assert.equal((r.sbnd.match(/state "high"/g) ?? []).length >= 11, true, 'the clock edges are generated');
    assert.ok(notes(r, 'dropped').some(m => /Highlighted time range/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /Clock "Clock" is drawn as high\/low states computed from its period 50/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /Binary player "Enable"/.test(m)));
});

test('timing: @player blocks, relative times, undefined states; dates and unknown lines are reported, nothing throws', async () => {
    const r = fromPlantUml('@startuml\nrobust "Sensor" as S\nconcise "Bus" as B\nrobust "Unused" as U\n@S\n0 is off\n+10 is {-}\n+5 is on\n@B\n0 is idle\n@2020/01/01\nS is x\nfoo bar\nS -> Q : m\n@enduml');
    await verified(r);
    has(r, 'at 10', 'state "{-}"', 'at 15', 'state "on"');
    assert.ok(!r.sbnd.includes('state "x"'));
    assert.ok(notes(r, 'unsupported').some(m => /Time "2020\/01\/01" is not a plain number/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /Statement not understood: foo bar/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /Q is not a declared player/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /"Unused" has no states/.test(m)));
    const empty = fromPlantUml('@startuml\nrobust "W" as W\n@0\n@enduml');
    assert.equal(empty.sbnd, ''); assert.ok(empty.report.length >= 1);
});

const NWDIAG = `@startnwdiag
title Office
nwdiag {
  inet [shape = cloud];
  inet -- router;
  network dmz {
      address = "210.x.x.x/24"
      color = "pink"
      router [address = "210.x.x.1"];
      web01 [address = "210.x.x.2"];
      web02 [address = "210.x.x.3, 210.x.x.4", description = "<&cog>Web\\nserver"];
  }
  network internal {
      address = "172.x.x.x/24";
      web01 [address = "172.x.x.1"];
      db01;
  }
  group storage { db01; web01; }
}
@endnwdiag`;
test('nwdiag: networks are buses, nodes are servers attached with their addresses, groups and shapes are kept as data', async () => {
    const r = fromPlantUml(NWDIAG);
    assert.equal(r.profile, 'network.basic@1'); assert.equal(r.diagram, 'network');
    await verified(r);
    has(r, 'view "Office" as network.basic@1', 'element "dmz" as network.bus', 'address "210.x.x.x/24"', 'element "web01" as network.server',
        'connect "web01" to "dmz" as network.attaches : "210.x.x.2"', 'connect "web01" to "internal" as network.attaches : "172.x.x.1"',
        'connect "web02" to "dmz" as network.attaches : "210.x.x.3, 210.x.x.4"', 'connect "db01" to "internal" as network.attaches', 'connect "inet" to "router" as assoc',
        'description "Web server"', 'shape "cloud"', 'group "storage"');
    assert.ok(notes(r, 'dropped').some(m => /Network setting "color"/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /Group "storage" is not drawn as a box/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /shape "cloud"; it is drawn as a server/.test(m)));
});

test('nwdiag: empty, unclosed and other blockdiag-family input is reported, not thrown', async () => {
    const empty = fromPlantUml('@startnwdiag\nnwdiag {\n}\n@endnwdiag');
    assert.equal(empty.sbnd, ''); assert.ok(notes(empty, 'unsupported').some(m => /no networks or nodes/.test(m)));
    const open = fromPlantUml('@startnwdiag\nnwdiag {\n network a {\n  x;\n  ???\n@endnwdiag');
    await verified(open);
    assert.ok(notes(open, 'unsupported').some(m => /not closed/.test(m)) && notes(open, 'unsupported').some(m => /Statement not understood/.test(m)));
    const other = fromPlantUml('@startnwdiag\nrackdiag {\n 1U;\n}\n@endnwdiag');
    assert.equal(other.sbnd, ''); assert.ok(notes(other, 'unsupported').some(m => /rackdiag/.test(m)));
});

const CHEN = `@startchen
title Movies
entity DIRECTOR {
  Number <<key>>
  Name {
    First
    Last
  }
  Age <<derived>>
}
entity MOVIE {
  Code <<key>>
  Phones <<multi>>
}
relationship CAST {
  Role
}
DIRECTOR -1- CAST
CAST =N= MOVIE
@endchen`;
test('chen: attributes become fields (key, composite, derived, multivalued); a relationship is a titled association with bounds', async () => {
    const r = fromPlantUml(CHEN);
    assert.equal(r.profile, 'chen.binary@2'); assert.equal(r.diagram, 'chen');
    await verified(r);
    has(r, 'view "Movies" as chen.binary@2', 'element "DIRECTOR" as entity', 'element "DIRECTOR.Number" as field : "Number"', 'key true', 'composite true', 'derived true', 'multivalued true',
        'id "DIRECTOR.Name"', 'connect "DIRECTOR" to "MOVIE" as assoc : "CAST"', 'max "many"');
    assert.ok(notes(r, 'dropped').some(m => /Attributes of relationship "CAST" \(Role\)/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /minimum is read from the line \(double: 1\)/.test(m)));
});

test('chen: plain diagrams use chen.basic@1; weak entities get an owner; three-way relationships use chen.nary@3', async () => {
    const basic = fromPlantUml('@startchen\nentity Person { Id <<key>> }\nentity Car { Plate }\nrelationship Owns\nPerson - Owns\nOwns - Car\n@endchen');
    assert.equal(basic.profile, 'chen.basic@1'); await verified(basic);
    has(basic, 'connect "Person" to "Car" as assoc : "Owns"');
    const weak = fromPlantUml('@startchen\nentity Order { Id <<key>> }\nentity Line <<weak>> { No <<key>> ; Qty }\nrelationship Has <<identifying>>\nOrder -1- Has\nHas =N= Line\n@endchen');
    assert.equal(weak.profile, 'chen.binary@2'); await verified(weak);
    has(weak, 'weak true', 'partial_key true', 'identifying true', 'owner');
    assert.ok(notes(weak, 'approximated').some(m => /carried as a partial key/.test(m)));
    const nary = fromPlantUml('@startchen\nentity S { Sid <<key>> }\nentity P { Pid <<key>> }\nentity J { Jid <<key>> }\nrelationship Supplies\nS -M- Supplies\nSupplies -N- P\nSupplies -N- J\n@endchen');
    assert.equal(nary.profile, 'chen.nary@3'); await verified(nary);
    has(nary, 'x_nary', 'ends', 'multiplicity "N"');
});

test('chen: empty diagrams, undeclared names and one-ended relationships are reported, not thrown', async () => {
    const empty = fromPlantUml('@startchen\n@endchen');
    assert.equal(empty.sbnd, ''); assert.ok(empty.report.length >= 1);
    const odd = fromPlantUml('@startchen\nentity A { x <<key>> ; y <<surprise>> }\nrelationship Lonely\nA - Lonely\nA -1- Ghost\nwhat is this\n@endchen');
    await verified(odd);
    assert.ok(notes(odd, 'unsupported').some(m => /Relationship "Lonely" connects 1 entity/.test(m)));
    assert.ok(notes(odd, 'unsupported').some(m => /Statement not understood: what is this/.test(m)));
    assert.ok(notes(odd, 'dropped').some(m => /<<surprise>>/.test(m)));
});

const SALT = `@startsalt
title Sign in
{
  Login    | "MyName   "
  [X] Remember me
  () Option A
  (X) Option B
  ^Language^English^French^
  {/ General | Fonts }
  [ Cancel ] | [  OK   ]
}
@endsalt`;
test('salt: widgets become wireframe controls inside one frame, with drawn state', async () => {
    const r = fromPlantUml(SALT);
    assert.equal(r.profile, 'wireframe.ui@2'); assert.equal(r.diagram, 'salt');
    await verified(r);
    has(r, 'view "Sign in" as wireframe.ui@2', 'as ui.frame', 'element "Login" as ui.label', 'element "MyName" as ui.input', 'element "Remember me" as ui.checkbox', 'checked true',
        'element "Option A" as ui.radio', 'element "Cancel" as ui.button', 'element "OK" as ui.button', 'as ui.dropdown', 'item "French"', 'as ui.tabs', 'item "Fonts"', 'scope');
    assert.ok(notes(r, 'approximated').some(m => /grid layout .* not carried/.test(m)));
});

test('salt: trees, menus and tables are reported; an empty salt is not converted; nothing throws', async () => {
    const r = fromPlantUml('@startsalt\n{+\n{# Name | Age\nBob | 12 }\n{T\n+ World\n++ Europe\n}\n{* File | Edit }\n==\nSome text\n}\n@endsalt');
    await verified(r);
    has(r, 'element "Some text" as ui.label', 'element "Bob" as ui.label');
    for (const re of [/tree/, /menu/]) assert.ok(notes(r, 'unsupported').some(m => re.test(m)), String(re));
    assert.ok(notes(r, 'approximated').some(m => /table \(\{#\)/.test(m)));
    const empty = fromPlantUml('@startsalt\n{\n}\n@endsalt');
    assert.equal(empty.sbnd, ''); assert.ok(notes(empty, 'unsupported').some(m => /no controls/.test(m)));
    assert.doesNotThrow(() => fromPlantUml('@startsalt\n{{{\n[\n"\n^\n}}\n@endsalt'));
});

const EBNF = `@startebnf
title Expressions
(* arithmetic *)
expression = term, { ("+" | "-"), term } ;
term = factor, { ("*" | "/"), factor } ;
factor = number | "(", expression, ")" ;
number = digit, { digit }- , [ ".", digit ] ;
digit = "0" | "1" ;
three = 3 * digit ;
Digit excluding zero = "1" ;
bad = a - b ;
spec = ? any ? ;
@endebnf`;
test('ebnf: rules become a railroad syntax diagram; exceptions and special sequences are reported', async () => {
    const r = fromPlantUml(EBNF);
    assert.equal(r.profile, 'railroad.syntax@1'); assert.equal(r.diagram, 'ebnf');
    await verified(r);
    has(r, 'view "Expressions" as railroad.syntax@1', 'element "expression" as rr.rule', `syntax "term (('+' | '-') term)*"`, `syntax "number | '(' expression ')'"`,
        `syntax "digit digit+ ('.' digit)?"`, `syntax "digit digit digit"`, 'element "Digit_excluding_zero" as rr.rule');
    assert.ok(!r.sbnd.includes('element "bad"') && !r.sbnd.includes('element "spec"'));
    assert.ok(notes(r, 'unsupported').some(m => /Rule "bad" is not carried: An exception/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /Rule "spec" is not carried: A special sequence/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /holds spaces/.test(m)));
});

test('ebnf: empty and broken grammars are reported, not thrown', async () => {
    const empty = fromPlantUml('@startebnf\n@endebnf');
    assert.equal(empty.sbnd, ''); assert.ok(empty.report.length >= 1);
    const broken = fromPlantUml('@startebnf\na = ( "x" ;\nb = [ ;\nc = "ok" ;\nd = "" ;\n@endebnf');
    await verified(broken);
    has(broken, 'element "c" as rr.rule');
    assert.ok(notes(broken, 'unsupported').length >= 3);
    assert.doesNotThrow(() => fromPlantUml('@startebnf\n= ; = = ,,, {{ }}\n@endebnf'));
});
