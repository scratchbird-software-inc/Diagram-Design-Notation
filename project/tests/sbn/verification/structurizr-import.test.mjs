// Converters: Structurizr DSL into SBN. A workspace's views become C4 diagrams written by the shared C4 writer.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromStructurizr} = await mod('convert/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (result, kind) => result.report.filter(n => !kind || n.kind === kind).map(n => n.message);
const has = (r, ...parts) => { for (const p of parts) assert.ok(r.sbnd.includes(p), p + '\n' + r.sbnd); };

const BANK = `workspace "Big Bank" "Internet banking." {
    model {
        customer = person "Customer" "A customer of the bank."
        mainframe = softwareSystem "Mainframe" "Core banking." "Existing System"
        email = softwareSystem "E-mail" "Exchange." "External"
        ibs = softwareSystem "Internet Banking" "Lets customers view accounts." {
            web = container "Web App" "Delivers content." "Java and Spring MVC"
            api = container "API" "JSON/HTTPS API." "Java" {
                signin = component "Sign In" "Lets users sign in." "Spring MVC"
                security = component "Security" "Sign-in logic." "Spring Bean"
                signin -> security "Uses"
            }
            db = container "Database" "Stores users." "Oracle" "Database"
        }
        customer -> ibs "Views balances using"
        customer -> web "Visits using" "HTTPS"
        web -> signin "Calls" "JSON/HTTPS"
        api -> mainframe "Calls" "XML/HTTPS"
        security -> db "Reads and writes" "JDBC"
        ibs -> email "Sends e-mail using"
        live = deploymentEnvironment "Live" {
            server = deploymentNode "Server" "" "Ubuntu" {
                tomcat = deploymentNode "Tomcat" "" "Tomcat 8" {
                    wi = containerInstance web
                    ai = containerInstance api
                }
                dbs = deploymentNode "Oracle" "" "Oracle 12c" {
                    di = containerInstance db
                }
            }
        }
    }
    views {
        systemContext ibs "Context" { include * autoLayout }
        container ibs "Containers" { include * }
        component api "Components" { include * }
        dynamic api "SignIn" {
            web -> signin "Submits credentials to"
            signin -> security "Checks"
            security -> db "select * from users"
        }
        deployment ibs "Live" "LiveDeployment" { include * }
        styles { element "Person" { shape person } }
        theme default
    }
}`;

const EXPECT = [
    ['systemContext', 'c4.context@1', ['element "Customer" as c4.person', 'element "Internet Banking" as c4.system', 'element "E-mail" as c4.system', 'connect "Customer" to "Internet Banking" as c4.rel : "Views balances using"']],
    ['container', 'c4.container@1', ['element "Web App" as c4.container', 'element "Database" as c4.store', 'description "[Oracle] Stores users."', 'connect "Customer" to "Web App" as c4.rel : "Visits using"', 'description "[HTTPS]"', 'scope']],
    ['component', 'c4.component@1', ['element "Sign In" as c4.component', 'element "Security" as c4.component', 'connect "Sign In" to "Security" as c4.rel : "Uses"']],
    ['dynamic', 'c4.dynamic@1', ['connect "Web App" to "Sign In"', 'Submits credentials to']],
    ['deployment', 'c4.deployment@1', ['element "Tomcat" as uml.node', 'element "Server" as uml.node', 'description "[Tomcat 8]"']],
];
EXPECT.forEach(([diagram, profile, parts], i) => test(`view ${i + 1}: a ${diagram} view becomes ${profile} and verifies`, async () => {
    const r = fromStructurizr(BANK, {view: i + 1});
    assert.equal(r.diagram, diagram);
    assert.equal(r.profile, profile);
    assert.deepEqual(await errors(r.sbnd), []);
    has(r, ...parts);
    assert.ok(notes(r, 'dropped').some(m => /"styles" not carried/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /View \d .* is not converted/.test(m)), 'the other views are reported');
}));

test('the external and existing-system tags, and the database tag, are carried; a view can be picked by its key', async () => {
    const r = fromStructurizr(BANK, {view: 'Containers'});
    assert.equal(r.profile, 'c4.container@1');
    has(r, 'x_c4tag', 'external', 'element "Database" as c4.store');
    assert.equal(fromStructurizr(BANK, {view: 'LiveDeployment'}).profile, 'c4.deployment@1');
    assert.equal(fromStructurizr(BANK, {view: '3'}).profile, 'c4.component@1');
    assert.match(notes(fromStructurizr(BANK, {view: 9})).join(), /no view 9/);
    assert.match(notes(fromStructurizr(BANK, {view: 'nope'})).join(), /no view nope/);
});

test('relationships between inner elements are drawn between the nearest drawn elements, and the report says so', () => {
    const r = fromStructurizr(BANK, {view: 1});
    assert.ok(notes(r, 'approximated').some(m => /nearest drawn elements/.test(m)));
    has(r, 'connect "Internet Banking" to "Mainframe"');
});

test('explicit include and exclude lines, constants, this, hierarchical identifiers and a missing include', async () => {
    const r = fromStructurizr(`workspace {
    !identifiers hierarchical
    !constant OWNER "Acme"
    model {
        u = person "User"
        s = softwareSystem "\${OWNER} Shop" {
            a = container "App"
            b = container "Store" {
                tags "Database"
                this -> u "talks to"
            }
            a -> b "uses"
        }
        u -> s.a "browses"
    }
    views {
        container s "C" {
            include u s.a s.b
            exclude s.b
        }
    }
}`);
    assert.equal(r.profile, 'c4.container@1');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r, 'element "App" as c4.container', 'connect "User" to "App" as c4.rel : "browses"');
    assert.ok(!r.sbnd.includes('"Store"'), 'excluded');
    assert.match(r.sbnd, /Acme Shop/);
    const lines = fromStructurizr('workspace {\n !include other.dsl\n model { u = person "U" }\n views { systemLandscape "L" { include * } }\n}');
    assert.ok(notes(lines, 'unsupported').some(m => /!include.*not followed|not run.*not available/.test(m)));
    assert.equal(lines.profile, 'c4.context@1');
    assert.ok(notes(lines, 'approximated').some(m => /system landscape/.test(m)));
});

test('what cannot be converted is reported, never guessed, and nothing throws', () => {
    assert.equal(fromStructurizr('').sbnd, '');
    assert.match(notes(fromStructurizr('')).join(), /No Structurizr workspace/);
    assert.match(notes(fromStructurizr('workspace { model { u = person "U" } }')).join(), /no views/);
    assert.match(notes(fromStructurizr('workspace { model { u = person "U" } views { filtered "x" { } } }')).join(), /not supported yet/);
    assert.match(notes(fromStructurizr('workspace { model { s = softwareSystem "S" } views { container nope { include * } } }')).join(), /not an element/);
    assert.match(notes(fromStructurizr('workspace { model { u = person "U" } views { container u { include * } } }')).join(), /needs a software system/);
    for (const bad of ['workspace {', '}', '{ { {', 'workspace { model { a -> b } views { } }', '"unclosed', 'workspace { model { u = person } views { systemContext u { include * } } }', '/* open comment', 'x = y = z', '->', '\\\\\\']) assert.doesNotThrow(() => fromStructurizr(bad), bad);
});

test('the "Coming from Structurizr?" page shows exactly what the converter writes, and it verifies', async () => {
    const {readFileSync} = await import('node:fs');
    const pairs = JSON.parse(readFileSync('tooling/website/content/from-structurizr.json', 'utf8'));
    assert.ok(pairs.length >= 3);
    for (const pair of pairs) {
        assert.equal(fromStructurizr(pair.dsl, {view: pair.view}).sbnd, pair.sbnd, pair.title + ': regenerate tooling/website/content/from-structurizr.json');
        assert.deepEqual(await errors(pair.sbnd), [], pair.title);
    }
});
