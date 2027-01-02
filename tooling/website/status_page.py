"""The public status page (status/index.html), written from the plan register in tooling/status/.

The page is made only from files in the repository: the register, the recorded test results (results.json) and the translation files. It carries no
date and no commit, so it rebuilds byte for byte. Results recorded for other sources are shown as out of date and count for nothing."""
import json
import os
import re
import subprocess
from html import escape
from pathlib import Path

REGISTER = Path(__file__).resolve().parents[1] / 'status'


def load():
    settings = json.loads((REGISTER / 'settings.json').read_text(encoding='utf-8'))
    gates = json.loads((REGISTER / 'gates.json').read_text(encoding='utf-8'))['gates']
    areas = [json.loads(p.read_text(encoding='utf-8')) for p in sorted((REGISTER / 'plan').glob('*.json'))]
    return settings, gates, areas


def groups():
    """The gallery groups that exist and the planned ones (tooling/status/groups.json), as tooling/status/profiles.mjs lists them."""
    listed = json.loads((REGISTER / 'groups.json').read_text(encoding='utf-8'))
    made, planned = listed['gallery'], listed['planned']
    return ([{'id': g['id'], 'title': g['title'], 'status': 'gallery'} for g in made] +
            [{'id': g['id'], 'title': g['title'], 'status': 'planned', 'note': g['note']} for g in planned])


def figures():
    """Everything that is counted, from tooling/status/figures.mjs, so the page and the checker cannot add up differently."""
    here = REGISTER.parents[1]
    node = os.environ.get('SBN_NODE') or here / '.work/tools/toolchain/node/bin/node'
    return json.loads(subprocess.run([str(node), str(REGISTER / 'figures.mjs'), '--json'], cwd=here, check=True, capture_output=True, text=True, encoding='utf-8').stdout)


def _e(value):
    return escape(str(value), quote=True)


def _share(part, whole):
    return round(100 * part / whole) if whole else 0


def _bar(part, whole):
    return f'<strong>{_share(part, whole)}%</strong><br><small>{part} of {whole}</small>'


def body():
    settings, gates, areas = load()
    issues = json.loads((REGISTER / 'issues.json').read_text(encoding='utf-8'))['issues']
    count = figures()
    rows, evidence, results = count['rows'], count['evidence'], count['results']
    word = {s['id']: s['word'] for s in settings['states']}
    title = {m['id']: m['title'] for m in settings['milestones']}
    title['patch'] = 'Patch releases'
    kinds = {'command': 'A command', 'test': 'A test', 'measure': 'A measurement', 'manual': 'A person', 'external': 'Outside our control'}
    built_word = {'yes': 'Yes', 'partly': 'Partly', 'no': 'No'}
    tested_word = lambda e: {'yes': 'Passed', 'stale': 'Out of date', 'no': 'No passing result' if e['tests'] else 'No test'}[e['tested']]
    gate_word = {'passed': 'Passed', 'failed': 'Failed', 'none': 'No result'}
    blurb = {m['id']: m['summary'] for m in settings['milestones']}
    blurb['patch'] = 'Bug fixes. The version is primary.release.patch, so the first patch of 1.0.0 is 1.0.1.'
    name = lambda release: release if release[0].isdigit() else {'patch': 'Patches', 'unscheduled': 'Not chosen'}[release]
    first = count['measures'][0]
    figure = {'specified': (first['specified'], first['requirements'], 'requirements are formally defined'), 'implemented': (first['implemented'], first['requirements'], f'requirements are implemented. Another {first["partly"]} are partly there and are not counted'),
              'tested': (first['tested'], first['requirements'], 'requirements have recorded passing tests'), 'ready': (first['gatesPassed'], first['gates'], 'mandatory gates have passed')}
    out = [f'<section id="measures"><h2>Release {_e(first["release"])} at a glance</h2><p>These five figures measure different things. A function can be defined, built and tested long before the owner has reviewed it, so the figures are not expected to agree.</p>'
           '<table><thead><tr><th>Measure</th><th>Now</th><th>What it counts</th></tr></thead><tbody>']
    for m in settings['measures']:
        if m['id'] == 'accepted':
            now, detail = first['acceptedPercent'], f'{first["accepted"]} of {first["requirements"]} requirements are reviewed and accepted. The percentage is weighted by the size of each item'
        else:
            part, whole, text = figure[m['id']]
            now, detail = _share(part, whole), f'{part} of {whole} {text}'
        out.append(f'<tr><th scope="row">{_e(m["word"])}</th><td><strong>{now}%</strong></td><td>{_e(m["meaning"])}<br><small>{_e(detail)}.</small></td></tr>')
    out.append('</tbody></table>')
    if not results:
        out.append('<p><strong>No test results are recorded.</strong> The test and gate figures stay at zero until a full run is recorded.</p>')
    elif not results['fresh']:
        out.append('<p><strong>The recorded test results are out of date.</strong> They were made from other sources, so the test and gate figures count none of them.</p>')
    else:
        suites = results['suites']
        out.append('<p>The last full run was made from these same sources: ' + ', '.join(f'{s["passed"]:,} of {s["tests"]:,} {_e(n)} tests passed' + (f' ({s["skipped"]} skipped)' if s['skipped'] else '') for n, s in suites.items()) + '.</p>')
    out.append('</section><section id="releases"><h2>The releases</h2><table><thead><tr><th>Release</th><th>What it holds</th><th>Requirements</th><th>Defined</th><th>Implemented</th><th>Tested</th><th>Accepted</th><th>Mandatory gates passed</th></tr></thead><tbody>')
    for r, m in zip(rows, count['measures']):
        n = m['requirements']
        out.append(f'<tr><th scope="row"><a href="#release-{_e(r["release"])}">{_e(name(r["release"]))}</a><br>{_e(title[r["release"]])}</th><td>{_e(blurb[r["release"]])}</td><td>{n}' + (f'<br><small>and {r["proposed"]} proposed</small>' if r['proposed'] else '') + '</td>'
                   f'<td>{_bar(m["specified"], n)}</td><td>{_bar(m["implemented"], n)}</td><td>{_bar(m["tested"], n)}</td><td><strong>{m["acceptedPercent"]}%</strong><br><small>{m["accepted"]} of {n}</small></td><td>{m["gatesPassed"]} of {m["gates"]}' + (f'<br><small>{m["gatesFailed"]} failed</small>' if m['gatesFailed'] else '') + '</td></tr>')
    out.append('</tbody></table><p>A release must also pass the gates of every earlier release, so its count of gates includes theirs. Proposals are not requirements until the owner accepts them, and no percentage counts them.</p></section>')
    out.append('<section id="areas"><h2>Progress by area</h2><p>The accepted requirements of every release, by area of the work.</p><table><thead><tr><th>Area</th><th>Requirements</th><th>Defined</th><th>Implemented</th><th>Partly there</th><th>Tested</th><th>Accepted</th><th>Proposed</th></tr></thead><tbody>')
    for a in areas:
        acc = [i for i in a['items'] if i['accepted']]
        n = lambda test: sum(1 for i in acc if test(evidence[i['id']]))
        out.append(f'<tr><th scope="row"><a href="#area-{_e(a["id"])}">{_e(a["title"])}</a></th><td>{len(acc)}</td><td>{n(lambda e: e["specified"])}</td><td>{n(lambda e: e["built"] == "yes")}</td><td>{n(lambda e: e["built"] == "partly")}</td><td>{n(lambda e: e["tested"] == "yes")}</td><td>{sum(1 for i in acc if i["state"] == "working")}</td><td>{len(a["items"]) - len(acc)}</td></tr>')
    out.append('</tbody></table></section>')
    out.append(_issues(issues, areas, results) + _translations(count['languages']))
    seen = set()
    for r in rows:
        rel = r['release']
        out.append(f'<section id="release-{_e(rel)}"><h2>{_e(name(rel))}: {_e(title[rel])}</h2><p>{_e(blurb[rel])}</p>')
        g = [x for x in gates if x['milestone'] == rel]
        out.append('<h3>Gates</h3><p>Gates add up: a release must pass its own gates and every gate of the earlier releases.</p><table><thead><tr><th>Gate</th><th>Run as</th><th>Result</th><th>Mandatory</th><th>Gate agreed by the owner</th><th>How it is checked</th></tr></thead><tbody>')
        for x in g:
            out.append(f'<tr><th scope="row">{_e(x["label"])}</th><td>{kinds[x["kind"]]}</td><td>{gate_word[count["gates"][x["id"]]]}</td><td>{"Yes" if x["blocking"] else "No"}</td><td>{"Yes" if x["accepted"] else "Proposed"}</td><td>{_e(x["how"])}</td></tr>')
        out.append('</tbody></table>')
        out.append('<h3>The work</h3>')
        for a in areas:
            its = [i for i in a['items'] if i['milestone'] == rel]
            if not its or a['id'] in ('profiles', 'planned-types'):
                continue
            anchor = f'area-{_e(a["id"])}' + (f'-{_e(rel)}' if a['id'] in seen else '')
            seen.add(a['id'])
            out.append(f'<h4 id="{anchor}">{_e(a["title"])}</h4><table><thead><tr><th>Item</th><th>Implemented</th><th>Tests</th><th>Review</th><th>Size</th><th>In the plan</th><th>What to know</th></tr></thead><tbody>')
            for i in its:
                out.append(f'<tr><th scope="row">{_e(i["label"])}</th><td>{built_word[evidence[i["id"]]["built"]]}</td><td>{tested_word(evidence[i["id"]])}</td><td>{"Accepted" if i["state"] == "working" else "Waiting for review" if evidence[i["id"]]["built"] == "yes" else "Not ready for review"}</td><td>{_e(i["complexity"])}</td><td>{"Yes" if i["accepted"] else "Proposed, not counted"}</td><td>{_e(i["note"])} <small>({_e(i["built"]["basis"][0].upper() + i["built"]["basis"][1:])}.)</small></td></tr>')
            out.append('</tbody></table>')
        out.append('</section>')
    prof = next((a for a in areas if a['id'] == 'profiles'), None)
    plan = next((a for a in areas if a['id'] == 'planned-types'), None)
    if prof:
        proven = lambda i: dict(i['steps'], **count['types'].get(i['profile'], {}))
        slug = lambda pid: re.sub(r'[^A-Za-z0-9]+', '-', pid)
        steps = settings['diagram_steps']
        mark = lambda v: {True: 'Yes', False: 'No', None: 'Not judged', 'stale': 'Out of date'}[v]
        release_title = {m['id']: m['title'] for m in settings['milestones']}
        built = {}
        for i in prof['items']:
            built.setdefault(i['group'], []).append(i)
        later = {}
        for i in (plan['items'] if plan else []):
            later.setdefault(i['group'], []).append(i)
        gs = groups()
        out.append(f'<section id="area-profiles"><h2>Diagram types, by group</h2><p>Every diagram type SBN supports, {len(prof["items"])} of them, and every one that is planned, {len(plan["items"]) if plan else 0} of them, in the group where it is shown on the gallery. The list of supported types is written from the schema and the groups from the gallery, so a type cannot be left out or put in a different group here. '
                   'A group that does not exist yet is planned and is created when the first diagram that belongs in it is built.</p>')
        out.append('<table><thead><tr><th>Group</th><th>On the gallery</th><th>Supported types</th><th>Planned types</th></tr></thead><tbody>')
        for g in gs:
            out.append(f'<tr><th scope="row"><a href="#group-{_e(g["id"])}">{_e(g["title"])}</a></th><td>{"Yes" if g["status"] == "gallery" else "Planned"}</td><td>{len(built.get(g["id"], []))}</td><td>{len(later.get(g["id"], []))}</td></tr>')
        out.append('</tbody></table>')
        out.append('<h3>The steps</h3><p>Each supported type has these steps. &ldquo;Not judged&rdquo; means nobody has checked yet; &ldquo;Out of date&rdquo; means the type changed after it was reviewed.</p><ul>' + ''.join(f'<li><strong>{_e(s["word"])}.</strong> {_e(s["meaning"])} <em>({_e(s["how"])}.)</em></li>' for s in steps) + '</ul>')
        head = ''.join(f'<th>{_e(s["word"])}</th>' for s in steps)
        for g in gs:
            b, p_ = built.get(g['id'], []), later.get(g['id'], [])
            if not b and not p_:
                continue
            out.append(f'<h3 id="group-{_e(g["id"])}">{_e(g["title"])}{"" if g["status"] == "gallery" else " (planned group)"}</h3>')
            if g['status'] == 'planned':
                out.append(f'<p>This group does not exist on the gallery yet. {_e(g["note"])}</p>')
            out.append(f'<table class="steps"><thead><tr><th>Diagram type</th><th>Profile</th>{head}</tr></thead><tbody>')
            for i in b:
                cells = ''.join(f'<td>{mark(proven(i)[s["id"]])}</td>' for s in steps)
                link = f'<a href="../reference/profiles/{slug(i["profile"])}.html">{_e(i["label"])}</a>' if i['facts']['contract'] else _e(i['label'])
                out.append(f'<tr><th scope="row">{link}</th><td><code>{_e(i["profile"])}</code></td>{cells}</tr>')
            for i in p_:
                when = 'The release has not been chosen yet.' if i['milestone'] == 'unscheduled' else f'Planned for {_e(release_title.get(i["milestone"], i["milestone"]))}.'
                out.append(f'<tr><th scope="row">{_e(i["label"])}</th><td colspan="{len(steps) + 1}"><strong>Planned.</strong> {when} {_e(i["note"])}</td></tr>')
            out.append('</tbody></table>')
        out.append('</section>')
        if plan:
            out = [part.replace('<section id="area-profiles">', '<section id="area-profiles"><span id="area-planned-types"></span>') for part in out]
    out.append('<section id="method"><h2>How to read this page</h2><ul>' + ''.join(f'<li>{_e(r)}</li>' for r in settings['rules']) + '</ul><h3>The states</h3><ul>' + ''.join(f'<li><strong>{_e(s["word"])}.</strong> {_e(s["meaning"])}</li>' for s in settings['states']) + '</ul><h3>The sizes</h3><ul>' +
               ''.join(f'<li><strong>{_e(c["id"].capitalize())}</strong> (weight {c["weight"]}). {_e(c["meaning"])}</li>' for c in settings['complexity']) + '</ul>'
               '<p>This page is made before each change is sent to the project, from the plan register, the recorded test results and the translation files kept in the repository (<code>tooling/status/</code>). It has no date because it changes only when those do.</p></section>')
    # On a phone a wide table scrolls inside its own frame, not the whole page.
    return ''.join(out).replace('<table', '<div class="table-scroll"><table').replace('</table>', '</table></div>')


def _issues(issues, areas, results):
    label = {i['id']: i['label'] for a in areas for i in a['items']}
    kinds = {'defect': 'Defect', 'limit': 'Known limit', 'gap': 'Gap in the evidence', 'request': 'Request'}
    table = lambda some, last: (f'<table><thead><tr><th>Issue</th><th>Kind</th><th>What it affects</th><th>Found in</th><th>{last}</th></tr></thead><tbody>' + ''.join(
        f'<tr><th scope="row">{_e(i["title"])}</th><td>{kinds[i["kind"]]}</td><td>{"<br>".join(_e(label[x]) for x in i["items"])}</td><td>{_e(i["source"])}</td><td>{_e(i["note"] if i["state"] == "open" else i["closed"]["on"] + ". " + i["closed"]["how"])}</td></tr>' for i in some) + '</tbody></table>')
    still, closed = [i for i in issues if i['state'] == 'open'], [i for i in issues if i['state'] == 'closed']
    failing = results and results['fresh'] and sum(s['failed'] for s in results['suites'].values())
    return (f'<section id="issues"><h2>Issues</h2><p>{len(still)} open and {len(closed)} closed. Defects, known limits and gaps in the evidence are written down here; failing tests and out-of-date translations are found by the report itself.</p>'
            + (f'<p><strong>{failing} tests failed in the last recorded run.</strong></p>' if failing else '') + '<h3>Open</h3>' + table(still, 'What to know') + ('<h3>Closed</h3>' + table(closed, 'What closed it') if closed else '') + '</section>')


def _translations(languages):
    out = [f'<section id="translations"><h2>Translations</h2><p>There are {languages["texts"]:,} English texts in the tools and the translated pages. Each translation remembers the English it was made from, so new, changed and removed texts show up here by themselves. '
           f'{languages["pages"]["translated"]:,} pages of the website have translated text. The other {languages["pages"]["englishOnly"]:,} pages (lessons, reference, rendering rules and this report) are in English only.</p>'
           '<table><thead><tr><th>Language</th><th>Up to date</th><th>New, not translated</th><th>Made from older English</th><th>No record of its English</th><th>Deprecated, no longer used</th><th>Review</th></tr></thead><tbody>']
    lists = []
    words = {'missing': 'New, not translated', 'older': 'Made from older English', 'unrecorded': 'No record of its English', 'deprecated': 'Deprecated, no longer used'}
    for r in languages['rows']:
        out.append(f'<tr><th scope="row"><span lang="{_e(r["locale"])}">{_e(r["name"])}</span> ({_e(r["locale"])})</th><td>{r["current"]:,}</td>' + ''.join(f'<td>{len(r[k]):,}</td>' for k in words) + f'<td>{"Draft" if r["draft"] else "Reviewed"}</td></tr>')
        for k, text in words.items():
            if r[k]:
                lists.append(f'<details><summary>{_e(r["name"])}: {text.lower()} ({len(r[k]):,})</summary><p>' + ', '.join(f'<code>{_e(key)}</code>' for key in r[k]) + '</p></details>')
    return ''.join(out) + '</tbody></table><p>A draft was made by a machine and has not been reviewed by a person who speaks the language.</p>' + (f'<h3>The texts that need work</h3>{"".join(lists)}' if lists else '') + '</section>'
