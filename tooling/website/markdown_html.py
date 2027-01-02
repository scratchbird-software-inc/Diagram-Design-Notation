"""A small Markdown to HTML converter for the specification chapters (standard library only).

It handles what the chapters use: headings, paragraphs, bullet and numbered lists (nested, with continuation lines), tables, fenced code,
block quotes, inline code, bold, italics and links. Everything else is text. Text is escaped; nothing is passed through as HTML."""
import re
from html import escape

ITEM = re.compile(r'^(\s*)([-*+]|\d+[.)])\s+(.*)$')


def slugify(text):
    return re.sub(r'[^a-z0-9]+', '-', re.sub(r'<[^>]+>', '', text).lower()).strip('-') or 'section'


def inline(text, link=None):
    """Inline code, bold, italics and links. `link(code_text)` may return an href for a code span."""
    spans = []

    def keep(m):
        code = m.group(1)
        href = link(code) if link else None
        spans.append(f'<a href="{escape(href, quote=True)}"><code>{escape(code)}</code></a>' if href else f'<code>{escape(code)}</code>')
        return f'\ue000{len(spans) - 1}\ue001'
    text = re.sub(r'`([^`]+)`', keep, text)
    text = _emphasis(text, link)
    return re.sub('\ue000(\\d+)\ue001', lambda m: spans[int(m.group(1))], text)


def _emphasis(text, link):
    text = escape(text, quote=False)
    text = re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)', lambda m: f'<a href="{escape(link(m.group(2), True) or m.group(2), quote=True) if link else m.group(2)}">{m.group(1)}</a>', text)
    text = re.sub(r'\*\*(?=\S)(.+?)(?<=\S)\*\*', r'<strong>\1</strong>', text)
    text = re.sub(r'(?<![\w*])\*(?=[^\s*])(.+?)(?<=[^\s*])\*(?![\w*])', r'<em>\1</em>', text)
    return text


def _indent(line):
    return len(line) - len(line.lstrip(' '))


def _cells(row):
    row = row.strip()
    if row.startswith('|'):
        row = row[1:]
    if row.endswith('|') and not row.endswith('\\|'):
        row = row[:-1]
    cells, current, tick = [], '', False
    for k, ch in enumerate(row):
        if ch == '`':
            tick = not tick
        if ch == '|' and not tick and (k == 0 or row[k - 1] != '\\'):
            cells.append(current.strip()); current = ''
        else:
            current += ch
    cells.append(current.strip())
    return [c.replace('\\|', '|') for c in cells]


class Renderer:
    def __init__(self, link=None):
        self.link, self.ids = link, {}

    def heading_id(self, text):
        base = slugify(text); n = self.ids.get(base, 0); self.ids[base] = n + 1
        return base if not n else f'{base}-{n + 1}'

    def render(self, text, demote=0):
        text = re.sub(r'<!--/?(?:count|stability|coverage|licence)[^>]*-->', '', text)  # the marks of tooling/status/counts.mjs are for the builder, not for a reader
        return self.blocks(text.replace('\r\n', '\n').split('\n'), demote)

    def blocks(self, lines, demote=0):
        out, i, n = [], 0, len(lines)
        while i < n:
            line = lines[i]
            if not line.strip():
                i += 1; continue
            fence = re.match(r'^\s*(```+|~~~+)\s*(\w*)', line)
            if fence:
                marker, body, i = fence.group(1)[:3], [], i + 1
                while i < n and not lines[i].strip().startswith(marker):
                    body.append(lines[i]); i += 1
                i += 1
                out.append('<pre><code>' + escape('\n'.join(body)) + '</code></pre>')
                continue
            head = re.match(r'^(#{1,6})\s+(.*?)\s*#*\s*$', line)
            if head:
                level = min(6, len(head.group(1)) + demote)
                html = inline(head.group(2), self.link)
                out.append(f'<h{level} id="{self.heading_id(head.group(2))}">{html}</h{level}>')
                i += 1; continue
            if line.lstrip().startswith('|') and i + 1 < n and re.match(r'^\s*\|?\s*:?-{2,}', lines[i + 1]):
                header, i, rows = _cells(line), i + 2, []
                while i < n and lines[i].strip().startswith('|'):
                    rows.append(_cells(lines[i])); i += 1
                cols = len(header)
                out.append('<div class="table-scroll"><table><thead><tr>' + ''.join(f'<th>{inline(c, self.link)}</th>' for c in header) + '</tr></thead><tbody>' +
                           ''.join('<tr>' + ''.join(f'<td>{inline(c, self.link)}</td>' for c in (r + [''] * cols)[:cols]) + '</tr>' for r in rows) + '</tbody></table></div>')
                continue
            if line.lstrip().startswith('>'):
                quote = []
                while i < n and lines[i].lstrip().startswith('>'):
                    quote.append(re.sub(r'^\s*>\s?', '', lines[i])); i += 1
                out.append('<blockquote>' + self.blocks(quote, demote) + '</blockquote>')
                continue
            if ITEM.match(line) and not re.match(r'^\s*(\*\*|\*\S+\*)', line):
                html, i = self.list(lines, i)
                out.append(html); continue
            para = []
            while i < n and lines[i].strip() and not re.match(r'^\s*(```|~~~|#{1,6}\s|\|)', lines[i]) and not (ITEM.match(lines[i]) and para and False):
                para.append(lines[i].strip()); i += 1
                if i < n and ITEM.match(lines[i]) and not re.match(r'^\s*(\*\*|\*\S+\*)', lines[i]):
                    break
            out.append('<p>' + inline(' '.join(para), self.link) + '</p>')
        return '\n'.join(out)

    def list(self, lines, i):
        n, base = len(lines), _indent(lines[i])
        ordered = bool(re.match(r'\d', ITEM.match(lines[i]).group(2)))
        items = []
        while i < n:
            m = ITEM.match(lines[i])
            if not m or _indent(lines[i]) != base or bool(re.match(r'\d', m.group(2))) != ordered:
                break
            text, i, nested = [m.group(3).strip()], i + 1, []
            while i < n:
                if not lines[i].strip():
                    j = i
                    while j < n and not lines[j].strip():
                        j += 1
                    if j < n and _indent(lines[j]) > base:
                        i = j; continue
                    break
                if _indent(lines[i]) <= base:
                    break
                nm = ITEM.match(lines[i])
                if nm and not nested:
                    sub, i = self.list(lines, i); nested.append(sub); continue
                if nm:
                    sub, i = self.list(lines, i); nested.append(sub); continue
                if nested:
                    nested.append('<p>' + inline(lines[i].strip(), self.link) + '</p>'); i += 1; continue
                text.append(lines[i].strip()); i += 1
            items.append('<li>' + inline(' '.join(text), self.link) + ''.join(nested) + '</li>')
        tag = 'ol' if ordered else 'ul'
        return f'<{tag}>' + ''.join(items) + f'</{tag}>', i
