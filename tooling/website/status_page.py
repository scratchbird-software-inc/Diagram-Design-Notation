"""The public status page (status/index.html), written from the plan register in tooling/status/.

The page is a pure function of the committed register, so it rebuilds byte for byte. It carries no date and no commit: the figures are about the plan
and the judgements recorded in it. The results of running the gates are a separate record, stamped with the commit they were run on, and are not in
this page yet. The figures are added up the same way as in tooling/status/check.mjs; a test compares the two."""
import json
import re
from html import escape
from pathlib import Path

REGISTER = Path(__file__).resolve().parents[1] / 'status'


def load():
    settings = json.loads((REGISTER / 'settings.json').read_text(encoding='utf-8'))
    gates = json.loads((REGISTER / 'gates.json').read_text(encoding='utf-8'))['gates']
    areas = [json.loads(p.read_text(encoding='utf-8')) for p in sorted((REGISTER / 'plan').glob('*.json'))]
    return settings, gates, areas


def summarise(settings, gates, areas):
    weights = {c['id']: c['weight'] for c in settings['complexity']}
    items = [dict(i, area=a['id']) for a in areas for i in a['items']]
    rows = []
    for release in [m['id'] for m in settings['milestones']] + ['patch']:
        mine = [i for i in items if i['milestone'] == release]
        accepted = [i for i in mine if i['accepted']]
        total = sum(weights[i['complexity']] for i in accepted)
        done = sum(weights[i['complexity']] for i in accepted if i['state'] == 'working')
        count = lambda s: sum(1 for i in accepted if i['state'] == s)
        g = [x for x in gates if x['milestone'] == release]
        rows.append({'release': release, 'accepted': len(accepted), 'proposed': len(mine) - len(accepted), 'working': count('working'), 'partly': count('partly'),
                     'missing': count('missing'), 'unjudged': count('unjudged'), 'weight': total, 'done': done, 'percent': round(100 * done / total) if total else 0,
                     'gates': len(g), 'gatesAccepted': sum(1 for x in g if x['accepted']), 'gatesBlocking': sum(1 for x in g if x['blocking'])})
    return rows


def _e(value):
    return escape(str(value), quote=True)


def body():
    settings, gates, areas = load()
    rows = summarise(settings, gates, areas)
    word = {s['id']: s['word'] for s in settings['states']}
    title = {m['id']: m['title'] for m in settings['milestones']}
    title['patch'] = 'Patch releases'
    kinds = {'command': 'A command', 'test': 'A test', 'measure': 'A measurement', 'manual': 'A person', 'external': 'Outside our control'}
    out = ['<section><h2>The releases</h2><table><thead><tr><th>Release</th><th>What it holds</th><th>Accepted items</th><th>Done</th><th>Not judged yet</th><th>Proposed</th><th>Gates</th></tr></thead><tbody>']
    blurb = {m['id']: m['summary'] for m in settings['milestones']}
    blurb['patch'] = 'Bug fixes. The version is primary.release.patch, so the first patch of 1.0.0 is 1.0.1.'
    for r in rows:
        out.append(f'<tr><th scope="row"><a href="#release-{_e(r["release"])}">{_e(r["release"] if r["release"] != "patch" else "Patches")}</a><br>{_e(title[r["release"]])}</th><td>{_e(blurb[r["release"]])}</td>'
                   f'<td>{r["accepted"]}</td><td>{r["percent"]}%<br><small>{r["working"]} working, {r["partly"]} partly, {r["missing"]} not there</small></td><td>{r["unjudged"]}</td><td>{r["proposed"]}</td><td>{r["gates"]}<br><small>{r["gatesAccepted"]} accepted</small></td></tr>')
    out.append('</tbody></table>')
    out.append('<p>&ldquo;Done&rdquo; counts only accepted items whose code does the job and that a test which ran and passed proves, weighted by how big the item is. An item nobody has judged yet counts as not done and is listed under &ldquo;Not judged yet&rdquo;. Proposals are listed apart and never counted.</p></section>')
    weights = {c['id']: c['weight'] for c in settings['complexity']}
    out.append('<section id="areas"><h2>Progress by area</h2><p>The same figures, by area of the work. This table and the page are written again each time the site is built, so they follow the register as items are judged.</p><table><thead><tr><th>Area</th><th>Accepted</th><th>Done</th><th>Working</th><th>Partly there</th><th>Not there yet</th><th>Not judged yet</th><th>Proposed</th></tr></thead><tbody>')
    for a in areas:
        acc = [i for i in a['items'] if i['accepted']]
        total = sum(weights[i['complexity']] for i in acc)
        done = sum(weights[i['complexity']] for i in acc if i['state'] == 'working')
        n = lambda s: sum(1 for i in acc if i['state'] == s)
        out.append(f'<tr><th scope="row"><a href="#area-{_e(a["id"])}">{_e(a["title"])}</a></th><td>{len(acc)}</td><td>{round(100 * done / total) if total else 0}%</td><td>{n("working")}</td><td>{n("partly")}</td><td>{n("missing")}</td><td>{n("unjudged")}</td><td>{len(a["items"]) - len(acc)}</td></tr>')
    out.append('</tbody></table></section>')
    for r in rows:
        rel = r['release']
        out.append(f'<section id="release-{_e(rel)}"><h2>{_e(rel if rel != "patch" else "Patches")}: {_e(title[rel])}</h2><p>{_e(blurb[rel])}</p>')
        g = [x for x in gates if x['milestone'] == rel]
        out.append('<h3>Gates</h3><p>Gates add up: a release must pass its own gates and every gate of the earlier releases.</p><table><thead><tr><th>Gate</th><th>Run as</th><th>Blocks the release</th><th>Accepted by the owner</th><th>How it is checked</th></tr></thead><tbody>')
        for x in g:
            out.append(f'<tr><th scope="row">{_e(x["label"])}</th><td>{kinds[x["kind"]]}</td><td>{"Yes" if x["blocking"] else "No"}</td><td>{"Yes" if x["accepted"] else "Proposed"}</td><td>{_e(x["how"])}</td></tr>')
        out.append('</tbody></table><h3>Planned work</h3>')
        for a in areas:
            its = [i for i in a['items'] if i['milestone'] == rel]
            if not its or a['id'] == 'profiles':
                continue
            out.append(f'<h4 id="area-{_e(a["id"])}-{_e(rel)}">{_e(a["title"])}</h4><table><thead><tr><th>Item</th><th>State</th><th>Size</th><th>Status of the item</th><th>What to know</th></tr></thead><tbody>')
            for i in its:
                out.append(f'<tr><th scope="row">{_e(i["label"])}</th><td>{word[i["state"]]}</td><td>{_e(i["complexity"])}</td><td>{"Accepted" if i["accepted"] else "Proposed, not counted"}</td><td>{_e(i["note"])}</td></tr>')
            out.append('</tbody></table>')
        out.append('</section>')
    prof = next((a for a in areas if a['id'] == 'profiles'), None)
    if prof:
        slug = lambda pid: re.sub(r'[^A-Za-z0-9]+', '-', pid)
        have = sum(1 for i in prof['items'] if i['facts']['contract']), sum(1 for i in prof['items'] if i['facts']['example'])
        out.append(f'<section id="area-profiles"><h2>Diagram types</h2><p>Every adopted diagram type, one line each: {len(prof["items"])} of them. The list is written from the schema, so a type cannot be left out. The first two columns are facts read from the repository (the contract page and the gallery example exist: {have[0]} and {have[1]} of {len(prof["items"])}). The last column is the judgement: a type is Working only when its tests that ran have passed.</p>'
                   '<table><thead><tr><th>Diagram type</th><th>Profile</th><th>Contract page</th><th>Gallery example</th><th>State</th></tr></thead><tbody>')
        for i in prof['items']:
            f = i['facts']
            page_link = f'<a href="../reference/profiles/{slug(i["profile"])}.html">Read</a>' if f['contract'] else 'None yet'
            out.append(f'<tr><th scope="row">{_e(i["label"])}</th><td><code>{_e(i["profile"])}</code></td><td>{page_link}</td><td>{"Yes" if f["example"] else "None yet"}</td><td>{word[i["state"]]}</td></tr>')
        out.append('</tbody></table></section>')
    out.append('<section id="method"><h2>How to read this page</h2><ul>' + ''.join(f'<li>{_e(r)}</li>' for r in settings['rules']) + '</ul><h3>The states</h3><ul>' + ''.join(f'<li><strong>{_e(s["word"])}.</strong> {_e(s["meaning"])}</li>' for s in settings['states']) + '</ul><h3>The sizes</h3><ul>' +
               ''.join(f'<li><strong>{_e(c["id"].capitalize())}</strong> (weight {c["weight"]}). {_e(c["meaning"])}</li>' for c in settings['complexity']) + '</ul>'
               '<p>This page is written from the plan register kept in the repository (<code>tooling/status/</code>). It has no date because it only changes when the plan does. The results of running the gates are not on it yet.</p>'
               '<p>Almost nothing here has been audited against the code yet, so most items are &ldquo;Not judged yet&rdquo; and most percentages are 0%. That is the starting point, not a finding.</p></section>')
    return ''.join(out)
