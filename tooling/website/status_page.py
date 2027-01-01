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


def groups():
    """The gallery groups that exist (from the gallery catalogue) and the planned ones, as tooling/status/profiles.mjs lists them."""
    catalogue = REGISTER.parents[1] / 'website/gallery/catalogue.json'
    made = json.loads(catalogue.read_text(encoding='utf-8'))['audiences'] if catalogue.exists() else []
    planned = json.loads((REGISTER / 'groups.json').read_text(encoding='utf-8'))['planned']
    return ([{'id': g['id'], 'title': g['title'], 'status': 'gallery'} for g in made] +
            [{'id': g['id'], 'title': g['title'], 'status': 'planned', 'note': g['note']} for g in planned])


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
            if not its or a['id'] in ('profiles', 'planned-types'):
                continue
            out.append(f'<h4 id="area-{_e(a["id"])}-{_e(rel)}">{_e(a["title"])}</h4><table><thead><tr><th>Item</th><th>State</th><th>Size</th><th>Status of the item</th><th>What to know</th></tr></thead><tbody>')
            for i in its:
                out.append(f'<tr><th scope="row">{_e(i["label"])}</th><td>{word[i["state"]]}</td><td>{_e(i["complexity"])}</td><td>{"Accepted" if i["accepted"] else "Proposed, not counted"}</td><td>{_e(i["note"])}</td></tr>')
            out.append('</tbody></table>')
        out.append('</section>')
    prof = next((a for a in areas if a['id'] == 'profiles'), None)
    plan = next((a for a in areas if a['id'] == 'planned-types'), None)
    if prof:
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
                cells = ''.join(f'<td>{mark(i["steps"][s["id"]])}</td>' for s in steps)
                link = f'<a href="../reference/profiles/{slug(i["profile"])}.html">{_e(i["label"])}</a>' if i['facts']['contract'] else _e(i['label'])
                out.append(f'<tr><th scope="row">{link}</th><td><code>{_e(i["profile"])}</code></td>{cells}</tr>')
            for i in p_:
                when = 'The release has not been chosen yet.' if i['milestone'] == 'unscheduled' else f'Planned for {_e(release_title.get(i["milestone"], i["milestone"]))}.'
                out.append(f'<tr><th scope="row">{_e(i["label"])}</th><td colspan="{len(steps) + 1}"><strong>Planned.</strong> {when} {_e(i["note"])}</td></tr>')
            out.append('</tbody></table>')
        out.append('</section>')
    out.append('<section id="method"><h2>How to read this page</h2><ul>' + ''.join(f'<li>{_e(r)}</li>' for r in settings['rules']) + '</ul><h3>The states</h3><ul>' + ''.join(f'<li><strong>{_e(s["word"])}.</strong> {_e(s["meaning"])}</li>' for s in settings['states']) + '</ul><h3>The sizes</h3><ul>' +
               ''.join(f'<li><strong>{_e(c["id"].capitalize())}</strong> (weight {c["weight"]}). {_e(c["meaning"])}</li>' for c in settings['complexity']) + '</ul>'
               '<p>This page is written from the plan register kept in the repository (<code>tooling/status/</code>). It has no date because it only changes when the plan does. The results of running the gates are not on it yet.</p>'
               '<p>Almost nothing here has been audited against the code yet, so most items are &ldquo;Not judged yet&rdquo; and most percentages are 0%. That is the starting point, not a finding.</p></section>')
    return ''.join(out)
