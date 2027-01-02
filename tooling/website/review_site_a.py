"""Website review trial, agent A: the Features, Appearance and Paper labs, "SBN in Action", Showcase and the symbol library.

Called from build-content.py (setup(globals()) once the page helpers exist). Every picture comes from the gallery the build already drew,
every quoted line of source is read from the real example file (the build stops if a quoted line is missing, so a page cannot go stale),
and every picture that sits beside a source quote comes from the same example and view as that quote.
"""
import json
import re
from pathlib import Path
from urllib.parse import urlencode

G = {}


def setup(namespace):
    G.update(namespace)


def esc(value):
    return G['esc'](value)


def rawtool(entry, view, mode, prefix='../'):
    """The address of the tools for an example, not escaped for HTML (it goes into JSON that a script puts in a link)."""
    return prefix + 'tools/index.html?' + urlencode({'example': entry, 'view': view, 'mode': mode})


def vbox(rel):
    head = (G['SITE'] / rel).read_text(encoding='utf-8')[:900]
    match = re.search(r'viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"', head)
    return tuple(float(v) for v in match.groups())


def img(rel, alt, cls='', out=None):
    x, y, w, h = vbox(rel)
    extra = (' data-out="' + out + '"') if out else ''
    return f'<img{extra} class="{cls}" src="../{rel}" width="{round(w)}" height="{round(h)}" alt="{esc(alt)}" loading="lazy">'


def quote(text, header, wanted):
    """Real lines of a file: from the line `header` on, each wanted text is the next line with that text. Lines that are not next to each
    other are separated by a line with an ellipsis. Raises if a line is not in the file."""
    lines = text.split('\n')
    start = next((i for i, line in enumerate(lines) if line == header), None)
    if start is None:
        raise SystemExit('review_site_a: header not in the file: ' + header)
    out, cursor = [lines[start]], start + 1
    for want in wanted:
        index = next((k for k in range(cursor, len(lines)) if lines[k].strip() == want), None)
        if index is None:
            raise SystemExit('review_site_a: line not in the file after ' + header + ': ' + want)
        if index != cursor:
            out.append(' ' * (len(lines[index]) - len(lines[index].lstrip())) + '…')
        out.append(lines[index])
        cursor = index + 1
    return '\n'.join(out)


def style_block(text, view_id):
    """The `style` lines of one view of the looks file (the lines that set its theme and look), exactly as written."""
    lines = text.split('\n')
    start = next(i for i, line in enumerate(lines) if line == f'view "{view_id}" as "sbn@1"')
    end = next((i for i in range(start + 1, len(lines)) if lines[i] and not lines[i].startswith(' ')), len(lines))
    block = lines[start:end]
    at = next((i for i, line in enumerate(block) if line == '        style'), None)
    if at is None:
        return f'view "{view_id}" as "sbn@1"\n    with\n        …\n        (no style lines: the classic look and the default colours)'
    kept = [block[at]]
    for line in block[at + 1:]:
        if line.startswith('            '):
            kept.append(line)
        else:
            break
    return f'view "{view_id}" as "sbn@1"\n    with\n        …\n' + '\n'.join(kept)


def element_blocks(text):
    """Name -> the lines of `element Name as ...` and its indented block."""
    lines, blocks, i = text.split('\n'), {}, 0
    while i < len(lines):
        match = re.match(r'element (\S+) as \S+$', lines[i])
        if match:
            j = i + 1
            while j < len(lines) and (lines[j].startswith(' ') or lines[j] == ''):
                j += 1
            blocks[match.group(1)] = '\n'.join(lines[i:j]).rstrip()
            i = j
        else:
            i += 1
    return blocks


def view_items(text, view):
    """The placed items of one view: (element, title, x, y, w, h)."""
    lines = text.split('\n')
    start = next(i for i, line in enumerate(lines) if re.match(r'view ' + re.escape(view) + r' as ', line))
    end = next((i for i in range(start + 1, len(lines)) if lines[i] and not lines[i].startswith(' ')), len(lines))
    items, current = [], None
    for line in lines[start:end]:
        use = re.match(r'    use (\S+) named (\S+)', line)
        if use:
            current = {'element': use.group(1)}
            items.append(current)
        elif current is not None:
            for key, name in (('position.x', 'x'), ('position.y', 'y'), ('size.width', 'w'), ('size.height', 'h')):
                found = re.match(r'\s+' + re.escape(key) + r' ([\d.]+)$', line)
                if found:
                    current[name] = float(found.group(1))
    return items


def tabs(label, rows):
    """A row of switch buttons. rows: (value, text, pressed)."""
    return f'<div class="pg-row" role="group" aria-label="{esc(label)}" data-row="{esc(label.lower())}" hidden><span class="pg-row-name">{esc(label)}</span>' + ''.join(
        f'<button type="button" data-value="{esc(v)}" aria-pressed="{"true" if on else "false"}">{esc(t)}</button>' for v, t, on in rows) + '</div>'


def states_json(states):
    return '<script type="application/json" data-states>' + json.dumps(states, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + '</script>'


def section(sid, title, intro, body):
    return f'<section class="pg-demo" id="{sid}"><h2>{title}</h2><p class="pg-intro">{intro}</p>{body}</section>'


# --------------------------------------------------------------------------------------------------------------------------------------
# Features
# --------------------------------------------------------------------------------------------------------------------------------------
def features_page(old_body):
    site, tool, heading, page = G['SITE'], G['tool'], G['heading'], G['page']
    catalogue = G['_home_catalogue']
    profile = {p['id']: p for p in catalogue['profiles']}
    parts = []

    # 1. Readable notation: real lines of the kanban file beside the board that exact view draws.
    kanban = profile['kanban.board@1']
    assert kanban['entry'] == G['HOME_LIVE_ENTRY'] and kanban['view'] == G['HOME_LIVE_VIEW'], 'the kanban picture is not drawn from the quoted view'
    source = (site / kanban['entry']).read_text()
    lines = quote(source, 'view "board" as "kanban.board@1"', ['with', 'id "board"', 'title "Support team board"']) + '\n' + quote(
        source, '    element "In progress" as container', ['with', 'metadata', 'x_kanban', 'wip 3'])
    parts.append(section('readable', 'Readable notation',
        'An SBN file is plain text. Indentation shows what belongs to what: a setting is indented under the thing it changes. The lines on the left are copied from a real example file; the picture on the right is what that file draws.',
        f'<div class="pg-pair"><pre class="pg-code" tabindex="0"><code>{esc(lines)}</code></pre><figure class="pg-fig">' + img(kanban['svg'], 'A support team kanban board: columns of cards, with a limit of 3 on In progress') +
        f'<figcaption>The board drawn by the view <code>board</code> of <code>{esc(kanban["entry"])}</code>. The line <code>wip 3</code> is the limit shown on the In progress column. The lines are taken from the file in two places, so the second block starts again at a column.</figcaption></figure></div>'
        f'<p><a class="cta light" href="{tool(kanban["entry"], "board", "design")}">Open this file in the designer</a></p>'))

    # 2. Multiple views: tabs over views of the shared purchasing file.
    names = [('flowchart', 'Flowchart'), ('raci', 'Who is responsible'), ('erd', 'Database tables'), ('chart_bar', 'Bar chart'), ('gantt', 'Schedule'), ('swot', 'Strengths and threats')]
    parts.append(section('views', 'Multiple views',
        f'The facts are written once. Each view picks some of them and draws them in one diagram type. This one file draws the purchasing process in {len(G["_model_views"](G["SITE"].joinpath("examples/projections/views.sbnd").read_text().split(chr(10))))} views; six are here. Choose a view: the picture and the line that asks for it change. The pictures were drawn ahead of time from this file by the site build, and the buttons only switch between them.',
        views_switch(names) + '<p><a class="cta light" href="../gallery/index.html">See the whole gallery</a></p>'))

    # 3. Progressive design: three separate examples of one shop, from a sketch to a schema.
    steps = [('examples-use-cases-01-whiteboard.sbn--diagram.svg', '01 / Whiteboard sketch', 'Boxes and words, as quick as a whiteboard.'),
             ('examples-use-cases-02-business-erd.sbn--diagram.svg', '02 / Business concepts', 'The same ideas named as business concepts.'),
             ('examples-use-cases-03-relational.sbn--diagram.svg', '03 / Logical relational schema', 'Tables, columns and keys.')]
    figs = ''.join(f'<figure class="pg-fig"><span class="pg-step">{n}</span>' + img('gallery/views/' + f, t) + f'<figcaption><strong>{esc(t)}</strong><br>{esc(d)}</figcaption></figure>' for n, (f, t, d) in enumerate(steps, 1))
    parts.append(section('progressive', 'Progressive design',
        'Start rough and add structure as the design grows. These are three separate example files from the gallery, not one file changing. They show how far the same kind of design can go, from a sketch to a database schema.',
        f'<div class="pg-steps">{figs}</div><p>A file can also record how finished a design is. <a href="../guide/language.html#drafts">Read about drafts in the language guide.</a></p>'))

    # 4. Scoped defaults: one setting on a view, nine items change.
    looks = (site / 'examples/gallery/src/looks.sbnd').read_text()
    pair = {'classic_default': 'Standard colours', 'classic_night': 'Night colours'}
    states = {}
    for vid, label in pair.items():
        states[vid] = {'img': f'gallery/looks/{vid}.svg', 'alt': f'The same five boxes and four connections in {label.lower()}', 'code': style_block(looks, vid), 'note': label,
                       'open': rawtool('examples/gallery/src/looks.sbnd', vid, 'design')}
    parts.append(section('defaults', 'Scoped defaults',
        'A setting made once on a view is the default for everything drawn in it. Here one <code>theme</code> line on the view changes the colours of all five boxes and all four connections. Nothing is set on the boxes themselves. File settings win over type-scoped CSS, and CSS wins over the fixed standard.',
        f'<div class="pg-switch" data-switch data-keys="state">{tabs("Colours", [("classic_default", "Standard", True), ("classic_night", "Night", False)])}'
        f'<div class="pg-pair"><pre class="pg-code" tabindex="0"><code data-out="code">{esc(states["classic_default"]["code"])}</code></pre><figure class="pg-fig">' + img(states['classic_default']['img'], states['classic_default']['alt'], out='img') +
        f'<figcaption data-out="note">{esc(states["classic_default"]["note"])}</figcaption></figure></div>{states_json(states)}</div>'
        '<p>The lines are copied from the two views <code>classic_default</code> and <code>classic_night</code> of <code>examples/gallery/src/looks.sbnd</code>. The buttons switch between pictures drawn ahead of time.</p>'))

    # 5. Separate data.
    refresh = (site / 'examples/basics/59-data-refresh.sbnd').read_text()
    rec = quote(refresh, 'element "sbn.examples.data-refresh::metrics.m1" as "record"', ['title "Alpha"', 'label "Alpha"', 'value 10', 'unit "ms"'])
    chart = f'gallery/views/examples-basics-59-data-refresh.sbn--latency_chart.svg'
    graph = f'gallery/views/examples-basics-59-data-refresh.sbn--dependency_graph.svg'
    parts.append(section('data', 'Separate data',
        'A record holds its own numbers. A view only says how to draw them. Here the same three records are drawn as a bar chart and as a graph of what feeds what. Change a number in the record and every view that uses it follows.',
        f'<div class="pg-pair"><pre class="pg-code" tabindex="0"><code>{esc(rec)}</code></pre><div class="pg-fig-stack"><figure class="pg-fig">' + img(chart, 'A bar chart of three latency records') +
        '<figcaption>The view <code>latency_chart</code> draws the records as bars.</figcaption></figure><figure class="pg-fig">' + img(graph, 'The same three records as a graph with two arrows') + '<figcaption>The view <code>dependency_graph</code> draws the same records as boxes.</figcaption></figure></div></div>'
        f'<p>The pictures show the records as written. They do not change on this page. To see a value change, <a href="{tool("examples/basics/59-data-refresh.sbnd", "latency_chart", "design")}">open the file in the designer</a> and edit <code>value 10</code>. A host page can also supply updated data to a viewer it embeds.</p>'))

    # 6. Appearance presets: the same diagram in three looks.
    erd = profile['erd.crowfoot@1']
    stem = erd['svg'][:-4]
    for suffix in ('--night', '--sketch'):
        assert (site / (stem + suffix + '.svg')).exists(), stem + suffix
    states = {'standard': {'img': erd['svg'], 'alt': 'Database tables in standard colours', 'code': '(the file as written: no extra lines)', 'note': 'Standard'},
              'night': {'img': stem + '--night.svg', 'alt': 'The same database tables in night colours', 'code': 'view …\n    with\n        style\n            theme "night"', 'note': 'Night'},
              'sketch': {'img': stem + '--sketch.svg', 'alt': 'The same database tables drawn by hand', 'code': 'view …\n    with\n        style\n            theme "neutral"\n            look "handdrawn"', 'note': 'Sketch'}}
    parts.append(section('presets', 'Appearance presets',
        'The look is not part of what a diagram says. Here one set of database tables is drawn three ways. The change is a few lines on the view; the tables and their connections are untouched. The Appearance page lets you try more looks.',
        f'<div class="pg-switch" data-switch data-keys="state">{tabs("Look", [("standard", "Standard", True), ("night", "Night", False), ("sketch", "Sketch", False)])}'
        f'<div class="pg-pair"><pre class="pg-code" tabindex="0"><code data-out="code">{esc(states["standard"]["code"])}</code></pre><figure class="pg-fig">' + img(states['standard']['img'], states['standard']['alt'], out='img') +
        f'<figcaption data-out="note">Standard</figcaption></figure></div>{states_json(states)}</div>'
        '<p>The lines shown are the ones the site build adds to a copy of the view to draw the night and sketch pictures. The pictures were drawn ahead of time. <a href="appearance.html">More looks and textures</a></p>'))

    # 7. Method-specific validation (filled in by the recorded verifier runs).
    parts.append(validation_section())

    # 8. Local operation: a plain drawing, not an SBN picture.
    flow = ('<div class="pg-local" role="img" aria-label="A file on your disk is opened by the viewer, designer or verifier in your browser; nothing is sent anywhere">'
            '<div class="pg-box"><strong>Your file</strong><span>a text file on your own disk</span></div><span class="pg-arrow" aria-hidden="true"></span>'
            '<div class="pg-box"><strong>Your browser</strong><span>viewer, designer, verifier</span></div><span class="pg-arrow" aria-hidden="true"></span>'
            '<div class="pg-box"><strong>Your result</strong><span>a picture (SVG or PNG), the file, a report</span></div></div>'
            '<p class="pg-note">A simple drawing, not an SBN picture. No server, no account and no network connection are needed.</p>')
    parts.append(section('local', 'Local operation',
        'The tools run in your browser, from files on your own computer. Your diagrams are not sent anywhere. Work you do with other people at the same time belongs to Weaver, a separate product.',
        flow + '<p><a class="cta light" href="../download/index.html">Download the tools to use offline</a> <a class="cta light" href="../docs/architecture.html">How the parts fit together</a></p>'))

    # 9. Reusable templates.
    templates = (G['ROOT'] / 'standard/language/examples/consolidated/templates.sbnd').read_text().rstrip()
    frag = [x for x in G['_home_catalogue']['corpus'] if x['id'] == 'field-guide-sources-fragment-params.sbnd'][0]
    parts.append(section('templates', 'Reusable templates',
        'A template is written once, with parameters. Each place that uses it can give its own values. Here the template <code>BasicEntity</code> has one parameter, the typeface. <code>Customer</code> uses it with <code>sans</code>; <code>Order</code> keeps the default, <code>serif</code>.',
        f'<div class="pg-pair"><pre class="pg-code" tabindex="0"><code>{esc(templates)}</code></pre><figure class="pg-fig">' + img(frag['svg'], 'A pipeline of identical stages feeding an audit trail') +
        '<figcaption>Not a picture of the source on the left, which has no drawing on this site. It is the field guide’s example of repeated stages, written out in full. <a href="../guide/lessons/fragment-params.html">Read that lesson.</a></figcaption></figure></div>'))

    more = ('<section class="pg-demo" id="more"><h2>More</h2><div class="grid">' + G['card']('../action/index.html', 'SBN in action', 'Workflows you can follow: one model in many views, checking a file, print and screen, converting from other formats and putting a diagram on your page.') +
            G['card']('../showcase/index.html', 'Showcase', 'A dozen of the most distinctive real examples, shown large.') + G['card']('../icons/index.html', 'Symbol library', 'Every element, connector and end mark, with its meaning and where it is allowed.') +
            G['card']('appearance.html', 'Appearance laboratory', 'Try looks, colours and textures and see the lines that make them.') + G['card']('paper.html', 'Paper laboratory', 'Click a note, a shadow or an attachment and see its source.') + '</div></section>')
    head = heading('A shared model, many ways to see it.', 'Every feature below is shown, not just described. Where a picture changes when you press a button, the pictures were drawn ahead of time by the site build and the button only switches between them.', 'Features') + G['STATUS_NOTE']
    grid_start = old_body.index('<div class="grid">')
    grid_end = old_body.index('</div>', grid_start) + 6
    cards, after = old_body[grid_start:grid_end], old_body[grid_end:]
    body = ('<div class="pg-features">' + head + '<nav class="pg-jump" aria-label="Features on this page">' + ''.join(f'<a href="#{i}">{t}</a>' for i, t in [('readable', 'Readable notation'), ('views', 'Multiple views'), ('progressive', 'Progressive design'), ('defaults', 'Scoped defaults'), ('data', 'Separate data'), ('presets', 'Appearance presets'), ('validation', 'Validation'), ('local', 'Local operation'), ('templates', 'Reusable templates')]) + '</nav>'
            + ''.join(parts) + '<section class="pg-demo" id="all"><h2>All the features, in short</h2>' + cards + '</section>' + after + more + '</div>')
    page('features/index.html', 'Features', body, active='Features', scripts=('assets/review-a.js',))


def views_switch(names):
    """Tabs over views of the shared purchasing file: the picture of each view and the line of the file that declares it."""
    site, tool = G['SITE'], G['tool']
    shared = (site / 'examples/projections/views.sbnd').read_text().split('\n')
    found = {v['id']: v for v in G['_model_views'](shared)}
    base, states = 'examples-projections-views.sbn--', {}
    for vid, label in names:
        v = found[vid]
        rel = f'gallery/views/{base}{vid}.svg'
        assert (site / rel).exists(), rel
        states[vid] = {'img': rel, 'alt': f'{v["title"]}, drawn from the shared purchasing file', 'code': v['declaration'], 'note': v['title'], 'open': rawtool('examples/projections/views.sbnd', vid, 'design')}
    first = names[0][0]
    return (f'<div class="pg-switch" data-switch data-keys="view">{tabs("View", [(v, t, v == first) for v, t in names])}'
            f'<div class="pg-stage"><figure class="pg-fig pg-fig-wide">' + img(states[first]['img'], states[first]['alt'], out='img') + f'<figcaption data-out="note">{esc(states[first]["note"])}</figcaption></figure>'
            f'<pre class="pg-code pg-line" tabindex="0"><code data-out="code">{esc(states[first]["code"])}</code></pre></div>'
            f'<p><a class="cta light" data-out="open" href="{esc(states[first]["open"])}">Open this view in the designer</a></p>{states_json(states)}</div>')


VALIDATION = {}


def validation_section():
    recorded = json.loads((G['CONTENT'] / 'review-a-validation.json').read_text())
    cases = recorded['cases']
    states = {}
    for case in cases:
        states[case['id']] = {'code': case['source'], 'output': case['output'], 'note': case['note']}
    first = cases[0]['id']
    return section('validation', 'Method-specific validation',
        'Each diagram type has its own rules about which things may be joined and what a value may be. The verifier checks a file against them and says what is wrong. Choose a case: the file on the left, what the real verifier said about it on the right. The text was recorded from the verifier when the site was built; the page does not run it live.',
        f'<div class="pg-switch" data-switch data-keys="case">{tabs("Case", [(c["id"], c["label"], c["id"] == first) for c in cases])}'
        f'<div class="pg-pair"><pre class="pg-code" tabindex="0"><code data-out="code">{esc(states[first]["code"])}</code></pre><pre class="pg-code pg-out" tabindex="0" aria-live="polite"><code data-out="output">{esc(states[first]["output"])}</code></pre></div>'
        f'<p class="pg-note" data-out="note">{esc(states[first]["note"])}</p>{states_json(states)}</div>'
        '<p><a class="cta light" href="../tools/index.html?mode=verify">Open the verifier</a> <a class="cta light" href="../reference/profiles.html">Every diagram type and its rules</a></p>')


# --------------------------------------------------------------------------------------------------------------------------------------
# The Paper and Appearance laboratories
# --------------------------------------------------------------------------------------------------------------------------------------
def _sheet(entry_rel, view, svg_rel, label):
    """One sheet of a lab: the picture, and for every placed item its rectangle in the picture and the real lines that make it."""
    text = (G['SITE'] / entry_rel).read_text()
    blocks = element_blocks(text)
    vx, vy, vw, vh = vbox(svg_rel)
    items = []
    for item in view_items(text, view):
        block = blocks[item['element']]
        title = re.search(r'^\s+title "([^"]*)"', block, re.M)
        items.append({'name': item['element'], 'title': title.group(1) if title else item['element'],
                      'rect': [round(vx + item['x'], 1), round(vy + item['y'], 1), item['w'], item['h']], 'code': block})
    assert items, view
    return {'label': label, 'img': svg_rel, 'alt': label + ': the sheet this lab shows', 'vb': [vx, vy, vw, vh], 'items': items, 'open': rawtool(entry_rel, view, 'design'), 'file': entry_rel, 'view': view}


def lab_section(kind):
    """The laboratory block. kind: 'paper' or 'appearance'."""
    if kind == 'paper':
        entry = 'examples/appearance/paper.sbnd'
        sheets = {'papers': _sheet(entry, 'Papers', 'gallery/paper/papers.svg', 'Paper kinds'),
                  'shadows': _sheet(entry, 'Shadows', 'gallery/paper/shadows.svg', 'Shadows'),
                  'attachments': _sheet(entry, 'Attachments', 'gallery/paper/attachments.svg', 'Pins, clips and tape'),
                  'colours': _sheet(entry, 'Colours', 'gallery/paper/colours.svg', 'Colours'),
                  'board': _sheet(entry, 'Board', 'gallery/paper/board.svg', 'A design board')}
        first = 'papers'
        title, intro = 'Paper laboratory', 'Choose a sheet, then click a note on it. The lines that make that note appear below. Everything here is a real example file; the sheets were drawn ahead of time by the site build, so clicking selects a note and shows its source but does not redraw the picture.'
        kinds = [(k, s['label'], k == first) for k, s in sheets.items()]
        label = 'Sheet'
    else:
        entry = 'examples/appearance/standards.sbnd'
        sheets = {'textures': _sheet(entry, 'Textures', 'gallery/appearance/textures.svg', 'Textures and local fonts')}
        first, kinds, label = 'textures', [], 'Sheet'
        title, intro = 'Texture laboratory', 'Click a card to see the lines that give it its paper, linen, grid or dots, its colour and its font. The sheet was drawn ahead of time from a real example file.'
    first_item = sheets[first]['items'][0]
    sheet = sheets[first]
    rows = tabs(label, kinds) if len(kinds) > 1 else ''
    html = (f'<section class="pg-lab" id="lab-{kind}" aria-labelledby="lab-{kind}-title"><h2 id="lab-{kind}-title">{title}</h2><p class="pg-intro">{intro}</p>'
            f'<div class="pg-switch pg-labbox" data-lab>{rows}<div class="pg-lab-grid"><div class="pg-lab-stage"><div class="pg-stage-frame" data-out="frame"><img data-out="img" src="../{sheet["img"]}" width="{round(sheet["vb"][2])}" height="{round(sheet["vb"][3])}" alt="{esc(sheet["alt"])}"></div>'
            f'<p class="pg-note" data-out="hint">Click a note on the sheet.</p></div>'
            f'<div class="pg-lab-source"><h3 data-out="title">{esc(first_item["title"])}</h3><pre class="pg-code" tabindex="0"><code data-out="code">{esc(first_item["code"])}</code></pre>'
            f'<p><a class="cta primary" data-out="open" href="{esc(sheet["open"])}">Open this sheet in the designer</a></p>'
            f'<p class="pg-note">These are the real lines for this note, copied from <code data-out="file">{esc(sheet["file"])}</code>. In the designer you can change them and see the picture redraw.</p></div></div>{states_json(sheets)}</div></section>')
    return html


_WEB = json.loads((Path(__file__).resolve().parents[2] / 'project/sbn/assets/languages/en/website.json').read_text(encoding='utf-8'))


def _k(key):
    """A control's words, keyed so the page translates them: (attribute, text)."""
    return f'data-sbn-i18n="{key}"', esc(_WEB[key])


def lab_extra():
    """The choices the laboratory adds to its two rows of buttons: the direction, and whether the top and bottom lines stay. They draw the picture again
    with the real viewer (assets/lab-live.js), so they stay hidden until script runs."""
    option = lambda value, key: '<option value="' + value + '" ' + _k(key)[0] + '>' + _k(key)[1] + '</option>'
    word = lambda key: '<span ' + _k(key)[0] + '>' + _k(key)[1] + '</span>'
    return ('<div class="pg-lab-extra" data-lab-extra hidden>'
            '<label>' + word('web.learn.direction') + ' <select data-labx="direction">' + option('', 'web.learn.direction.as-drawn') + option('right', 'web.learn.direction.right') + option('down', 'web.learn.direction.down') + '</select></label>'
            '<label class="pg-lab-check"><input type="checkbox" data-labx="lines"> ' + word('web.lab.nolines') + '</label>'
            '<span class="pg-lab-status" role="status" aria-live="polite" data-labx="status"></span>'
            '<span hidden data-lab-msg="drawing" ' + _k('web.learn.drawing')[0] + '>' + _k('web.learn.drawing')[1] + '</span><span hidden data-lab-msg="error" ' + _k('web.learn.error')[0] + '>' + _k('web.learn.error')[1] + '</span></div>')


def look_lab(compact=False, root=False):
    """Choose a look and a colour scheme; see the picture and the style lines of that view of the looks file."""
    looks = (G['SITE'] / 'examples/gallery/src/looks.sbnd').read_text()
    pre = '' if root else '../'  # the home page is at the site root, the other pages one folder down
    states = {}
    for look in ('classic', 'neo', 'handdrawn'):
        for theme in ('default', 'neutral', 'dark', 'night', 'forest', 'base'):
            vid = f'{look}_{theme}'
            assert (G['SITE'] / f'gallery/looks/{vid}.svg').exists(), vid
            states[vid] = {'img': f'gallery/looks/{vid}.svg', 'alt': f'Five boxes and four connections drawn with the {look.replace("handdrawn", "hand-drawn")} look and the {theme} colours',
                           'code': style_block(looks, vid), 'open': rawtool('examples/gallery/src/looks.sbnd', vid, 'design', pre), 'note': f'{look.replace("handdrawn", "hand-drawn").capitalize()} look, {theme} colours'}
    # The whole looks file, for the viewer to draw again when a reader sets a direction or removes the top and bottom lines. It is a script, not a fetch, so it
    # loads from a page opened as a file; lab-live.js adds it the first time it is needed.
    (G['SITE'] / 'assets/lab-file.js').write_text('/* Generated by tooling/website/review_site_a.py: the looks file behind the Look laboratory, loaded only when a reader asks for a direction or for the top and bottom lines to go. */\nwindow.SBN_LAB_FILE = ' + json.dumps({'entry': 'looks.sbnd', 'text': looks}, ensure_ascii=False) + ';\n', encoding='utf-8')
    uid = 'look-compact' if compact else 'look'
    first = 'classic_default'
    look_names = [('classic', 'Classic'), ('neo', 'Neo'), ('handdrawn', 'Hand-drawn')]
    themes = [('default', 'Default'), ('neutral', 'Neutral'), ('dark', 'Dark'), ('night', 'Night'), ('forest', 'Forest'), ('base', 'Base')]
    return (f'<section class="pg-lab" id="lab-{uid}" aria-labelledby="lab-{uid}-title"><h2 id="lab-{uid}-title">Look laboratory</h2>'
            '<p class="pg-intro">Choose a look and a colour scheme. The picture and the lines that set them change together. The same five boxes and four connections are used every time, so only the appearance differs. The eighteen pictures were drawn ahead of time from one example file.</p>'
            f'<div class="pg-switch pg-labbox" data-switch data-keys="look,colours">{tabs("Look", [(v, t, v == "classic") for v, t in look_names])}{tabs("Colours", [(v, t, v == "default") for v, t in themes])}{lab_extra()}'
            f'<div class="pg-lab-grid"><div class="pg-lab-stage"><div class="pg-stage-frame"><img data-out="img" src="{pre}{states[first]["img"]}" width="{round(vbox(states[first]["img"])[2])}" height="{round(vbox(states[first]["img"])[3])}" alt="{esc(states[first]["alt"])}"></div>'
            f'<p class="pg-note" data-out="note">{esc(states[first]["note"])}</p></div>'
            f'<div class="pg-lab-source"><h3>The lines that set it</h3><pre class="pg-code" tabindex="0"><code data-out="code">{esc(states[first]["code"])}</code></pre>'
            f'<p><a class="cta primary" data-out="open" href="{esc(states[first]["open"])}">Open this view in the designer</a></p>'
            '<p class="pg-note">The property names are <code>style.theme</code> and <code>style.look</code>. A view, a placed item or the whole workarea can set them; the most specific one wins.</p></div></div>'
            f'{states_json(states)}</div></section>')


# --------------------------------------------------------------------------------------------------------------------------------------
# SBN in Action
# --------------------------------------------------------------------------------------------------------------------------------------
EMBED_SNIPPET = '''<div id="d" style="height:480px"></div>
<script src="sbn-modular/sbn-loader.js"></script>
<script>
SBN_LOADER.loadEntry('api:viewer').then(async SBN => {
  const runtime = SBN.createRuntime(SBN.createBrowserRuntimeOptions());
  const viewer = SBN.createViewer(document.getElementById('d'), { runtime });
  await viewer.open(SBN.createSourceSet('erd Sales\\n    Customer\\n    Order\\n    connect Customer to Order\\n'));
}).catch(error => console.error(error));
</script>'''


def action_page():
    site, tool, page, heading, card = G['SITE'], G['tool'], G['page'], G['heading'], G['card']
    parts = []
    # 1. one model, many views
    names = [('flowchart', 'Flowchart'), ('raci', 'Who is responsible'), ('structure', 'Class diagram'), ('erd', 'Database tables'), ('chart_pie', 'Pie chart'), ('gantt', 'Schedule'), ('swot', 'Strengths and threats'), ('journey', 'Customer journey')]
    parts.append(section('model', 'One model, many views',
        'The purchasing process is written once. These eight pictures are different views of it. Choose a view to see the picture and the one line of the file that asks for it. The home page has all of them.',
        views_switch(names)))
    # 2. model relationships
    cust = (site / 'examples/basics/01-customer.sbnd').read_text()
    rel = quote(cust, 'relation "sbn.examples.customer-data::model.order_customer" as "ref"', ['title "references"', 'source_mark "zeromany"', 'target_mark "one"', 'endpoints', 'id "sbn.examples.customer-data::model.order"'])
    parts.append(section('relations', 'Model relationships',
        'A connection belongs to the model, not to one picture. This one says an order points at one customer. Both views below draw it, and neither redefines it.',
        f'<div class="pg-pair"><pre class="pg-code" tabindex="0"><code>{esc(rel)}</code></pre><div class="pg-fig-stack"><figure class="pg-fig">' + img('gallery/views/examples-basics-01-customer.sbn--overview.svg', 'Customer and Order tables joined by a reference, with a domain note') +
        '<figcaption>The view <code>overview</code>: both tables with their fields, the reference and a note about the domain.</figcaption></figure><figure class="pg-fig">' + img('gallery/views/examples-basics-01-customer.sbn--compact.svg', 'The same two tables as plain boxes') +
        '<figcaption>The view <code>compact</code>: the same two tables and the same reference, as plain boxes.</figcaption></figure></div></div>'
        f'<p><a class="cta light" href="{tool("examples/basics/01-customer.sbnd", "overview", "design")}">Open this file in the designer</a></p>'))
    # 3. validation: break and fix
    recorded = json.loads((G['CONTENT'] / 'review-a-validation.json').read_text())
    found = json.loads((G['CONTENT'] / 'home-diagnostic.json').read_text())
    shown_broken = '\n'.join(f'{e["number"]:>3}  {e["content"]}' for e in found['lines'])
    shown_fixed = '\n'.join(f'{e["number"]:>3}  {e["content"].replace(chr(34) + "three" + chr(34), "3")}' for e in found['lines'])
    states = {'fixed': {'code': shown_fixed, 'output': recorded['kanbanFixed'], 'note': 'The value is a number again, and the verifier accepts the file.'},
              'broken': {'code': shown_broken, 'output': found['cli'], 'note': f'The limit is written as the word "three". The verifier says what is wrong and where: line {found["line"]}, column {found["column"]}.'}}
    parts.append(section('validation', 'Validation',
        'The verifier checks a file and says what is wrong and where. Press Break it to put a wrong value in a small kanban file, and Fix it to put it right. Lines are copied from a real file; the messages are what the real verifier printed for the broken file and for the fixed one, recorded when the site was built.',
        f'<div class="pg-switch" data-switch data-keys="state">{tabs("File", [("fixed", "Fix it", True), ("broken", "Break it", False)])}'
        f'<div class="pg-pair"><pre class="pg-code" tabindex="0"><code data-out="code">{esc(states["fixed"]["code"])}</code></pre><pre class="pg-code pg-out" tabindex="0" aria-live="polite"><code data-out="output">{esc(states["fixed"]["output"])}</code></pre></div>'
        f'<p class="pg-note" data-out="note">{esc(states["fixed"]["note"])}</p>{states_json(states)}</div>'
        '<p>More cases, such as a wrong kind of connection, are on the <a href="../features/index.html#validation">Features page</a>. <a class="cta light" href="../tools/index.html?mode=verify">Open the verifier</a></p>'))
    # 4. publication: screen and print
    pubs = {}
    for vid, label in (('overview', 'On screen'), ('print', 'On paper (A4)')):
        pub = quote(cust, f'publication "publication:{vid}"', ['page', 'size "content"'] if vid == 'overview' else ['page', 'size "a4"', 'orientation "landscape"'])
        view = quote(cust, f'view "{vid}" as "sbn@1"', ['background', 'color "#f6f8fc"'] if vid == 'overview' else ['style', 'theme "neutral"', 'font "mono"'])
        pubs[vid] = {'img': f'gallery/views/examples-basics-01-customer.sbn--{vid}.svg', 'alt': f'The customer data drawn for {label.lower()}', 'code': pub + '\n\n' + view, 'note': label,
                     'open': rawtool('examples/basics/01-customer.sbnd', vid, 'design')}
        assert (site / pubs[vid]['img']).exists()
    parts.append(section('publication', 'Screen and print',
        'One model can be drawn for the screen and for a printed page. The print view uses plain colours, a fixed-width font and an A4 landscape page. The model does not change; only these lines do.',
        f'<div class="pg-switch" data-switch data-keys="state">{tabs("Output", [("overview", "On screen", True), ("print", "On paper (A4)", False)])}'
        f'<div class="pg-pair"><pre class="pg-code" tabindex="0"><code data-out="code">{esc(pubs["overview"]["code"])}</code></pre><figure class="pg-fig">' + img(pubs['overview']['img'], pubs['overview']['alt'], out='img') +
        f'<figcaption data-out="note">On screen</figcaption></figure></div><p><a class="cta light" data-out="open" href="{esc(pubs["overview"]["open"])}">Open this view in the designer</a></p>{states_json(pubs)}</div>'))
    # 5. appearance
    parts.append(look_lab(compact=True))
    # 6. conversion
    formats = [('mermaid', 'from-mermaid', 'Mermaid', 'mermaid'), ('dot', 'from-dot', 'Graphviz DOT', 'dot'), ('plantuml', 'from-plantuml', 'PlantUML', 'plantuml'), ('structurizr', 'from-structurizr', 'Structurizr', 'dsl'),
               ('bpmn', 'from-bpmn', 'BPMN', 'bpmn'), ('graphml', 'from-graphml', 'GraphML', 'graphml'), ('drawio', 'from-drawio', 'draw.io', 'drawio'), ('ids', 'from-ids', 'IDS', 'source'),
               ('csv', 'from-csv-events', 'Event log (CSV)', 'source'), ('xes', 'from-xes', 'XES', 'source'), ('bcf', 'from-bcf', 'BCF', 'bcf')]
    data = []
    for fid, stem, name, key in formats:
        pairs = json.loads((G['CONTENT'] / f'{stem}.json').read_text())
        data.append({'id': fid, 'name': name, 'guide': stem + '.html', 'examples': [{'title': p['title'], 'original': p[key], 'sbn': p['sbn']} for p in pairs]})
    first = data[0]['examples'][0]
    parts.append(section('convert', 'Format conversion',
        'SBN can read diagrams made in other tools and turn them into SBN. Choose a format and an example: the original text is on the left, the SBN it becomes is on the right. These are real pairs from the conversion guides, shown as text. The SBN text is what the converter wrote, shown unchanged.',
        f'<div class="pg-convert" data-convert><div class="pg-conv-controls" hidden><label>Format <select data-conv-format>' + ''.join(f'<option value="{f["id"]}">{esc(f["name"])}</option>' for f in data) + '</select></label>'
        f'<label>Example <select data-conv-example></select></label><a class="cta light" data-conv-guide href="../guide/{data[0]["guide"]}">Read the guide for this format</a></div>'
        f'<div class="pg-pair"><div><h3>Original</h3><pre class="pg-code" tabindex="0"><code data-conv-original>{esc(first["original"])}</code></pre></div><div><h3>SBN</h3><pre class="pg-code" tabindex="0"><code data-conv-sbn>{esc(first["sbn"])}</code></pre></div></div>'
        '<script type="application/json" data-conv-data>' + json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + '</script></div>'
        '<p><a href="../guide/bring-your-diagrams.html">All the formats SBN can read</a></p>'))
    # 7. embedding
    parts.append(section('embed', 'A diagram on your own web page',
        'You can put an SBN diagram in an ordinary web page. Paste this into your page, with the downloaded <code>sbn-modular</code> folder beside it. The snippet is copied from the guide <a href="../guide/embed.html">Put a diagram on your page</a>. The page below is a mock-up to show the idea, with a picture standing in for the live diagram.',
        f'<div class="pg-pair"><pre class="pg-code" tabindex="0"><code>{esc(EMBED_SNIPPET)}</code></pre><figure class="pg-fig"><div class="pg-mockpage" role="group" aria-label="Mock-up of a web page"><div class="pg-mock-bar"><span></span><span></span><span></span><b>Example page</b></div>'
        '<div class="pg-mock-body"><p class="pg-mock-text">Our order system keeps customers and orders in two tables.</p>' + img('gallery/views/examples-basics-01-customer.sbn--embedded.svg', 'The customer and order tables with no title or legend, as they look when embedded') +
        '<p class="pg-mock-text">The diagram above sits in the page like any picture, and stays sharp at any size.</p></div></div><figcaption>A mock-up. The picture is the <code>embedded</code> view of the customer example, which is set to show no title, legend or footer.</figcaption></figure></div>'
        '<p><a class="cta light" href="../docs/embedding.html">Embedding in full</a> <a class="cta light" href="../guide/diagram-only.html">Show only the diagram</a></p>'))
    # 8. more behaviour
    iso = 'gallery/views/examples-basics-73-iso-architecture.sbn--iso_map.svg'
    anim = 'gallery/views/examples-basics-128-sbna-animation.sbn--checkout.svg'
    for rel_ in (iso, anim):
        assert (site / rel_).exists(), rel_
    parts.append(section('more', 'More that SBN does',
        'Three more things the examples already show. The pictures are still frames drawn ahead of time.',
        '<div class="pg-trio"><figure class="pg-fig">' + img(iso, 'A platform drawn as stacked tiers in isometric depth') + '<figcaption><strong>Isometric depth.</strong> A platform drawn as raised tiers. <a href="' + tool('examples/basics/73-iso-architecture.sbnd', 'iso_map', 'view') + '">Open it</a></figcaption></figure>'
        '<figure class="pg-fig">' + img(anim, 'A checkout flow of four boxes') + '<figcaption><strong>Step-by-step animation.</strong> The steps are in a second file. In the viewer, Play, Step and Restart walk through them. <a href="' + tool('examples/basics/128-sbna-animation.sbnd', 'checkout', 'view') + '">Open it</a></figcaption></figure>'
        '<figure class="pg-fig">' + img('gallery/views/examples-basics-59-data-refresh.sbn--latency_chart.svg', 'A bar chart of three latency records') + '<figcaption><strong>Data kept apart.</strong> A page that embeds a viewer can send it new data, and the chart follows. <a href="../docs/embedding.html">How a host does it</a></figcaption></figure></div>'
        '<h3>What SBN does not do by itself</h3><ul><li>It does not fetch data from the internet or a database. The page that embeds it supplies the data.</li><li>It does not do real-time work with other people, meetings or shared media. That belongs to Weaver, a separate product.</li></ul>'))
    head = heading('SBN in action.', 'Short walk-throughs of what you can do with SBN. The Features page shows what SBN is made of; this page follows the work. Pictures were drawn ahead of time by the site build from real example files. The tools themselves run live.', 'Workflows')
    nav = '<nav class="pg-jump" aria-label="On this page">' + ''.join(f'<a href="#{i}">{t}</a>' for i, t in [('model', 'One model'), ('relations', 'Relationships'), ('validation', 'Validation'), ('publication', 'Screen and print'), ('lab-look-compact', 'Appearance'), ('convert', 'Conversion'), ('embed', 'Embedding'), ('more', 'More')]) + '</nav>'
    page('action/index.html', 'SBN in action', '<div class="pg-action">' + head + nav + ''.join(parts) + '</div>', active='Features', scripts=('assets/review-a.js','assets/live-draw.js', 'assets/learn-restyle.js', 'assets/lab-live.js'))


# --------------------------------------------------------------------------------------------------------------------------------------
# Showcase
# --------------------------------------------------------------------------------------------------------------------------------------
SHOWCASE = [
    ('view', 'examples/projections/views.sbnd', 'flowchart', 'gallery/views/examples-projections-views.sbn--flowchart.svg', 'The purchasing process', 'One file, one set of facts, drawn as 27 different diagrams. This is the control flow.'),
    ('profile', 'lineage.dataset@1', None, None, 'Where a number comes from', 'Data lineage: each step from the source to the monthly report.'),
    ('profile', 'panels.composed@1', None, None, 'A dashboard', 'A chart, a reading and notes composed on one page from the same data.'),
    ('view', 'examples/basics/73-iso-architecture.sbnd', 'iso_map', 'gallery/views/examples-basics-73-iso-architecture.sbn--iso_map.svg', 'Architecture in depth', 'Platform tiers drawn in isometric depth.'),
    ('profile', 'chart.violin@1', None, None, 'Statistics', 'A violin plot: the whole shape of the data, not only its average.'),
    ('corpus', 'field-guide-sources-patent-figure.sbnd', None, 'gallery/corpus/field-guide-sources-patent-figure.sbnd.svg', 'A technical publication', 'A numbered figure in the plain black-on-white style of a patent drawing.'),
    ('profile', 'canvas.bmc@1', None, None, 'A canvas', 'The business model canvas: nine labelled areas filled with notes.'),
    ('profile', 'bpmn.process@1', None, None, 'A business process', 'Pools, lanes, events, gateways and data in one process.'),
    ('profile', 'chart.sankey@1', None, None, 'Amounts that flow', 'A Sankey chart: the width of each band is the amount that moves.'),
    ('profile', 'archimate.basic@1', None, None, 'Complex relationships', 'An enterprise architecture: layers of things and the many ways they depend on each other.'),
    ('profile', 'wardley.map@1', None, None, 'A strategy map', 'A Wardley map: parts placed by how visible they are and how mature.'),
    ('profile', 'geo.choropleth@1', None, None, 'A shaded map', 'A map whose regions are shaded by a value.'),
]


def showcase_page():
    site, tool, page, heading = G['SITE'], G['tool'], G['page'], G['heading']
    catalogue = G['_home_catalogue']
    profile = {p['id']: p for p in catalogue['profiles']}
    figs = []
    for kind, ref, view, svg, title, line in SHOWCASE:
        if kind == 'profile':
            item = profile[ref]
            svg, entry, view = item['svg'], item['entry'], item['view']
            tag = f'<code>{esc(ref)}</code>'
        elif kind == 'corpus':
            entry = next(x for x in catalogue['corpus'] if x['id'] == ref)['entry']
            view = next(x for x in catalogue['corpus'] if x['id'] == ref)['views'][0]['id']
            tag = ''
        else:
            entry, tag = ref, ''
        assert (site / svg).exists(), svg
        figs.append(f'<figure class="pg-show"><a class="pg-show-pic" href="{tool(entry, view, "view")}">' + img(svg, f'{title}: {line}') + f'</a><figcaption><h2>{esc(title)}</h2><p>{esc(line)}</p>'
                    f'<p class="pg-show-links">{tag}<a href="{tool(entry, view, "view")}">Open in the viewer</a> <a href="{tool(entry, view, "design")}">Open in the designer</a></p></figcaption></figure>')
    head = heading('The showcase.', 'The gallery shows how many kinds of diagram SBN draws. The showcase shows how good they can look. Each picture is a real example from the gallery, drawn by SBN from a plain text file. Click one to open it.', 'Showcase')
    page('showcase/index.html', 'Showcase', '<div class="pg-showcase">' + head + '<div class="pg-show-grid">' + ''.join(figs) + '</div><p><a class="cta light" href="../gallery/index.html">See every diagram type in the gallery</a></p></div>', active='Gallery')


# --------------------------------------------------------------------------------------------------------------------------------------
# The symbol library
# --------------------------------------------------------------------------------------------------------------------------------------
CAP = 10


def _clean(text):
    return (text or '').replace(' (agent-drawn artwork)', '').replace(' (agent-drawn)', '')


def icons_page():
    site, root, slug, roles, profiles, page, heading = G['SITE'], G['ROOT'], G['slug'], G['roles'], G['profiles'], G['page'], G['heading']
    properties = {p['id']: p for p in G['properties']['properties']}
    core_names = G['core_names']
    relation_core = {k: v.get('name', '') for k, v in json.loads((root / 'standard/codex/relation-contracts.json').read_text()).items()}
    # which connector roles an element role can start or end, from the profiles' endpoint contracts
    starts, ends = {}, {}
    rel_from, rel_to, rel_self = {}, {}, {}
    for pid, spec in profiles.items():
        for contract in spec.get('relation_endpoint_contracts', []):
            rr = contract['role']
            for s in contract.get('source_roles', []):
                starts.setdefault(s, set()).add(rr)
                rel_from.setdefault(rr, set()).add(s)
            for t in contract.get('target_roles', []):
                ends.setdefault(t, set()).add(rr)
                rel_to.setdefault(rr, set()).add(t)
            if contract.get('self_allowed'):
                rel_self.setdefault(rr, set()).add(pid)
    def cap(values):
        values = sorted(values)
        return {'list': values[:CAP], 'more': max(0, len(values) - CAP)}
    items = []
    for identifier, spec in sorted(roles.items()):
        contract, standard = spec.get('contract', {}), spec.get('standard', {})
        role = spec['role']
        is_element = spec['category'] == 'element'
        drawn = sorted(G['role_usage'][identifier])
        props = [properties[i]['path'] for i in spec.get('shared_properties', []) if i in properties and properties[i].get('settable')]
        item = {'k': 'element' if is_element else 'connector', 'id': role, 'slug': slug(identifier), 'name': contract.get('name', role), 'meaning': contract.get('meaning', contract.get('meaning_and_direction', '')),
                'code': contract.get('code', ''), 'family': contract.get('family', ''), 'img': 'assets/symbols/' + slug(identifier) + '.svg',
                'core': (spec.get('core', '') + ' ' + (core_names.get(spec.get('core', ''), '') or relation_core.get(spec.get('core', ''), ''))).strip(),
                'profiles': {'list': drawn[:CAP], 'more': max(0, len(drawn) - CAP)}, 'props': {'list': props[:CAP], 'more': max(0, len(props) - CAP)},
                'metadata': len(spec.get('metadata', {})), 'keyword': contract.get('keyword', ''), 'aliases': contract.get('aliases', [])}
        if is_element:
            item.update({'shape': standard.get('shape', ''), 'colour': standard.get('colour', ''), 'fill': standard.get('fill', ''), 'starts': cap(starts.get(role, [])), 'ends': cap(ends.get(role, []))})
        else:
            ec = contract.get('endpoint_contract', {})
            item.update({'line': {'width': contract.get('width'), 'colour': contract.get('colour'), 'pattern': contract.get('pattern') or 'solid', 'start': contract.get('start'), 'end': contract.get('end')},
                         'src': ec.get('source', []), 'dst': ec.get('target', []), 'self': ec.get('allow_self'), 'srcP': cap(rel_from.get(role, [])), 'dstP': cap(rel_to.get(role, []))})
        items.append(item)
    # end marks
    marks = json.loads((root / 'standard/presentation/reference/marks.json').read_text())['marks']
    drawn_name = lambda n: 'filled-diamond' if n == 'diamond' else 'diamond' if n == 'hollow_diamond' else 'filled-triangle' if n == 'filled_triangle' else n
    used = {}
    for identifier, spec in roles.items():
        if spec['category'] == 'relation':
            for end in (spec['contract'].get('start'), spec['contract'].get('end')):
                if end and end != 'none':
                    used.setdefault(drawn_name(end), set()).add(spec['role'])
    for name, mark in marks.items():
        if name.startswith('('):
            continue
        items.append({'k': 'marker', 'id': name, 'name': name, 'used': cap(used.get(name, [])), 'prims': mark['primitives'], 'meaning': 'An end mark drawn at the tip of a connector.' + (f' Used by {mark["usedBy"]} connector ends.' if mark['usedBy'] else ' No standard connector uses it yet; it can be named in a view.')})
    # decorative symbols (paper attachments)
    paper = (site / 'examples/appearance/paper.sbnd').read_text()
    blocks = element_blocks(paper)
    vx, vy, vw, vh = vbox('gallery/paper/attachments.svg')
    placed = {i['element']: i for i in view_items(paper, 'Attachments')}
    decor = [('push-pin', 'Pushpin'), ('round-pin', 'Roundpin'), ('paper-clip', 'Paperclip'), ('binder-clip', 'Binderclip'), ('tape', 'Tape')]
    for kind, element in decor:
        block = blocks[element]
        assert f'kind {kind}' in block, kind
        place = placed[element]
        deco = block[block.index('        decorations'):] if '        decorations' in block else block
        items.append({'k': 'decor', 'id': kind, 'name': kind.replace('-', ' ').capitalize(), 'code': deco, 'img': 'gallery/paper/attachments.svg', 'vb': [vx, vy, vw, vh], 'rect': [vx + place['x'], vy + place['y'], place['w'], place['h']],
                      'meaning': 'A visual attachment on a note. It has no meaning in the model: it does not vote, approve or certify anything.', 'file': 'examples/appearance/paper.sbnd'})
    # illustrations and imported icon resources
    manifest = json.loads((site / 'assets/icons/manifest.json').read_text())
    for key, entry in manifest['icons'].items():
        lib = manifest['libraries'][entry['library']]
        prov = entry.get('provenance') or {}
        items.append({'k': 'art' if entry['kind'] == 'art' else 'icon', 'id': key, 'name': entry['name'], 'img': entry['path'], 'lib': _clean(lib['name']), 'licence': entry['license'], 'by': _clean(lib['attribution']),
                      'notice': lib['notice'], 'from': prov.get('source', '') if prov.get('source', '').startswith('https://') else '', 'size': [entry['width'], entry['height']], 'tags': entry.get('tags', []),
                      'examples': [{'name': Path(e).stem, 'href': rawtool(e, '', 'view', '')} for e in entry['examples']], 'decl': f'asset "artwork::{key}" as resource from "{entry["path"]}"'})
    families = sorted({i['family'] for i in items if i['k'] in ('element', 'connector') and i['family']})
    (site / 'assets/icons-library-data.js').write_text('/* Generated by tooling/website/review_site_a.py from the adopted codex, the mark reference and the icon manifest. */\nwindow.SBN_ICON_LIBRARY=' +
                                                       json.dumps({'items': items, 'families': families}, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + ';\n', encoding='utf-8')
    counts = {k: sum(1 for i in items if i['k'] == k) for k in ('element', 'connector', 'marker', 'decor', 'art', 'icon')}
    cats = [('element', 'Semantic elements'), ('connector', 'Connectors'), ('marker', 'End marks'), ('decor', 'Decorative symbols'), ('art', 'Illustrations'), ('icon', 'Imported icons')]
    tabs_html = ''.join(f'<button type="button" role="tab" data-cat="{k}" aria-selected="{"true" if k == "element" else "false"}">{n} <span class="pg-count">{counts[k]}</span></button>' for k, n in cats)
    body = ('<div class="pg-icons">' + heading('The symbol library.', 'Every element, connector and end mark SBN draws, with its meaning and the rules for using it. An SBN symbol is not a decoration: it says what a thing is. Choose a symbol to see its identifier, its meaning, where it is allowed and how to write it. '
            'The pictures come from the current renderer.', 'Reference catalogue') +
            '<p><a class="cta light" href="art.html">Browse the example icon and illustration packs</a> <a class="cta light" href="../reference/roles.html">The role reference as a list</a></p>'
            '<div class="pg-lib" data-icon-library><div class="pg-lib-main"><div class="pg-cats" role="tablist" aria-label="Kinds of symbol">' + tabs_html + '</div>'
            '<div class="search-controls"><label class="grow" for="icon-search">Search symbols<input type="search" id="icon-search" placeholder="Name, identifier or meaning"></label><label for="icon-family" data-family-label>Family<select id="icon-family"><option value="">All</option></select></label></div>'
            '<p class="count" id="icon-count" aria-live="polite"></p><div class="pg-tiles" id="icon-tiles"></div><p><button type="button" class="cta light" id="icon-more" hidden>Show more</button></p></div>'
            '<aside class="pg-detail" id="icon-detail" aria-live="polite" aria-label="Symbol details"><p class="pg-note">Choose a symbol to see its details.</p></aside></div>'
            '<noscript><p>This library needs JavaScript. <a href="../reference/roles.html">Browse the role reference</a> or the <a href="../reference/profiles.html">profile contracts</a> instead.</p></noscript></div>')
    page('icons/index.html', 'Symbols and icon roles', body, active='Icons', scripts=('assets/icons-library-data.js', 'assets/icons-library.js'))


def insert_after_lede(body, block):
    """Put a block directly after the page's lede paragraph (so after the title), keeping everything the page already says."""
    marker = body.index('class="lede"')
    end = body.index('</p>', marker) + 4
    return '<div class="pg-labpage">' + body[:end] + block + body[end:] + '</div>'
