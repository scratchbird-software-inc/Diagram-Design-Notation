// Converters, step 2 (time and structure): Mermaid mindmap, timeline, journey, gantt and gitGraph into SBN.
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
const has = (r, lines) => { for (const line of lines) assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd); };
const verifiedAt = async r => { for (const level of ['structural', 'semantic', 'review']) assert.deepEqual(await errors(r.sbnd, level), [], level); };

test('mindmap: indentation becomes parent links, shapes/icons/classes are reported', async () => {
    const r = fromMermaid(`mindmap
  root((Holiday))
    Travel
      Flights
      ::icon(fa fa-plane)
      Hotel[Hotel booking]:::urgent
    Budget
      id3))Boom((
`);
    assert.equal(r.profile, 'mindmap.basic@1');
    await verifiedAt(r);
    has(r, ['element "Holiday" as object', 'element "Hotel booking" as object', 'connect "Holiday" to "Travel" as assoc', 'connect "Travel" to "Flights" as assoc',
        'connect "Travel" to "Hotel booking" as assoc', 'connect "Budget" to "Boom" as assoc']);
    assert.ok(notes(r, 'dropped').some(m => /circle shape/.test(m)) && notes(r, 'dropped').some(m => /bang shape/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /Icon fa fa-plane/.test(m)) && notes(r, 'dropped').some(m => /Style class urgent/.test(m)));
});

test('mindmap: a second root is reported and left out; an empty mindmap does not throw', async () => {
    const r = fromMermaid('mindmap\n  One\n    A\n  Two\n    B\n');
    await verifiedAt(r);
    assert.ok(!r.sbnd.includes('"Two"') && !r.sbnd.includes('"B"'));
    assert.ok(notes(r, 'unsupported').some(m => /second root/.test(m)));
    const e = fromMermaid('mindmap\n');
    assert.equal(e.sbnd, '');
    assert.equal(notes(e, 'unsupported').length, 1);
});

test('timeline: years go on a dated axis, events keep their period and section', async () => {
    const r = fromMermaid(`timeline
    title Social media
    section Early
        2002 : LinkedIn
        2004 : Facebook : Google
    section Later
        2006 : Twitter
`);
    assert.equal(r.profile, 'timeline.basic@1');
    await verifiedAt(r);
    has(r, ['view "Social media" as timeline.basic@1', 'element "Facebook" as activity', 'start "2004-01-01"', 'period "2004"', 'section "Later"', 'start "metadata.x_record.start"']);
    assert.ok(notes(r, 'approximated').some(m => /Period 2002 is a year/.test(m)));
});

test('timeline: text periods become ordered panels that keep every label', async () => {
    const r = fromMermaid(`timeline
    title Industry
    section Old
        Industry 1.0 : Water power : Steam power
        Industry 2.0 : Electricity
    section New
        Industry 4.0 : Robotics
          : Internet of Things
`);
    assert.equal(r.profile, 'panels.basic@1');
    await verifiedAt(r);
    has(r, ['element "Water power" as note', 'element "Internet of Things" as note', 'title "Industry 1.0"', 'columns 2', 'row 2']);
    assert.ok(notes(r, 'approximated').some(m => /not dates/.test(m)));
});

test('timeline: events before any period, and an empty timeline, do not throw', async () => {
    const r = fromMermaid('timeline\n    : lonely\n    2020 : Real\n');
    await verifiedAt(r);
    assert.ok(notes(r, 'unsupported').some(m => /no period/.test(m)));
    assert.equal(fromMermaid('timeline\n    title Nothing\n').sbnd, '');
});

test('journey: sections are phases, tasks keep their score and actors, phase value is the rounded mean', async () => {
    const r = fromMermaid(`journey
    title My working day
    section Go to work
      Make tea: 5: Me
      Do work: 1: Me, Cat
    section Go home
      Sit down: 5: Me
`);
    assert.equal(r.profile, 'panels.journey@1');
    await verifiedAt(r);
    has(r, ['element "Make tea" as note', 'description "Score 5; actors: Me"', 'description "Score 1; actors: Me, Cat"', 'phase "p1"', 'value 3', 'phase "p2"', 'value 5',
        'id "My working day::panel::actions-p1"', 'colspan 2']);
    assert.ok(notes(r, 'approximated').some(m => /task score\(s\) \(5, 1\).*rounded to 3/.test(m)));
});

test('journey: a bad score is reported, one section falls back to tasks as phases, too small a journey is reported', async () => {
    const r = fromMermaid('journey\n    section Only\n      A: 4: Me\n      B: 2\n      C: 9: Me\n      junk\n');
    await verifiedAt(r);
    has(r, ['value 4', 'value 2']);
    assert.ok(notes(r, 'unsupported').some(m => /score 9/.test(m)) && notes(r, 'unsupported').some(m => /junk/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /Section "Only"/.test(m)));
    const small = fromMermaid('journey\n    Just one: 3: Me\n');
    assert.equal(small.sbnd, '');
    assert.ok(notes(small, 'unsupported').some(m => /at least 2 phases/.test(m)));
});

const GANTT = `gantt
    title Launch plan
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    excludes weekends
    section Build
    Design       :done, crit, d1, 2026-01-05, 2026-01-09
    Build        :active, b1, after d1, 10d
    section Ship
    Test         :t1, after b1, 5d
    Launch       :milestone, m1, after t1, 0d
    Party        :4d
    Lost         :after nowhere, 2d
`;
test('gantt: dates and durations are worked out, after-links become dependencies, flags are carried', async () => {
    const r = fromMermaid(GANTT);
    assert.equal(r.profile, 'timeline.basic@1');
    await verifiedAt(r);
    // 10 working days from Fri 9 Jan end (exclusive) on Fri 23 Jan; 5 more end on Fri 30 Jan.
    has(r, ['view "Launch plan" as timeline.basic@1', 'start "2026-01-05"', 'end "2026-01-09"', 'status "done"', 'critical true', 'status "active"', 'duration "10d"', 'task_id "b1"', 'calendar "business"', 'weekdays',
        'start "2026-01-09"', 'end "2026-01-23"', 'end "2026-01-30"', 'milestone true', 'section "Ship"',
        'connect "Design" to "Build" as analysis.precedes', 'connect "Build" to "Test" as analysis.precedes', 'connect "Test" to "Launch" as analysis.precedes']);
    assert.ok(notes(r, 'dropped').some(m => /axisFormat/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /business calendar/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /SBN does no scheduling/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /Status flags/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /Lost: "after nowhere"/.test(m)));
    assert.ok(!r.sbnd.includes('element "Lost"'));
});

test('gantt: times become UTC timestamps; unreadable input is reported, not thrown', async () => {
    const t = fromMermaid('gantt\n    dateFormat HH:mm\n    Meet : t1, 09:00, 90m\n    Lunch : after t1, 1h\n');
    await verifiedAt(t);
    has(t, ['start "1970-01-01T09:00:00Z"', 'end "1970-01-01T10:30:00Z"', 'end "1970-01-01T11:30:00Z"']);
    assert.ok(notes(t, 'approximated').some(m => /UTC/.test(m)) && notes(t, 'approximated').some(m => /no year/.test(m)));
    const bad = fromMermaid('gantt\n    Orphan : 3d\n    Reversed : 2026-02-02, 2026-02-01\n    nonsense\n');
    assert.equal(bad.sbnd, '');
    assert.ok(notes(bad, 'unsupported').some(m => /no start date/.test(m)) && notes(bad, 'unsupported').some(m => /ends before it starts/.test(m)));
    assert.equal(fromMermaid('gantt\n    dateFormat MMM D\n    A : 2026-01-01, 1d\n').sbnd, '');
});

test('gitGraph: lanes, branch-offs, merges, cherry-picks and tags become git.history', async () => {
    const r = fromMermaid(`gitGraph
    commit id: "Initial import" tag: "v1.0"
    commit
    branch develop
    checkout develop
    commit id: "Login form" type: HIGHLIGHT
    checkout main
    branch hotfix
    commit id: "Fix crash"
    checkout main
    merge hotfix tag: "v1.0.1"
    checkout develop
    cherry-pick id: "Fix crash"
    checkout main
    merge develop id: "Release"
    reset main
`);
    assert.equal(r.profile, 'git.history@1');
    await verifiedAt(r);
    has(r, ['element "Initial import" as object', 'tag "v1.0"', 'branch "develop"', 'branch "hotfix"', 'element "Merge hotfix into main" as object', 'tag "v1.0.1"',
        'connect "Commit 2" to "Login form" as assoc', 'connect "Commit 2" to "Fix crash" as assoc', 'connect "Fix crash" to "Merge hotfix into main" as assoc',
        'connect "Fix crash" to "cherry-pick: Fix crash" as assoc', 'connect "cherry-pick: Fix crash" to "Release" as assoc']);
    assert.ok(notes(r, 'dropped').some(m => /type HIGHLIGHT/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /Commit 2: Mermaid gives this commit a generated id/.test(m)));
    has(r, ['tag "cherry-pick: Fix crash"']);
    assert.ok(notes(r, 'unsupported').some(m => /reset main/.test(m)));
});

test('gitGraph: unknown branches and empty graphs are reported, not thrown', async () => {
    const r = fromMermaid('gitGraph\n    commit\n    checkout nowhere\n    merge nowhere\n    branch empty\n');
    await verifiedAt(r);
    assert.ok(notes(r, 'unsupported').filter(m => /nowhere/.test(m)).length === 2);
    assert.ok(notes(r, 'approximated').some(m => /"empty" has no commits/.test(m)));
    const e = fromMermaid('gitGraph\n');
    assert.equal(e.sbnd, '');
    assert.equal(notes(e, 'unsupported').length, 1);
});
