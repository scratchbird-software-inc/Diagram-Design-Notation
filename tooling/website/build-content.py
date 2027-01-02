#!/usr/bin/env python3
"""Build the open-source SBN replacement website and reference pages.

Only repository-local content and adopted contracts are inputs. Runtime bundles,
converted example sources, gallery previews and catalogue.js are separate build
steps owned by the website integration pipeline.
"""
from pathlib import Path
from shutil import copyfile
from collections import defaultdict
from html import escape
import html as _html
import json
import re
from urllib.parse import urlencode
import sys
sys.path.insert(0, str(Path(__file__).parent))
import markdown_html
import review_site_a  # website review trial (agent A): the Features demos, the Paper and Appearance labs, SBN in Action, Showcase and the symbol library

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT / 'website'
CONTRACT = ROOT / 'standard/codex'
CONTENT = Path(__file__).parent / 'content'


def read(name):
    return json.loads((CONTRACT / (name + '.json')).read_text())


def esc(value):
    return escape(str(value), quote=True)


def slug(value):
    return re.sub(r'[^a-z0-9]+', '-', str(value).lower()).strip('-')


def code(value):
    return '<pre><code>' + esc(value.strip()) + '</code></pre>'


def ul(values):
    return '<ul>' + ''.join('<li>' + esc(v) + '</li>' for v in values) + '</ul>'


def code_links(values, prefix, category=None):
    return '<div class="code-list">' + ''.join('<a href="' + prefix + slug(('relation::' if category == 'relation' else '') + v) + '.html"><code>' + esc(v) + '</code></a>' for v in values) + '</div>'


# The page chrome's English text lives in the language source (project/sbn/assets/languages/en/website.json), so the
# page and the catalogue cannot drift apart; site.js translates it from the optional language pack.
WEB = json.loads((ROOT / 'project/sbn/assets/languages/en/website.json').read_text())


def T(key):
    return esc(WEB[key])


def K(key, attribute=None):
    return f'data-sbn-i18n{"-" + attribute if attribute else ""}="{key}"'


SPONSOR = 'https://scratchbird.ca'
PUBLIC_PROJECT = 'https://github.com/scratchbird-software-inc/ScratchBird-Notation'
SUITE = [('scratchweaver', 'Weaver', 'https://scratchbird.ca/weaver', 'The separate commercial platform for collaboration and connected design.'),
         ('scratchbird', 'ScratchBird CDE', 'https://scratchbird.ca/bird', 'The Convergent Data Engine in the ScratchBird suite.'),
         ('sbstudio', 'SBStudio', 'https://scratchbird.ca/robin', 'The open-source workbench for many database engines in the ScratchBird suite.')]

NAV = [('index.html', 'Home'), ('features/index.html', 'Features'), ('gallery/index.html', 'Gallery'), ('icons/index.html', 'Icons'), ('guide/index.html', 'Guide'), ('reference/index.html', 'Reference'), ('docs/index.html', 'Docs'), ('standard/index.html', 'Standard'), ('tools/choose.html', 'Tools'), ('download/index.html', 'Download')]


# Every format the converters read: (guide page, name, what it reads, what it becomes, what is kept). One list feeds the hub page,
# the links between the guides, the guide index and the download page.
CONVERTERS = [
    ('from-mermaid.html', 'Mermaid', 'Mermaid text (<code>.mmd</code>): 20 diagram types', 'Flowcharts, sequence, class, state, ER, Gantt, mind maps, timelines, journeys, charts, C4, requirements and more, each as the SBN diagram type that fits it.', 'Becomes 20 kinds of SBN diagram'),
    ('from-dot.html', 'Graphviz DOT', 'DOT graphs (<code>.dot</code>, <code>.gv</code>)', 'A general SBN diagram of boxes and connections, or a documented flowchart when the graph uses flowchart shapes; clusters become groups.', 'Becomes a boxes-and-connections diagram or a flowchart'),
    ('from-plantuml.html', 'PlantUML', 'PlantUML text (<code>.puml</code>): 20 diagram kinds', 'Sequence, class, object, entity, activity, state, use case, component, deployment, timing, C4, mind map, WBS, Gantt, JSON, YAML, network, Chen ER, Salt wireframes and EBNF.', 'Becomes 20 kinds of SBN diagram'),
    ('from-structurizr.html', 'Structurizr DSL', 'Structurizr workspaces (<code>.dsl</code>)', 'The system context, container, component, dynamic and deployment views, each as a C4 diagram.', 'Becomes C4 context, container, component, dynamic and deployment diagrams'),
    ('from-bpmn.html', 'BPMN 2.0 XML', 'BPMN files (<code>.bpmn</code>) from Camunda, Bizagi, Signavio, bpmn.io and others', 'A full BPMN process diagram with pools, lanes, events, gateways and data, or a choreography or conversation diagram.', 'Becomes a BPMN process diagram, with your layout kept'),
    ('from-graphml.html', 'GraphML', 'GraphML graphs (<code>.graphml</code>) from yEd, Gephi, NetworkX and others', 'A general SBN diagram of boxes and connections, with node data as a table and groups as groups.', 'Becomes a boxes-and-connections diagram, with your layout kept'),
    ('from-drawio.html', 'draw.io', 'draw.io files (<code>.drawio</code>, also compressed) from diagrams.net and the desktop app', 'A general SBN diagram of boxes and connections, with arrowheads, labels, custom properties, and containers and swimlanes as groups.', 'Becomes a boxes-and-connections diagram, with your layout kept'),
    ('from-ids.html', 'IDS 1.0', 'buildingSMART IDS files (<code>.ids</code>): the information a model must contain', 'A BIM requirements diagram of specifications, each with its applicability and requirement facets. SBN can also write one back out.', 'Becomes a requirements diagram, and goes back out as IDS'),
    ('from-csv-events.html', 'Event log (CSV)', 'Event logs as CSV files (<code>.csv</code>, with a header row) from process-mining exports, workflow tools and spreadsheets', 'The events of a process discovery, conformance or performance diagram: a case, an activity and a time for each. SBN can also write a log back out.', 'Becomes the events of a process diagram, and goes back out as CSV'),
    ('from-xes.html', 'XES event log', 'XES event logs (<code>.xes</code>, IEEE 1849) from ProM, pm4py, Disco and other process-mining tools', 'The events of a process discovery, conformance or performance diagram, with start and complete events turned into start times. SBN can also write a log back out.', 'Becomes the events of a process diagram, and goes back out as XES'),
    ('from-bcf.html', 'BCF issue packages', 'BCF 3.0 packages (<code>.bcfzip</code>) from Revit, Solibri, BIMcollab and other BIM tools', 'A BIM issues diagram: topics with status, priority, type, assignee and due date, their comments, referenced components and document names.', 'Becomes a BIM issues record, and a BIM issues record becomes a BCF package again'),
]
NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']


# ---- Translatable page text. Every plain-text block of the pages listed in TRANSLATED is tagged with a key made from its
# English text, and the English is collected into project/sbn/assets/languages/en/content.json, the source translators work
# from. Without a translation (or without JavaScript) the English in the page is what shows. ----
TRANSLATED = {'index.html', 'features/index.html', 'faq/index.html', 'download/index.html', 'license/index.html', 'projects/index.html', 'contact/index.html', 'gallery/index.html', 'guide/quick-start.html', 'guide/free-fonts-and-icons.html', 'guide/learn/index.html'}
TRANSLATED.add('adopt/index.html')
TRANSLATED |= {'guide/learn/' + _slug + '.html' for _slug in ('flowchart', 'database-tables', 'project-schedule', 'org-chart', 'bar-line-pie-charts')}
PAGE_TEXT = {}
_LEAF_TAGS = 'p|h1|h2|h3|h4|li|td|th|small|summary|figcaption|dt|dd|blockquote'
_BLOCK = re.compile(r'<(?:p|ul|ol|div|section|table|li|h[1-6]|article|figure|pre|details|nav|form|tr|tbody|thead|blockquote|dl|dt|dd|header|footer|main|aside|iframe|select|label)\b', re.I)


def content_key(text):
    import hashlib
    return 'c.' + hashlib.sha1(text.encode('utf-8')).hexdigest()[:8]


def mark_translatable(body):
    """Add data-sbn-i18n-html to each block whose inside is only text and inline markup (strong, em, code, a, br, span, small)."""
    out, position = [], 0
    pre_ranges = [(m.start(), m.end()) for m in re.finditer(r'<pre\b.*?</pre>', body, re.S | re.I)]
    for start in re.finditer(r'<(' + _LEAF_TAGS + r')\b([^>]*)>', body, re.I):
        if start.start() < position or any(a <= start.start() < b for a, b in pre_ranges):
            continue
        tag = start.group(1).lower()
        depth, cursor, end = 1, start.end(), None
        for token in re.finditer(r'<(/?)' + tag + r'\b[^>]*>', body[start.end():], re.I):
            depth += -1 if token.group(1) else 1
            if depth == 0:
                end = start.end() + token.start()
                break
        if end is None:
            continue
        inner = body[start.end():end]
        if _BLOCK.search(inner) or 'data-sbn-i18n' in start.group(2) or 'data-sbn-no-i18n' in start.group(2) or re.search(r'<[^>]*\bdata-sbn-i18n(?:-[a-z-]+)?=', inner) or not re.search(r'[A-Za-z]{2}', re.sub(r'<[^>]*>', '', inner)):
            continue
        # A block that holds the page's own numbers (data-sbn-params, such as a download size) is keyed by its text with each
        # number's place named ({size}), so the key and the translations do not change when the number does.
        params = re.search(r'\bdata-sbn-params="([^"]*)"', start.group(2))
        template = inner
        if params:
            for name, value in json.loads(_html.unescape(params.group(1))).items():
                assert str(value) in template, f'{name} is not in the block it belongs to'
                template = template.replace(str(value), '{' + name + '}')
        key = content_key(template)
        PAGE_TEXT[key] = template
        out.append(body[position:start.start()] + f'<{start.group(1)}{start.group(2)} data-sbn-i18n-html="{key}">')
        position = start.end()
    out.append(body[position:])
    return ''.join(out)


def _tr(text, attribute='html'):
    """A text outside the leaf blocks (a card title, a picture's description) keyed like the blocks are, so the catalogue collects it."""
    key = content_key(text)
    PAGE_TEXT[key] = text
    return f'data-sbn-i18n-{attribute}="{key}"'


def _inline_logo():
    """The SBN mark drawn inline, so its two tones follow the theme (--logo-a for the upper feathers, --logo-b for the rest)."""
    svg = (SITE / 'assets/brand/sbn-dark.svg').read_text(encoding='utf-8')
    svg = re.sub(r'<\?xml[^>]*>\s*', '', svg)
    svg = re.sub(r'<defs.*?</defs>\s*', '', svg, flags=re.S)
    svg = re.sub(r' id="[^"]*"', '', svg)
    svg = re.sub(r' style="[^"]*"', '', svg)
    count = [0]

    def tone(match):
        count[0] += 1
        return '<path class="' + ('la' if count[0] <= 3 else 'lb') + '"'
    svg = re.sub(r'<path\b', tone, svg)
    assert count[0] == 6, 'the logo is expected to have six shapes'
    return svg.replace('<svg ', '<svg class="logo" aria-hidden="true" focusable="false" ', 1)


LOGO = _inline_logo()


# The six page layouts (website review, item 10). Every page the generator writes gets one, as data-layout on <body>; the CSS
# for a layout is the "Layouts" block at the end of site.css, and the design-system page lists them from this table. The same
# assignment is drawn in website/examples/site/page-layouts.sbnd. A page that matches nothing here is a reading page: "learning".
LAYOUTS = {
    'landing': ('Landing', 'Introduces an idea with a large demonstration, then leads to the next step.', 'Home, Features, SBN in action'),
    'gallery': ('Gallery', 'Many pictures to browse, search and inspect.', 'Gallery, Showcase, Icons'),
    'learning': ('Learning', 'Text to read, one idea at a time, with the diagram beside it.', 'Field guide, Quick start, Bring your diagrams, FAQ, Associated projects, License'),
    'reference': ('Reference', 'Exact facts to look up: a contents list, a narrow column and tables.', 'Reference, Docs, Standard, Rendering specification'),
    'application': ('Application', 'Picks and opens a working tool; the tools keep their own dense screens.', 'Tools'),
    'distribution': ('Distribution', 'Packages to get, each with the same facts: version, size, licence, needs.', 'Download'),
}
LAYOUT_OF = [('index.html', 'landing'), ('features/', 'landing'), ('action/', 'landing'), ('gallery/', 'gallery'), ('showcase/', 'gallery'),
             ('icons/', 'gallery'), ('guide/', 'learning'), ('faq/', 'learning'), ('projects/', 'learning'), ('reference/', 'reference'),
             ('docs/', 'reference'), ('standard/', 'reference'), ('tools/', 'application'), ('download/', 'distribution')]


def layout_of(path):
    return next((kind for start, kind in LAYOUT_OF if path == start or (start.endswith('/') and path.startswith(start))), 'learning')


def page(path, title, body, active='', scripts=(), hero=False):
    parts = Path(path).parts
    if len(parts) == 2 and parts[0] == 'guide' and parts[1].startswith('from-'):
        # Every guide for a format links back to the hub and across to the other formats.
        others = ''.join(f'<li><a href="{href}">{name}</a></li>' for href, name, _, _, _ in CONVERTERS if href != parts[1])
        body = '<p><a href="bring-your-diagrams.html">&larr; All the formats SBN can read</a></p>' + body + '<section><h2>Other formats SBN can read</h2><ul>' + others + '</ul><p>All of them on one page: <a href="bring-your-diagrams.html">Bring your diagrams with you</a>.</p></section>'
    target = SITE / path
    target.parent.mkdir(parents=True, exist_ok=True)
    prefix = '../' * (len(Path(path).parts) - 1)
    project_bar = esc(WEB['web.project.bar']).replace('{notation}', f'<a href="{prefix}license/index.html#notation" data-slot="notation" {K("web.project.notation")}>{T("web.project.notation")}</a>').replace('{licence}', f'<a href="{prefix}license/index.html#tools" rel="license" data-slot="licence" {K("web.project.licence")}>{T("web.project.licence")}</a>').replace('{sponsor}', f'<a href="{SPONSOR}" data-slot="sponsor">ScratchBird Software Inc.</a>')
    theme_options = ''.join(f'<option value="{value}" {K("web.theme." + value)}>{T("web.theme." + value)}</option>' for value in ['system', 'dark', 'light', 'midnight', 'warm', 'forest', 'graphite', 'contrast-light', 'contrast-dark'])
    nav_keys = {'Home': 'home', 'Features': 'features', 'Gallery': 'gallery', 'Icons': 'icons', 'Guide': 'guide', 'Reference': 'reference', 'Docs': 'docs', 'Standard': 'standard', 'Tools': 'tools', 'Download': 'download'}
    # Five groups instead of ten equal links (website review, 2026-12-29). A group is a details element: it opens on click with no script, and
    # the script only closes the others, handles Escape and outside clicks, and opens every group inside the narrow-screen menu.
    nav_keys.update({'Overview': 'overview', 'Quick start': 'quickstart', 'Bring': 'bring', 'FAQ': 'faq', 'Source': 'source', 'Projects': 'projects', 'Rendering': 'rendering'})
    own = {'Overview': ('web.nav.overview', None), 'Quick start': ('web.footer.start', 'guide/quick-start.html'), 'Bring': ('web.nav.bring', 'guide/bring-your-diagrams.html'), 'FAQ': ('web.footer.faq', 'faq/index.html'), 'Source': ('web.footer.project', PUBLIC_PROJECT), 'Projects': ('web.footer.projects', 'projects/index.html'), 'Rendering': ('web.nav.rendering', 'standard/rendering/index.html')}
    pages = {label: href for href, label in NAV}
    def nav_link(label, text_key=None, href=None, overview_of=None):
        target = href or pages[overview_of or label]
        url = target if target.startswith('http') else prefix + target
        key = text_key or 'web.nav.' + nav_keys[label]
        on = label == active and not href
        return f'<a href="{url}"' + (' class="active" aria-current="page"' if on else '') + f' {K(key)}>{T(key)}</a>'
    groups = [('explore', [nav_link('Gallery'), nav_link('Showcase', 'web.nav.showcase', 'showcase/index.html'), nav_link('Features'), nav_link('Action', 'web.nav.action', 'action/index.html'), nav_link('Icons')], {'Gallery', 'Features', 'Icons'}),
              ('learn', [nav_link('Guide'), nav_link('Quick start', *own['Quick start']), nav_link('Bring', *own['Bring']), nav_link('FAQ', *own['FAQ'])], {'Guide'}),
              ('develop', [nav_link('Docs'), nav_link('Adopt', 'web.nav.adopt', 'adopt/index.html'), nav_link('Design', 'web.nav.design', 'design/index.html'), nav_link('Site model', 'web.nav.sitemodel', 'site-model/index.html'), nav_link('Source', *own['Source']), nav_link('Projects', *own['Projects'])], {'Docs'}),
              ('standard', [nav_link('Standard', 'web.nav.overview', None, 'Standard'), nav_link('Reference'), nav_link('Rendering', *own['Rendering'])], {'Standard', 'Reference'}),
              ('tools', [nav_link('Tools', 'web.nav.overview', None, 'Tools'), nav_link('Download')], {'Tools', 'Download'})]
    nav = ''.join(f'<details class="nav-group{" active" if active in members else ""}"><summary {K("web.nav." + name)}>{T("web.nav." + name)}</summary><div class="nav-menu">{"".join(links)}</div></details>' for name, links, members in groups)
    # The status report has its own place in the menu, on every page, after Explore and Learn (owner, 2027-01-01).
    own_place = f'<a class="nav-direct{" active" if active == "Status" else ""}" href="{prefix}status/index.html"' + (' aria-current="page"' if path == 'status/index.html' else '') + f' {K("web.nav.status")}>{T("web.nav.status")}</a>'
    nav = nav.replace('</details>', '</details>\0', 2).split('\0')
    nav = nav[0] + nav[1] + own_place + nav[2]
    body = body.replace('{{PROFILE_COUNT}}', PROFILE_COUNT).replace('{{GALLERY_PROFILE_COVERAGE}}', GALLERY_PROFILE_COVERAGE)
    if path in TRANSLATED:
        body = mark_translatable(body)
    text = f'''<!doctype html>
<html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><meta name="description" content="SBN is free, open-source diagramming with an open notation and GPLv2-or-later tools, sponsored by ScratchBird Software Inc. Explore the language, viewer, designer and verifier."><title>{esc(title)} · SBN</title><link rel="icon" href="{prefix}assets/brand/favicon.svg" type="image/svg+xml"><link rel="preload" href="{prefix}assets/fonts/Inter-Variable.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="{prefix}assets/site.css"><script>try{{const ok=['light','dark','midnight','warm','forest','graphite','contrast-light','contrast-dark'],m=s=>!!matchMedia(s).matches;let n=JSON.parse(localStorage.getItem('sbn.interface.v1')||'null')?.name,q=new URLSearchParams(location.search).get('theme');if(ok.includes(q))n=q;if(!ok.includes(n))n=m('(prefers-contrast: more)')||m('(forced-colors: active)')?(m('(prefers-color-scheme: dark)')?'contrast-dark':'contrast-light'):m('(prefers-color-scheme: dark)')?'dark':'light';document.documentElement.dataset.theme=n;}}catch{{}}</script></head>
<body data-site-root="{prefix}" data-layout="{layout_of(path)}"><a class="skip-link" href="#main" {K("web.skip")}>{T("web.skip")}</a><header class="site-header"><div class="bar"><a class="wordmark" href="{prefix}index.html">{LOGO}<span class="name">ScratchBird Notation<small {K("web.tagline")}>{T("web.tagline")}</small></span></a><nav class="site-nav" id="site-nav" aria-label="{T("web.nav.label")}" {K("web.nav.label", "aria-label")}>{nav}</nav><div class="header-controls"><form class="site-search" role="search" action="{prefix}gallery/index.html" method="get"><label><span class="sr-only" {K("web.search.label")}>{T("web.search.label")}</span><input type="search" name="q" placeholder="{T("web.search.placeholder")}" {K("web.search.placeholder", "placeholder")} aria-label="{T("web.search.label")}" {K("web.search.label", "aria-label")} autocomplete="off"></label></form><label class="site-language" hidden><span class="sr-only" {K("web.language.label")}>{T("web.language.label")}</span><select data-site-language aria-label="{T("web.language.label")}" {K("web.language.label", "aria-label")}></select></label><label class="site-theme"><span class="sr-only" {K("web.theme.label")}>{T("web.theme.label")}</span><select data-site-theme aria-label="{T("web.theme.label")}" {K("web.theme.label", "aria-label")}>{theme_options}</select></label><button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" {K("web.menu")}>{T("web.menu")}</button></div></div><div class="project-bar"><p {K("web.project.bar", "slots")}>{project_bar}</p><a class="cta primary header-cta" href="{prefix}tools/index.html?mode=design" {K("web.header.designer")}>{T("web.header.designer")}</a></div></header>
{body if hero else '<main id="main">' + body + '</main>'}
<footer class="site-footer"><div class="inner"><div class="footer-brand"><a href="{SPONSOR}" aria-label="ScratchBird Software Inc."><img data-brand="scratchbird" src="{prefix}assets/brand/scratchbird-dark.svg" alt="ScratchBird"></a><p><span {K("web.footer.copyright")}>{T("web.footer.copyright")}</span><br><a href="{prefix}license/index.html" rel="license" {K("web.footer.licence")}>{T("web.footer.licence")}</a></p></div><span class="spacer"></span><ul class="footer-links"><li><a href="{prefix}guide/quick-start.html" {K("web.footer.start")}>{T("web.footer.start")}</a></li><li><a href="{PUBLIC_PROJECT}" {K("web.footer.project")}>{T("web.footer.project")}</a></li><li><a href="{prefix}projects/index.html" {K("web.footer.projects")}>{T("web.footer.projects")}</a></li><li><a href="{prefix}faq/index.html" {K("web.footer.faq")}>{T("web.footer.faq")}</a></li><li><a href="{prefix}contact/index.html" {K("web.footer.contact")}>{T("web.footer.contact")}</a></li><li><a href="{prefix}license/index.html" {K("web.footer.sponsorship")}>{T("web.footer.sponsorship")}</a></li></ul><nav class="suite-links" aria-label="{T("web.suite.label")}" {K("web.suite.label", "aria-label")}><a href="https://scratchbird.ca">ScratchBird Software Inc.</a><a href="https://scratchbird.ca/weaver" {K("web.suite.weaver")}>{T("web.suite.weaver")}</a><a href="https://scratchbird.ca/bird">ScratchBird CDE</a><a href="https://scratchbird.ca/robin">SBStudio</a></nav><p class="project-note" {K("web.footer.note")}>{T("web.footer.note")}</p></div></footer>
<script src="{prefix}assets/sbn-languages.js"></script><script src="{prefix}assets/site.js"></script>{''.join('<script src="' + prefix + script + '"></script>' for script in scripts)}
</body></html>
'''
    target.write_text(text, encoding='utf-8')


def heading(title, intro, eyebrow=''):
    return (f'<p class="eyebrow">{esc(eyebrow)}</p>' if eyebrow else '') + f'<h1 class="page-title">{title}</h1><p class="lede">{intro}</p>'


def card(href, title, description, detail=''):
    return f'<a class="card" href="{href}"><h3>{title}</h3><p>{description}</p>' + (f'<small>{detail}</small>' if detail else '') + '</a>'


def tool(entry, view, mode, prefix='../'):
    return prefix + 'tools/index.html?' + esc(urlencode({'example': entry, 'view': view, 'mode': mode}))


def actions(entry, view, prefix='../'):
    return '<div class="cta-row">' + ''.join(f'<a class="cta light" href="{tool(entry, view, mode, prefix)}">{label}</a>' for mode, label in [('view', 'Open viewer'), ('design', 'Open designer'), ('verify', 'Run verifier')]) + f'<a class="cta light" href="{prefix}{esc(entry)}" download>Download SBN</a></div>'


# ---------------------------------------------------------------------------------------------------------------------------
# Website review trial, part B (field guide, reference, developer docs, standard). Helpers shared by those pages. Their styles
# are one marked block at the end of website/assets/site.css (selectors start pg-), their scripts are assets/sbn-highlight.js
# and assets/sbn-docs.js.
# ---------------------------------------------------------------------------------------------------------------------------
from html import unescape
FIGURES = json.loads((CONTENT / 'doc-figures.json').read_text())
PAGE_SCRIPTS = ('assets/sbn-highlight.js', 'assets/sbn-docs.js')


def sbn_code(value):
    """A block of SBN source; assets/sbn-highlight.js colours it."""
    return '<pre class="pg-sbn"><code class="language-sbn">' + esc(value.strip()) + '</code></pre>'


def example(name, prefix='../'):
    """An SBN source and the picture the real viewer draws from exactly that source, side by side (tooling/website/render-doc-figures.mjs)."""
    figure = FIGURES[name]
    assert (SITE / 'docs/figures' / (name + '.svg')).exists(), 'run render-doc-figures.mjs: no picture for ' + name
    return ('<div class="pg-example"><div class="pg-example-src"><p class="pg-label">SBN source</p>' + sbn_code(figure['source']) + '</div>'
            '<figure class="pg-example-out"><p class="pg-label">What it draws</p><div class="pg-sheet"><img src="' + prefix + 'docs/figures/' + name + '.svg" alt="' + esc(figure['alt']) + '" loading="lazy"></div></figure></div>')


def with_ids(html, informative=()):
    """Give every second-level heading an id (keeping one it has) and return the html with the list of (id, heading html).
    A heading whose text matches one of the `informative` patterns gets an Informative label."""
    found, used = [], set(re.findall(r'<h2 id="([^"]+)"', html))

    def put(match):
        attributes, inner = match.group(1), match.group(2)
        text = unescape(re.sub(r'<[^>]+>', '', inner))
        existing = re.search(r'id="([^"]+)"', attributes)
        if existing:
            ident = existing.group(1)
        else:
            ident = base = slug(text) or 'section'
            number = 2
            while ident in used:
                ident, number = f'{base}-{number}', number + 1
            used.add(ident)
            attributes += f' id="{ident}"'
        found.append((ident, inner))
        label = ' <span class="pg-kind">Informative</span>' if any(re.search(pattern, text, re.I) for pattern in informative) else ''
        return f'<h2{attributes}>{inner}{label}</h2>'
    return re.sub(r'<h2([^>]*)>(.*?)</h2>', put, html, flags=re.S), found


def toc_nav(items, label='On this page', extra=''):
    return ('<nav class="pg-toc" aria-label="' + label + '"><p class="pg-toc-title">' + label + '</p><ul>' +
            ''.join(f'<li><a href="#{ident}">{re.sub(r"<[^>]+>", "", inner)}</a></li>' for ident, inner in items) + '</ul>' + extra + '</nav>')


def relative_link(path, target):
    """The link from the page at `path` to the site file `target`."""
    return '../' * (len(Path(path).parts) - 1) + target


profiles = read('profile-contracts')
# Counts shown on the site come from the codex and gallery catalogue so they cannot drift.
PROFILE_COUNT = str(len(profiles))
assert len(profiles) > 200, 'translated texts say "more than 200" kinds of diagram; an exact count there would make every translation stale with each new type'
_gallery_profiles = len(json.loads((SITE / 'gallery/catalogue.json').read_text())['profiles'])
GALLERY_PROFILE_COVERAGE = ('all ' + PROFILE_COUNT) if _gallery_profiles == len(profiles) else f'{_gallery_profiles} of the {PROFILE_COUNT}'
roles = read('role-contracts')
properties = read('property-codex')
lessons = json.loads((CONTENT / 'lessons.json').read_text())
# A role is drawn by a profile when it is in a guided palette. Carrier profiles (charts, panels) take their
# palette roles only as data sources, and context roles are only linked in; those are listed separately.
role_usage = defaultdict(list)
role_context = defaultdict(list)
for profile, spec in profiles.items():
    carrier = spec.get('palette_interpretation','').startswith('Source/input carrier')
    for role in sorted(set(spec.get('primary_palette', []))):
        (role_context if carrier else role_usage)[role].append(profile)
    for role in sorted(set(spec.get('context_roles', [])) - set(spec.get('primary_palette', []))):
        role_context[role].append(profile)
    for role in spec.get('relation_roles', []):
        role_usage['relation::' + role].append(profile)

# The homepage follows the original site's brand and information architecture.
# Numbers the home and features pages quote, read from the files they describe so they cannot go stale.
CONFORMANCE_CASES = json.loads((ROOT / 'standard/conformance/cases.json').read_text())['count']


HOME_LIVE_ENTRY = 'examples/basics/150-kanban-board.sbnd'
HOME_LIVE_VIEW = 'board'


def _live_text(key, tag='span', params=None):
    """A string the home page's script reads when it needs it (never shown as it is): the language pack translates it like any other."""
    return f'<{tag} {K(key)} data-home-say="{key}">{T(key)}</{tag}>'


def _kanban_sheet():
    """The home page's picture: real lines of the kanban example, the real night drawing, and four numbered pins tied to them.
    A pin sits at a point of the drawing (x, y in its 980 by 497 viewBox) as a percentage, so no script is needed.
    Each shown line of the file carries its true line number (data-line); with script a line becomes a text box, and the whole real
    file (assets/home-live-file.js, written here) is drawn again by the real viewer with the visitor's lines put back in."""
    full = (SITE / HOME_LIVE_ENTRY).read_text()
    source = full.split('\n')
    want = [(None, 'view "board" as "kanban.board@1"'), (1, 'element "To do" as container'), (2, 'element "Update the returns policy page"'),
            ('gap', None), (0, 'element "In progress" as container'), (0, 'with'), (0, 'metadata'), (0, 'x_kanban'), (3, 'wip 3'),
            ('gap', None), (0, 'element "Refund backlog"'), (0, 'with'), (0, 'metadata'), (0, 'x_kanban'), ('gap', None), (4, 'blocked true')]
    out, cursor = [], 0
    for mark, text in want:
        if mark == 'gap':
            out.append('<span class="ln gap">' + esc(' ' * (len(source[cursor - 1]) - len(source[cursor - 1].lstrip())) + '…') + '</span>')
            continue
        index = next(i for i in range(cursor, len(source)) if source[i].strip() == text)
        cursor = index + 1
        line = esc(source[index])
        out.append(f'<span class="ln hot" data-line="{index + 1}"><b class="pin" aria-hidden="true">{mark}</b>{line}</span>' if mark else f'<span class="ln" data-line="{index + 1}">{line}</span>')
    # the kanban.board@1 picture: where each numbered line is drawn (column header, first card, limit chip, blocked card)
    pins = [(1, 130, 64), (2, 22, 152), (3, 476, 89), (4, 258, 228)]
    marks = ''.join(f'<b class="pin" aria-hidden="true" style="left:{x / 980 * 100:.2f}%;top:{y / 497 * 100:.2f}%">{n}</b>' for n, x, y in pins)
    (SITE / 'assets/home-live-file.js').write_text('/* Generated by tooling/website/build-content.py: the whole real file behind the home page picture, loaded only when a visitor starts to edit. */\nwindow.SBN_HOME_LIVE_FILE=' + json.dumps({'entry': HOME_LIVE_ENTRY, 'view': HOME_LIVE_VIEW, 'text': full}, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + ';\n', encoding='utf-8')
    strings = ''.join(_live_text('web.home.live.' + name) for name in ['line', 'loading', 'drawing', 'drawn', 'restored', 'pins', 'problem', 'problem.hidden', 'kept', 'failed', 'draw'])
    return ('<div class="sheet" data-home-live><div class="sheet-cols"><div class="sheet-edit"><pre class="sheet-source" ' + K('web.home.sheet.label', 'aria-label') + ' aria-label="' + T('web.home.sheet.label') + '"><code>' + ''.join(out) + '</code></pre>'
            f'<div class="live-tools" data-pending><p class="live-try" {K("web.home.live.try")}>{T("web.home.live.try")}</p><button type="button" class="cta live-reset" {K("web.home.live.reset")} data-sbn-i18n-aria-label="web.home.live.reset.label" aria-label="{T("web.home.live.reset.label")}">{T("web.home.live.reset")}</button></div>'
            f'<div hidden data-home-strings>{strings}</div></div>'
            '<figure class="pinned" style="margin:0"><img src="gallery/profiles/kanban-board-1--night.svg" width="980" height="497" ' + K('web.home.sheet.alt', 'alt') + ' alt="' + T('web.home.sheet.alt') + '">' + marks + '</figure></div>'
            '<div class="live-problem" hidden><p class="live-problem-lead"></p><pre class="live-problem-text"><code></code></pre><p class="live-problem-kept"></p></div>'
            '<div class="sheet-foot"><p class="live-status" role="status" aria-live="polite"></p></div>'
            '<span class="sheet-label">kanban.board@1 / support team board</span></div>')


_home_audiences = json.loads((SITE / 'gallery/catalogue.json').read_text()).get('audiences', [])
_home_catalogue = json.loads((SITE / 'gallery/catalogue.json').read_text())
_chips = ''.join(f'<a href="gallery/index.html#audience-{g["id"]}" data-sbn-i18n-html="gallery.audience.{g["id"]}.title">{esc(g["title"])}</a>' for g in _home_audiences)
_RATIOS = {}


def W(key, tag='span', cls='', params=None, attributes=''):
    """Text from the website catalogue, tagged so the language pack can replace it. params fill {name} slots (the page's own numbers)."""
    text = WEB[key]
    for name, value in (params or {}).items():
        text = text.replace('{' + name + '}', str(value))
    holder = f' data-sbn-params="{esc(json.dumps(params))}"' if params else ''
    return f'<{tag}{" class=" + chr(34) + cls + chr(34) if cls else ""} {K(key)}{holder}{attributes}>{esc(text)}</{tag}>'


def _view_ratio(svg):
    if not _RATIOS:
        for item in _home_catalogue['profiles']:
            box = re.search(r'viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"', (SITE / item['svg']).read_text(encoding='utf-8')[:600])
            _RATIOS[item['svg']] = round(float(box.group(1)) / float(box.group(2)), 3)
    return _RATIOS[svg]


def _real_lines(source, want):
    """Quote lines of a real file in order, with their true indentation. A want is a line's text (the next line with that text
    after the previous one) or None for a gap. Building fails if a quoted line is not in the file, so the page cannot go stale."""
    out, cursor = [], 0
    for text in want:
        if text is None:
            out.append((None, ' ' * (len(source[cursor - 1]) - len(source[cursor - 1].lstrip())) + '…'))
            continue
        index = next((k for k in range(cursor, len(source)) if source[k].strip() == text), None)
        if index is None:
            raise SystemExit('Home page quotes a line that is not in the file: ' + text)
        cursor = index + 1
        out.append((index + 1, source[index]))
    return out


def _tile(profile_id, prefix=''):
    item = next(x for x in _home_catalogue['profiles'] if x['id'] == profile_id)
    return (f'<figure class="gallery-card" data-ratio="{_view_ratio(item["svg"])}"><a class="gallery-image" href="{prefix}gallery/index.html#profile-{slug(item["id"])}"><img src="{prefix}{item["svg"]}" alt="{esc(item["name"])}: {esc(item["summary"])}" loading="lazy" style="aspect-ratio:{_view_ratio(item["svg"])}"></a>'
            f'<figcaption><h3 data-sbn-i18n-html="gallery.{item["id"]}.name">{esc(item["name"])}</h3></figcaption></figure>')


# Every view of the shared purchasing file has a short label, worded from the view's own title and kept in the language source as
# web.home.views.name.<id> (so each language has its own). Building fails if the file gains, loses or renames a view without that list
# being changed, and the home page test checks every button against the file.
VIEW_IDS = ['flowchart', 'responsibility_graph', 'raci', 'crud', 'dfd_gane', 'dfd_yourdon', 'structure', 'usecases', 'requirements', 'erd', 'chen', 'chart_bar',
            'chart_line', 'chart_area', 'chart_pie', 'chart_donut', 'scatter', 'time_series', 'record_table', 'decision_table', 'gantt', 'schedule_table',
            'swot', 'sipoc', 'journey', 'matrix_general', 'shape_atlas']
HOME_MODEL_FIRST_VIEW = 'raci'
# The 27 views grouped by what they look at (website review, 2026-12-29). Every view is in exactly one group, in this order; building fails otherwise.
VIEW_GROUPS = [('process', ['flowchart', 'dfd_gane', 'dfd_yourdon', 'sipoc', 'journey', 'decision_table']),
               ('responsibility', ['responsibility_graph', 'raci', 'crud']),
               ('data', ['erd', 'chen', 'record_table']),
               ('architecture', ['structure', 'usecases', 'requirements', 'shape_atlas']),
               ('analytics', ['chart_bar', 'chart_line', 'chart_area', 'chart_pie', 'chart_donut', 'scatter', 'time_series']),
               ('planning', ['gantt', 'schedule_table', 'swot', 'matrix_general'])]


def _model_views(source):
    """Every view the shared file declares, in file order: its id, profile, the line that declares it and its own title."""
    found = []
    for number, line in enumerate(source, 1):
        declared = re.match(r'view "([^"]+)" as "([^"]+)"$', line)
        if declared:
            found.append({'id': declared.group(1), 'profile': declared.group(2), 'line': number, 'declaration': line, 'title': None})
        elif found and found[-1]['title'] is None and re.match(r'        title "', line):
            found[-1]['title'] = re.match(r'        title "([^"]*)"$', line).group(1)
    return found


def _one_model():
    """One file, one model, many pictures: the purchasing example declares its facts once and draws them in many views.
    Without script the page shows three of the pictures. With script a row of tabs shows any one of the file's views; the pictures are
    the gallery's own, drawn from this file by the build (gallery/views/), so no viewer code is needed to switch."""
    path = SITE / 'examples/projections/views.sbnd'
    source = path.read_text().split('\n')
    found = _model_views(source)
    views = len(found)
    assert views == sum(1 for line in source if line.startswith('view "')), 'a view declaration was not read'
    assert [v['id'] for v in found] == VIEW_IDS, 'VIEW_IDS no longer matches the views of ' + str(path)
    assert all(v['title'] for v in found), 'every view of the shared file needs a title'
    lines = _real_lines(source, ['title "Issue purchase order"', None, 'view "raci" as "matrix.raci@1"', None, 'view "dfd_gane" as "dfd.gane_sarson@1"', None, 'view "structure" as "uml.structure@1"'])
    code_lines = ''.join(f'<span class="ln">{esc(text)}</span>' for _, text in lines)
    shown = ['matrix.raci@1', 'dfd.gane_sarson@1', 'uml.structure@1']
    for entry, view in (('uml.structure@1', 'structure'), ('matrix.raci@1', 'raci'), ('dfd.gane_sarson@1', 'dfd_gane')):
        item = next(x for x in _home_catalogue['profiles'] if x['id'] == entry)
        assert item['entry'] == 'examples/projections/views.sbnd' and item['view'] == view, entry + ' is not drawn from the shared file'
    tiles = ''.join(_tile(x) for x in shown)
    base = 'examples-projections-views.sbn--'
    assert sorted(i for _, ids in VIEW_GROUPS for i in ids) == sorted(VIEW_IDS), 'VIEW_GROUPS must hold every view exactly once'
    by_id = {v['id']: v for v in found}
    ordered = [(group, [by_id[i] for i in ids]) for group, ids in VIEW_GROUPS]
    tabs, first = [], by_id[HOME_MODEL_FIRST_VIEW]
    for group, members in ordered:
      tabs.append(f'<div class="view-group" role="presentation"><span class="view-group-name" aria-hidden="true" {K("web.home.views.group." + group)}>{T("web.home.views.group." + group)}</span>')
      for view in members:
          picture = f'gallery/views/{base}{view["id"]}.svg'
          assert (SITE / picture).exists(), 'the build did not draw ' + picture
          selected = view is first
          tabs.append(f'<button type="button" role="tab" aria-selected="{"true" if selected else "false"}" tabindex="{0 if selected else -1}" data-view="{view["id"]}" data-profile="{esc(view["profile"])}" data-title="{esc(view["title"])}" {K("web.home.views.name." + view["id"])}>{T("web.home.views.name." + view["id"])}</button>')
      tabs.append('</div>')
    switcher = (f'<div class="view-switcher" data-home-views hidden><div class="view-tabs" role="tablist" data-picture="gallery/views/{base}{{id}}.svg" {K("web.home.views.label", "aria-label")} aria-label="{T("web.home.views.label")}" aria-describedby="view-keys">{"".join(tabs)}</div>'
                f'<p class="view-keys" id="view-keys" {K("web.home.views.keys")}>{T("web.home.views.keys")}</p>'
                f'<div class="view-panel" id="view-panel" role="tabpanel" aria-labelledby="view-tab-{first["id"]}" tabindex="0"><div class="view-frame"><img class="on" src="gallery/views/{base}{first["id"]}.svg" alt="{esc(first["title"])}, {esc(first["profile"])}"><img alt="" aria-hidden="true"></div>'
                f'<p class="view-caption" data-count="{views}"></p><pre class="view-line" {K("web.home.views.line", "aria-label")} aria-label="{T("web.home.views.line")}"><code>{esc(first["declaration"])}</code></pre>'
                f'<p class="view-status" role="status" aria-live="polite"></p></div>'
                f'<div hidden data-home-strings>{_live_text("web.home.views.caption")}{_live_text("web.home.views.failed")}</div></div>')
    return (f'<section class="model">{W("web.home.model.title", "h2")}<p class="measure">{W("web.home.model.text", "span", params={"count": views}, attributes=" data-home-static")}'
            f'<span {K("web.home.views.text")} data-sbn-params="{esc(json.dumps({"count": views}))}" data-home-live-only hidden>{esc(WEB["web.home.views.text"].replace("{count}", str(views)))}</span></p>'
            f'<div class="model-cols"><pre class="model-source" {K("web.home.model.label", "aria-label")} aria-label="{T("web.home.model.label")}"><code>{code_lines}</code></pre>'
            f'<div class="model-pictures" data-home-static>{tiles}</div>{switcher}</div></section>')


_RANGE = ['canvas.bmc@1', 'org.tree@1', 'c4.context@1', 'fishbone.basic@1', 'chen.basic@1', 'chart.basic@1', 'timeline.basic@1', 'sysml.bdd@2']


def _range_strip():
    tiles = ''.join(_tile(x) for x in _RANGE)
    return f'<section class="range">{W("web.home.range.title", "h2")}<p class="measure">{W("web.home.range.text")}</p><div class="gallery-grid" data-fit>{tiles}</div><p>{W("web.home.range.all", "a", attributes=" href=" + chr(34) + "gallery/index.html" + chr(34))}</p></section>'


def _verifier_box():
    found = json.loads((CONTENT / 'home-diagnostic.json').read_text())
    broken = (CONTENT / 'home-broken.sbnd').read_text().split('\n')
    for entry in found['lines']:
        assert broken[entry['number'] - 1] == entry['content'], 'home-diagnostic.json is out of date: run build-home-diagnostic.mjs'
    code_lines = ''.join(f'<span class="ln{" hit" if entry["number"] == found["line"] else ""}"><i>{entry["number"]}</i>{esc(entry["content"])}</span>' for entry in found['lines'])
    say = found['cli']
    return (f'<pre class="verify-source" {K("web.home.verifier.label", "aria-label")} aria-label="{T("web.home.verifier.label")}"><code>{code_lines}</code></pre>'
            f'<pre class="verify-output"><code>{esc(say)}</code></pre><p>{W("web.home.verifier.explain", "span", params={"line": found["line"]})}</p>')


def _tools_strip():
    icons = {'viewer': '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>', 'designer': '<path d="m15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 15v5ZM4 20h16"/>', 'verifier': '<path d="m12 2 8 3v6c0 5-8 11-8 11S4 16 4 11V5l8-3Z"/><path d="m8 11 3 3 5-6"/>'}

    def head(name):
        return f'<span class="utility-icon" aria-hidden="true"><svg viewBox="0 0 24 24">{icons[name]}</svg></span>{W("web.home." + name + ".title", "h3")}<p>{W("web.home." + name + ".text")}</p>'
    designer = _tile('kanban.board@1')
    viewer = _tile('org.tree@1')
    return (f'<section class="tools">{W("web.home.tools.title", "h2")}<p class="measure">{W("web.home.tools.text")}</p><div class="tool-cols">'
            f'<article class="utility-card">{head("designer")}<div class="gallery-grid">{designer}</div><a class="cta" href="tools/index.html?mode=design" {K("web.header.designer")}>{T("web.header.designer")}</a></article>'
            f'<article class="utility-card">{head("viewer")}<div class="gallery-grid">{viewer}</div><a class="cta" href="tools/index.html?mode=view" {K("web.home.open.viewer")}>{T("web.home.open.viewer")}</a></article>'
            f'<article class="utility-card">{head("verifier")}{_verifier_box()}<a class="cta" href="tools/index.html?mode=verify" {K("web.home.open.verifier")}>{T("web.home.open.verifier")}</a></article></div>'
            f'<p><a href="download/index.html" {K("web.home.download")}>{T("web.home.download")}</a></p></section>')


def _open_block():
    """What is open and under which licence, in three parts. The facts are those of NOTICE.md and standard/LICENSE."""
    def part(name, anchor):
        return f'<div>{W("web.home.open." + name + ".title", "h3")}<p>{W("web.home.open." + name + ".text")}</p></div>'
    return (f'<section class="open-block" id="open">{W("web.home.open.title", "h2")}<div class="open-cols">{part("notation", "notation")}{part("tools", "tools")}{part("own", "own")}</div>'
            f'<p><a href="license/index.html" {K("web.home.open.more")}>{T("web.home.open.more")}</a></p></section>')


import status_page


STATUS_NOTE = '<p>What works today, and what is still planned, is in the <a href="../status/index.html">status report</a>.</p>'


def _how_far():
    """The home page's look at the status report. The figures are read from the report, never written here."""
    release, now = status_page.glance()
    words = {'specified': 'Defined in writing', 'implemented': 'Built', 'tested': 'Built and tested', 'accepted': 'Accepted by the owner', 'ready': 'Release gates passed'}
    return ('<section class="how-far" id="how-far"><h2>How far is it?</h2><p>A program reads the plan, the code and the test results, and writes a report from them: what works, what is partly there, what is planned and what we know is wrong. The report is the only place these figures come from, so the pages of this site cannot disagree.</p>'
            f'<p data-sbn-params="{esc(json.dumps({"release": release}))}">This is where release {release} stands:</p><dl>' + ''.join(f'<div><dt>{words[k]}</dt><dd>{now[k]}%</dd></div>' for k in words) + '</dl>'
            '<p>Passing tests never count as acceptance. Only a review by the owner raises that figure, and a release has to pass every one of its gates.</p>'
            f'<p><a href="status/index.html">Read the status report</a></p></section>')


review_site_a.setup(globals())
page('index.html', 'Diagrams from plain text', f"""
<main id="main"><div class="home-intro"><h1>Describe once.<br>Visualize in many ways.</h1><p class="lede">An open visual modelling standard for business, engineering, software and data. Describe information once, validate its meaning and generate multiple diagrams, charts and documents from the same model.</p><p>Write what is in your diagram in a few plain lines. SBN draws it, checks it and keeps it readable, and one description can become many diagrams. It is free and open source.</p><div class="cta-row"><a class="cta primary" href="tools/index.html?mode=design" {K("web.header.designer")}>{T("web.header.designer")}</a><a class="cta" href="gallery/index.html" {K("web.home.browse")}>{T("web.home.browse")}</a><a class="cta" href="status/index.html" {K("web.home.status")}>{T("web.home.status")}</a></div></div>
{_kanban_sheet()}
{_one_model()}
<div class="pick"><h2>What do you want to draw?</h2><div class="chips">{_chips}</div></div>
{_range_strip()}
<section class="home-look-lab">{review_site_a.look_lab(compact=True, root=True)}</section>
{_tools_strip()}
<div class="facts"><div><h2>More than 200 kinds of diagram</h2><p>Boards, org charts, data models, charts, process maps and more.</p></div><div><h2>Runs in your browser</h2><p>Nothing to install. Your file stays on your computer.</p></div><div><h2>An open format</h2><p>The format is documented, so other programs can read and draw it too.</p></div></div>
{_how_far()}
{_open_block()}
<section class="live-panel"><h2>Live render, generated in your browser</h2><p class="sub">This embedded view runs the viewer. Open the tools to select another view, inspect the source, edit a copy or check diagnostics.</p><iframe class="live-embed" src="tools/index.html?embed=1&amp;mode=view" title="Live SBN viewer" loading="lazy"></iframe><p><a href="tools/index.html?mode=view">Open the full viewer</a></p></section>
<section><h2>From the first sketch to the reference contract</h2><div class="grid">""" +
card('gallery/index.html', 'The complete gallery', 'Diagram types grouped by who they are for, each with a real example you can open.', 'Preview, source, edit and verify') +
card('features/paper.html', 'Paper, shadows and stationery', 'Compare paper silhouettes, coloured notes and pads, push-pins, paper clips, binder clips and tape.', 'Configurable vector appearances') +
card('features/appearance.html', 'Appearance standards and presets', 'Movable forms for textures, local fonts and colour; reusable user and company presets.', 'Light, dark, midnight and warm') +
card('guide/index.html', 'Field guide', 'Understand what each diagram communicates, when to use it and how to review its actual source.', 'Lessons on diagrams and processes') +
card('reference/index.html', 'Element and relation reference', 'Look up permitted roles, connection endpoints, properties and profile-specific defaults.', 'Made from the rules of the standard') +
card('tools/index.html?mode=design', 'Visual designer', 'Build on the viewer with editing, data and field controls, profile selection and source changes.', 'One person, in the browser') +
card('docs/index.html', 'Embed the utilities', 'Use the shared runtime with a read-only viewer, a designer or an independent verifier.', 'Modular JavaScript APIs') +
card('standard/rendering/index.html', 'Draw the same everywhere', 'The rendering specification says, step by step, how each diagram is drawn, so any program can draw the same picture.', 'Thousands of test cases to check against') +
card('adopt/index.html', 'Use SBN in your software', 'What you can add to your own program today, what is proposed, and how the standard changes.', 'For developers and other projects') +
card('guide/free-fonts-and-icons.html', 'Free icons and fonts', 'Where to find them, and how to use them in your diagrams.', 'Downloaded once, kept with your file') +
card('standard/index.html', 'Language and standard', 'Read the source rules, lifecycle model, defaults hierarchy and profile boundaries.', 'sbnd_v1.00') + """</div></section>
<section><h2>The ScratchBird suite of systems software</h2><p>SBN is the free, open-source diagramming project sponsored by <a href="https://scratchbird.ca">ScratchBird Software Inc.</a> The suite also includes Weaver, ScratchBird CDE and SBStudio, each with its own product and licensing terms.</p><div class="family-grid">""" + ''.join(f'<article class="family-card"><img class="family-mark" data-brand="{logo}" src="assets/brand/{logo}-dark.svg" alt="{name}"><h3><a href="{href}">{name}</a></h3><p>{desc}</p></article>' for logo, name, href, desc in [('sbn','SBN',PUBLIC_PROJECT,'The open notation (PostgreSQL License), plus a pre-release reference implementation: viewer, designer and verifier (GPLv2 or later).'), *SUITE]) + '</div></section></main>', active='Home', hero=True, scripts=('assets/home-live.js','assets/review-a.js','assets/live-draw.js', 'assets/learn-restyle.js', 'assets/lab-live.js'))

_features_old_body = ('''
<div class="grid">''' +
card('../guide/quick-start.html', 'Readable notation', 'Indentation gives the document structure. Write only the values you need to override.') +
card('../guide/language.html#views', 'Multiple views', 'Reuse the same definition in several views without duplicating its identity or facts.') +
card('../guide/language.html#drafts', 'Progressive design', 'Start with a name, draft body or incomplete data. Add structure as the design develops.') +
card('../guide/language.html#defaults', 'Scoped defaults', 'File settings, type-scoped CSS and fixed standard defaults keep simple diagrams short.') +
card('paper.html', 'Paper and stationery', 'Add editable notes, layered pads, shaped shadows and coloured attachments to your design.') +
card('appearance.html', 'Standard appearance dialogs', 'Use compact controls, local font resources, repeatable textures and user/company presets.') +
card('../guide/language.html#data', 'Separate data', 'Bind views to named datasets and receive coherent host-supplied data updates.') +
card('../reference/profiles.html', 'More than 200 bounded profiles', 'Native SBN plus UML, Chen, flowcharts, charts, matrices, timelines, maps and more.') +
card('../gallery/index.html', 'Three looks, same data', 'Every diagram type in the gallery can be shown standard, in night colours, and sketched or in forest green.') +
card('../guide/free-fonts-and-icons.html', 'Your own icons and fonts', 'Use free icons and fonts from other sites. SBN never goes online for them.') +
card('../standard/rendering/index.html', 'A drawing specification', 'Plain-language rules with thousands of test cases, so independent programs draw the same picture.') +
card('../tools/index.html', 'Tools in your language', f'The pages and the tools speak many languages and share your theme.') + '''</div>
<section><h2>Three standalone utilities</h2><div class="table-scroll"><table><thead><tr><th>Utility</th><th>Purpose</th><th>Try it</th></tr></thead><tbody><tr><td>Viewer</td><td>Read-only display, navigation, inspection and supported snapshot capture. It may receive supplied live updates.</td><td><a href="../tools/index.html?mode=view">Open viewer</a></td></tr><tr><td>Visual designer</td><td>Uses the viewer and adds editing, legal palettes, source changes, history and lifecycle actions.</td><td><a href="../tools/index.html?mode=design">Open designer</a></td></tr><tr><td>Verifier</td><td>Checks source, references, properties, profile rules and completeness for the requested scope.</td><td><a href="../tools/index.html?mode=verify">Open verifier</a></td></tr></tbody></table></div><p>The utilities work locally in the browser. Multi-user participation, meetings, media and coordinated server services belong to Weaver.</p></section><section><h2>Each method keeps its own rules</h2><p>A native SBN ERD is distinct from Chen or crow’s-foot notation. Selecting a profile sets the palette, connection rules and projection. A familiar symbol does not silently import another method’s assumptions.</p><p><a href="uml.html">Read the bounded UML support guide</a> · <a href="../reference/profiles.html">Browse every profile</a></p></section>''')
review_site_a.setup(globals())
review_site_a.features_page(_features_old_body)

page('features/uml.html', 'UML support', heading('UML, with explicit boundaries.', 'The complete edition provides the adopted structural, behavioral and interaction profiles. Each profile documents its own roles and rules.') + '<p>These are diagramming and bounded verification contracts. They do not imply full UML execution, all UML metamodel features or external certification.</p><div class="grid">' + ''.join(card('../reference/profiles/' + slug(key) + '.html', esc(key), esc(value.get('scope', ''))) for key, value in profiles.items() if key.startswith('uml.')) + '</div>', active='Features')

paper_entry = 'examples/appearance/paper.sbnd'
paper_body = heading('Paper, shadows and stationery.', 'Keep the diagram editable. Choose the paper, shape the shadow, and colour each attachment independently.', 'Appearance gallery')
paper_body += '<p>Open an example in the designer, select an item and choose <strong>Paper &amp; attachments</strong>. Paper appearance is independent of the item’s meaning and review status. Pins here are visual attachments; they do not cast votes or certify a design.</p>'
paper_body += actions(paper_entry, 'Board')
paper_body += '<section class="live-panel"><h2>A live design board</h2><iframe class="live-embed" title="Paper and stationery live viewer" src="' + tool(paper_entry, 'Board', 'view') + '&amp;embed=1" loading="lazy"></iframe></section>'
for view, title, description in [
    ('Shadows', 'Four shadow silhouettes', 'Offset, centre raised, lower corners raised and one corner raised. Shadow shape changes without changing the diagram outline.'),
    ('Papers', 'Notes and layered pads', 'Plain surfaces, sticky notes and layered note pads retain editable text, connections and source identity.'),
    ('Attachments', 'Pins, clips and tape', 'Push-pins, round pins, paper clips, binder clips and tape can be positioned, sized, rotated and recoloured.'),
    ('Colours', 'Independent colours', 'Set the paper background, each attachment’s colour and the shadow colour separately. Shading follows the selected colour.'),
]:
    paper_body += '<section><h2>' + title + '</h2><p>' + description + '</p><a href="' + tool(paper_entry, view, 'view') + '"><img style="width:100%;height:auto;border:1px solid #d7e0e9;border-radius:8px" loading="lazy" src="../gallery/paper/' + view.lower() + '.svg" alt="' + title + '"></a>' + actions(paper_entry, view) + '</section>'
paper_body += '<section><h2>Short notation, optional detail</h2>' + code('element Idea as note\n    with\n        paper note\n        shadow centre\n        background.color "#d7efc7"\n        decorations\n            item\n                kind push-pin\n                color "#c63f54"\nview Workshop as sbn@1\n    use Idea') + '<p>Omit colour, size, position or angle to use their defaults. Paper notes and pads default to pale yellow; explicit file colour overrides CSS, and CSS overrides the standard. Use <code>shadow none</code>, <code>paper plain</code>, or an empty decorations list to remove an effect. The same appearance can be saved as a scoped default and reused.</p><p>Shadow settings include colour, opacity, blur, lift, offset and spread. Attachment positions use <code>lt ct rt lm cm rm lb cb rb</code> for left/centre/right and top/middle/bottom. Numeric size and offsets use logical pixels; rotation uses degrees. SVG and PNG exports contain the same local vector effects.</p></section>'
review_site_a.setup(globals())
paper_body = review_site_a.insert_after_lede(paper_body, review_site_a.lab_section('paper'))
page('features/paper.html', 'Paper, shadows and stationery', paper_body, active='Features', scripts=('assets/review-a.js',))

appearance_entry = 'examples/appearance/standards.sbnd'
appearance_body = heading('One compact set of appearance tools.', 'Choose a texture, font or colour in compact, movable forms with sliders. Reuse appearance settings across workareas, views and elements.', 'Standards and presets')
appearance_body += actions(appearance_entry, 'Textures')
appearance_body += '<section><h2>Try the interface looks</h2><p>A host page chooses the tools’ look with the <code>theme</code> URL parameter. Diagram backgrounds and typography stay in the document and retain their own appearance when exported.</p><div class="cta-row">' + ''.join('<a class="cta light" href="' + tool(appearance_entry, 'Textures', 'design') + '&amp;theme=' + theme + '">' + theme.title() + ' designer</a>' for theme in ['light','dark','midnight','warm']) + '</div><p>Select a note, then choose <strong>Appearance &amp; presets</strong>. Use Background, Font or Presets; drag the form title to move it. Sliders and precise number fields stay in sync. Apply commits one undoable source edit. Cancel keeps the original. <strong>Interface</strong> and <strong>UI colours</strong> customise the tools separately.</p></section>'
appearance_body += '<section class="live-panel"><h2>Local textures and fonts</h2><iframe class="live-embed" title="Appearance standards live viewer" src="' + tool(appearance_entry,'Textures','view') + '&amp;embed=1" loading="lazy"></iframe></section>'
appearance_body += '<section><h2>Floating forms, complete controls</h2><div class="grid">' + card('../tools/index.html?mode=design&amp;example='+appearance_entry+'&amp;view=Textures','Backgrounds','Paper, linen, grid and dots; tint, scale, opacity and a repeatable seed. Workarea and element backgrounds have independent settings.') + card('../download/sbn-fonts.js','Local font suite','Inter, Source Serif 4, JetBrains Mono and Caveat. The optional page resource pack keeps fonts off the network.') + card('paper.html','Colour and stationery','A compact hex/RGB/alpha picker with swatches and Apply/Cancel, shared by appearance and paper settings.') + '</div></section>'
appearance_body += '<section><h2>User and company presets</h2><p>Save a user preset in this browser, export it as JSON, or import a company pack. Imported company entries are read-only in the library; copy one into a new user preset to customise it. Applying a preset writes the chosen settings into the selected source scope. The existing file &gt; CSS &gt; standard hierarchy stays unchanged.</p><p><a class="cta light" href="../examples/appearance/company-presets.json" download>Download example company presets</a></p><p>Central company publishing, identity, permissions and mandatory brand policy belong to Weaver services. These standalone utilities consume portable packs without requiring those services.</p></section>'
appearance_body += '<section><h2>Keep the resources with the page</h2><p>The standard font pack uses seven variable WOFF2 faces across four families. Keep <code>sbn-fonts.js</code> and its <code>fonts/</code> directory beside the downloaded viewer/designer HTML; obtain both from the modular ZIP. Only the family/style faces in use load. The core retains system fallbacks when the optional pack is absent. Custom WOFF2, WOFF, TTF and OTF files can be loaded locally and exported/imported as a font resource pack. SVG and PNG snapshots embed used local fonts and procedural textures.</p><p><a href="../download/sbn-fonts-LICENSES.txt">Font licences</a> · <a href="../download/sbn-fonts-manifest.json">Pinned font provenance</a></p></section>'
appearance_body += '<section><h2>Symbols, images and unboxed notes</h2><p>Use an SVG or image as the element itself. In the designer, select the item and choose <strong>Symbol &amp; label</strong>. Place its name at any of the eight outside positions, inside, or hide it. Connections attach to the image body independently of its caption. Text presentation provides transparent, unboxed annotations.</p>' + actions('examples/appearance/symbols.sbnd', 'LabelPositions') + actions('examples/appearance/symbols.sbnd', 'ImageSymbols') + '<p>The electrical symbol example uses terminal attachment points and hidden redundant captions. It illustrates symbol presentation; it does not perform circuit simulation.</p>' + actions('examples/basics/105-electrical-symbols.sbnd', 'sch') + '</section>'
appearance_body = review_site_a.insert_after_lede(appearance_body, review_site_a.look_lab() + review_site_a.lab_section('appearance'))
page('features/appearance.html','Appearance standards and presets',appearance_body,active='Features',scripts=('assets/review-a.js','assets/live-draw.js', 'assets/learn-restyle.js', 'assets/lab-live.js'))

_cat = json.loads((SITE / 'gallery/catalogue.json').read_text())
# The counts on the page come from the lists, so they cannot drift from what is shown.
gallery_counts = {'profiles': len(_cat['profiles']), 'sheets': len(_cat['sheets']), 'entries': len(_cat['corpus']), 'audiences': len(_cat.get('audiences', []))}
GALLERY_TEXT = {}
LOOK_NAMES = {'night': 'Night', 'sketch': 'Sketch', 'forest': 'Forest', 'standard': 'Standard'}
for _look, _name in LOOK_NAMES.items():
    GALLERY_TEXT[f'gallery.look.{_look}'] = _name
GALLERY_TEXT['gallery.looks-note'] = 'Same data, other looks: {night}, {third}'
for _group in _cat['audiences']:
    GALLERY_TEXT[f'gallery.audience.{_group["id"]}.title'] = _group['title']
    GALLERY_TEXT[f'gallery.audience.{_group["id"]}.blurb'] = _group['blurb']
for _item in _cat['profiles']:
    GALLERY_TEXT[f'gallery.{_item["id"]}.name'] = _item['name']
    GALLERY_TEXT[f'gallery.{_item["id"]}.summary'] = _item['summary']


GALLERY_TEXT['gallery.tree.title'] = 'Browse'
GALLERY_TEXT['gallery.tree.all'] = 'All diagram types'


def _gallery_tree_static():
    """The Browse tree without script: the groups as links to their sections."""
    return ''.join(f'<li><div class="row"><a href="#audience-{g["id"]}" data-sbn-i18n="gallery.audience.{g["id"]}.title">{esc(g["title"])}</a></div></li>' for g in _cat['audiences'])


def _write_gallery_ratios():
    """Width over height of every gallery picture (its viewBox), so the page can size each tile before the picture arrives and
    give wide diagrams wider tiles. Written next to the catalogue; the page works without it."""
    ratios = {}
    for item in _cat['profiles']:
        head = (SITE / item['svg']).read_text(encoding='utf-8')[:600]
        box = re.search(r'viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"', head)
        ratios[item['svg']] = round(float(box.group(1)) / float(box.group(2)), 3)
    (SITE / 'assets/gallery-ratios.js').write_text('/* Generated by tooling/website/build-content.py: width over height of each gallery picture. */\nwindow.SBN_GALLERY_RATIOS=' + json.dumps(ratios, separators=(',', ':'), sort_keys=True) + ';\n', encoding='utf-8')


_write_gallery_ratios()


def _gallery_static():
    """The same groups the script draws, as plain links and small pictures, for readers without JavaScript."""
    out = []
    for group in _cat['audiences']:
        out.append(f'<section class="audience-section"><h2 data-sbn-i18n="gallery.audience.{group["id"]}.title">{esc(group["title"])}</h2><p class="lede" data-sbn-i18n="gallery.audience.{group["id"]}.blurb">{esc(group["blurb"])}</p><div class="gallery-grid">')
        for item in [x for x in _cat['profiles'] if x['audience'] == group['id']]:
            base = item['svg'][:-4]
            third = item['third']
            out.append(f'<figure class="gallery-card"><a class="gallery-image" href="{tool(item["entry"], item["view"], "view", "../")}" aria-label="Open {esc(item["name"])} in the viewer"><img src="../{item["svg"]}" alt="{esc(item["name"])}" loading="lazy"></a><figcaption><h3 data-sbn-i18n="gallery.{item["id"]}.name">{esc(item["name"])}</h3><p class="description" data-sbn-i18n="gallery.{item["id"]}.summary">{esc(item["summary"])}</p><p class="looks-note" data-sbn-i18n-slots="gallery.looks-note">Same data, other looks: <a data-slot="night" data-sbn-i18n="gallery.look.night" href="../{base}--night.svg">Night</a>, <a data-slot="third" data-sbn-i18n="gallery.look.{third}" href="../{base}--{third}.svg">{third.capitalize()}</a></p><span class="profile-id">{esc(item["id"])}</span></figcaption></figure>')
        out.append('</div></section>')
    return ''.join(out)
page('gallery/index.html', 'Gallery', heading('Every diagram SBN can draw.', 'Find the diagrams made for people like you. Open any picture to look at it, change it or check it.', 'Gallery') + f"""
<div class="fact-row"><span class="pill"><strong id="profile-total">{gallery_counts['profiles']}</strong> diagram types</span><span class="pill"><strong id="audience-total">{gallery_counts['audiences']}</strong> groups</span><span class="pill"><strong id="sheet-total">{gallery_counts['sheets']}</strong> variation sheets</span><span class="pill"><strong id="corpus-total">{gallery_counts['entries']}</strong> example entries</span></div><p id="gallery-status" class="muted" role="status"></p>
<div class="gallery-layout"><aside class="gallery-tree" id="gallery-tree" aria-label="Browse by group"><h2 data-sbn-i18n="gallery.tree.title">Browse</h2><ul>{_gallery_tree_static()}</ul></aside><div class="gallery-main"><div class="tab-strip" aria-label="Gallery collection"><button type="button" data-gallery-tab="audience" aria-pressed="true">By audience</button><button type="button" data-gallery-tab="profiles" aria-pressed="false">All, A to Z</button><button type="button" data-gallery-tab="sheets" aria-pressed="false">Variation sheets</button><button type="button" data-gallery-tab="corpus" aria-pressed="false">Example library</button></div><div class="search-controls"><label class="grow" for="gallery-search">Search<input type="search" id="gallery-search" placeholder="A diagram, a word or a file name"></label><label for="gallery-family">Family<select id="gallery-family"><option value="">All families</option></select></label></div><p id="gallery-count" class="count" aria-live="polite"></p><div id="gallery-results">{_gallery_static()}</div></div></div>""", active='Gallery', scripts=('assets/catalogue.js', 'assets/gallery-ratios.js', 'assets/fit-grid.js', 'assets/gallery.js'))

page('guide/quick-start.html', 'Quick start', '<div class="pg-copy">' + heading('Create a diagram in a few lines.', 'Use spaces to indent, one declaration per line, and leave ordinary settings at their defaults.', 'Quick start') + '''
<section><h2>Start visually</h2><p>On the empty designer, choose <strong>New document…</strong> and name the workarea. Choose <strong>Create Standalone View</strong> for one view whose workarea follows its size, or <strong>Create WorkArea</strong> for a surface holding multiple views and documents. Workarea setup lists its views and dashboards: name each view and choose its diagram type, add dashboards that show chosen views in a grid, optionally add data sources in a grid whose first row holds the column names, pick the view to open first, and choose <strong>Create</strong>. For a standalone view, select a diagram-method preview and one of its diagram-type previews, enter a view name and choose <strong>Create view</strong>. Views follow their contents; a fixed TV-dashboard size is a view property (<code>surface.preset</code>). Use <strong>All diagram methods</strong> to go back, or search the types within a method. The view inherits the selected type’s defaults and opens the matching element palette, or data and projection controls for charts and tables. To replace an existing document, choose <strong>File → New diagram…</strong>. New confirms unsaved work, then clears the current source, workarea and undo history; download any work you want to keep first. Use <strong>Add element</strong> to open the palette, choose a type and click on the canvas. Double-click an element to rename it; <strong>Properties</strong> opens its inspector. <strong>File → Open a sample…</strong> provides starter diagrams. Cancelling creation leaves an empty document. Standalone mode is saved in the SBN source; it hides workarea navigation and the commands for adding another view. Adding a view also starts with layout selection. Changing the diagram type of an existing empty view preserves its layout. Dashboard sizes remain fixed as content changes; content scales to fit, and fonts, colours and backgrounds remain customisable.</p></section>
<section><h2>Adjust the diagram live</h2><p>Choose sample buttons for textures, fonts, paper, shadows and symbols. Sliders and exact values update the diagram immediately. <strong>Close</strong> keeps valid changes; <strong>Revert changes</strong> restores the settings session, and <strong>Undo</strong> reverses it after closing. Invalid values leave the last valid diagram visible. Font sizes in Appearance are shown in points.</p><p>The element palette previews the actual symbols for the selected diagram type and groups available items with tabs on the left. Close a drawer to free canvas space, reopen it from its tab, or use <strong>Float</strong> to move its controls over the page. Use <strong>Dock</strong> to return it. Drag the lower-right grip to resize a floating panel or form. Selected editable elements also show a lower-right resize grip; release to keep the new size, or press Escape during the drag to cancel.</p></section>
<section><h2>Place and arrange elements</h2><p>Drag an element type from the palette onto the view, or click the type then its position. New elements stay where placed until connected, then join the diagram’s automatic layout. Moving an already connected element fixes its position. Choose <strong>Reflow</strong> to release fixed positions and custom route waypoints in the active view and arrange it using its diagram type and relationships. Undo restores the previous layout.</p><p>The corner status dot is amber for Draft, blue for In progress, purple for In review, and green for Accepted. Hover over or keyboard-focus the dot for an explanation. Select the element and choose <strong>More → Status</strong> to change its status.</p></section>
<section><h2>Relation labels and legends</h2><p>Right-click a relation to toggle <strong>Label visible</strong>, <strong>Number instead of text</strong> and <strong>Include in legend</strong>. Each setting updates immediately and affects this appearance only. A hidden label can still appear in the legend. Undo restores each change; saving keeps these settings in the SBN source. Internal mind-map links stay unlabelled and out of the legend.</p></section>
<section><h2>1. Name the view and its entities</h2>''' + example('erd-basic') + '''<p><code>erd Sales</code> creates a native SBN ERD view. The two indented names create entities. The connection uses the profile’s default relationship. There is no requirement to invent fields or keys before the ideas are ready.</p><p><a class="cta light" href="../tools/index.html?mode=design">Open the designer and start a document</a></p></section>
<section><h2>2. Choose a connection type when you need one</h2>''' + example('erd-assoc') + '''<p><code>as</code> selects a relation role; the colon introduces its displayed label. The selected profile determines which relations and endpoint roles are legal.</p></section>
<section><h2>3. Add fields gradually</h2>''' + example('erd-fields') + '''<p>Dots separate cells. Two dots leave an empty cell, and missing trailing cells remain empty. Each physical line is one row; long cell text wraps on screen. A field’s name does not need a datatype until the design is ready for it.</p></section>
<section><h2>4. Try a different type of view</h2><div class="two-column"><div><h3>A mind map</h3>''' + example('mindmap') + '''</div><div><h3>A small chart</h3>''' + example('bar') + '''</div></div><p>Mind-map nesting creates branches because that recipe defines it. Ordinary indentation in other profiles does not invent relationships.</p></section>
<section><h2>5. Add only the settings you want to change</h2>''' + example('erd-look') + '''<p>File settings override eligible CSS presentation settings. CSS overrides the selected version’s standard defaults. Semantic facts and status are explicit data; they are not supplied by a theme.</p></section>
<section><h2>6. Review the source and the result</h2><ol><li>Open an example from the gallery in the viewer and inspect the source.</li><li>Open its designer, make a small change and apply it.</li><li>Check the diagnostics in the verifier. Draft content may be incomplete; review requires complete, passing content.</li><li>Download the edited source and a supported rendered snapshot.</li></ol><p><a href="language.html">Continue with the language reference</a> · <a href="index.html">Choose a field-guide lesson</a></p></section>
<section><h2>7. Add your own icons and fonts</h2><p>Free icons and fonts are easy to find. <a href="free-fonts-and-icons.html">Free icons and fonts</a> lists good places to look and shows how to use them.</p></section>''' + '</div>', active='Guide', scripts=PAGE_SCRIPTS)

page('guide/language.html', 'Language guide', heading('The SBN language', 'Short notation for a structured workarea, with optional settings when more detail is needed.', 'sbnd_v1.00') + '''
<div class="code-list"><a href="#structure">Structure</a><a href="#views">Views</a><a href="#tables">Tables</a><a href="#data">Data</a><a href="#notes">Notes</a><a href="#defaults">Defaults</a><a href="#drafts">Lifecycle</a><a href="#files">Files</a></div>
<section id="structure"><h2>Indentation, names and quotes</h2><p>SBN is UTF-8 text. Spaces indent nested blocks; four spaces are the recommended saved form. A physical line finishes an ordinary declaration, setting or table row. There are no required section brackets or semicolons.</p><p>Names are unique within their physical file. A colon gives an optional displayed title without changing that name. Values may be quoted when they contain punctuation or words used by a statement.</p>''' + code('erd Sales : Customer relationships\n    "Orders to review"\n    "Customer: retail"\n    connect "Customer: retail" to "Orders to review"') + '''<p>Use either quote delimiter and double that delimiter to include it literally. The other quote is ordinary content. Backslashes remain data in SBN quoting.</p>''' + code('"text \'quoted text\' more text"\n\'text "quoted text" more text\'\n"He said ""it\'s ready""."') + '''<p>A line beginning with <code>//</code> is a comment outside literal notes, drafts and table data. There are no inline comments. Markdown headings use <code>#</code>.</p></section>
<section id="views"><h2>Views, definitions and connections</h2><p>The explicit view form selects an exact profile. A definition at file level is reusable; <code>use</code> places an appearance without duplicating its identity.</p>''' + code('element Customer as entity\n\nerd Sales\n    use Customer\n    Order\n    connect Customer to Order as assoc named OrdersPlaced : places\n\nerd Support\n    use Customer\n\nview Process as flow.basic@1\n    element Start as flow.start\n    element Work as flow.process\n    element Finish as flow.end\n    connect Start to Work as flow.next\n    connect Work to Finish as flow.next') + '''<p>The selected profile governs legal element roles, connection roles and endpoint rules. The native <code>erd</code>, <code>mindmap</code> and <code>bar</code> recipes keep common cases short. <a href="../reference/profiles.html">Every profile remains available by its exact identifier.</a></p></section>
<section id="tables"><h2>Table rows and column settings</h2>''' + code('data CustomerFields\n    field:lt:45:12:3.type:ct:25.domain:lt.key:ct\n    Id.int..primary key\n    Name.varchar(25)\n    "A dotted.name"."Text with a . inside"\n\nerd Sales\n    Customer from CustomerFields') + '''<p>The first row of a data body declares its columns. A dot separates cells, consecutive dots skip cells, and omitted trailing cells remain empty. Quoted punctuation stays inside a cell. Extra cells beyond the header are diagnosed.</p><p>The optional column settings are <code>name:alignment:percentage:min-characters:max-lines</code>. Empty positions between colons omit settings. Alignment uses horizontal <code>r</code>, <code>l</code>, <code>c</code> or <code>f</code>, then vertical <code>t</code>, <code>m</code> or <code>b</code>. For example, <code>ct</code> means centre/top.</p><p>Columns without percentages share the remaining space equally. If every column has a percentage and the total is below 100, the rightmost column grows. Excess allocation is reduced from the largest columns, sharing tied reductions. Wrapping increases the displayed row height up to its limit; ellipsis marks clipped text. A table that cannot fit displays its shaded-square indicator.</p><p>A plain list of field names uses <code>fields</code> without a header:</p>''' + code('erd Sales\n    Customer\n        fields\n            Id\n            Name\n            Email') + '''</section>
<section id="data"><h2>Separate and changing data</h2><p>Named datasets can feed multiple consumers. A source declaration identifies a registered provider and its configuration; it does not execute arbitrary code or grant access to a network service.</p>''' + code('source CustomerFeed as host\n    with\n        channel customer-fields\n        update replace\n\ndata LiveFields from CustomerFeed\n    with\n        mapping\n            field source_name\n            type source_type\n        key source_id\n        persist reference') + '''<p>The host supplies revisioned data. Schema and rows change coherently; failures retain the previous successful revision as stale. A viewer can receive these updates while remaining read-only.</p></section>
<section id="notes"><h2>Notes and formatted text</h2>''' + code('notes customer_notes : ##Customer design\n    The **name** is required,\n    and this continues the same paragraph.\n\n    A new paragraph may contain *emphasis*,\n    ++underlining++ or a simple list.\n\n    - Review naming\n    - Confirm ownership') + '''<p>Blank lines separate paragraphs; ordinary line breaks wrap into one paragraph. Headings, lists, quotations, code and links use the supported Markdown subset. Raw HTML is not interpreted. Markdown tables and images use SBN table and asset declarations instead.</p></section>
<section id="defaults"><h2>Properties and defaults</h2>''' + code('defaults element as entity\n    font serif\n\nerd Sales\n    Customer\n    with\n        style.font_size 12pt') + '''<p>Properties use an indented <code>with</code> block; nested records and dotted paths are equivalent. At an occurrence, eligible explicit file values resolve from occurrence, definition, view defaults, active workarea defaults and declaring-file defaults. Then eligible type-scoped CSS applies, then fixed standard defaults.</p><p>Removing an authored setting restores omission. Explicit values equal to the default remain explicit. Names, references, status and acceptance are semantic content and do not inherit from CSS.</p><p><a href="../reference/properties.html">Search every property and omission rule</a></p></section>
<section id="drafts"><h2>Drafts and lifecycle</h2>''' + code('erd Sales\n    Customer\n        draft fields\n            Identifier\n            Name\n            Perhaps a preferred contact method\n        with\n            status draft') + '''<p>A draft body is literal text until the user explicitly converts it into structured columns. The conversion preserves the original draft. Body editor mode, drawing style, visible field details and lifecycle status are separate choices.</p><table><thead><tr><th>Status</th><th>Meaning</th></tr></thead><tbody><tr><td>draft</td><td>Free-form design content is allowed.</td></tr><tr><td>in-progress</td><td>Structured work may still lack settings or data.</td></tr><tr><td>in-review</td><td>Content must be complete and pass verification.</td></tr><tr><td>accepted</td><td>Records acceptance date, time and user. An authorized user may reopen it for review or work.</td></tr></tbody></table><p>These are user actions with explicit authority. A theme or successful render does not accept a design.</p></section>
<section id="files"><h2>One active workarea and included files</h2>''' + code('version sbnd_v1.00\ninclude "shared.sbnd"\n\nworkarea Planning as sbn\n    with\n        background.color "#f5f5f5"\n\nerd Sales\n    use "shared.sbnd"::Customer') + '''<p>The first opened file supplies the active workarea. Included views, data and documents participate in it while retaining their physical-file identity. An included file’s workarea declaration is inactive in that opening context. References across files always use <code>file::name</code>; loading order never determines identity.</p><p>A document is a view designed for targeted output. Declaring an output format and having an installed exporter are separate concerns; the utility reports unsupported output capabilities explicitly.</p></section>''', active='Guide')

# Preserve the 160 conceptual lessons; old source spelling and legacy runtime
# hashes are deliberately absent from the local source catalogue.
groups = defaultdict(list)
for lesson in lessons:
    groups[lesson['category']].append(lesson)
guide_body = heading('Understand the diagram.<br>Change the actual design.', 'A field guide to the diagrams and processes in the example collection. Each lesson links to its converted source and all three new utilities.', 'Field guide') + '<div class="grid">' + card('learn/index.html', 'New to diagrams?', 'Plain-words pages that teach what a diagram is for, how to make one and what each part means.') + card('quick-start.html', 'New to SBN?', 'Write a simple ERD, add fields and choose a connection type.') + card('language.html', 'Language guide', 'Indentation, tables, notes, shared definitions, defaults and lifecycle.') + card('sbn-ai-reference.txt', 'SBN for AI assistants', 'Download one self-contained text reference. Attach it with your diagram description to generate the new SBN dialect.') + card('../gallery/index.html', 'Visual gallery', 'Browse examples by profile, process or presentation variation.') + card('diagram-only.html', 'Show only the finished diagram', 'Display a diagram on its own, with no buttons or panels: in a link, a web page or a dashboard.') + card('embed.html', 'Put a diagram on your page', 'The smallest working embed, checking a file from Node, and the converter command line.') + card('bring-your-diagrams.html', 'Bring your diagrams with you', 'Convert Mermaid, Graphviz, PlantUML, Structurizr, BPMN, GraphML and draw.io files to SBN, with a guide for each.') + '</div><div class="search-controls"><label class="grow" for="lesson-search">Search the field guide<input type="search" id="lesson-search" data-filter="lesson-list" data-count="lesson-count" placeholder="Try schema, sequence, planning or chart"></label></div><p id="lesson-count" class="count" aria-live="polite">160 lessons</p><p class="pg-key">Levels, a first proposal: <strong>Start here</strong> (few rules to keep in mind), <strong>Some practice</strong> and <strong>Advanced</strong> (many rules). Each level counts the rules and checks of the diagram type.</p><div id="lesson-list">'
# Knowledge level of a lesson (website review, first proposal for the owner to edit). The rule counts what a learner has to keep in
# mind to draw this diagram correctly: the rules of the lesson's profile contract plus its declared validation checks.
# 5 or fewer: Start here. 6 to 9: Some practice. 10 or more: Advanced. (Of the 160 lessons that is 96, 31 and 33.)
LEVELS = [('start', 'Start here', 1), ('practice', 'Some practice', 2), ('advanced', 'Advanced', 3)]


def lesson_level(lesson):
    spec = profiles[lesson['profile']]
    load = len(spec.get('profile_rules', [])) + len(spec.get('baseline_declared_validation', []))
    return LEVELS[0] if load <= 5 else LEVELS[1] if load <= 9 else LEVELS[2]


def level_label(lesson):
    key, name, pips = lesson_level(lesson)
    return f'<span class="pg-level pg-level-{key}"><span class="pg-pips" aria-hidden="true">' + '<i class="on"></i>' * pips + '<i></i>' * (3 - pips) + f'</span>{name}</span>'


def diagram_name(profile_id):
    """The formal name of a diagram type: the gallery's formal name where it has one, else the label the profile contract gives it."""
    shown = next((x for x in _cat['profiles'] if x['id'] == profile_id), {})
    return shown.get('formal') or profiles[profile_id]['label']


def lesson_card(lesson):
    shown = next((x for x in _cat['profiles'] if x['id'] == lesson.get('profile')), None)
    thumb = f'<span class="pg-thumb"><img src="../{shown["svg"]}" alt="" loading="lazy"></span>' if shown else '<span class="pg-thumb"></span>'
    name = f'<span class="pg-lname">Diagram: {esc(diagram_name(lesson["profile"]))}</span>' if shown else ''
    return (f'<a class="pg-lcard" href="lessons/{esc(lesson["id"])}.html">{thumb}<span class="pg-lbody"><span class="pg-ltitle">{esc(lesson["title"])}</span>{name}'
            f'<span class="pg-lwhat">{esc(lesson.get("what", ""))}</span><span class="pg-lmeta">{level_label(lesson)}<code>{esc(lesson.get("profile") or "SBN")}</code></span></span></a>')


for category, items in groups.items():
    guide_body += f'<section class="pg-lesson-group" data-filter-section><h2>{esc(category)}</h2><ul class="pg-lcards">'
    for lesson in items:
        guide_body += f'<li data-search="{esc(lesson["title"] + " " + category + " " + " ".join(lesson.get("tags", [])) + " " + lesson_level(lesson)[1])}">{lesson_card(lesson)}</li>'
    guide_body += '</ul></section>'
guide_body += '</div>'
guide_body = '<div class="pg-guide">' + guide_body + '</div>'
page('guide/index.html', 'Field guide', guide_body, active='Guide')
for index, lesson in enumerate(lessons):
    _shown = next((x for x in _cat['profiles'] if x['id'] == lesson.get('profile')), None)
    _fig = f'<figure class="pg-lesson-figure"><div class="pg-sheet"><img src="../../{_shown["svg"]}" alt="{esc(_shown["name"])}: {esc(_shown["summary"])}"></div><figcaption>{esc(diagram_name(lesson["profile"]))}</figcaption></figure>' if _shown else ''
    body = '<p class="breadcrumbs"><a href="../index.html">Field guide</a> / ' + esc(lesson['category']) + '</p>' + heading(esc(lesson['title']), esc(lesson.get('what', ''))) + _fig
    if lesson.get('profile'):
        body += f'<div class="fact-row"><a class="pill" href="../../reference/profiles/{slug(lesson["profile"])}.html">{esc(lesson["profile"])}</a><span class="pill">New SBN source</span>{level_label(lesson)}</div>'
    body += actions(lesson['entry'], lesson['view'], '../../')
    body += '<section class="two-column"><div><h2>Why use it?</h2><p>' + esc(lesson.get('why', '')) + '</p></div><div><h2>When it helps</h2><p>' + esc(lesson.get('when', '')) + '</p></div></section>'
    for key, title in [('read','How to read it'),('inputs','What you need'),('pitfalls','Things to check')]:
        if lesson.get(key): body += '<section><h2>' + title + '</h2>' + ul(lesson[key]) + '</section>'
    if lesson.get('limits'): body += '<div class="callout"><strong>Scope of this diagram</strong><p>' + esc(lesson['limits']) + '</p></div>'
    body += '<section><h2>Work with the converted example</h2><ol><li>Open the viewer and select <code>' + esc(lesson['view']) + '</code>. Inspect the rendered view and its source.</li><li>Open the designer. Keep the selected profile and inspect its legal palette and property controls.</li><li>Change one displayed title or an appropriate data value. Check the live update in the resulting diagram.</li><li>Run the verifier and review its diagnostics before moving complete content into review.</li><li>Download your edited SBN source to retain the change.</li></ol><p>The example uses the indentation-based <code>sbnd_v1.00</code> dialect. <a href="../language.html">The language guide</a> explains reusable definitions, dotted data rows and explicit property blocks.</p></section>'
    if lesson.get('variants'):
        body += '<section><h2>Other views in this example</h2><ul>' + ''.join(f'<li><a href="{tool(lesson["entry"], v["view"], "view", "../../")}">{esc(v.get("title",v["view"]))}</a></li>' for v in lesson['variants']) + '</ul></section>'
    refs = [r for r in lesson.get('refs', []) if isinstance(r, str) and r.startswith(('https://','http://'))]
    if refs: body += '<section><h2>Further reading</h2><ul>' + ''.join(f'<li><a href="{esc(r)}">{esc(r)}</a></li>' for r in refs) + '</ul></section>'
    body += '<nav class="lesson-nav" aria-label="Adjacent lessons">'
    if index: body += f'<a href="{lessons[index-1]["id"]}.html">← {esc(lessons[index-1]["title"])}</a>'
    if index + 1 < len(lessons): body += f'<a href="{lessons[index+1]["id"]}.html">{esc(lessons[index+1]["title"])} →</a>'
    body += '</nav>'
    body, _items = with_ids(body)
    # Three columns (website review): the lessons of the same topic on the left, the lesson with its large picture in the middle,
    # the contents of this page on the right. The lesson's own text is not changed.
    _topic = ''.join(f'<li><a href="{x["id"]}.html"' + (' aria-current="page"' if x is lesson else '') + f'>{esc(x["title"])}</a></li>' for x in groups[lesson['category']])
    body = ('<div class="pg-lesson"><nav class="pg-lessons" aria-label="Lessons in this topic"><p class="pg-toc-title">' + esc(lesson['category']) + '</p><ul>' + _topic + '</ul><p><a href="../index.html">All lessons</a></p></nav>'
            '<article class="pg-lesson-main">' + body + '</article>' + toc_nav(_items) + '</div>')
    page('guide/lessons/' + lesson['id'] + '.html', lesson['title'], body, active='Guide', scripts=PAGE_SCRIPTS)

# Plain-words teaching pages (owner direction 2026-12-15): what a diagram is, why people use it, how to make one, what each part of the picture means,
# a worked example and when to pick another type. Written in tooling/website/content/teaching.json for a grade 7 reader and checked by
# tooling/website/readability.mjs (the test project/tests/sbn/website/teaching-pages.test.mjs sets the ceiling).
_TEACH = json.loads((CONTENT / 'teaching.json').read_text())
_TEACH_BY_SLUG = {entry['slug']: entry for entry in _TEACH['pages']}


def _teach_shown(entry):
    return next(x for x in _cat['profiles'] if x['id'] == entry['profile'])


_THEMES = [('', 'as-drawn'), ('default', 'default'), ('base', 'base'), ('dark', 'dark'), ('forest', 'forest'), ('neutral', 'neutral'), ('night', 'night')]


def _teach_live(entry, shown):
    """The picture of a teaching page: the still picture first, then the real viewer draws it again when a reader changes a setting."""
    live = entry['live']
    source = (ROOT / live['source']).read_text(encoding='utf-8')
    options = lambda items: ''.join(f'<option value="{esc(v)}">{esc(label)}</option>' for v, label in items)
    L = lambda key: f'<span {K("web.learn." + key)}>{T("web.learn." + key)}</span>'
    options = lambda group, items: ''.join(f'<option value="{esc(v)}" {K("web.learn." + group + "." + k)}>{T("web.learn." + group + "." + k)}</option>' for v, k in items)
    direction = ('<label>' + L('direction') + f' <select data-learn="direction">{options("direction", [("", "as-drawn"), ("right", "right"), ("down", "down")])}</select></label>') if live.get('orientation') else ''
    controls = ('<div class="learn-controls" hidden>'
                + '<label>' + L('theme') + f' <select data-learn="theme">{options("theme", _THEMES)}</select></label>'
                + '<label>' + L('look') + f' <select data-learn="look">{options("look", [("", "regular"), ("handdrawn", "sketch")])}</select></label>'
                + direction
                + '<span class="learn-buttons">' + ''.join(f'<button type="button" data-learn="{n}" {K("web.learn." + n)}>{T("web.learn." + n)}</button>' for n in ('smaller', 'larger', 'reset')) + '</span>'
                '<span class="learn-status" role="status" aria-live="polite" data-learn="status"></span>'
                f'<span hidden data-learn-msg="drawing" {K("web.learn.drawing")}>{T("web.learn.drawing")}</span><span hidden data-learn-msg="error" {K("web.learn.error")}>{T("web.learn.error")}</span></div>')
    payload = json.dumps({'entry': Path(live['source']).name, 'view': live['view'], 'text': source}).replace('<', '\\u003c')
    alt = f'{shown["name"]}: {shown["summary"]}'
    return (f'<figure class="learn-live" data-learn-live>{controls}<div class="pg-sheet learn-frame"><img src="../../{shown["svg"]}" alt="{esc(alt)}" {_tr(alt, "alt")}></div>'
            '<figcaption>Change the colours, the style or the direction, or drag the corner to change the size.</figcaption>'
            f'<script type="application/json" id="learn-source">{payload}</script></figure>')


def _teach_part(part):
    role = ''
    if part.get('role'):
        role = f' <a class="pg-role-link" href="../../reference/roles/{"relation-" if part.get("relation") else ""}{slug(part["role"])}.html"><code>{esc(part["role"])}</code></a>'
    return (f'<li class="learn-part"><img class="learn-part-picture" src="../../assets/{part["picture"]}.svg" alt="" width="120" height="80" loading="lazy"><div><h3>{esc(part["name"])}{role}</h3>'
            f'<p>{esc(part["represents"])}</p><p><strong>How to use it:</strong> {esc(part["use"])}</p></div></li>')


for _entry in _TEACH['pages']:
    _shown = _teach_shown(_entry)
    _paras = lambda items: ''.join(f'<p>{esc(x)}</p>' for x in items)
    _instead = ''
    for _other in _entry['instead']:
        _to = _other['to']
        _link = f'<a href="{_to}.html">Read about {esc(_TEACH_BY_SLUG[_to]["title"].lower())}</a>' if _to in _TEACH_BY_SLUG else '<a href="../../gallery/index.html">Browse the gallery of pictures</a>'
        _instead += f'<li>{esc(_other["text"])} {_link}.</li>'
    _general = f'<p>{esc(_entry["general"])} <a href="../../reference/roles.html">See every shape</a>.</p>' if _entry.get('general') else ''
    body = ('<p class="breadcrumbs"><a href="../index.html">Field guide</a> / <a href="index.html">New to diagrams?</a></p>' + heading(esc(_entry['title']), esc(_entry['lead']), 'Plain words')
            + _teach_live(_entry, _shown)
            + '<section><h2>What it is</h2>' + _paras(_entry['what']) + '</section>'
            + '<section><h2>Why people use it</h2>' + _paras(_entry['why']) + '</section>'
            + '<section><h2>How to make one</h2><ol>' + ''.join(f'<li>{esc(x)}</li>' for x in _entry['steps']) + '</ol></section>'
            + '<section><h2>The parts of the picture</h2><ul class="learn-parts">' + ''.join(_teach_part(x) for x in _entry['parts']) + '</ul>' + _general + '</section>'
            + '<section><h2>A worked example</h2>' + _paras(_entry['walkthrough']) + actions(_shown['entry'], _shown['view'], '../../') + '</section>'
            + '<section><h2>When to pick something else</h2><ul>' + _instead + '</ul></section>'
            + f'<section><h2>For people who write SBN</h2><p>The exact rules for this picture are in the <a href="../../reference/profiles/{slug(_entry["profile"])}.html">reference page for <code>{esc(_entry["profile"])}</code></a>.</p></section>')
    page('guide/learn/' + _entry['slug'] + '.html', _entry['title'], body, active='Guide', scripts=PAGE_SCRIPTS + ('assets/live-draw.js', 'assets/learn-restyle.js', 'assets/learn-live.js'))
_cards = ''.join(f'<li><a class="pg-lcard" href="{x["slug"]}.html"><span class="pg-thumb"><img src="../../{_teach_shown(x)["svg"]}" alt="" loading="lazy"></span><span class="pg-lbody"><span class="pg-ltitle" {_tr(x["title"])}>{esc(x["title"])}</span><span class="pg-lwhat" {_tr(x["lead"])}>{esc(x["lead"])}</span></span></a></li>' for x in _TEACH['pages'])
page('guide/learn/index.html', 'New to diagrams?', '<p class="breadcrumbs"><a href="../index.html">Field guide</a></p>' + heading('New to diagrams? Start here.', 'Each page explains one kind of diagram in plain words: what it is, why people use it, how to make one and what each part means.', 'Plain words')
     + '<div class="pg-guide"><ul class="pg-lcards">' + _cards + '</ul></div>', active='Guide')

# Reference index (website review: a formal reference, short entries, detail moved to the pages and to expandable rows).
page('reference/index.html', 'Reference', heading('The vocabulary, rules and defaults.', 'The adopted codex, local to this website.', 'Reference') + '<div class="pg-ref-index"><div class="table-scroll"><table class="pg-index-table"><thead><tr><th scope="col">Part</th><th scope="col">Entries</th><th scope="col">Holds</th></tr></thead><tbody>'
     + f'<tr><th scope="row"><a href="profiles.html">Profile contracts</a></th><td>{PROFILE_COUNT}</td><td>Palettes, relationship rules, validation, defaults.</td></tr>'
     + f'<tr><th scope="row"><a href="roles.html">Element and relation roles</a></th><td>{len(roles)}</td><td>Meaning and the profiles that use each role.</td></tr>'
     + f'<tr><th scope="row"><a href="properties.html">Property and default codex</a></th><td>{len(properties["properties"])}</td><td>Owner, default and CSS eligibility of each property.</td></tr>'
     + '<tr><th scope="row"><a href="../guide/language.html">Source spelling</a></th><td>1 page</td><td>How to write views, definitions, data and properties.</td></tr></tbody></table></div>'
     '<details class="pg-more"><summary>Read the rules in context</summary><p>The profile selects a method and projection. Its legal palette and endpoint contracts determine which items and relationships belong in a view. Presentation defaults are scoped by profile; a similar-looking shape does not make two roles interchangeable.</p><p>Draft material may be incomplete. A completed review applies the same identity, data and semantic rules used by the viewer and designer.</p></details></div>', active='Reference')

# Profile index: one compact row for each profile; the scope text opens under the row.
profile_index = heading('Every profile has a contract.', 'Choose a profile to open its contract.', '{{PROFILE_COUNT}} profiles') + '<div class="search-controls"><label class="grow" for="profile-search">Search profiles<input type="search" id="profile-search" data-filter="profile-list" data-count="profile-count" placeholder="Try UML, ERD, timeline or chart"></label></div><p id="profile-count" class="count" aria-live="polite">{{PROFILE_COUNT}} profiles</p><div id="profile-list" class="pg-rows"><div class="pg-row-head" aria-hidden="true"><span>Formal name</span><span>Identifier</span><span>Projection</span></div>'
for identifier, spec in sorted(profiles.items()):
    profile_index += ('<details class="pg-row" data-search="' + esc(identifier + ' ' + spec.get('scope','') + ' ' + ' '.join(spec.get('diagram_families', [])) + ' ' + diagram_name(identifier)) + '">'
                      '<summary><span class="pg-row-name">' + esc(diagram_name(identifier)) + '</span><code>' + esc(identifier) + '</code><span class="pg-row-proj">' + esc(spec['projection']) + '</span></summary>'
                      '<div class="pg-row-body"><p>' + esc(spec.get('scope', '')) + '</p><p><a href="profiles/' + slug(identifier) + '.html">Open the full contract</a></p></div></details>')
profile_index += '</div>'
page('reference/profiles.html','Profile contracts','<div class="pg-ref-index">' + profile_index + '</div>',active='Reference')

_prop_by_id = {prop['id']: prop for prop in properties['properties']}
_rule_id = re.compile(r'\bSBN-[A-Z0-9]+(?:-[A-Z0-9]+)*\b')
NOT_LISTED = '<p class="pg-empty">Not listed yet.</p>'
ROOT_VERSION = 'sbnd_v1.00'


def _view_block(item):
    """The source of the view the gallery draws for this profile: the view's own block of its example file (None if it cannot be found)."""
    lines = (SITE / item['entry']).read_text(encoding='utf-8').split('\n')
    blocks, current = [], None
    for number, line in enumerate(lines):
        if line and not line[0].isspace():
            if current:
                blocks.append(current)
            current = [number, number + 1] if line.startswith('view ') else None
        elif current:
            current[1] = number + 1
    if current:
        blocks.append(current)
    named = [b for b in blocks if lines[b[0]].rstrip().endswith(' as ' + item['id']) or lines[b[0]].rstrip().endswith(' as "' + item['id'] + '"')]
    for b in named:
        if re.match(r'view\s+"?' + re.escape(item['view']) + r'"?\s', lines[b[0]]) or any(re.fullmatch(r'\s*id\s+"' + re.escape(item['view']) + r'"\s*', x) for x in lines[b[0]:b[1]]):
            return lines[b[0]:b[1]]
    return lines[named[0][0]:named[0][1]] if len(named) == 1 else None


def _default_text(value):
    if isinstance(value, dict):
        return str(value['value']) if 'value' in value and value['value'] != '' else str(value.get('kind', ''))
    return value if isinstance(value, str) else json.dumps(value, ensure_ascii=False)


def profile_page(identifier, spec):
    """One profile contract in a fixed order (website review): identity, overview, scope, element palette, relationship rules,
    properties, defaults, validation, examples, version history. A part with no data in the codex says so."""
    here = 'reference/profiles/' + slug(identifier) + '.html'
    name, _, version = identifier.rpartition('@')
    item = next((x for x in _cat['profiles'] if x['id'] == identifier), None)
    sections = []
    rows = [('Formal name', esc(diagram_name(identifier))), ('Identifier', '<code>' + esc(identifier) + '</code>'), ('Version', 'Version ' + esc(version) + ' of the <code>' + esc(name) + '</code> profile, in the <code>' + esc(ROOT_VERSION) + '</code> standard'),
            ('Projection', esc(spec['projection'])), ('Diagram families', esc(' · '.join(spec.get('diagram_families', [])) or 'Not listed yet')), ('Status in the codex', esc(spec['status'].replace('-', ' ').lower())),
            ('Edition', esc(spec.get('edition', '')))]
    if spec.get('inherits'):
        rows.append(('Inherits from', '<a href="' + slug(spec['inherits']) + '.html"><code>' + esc(spec['inherits']) + '</code></a>'))
    sections.append(('identity', 'Profile identity', '<dl class="pg-dl">' + ''.join(f'<dt>{k}</dt><dd>{v}</dd>' for k, v in rows) + '</dl>'))
    if item:
        overview = (f'<figure class="pg-lesson-figure pg-overview"><div class="pg-sheet"><img src="../../{item["svg"]}" alt="{esc(item["name"])}: {esc(item["summary"])}"></div>'
                    f'<figcaption>{esc(item["name"])}. {esc(item["summary"])} A gallery example, drawn from <code>{esc(item["entry"])}</code>.</figcaption></figure><p><a class="cta light" href="../../gallery/index.html#profile-{slug(identifier)}">Open this profile in the gallery</a></p>')
    else:
        overview = NOT_LISTED
    sections.append(('overview', 'Overview', overview))
    scope = '<p>' + esc(spec.get('scope', '')) + '</p>'
    if spec.get('designer_commands'):
        scope += '<h3>Supported design operations</h3>' + ul(spec['designer_commands'])
    if spec.get('permitted_projection_properties'):
        scope += '<h3>Projection options</h3><p><code>' + esc(', '.join(spec['permitted_projection_properties'])) + '</code></p>'
    scope += '<h3>Limitations</h3>' + (ul(spec['baseline_declared_exclusions']) if spec.get('baseline_declared_exclusions') else '<p class="pg-empty">No exclusions are listed for this profile.</p>')
    if spec.get('bounded_analysis'):
        scope += '<div class="callout"><strong>Bounded analysis</strong><p>' + esc(spec['bounded_analysis']) + '</p></div>'
    if spec.get('implementation_state'):
        scope += '<p class="pg-note"><strong>Implementation note in the codex.</strong> ' + esc(spec['implementation_state']) + '</p>'
    sections.append(('scope', 'Scope', scope))

    def symbol(role, kind):
        key = slug(('relation::' if kind == 'relation' else '') + role)
        file = 'assets/symbols/' + key + '.svg'
        image = f'<span class="pg-sheet"><img src="../../{file}" alt="" loading="lazy"></span>' if (SITE / file).exists() else '<span class="pg-sheet pg-nosymbol"></span>'
        return f'<a class="pg-symbol" href="../roles/{key}.html">{image}<code>{esc(role)}</code></a>'
    palette = ('<div class="pg-symbols">' + ''.join(symbol(r, 'element') for r in spec.get('primary_palette', [])) + '</div>') if spec.get('primary_palette') else NOT_LISTED
    if spec.get('context_roles'):
        palette += '<details><summary>Additional context roles (' + str(len(spec['context_roles'])) + ')</summary>' + code_links(spec['context_roles'], '../roles/') + '</details>'
    sections.append(('palette', 'Element palette', palette))
    rel = ''
    if spec.get('relation_roles'):
        rel += '<h3>Relationship roles</h3><div class="pg-symbols">' + ''.join(symbol(r, 'relation') for r in spec['relation_roles']) + '</div>'
    if spec.get('relation_endpoint_contracts'):
        rel += '<h3>Legal endpoints</h3><div class="table-scroll pg-tall"><table><thead><tr><th scope="col">Relation</th><th scope="col">Source roles</th><th scope="col">Target roles</th><th scope="col">Self relation</th></tr></thead><tbody>'
        for row in spec['relation_endpoint_contracts']:
            rel += '<tr><th scope="row"><code>' + esc(row['role']) + '</code></th><td>' + esc(', '.join(row.get('source_roles', []))) + '</td><td>' + esc(', '.join(row.get('target_roles', []))) + '</td><td>' + ('Allowed' if row.get('self_allowed') else 'Not allowed') + '</td></tr>'
        rel += '</tbody></table></div>'
    sections.append(('relationships', 'Relationship rules', rel or '<p class="pg-empty">This profile defines no relationship roles.</p>'))
    prop_rows = []
    for pid in spec.get('property_bindings', []):
        prop = _prop_by_id.get(pid)
        if prop:
            prop_rows.append((prop['path'], prop['owner'], prop.get('meaning', ''), _default_text(prop.get('default', ''))))
    for option in spec.get('permitted_projection_properties', []):
        found = spec.get('defaults', {}).get('projection.options.' + option)
        prop_rows.append(('projection.' + option, 'projection (this profile)', 'A projection option this profile permits.', _default_text(found) if found else 'no default listed'))
    if prop_rows:
        props = ('<div class="search-controls"><label class="grow" for="pf-search">Search these properties<input type="search" id="pf-search" data-filter="pf-props" data-count="pf-count" placeholder="Name, owner or meaning"></label></div>'
                 f'<p id="pf-count" class="count" aria-live="polite">{len(prop_rows)} entries</p><div class="table-scroll pg-tall"><table><thead><tr><th scope="col">Property</th><th scope="col">Owner</th><th scope="col">Meaning</th><th scope="col">Default</th></tr></thead><tbody id="pf-props">'
                 + ''.join(f'<tr data-search="{esc(" ".join(r))}"><th scope="row"><code>{esc(r[0])}</code></th><td>{esc(r[1])}</td><td>{esc(r[2])}</td><td>{esc(r[3])}</td></tr>' for r in prop_rows)
                 + '</tbody></table></div><p><a href="../properties.html?q=' + esc(identifier) + '">Search the whole property codex</a></p>')
    else:
        props = NOT_LISTED
    sections.append(('properties', 'Properties', props))
    owners = defaultdict(list)
    for key, value in spec.get('standard_overrides', {}).items():
        owners[key.split('.')[0]].append((key, _default_text(value), 'profile standard value'))
    for key, value in spec.get('defaults', {}).items():
        owners[key.split('.')[0]].append((key, _default_text(value), 'default rule'))
    defaults = '<p>Explicit file settings override eligible CSS, then these profile defaults and the common standard apply. Unspecified semantic facts remain unspecified.</p>'
    if owners:
        for owner, entries in sorted(owners.items()):
            defaults += f'<details><summary>{esc(owner)} ({len(entries)})</summary><div class="table-scroll"><table><thead><tr><th scope="col">Setting</th><th scope="col">Value</th><th scope="col">Stated as</th></tr></thead><tbody>' + ''.join(f'<tr><th scope="row"><code>{esc(k)}</code></th><td><code>{esc(v)}</code></td><td>{esc(how)}</td></tr>' for k, v, how in entries) + '</tbody></table></div></details>'
    else:
        defaults += '<p class="pg-empty">The codex lists no defaults of this profile\'s own; the common standard applies.</p>'
    sections.append(('defaults', 'Defaults', defaults))
    rules = [('Profile rule', text) for text in spec.get('profile_rules', [])] + [('Declared check', text) for text in spec.get('baseline_declared_validation', [])]
    if rules:
        validation = '<div class="table-scroll"><table><thead><tr><th scope="col">Kind</th><th scope="col">Rule</th><th scope="col">Identifier</th></tr></thead><tbody>' + ''.join(
            f'<tr><td>{kind}</td><td>{esc(text)}</td><td>' + (' '.join('<code>' + esc(i) + '</code>' for i in dict.fromkeys(_rule_id.findall(text))) or '<span class="pg-empty">none listed</span>') + '</td></tr>' for kind, text in rules) + '</tbody></table></div>'
    else:
        validation = NOT_LISTED
    validation += '<h3>Examples of a failing rule</h3>' + NOT_LISTED
    if spec.get('acceptance_requirements'):
        validation += '<details><summary>What a completed review must show</summary>' + ul(spec['acceptance_requirements']) + '</details>'
    sections.append(('validation', 'Validation', validation))
    block = _view_block(item) if item else None
    if item and block:
        shown = block[:48]
        more = f'<p class="pg-note">The first {len(shown)} of {len(block)} lines.</p>' if len(block) > len(shown) else ''
        examples = ('<div class="pg-example"><div class="pg-example-src"><p class="pg-label">SBN source: the view in <code>' + esc(item['entry']) + '</code></p>' + sbn_code('\n'.join(shown)) + more +
                    f'<p class="pg-note">A view can use definitions declared elsewhere in its file. <a href="../../{esc(item["entry"])}" download>Download the whole file</a>.</p></div>'
                    f'<figure class="pg-example-out"><p class="pg-label">What the viewer draws from it</p><div class="pg-sheet"><img src="../../{item["svg"]}" alt="{esc(item["name"])}" loading="lazy"></div></figure></div>')
    else:
        examples = NOT_LISTED
    sections.append(('examples', 'Examples', examples))
    sections.append(('history', 'Version history', f'<p class="pg-empty">Not listed yet. No change record is kept for this profile. Its identifier ends in <code>@{esc(version)}</code>, which is its version, and the standard it belongs to is <code>{esc(ROOT_VERSION)}</code>.</p>'))
    html = '<article class="pg-ref-main"><p class="breadcrumbs"><a href="../index.html">Reference</a> / <a href="../profiles.html">Profiles</a></p>' + heading(esc(diagram_name(identifier)), esc(spec.get('scope', '')), 'Profile contract')
    html += ''.join(f'<section id="{ident}"><h2>{title}</h2>{content}</section>' for ident, title, content in sections) + '</article>'
    toc = toc_nav([(ident, esc(title)) for ident, title, _ in sections], 'Contents')
    page(here, identifier, '<div class="pg-ref pg-ref-profile">' + html + toc + '</div>', active='Reference', scripts=PAGE_SCRIPTS)


for identifier, spec in sorted(profiles.items()):
    profile_page(identifier, spec)

compact_roles = []
core_names = {k: v.get('name','') for name in ('core-contracts.json','relation-contracts.json') for k, v in json.loads((ROOT / 'standard/codex' / name).read_text()).items()}
for identifier, spec in sorted(roles.items()):
    contract = spec.get('contract',{})
    standard = spec.get('standard',{})
    compact = {'role':spec['role'],'slug':slug(identifier),'preview':'assets/symbols/' + slug(identifier) + '.svg','category':spec['category'],'name':contract.get('name',spec['role']),'meaning':contract.get('meaning',contract.get('meaning_and_direction','')),'code':contract.get('code',''),'colour':standard.get('colour',contract.get('colour','#334155')),'fill':standard.get('fill',contract.get('fill','#f1f5f9')),'family':contract.get('family',''),'profiles':sorted(role_usage[identifier])}
    compact_roles.append(compact)
    body = '<p class="breadcrumbs"><a href="../index.html">Reference</a> / <a href="../roles.html">Roles</a></p>' + heading(esc(compact['name']),esc(compact['meaning']),'Element role' if spec['category']=='element' else 'Relation role') + '<p><code>' + esc(spec['role']) + '</code></p><dl><dt>Category</dt><dd>' + esc(spec['category']) + '</dd><dt>Core pattern</dt><dd>' + esc((spec.get('core', spec.get('pattern','')) + ' ' + core_names.get(spec.get('core',''),'')).strip()) + '</dd><dt>Semantic family</dt><dd>' + esc(compact['family'] or 'See its profile') + '</dd></dl>'
    body += '<figure class="role-preview"><img src="../../' + compact['preview'] + '" alt="' + esc(spec['role']) + ' base contour"><figcaption>Base contour or default endpoint marks from the new renderer. Instance metadata, compartments and optional artwork add context in the full profile.</figcaption></figure>'
    if spec['category']=='element': body += '<section><h2>Declare this role</h2>' + code('element Example as ' + spec['role']) + '<p>Place the definition in a view whose profile permits this role. Reuse a shared definition with <code>use Example</code>.</p></section>'
    else: body += '<section><h2>Connect with this role</h2>' + code('connect Source to Target as ' + spec['role']) + '<p>Source and Target must already exist and satisfy the selected profile’s endpoint contract. Use the relation’s qualifiers for explicit semantic details.</p></section>'
    context_profiles = sorted(role_context.get(identifier, []))
    body += '<section><h2>Drawn in these profiles</h2>' + (code_links(compact['profiles'],'../profiles/') if compact['profiles'] else '<p>No profile draws this role as its own symbol.</p>') + '</section>'
    if context_profiles: body += '<section><h2>Also accepted as context or data in</h2><p>These profiles can link to this role or read it as a data source, but do not draw it as one of their own symbols.</p>' + code_links(context_profiles,'../profiles/') + '</section>'
    if standard: body += '<details><summary>Standard presentation values</summary>' + code(json.dumps(standard,indent=2,ensure_ascii=False)) + '</details>'
    if spec.get('metadata'): body += '<details><summary>Registered metadata fields</summary><p><code>' + esc(', '.join(sorted(spec['metadata']))) + '</code></p></details>'
    body += '<p><a href="../properties.html?q=' + esc(identifier) + '">Search properties for this role</a></p>'
    page('reference/roles/' + slug(identifier) + '.html',identifier,body,active='Reference')

for path, title, mode, intro, active in [('reference/roles.html','Element and relation roles','roles','Look up a role’s meaning and the profiles that admit it. Previews show base contours and default endpoint marks from the current renderer; full profile examples add their contextual detail.','Reference'),('reference/properties.html','Properties and defaults','properties','Search the adopted property codex by owner, path, role or profile. File settings override eligible CSS, which overrides the fixed standard default.','Reference')]:
    body = heading(title,intro,'Reference catalogue') + '<div class="search-controls"><label class="grow" for="reference-search">Search ' + ('properties' if mode=='properties' else 'roles') + '<input type="search" id="reference-search" placeholder="Name, meaning, owner or profile"></label><label for="reference-kind">' + ('Owner' if mode=='properties' else 'Category') + '<select id="reference-kind"><option value="">All</option></select></label></div><p id="reference-count" class="count" aria-live="polite"></p><div id="reference-results" data-mode="' + mode + '"></div><noscript><p>This search needs JavaScript. <a href="' + ('../reference/' if active=='Icons' else '') + 'profiles.html">Browse the static profile contracts</a> for palettes, rules and defaults.</p></noscript>'
    if active == 'Icons':
        body = body.replace('<div class="search-controls">', '<p><a class="cta light" href="art.html">Browse the example icon and illustration packs</a></p><div class="search-controls">', 1)
    page(path,title,body,active=active,scripts=('assets/reference-data.js','assets/reference.js'))

review_site_a.setup(globals())
review_site_a.icons_page()

art_manifest_path = SITE / 'assets/icons/manifest.json'
if art_manifest_path.exists():
    artwork = json.loads(art_manifest_path.read_text())
    art_body = heading('Presentation artwork, with provenance.', 'The converted examples retain their referenced icon and illustration assets. The underlying SBN role and connection rules remain separate from the artwork.', 'Icon and art packs') + '<p><a href="index.html">Semantic role contours</a> · <a href="../assets/icons/manifest.json">Artwork manifest and attribution</a></p><div class="search-controls"><label class="grow" for="art-search">Search artwork<input type="search" id="art-search" data-filter="art-list" data-count="art-count" placeholder="Try electrical, pump, server or database"></label></div><p class="count" id="art-count" aria-live="polite">' + str(len(artwork['icons'])) + ' referenced assets</p><div id="art-list">'
    for library, metadata in artwork['libraries'].items():
        art_body += '<section data-filter-section><h2>' + esc(metadata['name']) + '</h2><p class="muted">' + esc(metadata['attribution']) + ' · <a href="../' + esc(metadata['notice']) + '">Original notice</a></p><div class="grid">'
        for key, item in artwork['icons'].items():
            if item['library'] != library: continue
            art_body += '<article class="card art-card" data-search="' + esc(key + ' ' + item['name'] + ' ' + ' '.join(item.get('tags',[]))) + '"><img loading="lazy" src="../' + esc(item['path']) + '" alt="' + esc(item['name']) + '"><h3>' + esc(item['name']) + '</h3><p class="source-name"><code>' + esc(key) + '</code></p><p><span class="pill">' + esc(item['license']) + '</span></p><details><summary>Examples and provenance</summary><ul>'
            for entry in item['examples']:
                art_body += '<li><a href="' + tool(entry,'','view') + '">' + esc(Path(entry).stem) + '</a></li>'
            art_body += '</ul>'
            if item.get('provenance'):
                art_body += '<p>' + esc(item['provenance'].get('author','')) + '</p>'
                url = item['provenance'].get('source','')
                if url.startswith(('https://','http://')): art_body += '<p><a href="' + esc(url) + '">Original artwork source</a></p>'
            art_body += '</details></article>'
        art_body += '</div></section>'
    art_body += '</div><p>SBN’s original artwork is free under GPLv2 or later. Third-party artwork retains the individual licences and attribution listed above. See <a href="../license/index.html">licensing and sponsorship</a>.</p>'
    page('icons/art.html','Example artwork packs',art_body,active='Icons')

compact_properties = [{key:prop.get(key) for key in ['id','owner','path','meaning','default','css']} for prop in properties['properties']]
(SITE/'assets/reference-data.js').write_text('/* Generated from the adopted sbnd_v1.00 codex. */\nwindow.SBN_WEBSITE_REFERENCE=' + json.dumps({'version':'sbnd_v1.00','roles':compact_roles,'properties':compact_properties},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c') + ';\n')

# Developer documentation layout (website review): a persistent sidebar, breadcrumbs, an on-page contents list and a narrow reading column
# on a solid background. Code gets copy controls (assets/sbn-docs.js) and SBN source is coloured (assets/sbn-highlight.js).
DOCS_PAGES = [('docs/index.html', 'Overview'), ('docs/embedding.html', 'Embed a viewer'), ('docs/modular.html', 'Load only the tools you need'), ('docs/architecture.html', 'Architecture')]
DOCS_RELATED = [('guide/embed.html', 'Put a diagram on your page'), ('guide/diagram-only.html', 'Show only the finished diagram'), ('guide/language.html', 'The language guide'), ('download/index.html', 'Download the tools')]


def docs_page(path, title, body):
    def link(target, label):
        current = ' aria-current="page"' if target == path else ''
        return f'<li><a href="{relative_link(path, target)}"{current}>{label}</a></li>'
    side = ('<nav class="pg-docs-nav" aria-label="Developer documentation"><p class="pg-toc-title">Developer guide</p><ul>' + ''.join(link(t, l) for t, l in DOCS_PAGES) +
            '</ul><p class="pg-toc-title">Related</p><ul>' + ''.join(link(t, l) for t, l in DOCS_RELATED) + '</ul></nav>')
    crumbs = '<p class="breadcrumbs"><a href="' + relative_link(path, 'index.html') + '">Home</a> / <a href="' + relative_link(path, 'docs/index.html') + '">Documentation</a>' + ('' if path == 'docs/index.html' else ' / ' + esc(title)) + '</p>'
    body, items = with_ids(body)
    page(path, title, '<div class="pg-docs pg-copy">' + side + '<article class="pg-docs-main">' + crumbs + body + '</article>' + toc_nav(items) + '</div>', active='Docs', scripts=PAGE_SCRIPTS)


docs_page('docs/index.html','Documentation',heading('Build with the SBN utilities.','The model, language and rule modules are independent of the browser. DOM adapters provide viewing and editing; the host supplies IO and authority.','Developer guide') + '<div class="grid">' + card('embedding.html','Embed a viewer','Create a complete runtime, open source files and mount the read-only browser adapter.') + card('../guide/embed.html','Put a diagram on your page','The shortest way: about nine lines, then check a file in Node, then convert a file.') + card('modular.html','Load only the required tools','Offline packs, shared modules and automatic diagram-family loading.') + card('architecture.html','Module responsibilities','How parser, model, profiles, defaults, runtime, presentation and utility adapters fit together.') + card('../guide/language.html','Author the source','Use the adopted dialect and property codex rather than the deprecated prototype language.') + card('../download/index.html','Local distributions','Open complete HTML utilities directly from disk or embed the shared module tree.') + card('../status/index.html','Project status','The planned releases, what has been checked so far, and the gates each release must pass.') + '</div><section><h2>Choose the API for the responsibility</h2><p>The viewer observes and captures. The designer applies authorized commands through the shared runtime. The verifier checks the selected scope and reports completeness and unsupported capabilities explicitly. Source parsing does not execute arbitrary scripts or fetch missing dependencies.</p></section>')

docs_page('docs/embedding.html','Embedding',heading('Embed the complete viewer.','Use the shared module directory with the complete profile pack. ESM loading follows the host’s normal browser policy; the HTML utilities also open directly from disk.','Developer guide') + code("import { createRuntime, createCompleteRuntimeOptions, createViewer }\n    from './download/sbn-viewer.js';\n\nconst runtime = createRuntime(createCompleteRuntimeOptions());\nconst viewer = createViewer(document.querySelector('#diagram'), { runtime });\nawait viewer.open({\n    entry: 'main.sbnd',\n    files: [{\n        id: 'main.sbnd',\n        text: 'erd Sales\\n    Customer\\n    Order\\n    connect Customer to Order\\n',\n        revision: '1', encoding: 'utf-8', writable: true,\n    }],\n});\n\n// When the host removes the view:\nviewer.destroy();\nruntime.destroy();") + '<section><h2>What the example draws</h2><p>The file text in the example above is a short entity-relationship diagram. Here is that text beside the picture the viewer draws from it.</p>' + example('erd-basic') + '</section>' + '''<section><h2>Show only the diagram</h2><p>Pass <code>controls: \'host\'</code> to <code>createViewer</code> to show the diagram with no toolbar or navigator; your page provides any buttons it needs. The diagram keeps keyboard focus and its screen-reader text. See <a href="../guide/diagram-only.html">Show only the finished diagram</a>.</p>''' + code("const viewer = createViewer(document.querySelector('#diagram'), { runtime, controls: 'host' });") + '''</section><section><h2>Add editing deliberately</h2><p><code>createDesigner(viewer, { authority })</code> adds editing controls to an existing viewer. The authority provider decides the distinct grants for model edits, lifecycle review, acceptance and reopening. Prepared changes recheck authority and revisions before commit.</p><p>A viewer receiving a supplied update remains read-only. The host calls <code>runtime.ingest()</code> with identified provider data and a matching base revision; displaying it does not grant participation rights.</p></section><section><h2>Use the verifier independently</h2><p>The verifier module exports <code>createVerifier</code>, <code>createCompletePack</code> and <code>createCompleteRuntimeOptions</code>. The same profile rules are used by the viewer and designer. Inspect complete, partial and unsupported results instead of treating the absence of a thrown error as acceptance.</p></section><section><h2>Keep the files together</h2><p>Distribute the JavaScript facades with their shared <code>modules/</code> directory. Supply the document’s included source files, stylesheets and local assets explicitly. A missing file remains an unresolved dependency until the host supplies it.</p><p><a href="../download/index.html">Download the complete tools</a> · <a href="../guide/embed.html">The shortest embed</a></p></section>''')

docs_page('docs/architecture.html','Architecture',heading('One model and shared rules.','Small modules separate semantic work from rendering, editing, IO and optional services.','Architecture') + '''<div class="table-scroll"><table><thead><tr><th>Modules</th><th>Responsibility</th></tr></thead><tbody><tr><td>types</td><td>Core, scene and browser API contracts.</td></tr><tr><td>model, language</td><td>Qualified identities, indentation parsing, typed records and source patches.</td></tr><tr><td>profiles, defaults</td><td>Codex, profile rules and file &gt; CSS &gt; standard resolution.</td></tr><tr><td>execution</td><td>Fingerprints, budgets, cancellation and optional worker execution.</td></tr><tr><td>runtime</td><td>Immutable revisions, data providers, commands, lifecycle protection and history.</td></tr><tr><td>presentation, viewer</td><td>Profile scenes, tables, safe Markdown, navigation, inspection and capture.</td></tr><tr><td>designer</td><td>Editing controls using the shared viewer and command service.</td></tr><tr><td>verifier, standalone</td><td>Staged verification and local browser application shells.</td></tr></tbody></table></div><section><h2>Versioned identity and updates</h2><p>Definitions carry stable identity separate from the displayed label. Files retain their identity when included in a main workarea. Commands and data revisions check their base state so a stale operation cannot quietly overwrite newer work.</p></section><section><h2>Boundary with Weaver</h2><p>The SBN foundation is a standalone single-user client system. Commercial coordination, multi-user collaboration, meetings, media and server paging are Weaver responsibilities. None is required to open or edit a local SBN diagram.</p></section><section><h2>Scope and qualification</h2><p>The complete edition implements the adopted bounded profiles. Full standards execution and external certification are not implied. Browser, accessibility, performance and release qualification remain separate from the presence of a profile in the registry.</p></section>''')

# The standard as a published specification (website review): a status strip that stays in view, numbered headings (by CSS counters on the
# pages whose headings carry no number of their own), informative parts labelled, an on-page contents list with anchors, one reading
# column near 70 characters on a solid background, and a print stylesheet (the CSS block at the end of site.css).
def standard_page(path, title, body, status, part, numbered=False, earlier=False):
    body, items = with_ids(body, informative=(r'worked example', r'open points'))
    facts = [('Standard', '<code>' + esc(ROOT_VERSION) + '</code>'), ('Status', '<span class="pg-status-' + slug(status) + '">' + esc(status) + '</span>'), ('Part', esc(part))]
    if earlier:
        facts.append(('Earlier dialect', 'The prototype dialect is deprecated'))
    strip = '<div class="pg-status" role="group" aria-label="Document status"><dl>' + ''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in facts) + '</dl></div>'
    page(path, title, '<div class="pg-standard' + (' pg-numbered' if numbered else '') + '">' + strip + '<div class="pg-std-grid"><article class="pg-std-body">' + body + '</article>' + toc_nav(items, 'Contents') + '</div></div>', active='Standard', scripts=PAGE_SCRIPTS)


def _stability():
    """Every part of SBN, its version and whether it can still change, from standard/stability.json."""
    data = json.loads((ROOT / 'standard/stability.json').read_text(encoding='utf-8'))
    blob = 'https://github.com/scratchbird-software-inc/ScratchBird-Notation/blob/main/standard/language/'
    links = {'notes': blob + '13-sbnn-text.md', 'animation': blob + '14-sbna-animation.md', 'language': '../guide/language.html', 'codex': '../reference/properties.html', 'profiles': '../reference/profiles.html', 'rendering': 'rendering/index.html', 'conformance': 'rendering/conformance.html', 'api': '../docs/index.html', 'libraries': '../download/index.html'}
    text = lambda value: re.sub(r'`([^`]+)`', r'<code>\1</code>', esc(value))
    rows = ''.join('<tr><td>' + (f'<a href="{links[p["id"]]}">{esc(p["part"])}</a>' if p['id'] in links else esc(p['part'])) + '</td><td>' + (text(p['version']) if ' ' in p['version'] else f'<code>{esc(p["version"])}</code>') + f'</td><td><strong>{esc(p["state"])}</strong></td><td>{text(p["note"])}</td></tr>' for p in data['parts'])
    return ('<section id="stability"><h2>What is stable, and what may still change</h2><p>If you build SBN into your own program, read this first.</p><div class="table-scroll"><table><thead><tr><th>Part</th><th>Version</th><th>State</th><th>What to know</th></tr></thead><tbody>' + rows + '</tbody></table></div><ul>'
            + ''.join(f'<li><strong>{esc(w["word"])}:</strong> {esc(w["meaning"])}</li>' for w in data['words']) + '</ul></section>')


standard_page('standard/index.html','The SBN standard',heading('A small language. Explicit contracts.','The adopted sbnd_v1.00 language and codex define source spelling, data, defaults and rules independently of any one application.','Standard') + f'<p class="open-note">{W("web.open.note.standard")}</p>' + '<div class="grid">' + card('../guide/language.html','Language reference','Declarations, indentation, table cells, quotes, notes, files and status.') + card('../reference/properties.html','Property and default codex','Every property’s ownership, meaning, omission rule and CSS eligibility.') + card('../reference/profiles.html','Profile contracts','All {{PROFILE_COUNT}} method-specific palettes, connections, projections and bounded rules.') + card('../reference/roles.html','Elements and relations','Roles and semantic meanings connected to their permitted profiles.') + card('rendering/index.html','Rendering specification','How every element, connector, layout and diagram family is drawn, exactly, with a conformance set to test a program against.','Draft for review') + card('../docs/architecture.html','Utility architecture','Viewer, designer, verifier and shared runtime responsibilities.') + card('../guide/quick-start.html','Readable authoring','Minimal examples with progressive detail.') + '</div><section><h2>How the contracts fit together</h2><ol><li>A file declares one workarea and contains views, documents, definitions and data.</li><li>The selected profile supplies method-specific rules and defaults.</li><li>Elements and relations retain identity independently of appearances.</li><li>Explicit file settings override eligible type-scoped CSS, then versioned standards.</li><li>Verification reports logical consistency and completeness for the requested scope.</li></ol></section>' + _stability() + '<section><h2>Version and release status</h2><p><code>sbnd_v1.00</code> is the current implementation contract identifier. It is distinct from the deprecated prototype dialect. A change to standard defaults requires a new version; software upgrades do not silently alter an existing file’s defaults.</p><p>SBN is an open-source project and open standard proposal, sponsored by <a href="https://scratchbird.ca">ScratchBird Software Inc.</a> The notation itself is open and free under the <a href="../license/index.html">PostgreSQL License</a>: use it, copy it and build on it for any purpose. The tools and examples are under GPLv2 or later.</p></section>','Adopted','The SBN standard',numbered=True,earlier=True)


# ---- The rendering specification: pages built from standard/presentation/*.md and standard/conformance ----
PRESENTATION = ROOT / 'standard/presentation'
CONFORMANCE = ROOT / 'standard/conformance'
BLOB = PUBLIC_PROJECT + '/blob/main/'
TREE = PUBLIC_PROJECT + '/tree/main/'
RENDERING = [
    ('Foundations', [
        ('rendering-foundations.md', 'foundations', 'Coordinates, the scene, the four drawing primitives, text and the standard font.'),
        ('rendering-handdrawn.md', 'handdrawn', 'The hand-drawn look: every shape drawn a little crooked and twice, worked out so that every program draws the same.')]),
    ('Elements', [
        ('rendering-card.md', 'card', 'The card: its width, its text and its title, with no word split.'),
        ('rendering-shapes.md', 'shapes', 'The thirteen named shapes and how an element takes one.'),
        ('rendering-tables.md', 'tables', 'Tables inside an element: columns, wrapping and headers.'),
        ('rendering-roles.md', 'roles', 'The role table: the shape, colour and icon of every element and relation role.'),
        ('group-titles.md', 'group-titles', 'The title of a group and the band it sits in.'),
        ('symbol-terminals.md', 'symbol-terminals', 'The connection points of an icon, and how a connector names one.'),
        ('element-tiles.md', 'element-tiles', 'Minimized tiles when zoomed out. A design, not yet built.')]),
    ('Connectors', [
        ('rendering-relations.md', 'relations', 'The look of a relation: colour, width, dash and end marks.'),
        ('rendering-route-geometry.md', 'route-geometry', 'The geometry of a route: corners, crossings, bridges.'),
        ('rendering-attachment.md', 'attachment', 'Where a connector meets an element.'),
        ('rendering-planner.md', 'planner', 'The router that plans every connector of a view together.'),
        ('rendering-labels.md', 'labels', 'What a connector says, how wide it is counted, and where its label goes.')]),
    ('Layout', [
        ('rendering-layout.md', 'layout', 'Where the elements of a view go: every algorithm, with worked examples.')]),
    ('Diagram families', [
        ('rendering-sequence.md', 'sequence', 'Sequence diagrams.'),
        ('rendering-timing.md', 'timing', 'Timing diagrams.'),
        ('rendering-railroad.md', 'railroad', 'Railroad syntax diagrams.'),
        ('rendering-kanban.md', 'kanban', 'Kanban boards: columns, cards, the limit and blocked cards.'),
        ('rendering-flow-metrics.md', 'flow-metrics', 'Flow metrics: the four figures, the day axis and one bar for each item.'),
        ('rendering-resource-load.md', 'resource-load', 'Resource load: bars for the assignments and the load of each time bucket.'),
        ('rendering-lineage.md', 'lineage', 'Dataset lineage: datasets, and arrows drawn by how sure each link is.'),
        ('rendering-incident.md', 'incident', 'Incident timeline: entries in time order, a kind badge, a state marker and a summary.'),
        ('rendering-sipoc.md', 'sipoc', 'SIPOC table: five fixed columns, a numbered chain of steps and links between neighbouring columns.'),
        ('rendering-pdca.md', 'pdca', 'PDCA cycle: four stages in a loop, four arrows, and a met or not met mark on measured entries.'),
        ('rendering-dmaic.md', 'dmaic', 'DMAIC project: five chevrons, a column of entries under each, and a review gate between phases.'),
        ('rendering-eight-disciplines.md', 'eight-disciplines', 'Eight disciplines report: two rows of four numbered panels, a status marker on each, and a count of disciplines done.'),
        ('rendering-five-whys.md', 'five-whys', 'Five whys: a why-tree from the problem at the left, with a numbered level, a status mark, evidence and actions on each branch.'),
        ('rendering-force-field.md', 'force-field', 'Force-field analysis: a centre box for the change, driving forces at the left and restraining forces at the right, each with an arrow whose weight follows its declared score.'),
        ('rendering-interrelationship.md', 'interrelationship', 'Interrelationship diagram: issues as boxes on a circle with an arrow for each declared influence, and the number of arrows out and in on each box.'),
        ('rendering-pdpc.md', 'pdpc', 'Process decision program chart: the objective at the top, a row of steps, and under each step the failures and countermeasures the author listed, with feasible marks.'),
        ('rendering-backlog.md', 'backlog', 'Product backlog: a header band with the product goal, the items in priority order as numbered rows with a size, a ready mark and notes, grouped under the sprint they were selected into.'),
        ('rendering-daily.md', 'daily', 'Daily progress board: a header band with the sprint goal and the day, then columns of cards for work in progress, impediments and updates, with a link from an impediment to the work it blocks.'),
        ('rendering-review.md', 'review', 'Sprint review sheet: a header band with the sprint goal, then columns of cards for evidence, outcomes, feedback and proposed backlog changes, with a link from evidence to an outcome and from feedback to a change.'),
        ('rendering-retro.md', 'retro', 'Retrospective board: a header band with the sprint label, then columns of cards for prompts, contributions, themes and actions, with links from a contribution to a prompt or a theme and from a theme to an action.'),
        ('rendering-dod.md', 'dod', 'Definition of Done sheet: a header band with the version and the increment, then columns of cards for scope, criteria and evidence, with links from evidence and scope to the criteria they support.'),
        ('rendering-burndown.md', 'burndown', 'Burndown chart: a plot of the work remaining on each day against the author\'s own ideal line, with the axis rule, the points, the legend and the day count.'),
        ('rendering-okr.md', 'okr', 'OKR tree: a review-period band, the objectives in a row, and under each its key results with the one linear progress formula and its initiatives.'),
        ('rendering-strategy-map.md', 'strategy-map', 'Strategy map: perspective bands stacked top to bottom, the objectives inside them, and the arrows that are the author\'s own hypotheses.'),
        ('rendering-scenario.md', 'scenario', 'Scenario board: a baseline and scenarios side by side, the assumptions and measures that change, and the plain differences from the baseline.'),
        ('rendering-double-diamond.md', 'double-diamond', 'Double Diamond: four phase columns under two diamonds, the records in their phase as cards, and numbered arrows with the reason for each listed below.'),
        ('rendering-opportunity-tree.md', 'opportunity-tree', 'Opportunity solution tree: an outcome at the top, then opportunities, solutions, assumptions and tests row by row, with evidence marks and test status and result as written.'),
        ('rendering-impact-map.md', 'impact-map', 'Impact map: a goal at the top, then the actors, the intended changes in behaviour and the deliverables row by row, with status and evidence as written.'),
        ('rendering-experiment.md', 'experiment', 'Experiment record: hypotheses at the top, then their experiments, success criteria and observations row by row, with the decision and its reason as written.'),
        ('rendering-brainstorm.md', 'brainstorm', 'Brainstorm record: the prompt in a header band, then the ideas as cards in rounds, in the order written, with contributor and status as written.'),
        ('rendering-affinity.md', 'affinity', 'Affinity grouping record: groups as blocks in a grid, numbered note cards stacked inside, also tags, pins that are not votes and an Ungrouped block.'),
        ('rendering-nominal-group.md', 'nominal-group', 'Nominal group technique record: private lists, the round-robin list, clarification notes and a ranking table with plain sums, no winner and no ordering by total.'),
        ('rendering-one-two-four-all.md', 'one-two-four-all', '1-2-4-All record: a header band, four stage columns in a fixed order, numbered links from earlier to later entries and a numbered list, with no ranking and no participation claim.'),
        ('rendering-check-sheet.md', 'check-sheet', 'Check sheet: a header band, a table of categories against columns with tally marks, row and column totals and a caption, with no sorting and no reliability claim.'),
        ('rendering-control-chart.md', 'control-chart', 'Control chart: an individuals chart with X-bar, UCL and LCL from a baseline and a moving-range chart with its mean, computed by fixed formulas, with no rule suites and no verdict on control.'),
        ('rendering-qfd.md', 'qfd', 'House of quality: a roof of plus and minus marks over the characteristic columns, need rows with weights, ring-style strength cells and an importance row computed as weight times number, with no ranking and no target.'),
        ('rendering-kano.md', 'kano', 'Kano model: the author\'s classification table as a grid, and for each feature a stacked bar of how many responses fall in each of six categories, with the most common category named only when exactly one is highest, and nothing inferred or recommended.'),
        ('rendering-process-discovery.md', 'process-discovery', 'Process discovery from events: the directly-follows graph of an event log with the count on every arrow, a table of the activities with their events and the cases that began and ended at each, a table of the observed variants with their share of the cases, and a table of the cases, never a model of the process, never a BPMN and never a cause.'),
        ('rendering-role-resp.md', 'role-resp', 'Roles and responsibilities: the roles as columns of cards with the letters each role holds, a table of the responsibilities by role with R, A, C and I and the plain checks no A, 2 A and no R, the counts of letters for each role, the decision rights, the links to processes and assets, and no judgement of any person.'),
        ('rendering-calendar-events.md', 'calendar-events', 'Calendar of events: one month as a grid of weeks, entries drawn as chips and bars split at the end of each week, coloured by kind with a mark for the status, four lines to a day cell with the rest counted as +k more, a legend, and the full list of what is drawn.'),
        ('rendering-emissions-inventory.md', 'emissions-inventory', 'Emissions inventory documentation: the boundary the author wrote, a table of activities with amount times factor shown as kg and t CO2e, totals per scope and overall (the unrounded kg added, rounded once, half away from zero to three decimals), a table of the factors with their sources, no unit converted, no factor bundled and nothing reported or certified.'),
        ('rendering-tutorial.md', 'tutorial', 'Tutorials: a document structure of numbered learning steps in the order of their order numbers, each a card with an action, an example state, a diagram chip and the outcome to expect, counts of steps, steps with a diagram and steps with no outcome, a check of the order numbers (a repeat is an error, a gap a warning), and nothing run, graded, tracked or certified.'),
        ('rendering-cohort.md', 'cohort', 'Cohort retention matrix: groups that started together as rows, the count and the percent for each later period shaded on one ramp, blank where nothing was written, and an all-cohorts row weighted over only the cohorts that have the period written.'),
        ('rendering-scenario-calc.md', 'scenario-calc', 'Scenario calculations: an inputs table and a results table with a column for the base and for each named scenario, the value of every calculation to six digits or n/a with a reason, observed values with the difference observed minus computed, and a table and small plot for each parameter sweep of at most 200 points; the built-in expression language only, nothing optimised, simulated or sent to another calculator.'),
        ('rendering-process-conformance.md', 'process-conformance', 'Process conformance: a model of states and steps drawn as a small state diagram, and a table that replays each case of an event log from the initial state with its result (conforms, first invalid event with its position and state, or incomplete); an activity must match a step exactly, and nothing is aligned, repaired, scored or called compliance.'),
        ('rendering-capability-plan.md', 'capability-plan', 'Capability development plan: capabilities as panels in the order written, each with a strip of the author\'s own scale of levels that marks the current level and the target, the gap as the position of the target minus the position of the current level, the evidence and the development actions with their status, and a table of gaps and action counts; the picture says every level is the author\'s assessment, and nothing is scored, ranked or certified.'),
        ('rendering-doc-howto.md', 'doc-howto', 'How-to guidance: a goal banner, a checklist of prerequisites drawn as empty boxes that nothing ticks, numbered steps with an optional check text and a runbook reference chip that is never opened, alternatives as side branches beside the step they stand for with their own short steps, and counts that say how they were counted; nothing is run, ticked, graded or published.'),
        ('rendering-attribution.md', 'attribution', 'Multi-touch attribution record: journeys as left-to-right chains of channel chips, and a table of the credit each channel receives under the models the author names (first, last, linear, position, decay), with exact arithmetic, a total row, and no model recommended and no cause claimed.'),
        ('rendering-process-performance.md', 'process-performance', 'Process performance: tables of the variants of an event log with the minimum, mean and maximum elapsed time, the cases, the activities with the duration measured where a start and a finish are written, and the events, with nothing estimated and no bottleneck named.'),
        ('rendering-org-change.md', 'org-change', 'Organisation change analysis: the change as the title, the affected groups with their impacts, the concerns with the interventions that address them, the interventions with a status, the outcomes with the plain difference after minus before, and the counts; every value is the author\'s and nothing is scored or judged'),
        ('rendering-doc-reference.md', 'doc-reference', 'Reference documentation: sections of entries written by the author, each entry with a name, a type word, a definition and an optional default, constraint and since, a contents table of counts, the options include (draw only the named entries, with n of m selected) and order (authored or alphabetical), and nothing read from a schema or a program, no entry called right or complete.'),
        ('rendering-olap.md', 'olap', 'OLAP cube and measure model: dimensions with member trees and measures in a structure panel, and a pivot of the facts the author wrote with subtotal rows and columns, one rule for every cell, n/a for a measure that cannot be added up, blank where no fact matches, and no query language and no inferred measure.'),
        ('rendering-bim-issues.md', 'bim-issues', 'BIM issue coordination: topics as cards in bands by the status the author wrote with the days from created to due, tables of the comments in time order, the referenced components with the number of topics that name each, the viewpoints and the attachments, and a report of every attachment marked unsupported with its reason; no package is read or written, no geometry, no clash.'),
        ('rendering-stakeholder-map.md', 'stakeholder-map', 'Stakeholder map: a grid of two author-assessed dimensions with each stakeholder as a numbered disc, the relationships on a circle with their type and direction, a table of the values, and the concerns, notes and what is not drawn, with nothing inferred or judged.'),
        ('rendering-doc-explain.md', 'doc-explain', 'Explanation: why, not how: a question, concepts, rationales and alternatives as titled blocks in the order written, the evidence linked to each beside it, an evidence map of claims by evidence, and plain checks of what is linked; nothing is run, proved, graded or published'),
        ('rendering-causal-loop.md', 'causal-loop', 'Causal-loop diagram: variables on a circle, curved links with a sign and optional delay marks, the reinforcing and balancing loops found by counting negative links, a table of the loops in a fixed order with a limit of 64, and no simulation and no loop called good or bad.'),
        ('rendering-bim-requirements.md', 'bim-requirements', 'Information requirements: each specification as a block with its applicability facets and requirement facets (entity, attribute, classification, property, material, part of) and a results table of checked, failed and passed counts supplied by a checker, with nothing checked here.'),
        ('rendering-wardley-map.md', 'wardley-map', 'Wardley map: user needs in a strip at the top and components as circles placed at the evolution and visibility the author wrote (the height worked out from the dependency depth when none is written), four bands drawn at quarters, dependency lines, dashed movement arrows, a table of the elements, and no recommendation and no claim that a position proves maturity.'),
        ('rendering-topicmap.md', 'topicmap', 'Topic map: the composed outline of one root map (numbered 1, 1.1, 1.2 in the order of the includes) with each topic shown once where it is first reached, also in n maps, cross-references as chips with the title and place of the target, reuse lines, cycle lines that name the cycle, a table of the order in each map and of the reuse of each topic, and no publishing, no DITA, no link that is opened.'),
        ('rendering-scor-map.md', 'scor-map', 'SCOR supply-chain map: the seven categories in a fixed arrangement (Orchestrate and Plan as bands, the chain Order, Source, Transform and Fulfill with arrows, and Return as a band with an arrow running back), sub-processes as chips with owner and link text, one measures table with value and target side by side, counts in each header, and no practice, metric, benchmark, comparison or certification.'),
        ('rendering-circular-returns.md', 'circular-returns', 'Returns and circular flows: a loop of five fixed stages (product returned, return reason, assessment, disposition, recovery) with a count in each, and tables of the returns, the counts and quantities by reason and by disposition with the share of each quantity in the total of the same unit, one unit at a time, never converted or added together, the recovery evidence as written, and no credit decision, certification or circularity score.'),
        ('rendering-decision-history.md', 'decision-history', 'Decision history: decisions as cards in the order written with a status stamp, the alternatives with the chosen one marked, the rationale, the evidence chips, the changes made and the approvals, supersession arrows from a newer decision to the older, a table of counts, the plain checks no choice, no approval and no successor, and the fixed note that a file you can edit is a record, not legal proof; nothing is run, signed or certified.'),
        ('rendering-production-flow.md', 'production-flow', 'Production and fulfilment flow: a plan as ordered steps, the constraints of each step, the work records with their status, the observed handoffs between steps with their counts, and a table of the work records by status for each step, with the work in progress; it schedules, sequences and optimises nothing'),
        ('rendering-spaghetti.md', 'spaghetti', 'Spaghetti diagram: places at the positions the author gave, a numbered arrow for each step coloured and dashed by alternative, a legend and a table of steps, places and length for each alternative, with real lengths only when a scale is written and no alternative named best.'),
        ('rendering-stock-flow.md', 'stock-flow', 'Stock-and-flow diagram: stocks as boxes and clouds in columns, flows as pipes with a valve and a tag, auxiliaries and constants as circles, a table of the flows, and the result table and one line plot for each stock from a fixed-step RK4 simulation of the rates the author wrote, with the caption simulated, RK4, step, horizon and steps, and nothing simulated, forecast or judged when anything is missing or wrong.'),
        ('rendering-quality-plan.md', 'quality-plan', 'Quality plan: a table of the steps of a process with, for each step, the characteristics to control, the method, the acceptance criterion, the owner and the evidence, lists matched by position, numbered feeds links, and no claim that anything passed.'),
        ('rendering-doc-publish.md', 'doc-publish', 'Conditional publication: a matrix of topics by output profile that says in or out with the words of the one rule that decided it, a table of the profiles, for each profile its resolved topics, the required topics it would lose and the references left unresolved, an error for a required topic that would be dropped and for an unresolved reference under the policy fail, a warning under omit, and nothing built, published, sent or certified.'),
        ('rendering-procurement-flow.md', 'procurement-flow', 'Procurement flow: needs, sourcing plans, an evaluation matrix of alternatives against weighted criteria with the authored scores and a weighted score for each alternative, supplier handoffs and order status chips with their as-of dates, with no winner named, no alternative ranked and no order placed.'),
        ('rendering-adr.md', 'adr', 'Architecture decision log: record cards with a status chip, number, title, date and the sections that were written, supersession arrows with number badges from newer to older records, a caption of the counts, and no judgement of any decision.'),
        ('rendering-threat-model.md', 'threat-model', 'Threat model: assets as boxes at the positions the author gave, dashed trust boundaries drawn around the assets inside them, flows with name, data and protocol and a bar for each boundary crossed, numbered threat badges on their targets, a table of every threat with its status, mitigations and evidence, a caption of the counts, and no verdict on any system.'),
        ('rendering-csf-profile.md', 'csf-profile', 'Cybersecurity profile: a band with the profile name, the ladder of state names and a note, a table of outcomes under function headings with the current and target state each shown as a ladder of small boxes, a gap word for each row, the evidence and the action, a caption of the counts, and no score, rating or claim of conformance.'),
        ('rendering-ai-risk.md', 'ai-risk', 'AI risk assessment: a band with the system name, purpose and a note, a strip of the lifecycle stages, chips for the stakeholders, a table of numbered risks with the response as a coloured chip, a caption of the counts, and no score, verdict or claim that the list is complete.'),
        ('rendering-control-evidence.md', 'control-evidence', 'Control-to-evidence map: a band with the map name and scope, a column of control cards with review chips, a column of evidence cards, numbered lines from each control to the evidence offered for it, a caption of the counts, and no score or claim that a control is met.'),
        ('rendering-risk-response.md', 'risk-response', 'Risk response plan: a band with the plan name and the ladder of level names, a table of plans with response chips, owner, trigger, actions, before and after ladders and the change word, a caption of the counts, and no score or claim that a plan is adequate.'),
        ('rendering-postmortem.md', 'postmortem', 'Postmortem record: a band with the title, incident, summary and impact, a timeline with a rule and a dot for each event, numbered contributing factors, a table of follow-up actions with status chips and the factors each addresses, a caption of the counts, and no cause, blame or promise that it will not happen again.'),
        ('rendering-request-management.md', 'request-management', 'Request management record: a band with the record name and the ladder of stages, a table of requests with the requester, the owner, the information items with filled and empty boxes, a progress strip, the evidence, a tally of provided information and a caption of the counts for each stage, and no service level, age or completion claim.'),
        ('rendering-monitoring.md', 'monitoring', 'Monitoring snapshot: a band with the name and the as-of moment, a table of sources with the value, a gauge with the thresholds and a marker, a state chip and an age with a freshness chip, an events table with severity chips, a caption of the counts, and no health score, trend, forecast or alert.'),
        ('rendering-change-enablement.md', 'change-enablement', 'Change log: a band with the log name and note, a table of changes with the type, the affected objects, the plan, review criteria with boxes and ticks and a tally, approval records with decision chips, status and outcome chips with the result, a caption of the counts, and no authorisation, risk rating or success rate.'),
        ('rendering-service-level-review.md', 'service-level-review', 'Service-level review: a band with the review name and agreement, a table of objectives with the window, the target, the observation (typed in or computed from good and total), a gauge with a target tick and a marker, a met or missed chip and the signed margin, a caption of the counts, with every calculation shown and no penalty, credit or score.'),
        ('rendering-supplier-collaboration.md', 'supplier-collaboration', 'Supplier collaboration: a band with the record name and two labelled party boxes, three tables (commitments, issues, handoffs) with numbers, status chips, the matched commitment of each issue and handoff and two small tick boxes for who has confirmed, and a caption of the counts, with no payment, score or contract reading.'),
        ('rendering-validation-plan.md', 'validation-plan', 'Validation plan: a band with the plan name and the intended use, a row of stakeholder chips, one table of scenarios with the matched stakeholders, criteria boxes ticked from the met items with a p of n tally, the observation and a result chip, and a caption of the counts, with no certificate, percentage or verdict.'),
        ('rendering-role-based-access.md', 'role-based-access', 'Role-based access record: a band with the record name, the scope and a note, a roles list with numbers, holders one on each line and the inherited roles as recorded, a matrix of roles by resources with one chip for each recorded action (white chip with a coloured outline and dot for allow, a filled square and the word deny for deny), a list of grants not placed, and a caption of the counts, with no effective permission, evaluation or risk score.'),
        ('rendering-provenance.md', 'provenance', 'Provenance record: a band with the record name and a note, three rows of boxes (agents, activities, entities; rounded boxes for entities, a corner marker for agents), straight lines with filled heads and numbered badges for the relations, a key of the shapes, a table of the relations and a caption of the counts, with no check that anything happened and no claim that it is true.'),
        ('rendering-terminology.md', 'terminology', 'Linked glossary: a band with the glossary name, the scope and a note, a table of the terms (number, label and id, aliases, definition with source and note, scope, status chip, links grouped as broader, narrower, related and replaced by, with a dashed box for a link that matches no term), an indented outline of broader and narrower terms with cycles broken at the first repeat, and a caption of the counts, with no judgement of any definition and no merging or translation.'),
        ('rendering-run-lineage.md', 'run-lineage', 'Run lineage record: a band with the record name, the namespace and a note, one section for each job with the job box and one row for each of its runs (the datasets read on the left, arrows into the run box with a state chip and the start and end as written, arrows out to the datasets written), a section for runs without a job, a row of datasets not used and a table of events with type chips, and a caption of the counts, with no scheduling, no success rate and no claim of completeness.'),
        ('rendering-multivote.md', 'multivote', 'Multivoting record: a table of items and ballots for each round, plain totals and votes used, no winner and no ordering by total.'),
        ('rendering-a3.md', 'a3', 'A3 problem-solving sheet: a bordered sheet with seven numbered sections in two columns, a header strip, and an owner count on the actions.'),
        ('rendering-chen.md', 'chen', 'Chen entity-relationship diagrams.'),
        ('rendering-chebotko-conceptual.md', 'chebotko-conceptual', 'Chebotko conceptual model: the entities in one row on a common centre line, ordered so that related entities are neighbours, a diamond between neighbours and a diamond above the row for every other relationship, attribute ovals as wide as their names, and the cardinality of each end.'),
        ('rendering-chebotko-logical.md', 'chebotko-logical', 'Chebotko logical model: table cards with one row for each column (name and type, then K, C up, C down or S in a marker cell as wide as its text) and the queries the table serves under the rows, every size following the text.'),
        ('rendering-fishbone.md', 'fishbone', 'Fishbone (cause and effect) diagrams.'),
        ('rendering-trees.md', 'trees', 'Organisation, work breakdown, family, fault and event trees, and event modeling.'),
        ('rendering-mindmap.md', 'mindmap', 'Mind maps: topics, branches and context.'),
        ('rendering-rack.md', 'rack', 'Rack elevations: the unit scale and the devices pinned on it.'),
        ('rendering-chart-common.md', 'chart-common', 'Data charts, the common part: records, bindings, plot, axes and legend.'),
        ('rendering-chart-bar.md', 'chart-bar', 'Bar charts: grouped, stacked, percent, top-k and error intervals.'),
        ('rendering-chart-line.md', 'chart-line', 'Line, area and point charts: gaps, trends and layers.'),
        ('rendering-chart-pie.md', 'chart-pie', 'Pie, donut, funnel and gauge charts.'),
        ('rendering-chart-radar.md', 'chart-radar', 'Radar, parallel-coordinate and candlestick charts.'),
        ('rendering-chart-quality.md', 'chart-quality', 'Histogram, Pareto and waterfall charts (the quality transforms).'),
        ('rendering-chart-samples.md', 'chart-samples', 'Sample charts: histogram, density, Q–Q and quantile dots.'),
        ('rendering-chart-distributions.md', 'chart-distributions', 'Distribution charts: box, violin, dot plot and beeswarm.'),
        ('rendering-chart-hierarchy.md', 'chart-hierarchy', 'Hierarchy charts: treemap, trees, sunburst, circle packing and packed bubbles.'),
        ('rendering-chart-links.md', 'chart-links', 'Link charts: Sankey, arc, force and edge bundle.'),
        ('rendering-chart-dense.md', 'chart-dense', 'Dense charts: heatmap, density heatmap, calendar and word cloud.'),
        ('rendering-chart-extruded.md', 'chart-extruded', 'Extruded charts: the depth of bars, areas, pies, donuts and treemaps.'),
        ('rendering-matrices.md', 'matrices', 'Matrices: RACI, CRUD, relationships, heatmap, strategy matrices and story maps.'),
        ('rendering-timelines.md', 'timelines', 'Timelines: bars, milestones, time zones, fiscal and business calendars, dependencies.'),
        ('rendering-maps.md', 'maps', 'Maps: outlines, symbols and choropleths, projections, the antimeridian and the horizon.'),
        ('rendering-panels.md', 'panels', 'Panels and canvases: the grid, the canvases, pyramid, Venn, journey and composed panels.'),
        ('rendering-grid.md', 'grid', 'The grid: sizes, wrapping, header, alignment, stripes and overrides, as set by the file.')]),
    ('Reference tables', [
        ('reference/shapes.md', 'reference-shapes', 'The reference geometry of every element shape, drawn by the reference code.'),
        ('reference/roles.md', 'reference-roles', 'Every element and relation role with its drawing.'),
        ('reference/marks.md', 'reference-marks', 'The end marks of connectors.')]),
]
RENDERING_FLAT = [(file, slug_, text) for _, items in RENDERING for file, slug_, text in items]
RENDERING_PAGES = {file: slug_ + '.html' for file, slug_, _ in RENDERING_FLAT}
RENDERING_PAGES['conformance/README.md'] = 'conformance.html'


def rendering_link(value, is_link=False):
    """The page for a chapter file named in the text (as code or as a link target), else nothing."""
    name = re.sub(r'^(?:\./|\.\./)*(?:standard/presentation/)?', '', value.strip())
    if name in RENDERING_PAGES:
        return RENDERING_PAGES[name]
    if re.fullmatch(r'[\w-]+\.md', name) and name in RENDERING_PAGES:
        return RENDERING_PAGES[name]
    base = name.rsplit('/', 1)[-1]
    for file, target in RENDERING_PAGES.items():
        if file.rsplit('/', 1)[-1] == base and re.fullmatch(r'(?:[\w-]+/)?[\w-]+\.md', name):
            return target
    if is_link:
        if value.startswith('standard/') or value.endswith('.md'):
            return BLOB + re.sub(r'^(?:\./|\.\./)+', '', value) if value.startswith('standard/') else None
        return None
    return None


def rendering_markdown(path):
    return markdown_html.Renderer(rendering_link).render(path.read_text(encoding='utf-8'), demote=0)


def split_title(html):
    """The chapter's first heading becomes the page title; the rest of the chapter is the body."""
    m = re.match(r'\s*<h1 id="[^"]*">(.*?)</h1>', html, re.S)
    return (m.group(1), html[m.end():]) if m else ('Rendering specification', html)


def pager(position):
    previous = RENDERING_FLAT[position - 1] if position > 0 else None
    following = RENDERING_FLAT[position + 1] if position + 1 < len(RENDERING_FLAT) else None
    parts = ['<p><a href="index.html">&uarr; The rendering specification</a></p>']
    if previous:
        parts.append(f'<p>Previous: <a href="{previous[1]}.html">{esc(previous[2].rstrip("."))}</a></p>')
    if following:
        parts.append(f'<p>Next: <a href="{following[1]}.html">{esc(following[2].rstrip("."))}</a></p>')
    return '<nav class="pager" aria-label="Chapters">' + ''.join(parts) + '</nav>'


for position, (file, slug_, summary) in enumerate(RENDERING_FLAT):
    title_html, body_html = split_title(rendering_markdown(PRESENTATION / file))
    source = BLOB + 'standard/presentation/' + file
    standard_page(f'standard/rendering/{slug_}.html', re.sub(r'<[^>]+>', '', title_html),
         '<p><a href="index.html">&larr; The rendering specification</a></p>' + heading(title_html, esc(summary), 'Rendering specification') +
         body_html + f'<p class="meta">This chapter is <a href="{esc(source)}"><code>standard/presentation/{esc(file)}</code></a> in the repository, and is checked against the reference code by the project&rsquo;s tests.</p>' + pager(position),
         'Draft for review', f'Rendering specification, chapter {position + 1} of {len(RENDERING_FLAT)}')

_cases = json.loads((CONFORMANCE / 'cases.json').read_text())
_readme_html = markdown_html.Renderer(rendering_link).render((CONFORMANCE / 'README.md').read_text(encoding='utf-8'))
_title_html, _readme_body = split_title(_readme_html)
_index_html = markdown_html.Renderer(rendering_link).render((CONFORMANCE / 'index.md').read_text(encoding='utf-8'))
_index_table = _index_html[_index_html.index('<div class="table-scroll">'):]
standard_page('standard/rendering/conformance.html', 'Rendering conformance set',
     '<p><a href="index.html">&larr; The rendering specification</a></p>' + heading('Rendering conformance set', f'{_cases["count"]} small SBN files, the scene the reference code draws from each, and the width of every measured string in Inter.', 'Rendering specification') +
     _readme_body + '<h2>The cases</h2>' + _index_table +
     f'<p class="meta">The files are in <a href="{TREE}standard/conformance"><code>standard/conformance</code></a> in the repository: the SBN files, the scenes, <code>widths.json</code> and the generator.</p>' +
     '<nav class="pager" aria-label="Chapters"><p><a href="index.html">&uarr; The rendering specification</a></p></nav>', 'Draft for review', 'Rendering specification, conformance set')

_groups = ''.join('<section><h2>' + esc(group) + '</h2><div class="grid">' + ''.join(card(slug_ + '.html', esc(re.sub(r'<[^>]+>', '', split_title(rendering_markdown(PRESENTATION / file))[0])), esc(summary)) for file, slug_, summary in items) + '</div></section>' for group, items in RENDERING)
standard_page('standard/rendering/index.html', 'The rendering specification',
     heading('Draw the same graphic from the same SBN.', 'The rendering specification says, in plain language with the arithmetic, how every element, connector, label and layout is drawn, so that two programs with no shared code produce the same picture.', 'Standard') +
     '<section><h2>How it is written</h2><ul><li>Each chapter is <strong>checked against the reference code</strong>: its worked examples are recomputed by a test, and the generated tables are regenerated and compared, so a chapter cannot drift from the viewer.</li>'
     '<li>The numbers are in <strong>logical pixels</strong>; text is measured in <strong>Inter</strong>, the standard font, and the specification says exactly how.</li>'
     '<li>Each chapter ends with the <strong>open points</strong> it leaves for decision. It is a draft for review, not yet a final standard. See <a href="../index.html#stability">what is stable</a>.</li></ul></section>' +
     f'<section><h2>The conformance set</h2><p>A program can test itself: <a href="conformance.html">{_cases["count"]} cases</a>, each a small SBN file with the scene the reference code draws, and the width of every measured string in Inter.</p></section>' +
     _groups + '<section><h2>Related</h2><ul><li><a href="../index.html">The SBN standard</a></li><li><a href="../../reference/properties.html">Property and default codex</a></li><li><a href="../../icons/index.html">Icons</a></li></ul></section>', 'Draft for review', 'Rendering specification', numbered=True)

# Tools page: the four tools as stages of one workflow (website review, 2026-12-29). Order is Convert, Design, Verify, View; a visitor can start at any stage.
def _tool_stage(number, name, start_when, text, shot, shot_alt, href, button):
    return (f'<div class="pg-stage" role="listitem"><a class="pg-stage-shot" href="{href}" tabindex="-1" aria-hidden="true"><img src="../assets/tools/{shot}" width="1280" height="720" loading="lazy" alt=""></a>'
            f'<div class="pg-stage-text"><p class="pg-tstep"><span>Step {number}</span> {start_when}</p><h2>{name}</h2><p>{text}</p>'
            f'<p class="pg-shot-note">Screenshot: {shot_alt}</p><a class="cta primary" href="{href}">{button}</a></div></div>')

page('tools/choose.html','Tools',heading('Choose a tool.','Four tools share one file format and one look. Each runs in your browser; nothing is uploaded. They work as one flow, from an old diagram to a checked, finished one. Start at any step.','Tools')
    + '<div class="pg-tools"><div class="pg-flow" role="list" aria-label="The four tools as steps of one workflow">'
    + _tool_stage(1, 'Converter', 'Start here if your diagram is in another tool.', 'Turns a Mermaid, Graphviz, PlantUML, Structurizr, BPMN, GraphML, draw.io, IDS, event-log or BCF file into SBN text. It lists what it had to approximate.', 'converter.webp', 'the converter after turning a Mermaid flowchart into SBN.', '../download/sbn-converter.html', 'Open the converter')
    + '<span class="pg-arrow" aria-hidden="true"></span>'
    + _tool_stage(2, 'Visual designer', 'Start here to make or change a diagram.', 'Lets you edit the picture or the SBN text, and shows both together. It also keeps the history of your changes.', 'designer.webp', 'the designer with an example diagram.', 'index.html?mode=design', 'Open the designer')
    + '<span class="pg-arrow" aria-hidden="true"></span>'
    + _tool_stage(3, 'Verifier', 'Start here to check a file.', 'Reads an SBN file on its own and reports each problem in the source, the properties, the references and the meaning.', 'verifier.webp', 'the verifier after checking an example file.', 'index.html?mode=verify', 'Open the verifier')
    + '<span class="pg-arrow" aria-hidden="true"></span>'
    + _tool_stage(4, 'Viewer', 'Start here to read a finished file.', 'Shows an SBN file and lets you move around it, inspect its source and save a picture. It never changes the file.', 'viewer.webp', 'the viewer with an example diagram.', 'index.html?mode=view', 'Open the viewer')
    + '</div><p class="pg-tools-note">The tools look different because they do different jobs: the designer needs many controls and the viewer needs few. They share their fonts, colours, icons and words. From the bar at the top of each tool you can switch to the others.</p>'
    + '<p>To keep a tool on your computer, or to run it offline, see <a href="../download/index.html">Download</a>. <a href="../guide/bring-your-diagrams.html">All the formats the converter reads</a>.</p></div>',active='Tools')
# The website described in SBN (website review 10.3). The sources and their drawings are in website/examples/site/; the drawings are made with
# tooling/website/render-site-model.mjs and committed beside the sources.
_SITE_MODEL = [('site-structure', 'Pages and menus', 'The five menus and the pages in each. The tree reads from left to right.', 'A tree of the website: the SBN website, its five menus (Explore, Learn, Develop, Standard and Tools) and the pages under each menu.'),
               ('page-layouts', 'Page layouts', 'Six kinds of page layout, and which pages use which. This is the author’s reading of the pages, so a page can move to another layout.', 'A map joining six page layouts (Landing, Gallery, Learning, Reference, Application and Distribution) to the pages that use them.'),
               ('identities', 'The three identities', 'The website speaks to three kinds of visitor: people who look, people who make and people who build on the standard.', 'A mind map of the SBN website with three branches, Visual Library, Design Studio and Open Standard, and their pages.')]
_site_model_body = heading('This website is described in SBN.', 'Three pictures of this website, each drawn by the SBN viewer from a small SBN file. The file is shown under its picture.', 'Site model') + '<div class="pg-model"><p class="pg-model-note">This website is described in SBN. The pictures are made from the files in <code>examples/site/</code>, and the SBN verifier accepts each file. The pages listed here are the plan for the menus; they may not all exist yet.</p>'
for _stem, _title, _text, _alt in _SITE_MODEL:
    _source = (SITE / 'examples/site' / (_stem + '.sbnd')).read_text(encoding='utf-8')
    _site_model_body += f'<section class="pg-model-pic"><h2>{_title}</h2><p>{_text}</p><figure><img src="../examples/site/{_stem}.svg" alt="{esc(_alt)}"></figure><p><a href="../examples/site/{_stem}.sbnd" download>Download {_stem}.sbnd</a> &middot; <a href="../examples/site/{_stem}.svg">Open the picture</a></p><pre class="pg-model-src" tabindex="0"><code data-sbn-no-i18n>{esc(_source)}</code></pre></section>'
_site_model_body += '</div>'
page('site-model/index.html', 'Site model', _site_model_body, active='')

# The design-system page (item 10): the colour tokens (filled in from the live theme by design-system.js), the other tokens, and the six layouts.
_COLOUR_TOKENS = [('bg', 'Page'), ('surface', 'Raised surface'), ('input', 'Controls and code'), ('text', 'Text'), ('muted', 'Secondary text'), ('border', 'Border'),
                  ('border-strong', 'Strong border'), ('brand', 'Brand'), ('link', 'Links'), ('focus', 'Focus ring'), ('selection', 'Selection')]
_STEPS = [('--step--1', 'Small print', '.85rem'), ('--step-0', 'Body text', '1rem'), ('--step-1', 'Lead text', '1.25rem'), ('--step-2', 'Section heading', '1.6rem'),
          ('--step-3', 'Page section title', '2.1rem'), ('--step-4', 'Page title', '2.8rem'), ('--step-5', 'Home headline', '3.9rem')]
_SPACES = [('--space-1', '.25rem'), ('--space-2', '.5rem'), ('--space-3', '.75rem'), ('--space-4', '1rem'), ('--space-5', '1.5rem'), ('--space-6', '2.25rem'), ('--space-7', '3.5rem')]
_design_body = heading('The design system.', 'The colours, sizes and page layouts every page of this site is made from. A page picks a step from these lists instead of inventing a number, so the whole site changes together.', 'Develop')
_design_body += '<section id="colour"><h2>Colour</h2><p>Eight themes set the same eleven names. The swatches show the theme you are using now; change the theme in the header to see them change. The contrast of every pair is checked by a test.</p><div class="ds-grid" data-ds-colours>'
_design_body += ''.join(f'<div class="ds-swatch"><div class="chip" style="background:var(--{n})"></div><p>{esc(label)}<code>--{n}</code><code data-ds-value="--{n}"></code></p></div>' for n, label in _COLOUR_TOKENS)
_design_body += '</div></section><section id="type"><h2>Type</h2><p>One family, Inter, in a seven-step scale. Headings use weight 600; text uses 400.</p><div class="ds-type">'
_design_body += ''.join(f'<div><code>{n} · {size}</code><span style="font-size:var({n})">{esc(label)}</span></div>' for n, label, size in _STEPS)
_design_body += '</div></section><section id="space"><h2>Spacing</h2><div class="ds-space">'
_design_body += ''.join(f'<div><code>{n} · {size}</code><i style="width:var({n})"></i></div>' for n, size in _SPACES)
_design_body += '</div></section><section id="shape"><h2>Corners and widths</h2><p>Corners are small: 3, 4 and 8 pixels. Page widths: narrow 56rem, reading 72rem, wide 90rem. Running text never runs wider than 72 characters.</p><div class="ds-radius"><span style="border-radius:var(--radius-1)">3px</span><span style="border-radius:var(--radius-2)">4px</span><span style="border-radius:var(--radius-3)">8px</span></div></section>'
_design_body += '<section id="layouts"><h2>Page layouts</h2><p>Every page has one of six layouts, set as <code>data-layout</code> on the page. The map of which page uses which is drawn in SBN on <a href="../site-model/index.html">the site model page</a>.</p><div class="ds-layouts">'
_design_body += ''.join(f'<article><h3>{esc(name)}</h3><p>{esc(what)}</p><p class="muted">{esc(pages)}</p><span class="layout-chip">data-layout="{key}"</span></article>' for key, (name, what, pages) in LAYOUTS.items())
_design_body += '</div></section>'
page('design/index.html', 'The design system', _design_body, active='', scripts=('assets/design-system.js',))

# Which interface languages the owner has signed off and which still await review, written from the manifest (the language menu no longer says "draft").
_LANGUAGE_NAMES_EN = {'cs': 'Czech', 'de': 'German', 'es': 'Spanish', 'fr': 'French', 'hi': 'Hindi', 'id': 'Indonesian', 'it': 'Italian', 'ja': 'Japanese', 'ko': 'Korean', 'pa': 'Punjabi', 'pl': 'Polish', 'pt-BR': 'Brazilian Portuguese', 'ru': 'Russian', 'sv': 'Swedish', 'zh-Hans': 'Simplified Chinese', 'zh-Hant': 'Traditional Chinese'}
def _languages_status_section():
    entries = json.loads((ROOT / 'project/sbn/assets/languages/manifest.json').read_text(encoding='utf-8'))['languages']
    assert {e['locale'] for e in entries} == set(_LANGUAGE_NAMES_EN), 'every interface language needs its English name in _LANGUAGE_NAMES_EN'
    def join_names(names):
        return names[0] if len(names) == 1 else ', '.join(names[:-1]) + ' and ' + names[-1]
    signed = sorted(_LANGUAGE_NAMES_EN[e['locale']] for e in entries if not e.get('draft'))
    waiting = sorted(_LANGUAGE_NAMES_EN[e['locale']] for e in entries if e.get('draft'))
    if not signed:
        return '<section><h2>Interface languages</h2><p>Every translation is a draft. It was made by a machine, and no person who speaks the language has reviewed it yet. If a text is wrong or hard to read, please <a href="../contact/index.html">tell us</a>.</p></section>'
    return '<section><h2>Interface languages</h2><p>' + join_names(signed) + ' have been signed off. ' + (join_names(waiting) + ' are machine drafts that still await review.' if waiting else '') + '</p></section>'

# Download page, divided by what the visitor wants to do (website review, 2026-12-29). Sizes are read from the files in website/download at build time.
def _file_size(name):
    return (SITE / 'download' / name).stat().st_size


def _human_size(count):
    if count < 1024:
        return f'{count} bytes'
    if count < 1024 * 1024:
        return f'{count / 1024:.0f} KB'
    return f'{count / 1024 / 1024:.1f} MB'


_PACKAGE_VERSION = json.loads((ROOT / 'package.json').read_text())['version']
_VERSION_TEXT = f'{_PACKAGE_VERSION} (staging build), file format sbnd_v1.00'
_LICENCE_TOOLS = '<a href="../license/index.html#tools">GPL-2.0-or-later</a>'
_LICENCE_NOTATION = '<a href="../license/index.html#notation">PostgreSQL License</a>'


def _pack(name, text, size, kind, audience, needs, actions, licence=None):
    """One download, with the same six facts every time: version, file type, size, who it is for, licence, what it needs."""
    facts = [('Version', _VERSION_TEXT), ('File type', kind), ('Size', size), ('For', audience), ('Licence', licence or _LICENCE_TOOLS), ('Needs', needs)]
    # A size is a number read from the file, not text to translate; the button that carries it is keyed with {size} in its place.
    number = re.compile(r'\d[\d.]* (?:MB|KB|bytes)')
    cell = lambda k, v: f'<dd data-sbn-no-i18n>{v}</dd>' if k == 'Size' and number.fullmatch(v) else f'<dd>{v}</dd>'
    found = number.search(actions)
    holder = f' data-sbn-params="{esc(json.dumps({"size": found.group(0)}))}"' if found else ''
    return (f'<article class="pg-pack"><h3>{name}</h3><p>{text}</p><dl class="pg-meta">' + ''.join(f'<div><dt>{k}</dt>{cell(k, v)}</div>' for k, v in facts) + f'</dl><p class="pg-pack-actions"{holder}>{actions}</p></article>')


def _intent(anchor, want, title, intro, body):
    return f'<section class="pg-intent" id="{anchor}"><p class="pg-want">I want to {want}</p><h2>{title}</h2><p class="pg-intro">{intro}</p><div class="pg-packs">{body}</div></section>'


_UTILITIES = [('sbn-viewer.html', 'SBN viewer', 'Read-only viewing, navigation, source inspection and supported snapshot capture.', 'People who read diagrams'),
              ('sbn-visual-designer.html', 'SBN visual designer', 'The viewer plus authorized visual and source editing, history and lifecycle actions.', 'People who make diagrams'),
              ('sbn-verifier.html', 'SBN verifier', 'Independent source, property, reference and semantic diagnostics.', 'People who check files'),
              ('sbn-converter.html', 'SBN converter', 'Turn a file from another tool (Mermaid, Graphviz, PlantUML, Structurizr, BPMN, GraphML, draw.io, IDS or an event log) into SBN text, with a report of what was approximated. Separate from the viewer and designer.', 'People moving diagrams from another tool')]
_INTENTS = [('use-now', 'Use SBN immediately', 'Open the browser tools'), ('use-offline', 'Use SBN offline', 'Complete offline package'), ('standalone', 'Use a standalone application', 'Individual HTML utilities'),
            ('convert', 'Convert existing diagrams', 'Browser or command-line converter'), ('embed', 'Embed SBN into software', 'JavaScript modules'), ('develop', 'Develop SBN itself', 'Repository and build instructions')]
_FACADES = [('sbn-viewer.js', 'Viewer module'), ('sbn-visual-designer.js', 'Designer module'), ('sbn-verifier.js', 'Verifier module')]

_download_body = (heading('Choose how to run SBN.', 'The free pre-release reference implementation: viewer, designer and verifier. Choose modular tools or complete single-file utilities. Every adopted profile is supported.', 'Download') + f'<p class="open-note">{W("web.open.note.download")}</p>' + STATUS_NOTE
    + '<div class="pg-download"><nav class="pg-intents" aria-label="What do you want to do?"><h2>I want to&hellip;</h2><ul>' + ''.join(f'<li><a href="#{a}"><strong>{w}</strong><span>{t}</span></a></li>' for a, w, t in _INTENTS) + '</ul></nav>'
    + _intent('use-now', 'use SBN immediately', 'Open the browser tools', 'Nothing to download. The tools run in this browser, and your files are not uploaded.',
        _pack('Browser tools', 'The viewer, designer and verifier on this website, and the converter. Reload the page and they are ready.', 'No download', 'Web pages (HTML and JavaScript)', 'Anyone', 'A current web browser',
              '<a class="cta primary" href="../tools/choose.html">Choose a tool</a> <a class="cta light" href="../tools/index.html?mode=design">Open the designer</a>'))
    + _intent('use-offline', 'use SBN offline', 'Complete offline package', 'One ZIP folder. Extract it, then open the HTML file you need. Keep its chunks and resource files together.',
        _pack('Offline package (modular tools)', 'Viewer, designer and verifier as one folder, with the diagram families that load only when a document needs them. The <a href="../docs/modular.html">modular deployment notes</a> explain how it fits together.', _human_size(_file_size('sbn-modular.zip')), 'ZIP archive of HTML and JavaScript files',
              'Anyone, and teams that cannot use the network', 'A current web browser. No server and no network once extracted',
              '<a class="cta primary" href="sbn-modular.zip" download>Download the ZIP</a> <a class="cta light" href="modular/viewer.html">Viewer</a> <a class="cta light" href="modular/designer.html">Designer</a> <a class="cta light" href="modular/verifier.html">Verifier</a>'))
    + _intent('standalone', 'use a standalone application', 'Individual HTML utilities', 'Each tool is one file that opens straight from your disk.',
        ''.join(_pack(n, t, _human_size(_file_size(f)), 'Single HTML file', who, 'A current web browser', f'<a class="cta primary" href="{f}" download>Download {_human_size(_file_size(f))}</a> <a class="cta light" href="{f}">Open it here</a>') for f, n, t, who in _UTILITIES))
    + _intent('convert', 'convert existing diagrams', 'Browser or command-line converter', 'The same converters work in a web page and on the command line. Both give SBN text and a report of what was approximated or left out.',
        _pack('Converter in the browser', 'Choose the format, paste the text or open the file, and press Convert. Nothing is uploaded.', _human_size(_file_size('sbn-converter.html')), 'Single HTML file', 'People moving diagrams from another tool', 'A current web browser',
              '<a class="cta primary" href="sbn-converter.html">Open the converter</a> <a class="cta light" href="sbn-converter.html" download>Download it</a>')
        + _pack('Converter on the command line', f'One file with no dependencies. It reads {NUMBER_WORDS[len(CONVERTERS)]} formats and writes SBN back out as IDS, event-log CSV, XES or BCF.', _human_size(_file_size('sbn-convert.mjs')), 'JavaScript module (sbn-convert.mjs)', 'People who convert many files or script it', 'Node 18 or newer. No other packages',
              '<a class="cta primary" href="sbn-convert.mjs" download>Download sbn-convert.mjs</a>')
        + '<div class="pg-more"><p>Try <code>node sbn-convert.mjs mermaid diagram.mmd &gt; diagram.sbnd</code> (you can leave out the format when the file name ends in <code>.mmd</code>, <code>.gv</code>, <code>.puml</code>, <code>.dsl</code>, <code>.bpmn</code>, <code>.graphml</code>, <code>.drawio</code>, <code>.ids</code> or <code>.xes</code>; the formats are <code>mermaid</code>, <code>dot</code>, <code>plantuml</code>, <code>structurizr</code>, <code>bpmn</code>, <code>graphml</code>, <code>drawio</code>, <code>ids</code>, <code>csv-events</code> and <code>xes</code>; <code>--to ids|csv-events|xes</code> writes SBN text out as that format); the report goes to standard error, and <code>--list</code> shows what each format reads. <code>--help</code> shows all the options and <code>--version</code> the version. The exit code is 0 when it converted, 1 when nothing converted, 2 for wrong use and 3 when a file could not be read or written.</p><p><a href="../guide/bring-your-diagrams.html">A guide for each format</a> &middot; <a href="../guide/embed.html">Put a diagram on your page</a></p></div>')
    + _intent('embed', 'embed SBN into software', 'JavaScript modules', 'Use these facades together with the shared <code>modules/</code> directory. Downloading only a facade does not include its dependencies.',
        ''.join(_pack(n, f'Entry file for the {f.split("-", 1)[1].rsplit(".", 1)[0].replace("-", " ")} API.', _human_size(_file_size(f)), 'JavaScript module (ES module)', 'Developers', 'The shared modules/ directory (see the embedding page) and a browser or bundler that loads ES modules', f'<a class="cta primary" href="{f}" download>Download {f}</a>') for f, n in _FACADES)
        + _pack('Converter pack for the designer', 'An optional pack. Keep <code>sbn-convert.js</code> and its <code>convert/pack.js</code> beside a designer page and its <em>From Mermaid…</em> command works. Without them the designer simply says the pack was not found.', _human_size(_file_size('sbn-convert.js') + _file_size('convert/pack.js')), 'Two JavaScript files', 'Developers who host the designer', 'A designer page to sit beside',
              '<a class="cta primary" href="sbn-convert.js" download>Download sbn-convert.js</a> <a class="cta light" href="convert/pack.js" download>Download convert/pack.js</a>')
        + '<div class="pg-more"><p><a href="../docs/embedding.html">Embedding instructions</a> &middot; <a href="../gallery/index.html">Converted example sources</a></p></div>')
    + _intent('develop', 'develop SBN itself', 'Repository and build instructions', 'The source, the build and the tests are in the public repository. Its README and CONTRIBUTING files explain how to build and how to contribute.',
        _pack('Source repository', 'The notation, the standard, the tools and this website, with their history.', 'Not a download: clone it with Git', 'Git repository', 'Contributors', 'Git, Node and Python 3 (the repository files give the versions)',
              f'<a class="cta primary" href="{PUBLIC_PROJECT}">Open the repository</a> <a class="cta light" href="../docs/index.html">Developer guide</a>', _LICENCE_TOOLS + ' for the tools, ' + _LICENCE_NOTATION + ' for the notation')
        )
    + '</div>' + _languages_status_section()
    + '<section><h2>Saving your work</h2><p>The designer returns edited source for download. The browser’s download action controls where it is stored. Opening the viewer or verifier does not alter your original file.</p><p>The SBN tools are a pre-release reference implementation, free for general public use under <a href="../license/index.html#tools">GPLv2 or later</a>, and the notation is under the PostgreSQL License. No Weaver subscription is required. Keep the <a href="LICENSE">licence text</a>, <a href="NOTICE.md">notices</a> and third-party resource licences with redistributed copies. Visit the <a href="https://github.com/scratchbird-software-inc/ScratchBird-Notation">public SBN project</a> for source and contributions.</p></section>')
page('download/index.html', 'Download', _download_body, active='Download')

(SITE / 'license').mkdir(parents=True, exist_ok=True)
for name in ['LICENSE', 'NOTICE.md']:
    copyfile(ROOT / 'project/sbn' / name, SITE / 'license' / name)
copyfile(ROOT / 'standard/LICENSE', SITE / 'license' / 'STANDARD-LICENSE.txt')
copyfile(ROOT / 'docs/LICENSE', SITE / 'license' / 'DOCS-LICENSE.txt')
page('license/index.html','Licence and sponsorship',heading('Free and open.','The SBN notation is open for everyone. The SBN tools are free software under GPL version 2 or later.','Licence & sponsorship') + f'<section class="open-summary">{W("web.licence.summary.title", "h2")}<ul><li>{W("web.licence.summary.notation")}</li><li>{W("web.licence.summary.tools")}</li><li>{W("web.licence.summary.own")}</li></ul><p class="muted">{W("web.licence.summary.note")}</p></section>' + '''
<section id="notation"><h2>The SBN notation</h2><p>The notation is free and open. Anyone may use it, copy it, change it and build on it, for any purpose, with no fee and no agreement. Keep the copyright notice with it. It is under the <strong>PostgreSQL License</strong>.</p><p>This covers everything in the <code>standard</code> folder: the language, the rules for each diagram type, the contracts and the test cases.</p><p><a class="cta" href="STANDARD-LICENSE.txt" download>Read the PostgreSQL License</a></p></section>
<section id="tools"><h2>The SBN tools</h2><p>The viewer, visual designer and verifier, and the website’s own code, examples and gallery pictures, are free software under the <strong>GNU General Public License, version 2 or later</strong> (GPL-2.0-or-later). You may use, study, change and share them under that licence.</p><p><a class="cta" href="LICENSE" download>Read or download the GPLv2 licence</a> <a class="cta light" href="NOTICE.md">Copyright and notices</a> <a class="cta light" href="https://github.com/scratchbird-software-inc/ScratchBird-Notation">Public SBN project</a></p></section>
<section id="map"><h2>Which licence applies where</h2><div class="table-scroll"><table><thead><tr><th>Kind of file</th><th>Licence</th></tr></thead><tbody><tr><td>The notation (<code>standard/</code>)</td><td data-sbn-no-i18n>PostgreSQL License (<code>PostgreSQL</code>)</td></tr><tr><td>How to build and use SBN: the README files, <code>docs/</code> and the guide pages of this website</td><td data-sbn-no-i18n>PostgreSQL License (<code>PostgreSQL</code>)</td></tr><tr><td>The source code, the converters, the website code, the gallery pictures and the <code>.sbnd</code> sample files</td><td data-sbn-no-i18n>GPL-2.0-or-later (<code>GPL-2.0-or-later</code>)</td></tr><tr><td>Fonts, icons and other third-party artwork</td><td>Their own licences</td></tr></tbody></table></div><p>The text of the guide pages on this website is under the PostgreSQL License; the website’s code is under GPL-2.0-or-later. <a href="DOCS-LICENSE.txt" download>Read the documentation licence</a>.</p></section>
<section id="developers"><h2>Which licence matters to you</h2><p>The notation and the libraries have different licences. This decides what you need to check before you use SBN in your software.</p><div class="table-scroll"><table><thead><tr><th>You want to</th><th>What applies</th></tr></thead><tbody><tr><td>Write and share your own diagrams</td><td>Your text is yours. Icons and fonts in a picture keep their own licences.</td></tr><tr><td>Write your own reader, editor or converter from the standard</td><td>PostgreSQL License. Your program can use any licence you choose.</td></tr><tr><td>Run the SBN tools as they are</td><td>GPL-2.0-or-later. You may use them for any purpose, also at work.</td></tr><tr><td>Put the SBN libraries, or code copied from them, in software you give to others or on a web page that others open</td><td>GPL-2.0-or-later. It sets conditions on that software, also about its source code. Check them before you ship, above all if your software is closed source.</td></tr></tbody></table></div><p>The same rule holds however you get the libraries: as a download or, later, as npm packages.</p></section>
<section><h2>Make your own tools</h2><p>You are free to make your own tools that read, write or draw SBN, made for your own needs. The notation puts no limit on them, and they can use any licence you choose. If you copy code from the SBN tools, that code stays under the GPL.</p><p>SBN is sponsored by <a href="https://scratchbird.ca">ScratchBird Software Inc.</a>, through the Weaver project. SBN does not require a paid subscription, commercial account or server.</p><p>Copyright © ScratchBird Software Inc. and SBN contributors. SBN is supplied without warranty; each licence states its full terms.</p></section>
<section><h2>Part of the ScratchBird suite</h2><p><a href="https://scratchbird.ca">ScratchBird Software Inc.</a> sponsors SBN as part of its suite of systems software.</p><ul><li><a href="https://scratchbird.ca/weaver">Weaver</a> — the separate commercial platform for collaboration and connected design.</li><li><a href="https://scratchbird.ca/bird">ScratchBird CDE</a> — the suite’s Convergent Data Engine.</li><li><a href="https://scratchbird.ca/robin">SBStudio</a> — the suite’s open-source workbench for many database engines.</li></ul><p>SBN’s licences are separate from Weaver’s commercial terms. Weaver’s commercial services are optional and are not required to use SBN. Each other product retains its own licence.</p></section>
<section><h2>Fonts, icons and other third-party resources</h2><p>Bundled resources retain their own licences and attribution. The <a href="../icons/art.html">artwork catalogue</a> records the GPL, MIT and CC0/public-domain notices for its individual packs. The optional <a href="../download/sbn-fonts-LICENSES.txt">font licence collection</a> preserves the SIL Open Font License notices. These notices accompany the resources when redistributed.</p><p data-sbn-no-i18n>The Hindi and Punjabi interface fonts, Noto Sans Devanagari and Noto Sans Gurmukhi (Copyright 2022 The Noto Project Authors), are used under the SIL Open Font License 1.1 and load only when one of those two languages is chosen. Licence texts: <a href="../assets/fonts/NotoSansDevanagari-OFL.txt">Noto Sans Devanagari</a> and <a href="../assets/fonts/NotoSansGurmukhi-OFL.txt">Noto Sans Gurmukhi</a>.</p><p>Product names and standards references identify their respective projects and notation conventions; they do not imply endorsement or certification.</p></section>''',active='')

# Converters step 1: "Coming from Mermaid?" (owner decision 2026-12-05). The pairs are converter output, kept in
# step by a test, so the page never shows SBN the converter would not write.
mermaid_pairs = json.loads((CONTENT / 'from-mermaid.json').read_text())
page('guide/from-mermaid.html', 'Coming from Mermaid?', heading('Coming from Mermaid? Welcome.', 'Mermaid showed how pleasant it is to write a diagram as a few lines of text, and it inspired SBN. SBN goes further for system, data and business analysis. You can bring your Mermaid diagrams with you.', 'Guide')
    + '<section><h2>Convert a diagram</h2><p>The converters are a tool of their own, separate from the viewer and designer:</p><ul><li><strong>The converter page:</strong> open <a href="../download/sbn-converter.html">SBN converter</a>, paste your Mermaid text or open a <code>.mmd</code> file, and press Convert. You get SBN text and a short report of anything that was approximated or left out.</li><li><strong>The command line:</strong> <code>node sbn-convert.mjs mermaid diagram.mmd &gt; diagram.sbnd</code> (the file is on the <a href="../download/index.html">download page</a>; the report goes to standard error).</li><li><strong>In the designer:</strong> choose <strong>File › Import from Mermaid…</strong>. This uses the same converters when they sit beside the designer page.</li></ul>'
    + '<p>These Mermaid diagrams convert today. Developers can call <code>SBN.fromMermaid(text)</code>.</p>'
    + '<table><thead><tr><th>Mermaid</th><th>Becomes this SBN diagram type</th></tr></thead><tbody>' + ''.join('<tr><td>' + esc(a) + '</td><td><code>' + esc(b) + '</code></td></tr>' for a, b in [
        ('flowchart, graph', 'flow.documented@2'), ('sequenceDiagram', 'uml.sequence@2'), ('classDiagram', 'uml.structure@2'), ('stateDiagram, stateDiagram-v2', 'state.flat@1 or state.composite@1'), ('erDiagram', 'erd.crowfoot@1'),
        ('mindmap', 'mindmap.basic@1'), ('timeline', 'timeline.basic@1, or panels.basic@1 for free-text periods'), ('journey', 'panels.journey@1'), ('gantt', 'timeline.basic@1'), ('gitGraph', 'git.history@1'),
        ('pie, xychart-beta', 'chart.basic@1'), ('sankey-beta', 'chart.sankey@1'), ('quadrantChart', 'quadrant.chart@1'), ('radar-beta', 'chart.radar@1'), ('treemap-beta', 'chart.treemap@1'),
        ('block-beta', 'block.grid@1'), ('packet-beta', 'packet.layout@1'), ('requirementDiagram', 'sysml.requirements@1'), ('C4Context, C4Container, C4Component, C4Dynamic, C4Deployment', 'c4.context@1, c4.container@1, c4.component@1, c4.dynamic@1, c4.deployment@1')]) + '</tbody></table>'
    + '<p>Coming from Graphviz instead? See <a href="from-dot.html">Coming from Graphviz?</a>. Or from PlantUML? See <a href="from-plantuml.html">Coming from PlantUML?</a>. Or from Structurizr? See <a href="from-structurizr.html">Coming from Structurizr?</a>. Or from a BPMN tool? See <a href="from-bpmn.html">Coming from BPMN tools?</a>. Or from GraphML (yEd, Gephi, NetworkX)? See <a href="from-graphml.html">Coming from GraphML?</a>. Or from IDS, a CSV event log or XES? See <a href="from-ids.html">Coming from IDS?</a>, <a href="from-csv-events.html">Coming from an event log in CSV?</a> and <a href="from-xes.html">Coming from XES?</a>.</p><p>A few Mermaid diagram types have no SBN counterpart yet (<code>architecture-beta</code>, <code>kanban</code> and <code>zenuml</code>, for example). They are reported as not supported, never guessed.</p></section>'
    + '<section><h2>What carries over, and what changes</h2><ul><li><strong>Meaning carries over:</strong> every box, line, label, message, member and cardinality.</li><li><strong>Positions do not:</strong> SBN lays the diagram out itself, the same way every time.</li><li><strong>Styling is reported:</strong> Mermaid colours, classes and click links are listed in the report rather than copied, because SBN styles by diagram type and by your own settings.</li><li><strong>SBN may ask for more:</strong> a finished SBN flowchart, for example, needs every step to lead to an end. The report points out where a Mermaid diagram falls short.</li></ul></section>'
    + ''.join('<section><h2>' + esc(p['title']) + '</h2><div class="grid"><div><p class="eyebrow">Mermaid</p>' + code(p['mermaid']) + '</div><div><p class="eyebrow">SBN</p>' + code(p['sbn']) + '</div></div></section>' for p in mermaid_pairs)
    + '<section><h2>Icons and fonts</h2><p>Mermaid points to free icon and font sites. They work with SBN too: see <a href="free-fonts-and-icons.html">Free icons and fonts</a>.</p></section>',
    active='Guide')

# Coming from Graphviz? The DOT converter, with examples the converter itself wrote.
dot_pairs = json.loads((CONTENT / 'from-dot.json').read_text())
page('guide/from-dot.html', 'Coming from Graphviz?', heading('Coming from Graphviz? Welcome.', 'Graphviz DOT is a simple, much-loved way to write a graph as text. SBN reads it too, and turns it into a diagram that SBN lays out and checks.', 'Guide')
    + '<section><h2>Convert a graph</h2><p>The converters are a tool of their own: use the <a href="../download/sbn-converter.html">SBN converter</a> page (choose <strong>Graphviz DOT</strong>), or the command line: <code>node sbn-convert.mjs dot graph.gv &gt; graph.sbnd</code> (the file is on the <a href="../download/index.html">download page</a>; the report goes to standard error). The report lists everything that was approximated or left out, with its line.</p></section>'
    + '<section><h2>What a graph becomes</h2><ul><li><strong>A plain graph or digraph</strong> becomes a general SBN diagram (<code>sbn@1</code>): every node is a box with its label, every edge a connection with its label. A directed edge becomes a dependency arrow (source depends on target) and an undirected edge a plain <em>associated</em> line, because a DOT edge carries no meaning beyond its direction.</li><li><strong>A digraph that uses flowchart shapes</strong> (<code>diamond</code>, <code>cylinder</code>, <code>parallelogram</code>) becomes a documented flowchart (<code>flow.documented@2</code>), written by the same code as the Mermaid flowchart converter.</li><li><strong>Clusters</strong> (<code>subgraph cluster_…</code>) become groups. <code>rankdir</code> becomes the layout direction.</li><li><strong>Names, labels and subgraph ends</strong> are read the way DOT reads them: quoted names, <code>"a" + "b"</code>, <code>\\n</code> line breaks, <code>\\N</code>, HTML-like labels as plain text, and <code>a -&gt; {b c}</code>.</li><li><strong>Styling and layout are reported, not copied:</strong> colours, fonts, <code>rank=same</code>, ports, edge styles. SBN lays the diagram out itself, the same way every time.</li></ul><p>Only the first graph in a file is converted; a second one is reported.</p></section>'
    + ''.join('<section><h2>' + esc(p['title']) + '</h2><div class="grid"><div><p class="eyebrow">DOT</p>' + code(p['dot']) + '</div><div><p class="eyebrow">SBN</p>' + code(p['sbn']) + '</div></div></section>' for p in dot_pairs),
    active='Guide')

# Coming from PlantUML? The PlantUML converter, with examples the converter itself wrote.
plantuml_pairs = json.loads((CONTENT / 'from-plantuml.json').read_text())
page('guide/from-plantuml.html', 'Coming from PlantUML?', heading('Coming from PlantUML? Welcome.', 'PlantUML is one of the most widely used ways to write a diagram as text. SBN reads it too, and turns it into a diagram that SBN lays out and checks.', 'Guide')
    + '<section><h2>Convert a diagram</h2><p>The converters are a tool of their own: use the <a href="../download/sbn-converter.html">SBN converter</a> page (choose <strong>PlantUML</strong>), or the command line: <code>node sbn-convert.mjs plantuml diagram.puml &gt; diagram.sbnd</code> (the file is on the <a href="../download/index.html">download page</a>; the report goes to standard error; <code>--diagram 2</code> converts the second diagram of a file). The report lists everything that was approximated or left out, with its line.</p></section>'
    + '<section><h2>Which diagrams are read</h2><ul><li><strong>Behaviour:</strong> sequence, activity (new and old syntax), state, timing.</li><li><strong>Structure:</strong> class, object, entity (crow\'s foot), use case, component, deployment, network (nwdiag), C4.</li><li><strong>Outlines and data:</strong> mind map, WBS, Gantt, JSON, YAML, Chen ER, Salt wireframes, EBNF.</li></ul><p>A diagram kind SBN has no counterpart for (ArchiMate, ditaa, and a few others) is reported, never guessed.</p></section>'
    + '<section><h2>What carries over, and what changes</h2><ul><li><strong>Meaning carries over:</strong> every participant, message, class, member, state, transition, task and link.</li><li><strong>Positions do not:</strong> SBN lays the diagram out itself, the same way every time.</li><li><strong>Styling is reported:</strong> colours, <code>skinparam</code>, themes, sprites and links are listed in the report rather than copied, because SBN styles by diagram type and by your own settings.</li><li><strong>The preprocessor is not run:</strong> <code>!include</code>, <code>!if</code> and functions are reported. Simple <code>!define</code> names are expanded.</li></ul></section>'
    + ''.join('<section><h2>' + esc(p['title']) + '</h2><div class="grid"><div><p class="eyebrow">PlantUML</p>' + code(p['plantuml']) + '</div><div><p class="eyebrow">SBN</p>' + code(p['sbn']) + '</div></div></section>' for p in plantuml_pairs),
    active='Guide')

# Coming from Structurizr? The Structurizr DSL converter, with examples the converter itself wrote.
structurizr_pairs = json.loads((CONTENT / 'from-structurizr.json').read_text())
page('guide/from-structurizr.html', 'Coming from Structurizr?', heading('Coming from Structurizr? Welcome.', 'Structurizr is a popular way to describe a software architecture as text, once, and draw it at several levels. SBN reads its DSL too, and turns each view into a C4 diagram that SBN lays out and checks.', 'Guide')
    + '<section><h2>Convert a view</h2><p>The converters are a tool of their own: use the <a href="../download/sbn-converter.html">SBN converter</a> page (choose <strong>Structurizr DSL</strong>), or the command line: <code>node sbn-convert.mjs structurizr workspace.dsl &gt; view.sbnd</code> (the file is on the <a href="../download/index.html">download page</a>; the report goes to standard error; <code>--view 2</code> or <code>--view Containers</code> picks another view). A workspace holds several views of one model, and SBN converts one at a time. The report lists everything that was approximated or left out, with its line.</p></section>'
    + '<section><h2>What becomes what</h2><ul><li><strong>A system context view</strong> becomes an SBN system context diagram, a <strong>container view</strong> a container diagram (the system is the frame), a <strong>component view</strong> a component diagram (the container is the frame), a <strong>dynamic view</strong> a dynamic diagram with numbered steps, and a <strong>deployment view</strong> a deployment diagram with its nested nodes.</li><li><strong>Relationships between inner elements</strong> are drawn between the nearest drawn elements, as Structurizr does with its implied relationships.</li><li><strong>Tags</strong> named <code>External</code> or <code>Existing System</code> mark an external element; <code>Database</code> and <code>Queue</code> pick the matching shape.</li></ul></section>'
    + '<section><h2>What carries over, and what changes</h2><ul><li><strong>Meaning carries over:</strong> every person, system, container, component, deployment node, relationship, description and technology.</li><li><strong>Positions do not:</strong> SBN lays the diagram out itself, the same way every time.</li><li><strong>Styling is reported:</strong> <code>styles</code>, themes, branding and <code>autoLayout</code> are listed in the report rather than copied.</li><li><strong>Not run:</strong> <code>!include</code>, <code>!script</code>, <code>!plugin</code> and <code>!docs</code> are reported. <code>!constant</code> and <code>!identifiers hierarchical</code> are understood.</li></ul></section>'
    + '<section><h2>The workspace used below</h2>' + code(structurizr_pairs[0]['dsl']) + '</section>'
    + ''.join('<section><h2>' + esc(p['title']) + '</h2><div class="grid"><div><p class="eyebrow">Structurizr view ' + str(p['view']) + '</p><p>' + ['Context', 'Containers', 'Components', 'SignIn', 'LiveDeployment'][p['view'] - 1] + '</p></div><div><p class="eyebrow">SBN</p>' + code(p['sbn']) + '</div></div></section>' for p in structurizr_pairs),
    active='Guide')

# Coming from BPMN tools? The BPMN 2.0 XML converter, with examples the converter itself wrote.
bpmn_pairs = json.loads((CONTENT / 'from-bpmn.json').read_text())
page('guide/from-bpmn.html', 'Coming from BPMN tools?', heading('Coming from a BPMN tool? Welcome.', 'BPMN is the standard notation for business processes, and tools such as Camunda, Bizagi, Signavio and bpmn.io all save the same XML. SBN reads that file, keeps the layout you drew, and checks the result.', 'Guide')
    + '<section><h2>Convert a process</h2><p>The converters are a tool of their own: use the <a href="../download/sbn-converter.html">SBN converter</a> page (choose <strong>BPMN 2.0 XML</strong>), or the command line: <code>node sbn-convert.mjs bpmn process.bpmn &gt; process.sbnd</code> (the file is on the <a href="../download/index.html">download page</a>; the report goes to standard error; <code>--diagram 2</code> or <code>--diagram Process_2</code> picks another process or collaboration of the file). The report lists everything that was approximated or left out, with its line.</p></section>'
    + '<section><h2>What a BPMN file becomes</h2><ul><li><strong>A process or collaboration</strong> becomes a full SBN BPMN process diagram: pools and lanes, tasks and subprocesses (with loop, multi-instance and compensation markers), start, intermediate, boundary and end events with their triggers, the gateway types, data objects and stores, message flows, annotations and groups.</li><li><strong>A choreography</strong> and a <strong>conversation</strong> become the SBN choreography and conversation diagrams.</li><li><strong>Your layout is kept.</strong> Where the file records where each shape sits, SBN draws the shape there (pinned). A file with no layout is laid out by SBN.</li></ul></section>'
    + '<section><h2>What carries over, and what changes</h2><ul><li><strong>Meaning carries over:</strong> every flow node, flow, pool, lane, name, trigger and gateway type.</li><li><strong>Not carried:</strong> colours and fonts, label positions, the bends of each connection (SBN routes them itself), scripts, and vendor extensions such as <code>camunda:</code> and <code>zeebe:</code>. The report says so, once for each kind of thing.</li><li><strong>Task kinds</strong> (user task, service task, and so on) are written into the task&#39;s description, because SBN does not draw them differently.</li><li><strong>Repaired and reported:</strong> where a file does something SBN&#39;s BPMN rules do not allow (an error start event outside an event subprocess, a message flow inside one pool, a gateway that neither splits nor joins), the item is repaired truthfully or left out, and the report names it.</li><li><strong>Never fetched:</strong> a DOCTYPE or an external entity in the XML is ignored, never loaded.</li></ul></section>'
    + ''.join('<section><h2>' + esc(p['title']) + '</h2><div class="grid"><div><p class="eyebrow">BPMN 2.0 XML</p>' + code(p['bpmn']) + '</div><div><p class="eyebrow">SBN</p>' + code(p['sbn']) + '</div></div></section>' for p in bpmn_pairs),
    active='Guide')

# Coming from GraphML? The GraphML converter, with examples the converter itself wrote.
graphml_pairs = json.loads((CONTENT / 'from-graphml.json').read_text())
page('guide/from-graphml.html', 'Coming from GraphML?', heading('Coming from GraphML? Welcome.', 'GraphML is the XML file format for graphs. yEd, Gephi, NetworkX, igraph, Cytoscape and many other tools save it. SBN reads it, keeps the layout yEd drew, and checks the result.', 'Guide')
    + '<section><h2>Convert a graph</h2><p>The converters are a tool of their own: use the <a href="../download/sbn-converter.html">SBN converter</a> page (choose <strong>GraphML</strong>), or the command line: <code>node sbn-convert.mjs graphml graph.graphml &gt; graph.sbnd</code> (the file is on the <a href="../download/index.html">download page</a>; the report goes to standard error; <code>--graph 2</code> or <code>--graph H</code> picks another graph of the file). The report lists everything that was approximated or left out, with its line.</p></section>'
    + '<section><h2>What a graph becomes</h2><ul><li><strong>A graph</strong> becomes a general SBN diagram (<code>sbn@1</code>): every node is a box with its label, every edge a connection with its label. A directed edge becomes a dependency arrow (source depends on target) and an undirected edge a plain <em>associated</em> line, because a GraphML edge carries no meaning beyond its direction.</li><li><strong>Data you attached</strong> to a node (its weight, colour name, type, anything) becomes a small table on the node; data on an edge goes into its description.</li><li><strong>Groups</strong> (a node that holds a graph, as yEd folders and groups do) become groups, nested as in the file.</li><li><strong>yEd positions are kept:</strong> where the file records each shape&#39;s place and size (and each group&#39;s bounds), SBN draws it there (pinned); arrowheads and edge labels are kept too. A file with no positions is laid out by SBN.</li></ul></section>'
    + '<section><h2>What is left out</h2><ul><li><strong>Not carried:</strong> colours, fonts, line styles, the bends of each connection, ports, descriptions and links to other documents. The report says so, once for each kind of thing.</li><li><strong>Not drawn:</strong> hyperedges (an edge between more than two nodes), an edge from a node to itself, and an edge that ends at a group. Each is named in the report.</li><li><strong>Never fetched:</strong> a DOCTYPE or an external entity in the XML is ignored, never loaded.</li></ul></section>'
    + ''.join('<section><h2>' + esc(p['title']) + '</h2><div class="grid"><div><p class="eyebrow">GraphML</p>' + code(p['graphml']) + '</div><div><p class="eyebrow">SBN</p>' + code(p['sbn']) + '</div></div></section>' for p in graphml_pairs),
    active='Guide')

# Coming from draw.io? The draw.io converter, with examples the converter itself wrote.
drawio_pairs = json.loads((CONTENT / 'from-drawio.json').read_text())
page('guide/from-drawio.html', 'Coming from draw.io?', heading('Coming from draw.io? Welcome.', 'draw.io (diagrams.net) is the free diagram editor many of us started with. SBN reads its files, keeps your layout, and checks the result.', 'Guide')
    + '<section><h2>Convert a file</h2><p>The converters are a tool of their own: use the <a href="../download/sbn-converter.html">SBN converter</a> page (choose <strong>draw.io</strong>), or the command line: <code>node sbn-convert.mjs drawio diagram.drawio &gt; diagram.sbnd</code> (the file is on the <a href="../download/index.html">download page</a>; the report goes to standard error; <code>--diagram 2</code> or <code>--diagram "Page name"</code> picks another page of the file). Compressed and plain files both work. The report lists everything that was approximated or left out, with its line.</p></section>'
    + '<section><h2>What a draw.io file becomes</h2><ul><li><strong>A page</strong> becomes a general SBN diagram (<code>sbn@1</code>): every shape is a box with its label, every connector a connection with its label. A connector with an arrowhead becomes a dependency arrow (source depends on target), one with arrowheads at both ends two arrows, and one with none a plain <em>associated</em> line, because a draw.io connector carries no meaning beyond what you drew.</li><li><strong>Containers and swimlanes</strong> become groups, nested as in the file, with their bounds.</li><li><strong>Custom properties</strong> (the extra attributes you add with Edit Data) become a small table on the box; on a connector they go into its description.</li><li><strong>Your layout is kept.</strong> Each shape&#39;s place and size is written as pinned, so SBN draws it where you put it. A box that is smaller than SBN&#39;s box needs for a label is enlarged around the same centre, so in a tightly packed diagram neighbours can touch or overlap; the report says when it happened.</li><li><strong>Tables</strong> stay tables: a draw.io table becomes one box showing a real table (its title, a header row where the table has one, and a row for each record), so an entity diagram built from draw.io tables arrives as entities with their rows. A connector that ends at one row ends at the table, and the report says so.</li></ul></section>'
    + '<section><h2>What is left out</h2><ul><li><strong>Not carried:</strong> colours, fonts, line styles, rotation, shadows, the shape library a shape came from (every shape is drawn as a plain box), pictures (never decoded or written), the bends of each connector, links and tooltips. The report says so, once for each kind of thing.</li><li><strong>Not drawn:</strong> a connector that ends at a container (SBN cannot connect to a group), a connector with a loose end, and one that loops back to its own shape. Each is named in the report. Hidden shapes and layers are skipped.</li><li><strong>One page at a time:</strong> the other pages of the file are listed in the report.</li><li><strong>Never fetched:</strong> a DOCTYPE or an outside file in the XML is ignored, never loaded, and a compressed page that expands to an enormous size is refused.</li></ul></section>'
    + ''.join('<section><h2>' + esc(p['title']) + '</h2><div class="grid"><div><p class="eyebrow">draw.io</p>' + code(p['drawio']) + '</div><div><p class="eyebrow">SBN</p>' + code(p['sbn']) + '</div></div></section>' for p in drawio_pairs),
    active='Guide')

# Coming from IDS, CSV event logs and XES? The converters that also write SBN back out, with examples the converters themselves wrote.
ids_pairs = json.loads((CONTENT / 'from-ids.json').read_text())
page('guide/from-ids.html', 'Coming from IDS?', heading('Coming from IDS? Welcome.', 'IDS is the buildingSMART standard for saying which information a building model must contain. SBN reads it, draws the requirements, and can write them back out.', 'Guide')
    + '<section><h2>Convert a file</h2><p>Use the <a href="../download/sbn-converter.html">SBN converter</a> page (choose <strong>IDS 1.0</strong>), or the command line: <code>node sbn-convert.mjs ids requirements.ids &gt; requirements.sbnd</code>. To go the other way, <code>node sbn-convert.mjs --to ids requirements.sbnd --out requirements.ids</code> (or the <strong>Export</strong> section of the converter page). The report lists everything that was approximated or left out, with its line.</p></section>'
    + '<section><h2>What an IDS file becomes</h2><ul><li><strong>A specification</strong> becomes a block with its name, IFC version and identifier, and two columns: the applicability (which elements it is about) and the requirements.</li><li><strong>The six facets</strong> (entity, attribute, classification, property, material and part of) become cards with their values, and each requirement keeps its cardinality: required, optional or prohibited.</li><li><strong>Value restrictions</strong> (a list of allowed values, a pattern, a range) are written as plain text on the card. SBN does not interpret them.</li></ul></section>'
    + '<section><h2>What is left out</h2><ul><li><strong>Not carried:</strong> the file&#39;s author, date, copyright, purpose and milestone, the instructions on specifications and facets, links to classification systems, and any occurrence other than the usual one. The report says so.</li><li><strong>Not done:</strong> SBN checks no model against the requirements. A result is text and numbers somebody else supplied, and is not written into an IDS file.</li><li><strong>Limits:</strong> 20 specifications and 12 facets on each side of one specification; the rest is reported.</li></ul></section>'
    + ''.join('<section><h2>' + esc(p['title']) + '</h2><div class="grid"><div><p class="eyebrow">IDS</p>' + code(p['source']) + '</div><div><p class="eyebrow">SBN</p>' + code(p['sbn']) + '</div></div></section>' for p in ids_pairs),
    active='Guide')

csv_pairs = json.loads((CONTENT / 'from-csv-events.json').read_text())
page('guide/from-csv-events.html', 'Coming from an event log in CSV?', heading('Coming from an event log in CSV? Welcome.', 'Process-mining tools, workflow engines and spreadsheets can all export a table of events. SBN reads it as the events of a process diagram, and can write the events back out.', 'Guide')
    + '<section><h2>Convert a file</h2><p>Name the format, because a <code>.csv</code> file is never guessed: use the <a href="../download/sbn-converter.html">SBN converter</a> page (choose <strong>Event log (CSV)</strong>), or the command line: <code>node sbn-convert.mjs csv-events log.csv --view performance &gt; log.sbnd</code>. If your columns have unusual names, say which is which: <code>--map case=Order,activity=Task,time=Finished</code>. To go the other way, <code>node sbn-convert.mjs --to csv-events log.sbnd --out log.csv</code>.</p></section>'
    + '<section><h2>What a CSV log becomes</h2><ul><li><strong>The first row</strong> is the header. The case, activity, finish time and (if there is one) start time columns are found by their usual names, such as <code>Case ID</code>, <code>Activity</code>, <code>Timestamp</code> and <code>Start Time</code>, or by the names you give. Comma, semicolon or tab, quoted fields and a byte order mark are all read.</li><li><strong>One view</strong> of the type you ask for: process discovery (the default), process conformance or process performance, each holding every event as an object.</li><li><strong>Times</strong> are read as written (a space or T, seconds, fractions, Z or an offset) and written as SBN reads them, in UTC. An offset is converted, a time with no zone is taken as UTC, and both are reported.</li></ul></section>'
    + '<section><h2>What is left out</h2><ul><li><strong>Not carried:</strong> the resource column and every other column. An SBN event has a case, an activity, a finish time and a start time and nothing else.</li><li><strong>Cut and reported:</strong> an event with no case, no activity or a time that cannot be read (day-first and month-first dates are never guessed), and everything past 500 events, 60 cases or 30 activities.</li><li><strong>A model is not guessed:</strong> the conformance view also needs a model of states and steps, which a log does not contain. You write it in SBN.</li></ul></section>'
    + ''.join('<section><h2>' + esc(p['title']) + '</h2><div class="grid"><div><p class="eyebrow">CSV</p>' + code(p['source']) + '</div><div><p class="eyebrow">SBN</p>' + code(p['sbn']) + '</div></div></section>' for p in csv_pairs),
    active='Guide')

xes_pairs = json.loads((CONTENT / 'from-xes.json').read_text())
page('guide/from-xes.html', 'Coming from XES?', heading('Coming from XES? Welcome.', 'XES is the standard file format of process mining. ProM, pm4py, Disco and others read and write it. SBN reads it as the events of a process diagram, and can write the events back out.', 'Guide')
    + '<section><h2>Convert a file</h2><p>Use the <a href="../download/sbn-converter.html">SBN converter</a> page (choose <strong>XES event log</strong>), or the command line: <code>node sbn-convert.mjs xes log.xes --view discovery &gt; log.sbnd</code>. To go the other way, <code>node sbn-convert.mjs --to xes log.sbnd --out log.xes</code>.</p></section>'
    + '<section><h2>What an XES log becomes</h2><ul><li><strong>A trace</strong> is a case, named by its <code>concept:name</code>. An event&#39;s <code>concept:name</code> is its activity and its <code>time:timestamp</code> its finish time.</li><li><strong>Start and complete.</strong> A <code>lifecycle:transition</code> of <code>start</code> is paired with the next <code>complete</code> of the same activity in the same trace, and gives that event its start time. Any other transition, and a start with nothing after it, is reported and not carried.</li><li><strong>One view</strong> of the type you ask for: process discovery (the default), process conformance or process performance. Times are written in UTC.</li></ul></section>'
    + '<section><h2>What is left out</h2><ul><li><strong>Not carried:</strong> resources, costs and every other attribute of events, traces and the log, and classifiers other than the activity name. The report counts them.</li><li><strong>Limits:</strong> 500 events, 60 cases and 30 activities; the rest is cut and reported.</li><li><strong>Never fetched:</strong> a DOCTYPE or an outside file in the XML is ignored, never loaded.</li></ul></section>'
    + ''.join('<section><h2>' + esc(p['title']) + '</h2><div class="grid"><div><p class="eyebrow">XES</p>' + code(p['source']) + '</div><div><p class="eyebrow">SBN</p>' + code(p['sbn']) + '</div></div></section>' for p in xes_pairs),
    active='Guide')

# Coming from BCF? The BCF converter (both directions), with an example the converter itself wrote.
bcf_pairs = json.loads((CONTENT / 'from-bcf.json').read_text())
page('guide/from-bcf.html', 'Coming from BCF?', heading('Coming from BCF? Welcome.', 'BCF is the standard way BIM tools such as Revit, Solibri and BIMcollab pass issues to each other, as one zip file. SBN reads it, and writes it back.', 'Guide')
    + '<section><h2>Convert a file</h2><p>Use the <a href="../download/sbn-converter.html">SBN converter</a> page (choose <strong>BCF 3.0 issues</strong>, then <strong>Open file</strong>; a zip file cannot be pasted), or the command line: <code>node sbn-convert.mjs bcf issues.bcfzip &gt; issues.sbnd</code> (the file is on the <a href="../download/index.html">download page</a>; the report goes to standard error). The other way: <code>node sbn-convert.mjs --to bcf issues.sbnd --out issues.bcfzip</code>; a file is always written to <code>--out</code>, never to the screen. Nothing is uploaded.</p></section>'
    + '<section><h2>What a BCF package becomes</h2><ul><li><strong>Topics</strong> become topic cards in a BIM issues diagram (<code>bim.issues@1</code>), with their status, priority, type, assignee, due date, creator and creation time.</li><li><strong>Comments</strong> become the comment table, in time order. <strong>Referenced components</strong> (read from the viewpoint files) are listed by their IFC GUID, and <strong>snapshot</strong> file names and <strong>document</strong> names are kept as names.</li><li><strong>Times</strong> have no zone in SBN, so a time with an offset is converted to UTC.</li></ul></section>'
    + '<section><h2>What is left out</h2><ul><li><strong>Not carried:</strong> snapshot images, camera positions, component visibility and colours, labels, topic descriptions, stages, related topics and modified dates. The report lists each kind, with the file it came from and the file names.</li><li><strong>BCF 2.0 and 2.1</strong> are read as far as they match, with a note. SBN writes BCF 3.0 only.</li><li><strong>Writing BCF:</strong> topics, comments and document names are written; viewpoints and components are not, because a BCF viewpoint needs camera data SBN does not hold.</li><li><strong>Never trusted:</strong> a package that expands to an enormous size, has more than 2,000 files, or uses unsafe paths is refused, and an outside file in the XML is never loaded.</li></ul></section>'
    + ''.join('<section><h2>' + esc(p['title']) + '</h2><div class="grid"><div><p class="eyebrow">BCF (markup.bcf)</p>' + code(p['bcf']) + '</div><div><p class="eyebrow">SBN</p>' + code(p['sbn']) + '</div></div></section>' for p in bcf_pairs),
    active='Guide')

# The hub: every format SBN reads, with a way into each guide (owner request 2026-12-06: "we need to make sure that we create all the support pages").
page('guide/bring-your-diagrams.html', 'Bring your diagrams with you', heading('Bring your diagrams with you.', 'You do not have to start again. SBN reads the files other diagram tools save, turns them into SBN, and checks the result. Pick the tool you come from.', 'Guide')
    + '<div class="grid">' + ''.join(card(href, 'Coming from ' + name + '?', reads, detail) for href, name, reads, becomes, detail in CONVERTERS) + '</div>'
    + '<section><h2>How to convert a file</h2><ul><li><strong>The converter page:</strong> open <a href="../download/sbn-converter.html">SBN converter</a>, choose the format, paste the text or open the file, and press Convert. You get SBN text and a short report of anything that was approximated or left out. Nothing is uploaded.</li><li><strong>The command line:</strong> <code>node sbn-convert.mjs &lt;format&gt; &lt;file&gt; &gt; out.sbnd</code> (Node 18 or newer), where the format is <code>mermaid</code>, <code>dot</code>, <code>plantuml</code>, <code>structurizr</code>, <code>bpmn</code>, <code>graphml</code>, <code>drawio</code>, <code>ids</code>, <code>csv-events</code>, <code>xes</code> or <code>bcf</code> (a zip file, read as bytes); <code>--to ids|csv-events|xes|bcf</code> writes SBN out as that format (<code>bcf</code> needs <code>--out</code>). The report goes to standard error, and <code>--list</code> shows what each format reads. Get the file on the <a href="../download/index.html">download page</a>.</li><li><strong>In the designer:</strong> for Mermaid, <strong>File &rsaquo; Import from Mermaid&hellip;</strong>.</li></ul></section>'
    + '<section><h2>What every converter promises</h2><ul><li><strong>Meaning comes across.</strong> Every box, line, label, message, member, state, task and group you drew.</li><li><strong>Nothing is guessed.</strong> If something has no counterpart in SBN, the converter says so, with the line it came from, and leaves it out. It never invents a meaning.</li><li><strong>You get a report.</strong> It lists what was approximated, what was left out, and why.</li><li><strong>The result is checked.</strong> Every conversion is verified by the SBN verifier before it is offered.</li><li><strong>Positions.</strong> SBN lays most diagrams out itself, the same way every time. BPMN, GraphML and draw.io files that record where each shape sits keep those positions (pinned).</li><li><strong>Styling is SBN&#39;s.</strong> Colours, fonts and line styles are reported rather than copied, because SBN styles by diagram type and by your own settings.</li><li><strong>Files are never trusted.</strong> The readers never load a DOCTYPE or an outside file, and a broken file never stops the converter: you get what could be read, and a report of where it stopped.</li></ul></section>'
    + '<section><h2>What each format becomes</h2><table><thead><tr><th>Format</th><th>Reads</th><th>Becomes</th></tr></thead><tbody>' + ''.join(f'<tr><td><a href="{href}">{name}</a></td><td>{reads}</td><td>{becomes}</td></tr>' for href, name, reads, becomes, detail in CONVERTERS) + '</tbody></table></section>'
    + '<section><h2>More formats</h2><p>If the tool you use is not here, <a href="../contact/index.html">tell us</a>: every format in this list started as someone asking.</p></section>',
    active='Guide')

# Associated projects, FAQ and contact (owner request 2026-12-05). Plain, friendly words.
ISSUES = PUBLIC_PROJECT + '/issues'
NEW_ISSUE = PUBLIC_PROJECT + '/issues/new/choose'
DISCUSSIONS = PUBLIC_PROJECT + '/discussions'
EMAIL = 'info@scratchbird.ca'
SMALL_TEAM = '<p class="note">We are a small, self-funded team and we receive a great many emails, so please bear with us if a reply takes a while. Every message is read.</p>'
page('projects/index.html', 'Associated projects and websites', heading('Friends and family.', 'SBN is one of several projects from ScratchBird Software Inc. Here is where to find each of them, and where SBN itself lives on the web.', 'Associated projects') + '<section><h2>SBN on the web</h2><div class="grid">'
    + card('../index.html', 'This website', 'Learn SBN, browse the gallery and use the viewer, designer and verifier in your browser.', 'Teaching and tools')
    + card(PUBLIC_PROJECT, 'SBN on GitHub', 'The source code, the standard, issues and discussions. Start here if you want to build with SBN or help out.', 'github.com')
    + card(PUBLIC_PROJECT + '/wiki', 'SBN wiki', 'The detailed reference, page by page.', 'Reference')
    + card(ISSUES, 'Issues', 'Report a bug or suggest an improvement.', 'Bugs and suggestions')
    + '</div></section><section><h2>The ScratchBird suite</h2><div class="grid">'
    + card(SPONSOR, 'ScratchBird Software Inc.', 'The company that sponsors SBN and builds the rest of the suite.', 'scratchbird.ca')
    + card('https://scratchbird.ca/bird', 'ScratchBird CDE', 'A Convergent Data Engine: one engine that can present many kinds of data and database behaviour. It is open source, in an early release.', 'Open source · early release')
    + card('https://scratchbird.ca/robin', 'SBStudio', 'An open-source workbench for administering and developing on many database engines. It uses SBN for its diagrams.', 'Open source')
    + card('https://scratchbird.ca/weaver', 'Weaver', 'The separate commercial platform for collaboration and connected design, built on SBN as its file format.', 'Commercial')
    + '</div><p>Source code: <a href="https://github.com/scratchbird-software-inc/ScratchBird">ScratchBird on GitHub</a> · <a href="https://github.com/scratchbird-software-inc/CDEadmin">SBStudio on GitHub</a> (<a href="https://scratchbird-software-inc.github.io/CDEadmin/">its website</a>).</p><p>Each project has its own licence and terms. The SBN notation stays open under the PostgreSQL License, and the SBN tools stay free software under GPLv2 or later, whatever else you use with them.</p></section>')
faq = [
    ('What is SBN?', 'A small text language for diagrams and charts. You say what kind of picture you want and give it your data; SBN does the layout and drawing. Change only what you want to be different.'),
    ('Is SBN related to Mermaid?', 'Mermaid was our inspiration, and we owe it a lot: it showed how pleasant it is to write a diagram as a few lines of text. It just did not do enough for our needs in system, data and business analysis, so SBN goes further: a defined meaning for every diagram type, one model shown in many views, and data and charts alongside the diagrams. SBN is a separate project with its own syntax, and the designer can import your Mermaid diagrams: see <a href="../guide/from-mermaid.html">Coming from Mermaid?</a>'),
    ('Can SBN read files from other diagram tools?', 'Yes: Mermaid, Graphviz DOT, PlantUML, Structurizr DSL, BPMN 2.0 XML, GraphML, draw.io, IDS 1.0, event logs as CSV and XES, and BCF issue packages (IDS, the event logs and BCF can also be written back out), each with a report of anything that could not be carried across. See <a href="../guide/bring-your-diagrams.html">Bring your diagrams with you</a>.'),
    ('How finished is SBN?', 'It is a pre-release. The <a href="../status/index.html">status report</a> says what works, what is partly there, what is planned and what we know is wrong. A program writes it from the plan, the code and the test results.'),
    ('Is it really free?', 'Yes. The SBN notation is open for anyone to use. The viewer, designer and verifier are free software under GPLv2 or later. No account, subscription or server is needed.'),
    ('Do my diagrams get uploaded anywhere?', 'No. The tools run entirely in your browser. Nothing is sent anywhere; your work is kept only when you download it (and a recovery copy stays in your own browser).'),
    ('Which diagram should I use?', 'Start with the question you want to answer. The <a href="../guide/index.html">field guide</a> explains what each diagram is for, and the <a href="../gallery/index.html">gallery</a> shows them all with real examples.'),
    ('Can I keep my diagrams in git?', 'Yes, that is one of the main reasons SBN is text. Changes show up as ordinary line-by-line differences, and you can write or fix a file in any text editor.'),
    ('What are SBNA and SBNN files?', 'Two optional companions to an SBN file. An SBNN file holds long text and notes, keyed so the diagram stays short. An SBNA file adds step-by-step animation for presentations.'),
    ('Can an AI assistant write SBN for me?', 'Yes. Give it the single <a href="../guide/sbn-ai-reference.txt">AI authoring reference</a> along with your request, then check the result in the verifier.'),
    ('Can I use SBN inside my own software?', 'Yes. The notation is open, so you can make your own tools for it, under any licence. If you embed or copy the SBN viewer, designer or verifier, the GPLv2-or-later terms apply to that code. The <a href="../docs/index.html">developer documentation</a> shows how to embed them.'),
    ('How does SBN relate to ScratchBird and Weaver?', 'ScratchBird Software Inc. sponsors SBN. Weaver is a separate commercial product that uses SBN as its file format; SBN itself does not depend on it. See <a href="../projects/index.html">associated projects</a>.'),
    ('I found a bug, or I have an idea. Where do I send it?', 'Please use <a href="' + NEW_ISSUE + '">GitHub issues</a>. That keeps every report in one place, lets others add to it, and lets you follow what happens. Please do not email bugs or suggestions.'),
    ('How do I contact you about anything else?', 'Email <a href="mailto:' + EMAIL + '">' + EMAIL + '</a>. See <a href="../contact/index.html">contact us</a>.'),
]
page('faq/index.html', 'Frequently asked questions', heading('Questions people ask.', 'Short answers to the things people most often want to know. Something missing? <a href="' + NEW_ISSUE + '">Ask on GitHub</a>.', 'FAQ') + '<section>' + ''.join('<details class="faq"><summary><h2>' + q + '</h2></summary><p>' + a + '</p></details>' for q, a in faq) + '</section>' + SMALL_TEAM)
page('contact/index.html', 'Contact us', heading('Say hello.', 'The best way to reach us depends on what you need.', 'Contact us')
    + '<section><h2>Bugs, problems, suggestions and development</h2><p>Everything about developing SBN goes through GitHub, where it can be tracked and where others can join in: bugs, problems, suggestions, questions about the code and offers to help.</p><p><a class="cta" href="' + NEW_ISSUE + '">Open an issue on GitHub</a> <a class="cta light" href="' + ISSUES + '">See existing issues</a></p><p>Before opening a new one, a quick search of the existing issues may find your answer. For a security problem, please do not open a public issue; email us instead.</p></section>'
    + '<section><h2>Everything else</h2><p>Email: <a href="mailto:' + EMAIL + '">' + EMAIL + '</a></p><p>ScratchBird Software Inc. is based in Kitchener, Ontario, Canada. We do not take phone calls.</p>' + SMALL_TEAM + '</section>')

# Free icons and fonts from other sites (owner request 2026-12-13). Every address was checked on 2026-12-13.
FREE_ICON_SITES = [
    ('Iconify (icones.js.org)', 'https://icones.js.org/', 'Search many icon sets at once and download the one you want as an SVG file.'),
    ('Tabler Icons', 'https://tabler.io/icons', 'Thousands of simple line icons, free to download as SVG.'),
    ('Lucide', 'https://lucide.dev/icons/', 'A tidy set of line icons.'),
    ('Material Design Icons', 'https://pictogrammers.com/library/mdi/', 'A very large set of icons for almost everything.'),
    ('Bootstrap Icons', 'https://icons.getbootstrap.com/', 'Plain, clear icons for everyday things.'),
    ('Font Awesome', 'https://fontawesome.com/icons', 'A well-known set. Some icons are free and some are paid, so look at each one.'),
    ('Simple Icons', 'https://simpleicons.org/', 'Logos of well-known companies and products, as single-colour SVG.'),
    ('SVG Repo', 'https://www.svgrepo.com/', 'A big collection of SVG pictures from many sources. The terms differ from one picture to the next.'),
]
FREE_FONT_SITES = [
    ('Google Fonts', 'https://fonts.google.com/', 'Hundreds of free fonts. Use Download family to get the font files.'),
    ('Fontsource', 'https://fontsource.org/', 'Open-source fonts, each with its licence shown, ready to download.'),
]
ICON_SAMPLE = 'asset Truck as resource from "truck.svg"\n    with\n        media_type "image/svg+xml"\n        intrinsic_size.width 24\n        intrinsic_size.height 24\n\nelement Delivery as object\n    with\n        title "Delivery"\n        symbol.image Truck'
page('guide/free-fonts-and-icons.html', 'Free icons and fonts', heading('Free icons and fonts.', 'Other websites give away icons and fonts. This page lists some, and shows how to use them in an SBN diagram.', 'Guide')
    + '<section><h2>Before you start</h2><ul><li><strong>Check the licence.</strong> Every icon and font has its own terms. Read them on the site you download from. SBN does not check them for you.</li><li><strong>SBN never goes online to fetch a picture or a font.</strong> You download the file first and keep it next to your diagram. That keeps your diagram working without the internet and stops it changing on its own.</li></ul></section>'
    + '<section><h2>Where to find icons</h2><ul>' + ''.join(f'<li><a href="{url}" rel="noopener">{esc(name)}</a>: {esc(text)}</li>' for name, url, text in FREE_ICON_SITES) + '</ul></section>'
    + '<section><h2>Where to find fonts</h2><ul>' + ''.join(f'<li><a href="{url}" rel="noopener">{esc(name)}</a>: {esc(text)}</li>' for name, url, text in FREE_FONT_SITES) + '</ul></section>'
    + '<section><h2>Use an icon in a diagram</h2><ol><li>Download the icon as an <strong>SVG</strong> file.</li><li>Save it in the same folder as your <code>.sbnd</code> file, for example <code>truck.svg</code>.</li><li>Add it to your file and give it to an element:</li></ol>' + code(ICON_SAMPLE)
    + '<p>The two sizes are the icon\'s own width and height. You can find them in the first line of the SVG file, in <code>width</code> and <code>height</code> (or the last two numbers of <code>viewBox</code>). When you share your diagram, share the SVG file with it.</p></section>'
    + '<section><h2>Use a font in a diagram</h2><ol><li>Download the font. Files ending in <code>.woff2</code>, <code>.woff</code>, <code>.ttf</code> or <code>.otf</code> work.</li><li>Open your diagram in the <a href="../tools/index.html">designer</a>. Choose <strong>Load local font</strong> and pick the file. The font stays on your computer; nothing is uploaded.</li><li>Set the font by its family name, for example <code>style.font "Source Serif 4"</code>, on the whole diagram or on single elements.</li></ol>'
    + '<p>A font name in an SBN file does not carry the font. Anyone opening your file needs the same font loaded, or you can export your diagram as SVG or PNG, which keeps the font inside the picture.</p></section>'
    + '<section><h2>Put SBN on your own website</h2><p>If you use SBN inside a web page you build, load the font file with the same call the designer uses, <code>loadFontFile</code>, or install a saved pack with <code>installFontResources</code>, before the diagram is drawn. The <a href="../docs/embedding.html">embedding guide</a> has the details. Serve the SVG icons from your own site, next to the diagram.</p></section>',
    active='Guide')

# Show only the finished diagram (owner 2026-12-05).
diagram_link = 'tools/index.html?mode=view&display=diagram&example=examples/basics/37-crows-foot-erd.sbnd&view=erd'
page('guide/diagram-only.html', 'Show only the finished diagram', heading('Just the picture, please.', 'Sometimes you want people to see the finished diagram and nothing else: no buttons, no panels, no source text. Here are three ways to do it, and a fourth for the labels inside the picture.', 'Guide')
    + '<section><h2>1. A link</h2><p>Open the viewer with <code>display=diagram</code> in its address. Add <code>view=</code> to pick the view.</p>' + code(diagram_link) + '<p><a class="cta" href="../' + diagram_link + '">Try it</a></p><p>The diagram still fits the window, and people can still zoom with the mouse wheel or the keyboard (<kbd>+</kbd>, <kbd>-</kbd>, <kbd>0</kbd>). Screen readers still read it.</p></section>'
    + '<section><h2>2. Inside a web page</h2><p>Put the same address in an <code>iframe</code>. Keep the SBN website folder (or the downloaded tools) next to your page.</p>' + code('<iframe src="tools/index.html?mode=view&display=diagram&example=my-diagram.sbnd" title="Order process" style="width:100%;height:480px;border:0"></iframe>') + '</section>'
    + '<section><h2>3. In your own code</h2><p>Developers can create the viewer with <code>controls: \'host\'</code>. It shows the diagram with no toolbar or navigator, and your page adds any buttons it needs.</p>' + code("const viewer = createViewer(element, { runtime, controls: 'host' });\nawait viewer.open(sources);") + '<p>More in <a href="../docs/embedding.html">Embedding</a>.</p></section>'
    + '<section><h2>4. The labels inside the picture</h2><p>The picture itself can carry an SBN banner, a title and a footer. Turn them off in the SBN text with <code>chrome.banner false</code>, <code>chrome.title false</code> and <code>chrome.footer false</code>. The steps are in <a href="embed.html">Put a diagram on your page</a>.</p></section>',
    active='Guide')

page('guide/embed.html', 'Put a diagram on your page', heading('Put a diagram on your page.', 'Four small recipes: show a diagram, draw it without the SBN labels, check a file, and convert a file. Each one is short and has been run.', 'Guide')
    + '<section><h2>1. Show a diagram on a web page</h2><p>Download <a href="../download/sbn-modular.zip">the offline ZIP</a> and unzip it next to your page, so a folder called <code>sbn-modular</code> sits beside it. Then paste this into your page.</p>'
    + code("<div id=\"d\" style=\"height:480px\"></div>\n<script src=\"sbn-modular/sbn-loader.js\"></script>\n<script>\nSBN_LOADER.loadEntry('api:viewer').then(async SBN => {\n  const runtime = SBN.createRuntime(SBN.createBrowserRuntimeOptions());\n  const viewer = SBN.createViewer(document.getElementById('d'), { runtime });\n  await viewer.open(SBN.createSourceSet('erd Sales\\n    Customer\\n    Order\\n    connect Customer to Order\\n'));\n}).catch(error => console.error(error));\n</script>")
    + '<p>What it does: the loader script fetches the viewer part. <code>createRuntime</code> makes the engine that reads SBN. <code>createViewer</code> puts a viewer in your box. <code>createSourceSet</code> turns your text into the form the viewer reads, and <code>open</code> draws it. Keep the whole <code>sbn-modular</code> folder together. It loads its other parts when a diagram needs them. It works from a file on your disk and from a web server.</p><p>More options are in <a href="../docs/modular.html">Modular SBN</a> and <a href="diagram-only.html">Show only the finished diagram</a>.</p></section>'
    + '<section><h2>2. Draw the picture without the SBN labels</h2><p>An SBN picture normally carries a small banner at the top (for example <code>SBN / erd.crowfoot@1 / sbnd_v1.00</code>), the diagram\u2019s title, and the diagram type again at the bottom. These are settings of the view, so you switch them off in the SBN text, under <code>with</code>:</p>'
    + code("erd Sales\n    Customer\n    Order\n    connect Customer to Order\n    with\n        chrome.banner false\n        chrome.footer false") + '<p>The picture now shows the title (here <code>Sales</code>) and the diagram, nothing else. Add <code>chrome.title false</code> to drop the title too. If you would rather write your own words, set <code>chrome.banner_text "..."</code> and <code>chrome.footer_text "..."</code>. This changes the picture itself, so it also holds when someone saves or exports it as SVG or PNG. To hide the viewer\u2019s buttons as well, create the viewer with <code>controls: \'host\'</code>; see <a href="diagram-only.html">Show only the finished diagram</a>.</p></section>'
    + '<section><h2>3. Check a file from Node</h2><p>You need Node 18 or newer and a copy of this project (the checker reads the <code>website/modules</code> folder).</p>'
    + code("import { verifyText } from './website/download/sbn-verifier.js';\n\nconst report = await verifyText('erd Sales\\n    Customer\\n');\nconsole.log(report.outcome);\nfor (const d of report.diagnostics) console.log(d.severity, d.code, d.message);") + '<p>The outcome is <code>valid</code> when the text is good. When it is not, each message says what is wrong and often what you may have meant. Do not treat a quiet run as a pass: read the outcome.</p></section>'
    + '<section><h2>4. Convert a file</h2><p>Get <a href="../download/sbn-convert.mjs" download>sbn-convert.mjs</a>. It needs Node 18 or newer and nothing else.</p>'
    + code("node sbn-convert.mjs diagram.mmd > diagram.sbnd") + '<p>The format comes from the file ending (<code>.mmd</code>, <code>.gv</code>, <code>.puml</code>, <code>.dsl</code>, <code>.bpmn</code>, <code>.graphml</code>, <code>.drawio</code>, <code>.ids</code>, <code>.xes</code>, <code>.bcfzip</code>; a <code>.csv</code> file must be named: <code>csv-events</code>). You can also name it: <code>node sbn-convert.mjs dot graph.gv</code>. Notes about anything that was approximated go to the screen, not into your file. The exit code is 0 when it converted, 1 when nothing converted, 2 for wrong use and 3 when a file could not be read or written. <code>--help</code> lists every option. See <a href="bring-your-diagrams.html">Bring your diagrams with you</a>.</p></section>'
    + '<section><h2>Examples to copy</h2><p>The project has a folder of small runnable examples: <a href="https://github.com/scratchbird-software-inc/ScratchBird-Notation/tree/main/examples/embed">examples/embed</a>.</p></section>'
    + '<section><h2>Licence</h2><p>The notation and this guide are free for anyone to use (PostgreSQL License). These tools are GPL-2.0-or-later: you may embed them; changes to the tools must be shared. This is not legal advice. See <a href="../license/index.html">Licence</a>.</p></section>',
    active='Guide')

# Retain the original guide entry route while making its scope explicit.
page('guide/portable.html','Portable field guide',heading('A field guide that stays with the examples.','This open-source website carries its lessons, profile reference, examples and free browser utilities together.'),active='Guide')
print('Built open-source SBN website content:', len(lessons), 'lessons,', len(profiles), 'profile pages,', len(roles), 'role pages,', len(compact_properties), 'searchable properties')

docs_page('docs/modular.html','Modular SBN',heading('Load the tools your document needs.','Shared code, independent utilities and optional diagram families preserve the existing grammar and defaults.','Developer guide') + '<section><h2>Use without a server</h2><p>Extract <a href="../download/sbn-modular.zip">the offline ZIP</a> and open viewer.html, designer.html or verifier.html. Keep the folder intact. A lightweight index starts first; the full schema loads before the first document. Nineteen smaller graph, chart, geography and management-surface packs load when needed. Designer panels load when opened. Fonts remain separate optional resources.</p></section>' + code('<script src="./download/modular/sbn-loader.js"></script>\n<script>\n(async () => {\n  const SBN = await SBN_LOADER.loadEntry(\'api:viewer\');\n  const runtime = SBN.createRuntime(SBN.createBrowserRuntimeOptions());\n  const viewer = SBN.createViewer(document.querySelector(\'#diagram\'), { runtime });\n  await viewer.open({ entry: \'main.sbn\', files: [{\n    id: \'main.sbn\', text: \'erd Sales\\n    Customer\\n\',\n    revision: \'1\', encoding: \'utf-8\', writable: true\n  }] });\n  // Later: viewer.destroy(); runtime.destroy();\n})().catch(error => console.error(error));\n</script>') + '<section><h2>Embedding</h2><p>API entries api:viewer, api:designer and api:verifier provide factories without mounting the application shell. Utility entries viewer, designer and verifier mount the interface. Verification loads rules without diagram renderers. Missing or incompatible packs produce explicit failures; they never verify as valid or substitute a different diagram type.</p></section><section><h2>Deploy one release together</h2><p>Publish the loader, manifest and its referenced chunks together. Chunks and font faces have content-based names and unchanged resources can be cached across releases; revalidate HTML and loader. Retain previous release chunks while older pages remain open. Documents select known profile IDs, never executable URLs. Workers contain computation modules and selected verification packs.</p><p>Late installation into an existing runtime may use cooperative verification when its original worker configuration differs. A new verifier uses selected rules in its worker. Optional fonts are measured separately.</p></section><section><h2>Other delivery options</h2><p>Native and complete single-file HTML builds remain available. Native includes four SBN profiles; complete embeds all {{PROFILE_COUNT}}. Standalone builds use a final compression pass and a lossless compact catalogue. The native viewer and designer pass their original size limits; the verifier compressed-size target remains open. Complete ESM convenience APIs remain supported. Lean consumers use native entries and explicit family installers. Loading every modular feature still transfers the combined total, with some extra chunk metadata.</p><p><a href="embedding.html">Complete ESM example</a> · <a href="../download/index.html">All downloads</a></p></section>')

review_site_a.setup(globals())
review_site_a.action_page()
review_site_a.showcase_page()

page('adopt/index.html', 'Use SBN in your software', heading('Use SBN in your software.', 'What you can add to your own program today, what is proposed, and how the standard changes.', 'Adopt SBN')
    + '<section id="today"><h2>What you can use today</h2><ul>'
      '<li><strong>Show a diagram on a web page.</strong> Copy a short recipe from <a href="../guide/embed.html">Put a diagram on your page</a>.</li>'
      '<li><strong>Check SBN text.</strong> The same page shows how to call the verifier from a browser or from Node.</li>'
      '<li><strong>Convert files.</strong> The <a href="../download/index.html">command-line converter</a> reads Mermaid, PlantUML, Graphviz, BPMN, draw.io and other formats.</li>'
      '<li><strong>Help an AI assistant write SBN.</strong> Give it the <a href="../guide/ai/index.txt">recipes for AI assistants</a>.</li>'
      '<li><strong>Write your own reader or renderer.</strong> The <a href="../standard/index.html">standard</a> is free to use under the PostgreSQL License. The <a href="../standard/rendering/index.html">rendering rules</a> come with test cases that show whether your program draws the same picture.</li></ul></section>'
    + '<section id="names"><h2>What each part is called</h2><div class="table-scroll"><table><thead><tr><th>Part</th><th>Name</th></tr></thead><tbody>' + ''.join(f'<tr><td>{part}</td><td>{called}</td></tr>' for part, called in [
        ('SBN specification', 'Open notation standard'), ('Browser viewer', 'Reference viewer'), ('Visual designer', 'Reference designer'), ('Verifier', 'Reference verifier'),
        ('JavaScript libraries', 'Reference implementation libraries'), ('The Python tools in SBStudio', 'Native SBN implementation')]) + '</tbody></table></div>'
      '<p><a class="cta" href="../license/index.html#developers">Which licence matters to you</a></p><p>&ldquo;Reference&rdquo; means that a tool shows how the standard works. It is not the only right way to do it, and other implementations are welcome. All of these tools are still pre-release. SBStudio is a separate project and builds its own.</p></section>'
    + '<section id="proposed"><h2>What is proposed</h2><p>None of these exists yet. The <a href="../status/index.html">status report</a> shows where each one stands.</p><ul>'
      '<li>Pictures of SBN files in GitHub and GitLab.</li><li>SBN blocks in Markdown documents.</li><li>Extensions for code editors.</li><li>Plug-ins for documentation generators.</li><li>SBN in Jupyter notebooks.</li><li>Ready-made connections for AI applications.</li><li>Drawing SBN with other visualization libraries.</li></ul>'
      '<p>If you would like to build one of them, <a href="' + NEW_ISSUE + '">open an issue on GitHub</a> and tell us.</p></section>'
    + '<section id="changes"><h2>How the standard changes</h2><p><a class="cta" href="../standard/index.html#stability">See what is stable and what may still change</a></p><p>The standard is kept in the public repository, and its changes are made there. Anyone can suggest a change by opening an issue. Until version 1.0, a change may mean that older files must be edited.</p>'
      '<p>A written process is planned. It will say how a change is proposed and reviewed, and how a program shows that it follows the standard.</p></section>', active='')

# The status report: the plan register in tooling/status/, shown as it stands. English only; it holds no date, so it rebuilds identically.
_report = status_page.pages()
for _old in (SITE / 'status').glob('*.html'):
    if _old.name not in {p[0] for p in _report}:
        _old.unlink()
for _file, _label, _title, _intro, _menu, _html in _report:
    page('status/' + _file, 'Status report' if _file == 'index.html' else f'{_label}: status report', _menu + heading(_title, _intro, 'Status report') + '<p class="status-language"><small>The status report is in English only.</small></p>' + _html, active='Status')

# The English source of every translatable page text, for translators and the language checks.
_content = {**PAGE_TEXT, **GALLERY_TEXT}
(ROOT / 'project/sbn/assets/languages/en/content.json').write_text(json.dumps(dict(sorted(_content.items())), ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(f'Page text for translation: {len(_content)} strings')
